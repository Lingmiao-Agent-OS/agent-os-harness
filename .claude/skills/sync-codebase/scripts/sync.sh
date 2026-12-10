#!/usr/bin/env bash
# sync-codebase: 追踪 DeusData/codebase-memory-mcp release，bump pin 版本
set -eo pipefail

REPO="DeusData/codebase-memory-mcp"
API_URL="https://api.github.com/repos/${REPO}/releases/latest"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SYNC_SKILL_DIR="$(dirname "$SCRIPT_DIR")"
PROJECT_ROOT="$(cd "$SYNC_SKILL_DIR/../../.." && pwd)"
VERSION_FILE="${PROJECT_ROOT}/plugins/lingmiao-ai-bridge/hooks/cmm/version.json"
HASH_FILE="${SYNC_SKILL_DIR}/.sync-hash"

CHECK_ONLY=0; FORCE=0
for a in "$@"; do
  case "$a" in
    --check-only) CHECK_ONLY=1 ;;
    --force) FORCE=1 ;;
  esac
done

tag=$(curl -fsSL "$API_URL" | grep '"tag_name"' | head -1 | sed -E 's/.*"v?([^"]+)".*/\1/')
[ -n "$tag" ] || { echo "无法获取上游 latest release"; exit 1; }
[ -f "$VERSION_FILE" ] || { echo "找不到 $VERSION_FILE"; exit 1; }
cur=$(VERSION_FILE="$VERSION_FILE" node -e 'console.log(JSON.parse(require("fs").readFileSync(process.env.VERSION_FILE)).version)')

echo "上游 latest: ${tag}　|　当前 pin: ${cur}"
if [ "$tag" = "$cur" ] && [ "$FORCE" = "0" ]; then
  echo "已是最新版本，无需更新。"
  exit 0
fi
if [ "$CHECK_ONLY" = "1" ]; then
  echo "有新版本 ${tag}（--check-only，未写入）。"
  exit 0
fi

VERSION_FILE="$VERSION_FILE" CODEBASE_TAG="$tag" node -e 'const fs=require("fs"),p=process.env.VERSION_FILE,t=process.env.CODEBASE_TAG;const j=JSON.parse(fs.readFileSync(p));j.version=t;fs.writeFileSync(p,JSON.stringify(j,null,2)+"\n")'
echo "$tag" > "$HASH_FILE"
echo "✅ 已 bump pin 版本 → ${tag}"
echo "提示：下次会话由 hooks/cmm/launch.mjs 通过 lib.mjs.ensureBinary() 按 pin 兜底下载新版二进制。"
echo "提示：如上游工具集有变化，请手动核对 config/aib-components.json 与 Codebase Memory Provider 清单。"
