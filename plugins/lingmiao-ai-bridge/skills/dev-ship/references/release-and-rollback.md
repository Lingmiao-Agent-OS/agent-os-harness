# release and rollback

**Load trigger:** Read before version/tag/release, migration, rollout or rollback.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

## Release, migration, rollout and rollback

Release policy is project data, not a hard-coded bump rule. Before writing a
version or tag, classify the candidate as fresh, already existing for the same
candidate, stale drift, unexpected drift or queue conflict. Reuse an exact
existing result; stop on conflicting results. Run the documentation audit on
every Ship, including reruns, existing PRs and docs-only changes.

When a migration is detected, record a retained plan and digest, compatibility
assessment, dry-run result, lock/backup risk, forward strategy and rollback
strategy. Prefer `expand -> migrate -> verify -> contract`. An irreversible
migration requires explicit approval and a backup/PITR or staged recovery
plan. The Skill does not invent a migration engine or silently run a down
migration.

Staging, canary and production are separate target observations. A deployment
passes only when the candidate SHA, artifact digest, deployment revision and
environment match, and the target health and business Smoke evidence pass.
HTTP 200 from an old revision is not proof.

Rollback is explicit. Keep the original failure and inspect the actual landed
merge shape before preparing a revert. Protected branches use a revert PR when
direct push is refused. Unknown merge shape, conflicts, failed rollback
deployment or unverified health remains `ROLLBACK_PENDING`; do not force push,
bypass protection or claim recovery from an old healthy site.
