import { writeFileSync, appendFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const DATA_DIR = process.env.DATA_DIR || process.cwd();

export function writeStatus(status) {
  const statusPath = join(DATA_DIR, 'status.json');
  const payload = {
    ...status,
    updatedAt: new Date().toISOString(),
    pid: process.pid
  };
  try {
    writeFileSync(statusPath, JSON.stringify(payload, null, 2));
  } catch (err) {
    console.error('Failed to write status:', err.message);
  }
}

export function logActivity(entry) {
  const logsDir = join(DATA_DIR, 'logs');
  if (!existsSync(logsDir)) mkdirSync(logsDir, { recursive: true });
  const logPath = join(logsDir, 'activity.jsonl');
  const line = JSON.stringify({
    ...entry,
    timestamp: new Date().toISOString()
  });
  try {
    appendFileSync(logPath, line + '\n');
  } catch (err) {
    console.error('Failed to log activity:', err.message);
  }
}
