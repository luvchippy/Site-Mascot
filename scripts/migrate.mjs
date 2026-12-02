/**
 * Apply every migration in ./migrations in filename order.
 *
 *   npm run db:local    # local D1 used by `npm run dev`
 *   npm run db:remote   # the real database
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const remote = process.argv.includes('--remote');
const wrangler = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const dir = path.join(root, 'migrations');
const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

if (!files.length) {
  console.error('No migrations found.');
  process.exit(1);
}

for (const file of files) {
  process.stdout.write(`\u001b[36m→\u001b[0m ${file}\n`);
  const res = spawnSync(
    process.execPath,
    [wrangler, 'd1', 'execute', 'noclerk', remote ? '--remote' : '--local', `--file=./migrations/${file}`],
    { cwd: root, stdio: 'inherit' },
  );
  if (res.status !== 0) {
    console.error(`\nMigration ${file} failed. If the objects already exist this is harmless.`);
    process.exit(res.status ?? 1);
  }
}

console.log(`\n\u001b[32mAll ${files.length} migration(s) applied (${remote ? 'remote' : 'local'}).\u001b[0m`);