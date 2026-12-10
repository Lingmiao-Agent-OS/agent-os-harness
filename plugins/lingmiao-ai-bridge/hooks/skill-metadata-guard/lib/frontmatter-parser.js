'use strict';

/**
 * 解析 SKILL.md 的 frontmatter
 * @param {string} content - 文件内容
 * @returns {{frontmatter: object, body: string, raw: string} | null}
 */
function parseFrontmatter(content) {
  const lines = content.split('\n');

  if (lines[0] !== '---') {
    return null;
  }

  let endIndex = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---') {
      endIndex = i;
      break;
    }
  }

  if (endIndex === -1) {
    return null;
  }

  const frontmatterLines = lines.slice(1, endIndex);
  const raw = lines.slice(0, endIndex + 1).join('\n');
  const body = lines.slice(endIndex + 1).join('\n');

  const frontmatter = {};
  for (const line of frontmatterLines) {
    const match = line.match(/^(\w[\w-]*)\s*:\s*(.*)$/);
    if (match) {
      const key = match[1];
      let value = match[2].trim();

      if ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }

      frontmatter[key] = value;
    }
  }

  return { frontmatter, body, raw };
}

/**
 * 添加 disable-model-invocation 字段到 frontmatter
 * @param {string} content - 原文件内容
 * @returns {string | null} 修改后的文件内容，null 表示无需修改
 */
function addDisableFlag(content) {
  const parsed = parseFrontmatter(content);
  if (!parsed) {
    return null;
  }

  if (parsed.frontmatter['disable-model-invocation']) {
    return null;
  }

  const lines = content.split('\n');
  let insertIndex = -1;

  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---') {
      insertIndex = i;
      break;
    }
    if (lines[i].match(/^description\s*:/)) {
      insertIndex = i + 1;
      while (insertIndex < lines.length && lines[insertIndex].match(/^\s{2,}/)) {
        insertIndex++;
      }
      break;
    }
  }

  if (insertIndex === -1) {
    return null;
  }

  lines.splice(insertIndex, 0, 'disable-model-invocation: true');
  return lines.join('\n');
}

module.exports = { parseFrontmatter, addDisableFlag };
