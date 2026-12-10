#!/usr/bin/env bash
# plugin-dev-sync: 将活动 AIB 插件源码同步到本机缓存。

set -eo pipefail

log() { printf '[dev-sync] %s\n' "$*" >&2; }

case "$#:${1:-}" in
    0:) dry_run=0 ;;
    1:--dry-run) dry_run=1 ;;
    *) log '用法：bash dev-sync.sh [--dry-run]'; exit 2 ;;
esac

script_dir="$(cd -- "$(dirname -- "$0")" && pwd -P)"
project_root="$(cd -- "${PROJECT_ROOT:-$script_dir/../../../..}" && pwd -P)"
plugin_src="$project_root/plugins/lingmiao-ai-bridge"
if [[ ! -f "$plugin_src/.claude-plugin/plugin.json" ]]; then
    log "找不到插件清单：$plugin_src/.claude-plugin/plugin.json"
    exit 1
fi
for tool in jq rsync; do
    if ! command -v "$tool" >/dev/null 2>&1; then
        log "需要 $tool；目标缓存尚未修改"
        exit 1
    fi
done

work="$(mktemp -d "${TMPDIR:-/tmp}/aib-plugin-dev-sync.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
stage="$work/plugin"
mkdir -- "$stage"
runtime_names=(node_modules .in_use .DS_Store __pycache__ '*.pyc' '*.log')
runtime_filters=()
for name in "${runtime_names[@]}"; do runtime_filters+=(--exclude="$name"); done
source_args=()
if [[ -e "$project_root/.git" ]]; then
    # 从工作区读文件而不是从 HEAD 导出，以保留未提交的开发改动。
    (
        cd -- "$plugin_src"
        git ls-files --cached --others --exclude-standard -z -- . |
            while IFS= read -r -d '' file; do
                # macOS rsync 不会对显式文件路径应用祖先目录的排除规则。
                for name in archive "${runtime_names[@]}"; do
                    [[ "/$file/" == */$name/* ]] && continue 2
                done
                if [[ -f "$file" || -L "$file" ]]; then
                    printf '%s\0' "$file"
                fi
            done
    ) > "$work/files"
    source_args=(--from0 --files-from="$work/files")
fi
rsync -a "${source_args[@]}" --exclude='archive' "${runtime_filters[@]}" "$plugin_src/" "$stage/"

if ! version=$(jq -er '.version | strings' "$stage/.claude-plugin/plugin.json" 2>/dev/null) ||
    [[ ! "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$ ]]; then
    log '活动清单缺失或 version 字段无效；目标缓存尚未修改'
    exit 1
fi

cache_dir="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/plugins/cache/lingmiaoai/aib/$version"
if [[ ! -d "$cache_dir" || -L "$cache_dir" ]]; then
    log "找不到该版本的有效缓存目录：$cache_dir；请先正常安装或升级插件"
    exit 1
fi

find_retired() {
    local base="$1"
    # 跳过归档和宿主文件，但仍拒绝活动源码中的已退役入口。
    find "$base" \( -name archive -o -name node_modules -o -name .in_use -o -name __pycache__ -o -name '*.pyc' -o -name '*.log' \) -prune -o \
        \( -name '*claude-mem*' -o -path "$base/hooks/cm" \) -print -quit
}
retired=$(find_retired "$stage")
if [[ -n "$retired" ]]; then
    log '活动源码仍包含已退出的 claude-mem/hooks/cm 资源，拒绝同步'
    exit 1
fi

log "版本：$version"
log "源目录：$plugin_src"
log "目标目录：$cache_dir"
# 不把源码权限强加给已有缓存文件。macOS rsync 可能直接沿用新文件的源权限，
# 所以只收紧暂存副本的权限，不触碰真实源码或已安装文件。
find "$stage" \( -type f -o -type d \) -exec chmod go-rwx {} +
sync_args=(-rltvc --delete --itemize-changes)
if [[ "$dry_run" == 1 ]]; then
    log '预览模式：不会写入目标缓存'
    sync_args+=(--dry-run)
fi
# 旧缓存的根归档不属于宿主运行文件，即使其中包含日志也应清除。
rsync "${sync_args[@]}" --include='/archive/***' "${runtime_filters[@]}" "$stage/" "$cache_dir/"

if [[ "$dry_run" == 0 ]]; then
    retired=$(find_retired "$cache_dir")
    if [[ -e "$cache_dir/archive" || -L "$cache_dir/archive" || -n "$retired" ]]; then
        log '同步后缓存仍包含已退出资源或归档目录'
        exit 1
    fi
    log '同步完成！'
fi
