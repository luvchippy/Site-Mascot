/**
 * One-time local setup: create the D1 database, write its id into wrangler.jsonc,
 * apply the schema remotely, and tell you the single secret you still need.
 *
 *   npm run setup
 *
 * Safe to re-run: if the database already exists it is reused, and the id is only
 * rewritten when the config still holds the placeholder.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const configPath = path.join(root, 'wrangler.jsonc');
const wranglerBin = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const DB_NAME = 'noclerk';
const PLACEHOLDER = /"database_id"\s*:\s*"([^"]*)"/;

function run(args, { capture = false } = {}) {
  const res = spawnSync(process.execPath, [wranglerBin, ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: capture ? 'pipe' : 'inherit',
  });
  return { ok: res.status === 0, out: `${res.stdout || ''}${res.stderr || ''}` };
}

function say(msg) {
  console.log(`\n\u001b[36m${msg}\u001b[0m`);
}

// ------------------------------------------------------------- 0. auth check

const who = run(['whoami'], { capture: true });
if (!who.ok || /not logged in|not authenticated|You are not signed in|No account/i.test(who.out)) {
  console.error(`
\u001b[31mWrangler is not logged in.\u001b[0m
Run this first, then retry \`npm run setup\`:

  npx wrangler login
`);
  if (who.out.trim()) console.error(who.out.trim().split('\n').slice(0, 6).join('\n'));
  process.exit(1);
}

// ---------------------------------------------------------------- 1. create

say('1/3  Creating the D1 database (reused if it already exists)');
const created = run(['wrangler', 'd1', 'create', DB_NAME], { capture: true });
const output = created.out;
if (!created.ok && !/already exists|already taken|code: 1000/i.test(output)) {
  console.error(output.trim());
  console.error('\nCould not create the database. Run `npx wrangler login` first, then retry `npm run setup`.');
  process.exit(1);
}

const idMatch =
  output.match(/"database_id"\s*:\s*"([0-9a-f-]{36})"/i) ||
  output.match(/database_id\s*=\s*"([0-9a-f-]{36})"/i) ||
  output.match(/\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i);

if (!idMatch && !created.ok) {
  console.log(output.trim());
}

const databaseId = idMatch?.[1];
const config = fs.readFileSync(configPath, 'utf8');
const current = config.match(PLACEHOLDER)?.[1] ?? '';

if (databaseId && databaseId !== current) {
  const next = config.replace(PLACEHOLDER, `"database_id": "${databaseId}"`);
  fs.writeFileSync(configPath, next);
  console.log(`     wrote database_id ${databaseId} into wrangler.jsonc`);
} else if (!databaseId) {
  console.log('     database already present - keeping the id in wrangler.jsonc');
} else {
  console.log('     wrangler.jsonc already has this id');
}

const effectiveId = (fs.readFileSync(configPath, 'utf8').match(PLACEHOLDER)?.[1] ?? '').trim();
if (!/^[0-9a-f-]{36}$/i.test(effectiveId) || /^0{8}-/.test(effectiveId)) {
  console.error(`
\u001b[31mCould not determine the database id.\u001b[0m
Run this, then paste the printed id into wrangler.jsonc by hand:

  npx wrangler d1 create ${DB_NAME}
`);
  process.exit(1);
}

// ----------------------------------------------------------------- 2. schema

say('2/3  Applying the schema to the remote database');
for (const file of fs.readdirSync(path.join(root, 'migrations')).filter((f) => f.endsWith('.sql')).sort()) {
  console.log(`     ${file}`);
  const res = run(['wrangler', 'd1', 'execute', DB_NAME, '--remote', `--file=./migrations/${file}`]);
  if (!res.ok) {
    console.error('\nSchema failed. If the tables already exist this is harmless; otherwise check the D1 dashboard.');
  }
}

// ----------------------------------------------------------------- 3. secret

say('3/3  One secret left');
console.log(`     npx wrangler secret put ADMIN_PASSWORD

     Then deploy:
       npm run deploy

     Console: https://noclerk.<your-subdomain>.workers.dev/app
     Using Cloudflare's Git build instead of the CLI? Put the variable in
     Workers -> Settings -> Variables and Secrets, and commit the updated
     wrangler.jsonc so the build sees the real database id.
`);