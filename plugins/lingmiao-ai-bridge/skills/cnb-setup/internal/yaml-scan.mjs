/**
 * CNB YAML 子集扫描器（带行号）。
 *
 * 为什么自己写而不用 js-yaml：本 skill 要能在任意目标仓库里裸跑，
 * 不能假设那边装了 npm 依赖，Node 22 又没有内置 YAML。lint 只需要
 * 「树 + 行号 + anchor/alias」，覆盖 CNB 配置实际用到的语法即可。
 *
 * 支持：块映射、块序列、`- key: v` 内联起始、引号 key（含 key 内冒号）、
 * anchor(&x)/alias(*x)、块标量(|、>)、简单 flow 集合、注释。
 * 不支持：多文档、复杂 key、标签（`!reference` 按不透明标量处理）。
 */

/** @typedef {{kind:'map',entries:Array<{key:string,keyLine:number,value:Node}>,line:number}} MapNode */
/** @typedef {{kind:'seq',items:Node[],line:number}} SeqNode */
/** @typedef {{kind:'scalar',value:string|null,line:number,alias?:string}} ScalarNode */
/** @typedef {MapNode|SeqNode|ScalarNode} Node */

/** 把源码切成有效行，块标量整体折叠进所属行 */
function tokenize(src) {
  const raw = src.split(/\r?\n/)
  const out = []
  for (let i = 0; i < raw.length; i++) {
    const line = raw[i]
    if (!line.trim() || /^\s*#/.test(line)) continue
    const indent = line.length - line.trimStart().length
    let content = stripComment(line.trim())
    if (!content) continue
    // 块标量：后续更深缩进的行全部按原文吃掉，不参与结构解析
    // 保留 anchor 标记（&name），供后续 alias 引用
    const block = content.match(/^(.*?):\s*(&\S+)?\s*[|>][-+]?\d*\s*$/)
    if (block) {
      const body = []
      let j = i + 1
      for (; j < raw.length; j++) {
        if (!raw[j].trim()) {
          body.push('')
          continue
        }
        const ind = raw[j].length - raw[j].trimStart().length
        if (ind <= indent) break
        body.push(raw[j].slice(indent + 2))
      }
      const anchor = block[2] ? ` ${block[2]}` : ''
      out.push({ indent, content: `${block[1]}:${anchor} ${JSON.stringify(body.join('\n').trim())}`, line: i + 1 })
      i = j - 1
      continue
    }
    out.push({ indent, content, line: i + 1 })
  }
  return out
}

/** 去掉行尾注释，但不动引号内的 # */
function stripComment(s) {
  let q = null
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === q) q = null
      else if (c === '\\' && q === '"') i++
    } else if (c === '"' || c === "'") q = c
    else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i).trimEnd()
  }
  return s
}

/** 找出终结 key 的冒号位置，跳过引号内内容；-1 表示这行不是 `key:` */
function keyColon(s) {
  let q = null
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === q) q = null
      else if (c === '\\' && q === '"') i++
      continue
    }
    if (c === '"' || c === "'") {
      q = c
      continue
    }
    if (c === '[' || c === '{') return -1 // flow 集合，整体当标量
    if (c === ':' && (i + 1 === s.length || /\s/.test(s[i + 1]))) return i
  }
  return -1
}

function unquote(s) {
  const t = s.trim()
  if (t.length >= 2 && ((t[0] === '"' && t.at(-1) === '"') || (t[0] === "'" && t.at(-1) === "'"))) {
    return t[0] === '"' ? JSON.parse(t) : t.slice(1, -1).replace(/''/g, "'")
  }
  return t
}

/** 剥离标量前的 anchor / alias 标记 */
function scalar(text, line, anchors) {
  let t = text.trim()
  let anchor = null
  const am = t.match(/^&(\S+)\s*/)
  if (am) {
    anchor = am[1]
    t = t.slice(am[0].length).trim()
  }
  if (t.startsWith('*')) {
    const name = t.slice(1).trim()
    return { node: { kind: 'scalar', value: null, line, alias: name }, anchor }
  }
  return { node: { kind: 'scalar', value: t === '' ? null : unquote(t), line }, anchor }
}

function parse(toks, i, indent, anchors) {
  if (i >= toks.length || toks[i].indent < indent) {
    return [{ kind: 'scalar', value: null, line: toks[i - 1]?.line ?? 1 }, i]
  }
  return toks[i].content.startsWith('- ') || toks[i].content === '-'
    ? parseSeq(toks, i, toks[i].indent, anchors)
    : parseMap(toks, i, toks[i].indent, anchors)
}

function parseSeq(toks, i, indent, anchors) {
  const node = { kind: 'seq', items: [], line: toks[i].line }
  while (i < toks.length && toks[i].indent === indent && /^-(\s|$)/.test(toks[i].content)) {
    const rest = toks[i].content.slice(1).trim()
    const line = toks[i].line
    if (!rest) {
      const [child, next] = parse(toks, i + 1, indent + 1, anchors)
      node.items.push(child)
      i = next
      continue
    }
    // `- <标量>`（URL、字符串、!reference 等）：dash 后不是 `key:` 就整体当标量。
    // 注意 URL 里的 `https:` 不算 key —— keyColon 要求冒号后跟空白。
    if (keyColon(rest) < 0 && !/^-(\s|$)/.test(rest)) {
      const { node: sc, anchor } = scalar(rest, line, anchors)
      if (anchor) anchors.set(anchor, sc)
      node.items.push(sc)
      i++
      continue
    }
    // `- key: v` —— 把 dash 后的内容当作 indent+2 处的第一行，与后续同级行合并
    const inner = [{ indent: indent + 2, content: rest, line }]
    let j = i + 1
    while (j < toks.length && toks[j].indent > indent) inner.push(toks[j++])
    const [child] = parse(inner, 0, inner[0].indent, anchors)
    node.items.push(child)
    i = j
  }
  return [node, i]
}

function parseMap(toks, i, indent, anchors) {
  const node = { kind: 'map', entries: [], line: toks[i].line }
  while (i < toks.length && toks[i].indent === indent) {
    const { content, line } = toks[i]
    const ci = keyColon(content)
    if (ci < 0) break
    const key = unquote(content.slice(0, ci))
    const rest = content.slice(ci + 1).trim()
    let value
    if (rest && !/^&\S+$/.test(rest)) {
      const { node: sc, anchor } = scalar(rest, line, anchors)
      if (anchor) anchors.set(anchor, sc)
      value = sc
      i++
    } else {
      const anchor = rest.match(/^&(\S+)$/)?.[1]
      const [child, next] = parse(toks, i + 1, indent + 1, anchors)
      if (anchor) anchors.set(anchor, child)
      value = child
      i = next
    }
    node.entries.push({ key, keyLine: line, value })
  }
  return [node, i]
}

/** 解析 YAML 文本 → { root, anchors } */
export function scanYaml(src) {
  const toks = tokenize(src)
  const anchors = new Map()
  if (!toks.length) return { root: { kind: 'map', entries: [], line: 1 }, anchors }
  const [root] = parse(toks, 0, toks[0].indent, anchors)
  return { root, anchors }
}

/** alias 节点解引用；解不开时原样返回 */
export function deref(node, anchors) {
  let n = node
  for (let hop = 0; hop < 10 && n?.kind === 'scalar' && n.alias; hop++) {
    const t = anchors.get(n.alias)
    if (!t) return n
    n = t
  }
  return n
}

/** 取映射项的值（已解引用） */
export function get(node, key, anchors) {
  if (node?.kind !== 'map') return undefined
  const e = node.entries.find(x => x.key === key)
  return e ? deref(e.value, anchors) : undefined
}

/** 取映射项的 { value, keyLine } */
export function entry(node, key) {
  return node?.kind === 'map' ? node.entries.find(x => x.key === key) : undefined
}

/** 序列节点 → 数组；非序列节点包成单元素数组 */
export function items(node, anchors) {
  const n = deref(node, anchors)
  if (!n) return []
  return n.kind === 'seq' ? n.items.map(x => deref(x, anchors)) : [n]
}

/** 标量值；非标量返回 undefined */
export function str(node) {
  return node?.kind === 'scalar' && node.value != null ? String(node.value) : undefined
}
