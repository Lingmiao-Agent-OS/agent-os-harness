# Doctor-managed OCR delegation provider

OCR is optional and installed only by an explicitly confirmed Doctor action. It
is not a resident MCP provider or an AIB core hook. Delegation remains the default. Native Review is separately opt-in in an isolated, explicitly authorized execution environment; it never reuses the host login or delegation environment.

## Fixed upstream source

- Project: [alibaba/open-code-review](https://github.com/alibaba/open-code-review).
- Release: **v1.14.4**, commit `d4f568f71d3a9d5c5ec972791b1509e40cd31ad1`.
- License: Apache-2.0; the original license is retained beside this file and
  copied into each private installation.
- Release asset size/digest metadata reviewed 2026-11-26; actual upgraded binary installation and native model acceptance remain NOT_RUN.
- Installation authority: [official static binary installation guide](https://github.com/alibaba/open-code-review/blob/d4f568f71d3a9d5c5ec972791b1509e40cd31ad1/pages/src/content/docs/en/installation.md).
- Delegation contract: [official delegate command](https://github.com/alibaba/open-code-review/blob/d4f568f71d3a9d5c5ec972791b1509e40cd31ad1/cmd/opencodereview/delegate_cmd.go).
- Binary URLs, exact sizes and SHA256 values in `release.json` come from the
  [v1.14.4 official release assets](https://api.github.com/repos/alibaba/open-code-review/releases/tags/v1.14.4).

Doctor downloads these fixed static binaries directly. It does not execute a
remote shell installer, run npm lifecycle hooks, or resolve a mutable `latest`
version. Both official release redirects and the final bytes are checked.
An upgrade installs the pin shipped by the current AIB version; changing this pin
requires a reviewed source and checksum update.

## Use

From the installed plugin, run `scripts/doctor.mjs` with:

```text
--component=ocr --install --json
--component=ocr --install --confirm --json
--component=ocr --upgrade --confirm --json
--component=ocr --repair --confirm --json
--component=ocr --check --json
```

The first command returns a plan without downloading or writing. Installation
requires Git 2.41 or newer. Doctor verifies the asset checksum and then runs the
actual `version`, `delegate preview --format json`, and `delegate rule --format
json` commands in a temporary Git fixture before activation. It does not inspect
or commit the user's worktree during that installation probe. A subsequent
component check probes delegation in the selected project.

The binary and receipt live below the selected host's AIB private data directory
(`AIB_DATA_DIR` overrides that directory). Activation uses an owned `active.json`
record; an existing version remains available during download and verification.
A failed download, checksum, or delegation probe leaves the old active version
unchanged. A transaction lock prevents overlapping installations. A rare failed
rollback is reported with its recovery paths and preserves the lock and backups.

Doctor returns the exact binary path in `actions[].binary` and
`components.ocr.binary`. `dev-review` should use that path for both delegation
commands; installation does not edit the shell PATH or replace an unrelated
system `ocr`. `AIB_OCR_BIN` explicitly selects an existing executable. All
Doctor delegation probes set `OCR_NO_UPDATE=1`, including when checking an
external npm-installed CLI.

For an offline installation, `AIB_OCR_ASSET_FILE` may point to a previously
downloaded official binary. It must match the same platform's pinned size and
SHA256; this does not disable integrity checks. Unsupported platforms or failed
capability checks return an explicit failure and leave manual/host Review as
available alternatives. OCR removal is not implemented by this adapter and
never claims that an external installation was removed.

## Native Review (opt-in)

Use the same pinned binary through providers/ocr/ocr-native.mjs, only inside an
authorized isolated checkout and model gateway. The adapter requires a
request with fixed candidate, delivery and frontier range, tuple digest,
explicit model/budget and approved policy. It validates the v1.14.4 native
run manifest and independent rename-aware Git inventory. Empty comments,
provider success, skipped coverage or budget exit 0 do not authorize shipping.
Do not pass host auth, CNB_TOKEN, user HOME or a raw OCR session to the model
process. OCR raw result and private session remain ephemeral; normalized claims
are untrusted and confidential until the host verifies and sanitizes them.
For remote deployment use the private CNB runner template, never the target
repository's candidate pipeline.
