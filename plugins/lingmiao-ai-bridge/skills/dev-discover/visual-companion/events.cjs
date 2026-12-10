const fs = require('node:fs');

function normalizeChoiceEvent(event, screen, now = Date.now()) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return null;
  const choice = event.choice ?? (event.type === 'choice' ? event.value : undefined);
  if (typeof choice !== 'string' || !choice.trim() || choice.length > 1024) return null;
  if (!screen || !event.screen || event.screen.name !== screen.name || event.screen.sha256 !== screen.sha256) return null;
  return {
    type: 'choice', choice,
    text: typeof event.text === 'string' ? event.text.slice(0, 4096) : '',
    id: typeof event.id === 'string' ? event.id.slice(0, 256) : null,
    screen: { name: screen.name, sha256: screen.sha256 },
    timestamp: Number.isFinite(event.timestamp) ? event.timestamp : null,
    receivedAt: now,
  };
}

function appendEvent(file, event) {
  let before;
  try {
    before = fs.lstatSync(file);
    if (!before.isFile() || before.nlink !== 1) throw new Error('unsafe event file');
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const fd = fs.openSync(file, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_APPEND | (fs.constants.O_NOFOLLOW || 0) | (fs.constants.O_NONBLOCK || 0), 0o600);
  try {
    const current = fs.fstatSync(fd);
    if (!current.isFile() || current.nlink !== 1 || (before && (current.ino !== before.ino || current.dev !== before.dev))) throw new Error('unsafe event file');
    fs.fchmodSync(fd, 0o600);
    fs.writeFileSync(fd, JSON.stringify(event) + '\n'); fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
}

module.exports = { normalizeChoiceEvent, appendEvent };
