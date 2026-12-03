/**
 * Zero-touch Cloudflare setup, run automatically before `wrangler deploy`.
 *
 * 零命令行配置：在 `wrangler deploy` 之前自动执行。
 *
 * What it does, in order / 执行顺序：
 *   1. Find an existing D1 named like `database_name` in wrangler.jsonc, or
 *      create one. / 按 wrangler.jsonc 里的 database_name 查找 D1，没有就创建。
 *   2. Write its database_id back into wrangler.jsonc so `wrangler deploy` binds
 *      it. / 把 database_id 写回 wrangler.jsonc，让 deploy 自动绑定。
 *   3. Apply migrations/all.sql (best effort - the Worker also self-migrates on
 *      the first request, so a failure here is not fatal).
 *      / 执行 migrations/all.sql（尽力而为；Worker 首次请求也会自动建表，失败不致命）。
 *   4. Confirm ADMIN_USER=admin is in wrangler vars (it ships in the template).
 *      / 确认 ADMIN_USER=admin（模板默认已带）。
 *
 * Two ways to authenticate / 两种鉴权方式：
 *   • CLOUDFLARE_API_TOKEN (CI, Workers Builds, `npm run deploy` with a token)
 *     -> talks to the REST API directly. / 直接走 REST API。
 *   • `wrangler login` (a human on their own laptop)
 *     -> falls back to the Wrangler CLI so the printed ✓ lines are true.
 *     / 回退到 Wrangler CLI，保证打印出来的 ✓ 是真的。
 *
 * If neither is available it never fails the build: Cloudflare's own
 * auto-provisioning (Wrangler 4.45+) creates the D1 during `wrangler deploy`.
 *
 * 两者都没有时脚本不会让构建失败：Wrangler 4.45+ 会在 `wrangler deploy` 时
 * 自动创建并绑定 D1。
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const configPath = path.join(root, 'wrangler.jsonc');
const config = fs.readFileSync(configPath, 'utf8');

const CF = 'https://api.cloudflare.com/client/v4';
const token = process.env.CLOUDFLARE_API_TOKEN || process.env.CF_API_TOKEN || '';
let accountId = process.env.CLOUDFLARE_ACCOUNT_ID || '';

const color = (code, text) => `\u001b[${code}m${text}\u001b[0m`;
const info = (msg) => console.log(`${color(36, '›')} ${msg}`);
const ok = (msg) => console.log(`${color(32, '✓')} ${msg}`);
const warn = (msg) => console.log(`${color(33, '!')} ${msg}`);

/**
 * Minimal JSONC -> value reader for the two fields we care about.
 * 极简的 JSONC 取值器，只读我们关心的那两个字段（不引入 JSONC 解析依赖）。
 */
function readField(source, key) {
  const re = new RegExp(`"${key}"\\s*:\\s*"([^"]*)"`);
  return (source.match(re) || [])[1] || '';
}

const dbName = readField(config, 'database_name') || 'site-mascot';
const dbId = readField(config, 'database_id');
const hasAdminUser = /"ADMIN_USER"\s*:\s*"admin"/.test(config);

function patchDatabaseId(id) {
  if (dbId === id) return false;
  let next;
  if (/"database_id"\s*:\s*"[^"]*"/.test(config)) {
    next = config.replace(/"database_id"\s*:\s*"[^"]*"/, `"database_id": "${id}"`);
  } else {
    // Insert after database_name inside the d1_databases block.
    // 在 d1_databases 块里的 database_name 之后插入。
    next = config.replace(/(\s*"database_name"\s*:\s*"[^"]+"\s*,)/, `$1\n      "database_id": "${id}",`);
  }
  if (next === config) return false;
  fs.writeFileSync(configPath, next, 'utf8');
  ok('database_id written to wrangler.jsonc. / 已写入 database_id。');
  return true;
}

function applySchema() {
  info('Applying migrations/all.sql... / 正在执行建表语句…');
  const res = wrangler(['d1', 'execute', dbName, '--remote', '--file=./migrations/all.sql', '--config', 'wrangler.jsonc']);
  if (res.ok) {
    ok('Schema applied. / 建表完成。');
  } else {
    warn('Could not apply SQL automatically - the Worker will create tables on first request.');
    warn('自动建表未成功——Worker 首次请求时会自行建表，不影响使用。');
    console.log(res.out.split('\n').filter(Boolean).slice(-6).join('\n'));
  }
}

/** Run the locally installed Wrangler. / 调用本地安装的 Wrangler。 */
function wrangler(args) {
  const bin = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  if (!fs.existsSync(bin)) return { ok: false, out: 'wrangler is not installed' };
  const res = spawnSync(process.execPath, [bin, ...args], { cwd: root, encoding: 'utf8', env: process.env });
  return { ok: res.status === 0, out: `${res.stdout || ''}${res.stderr || ''}`.trim() };
}

async function api(pathname, init = {}) {
  const res = await fetch(`${CF}${pathname}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    const detail = body.errors?.map((e) => e.message).join('; ') || `HTTP ${res.status}`;
    throw new Error(detail);
  }
  return body.result;
}

async function resolveAccount() {
  if (accountId) return accountId;
  const accounts = await api('/accounts');
  if (!accounts?.length) throw new Error('No Cloudflare account visible to this API token.');
  return accounts[0].id;
}

async function ensureDatabase(acct) {
  const list = await api(`/accounts/${acct}/d1/database`);
  const found = (list || []).find((d) => d.name === dbName);
  if (found) {
    ok(`D1 "${dbName}" already exists (${found.uuid}). / 已存在，直接复用。`);
    return found.uuid;
  }
  info(`Creating D1 "${dbName}"... / 正在创建 D1…`);
  const created = await api(`/accounts/${acct}/d1/database`, {
    method: 'POST',
    body: JSON.stringify({ name: dbName }),
  });
  ok(`D1 "${dbName}" created (${created.uuid}). / 创建完成。`);
  return created.uuid;
}

/**
 * Same job, but through the Wrangler CLI: works after `wrangler login` when no
 * API token is exported. Returns '' when Wrangler cannot help.
 *
 * 同样的活，改走 Wrangler CLI：`wrangler login` 之后即使没导出 API Token 也能用。
 * Wrangler 帮不上忙时返回空字符串。
 */
function ensureDatabaseViaWrangler() {
  const listed = wrangler(['d1', 'list', '--json']);
  if (!listed.ok) {
    warn('Wrangler is not logged in either - skipping database lookup.');
    warn('Wrangler 也没登录——跳过数据库检查。');
    return '';
  }
  let rows = [];
  try {
    rows = JSON.parse(listed.out.slice(listed.out.indexOf('[')));
  } catch {
    warn('Could not parse `wrangler d1 list --json`. / 无法解析 d1 list 输出。');
  }
  const found = rows.find((d) => d.name === dbName);
  if (found) {
    ok(`D1 "${dbName}" already exists (${found.uuid}). / 已存在，直接复用。`);
    return found.uuid;
  }
  info(`Creating D1 "${dbName}"... / 正在创建 D1…`);
  const created = wrangler(['d1', 'create', dbName]);
  const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.exec(created.out);
  if (!created.ok || !uuid) {
    warn(`Could not create the database: ${created.out.split('\n').slice(-3).join(' ')}`);
    warn('数据库创建失败，Worker 部署时会自动再试一次（Wrangler 4.45+）。');
    return '';
  }
  ok(`D1 "${dbName}" created (${uuid[0]}). / 创建完成。`);
  return uuid[0];
}

try {
  let id = '';
  // CI without a token: stay quiet and let Wrangler provision at deploy time.
  // 没有 Token 的 CI 环境：安静跳过，交给 Wrangler 在部署时创建。
  const quietCi = !token && (process.env.CI === 'true' || process.env.WORKERS_CI === '1');
  if (quietCi) {
    info('CI without CLOUDFLARE_API_TOKEN - relying on Wrangler auto-provisioning.');
    info('CI 环境未提供 CLOUDFLARE_API_TOKEN——交给 Wrangler 自动创建。');
  } else if (token) {
    accountId = await resolveAccount();
    id = await ensureDatabase(accountId);
  } else if (!quietCi) {
    warn('CLOUDFLARE_API_TOKEN is not set - trying the logged-in Wrangler CLI.');
    warn('未检测到 CLOUDFLARE_API_TOKEN，改用已登录的 Wrangler CLI。');
    id = ensureDatabaseViaWrangler();
    if (!id) {
      info('Wrangler 4.45+ will auto-provision the D1 database during `wrangler deploy`.');
      info('Wrangler 4.45+ 会在 `wrangler deploy` 期间自动创建并绑定 D1。');
    }
  }

  if (id) {
    patchDatabaseId(id);
    applySchema();
  }

  if (!hasAdminUser) {
    warn('vars.ADMIN_USER is not "admin" in wrangler.jsonc - add it before deploying.');
    warn('wrangler.jsonc 里的 vars.ADMIN_USER 不是 "admin"，部署前请补上。');
  } else {
    ok('ADMIN_USER=admin is declared in wrangler vars. / 管理员用户名已内置为 admin。');
  }
  console.log('');
  ok('Cloudflare resources are ready. Deploying... / 云资源就绪，开始部署。');
} catch (err) {
  warn(`Automatic provisioning failed: ${err.message}`);
  warn(`自动配置失败：${err.message}`);
  warn('Falling back to Wrangler auto-provisioning (4.45+). / 回退到 Wrangler 自动创建。');
  if (!hasAdminUser) warn('vars.ADMIN_USER is missing in wrangler.jsonc. / 缺少 ADMIN_USER。');
}
