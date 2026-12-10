#!/usr/bin/env node
// AIB's embedded entry point. Never import the standalone bootstrap/installer.
import path from "node:path";
import os from "node:os";
import { inspectRuntime } from "./scripts/runtime.mjs";

const report = inspectRuntime({ probeNative: true });
if (!report.ok) {
  process.stderr.write(`${JSON.stringify({ code: "AIB_CONTEXT_MODE_NOT_READY", ...report })}\n`);
  process.exit(1);
}

// Set before evaluating the upstream bundle: no standalone lifecycle, upgrade
// polling, independent-plugin maintenance or dependency installation.
process.env.CONTEXT_MODE_EMBEDDED_PLUGIN_TOOLS = "1";
process.env.CONTEXT_MODE_PROJECT_DIR = path.resolve(
  process.env.AIB_PROJECT_ROOT || process.env.CONTEXT_MODE_PROJECT_DIR || process.cwd(),
);
const stateHome = process.platform === "win32"
  ? process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local")
  : process.env.XDG_STATE_HOME || path.join(os.homedir(), ".local", "state");
process.env.CONTEXT_MODE_DIR = path.resolve(
  process.env.AIB_CONTEXT_MODE_DATA_DIR || process.env.CONTEXT_MODE_DIR || path.join(stateHome, "aib", "context-mode"),
);

await import("./_win-no-window.mjs");
const { server, StdioServerTransport, closeEmbeddedRuntime, registerEmbeddedTool } = await import("./server.bundle.mjs");

registerEmbeddedTool("ctx_doctor", {
  title: "Inspect AIB Context Mode Runtime",
  description: "Read-only runtime, pinned dependency and SQLite checks for the AIB embedded provider. Installation, repair and upgrades are managed by /aib:doctor.",
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}, async () => ({ content: [{ type: "text", text: JSON.stringify(inspectRuntime({ probeNative: true }), null, 2) }] }));

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  try { await server.close(); }
  finally {
    closeEmbeddedRuntime();
    process.exit(0);
  }
}
process.stdin.once("end", shutdown);
process.stdin.once("close", shutdown);
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
try {
  await server.connect(new StdioServerTransport());
} catch (error) {
  closeEmbeddedRuntime();
  process.stderr.write(`${JSON.stringify({ code: "AIB_CONTEXT_MODE_START_FAILED", message: error.message })}\n`);
  process.exit(1);
}
