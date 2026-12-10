# diagnostic probes

**Load trigger:** Read when selecting a nontrivial reproduction loop, ranked hypotheses or boundary probes.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 2. Build a tight feedback loop

Spend most of the early run making one fast, deterministic, agent-runnable
command or interaction go red on this exact symptom. Prefer, in order:

1. a failing test at the public seam that reaches the defect
2. a curl or HTTP script against an isolated development server
3. a CLI command with a fixture and a known-good output
4. a headless browser flow asserting the DOM, console, network, or timing
5. a replayed request, payload, event log, or trace
6. a minimal throwaway harness
7. a property or fuzz loop for intermittent wrong output
8. a `git bisect run` harness between known-good and known-bad revisions
9. a differential run comparing versions or configurations
10. a structured human-in-the-loop script as a last resort

The loop must assert the user's exact failure, not merely that a process starts.
Run it once before forming a theory and save the invocation, exit/status,
stdout, stderr, initial state, final state, and safe artifact path. For a flaky
issue, raise the reproduction rate with repeated or parallel triggers, stress,
controlled timing, or a fixed seed. If no red-capable loop can be built, stop
hypothesizing, record what was attempted, and request the missing environment or
redacted artifact in the handoff.

---

### 4. Form and rank hypotheses

In standard/strict record three to five initial hypotheses before testing any of them; quick may record one directly evidenced hypothesis. Rank them and state
a falsifiable prediction for each.

```text
H-01 — <cause>. Prediction: if <probe/change>, the symptom will <change>.
H-02 — <cause>. Prediction: if <probe/change>, the symptom will <change>.
```

Put the list in the Bug Record and show it to the user when their domain
knowledge could change the order. Do not wait indefinitely for a response when
the evidence is sufficient to proceed. A theory without a prediction is a note
to sharpen, not a probe to run.

### 5. Probe one variable at a time

For each hypothesis, record the probe, prediction, exact command or interaction,
observed output, status, and conclusion. Prefer a debugger or REPL inspection,
then targeted boundary logs. In a multi-component path such as CI → build →
signing or browser → API → database, inspect what enters and exits each
boundary, configuration propagation, and state at each layer before changing
code.

Tag temporary logs with a unique prefix such as `[DEBUG-<bugRef>-<run>]` and
remove every tagged line before completion. Never log secrets. For a
performance regression, establish a fixed workload and baseline timing,
percentile, allocation, query plan, or profile first. Use a bisect or controlled
comparison when it can distinguish the regression. Logs alone do not prove a
performance cause.

Trace a deep failure backward through the call stack and data flow until the
first bad value or state transition is found. Compare a working example or
known-good revision with the broken path and list every material difference.
