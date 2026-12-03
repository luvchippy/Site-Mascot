/**
 * Apply every migration in ./migrations in filename order.
 *
 *   npm run db:local    # local simulated D1 (uses wrangler.dev.jsonc)
 *   npm run db:remote   # your real database (uses wrangler.jsonc)
 *
 * This script does not create anything in your Cloudflare account - the database
 * has to exist and be wired up in wrangler.jsonc first. See docs/.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const remote = process.argv.includes('--remote');
const wrangler = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const configPath = path.join(root, remote ? 'wrangler.jsonc' : 'wrangler.dev.jsonc');
const dir = path.join(root, 'migrations');

if (!fs.existsSync(configPath)) {
  console.error(`Missing ${path.basename(configPath)}.`);
  process.exit(1);
}

if (remote) {
  const config = fs.readFileSync(configPath, 'utf8');
  const live = config
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
  if (!/"d1_databases"/.test(live)) {
    console.error(`
\u001b[31mNo D1 binding configured yet.\u001b[0m

  1. npx wrangler d1 create site-mascot
  2. paste the id into wrangler.jsonc and uncomment the "d1_databases" block
  3. run this again

Guide: https://luvchippy.github.io/Site-Mascot/docs/
`);
    process.exit(1);
  }
}

// The database name in wrangler.jsonc is whatever the operator created, so read
// it instead of assuming "site-mascot".
const configText = fs.readFileSync(configPath, 'utf8');
const dbName =
  (configText.match(/"database_name"\s*:\s*"([^"]+)"/) || [])[1] ||
  (remote ? 'site-mascot' : 'site-mascot');

const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  // all.sql is the hand-paste version of the same statements - never replay it.
  .filter((f) => f !== 'all.sql')
  .sort();

if (!files.length) {
  console.error('No migrations found.');
  process.exit(1);
}

const configArgs = remote ? [] : ['--config', 'wrangler.dev.jsonc'];

for (const file of files) {
  process.stdout.write(`\u001b[36m→\u001b[0m ${file}\n`);
  const res = spawnSync(
    process.execPath,
    [wrangler, 'd1', 'execute', dbName, remote ? '--remote' : '--local', `--file=./migrations/${file}`, ...configArgs],
    { cwd: root, encoding: 'utf8' },
  );
  const out = `${res.stdout || ''}${res.stderr || ''}`;
  const benign = /already exists|duplicate column name|no such table: d1_migrations/i.test(out);
  if (res.status !== 0 && !benign) {
    process.stdout.write(out.split('\n').slice(-25).join('\n') + '\n');
    console.error(`\nMigration ${file} failed.`);
    process.exit(res.status ?? 1);
  }
  console.log(`   ${benign ? 'already applied' : 'ok'}`);
}

console.log(`\n\u001b[32mAll ${files.length} migration(s) applied (${remote ? 'remote' : 'local'}).\u001b[0m`);