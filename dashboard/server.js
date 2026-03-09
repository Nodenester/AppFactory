import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || '/data';
const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const server = createServer(app);
const wss = new WebSocketServer({ server });

// --- Utility ---

function readJsonSafe(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

function readLastLines(filePath, count = 100) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8').trim();
    if (!content) return [];
    const lines = content.split('\n');
    return lines.slice(-count).map(line => {
      try { return JSON.parse(line); } catch { return { raw: line }; }
    });
  } catch {
    return [];
  }
}

const SENSITIVE_KEYS = ['apiKey', 'api_key', 'accessToken', 'access_token', 'secret', 'password', 'token'];

function redactObj(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redactObj);
  const result = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.some(sk => k.toLowerCase().includes(sk.toLowerCase())) && typeof v === 'string' && v.length > 4) {
      result[k] = v.slice(0, 4) + '****';
    } else if (typeof v === 'object' && v !== null) {
      result[k] = redactObj(v);
    } else {
      result[k] = v;
    }
  }
  return result;
}

// --- API Routes ---

// GET /api/status
app.get('/api/status', (req, res) => {
  const status = readJsonSafe(path.join(DATA_DIR, 'status.json'), {
    state: 'unknown', task: 'N/A', uptime: 0, cycles: 0
  });
  res.json(status);
});

// GET /api/apps
app.get('/api/apps', (req, res) => {
  const appsDir = path.join(DATA_DIR, 'apps');
  try {
    const entries = fs.readdirSync(appsDir, { withFileTypes: true });
    const apps = entries
      .filter(e => e.isDirectory())
      .map(e => {
        const name = e.name;
        const notesPath = path.join(appsDir, name, 'NOTES.md');
        let notes = '';
        let status = 'unknown';
        let description = '';
        try {
          notes = fs.readFileSync(notesPath, 'utf-8');
          const statusMatch = notes.match(/status:\s*(.+)/i) || notes.match(/## Status\s*\n(.+)/i);
          if (statusMatch) status = statusMatch[1].trim();
          const descMatch = notes.match(/description:\s*(.+)/i) || notes.match(/## Description\s*\n(.+)/i);
          if (descMatch) description = descMatch[1].trim();
        } catch {}
        let lastModified = null;
        try {
          const stat = fs.statSync(path.join(appsDir, name));
          lastModified = stat.mtime.toISOString();
        } catch {}
        return { name, status, description, lastModified, hasNotes: !!notes };
      });
    res.json(apps);
  } catch {
    res.json([]);
  }
});

// GET /api/apps/:name
app.get('/api/apps/:name', (req, res) => {
  const appName = req.params.name;
  const appDir = path.join(DATA_DIR, 'apps', appName);
  if (!fs.existsSync(appDir)) {
    return res.status(404).json({ error: 'App not found' });
  }
  let notes = '';
  try { notes = fs.readFileSync(path.join(appDir, 'NOTES.md'), 'utf-8'); } catch {}
  let screenshots = [];
  const ssDir = path.join(appDir, 'screenshots');
  try {
    screenshots = fs.readdirSync(ssDir).filter(f => /\.(png|jpg|jpeg|gif|webp)$/i.test(f));
  } catch {}
  res.json({ name: appName, notes, screenshots });
});

// GET /api/log
app.get('/api/log', (req, res) => {
  const logPath = path.join(DATA_DIR, 'logs', 'activity.jsonl');
  const entries = readLastLines(logPath, 100);
  res.json(entries);
});

// GET /api/config
app.get('/api/config', (req, res) => {
  const config = readJsonSafe(path.join(DATA_DIR, 'config.json'), {});
  res.json(redactObj(config));
});

// POST /api/config
app.post('/api/config', (req, res) => {
  const configPath = path.join(DATA_DIR, 'config.json');
  try {
    let existing = readJsonSafe(configPath, {});
    const incoming = req.body;
    // Deep merge: don't overwrite redacted values
    function mergeConfig(target, source) {
      for (const [k, v] of Object.entries(source)) {
        if (typeof v === 'string' && v.includes('****')) continue;
        if (typeof v === 'object' && v !== null && !Array.isArray(v) && typeof target[k] === 'object') {
          mergeConfig(target[k], v);
        } else {
          target[k] = v;
        }
      }
    }
    mergeConfig(existing, incoming);
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(existing, null, 2));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/chat
app.get('/api/chat', (req, res) => {
  const outbox = readJsonSafe(path.join(DATA_DIR, 'chat', 'outbox.json'), []);
  const inbox = readJsonSafe(path.join(DATA_DIR, 'chat', 'inbox.json'), []);
  res.json({ outbox, inbox });
});

// POST /api/chat
app.post('/api/chat', (req, res) => {
  const inboxPath = path.join(DATA_DIR, 'chat', 'inbox.json');
  try {
    fs.mkdirSync(path.dirname(inboxPath), { recursive: true });
    const inbox = readJsonSafe(inboxPath, []);
    inbox.push({
      from: 'user',
      message: req.body.message,
      timestamp: new Date().toISOString()
    });
    fs.writeFileSync(inboxPath, JSON.stringify(inbox, null, 2));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/screenshots/:app/:file
app.get('/api/screenshots/:app/:file', (req, res) => {
  const filePath = path.join(DATA_DIR, 'apps', req.params.app, 'screenshots', req.params.file);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Screenshot not found' });
  }
  res.sendFile(filePath);
});

// --- WebSocket: stream logs ---

function setupLogWatcher() {
  const logPath = path.join(DATA_DIR, 'logs', 'activity.jsonl');
  let fileSize = 0;
  try {
    fileSize = fs.statSync(logPath).size;
  } catch {}

  const broadcast = (data) => {
    const msg = JSON.stringify(data);
    wss.clients.forEach(client => {
      if (client.readyState === 1) client.send(msg);
    });
  };

  try {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    if (!fs.existsSync(logPath)) fs.writeFileSync(logPath, '');

    fs.watch(path.dirname(logPath), (eventType, filename) => {
      if (filename !== 'activity.jsonl') return;
      try {
        const newSize = fs.statSync(logPath).size;
        if (newSize > fileSize) {
          const fd = fs.openSync(logPath, 'r');
          const buf = Buffer.alloc(newSize - fileSize);
          fs.readSync(fd, buf, 0, buf.length, fileSize);
          fs.closeSync(fd);
          const newContent = buf.toString('utf-8').trim();
          if (newContent) {
            for (const line of newContent.split('\n')) {
              try {
                broadcast(JSON.parse(line));
              } catch {
                broadcast({ raw: line });
              }
            }
          }
        }
        fileSize = newSize;
      } catch {}
    });
  } catch (err) {
    console.error('Could not watch log file:', err.message);
  }
}

setupLogWatcher();

server.listen(PORT, '0.0.0.0', () => {
  console.log(`AppFactory Dashboard running on http://0.0.0.0:${PORT}`);
  console.log(`Data directory: ${DATA_DIR}`);
});
