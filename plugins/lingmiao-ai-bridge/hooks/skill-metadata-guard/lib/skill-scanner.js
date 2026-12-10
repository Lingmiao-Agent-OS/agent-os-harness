'use strict';

const fs = require('fs');
const path = require('path');

/**
 * 扫描技能目录，返回所有 SKILL.md 文件路径
 * @param {string[]} baseDirs - 要扫描的基础目录列表
 * @returns {Array<{path: string, name: string}>}
 */
function scanSkills(baseDirs) {
  const results = [];

  for (const baseDir of baseDirs) {
    if (!fs.existsSync(baseDir)) {
      continue;
    }

    let entries;
    try {
      entries = fs.readdirSync(baseDir, { withFileTypes: true });
    } catch (err) {
      continue;
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) {
        continue;
      }

      const skillDir = path.join(baseDir, entry.name);
      const skillFile = path.join(skillDir, 'SKILL.md');

      if (fs.existsSync(skillFile)) {
        results.push({
          path: skillFile,
          name: entry.name
        });
      }
    }
  }

  return results;
}

module.exports = { scanSkills };
