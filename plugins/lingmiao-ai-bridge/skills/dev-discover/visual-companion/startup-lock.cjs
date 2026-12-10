// Serialize a session's launcher before it publishes instance ID, PID or connection state.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

function lockFile(session) {
  for (const dir of [session, path.join(session, 'state')]) {
    const stat = fs.lstatSync(dir);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('Unsafe session directory');
  }
  return path.join(session, 'state', 'startup.lock');
}
function readLock(file) {
  const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 1024) throw new Error('Unsafe startup lock');
    return { stat, owner: JSON.parse(fs.readFileSync(fd, 'utf8')) };
  } finally { fs.closeSync(fd); }
}
function acquire(session, pid) {
  if (!Number.isSafeInteger(pid) || pid < 1) throw new Error('Invalid launcher PID');
  const file = lockFile(session), token = crypto.randomBytes(24).toString('hex');
  for (let attempt = 0; attempt < 2; attempt++) {
    let fd;
    try { fd = fs.openSync(file, fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_WRONLY | (fs.constants.O_NOFOLLOW || 0), 0o600); }
    catch (error) {
      if (error.code !== 'EEXIST' || attempt) throw new Error('Session startup is locked');
      // Git Bash/MSYS launcher PIDs need not share Node's native PID namespace.
      // An unverified Windows shell owner is never automatically reclaimed.
      if (process.platform === 'win32') throw new Error('Cannot verify the startup lock owner on this platform');
      const { stat, owner } = readLock(file);
      if (owner.host !== os.hostname() || !Number.isSafeInteger(owner.pid) || owner.pid < 1 || typeof owner.token !== 'string') throw new Error('Unknown startup lock owner');
      try { process.kill(owner.pid, 0); throw new Error('Session startup is active'); }
      catch (probe) { if (probe.code !== 'ESRCH') throw new Error('Session startup is active or cannot be inspected'); }
      const current = fs.lstatSync(file);
      if (current.ino !== stat.ino || current.dev !== stat.dev || current.isSymbolicLink() || current.nlink !== 1) throw new Error('Startup lock changed');
      fs.unlinkSync(file);
      continue;
    }
    try { fs.writeFileSync(fd, JSON.stringify({ pid, host: os.hostname(), token })); fs.fsyncSync(fd); }
    finally { fs.closeSync(fd); }
    return token;
  }
  throw new Error('Cannot acquire startup lock');
}
function release(session, token) {
  const file = lockFile(session), { stat, owner } = readLock(file);
  if (owner.token !== token) throw new Error('Startup lock owner changed');
  const current = fs.lstatSync(file);
  if (current.ino !== stat.ino || current.dev !== stat.dev || current.isSymbolicLink() || current.nlink !== 1) throw new Error('Startup lock changed');
  fs.unlinkSync(file);
}
module.exports = { acquire, release };
if (require.main === module) {
  try {
    if (process.argv[2] === 'acquire') process.stdout.write(acquire(path.resolve(process.argv[3]), Number(process.argv[4])));
    else if (process.argv[2] === 'release') release(path.resolve(process.argv[3]), process.argv[4]);
    else throw new Error('Invalid action');
  } catch { process.stderr.write('Cannot safely acquire or release the visual session startup lock\n'); process.exitCode = 1; }
}
