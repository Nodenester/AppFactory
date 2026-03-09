import { readFileSync } from 'fs';
import { join } from 'path';

const DATA_DIR = process.env.DATA_DIR || process.cwd();

function loadConfig() {
  try {
    return JSON.parse(readFileSync(join(DATA_DIR, 'config.json'), 'utf-8'));
  } catch {
    return {};
  }
}

function getNtfyConfig() {
  const config = loadConfig();
  const n = config.ntfy || {};
  return {
    server: n.server || 'https://ntfy.sh',
    topic: n.topic || '',
    enabled: !!(n.enabled && n.topic)
  };
}

/**
 * Send a push notification to the owner's phone via ntfy.
 * Only call this for things that truly need human attention.
 */
export async function sendNotification(message, { title, priority, tags } = {}) {
  const cfg = getNtfyConfig();
  if (!cfg.enabled) return { sent: false, reason: 'ntfy not configured' };

  try {
    const res = await fetch(`${cfg.server}/${cfg.topic}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: cfg.topic,
        message,
        title: title || 'AppFactory',
        priority: priority || 3,
        tags: tags || []
      })
    });

    if (!res.ok) {
      const text = await res.text();
      return { sent: false, reason: `HTTP ${res.status}: ${text}` };
    }

    return { sent: true };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

/**
 * Poll for messages the owner sent back via ntfy.
 * Uses the JSON poll endpoint — returns messages since last check.
 */
let lastPollTime = Math.floor(Date.now() / 1000);

export async function receiveMessages() {
  const cfg = getNtfyConfig();
  if (!cfg.enabled) return [];

  try {
    const since = lastPollTime;
    lastPollTime = Math.floor(Date.now() / 1000);

    const res = await fetch(`${cfg.server}/${cfg.topic}/json?poll=1&since=${since}`, {
      headers: { 'Accept': 'application/json' }
    });

    if (!res.ok) return [];

    const text = await res.text();
    if (!text.trim()) return [];

    // ntfy returns newline-delimited JSON
    return text.trim().split('\n')
      .map(line => { try { return JSON.parse(line); } catch { return null; } })
      .filter(msg => msg && msg.event === 'message')
      .map(msg => ({
        text: msg.message,
        timestamp: msg.time * 1000
      }));
  } catch {
    return [];
  }
}

/**
 * Predefined notification types — only critical stuff.
 */
export const NOTIFY = {
  storeRejection: (app, reason) =>
    sendNotification(
      `${app} was REJECTED by the store.\nReason: ${reason}\n\nReply with instructions.`,
      { title: `REJECTED: ${app}`, priority: 5, tags: ['x'] }
    ),

  humanActionNeeded: (app, action) =>
    sendNotification(
      `${app} needs your help:\n${action}\n\nReply when done.`,
      { title: `Action needed: ${app}`, priority: 4, tags: ['warning'] }
    ),

  appShipped: (app, store) =>
    sendNotification(
      `${app} submitted to ${store}! Review pending.`,
      { title: `Shipped: ${app}`, priority: 3, tags: ['rocket'] }
    ),

  crashLoop: (error) =>
    sendNotification(
      `Orchestrator hitting repeated errors:\n${error}`,
      { title: 'Agent errors', priority: 4, tags: ['rotating_light'] }
    ),

  milestone: (message) =>
    sendNotification(
      message,
      { title: 'Milestone', priority: 3, tags: ['tada'] }
    )
};
