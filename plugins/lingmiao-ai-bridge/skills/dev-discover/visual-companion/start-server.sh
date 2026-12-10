#!/usr/bin/env bash
# Start the brainstorm server and output connection info
# Usage: start-server.sh [--project-dir <path>] [--host <bind-host>] [--url-host <display-host>] [--foreground] [--background]
#
# Starts server on a random high port, outputs JSON with URL.
# Each session gets its own directory to avoid conflicts.
#
# Options:
#   --project-dir <path>  Resolve the project/worktree from this directory.
#                         Defaults to AIB_PROJECT_ROOT or the current project.
#                         Sessions persist in .aib-runtime/brainstorm/.
#   --resume-session <path>  Reuse this project's saved content and event history.
#   --host <bind-host>    Host/interface to bind (default: 127.0.0.1).
#                         Use 0.0.0.0 in remote/containerized environments.
#   --url-host <host>     Hostname shown in returned URL JSON.
#   --idle-timeout-minutes <n>  Shut down after n minutes idle (default 240 = 4h).
#   --open                Auto-open the browser on the first screen (use only
#                         after the user approves the visual companion).
#   --foreground          Run server in the current terminal (no backgrounding).
#   --background          Force background mode (overrides Codex auto-foreground).

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Parse arguments
PROJECT_DIR=""
RESUME_SESSION=""
FOREGROUND="false"
FORCE_BACKGROUND="false"
BIND_HOST="127.0.0.1"
URL_HOST=""
IDLE_TIMEOUT_MINUTES=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --project-dir)
      PROJECT_DIR="$2"
      shift 2
      ;;
    --resume-session)
      if [[ -z "${2:-}" ]]; then echo '{"error":"--resume-session requires a session directory"}'; exit 1; fi
      RESUME_SESSION="$2"
      shift 2
      ;;
    --host)
      BIND_HOST="$2"
      shift 2
      ;;
    --url-host)
      URL_HOST="$2"
      shift 2
      ;;
    --idle-timeout-minutes)
      IDLE_TIMEOUT_MINUTES="$2"
      shift 2
      ;;
    --open)
      export BRAINSTORM_OPEN=1
      shift
      ;;
    --foreground|--no-daemon)
      FOREGROUND="true"
      shift
      ;;
    --background|--daemon)
      FORCE_BACKGROUND="true"
      shift
      ;;
    *)
      echo "{\"error\": \"Unknown argument: $1\"}"
      exit 1
      ;;
  esac
done

if [[ -z "$URL_HOST" ]]; then
  if [[ "$BIND_HOST" == "127.0.0.1" || "$BIND_HOST" == "localhost" ]]; then
    URL_HOST="localhost"
  else
    URL_HOST="$BIND_HOST"
  fi
fi

if [[ -n "$IDLE_TIMEOUT_MINUTES" ]]; then
  if ! [[ "$IDLE_TIMEOUT_MINUTES" =~ ^[0-9]+$ ]] || [[ "$IDLE_TIMEOUT_MINUTES" -lt 1 ]]; then
    echo "{\"error\": \"--idle-timeout-minutes must be a positive integer\"}"
    exit 1
  fi
  export BRAINSTORM_IDLE_TIMEOUT_MS=$(( IDLE_TIMEOUT_MINUTES * 60 * 1000 ))
fi

is_windows_like_shell() {
  case "${OSTYPE:-}" in
    msys*|cygwin*|mingw*) return 0 ;;
  esac
  if [[ -n "${MSYSTEM:-}" ]]; then
    return 0
  fi
  local uname_s
  uname_s="$(uname -s 2>/dev/null || true)"
  case "$uname_s" in
    MSYS*|MINGW*|CYGWIN*) return 0 ;;
  esac
  return 1
}

# Some environments reap detached/background processes. Auto-foreground when detected.
if [[ -n "${CODEX_CI:-}" && "$FOREGROUND" != "true" && "$FORCE_BACKGROUND" != "true" ]]; then
  FOREGROUND="true"
fi

# Windows/Git Bash reaps nohup background processes. Auto-foreground when detected.
if [[ "$FOREGROUND" != "true" && "$FORCE_BACKGROUND" != "true" ]]; then
  if is_windows_like_shell; then
    FOREGROUND="true"
  fi
fi

# Session files (server.log, server-info, .last-token) embed the session key —
# keep everything this script and the server create owner-only.
umask 077

# Generate unique session directory
SESSION_ID="$$-$(date +%s)"

# Resolve before cd'ing to the installed plugin. Subdirectory invocation uses
# the current Git worktree, while AIB_PROJECT_ROOT remains an explicit override.
if [[ -n "$PROJECT_DIR" ]] && ! mkdir -p -- "$PROJECT_DIR"; then
  echo '{"error": "Cannot create --project-dir"}'
  exit 1
fi
STORAGE_HELPER="$SCRIPT_DIR/../../../scripts/lib/project-storage.mjs"
if ! BRAINSTORM_ROOT="$(node "$STORAGE_HELPER" --root "${PROJECT_DIR:-$PWD}" --runtime brainstorm)"; then
  echo '{"error": "Cannot resolve the AIB brainstorm runtime directory"}'
  exit 1
fi
SESSION_DIR="${BRAINSTORM_ROOT}/${SESSION_ID}"
if [[ -n "$RESUME_SESSION" ]]; then
  if ! SESSION_DIR="$(node --input-type=module - "$STORAGE_HELPER" "$BRAINSTORM_ROOT" "$RESUME_SESSION" <<'NODE'
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const helper = await import(pathToFileURL(process.argv[2]).href);
const base = path.resolve(process.argv[3]);
const supplied = path.resolve(process.argv[4]);
const name = path.basename(supplied);
if (path.dirname(supplied) !== base || !/^[a-zA-Z0-9][a-zA-Z0-9._-]+$/.test(name)) throw new Error('Resume session must belong to this project/worktree');
const project = path.dirname(path.dirname(base));
const checked = helper.runtimePath(project, 'brainstorm', name);
if (!fs.statSync(checked).isDirectory()) throw new Error('Resume session is absent');
for (const item of ['content', 'state', 'state/server.pid', 'state/server.log', 'state/server-instance-id', 'state/server-info', 'state/server-stopped', 'state/events']) {
  const file = helper.runtimePath(project, 'brainstorm', name, item);
  if (item.startsWith('state/') && fs.existsSync(file)) { const stat = fs.lstatSync(file); if (!stat.isFile() || stat.nlink !== 1) throw new Error('Unsafe session state file'); }
}
const pidFile = path.join(checked, 'state/server.pid');
if (fs.existsSync(pidFile)) {
  const text = fs.readFileSync(pidFile, 'utf8').trim();
  if (!/^[1-9][0-9]*$/.test(text)) throw new Error('Unrecognized session PID; preserve for inspection');
  try { process.kill(Number(text), 0); throw new Error('Session is still running'); }
  catch (error) { if (error.code !== 'ESRCH') throw error; }
}
process.stdout.write(checked);
NODE
  )"; then echo '{"error":"Cannot safely resume the requested session"}'; exit 1; fi
fi
# Persist the bound port and key per worktree so an open browser can reconnect.
if ! BRAINSTORM_PORT_FILE="$(node "$STORAGE_HELPER" --root "${PROJECT_DIR:-$PWD}" --runtime brainstorm --runtime .last-port)" \
  || ! BRAINSTORM_TOKEN_FILE="$(node "$STORAGE_HELPER" --root "${PROJECT_DIR:-$PWD}" --runtime brainstorm --runtime .last-token)"; then
  echo '{"error": "Cannot validate brainstorm port/token state paths"}'
  exit 1
fi
export BRAINSTORM_PORT_FILE BRAINSTORM_TOKEN_FILE

STATE_DIR="${SESSION_DIR}/state"
PID_FILE="${STATE_DIR}/server.pid"
LOG_FILE="${STATE_DIR}/server.log"
SERVER_ID_FILE="${STATE_DIR}/server-instance-id"

# Create fresh session directory with content and state peers
mkdir -p "${SESSION_DIR}/content" "$STATE_DIR"

# Cover every instance/PID mutation with one session startup lock. A second
# launcher must not pass a stale PID check while the first is still publishing.
STARTUP_LOCK_HELPER="$SCRIPT_DIR/startup-lock.cjs"
if ! STARTUP_LOCK_TOKEN="$(node "$STARTUP_LOCK_HELPER" acquire "$SESSION_DIR" "$$")"; then
  echo '{"error":"Session startup is already active or cannot be safely recovered"}'
  exit 1
fi
release_startup_lock() {
  if [[ -n "$STARTUP_LOCK_TOKEN" ]]; then
    node "$STARTUP_LOCK_HELPER" release "$SESSION_DIR" "$STARTUP_LOCK_TOKEN" >/dev/null 2>&1 || true
    STARTUP_LOCK_TOKEN=""
  fi
}
trap release_startup_lock EXIT

# Recheck after acquiring: another launcher may have completed since the
# read-only resume inspection above. Never mutate a live session's identity.
if [[ -f "$PID_FILE" ]]; then
  old_pid=$(cat "$PID_FILE")
  if [[ "$old_pid" =~ ^[0-9]+$ ]] && kill -0 "$old_pid" 2>/dev/null; then
    echo '{"error":"Session is still running; use its existing connection info"}'
    exit 1
  fi
  rm -f "$PID_FILE"
fi

SERVER_ID=""
if [[ -r /dev/urandom ]]; then
  SERVER_ID="$(od -An -N24 -tx1 /dev/urandom 2>/dev/null | tr -d ' \n' || true)"
fi
if ! [[ "$SERVER_ID" =~ ^[A-Za-z0-9_-]{32,64}$ ]]; then
  SERVER_ID="$(printf '%08x%08x%08x%08x' "$$" "$(date +%s)" "${RANDOM:-0}" "${RANDOM:-0}")"
fi
printf '%s\n' "$SERVER_ID" > "$SERVER_ID_FILE"
chmod 600 "$SERVER_ID_FILE" 2>/dev/null || true

rm -f "$STATE_DIR/server-stopped"

cd "$SCRIPT_DIR" || exit 1

# Resolve the harness PID (grandparent of this script).
# $PPID is the ephemeral shell the harness spawned to run us — it dies
# when this script exits. The harness itself is $PPID's parent.
OWNER_PID="$(ps -o ppid= -p "$PPID" 2>/dev/null | tr -d ' ')"
if [[ -z "$OWNER_PID" || "$OWNER_PID" == "1" ]]; then
  OWNER_PID="$PPID"
fi

# Windows/MSYS2: Node.js cannot see POSIX PIDs from the MSYS2 namespace.
# Passing a PID node cannot verify causes server to log owner-pid-invalid
# and self-terminate at the 60-second lifecycle check. Clear it so the
# watchdog is disabled and the idle timeout becomes the only shutdown trigger.
if is_windows_like_shell; then
  OWNER_PID=""
fi

# Foreground mode for environments that reap detached/background processes.
if [[ "$FOREGROUND" == "true" ]]; then
  env BRAINSTORM_DIR="$SESSION_DIR" BRAINSTORM_HOST="$BIND_HOST" BRAINSTORM_URL_HOST="$URL_HOST" BRAINSTORM_OWNER_PID="$OWNER_PID" node server.cjs "--brainstorm-server-id=$SERVER_ID" &
  SERVER_PID=$!
  echo "$SERVER_PID" > "$PID_FILE"
  release_startup_lock
  wait "$SERVER_PID"
  exit $?
fi

# Start server, capturing output to log file
# Use nohup to survive shell exit; disown to remove from job table
nohup env BRAINSTORM_DIR="$SESSION_DIR" BRAINSTORM_HOST="$BIND_HOST" BRAINSTORM_URL_HOST="$URL_HOST" BRAINSTORM_OWNER_PID="$OWNER_PID" node server.cjs "--brainstorm-server-id=$SERVER_ID" > "$LOG_FILE" 2>&1 &
SERVER_PID=$!
disown "$SERVER_PID" 2>/dev/null
echo "$SERVER_PID" > "$PID_FILE"
release_startup_lock

# Wait for server-started message (check log file)
for _ in {1..50}; do
  if grep -q "server-started" "$LOG_FILE" 2>/dev/null; then
    # Verify server is still alive after a short window (catches process reapers)
    alive="true"
    for _ in {1..20}; do
      if ! kill -0 "$SERVER_PID" 2>/dev/null; then
        alive="false"
        break
      fi
      sleep 0.1
    done
    if [[ "$alive" != "true" ]]; then
      echo "{\"error\": \"Server started but was killed. Retry in a persistent terminal with: $SCRIPT_DIR/start-server.sh${PROJECT_DIR:+ --project-dir $PROJECT_DIR} --host $BIND_HOST --url-host $URL_HOST --foreground\"}"
      exit 1
    fi
    grep "server-started" "$LOG_FILE" | head -1
    exit 0
  fi
  sleep 0.1
done

# Timeout - server didn't start
echo '{"error": "Server failed to start within 5 seconds"}'
exit 1
