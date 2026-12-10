# Skill Metadata Guard

Optional, read-only maintenance audit. It is not registered in the six core Hooks.
Native names come from `config/aib-routes.json` plus `go`; there is no second whitelist.

Run `node <plugin-root>/hooks/skill-metadata-guard/check-disable-flag.js --check`.
The plugin root is resolved from its own installation or `AIB_PLUGIN_ROOT` /
`CLAUDE_PLUGIN_ROOT`. The project root is explicitly `AIB_PROJECT_ROOT`, the host
payload cwd, or the current cwd; it is never inferred from a cache parent.

The audit reads immediate Skill directories in the plugin and selected project's
`.claude/skills`. Symlinked files are skipped. Unknown Skills produce a warning;
missing frontmatter or disabled native Skills produce an error. No Skill is edited.
The CLI returns JSON and exits nonzero on errors. The legacy Skill-event input
remains a read-only diagnostic on stderr.

Historical material on the archive branch is outside the scan and runtime discovery.
