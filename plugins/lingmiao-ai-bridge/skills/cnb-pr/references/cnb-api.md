# cnb.cool API 速查

> 脚本是 `scripts/cnb-pr.py`（纯 Python 3 stdlib），不是 `.sh`。常见路径——创建 / 更新 / 合并 PR——脚本里都有现成的子命令（`create` / `patch` / `merge`），先翻 `../SKILL.md`。本速查只用于脚本能力之外的需求（批量改 reviewer、查 PR diff、按 label 过滤、关闭 PR 等）。

## 主机与认证

- API 域名：`https://api.cnb.cool`（**不是** `https://cnb.cool/api/v4`，后者会回 HTML）
- Web 域名：`https://cnb.cool`
- 认证：HTTP Basic，`cnb:<TOKEN>`（即 `curl -u cnb:$TOKEN`）。`PRIVATE-TOKEN` / `Authorization: Bearer` 都不被接受
- 每次请求必须带 `Accept: application/json`，否则 406：`either of 'application/json' or 'application/vnd.cnb.api+json' content type supported`

## 项目路径

cnb 用**完整路径**而不是数字 ID，且支持 group/subgroup：

```
{API_HOST}/{owner_path}/{repo}/-/{resource}
```

例：`https://api.cnb.cool/lingmiaoai.com/CC/EXTENDS/Kiro-account-manager/-/pulls`

`owner_path` 可以含 `/`（多级 group），不要做 url-encode（cnb 路径就是字面 `/`）。

## Pull Request

cnb 把 GitHub 的 "Pull Request" 与 GitLab 的 "Merge Request" 都叫 `pulls`。

### 列出

```
GET /-/pulls?state=open|closed|merged|all&head=<branch>&base=<branch>
```

返回数组。空数组用于判断"是否已有同 source_branch 的 PR"。

### 创建

```
POST /-/pulls
Content-Type: application/json

{
  "title": "...",         // 必填，≥2 字符
  "body":  "...",         // markdown
  "head":  "feat/xxx",    // 源分支（必须已 push 到 origin）
  "base":  "main",        // 目标分支
  "is_wip": false         // true = 草稿
}
```

成功返回 200/201，body 含 `number` `state` `title` `body` `author` `head` `base` `mergeable_state` `is_wip`。

注意：响应里**没有显式的 html_url**，PR 网页地址需要拼：

```
https://cnb.cool/{owner_path}/{repo}/-/pulls/{number}
```

### 单个

```
GET    /-/pulls/{number}
PATCH  /-/pulls/{number}        // 改 title / body / state
```

### 合并

```
PUT /-/pulls/{number}/merge
Content-Type: application/json

{
  "merge_style":   "merge|squash|rebase",  // 必填 —— 字段名是 merge_style，不是 merge_method
  "commit_title":  "...",                  // 必填，>=2 字符，merge commit 第一行
  "commit_message": "..."                  // 可选，merge commit 的 body
}
```

成功返回：

```json
{ "sha": "<merge commit sha>", "merged": true, "message": "Pull Request successfully merged" }
```

常见报错：

| errcode | http | 修法 |
|---|---|---|
| `2000009` | 400 | `parameter merge_style must be one of merge, squash, rebase`：字段名错（曾经文档写成 `merge_method`） |
| `2000001` | 400 | `commit_title is required`：必须传 `commit_title` |

> 注意：cnb 的 PR `mergeable_state` 字段在新建 PR 后短时间内可能仍是 `unknown`，需要 GET 一次刷新；脚本 `cnb-pr.py merge <N>` 会先 `GET /-/pulls/{n}` 确认 `state=open` 且非 WIP，再 PUT。

## 常见 errcode

| errcode | 含义 | 典型修法 |
|---|---|---|
| 5 | Resource not found | 路径拼错 / 项目不存在 / 无访问权限 |
| 16 | user is not logged on | 没带 basic auth 或 token 写错；注意必须是 `cnb:<TOKEN>` |
| 406 | content type not supported | 加 `Accept: application/json` |
| 2000001 | required parameter missing | merge endpoint 上常见为 `commit_title is required` |
| 2000009 | invalid enum value | merge endpoint 上常见为 `merge_style must be one of merge, squash, rebase` |
| 2000021 | title length at least 2 characters | 改标题到 ≥2 字符（脚本生成时已校验） |

## 不要踩的坑

- **不要**用 `cnb.cool/api/v4/...`，那是 web app 的 reverse proxy 路径，对 API 调用会返回 HTML
- **不要**用 `Authorization: Bearer ...`，cnb 不识别
- **不要**对 owner path 做 url-encode（`%2F` 在路径里反而 404）
- **不要**把 token 直接放进命令行字符串（会进 shell history），用 `--data-binary @-` + stdin 或 `-u user:pwd` 形式

## 引用

- cnb OpenAPI 探索器：`https://api.cnb.cool/`（浏览器打开有 playground）
- cnb 官方文档：`https://docs.cnb.cool/`
