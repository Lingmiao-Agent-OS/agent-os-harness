# ADR-0005 migration map

| Legacy entry | Native target | Default state |
|---|---|---|
| `prototype` | `dev-prototype` | retired alias |
| `draw` | `artifact-draw` | retired alias |
| `aib-diagram-design` | `artifact-diag` | retired alias |
| `aib-ppt` | `artifact-ppt` | retired alias |
| `bmad-document-project` | `dev-doc context` | retired alias |
| `superpowers-systematic-debugging` | `dev-debug` | retired alias |
| `workflow`, `opsx-*` | native contract and Task DAG | retired |
| `bmad-*`, `superpowers-*`, `gstack-*` | absorbed by native Skills | retired default |
| `tas-*`, `uupm-*`, `zentao-*`, Lark/Jeecg | Doctor-managed optional components | excluded default |

Compatibility aliases are accepted only by migration diagnostics. They are not emitted by menus or route summaries.

## 历史资产

旧 Skill 和命令已从 main 删除。完整快照保存在 `archive/main-before-archive-removal-2026-11-21` 分支。迁移别名仍保留在路由注册表中，仅供 Doctor 诊断，不会重新发现或注册旧入口。
