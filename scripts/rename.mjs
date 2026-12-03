// One-shot rename: Site-Mascot -> Site-Mascot. Run once, then delete.
// 一次性改名脚本（Site-Mascot -> Site-Mascot）：跑一次就该删掉的临时工具。
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const SKIP = new Set(['node_modules', '.git', '.wrangler', 'public\\app', '.shots', 'public/app']);

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full);
    if ([...SKIP].some((s) => rel === s || rel.startsWith(s + path.sep))) continue;
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx|js|mjs|json|jsonc|md|html|svg|yml|css|sql|example)$/.test(entry.name) || entry.name === '.gitignore') {
      files.push(full);
    }
  }
}
walk(root);

const RULES = [
  // npm / wrangler package names must stay lowercase
  // npm / wrangler 的包名必须保持小写
  [/"name"\s*:\s*"Site-Mascot"/g, '"name": "site-mascot"'],
  [`name = "site-mascot"`, `name = "site-mascot"`],

  // identifiers
  // 标识符：全局变量名
  [/__SITEMASCOT__/g, '__SITEMASCOT__'],
  [/__SITEMASCOT_MOUNTED__/g, '__SITEMASCOT_MOUNTED__'],
  [/SITEMASCOT_MOCK/g, 'SITEMASCOT_MOCK'],
  [/SiteMascot/g, 'SiteMascot'],
  [/sitemascot-shots/g, 'sitemascot-shots'],

  // cookies + keys
  // Cookie 名和密钥前缀
  [/sm_session/g, 'sm_session'],
  [/newId\('nc'\)/g, "newId('sm')"],
  [/startsWith\('nc_'\)/g, "startsWith('sm_')"],
  [/startsWith\('nc'\)/g, "startsWith('sm')"],
  [/sm_xxxxxxxxxxxx/g, 'sm_xxxxxxxxxxxx'],
  [/sm_xxxxxxxx/g, 'sm_xxxxxxxx'],
  [/`sm_/g, '`sm_'],

  // URLs
  // 仓库地址和线上域名
  [/github\.com\/luvchippy\/Site-Mascot/g, 'github.com/luvchippy/Site-Mascot'],
  [/luvchippy\.github\.io\/Site-Mascot/g, 'luvchippy.github.io/Site-Mascot'],
  [/Site-Mascot\.<your-subdomain>\.workers\.dev/g, 'site-mascot.<your-subdomain>.workers.dev'],
  [/Site-Mascot\.you\.workers\.dev/g, 'site-mascot.you.workers.dev'],
  [/Site-Mascot\.dev/g, 'site-mascot.dev'],
  [/Site-Mascot\.com/g, 'site-mascot.com'],

  // everything else: brand text
  // 其余所有场景：给人看的品牌文案
  [/Site-Mascot/gi, 'Site-Mascot'],
];

let changed = 0;
for (const file of files) {
  const before = fs.readFileSync(file, 'utf8');
  let after = before;
  for (const [re, to] of RULES) after = after.replace(re, to);
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed++;
    console.log('rewrote', path.relative(root, file));
  }
}
console.log(`\n${changed} files rewritten`);