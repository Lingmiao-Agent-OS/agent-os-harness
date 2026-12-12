import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const inventory = {
  "dev-build": [
    "execution-modes.md",
    "implementation-contracts.md"
  ],
  "dev-verify": [
    "evidence-format.md",
    "surface-probes.md",
    "phase-recovery.md",
    "ci-observation.md"
  ],
  "dev-review": [
    "review-record-example.md",
    "candidate-and-ocr-delegation.md",
    "review-axes.md",
    "adaptive-review-receipts.md",
    "ocr-native-and-cnb.md"
  ],
  "dev-ship": [
    "delivery-record-format.md",
    "target-procedures.md",
    "candidate-and-provider-receipts.md",
    "release-and-rollback.md"
  ],
  "dev-blueprint": [
    "artifact-composition.md",
    "validation-commands.md"
  ],
  "dev-debug": [
    "record-examples.md",
    "diagnostic-probes.md",
    "specialized-observations.md",
    "zentao.md",
    "immutable-v2-receipts.md",
    "memory-closure.md"
  ],
  "dev-discover": [
    "research-runner.md",
    "source-intake.md",
    "interaction-examples.md",
    "source-capabilities.md"
  ],
  "dev-doc": [
    "document-shapes.md",
    "historical-migration.md",
    "context-refresh.md",
    "candidate-doc-audit.md"
  ],
  "dev-mvp": [
    "contract-example.md",
    "architecture-profile.md",
    "foundation-execution.md",
    "extraction-guardrails.md"
  ],
  "dev-prototype": [
    "baseline-format.md",
    "prototype-shapes.md",
    "state-and-visual-matrices.md",
    "design-provider.md",
    "browser-audit.md"
  ],
  "dev-refine": [
    "boundary-formats.md",
    "business-scenario-matrices.md",
    "boundary-validation.md"
  ],
  "dev-spec": [
    "spec-format-and-examples.md",
    "enhanced-feature-links.md",
    "reconciliation-checklist.md"
  ],
  "dev-tasks": [
    "dag-formats.md",
    "decomposition-and-execution.md",
    "dependency-projection.md",
    "enhanced-planning-contract.md"
  ]
};
const gates = {
  "dev-build": [
    "does not run a full repository Code Review",
    "dev-build → dev-verify → dev-review → dev-ship",
    "frontier.ready",
    "trackerVerification: NOT_RUN",
    "Red",
    "Green",
    "coordinator",
    "current-candidate",
    "checkpoint.json",
    "taskPlanDigest",
    "approvalCandidates",
    "two unsuccessful",
    "rerun required checks",
    "dev-verify"
  ],
  "dev-verify": [
    "does not perform a full repository Code Review",
    "dev-build → dev-verify → dev-review → dev-ship",
    "Derived Verification Matrix",
    "Baseline, candidate, and scope freeze",
    "Adaptive verification profiles",
    "CI observation protocol without a watcher",
    "Browser, host, and retry lifecycle",
    "Resume and handoff integrity",
    "Failure and return matrix",
    "diff-aware",
    "quick",
    "targeted",
    "full",
    "regression",
    "omitted surface",
    "same-surface prior baseline",
    "two identical completed successful observations",
    "If the head or base changes, discard the snapshot",
    "superseded by a newer attempt",
    "required acceptance",
    "dev-review",
    "worktree",
    "bounded polling",
    "never treated as PASS",
    "Playwright",
    "validate-evidence.mjs",
    "verificationHandoff",
    "--mode freeze",
    "docCoverage.categories",
    "candidateEvidenceRefs"
  ],
  "dev-review": [
    "read-only",
    "reviewRelation.resolvedFindings",
    "PASS, WAIVED, FAIL, BLOCKED, or NOT_RUN",
    "critical/high",
    "validate-review.mjs",
    "reviewTuple",
    "--mode tuple",
    "complete file inventory",
    "waiver cannot waive missing required file or",
    "Verify evidence",
    "dev-build",
    "dev-verify",
    "dev-ship",
    "OCR delegation",
    "CNB",
    "Doctor",
    "Three failed repairs"
  ],
  "dev-ship": [
    "candidate SHA",
    "bounded timeout",
    "CHANGELOG",
    "validate-delivery.mjs",
    "validate-review.mjs",
    "preflight → candidate → review → documentation → target → wait → smoke → receipt → retrospective",
    "explicitly requested in current instruction",
    "approvalRecord",
    "shipRef/candidateId/target/environment/operation",
    "BLOCKED/UNKNOWN",
    "ROLLBACK_PENDING",
    "docAudit",
    "Required checks cannot be waived by a Bug Record",
    "Plane / Agent-OS"
  ],
  "dev-blueprint": [
    "dev-discover → dev-prototype → dev-blueprint → dev-mvp",
    "## Blueprint set contract",
    "blueprint-set/v1",
    "validate-blueprint-contract.mjs",
    "validate-blueprint-set.mjs",
    "validate-blueprint.mjs",
    "--previous-root",
    "stable IDs",
    "AD-N",
    "Binds",
    "Prevents",
    "[ASSUMPTION]",
    "prototype.status: not-provided",
    "hostVerification: NOT_RUN",
    ".aib-runtime/blueprint/<slug>/memlog.md",
    "tenant-scoped",
    "No duplicate Spec/DAG"
  ],
  "dev-debug": [
    "## The diagnosis law",
    "Do not propose or apply a fix before root-cause investigation",
    "dev-debug/v2",
    "validate-bug-record.mjs",
    "rootCause",
    "sourceCommit",
    "fixCommit",
    "candidateSha",
    "failureFingerprint",
    "failureEquivalence",
    "regressionPairs",
    "three consecutive failed repairs",
    "architectureReviews",
    "candidateEvidenceRefs",
    "--origin-index",
    "bugDigest",
    "only explicit transient",
    "Never restamp",
    "Plane / Agent-OS",
    "Memory failure",
    "project-scoped",
    "dev-verify",
    "dev-review",
    "dev-ship"
  ],
  "dev-discover": [
    "研究防火墙",
    "没有可追溯来源",
    "不能把整份原文塞入主上下文",
    "`draft`",
    "`process`",
    "`run`",
    "`codebase`",
    "`refresh`",
    "`deepen`",
    ".aib-runtime/discovery/<slug>/<run-id>/",
    "sources/",
    "digests/",
    "claims.jsonl",
    "status.json",
    "discovery-run.mjs",
    "--expected-revision",
    "hostVerification NOT_RUN",
    "目标挑战",
    "假设挑战",
    "价值挑战",
    "替代方案",
    "场景推演",
    "边界与异常",
    "成功标准",
    "每轮只推进一个会改变产出方向的关键问题",
    "意图和动机尚不清楚时",
    "不预设选项、答案或推荐",
    "不为凑数生成伪选项",
    "首次启用前单独征得同意",
    "不能宣称原生选择成功",
    "不把新建 session 当作恢复",
    "不设置固定提问轮数",
    "不能用假设或“用户没反对”冒充批准",
    "brainstorm-design.md",
    "visual-companion",
    "deferred",
    "rejected",
    "open-questions.md"
  ],
  "dev-doc": [
    "contract: dev-doc/v2",
    "statusAuthority: Plane/Agent-OS",
    "## 契约",
    "### 2. `context` 模式",
    "## 写入和确认边界",
    "## 文档与项目上下文的边界",
    "--check-docs",
    "--doc-plan --confirm --approval=<原 token>",
    "approvalToken",
    "--doc-progress=<token>",
    "unexpected",
    "不全局 reset/clean",
    "validate-project-context.mjs inspect",
    "Graphify：",
    "--component=graphify --analyze --confirm --json",
    "docCoverage.categories",
    "docCoverage.paths",
    "validate-doc-impact.mjs check",
    "docAudit",
    "冻结后只读",
    "不套旧 PASS"
  ],
  "dev-mvp": [
    "## Required outcome",
    "## Architecture profile",
    "### Process and module boundary",
    "### Authentication and tenant context",
    "### API and error contract",
    "### Health, telemetry, and operations",
    "### 7. Build one first real loop",
    "### 8. Verify and hand off",
    "## Evolution guardrails",
    "validate-mvp-contract.mjs",
    "mvp-contract-mechanics",
    "hostVerification: NOT_RUN",
    "native RLS",
    "client tenant ID never authority",
    "real authenticated read and write",
    "not mocks"
  ],
  "dev-prototype": [
    "prototype necessity gate",
    "scopeModes: product, surface, logic",
    "prototypeVersion",
    "PENDING",
    "?variant=",
    "PAGE-N",
    "STATE-N",
    "EVENT-N",
    "validate-prototype.mjs",
    "prototype-audit.mjs",
    "composition",
    "## Target surfaces and global interaction inventory",
    "pc",
    "mobile-web",
    "wechat-mini-program",
    "dingtalk-mini-program",
    "OVERLAY-*",
    "`modal`",
    "`dialog`",
    "`drawer`",
    "`popover`",
    "`toast`",
    "`confirm`",
    "`alert`",
    "`global-error`",
    "Browser `alert()`, `confirm()`, and `prompt()` are forbidden",
    "A Web Playwright result never proves",
    "artifact-draw",
    "artifact-diag"
  ],
  "dev-refine": [
    "dev-refine/v1",
    "feature-boundary.md",
    "docs-impact.md",
    "stable IDs",
    "security > api > ops > adr > readme > changelog > none",
    "## Adaptive clarification (shared protocol)",
    "source-qualified OQ IDs",
    "high-impact rules remain BLOCKED",
    "an allow and deny case",
    "validate-feature-set.mjs",
    "validate-feature.mjs",
    "feature-boundary-set-mechanics",
    "hostVerification: NOT_RUN",
    "validate intent read-only",
    "cold implementer",
    "dev-prototype",
    "dev-spec"
  ],
  "dev-spec": [
    "sole authority",
    "dev-spec/v1",
    "## Adaptive contract clarification",
    "No second discovery interview",
    "approved it",
    "does not grant permission to",
    "AIB_FEATURE_LINKS_START",
    "AIB_FEATURE_LINKS_END",
    "feature-links/v1",
    "featureSourceDigest('uiFidelity', content)",
    "retired",
    "--enhanced",
    "--previous",
    "validate-feature-set.mjs",
    "feature-spec-sha256:<digest>",
    "featureSpecDigest",
    "targetProfile",
    "wechat-mini-program",
    "dingtalk-mini-program",
    "PAGE/STATE/EVENT/OVERLAY",
    "Web evidence is not mini-program evidence",
    "docs-impact.md",
    "dev-tasks"
  ],
  "dev-tasks": [
    "one authoritative, lightweight Task DAG",
    "AIB_TASK_DAG_START",
    "AIB_TASK_DAG_END",
    "statusAuthority: Plane / Agent-OS",
    "validate-task-dag.mjs",
    "frontier",
    "human-gated",
    "## Adaptive planning and clarification",
    "## Code Map, adaptive depth and independent outcomes",
    "Default to no pseudocode",
    "AIB_TASK_DEPENDENCIES_START",
    "AIB_TASK_DEPENDENCIES_END",
    "dependencyMermaid",
    "diagramStatus MATCH",
    "task-planning/v1",
    "--previous-dag",
    "taskPlanDigest",
    "featureSpecDigest",
    "parallelCandidatePairs",
    "parallelConflicts",
    "approvalCandidates",
    "Never change executionMode to evade gate",
    "Coordinator alone updates canonical DAG",
    "No automatic approval or implementation from machine PASS"
  ]
};
const budgets = {
  "dev-build": 20480,
  "dev-verify": 22528,
  "dev-review": 21504,
  "dev-ship": 22528,
  "dev-blueprint": 15360,
  "dev-debug": 26624,
  "dev-discover": 25600,
  "dev-doc": 20480,
  "dev-mvp": 15360,
  "dev-prototype": 20480,
  "dev-refine": 20480,
  "dev-spec": 26624,
  "dev-tasks": 26624
};
const read = file => fs.readFileSync(file, 'utf8');
const core = name => read(path.join(plugin, 'skills', name, 'SKILL.md'));
const refLinks = body => [...body.matchAll(/\[[^\]\n]+\]\((references\/[^)\s]+)\)/g)].map(m => m[1]);

test('delivery Skill references are installed, directly reachable and conditionally loaded', () => {
  for (const [name, expected] of Object.entries(inventory)) {
    const dir = path.join(plugin, 'skills', name);
    const body = core(name);
    const links = refLinks(body);
    const refDir = path.join(dir, 'references');
    assert.ok(!fs.lstatSync(refDir).isSymbolicLink(), name);
    assert.deepEqual([...new Set(links)].sort(), expected.map(f => 'references/' + f).sort(), name);
    assert.deepEqual(fs.readdirSync(refDir).sort(), [...expected].sort(), name + ': orphan/missing reference');
    for (const link of links) {
      assert.match(link, /^references\/[a-z0-9-]+\.md$/);
      const file = path.join(dir, link);
      assert.ok(fs.lstatSync(file).isFile() && !fs.lstatSync(file).isSymbolicLink(), file);
      assert.equal(path.dirname(fs.realpathSync(file)), fs.realpathSync(refDir));
      assert.match(read(file), /\*\*Load trigger:\*\* Read /);
      assert.match(body, /Read only the linked reference whose trigger applies/);
      assert.match(body, /do not preload all references or source-record\.md/);
    }
    for (const protocol of ['requirement-clarification.md', 'host-adapters.md']) {
      assert.ok(body.includes('../../protocols/' + protocol));
      assert.ok(fs.statSync(path.join(plugin, 'protocols', protocol)).isFile());
    }
  }
});

test('core gates and interaction/authority boundaries remain in SKILL.md', () => {
  for (const [name, expected] of Object.entries(gates)) {
    const body = core(name);
    for (const anchor of [...expected, 'AskUserQuestion', 'Visual Companion', 'separate consent', 'Never fake approval', 'checkpoint/handoff', 'Core gates remain mandatory']) {
      assert.ok(body.includes(anchor), name + ': missing core gate ' + anchor);
    }
    assert.ok(Buffer.byteLength(body, 'utf8') <= budgets[name], name + ': core prompt budget');
    assert.doesNotMatch(body, /archive\/|staging\/core\//);
  }
});

test('registered upstream implementation anchors remain reachable in core Skills', () => {
  const registry = JSON.parse(read(path.join(plugin, 'config/upstream-capabilities.json')));
  for (const entry of registry.skills.filter(item => Object.hasOwn(inventory, item.skill))) {
    for (const cap of entry.capabilities) {
      for (const impl of cap.implementations || []) {
        if (impl.path === 'skills/' + entry.skill + '/SKILL.md' && impl.anchor) {
          assert.ok(core(entry.skill).includes(impl.anchor), entry.skill + '/' + cap.id + ': ' + impl.anchor);
        }
      }
    }
  }
});

test('progressive context inventory covers every active dev Skill', () => {
  const names = fs.readdirSync(path.join(plugin, 'skills'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && entry.name.startsWith('dev-') &&
      fs.existsSync(path.join(plugin, 'skills', entry.name, 'SKILL.md')))
    .map(entry => entry.name).sort();
  assert.deepEqual(Object.keys(inventory).sort(), names);
  assert.deepEqual(Object.keys(gates).sort(), names);
  assert.deepEqual(Object.keys(budgets).sort(), names);
});
