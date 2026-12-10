# baseline format

**Load trigger:** Read when constructing or updating prototype-baseline and visual contract metadata.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

Every baseline records at least these fields.

| Field | Required content |
| --- | --- |
| `contractVersion` | `dev-prototype/v1` |
| `projectRef` | Repository or project identity and inspected revision |
| `prototypeVersion` | Commit, tag, URL revision, or explicit `[UNVERSIONED]` |
| `question` | One sentence describing the visual or interaction decision |
| `entryPoint` | Route, file, or URL and the command used to run it |
| `pages` | Stable page IDs, purpose, route, and linked states |
| `states` | Loading, empty, populated, error, permission, success, and relevant edge states |
| `events` | User event, visible feedback, navigation, and resulting state |
| `responsive` | Viewport classes, layout changes, and overflow behavior |
| `visual` | Tokens, hierarchy, components, icon and motion rules |
| `evidence` | Screenshots, walkthrough notes, audit output, and observed date |
| `approval` | Reviewer, decision, approved version, and unresolved questions |
| `next` | `dev-blueprint`, `dev-refine`, `artifact-draw`, `artifact-diag`, or `dev-discover` |

For new or revised baselines, also record `scope` (`product`, `surface`, or
`logic`), the `decisionFrontier`, and the review history. These additions are
backward-compatible: an older baseline may be adopted first and enriched by the
next evidence update.

Unknown values stay labelled `[UNKNOWN]`, assumptions stay labelled
`[ASSUMPTION]`, and a missing approval stays `PENDING`. Do not infer approval
from a screenshot or from the fact that a page renders.
