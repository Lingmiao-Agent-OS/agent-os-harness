#!/usr/bin/env python3
"""cnb-pr.py — quickly open Pull Requests on cnb.cool.

Pure Python 3 stdlib — works on macOS / Linux / Windows without extra deps.
See ../SKILL.md for the high-level workflow. CLI mirrors that doc.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from base64 import b64encode
from pathlib import Path
from typing import Optional, Tuple

API_HOST = "https://api.cnb.cool"
WEB_HOST = "https://cnb.cool"


# ---------- tiny utils ----------------------------------------------------- #

def log(msg: str) -> None:
    print(f"[cnb-pr] {msg}", file=sys.stderr, flush=True)


def die(msg: str, code: int = 1) -> "NoReturn":  # type: ignore[name-defined]
    log(f"ERR: {msg}")
    sys.exit(code)


def run_git(*args: str, check: bool = True, capture: bool = True) -> str:
    """Run git, return stripped stdout. On non-zero, log + raise SystemExit."""
    try:
        r = subprocess.run(
            ["git", *args],
            check=check,
            text=True,
            stdout=subprocess.PIPE if capture else None,
            stderr=subprocess.PIPE if capture else None,
        )
    except FileNotFoundError:
        die("git not found in PATH")
    except subprocess.CalledProcessError as e:
        if check:
            stderr = (e.stderr or "").strip()
            die(f"git {' '.join(args)} failed: {stderr or e.returncode}")
        return ""
    return (r.stdout or "").strip()


# ---------- credential boundary ----------------------------------------

# The fallback driver accepts only a host-injected token. Prefer the official
# cnb CLI and keep CNB credentials out of remotes, files, and chat messages.

# ---------- origin parsing ------------------------------------------------- #

_HTTPS_RE = re.compile(
    r"^https?://(?:[^@/]+@)?cnb\.cool/(.+?)(?:\.git)?/?$"
)
_SSH_RE = re.compile(r"^git@cnb\.cool[:/](.+?)(?:\.git)?/?$")


def parse_origin() -> Tuple[str, str]:
    """Return (owner_path, repo) and reject embedded credentials."""
    url = run_git("remote", "get-url", "origin", check=False)
    if not url:
        die("no 'origin' remote in this repo")
    if "cnb.cool" not in url:
        die(f"origin is not on cnb.cool: {url} (use gh / glab for other hosts)")
    if "@" in url.split("cnb.cool", 1)[0]:
        die("origin contains embedded credentials; use cnb login or CNB_TOKEN")
    m = _HTTPS_RE.match(url)
    if m:
        path = m.group(1)
    else:
        s = _SSH_RE.match(url)
        if not s:
            die(f"cannot parse origin URL: {url}")
        path = s.group(1)
    parts = path.split("/")
    if len(parts) < 2:
        die(f"origin URL doesn't look like owner/repo: {url}")
    owner = "/".join(parts[:-1])
    repo = parts[-1]
    return owner, repo


# ---------- token resolution ---------------------------------------------- #

def resolve_token() -> Optional[str]:
    return os.environ.get("CNB_TOKEN") or None


# ---------- branch / commit helpers --------------------------------------- #

def detect_base() -> str:
    for cand in ("main", "master"):
        for ref in (f"refs/heads/{cand}", f"refs/remotes/origin/{cand}"):
            r = subprocess.run(
                ["git", "show-ref", "--verify", "--quiet", ref],
                capture_output=True,
            )
            if r.returncode == 0:
                return cand
    die("cannot detect base branch (no main/master); pass --base explicitly")


# NOTE: `gen_title` / `gen_body` are *fallbacks* — used only when the caller
# (typically a Claude Code agent) doesn't pass `--title` / `--body-file`.
# Recommended path: agent runs `cnb-pr.py context`, organizes title and body
# with an LLM, then invokes create with --title and --body-file. See SKILL.md.
def gen_title(base: str) -> str:
    log_out = run_git("log", "--format=%s", f"{base}..HEAD", check=False)
    if log_out:
        return log_out.splitlines()[-1]
    return run_git("log", "-1", "--format=%s")


def gen_body(base: str) -> str:
    commits = run_git("log", "--reverse", "--format=- %s",
                      f"{base}..HEAD", check=False) or "- (no commits between base and HEAD)"
    stat = run_git("diff", "--stat", f"{base}..HEAD", check=False)
    if not stat:
        stat_block = "(no diff)"
    else:
        stat_block = "\n".join(stat.splitlines()[:30])
    return (
        "## Summary\n\n"
        f"{commits}\n\n"
        "## Changes\n\n"
        f"```\n{stat_block}\n```\n\n"
        "## Test Plan\n\n"
        "- [ ]\n"
    )


# ---------- context dump (for LLM-assisted title/body authoring) ---------- #

def collect_context(base: str, max_files: Optional[int] = None) -> dict:
    """Gather everything an LLM caller needs to author a quality PR.

    Pure read-only: no push, no PR creation, no network.
    """
    cur = run_git("rev-parse", "--abbrev-ref", "HEAD")
    if cur == "HEAD":
        die("detached HEAD; checkout a branch first")
    owner, repo = parse_origin()

    # Commits between base..HEAD, oldest first.
    # Use ASCII unit/record separators so subjects/bodies with arbitrary chars
    # (newlines, pipes, quotes, CJK) survive splitting unambiguously.
    field_sep = "\x1f"
    record_sep = "\x1e"
    fmt = f"%H{field_sep}%an{field_sep}%ad{field_sep}%s{field_sep}%b{record_sep}"
    log_out = run_git(
        "log", "--reverse", "--date=iso-strict",
        f"--format={fmt}", f"{base}..HEAD",
        check=False,
    )
    commits: list[dict] = []
    if log_out:
        for rec in log_out.split(record_sep):
            rec = rec.strip("\n")
            if not rec:
                continue
            parts = rec.split(field_sep)
            while len(parts) < 5:
                parts.append("")
            commits.append({
                "hash": parts[0],
                "author": parts[1],
                "date": parts[2],
                "subject": parts[3],
                "body": parts[4].strip(),
            })

    diff_stat = run_git("diff", "--stat", f"{base}..HEAD", check=False)

    # name-status: M / A / D / R??? / C??? — first char is enough for our tag.
    name_status = run_git("diff", "--name-status", f"{base}..HEAD", check=False)
    status_map: dict[str, str] = {}
    for line in name_status.splitlines():
        parts = line.split("\t")
        if len(parts) < 2:
            continue
        st = parts[0][:1] or "M"
        # rename/copy: last column is the new path.
        path = parts[-1]
        status_map[path] = st

    # numstat: "<adds>\t<dels>\t<path>" — adds/dels are "-" for binary.
    numstat = run_git("diff", "--numstat", f"{base}..HEAD", check=False)
    changed_files: list[dict] = []
    total_add = 0
    total_del = 0
    for line in numstat.splitlines():
        parts = line.split("\t")
        if len(parts) < 3:
            continue
        adds_raw, dels_raw, path = parts[0], parts[1], parts[-1]
        adds: Optional[int]
        dels: Optional[int]
        try:
            adds = int(adds_raw) if adds_raw != "-" else None
        except ValueError:
            adds = None
        try:
            dels = int(dels_raw) if dels_raw != "-" else None
        except ValueError:
            dels = None
        if adds is not None:
            total_add += adds
        if dels is not None:
            total_del += dels
        changed_files.append({
            "path": path,
            "status": status_map.get(path, "M"),
            "additions": adds,
            "deletions": dels,
        })

    truncated = 0
    if max_files and len(changed_files) > max_files:
        truncated = len(changed_files) - max_files
        changed_files = changed_files[:max_files]

    return {
        "repo": f"{owner}/{repo}",
        "branch": cur,
        "base": base,
        "commits": commits,
        "commit_count": len(commits),
        "diff_stat": diff_stat,
        "changed_files": changed_files,
        "files_truncated": truncated,
        "totals": {"additions": total_add, "deletions": total_del},
    }


def render_context_text(ctx: dict) -> str:
    lines: list[str] = []
    lines.append(f"# Repo:    {ctx['repo']}")
    lines.append(f"# Branch:  {ctx['branch']}  ->  {ctx['base']}")
    t = ctx["totals"]
    lines.append(
        f"# Totals:  {ctx['commit_count']} commits, "
        f"+{t['additions']}/-{t['deletions']} lines, "
        f"{len(ctx['changed_files']) + ctx['files_truncated']} files"
    )
    lines.append("")
    lines.append("## Commits (oldest first)")
    if not ctx["commits"]:
        lines.append("(none between base and HEAD)")
    for c in ctx["commits"]:
        lines.append(f"- {c['hash'][:8]}  {c['subject']}")
        if c["body"]:
            for bl in c["body"].splitlines():
                if bl.strip():
                    lines.append(f"    {bl}")
    lines.append("")
    lines.append("## Diff Stat")
    lines.append(ctx["diff_stat"] or "(empty)")
    lines.append("")
    suffix = f", {ctx['files_truncated']} truncated" if ctx["files_truncated"] else ""
    lines.append(f"## Changed Files ({len(ctx['changed_files'])}{suffix})")
    for f in ctx["changed_files"]:
        adds = f["additions"] if f["additions"] is not None else "-"
        dels = f["deletions"] if f["deletions"] is not None else "-"
        lines.append(f"- [{f['status']}] {f['path']}  +{adds}/-{dels}")
    return "\n".join(lines) + "\n"


# ---------- HTTP helpers (no `requests` — stdlib only) -------------------- #

def _basic_auth_header(token: str) -> str:
    raw = f"cnb:{token}".encode("utf-8")
    return "Basic " + b64encode(raw).decode("ascii")


def _request(method: str, url: str, token: str,
             payload: Optional[dict] = None) -> Tuple[int, bytes]:
    headers = {
        "Accept": "application/json",
        "Authorization": _basic_auth_header(token),
        "User-Agent": "cnb-pr/0.1 (+stdlib)",
    }
    data: Optional[bytes] = None
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read() if e.fp else b""
    except urllib.error.URLError as e:
        die(f"network error: {e.reason}")


def find_existing_pr(owner: str, repo: str, branch: str, token: str) -> Optional[str]:
    """cnb's ?head= filter is ignored server-side; filter client-side via head.ref."""
    status, body = _request(
        "GET", f"{API_HOST}/{owner}/{repo}/-/pulls?state=open", token
    )
    if status != 200:
        return None
    try:
        data = json.loads(body)
    except json.JSONDecodeError:
        return None
    if not isinstance(data, list):
        return None
    for pr in data:
        head = pr.get("head") or {}
        ref = ""
        if isinstance(head, dict):
            ref = head.get("ref") or head.get("branch") or head.get("name") or ""
        elif isinstance(head, str):
            ref = head
        if ref.startswith("refs/heads/"):
            ref = ref[len("refs/heads/"):]
        if ref == branch:
            n = pr.get("number")
            return str(n) if n is not None else None
    return None


def create_pr(owner: str, repo: str, *, title: str, body: str,
              head: str, base: str, draft: bool, token: str) -> str:
    payload = {
        "title": title,
        "body": body,
        "head": head,
        "base": base,
        "is_wip": draft,
    }
    status, raw = _request(
        "POST", f"{API_HOST}/{owner}/{repo}/-/pulls", token, payload=payload
    )
    if status not in (200, 201):
        log(f"POST failed (http={status}):")
        sys.stderr.buffer.write(raw)
        sys.stderr.write("\n")
        sys.exit(1)
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        die("PR created but response is not JSON")
    n = data.get("number")
    if n is None:
        die("PR created but no number returned")
    return str(n)


# ---------- generic API helper + GET / PATCH / merge ---------------------- #

def _api(method: str, owner: str, repo: str, path: str, token: str,
         *, payload: Optional[dict] = None,
         expected: Tuple[int, ...] = (200,)) -> dict:
    """Call cnb api, abort on unexpected status, return parsed JSON ({} if empty)."""
    status, raw = _request(
        method, f"{API_HOST}/{owner}/{repo}{path}", token, payload=payload,
    )
    if status not in expected:
        log(f"{method} {path} failed (http={status}):")
        sys.stderr.buffer.write(raw)
        sys.stderr.write("\n")
        sys.exit(1)
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        die(f"{method} {path}: response is not JSON")


def get_pr(owner: str, repo: str, n: str, token: str) -> dict:
    return _api("GET", owner, repo, f"/-/pulls/{n}", token)


def update_pr(owner: str, repo: str, n: str, token: str, *,
              title: Optional[str] = None, body: Optional[str] = None) -> dict:
    """PATCH PR title / body. Only fields that are not None are sent."""
    payload: dict = {}
    if title is not None:
        payload["title"] = title
    if body is not None:
        payload["body"] = body
    if not payload:
        die("update_pr: nothing to update (pass --title and/or --body-file)")
    return _api(
        "PATCH", owner, repo, f"/-/pulls/{n}", token, payload=payload,
    )


def merge_pr(owner: str, repo: str, n: str, token: str, *,
             style: str = "merge",
             commit_title: str,
             commit_message: str = "") -> dict:
    """PUT /-/pulls/{n}/merge.

    cnb requires `merge_style` (NOT `merge_method` despite some doc drafts) and
    `commit_title` (>= 2 chars). `commit_message` is optional.
    """
    if not commit_title or len(commit_title) < 2:
        die("merge_pr: commit_title is required and must be >= 2 characters")
    payload: dict = {"merge_style": style, "commit_title": commit_title}
    if commit_message:
        payload["commit_message"] = commit_message
    return _api(
        "PUT", owner, repo, f"/-/pulls/{n}/merge", token, payload=payload,
    )


# ---------- editor flow --------------------------------------------------- #

def edit_in_editor(title: str, body: str) -> Tuple[str, str]:
    editor = os.environ.get("EDITOR") or ("notepad" if os.name == "nt" else "vi")
    with tempfile.NamedTemporaryFile(
        "w", suffix=".md", delete=False, encoding="utf-8"
    ) as f:
        f.write(f"{title}\n\n----\n{body}")
        path = f.name
    try:
        rc = subprocess.call([editor, path])
        if rc != 0:
            die(f"editor exited with {rc}")
        text = Path(path).read_text(encoding="utf-8")
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass
    lines = text.splitlines()
    new_title = lines[0] if lines else title
    sep_idx = next((i for i, l in enumerate(lines) if l.strip() == "----"), -1)
    new_body = "\n".join(lines[sep_idx + 1:]) if sep_idx >= 0 else body
    return new_title, new_body


# ---------- main ---------------------------------------------------------- #

def cmd_context(args: argparse.Namespace) -> None:
    """Read-only: dump everything an LLM needs to author title + body.

    Intended caller: a Claude Code agent that will then invoke
    `cnb-pr.py --title <...> --body-file <path>` to actually open the PR.
    """
    run_git("rev-parse", "--git-dir")
    base = args.base or detect_base()
    ctx = collect_context(base, max_files=args.max_files)
    if args.format == "json":
        print(json.dumps(ctx, ensure_ascii=False, indent=2))
    else:
        sys.stdout.write(render_context_text(ctx))


def _need_token_or_die() -> str:
    token = resolve_token()
    if not token:
        log("need-token")
        log("请先通过官方 cnb login 或宿主 Secret 注入 CNB_TOKEN，再重跑本命令。")
        sys.exit(10)
    log(f"token: ...{token[-4:]} (resolved)")
    return token


def _read_body_file(path: str) -> str:
    p = Path(path)
    if not p.is_file():
        die(f"body-file unreadable: {path}")
    return p.read_text(encoding="utf-8")


def cmd_patch(args: argparse.Namespace) -> None:
    """PATCH an existing PR's title and/or body. Useful when an agent already
    opened a PR with a fallback template and wants to upgrade it to LLM text.
    """
    run_git("rev-parse", "--git-dir")
    if not args.title and not args.body_file:
        die("patch: pass at least one of --title / --body-file")

    owner, repo = parse_origin()
    body = _read_body_file(args.body_file) if args.body_file else None

    if args.dry_run:
        log(f"DRY: would PATCH {API_HOST}/{owner}/{repo}/-/pulls/{args.number}")
        if args.title:
            log(f"DRY: title = {args.title}")
        if body is not None:
            sys.stderr.write("---- body ----\n")
            sys.stderr.write(body)
            if not body.endswith("\n"):
                sys.stderr.write("\n")
            sys.stderr.write("---- end ----\n")
        return

    token = _need_token_or_die()
    data = update_pr(owner, repo, args.number, token,
                     title=args.title, body=body)
    log(f"PR #{args.number} patched (state={data.get('state')}, "
        f"mergeable_state={data.get('mergeable_state')})")
    print(f"{WEB_HOST}/{owner}/{repo}/-/pulls/{args.number}")


def cmd_merge(args: argparse.Namespace) -> None:
    """Merge an existing open PR via cnb's PUT /-/pulls/{n}/merge.

    Uses `merge_style` and `commit_title` (cnb requires both). When
    `--commit-title` isn't passed, derives it from the PR's current title:
    `Merge PR #<n>: <title>` (truncated to fit).
    """
    # Validate args before any git / network access — fail fast.
    if args.commit_message_file and args.commit_message:
        die("merge: --commit-message and --commit-message-file are mutually exclusive")
    commit_message = ""
    if args.commit_message_file:
        commit_message = _read_body_file(args.commit_message_file)
    elif args.commit_message:
        commit_message = args.commit_message

    run_git("rev-parse", "--git-dir")
    owner, repo = parse_origin()
    token = _need_token_or_die()

    pr = get_pr(owner, repo, args.number, token)
    state = pr.get("state")
    if state and state != "open":
        die(f"PR #{args.number} is not open (state={state}); refusing to merge")
    if pr.get("is_wip"):
        die(f"PR #{args.number} is marked WIP/draft; mark it ready first")

    pr_title = (pr.get("title") or "").strip()
    if args.commit_title:
        commit_title = args.commit_title
    else:
        # leave room for the prefix; cnb has no documented hard cap but keep
        # it sane around 100 chars total.
        prefix = f"Merge PR #{args.number}: "
        commit_title = (prefix + pr_title)[:100] if pr_title else f"Merge PR #{args.number}"

    if args.dry_run:
        log(f"DRY: would PUT {API_HOST}/{owner}/{repo}/-/pulls/{args.number}/merge")
        log(f"DRY: merge_style = {args.style}")
        log(f"DRY: commit_title = {commit_title}")
        if commit_message:
            sys.stderr.write("---- commit_message ----\n")
            sys.stderr.write(commit_message)
            if not commit_message.endswith("\n"):
                sys.stderr.write("\n")
            sys.stderr.write("---- end ----\n")
        return

    res = merge_pr(owner, repo, args.number, token,
                   style=args.style, commit_title=commit_title,
                   commit_message=commit_message)
    sha = res.get("sha")
    merged = res.get("merged")
    if not merged:
        die(f"merge response did not confirm success: {res}")
    log(f"PR #{args.number} merged ({args.style}); sha={sha}")
    print(f"{WEB_HOST}/{owner}/{repo}/-/pulls/{args.number}")


def cmd_create(args: argparse.Namespace) -> None:
    # in a git repo?
    run_git("rev-parse", "--git-dir")

    cur = run_git("rev-parse", "--abbrev-ref", "HEAD")
    if cur == "HEAD":
        die("detached HEAD; checkout a branch first")

    if args.rename and args.rename != cur:
        if subprocess.run(
            ["git", "show-ref", "--verify", "--quiet", f"refs/heads/{args.rename}"]
        ).returncode == 0:
            die(f"branch '{args.rename}' already exists locally")
        if args.dry_run:
            log(f"DRY: git branch -m '{cur}' '{args.rename}'")
        else:
            run_git("branch", "-m", cur, args.rename, capture=False)
        cur = args.rename

    owner, repo = parse_origin()
    log(f"repo: {owner}/{repo}  branch: {cur}")

    base = args.base or detect_base()
    log(f"base: {base}")

    title = args.title or gen_title(base)
    if args.body_file:
        body_path = Path(args.body_file)
        if not body_path.is_file():
            die(f"body-file unreadable: {args.body_file}")
        body = body_path.read_text(encoding="utf-8")
    else:
        body = gen_body(base)

    if args.edit and not args.dry_run:
        title, body = edit_in_editor(title, body)

    token = _need_token_or_die()

    existing = find_existing_pr(owner, repo, cur, token)
    if existing:
        if args.update_existing and (args.title or args.body_file):
            log(f"existing open PR #{existing} for source_branch={cur} → PATCH")
            if args.dry_run:
                log(f"DRY: would PATCH {API_HOST}/{owner}/{repo}/-/pulls/{existing}")
                if args.title:
                    log(f"DRY: title = {args.title}")
                if args.body_file:
                    sys.stderr.write("---- body ----\n")
                    sys.stderr.write(body)
                    if not body.endswith("\n"):
                        sys.stderr.write("\n")
                    sys.stderr.write("---- end ----\n")
                return
            update_pr(
                owner, repo, existing, token,
                title=args.title if args.title else None,
                body=body if args.body_file else None,
            )
            log(f"PR #{existing} patched")
            print(f"{WEB_HOST}/{owner}/{repo}/-/pulls/{existing}")
            return
        log(f"existing open PR #{existing} for source_branch={cur}")
        log(f"URL: {WEB_HOST}/{owner}/{repo}/-/pulls/{existing}")
        if not args.update_existing:
            log("hint: --update-existing + --title/--body-file 可 PATCH 此 PR")
        else:
            log("hint: --update-existing 需配合 --title 和/或 --body-file")
        sys.exit(2)

    if not args.no_push:
        if args.dry_run:
            log(f"DRY: git push -u origin '{cur}'")
        else:
            log(f"pushing to origin/{cur} ...")
            run_git("push", "-u", "origin", cur, capture=False)

    if args.dry_run:
        log(f"DRY: would POST {API_HOST}/{owner}/{repo}/-/pulls")
        log(f"DRY: title = {title}")
        sys.stderr.write("---- body ----\n")
        sys.stderr.write(body)
        if not body.endswith("\n"):
            sys.stderr.write("\n")
        sys.stderr.write("---- end ----\n")
        log(f"DRY: head={cur} base={base} draft={1 if args.draft else 0}")
        return

    n = create_pr(
        owner, repo,
        title=title, body=body, head=cur, base=base, draft=args.draft, token=token,
    )
    log(f"PR #{n} created")
    print(f"{WEB_HOST}/{owner}/{repo}/-/pulls/{n}")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="cnb-pr",
        description="Quickly create a Pull Request on cnb.cool.",
    )
    sub = p.add_subparsers(dest="command")

    cp = sub.add_parser(
        "context",
        help="dump base..HEAD context (commits, diff stat, files) for LLM authoring",
    )
    cp.add_argument("--base")
    cp.add_argument(
        "--max-files", dest="max_files", type=int, default=200,
        help="cap changed-file list (default 200; use 0 to disable)",
    )
    cp.add_argument(
        "--format", choices=("json", "text"), default="json",
        help="output format (default json — agent-friendly)",
    )
    cp.set_defaults(func=cmd_context)

    pp = sub.add_parser(
        "patch",
        help="PATCH an existing PR's title and/or body (no push, no merge)",
    )
    pp.add_argument("number", help="PR number")
    pp.add_argument("--title")
    pp.add_argument("--body-file", dest="body_file")
    pp.add_argument("--dry-run", dest="dry_run", action="store_true")
    pp.set_defaults(func=cmd_patch)

    mp = sub.add_parser(
        "merge",
        help="merge an open PR via cnb's PUT /-/pulls/{n}/merge",
    )
    mp.add_argument("number", help="PR number")
    mp.add_argument(
        "--style", choices=("merge", "squash", "rebase"), default="merge",
        help="cnb merge_style (default: merge)",
    )
    mp.add_argument(
        "--commit-title", dest="commit_title",
        help="override merge commit title (default: 'Merge PR #N: <pr title>')",
    )
    mp.add_argument(
        "--commit-message", dest="commit_message",
        help="merge commit body (mutually exclusive with --commit-message-file)",
    )
    mp.add_argument(
        "--commit-message-file", dest="commit_message_file",
        help="read merge commit body from file",
    )
    mp.add_argument("--dry-run", dest="dry_run", action="store_true")
    mp.set_defaults(func=cmd_merge)

    # default verb: create — flags live on the top-level parser too,
    # so `cnb-pr.py [flags]` works without a verb.
    for parser in (p, sub.add_parser("create", help="create a PR (default)")):
        parser.add_argument("--base")
        parser.add_argument("--title")
        parser.add_argument("--body-file", dest="body_file")
        parser.add_argument("--rename")
        parser.add_argument("--no-push", dest="no_push", action="store_true")
        parser.add_argument("--dry-run", dest="dry_run", action="store_true")
        parser.add_argument("--edit", action="store_true")
        parser.add_argument("--draft", action="store_true")
        parser.add_argument(
            "--update-existing", dest="update_existing", action="store_true",
            help="if a PR for this branch already exists, PATCH its title/body "
                 "instead of exiting 2 (requires --title and/or --body-file)",
        )
        parser.set_defaults(func=cmd_create)
    return p


def main(argv: list[str]) -> None:
    parser = build_parser()
    args = parser.parse_args(argv)
    if not getattr(args, "func", None):
        args = parser.parse_args(["create", *argv])
    args.func(args)


if __name__ == "__main__":
    main(sys.argv[1:])
