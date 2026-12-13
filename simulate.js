/* 赛麻薯 · 批量模拟：node simulate.js [场数=10000] [种子前缀=base] [--md 输出文件.md]
 * 输出胜率表（模拟胜率、赔率、前三率、平均名次、各技能发动率及发动后的冠军率）。 */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('./src/engine.js');

const args = process.argv.slice(2);
let n = 10000, seed = 'base', out = null, pos = 0;
for (let k = 0; k < args.length; k++) {
  if (args[k] === '--md') out = args[++k];
  else if (pos++ === 0 && /^\d+$/.test(args[k])) n = parseInt(args[k], 10);
  else seed = args[k];
}
const t0 = Date.now();
const st = E.simulateMany(n, seed, (k, N) => { if (process.stderr.isTTY) process.stderr.write(`\r模拟中 ${k}/${N}`); });
const text = E.tableMarkdown(st, n, seed, ((Date.now() - t0) / 1000).toFixed(1));
console.log(text);
if (out) { fs.writeFileSync(path.resolve(out), text, 'utf8'); console.error('\n已写入 ' + path.resolve(out)); }
