import type { Env } from './env';
import { SCHEMA_SQL } from './schema.generated';

/**
 * Self-healing schema.
 *
 * 自愈式建表。
 *
 * A D1 database can be created (or re-bound in the dashboard) long after the
 * Worker was first deployed, and an older version of Site-Mascot could leave
 * behind tables that are missing columns the current code selects. In both
 * windows every query hits a database the code does not expect and the console
 * dies with `D1_ERROR: no such table` / `no such column`.
 *
 * Instead of asking the operator to run SQL by hand, the Worker checks the
 * schema once per isolate, applies `migrations/all.sql` (every statement is
 * `IF NOT EXISTS`) and then patches columns that older installs never had.
 *
 * D1 数据库可能在 Worker 首次部署之后才创建，或在控制台里被重新绑定；旧版本
 * 也可能留下「缺少后来新增列」的表。这两种情况下查询都会撞上代码不认识的库，
 * 控制台直接报 `D1_ERROR: no such table` / `no such column`。
 *
 * 与其让用户手动执行 SQL，Worker 会在每个 isolate 里检查一次：先跑
 * `migrations/all.sql`（每条都是 IF NOT EXISTS），再给旧安装补上缺失的列。
 */
const GLOBAL_KEY = '__siteMascotSchemaReady';

type SchemaGlobal = typeof globalThis & { [GLOBAL_KEY]?: Promise<void> };

const globals = globalThis as SchemaGlobal;

/**
 * Columns added after the first public release. A database created by an older
 * build has the table but not the column, so `CREATE TABLE IF NOT EXISTS` is a
 * no-op and the column patch is the only thing that saves it.
 *
 * 公开发布之后才加进来的列。旧版本建的库有表但没这些列，
 * `CREATE TABLE IF NOT EXISTS` 会变成空操作，只能靠这里的补列语句救回来。
 */
const COLUMN_PATCHES: { table: string; column: string; sql: string }[] = [
  {
    table: 'sites',
    column: 'provider_id',
    sql: "ALTER TABLE sites ADD COLUMN provider_id TEXT NOT NULL DEFAULT ''",
  },
  {
    table: 'providers',
    column: 'caps',
    sql: "ALTER TABLE providers ADD COLUMN caps TEXT NOT NULL DEFAULT 'text'",
  },
  {
    table: 'providers',
    column: 'temperature_enabled',
    sql: 'ALTER TABLE providers ADD COLUMN temperature_enabled INTEGER NOT NULL DEFAULT 0',
  },
  {
    table: 'providers',
    column: 'route_path',
    sql: "ALTER TABLE providers ADD COLUMN route_path TEXT NOT NULL DEFAULT ''",
  },
  {
    table: 'providers',
    column: 'models_path',
    sql: "ALTER TABLE providers ADD COLUMN models_path TEXT NOT NULL DEFAULT ''",
  },
  {
    table: 'providers',
    column: 'auth_header',
    sql: "ALTER TABLE providers ADD COLUMN auth_header TEXT NOT NULL DEFAULT ''",
  },
  {
    table: 'chunks',
    column: 'embedding',
    sql: "ALTER TABLE chunks ADD COLUMN embedding TEXT NOT NULL DEFAULT ''",
  },
  {
    table: 'chunks',
    column: 'embedding_model',
    sql: "ALTER TABLE chunks ADD COLUMN embedding_model TEXT NOT NULL DEFAULT ''",
  },
];

/** One cheap round trip that answers "is this database usable?". */
const PROBE_SQL = `SELECT
  (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'sites')     AS sites,
  (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'providers') AS providers,
  (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'messages')  AS messages,
  (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'uploads')   AS uploads,
  (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'questions') AS questions,
  (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'model_usage') AS model_usage,
  (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'embedding_configs') AS embedding_configs,
  (SELECT COUNT(*) FROM pragma_table_info('sites') WHERE name = 'provider_id')     AS provider_id,
  (SELECT COUNT(*) FROM pragma_table_info('providers') WHERE name = 'caps')        AS provider_caps,
  (SELECT COUNT(*) FROM pragma_table_info('providers') WHERE name = 'temperature_enabled') AS provider_temp,
  (SELECT COUNT(*) FROM pragma_table_info('providers') WHERE name = 'route_path')  AS provider_route,
  (SELECT COUNT(*) FROM pragma_table_info('providers') WHERE name = 'models_path') AS provider_models,
  (SELECT COUNT(*) FROM pragma_table_info('providers') WHERE name = 'auth_header') AS provider_auth_header,
  (SELECT COUNT(*) FROM pragma_table_info('chunks') WHERE name = 'embedding') AS chunk_embedding,
  (SELECT COUNT(*) FROM pragma_table_info('chunks') WHERE name = 'embedding_model') AS chunk_embedding_model`;

interface Probe {
  sites: number;
  providers: number;
  messages: number;
  provider_id: number;
  provider_caps: number;
  provider_temp: number;
  provider_route: number;
  provider_models: number;
  provider_auth_header: number;
  chunk_embedding: number;
  chunk_embedding_model: number;
  uploads: number;
  questions: number;
  model_usage: number;
  embedding_configs: number;
}

async function probe(env: Env): Promise<Probe | null> {
  try {
    return await env.DB.prepare(PROBE_SQL).first<Probe>();
  } catch {
    // sqlite_master / pragma_table_info unavailable -> treat as "unknown".
    // sqlite_master / pragma_table_info 不可用时当作「未知」处理。
    return null;
  }
}

function isReady(p: Probe | null): boolean {
  return (
    !!p &&
    p.sites > 0 &&
    p.providers > 0 &&
    p.messages > 0 &&
    p.uploads > 0 &&
    p.questions > 0 &&
    p.model_usage > 0 &&
    p.embedding_configs > 0 &&
    p.provider_id > 0 &&
    p.provider_caps > 0 &&
    p.provider_temp > 0 &&
    p.provider_route > 0 &&
    p.provider_models > 0 &&
    p.provider_auth_header > 0 &&
    p.chunk_embedding > 0 &&
    p.chunk_embedding_model > 0
  );
}

/**
 * D1's `exec()` is picky about multi-statement input (it rejects chunks that
 * start with a comment or span several statements), so split the bundled DDL
 * ourselves and run it through prepared statements in small batches. This is
 * portable across wrangler dev, workerd and production D1.
 *
 * D1 的 `exec()` 对多语句输入很挑剔（注释开头、跨语句都会报 incomplete input），
 * 所以这里自己按分号拆分 DDL，用预处理语句分批执行，
 * 在本地 wrangler dev、workerd 和生产 D1 上行为一致。
 */
async function applySchema(env: Env): Promise<void> {
  const statements = SCHEMA_SQL.split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  const prepared = statements.map((s) => env.DB.prepare(s));
  for (let i = 0; i < prepared.length; i += 20) {
    await env.DB.batch(prepared.slice(i, i + 20));
  }
}

/** Add columns that a pre-upgrade database is missing. / 给升级前的库补列。 */
async function patchColumns(env: Env): Promise<void> {
  for (const patch of COLUMN_PATCHES) {
    const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM pragma_table_info(?) WHERE name = ?`)
      .bind(patch.table, patch.column)
      .first<{ n: number }>()
      .catch(() => null);
    if (row && row.n > 0) continue;
    try {
      await env.DB.prepare(patch.sql).run();
    } catch (err) {
      // Racing isolates can both try to add it; "duplicate column" is fine.
      // 多个 isolate 并发补同一列时会撞上 duplicate column，忽略即可。
      if (!/duplicate column/i.test(err instanceof Error ? err.message : String(err))) throw err;
    }
  }
}

export function ensureSchema(env: Env): Promise<void> {
  if (!env.DB) return Promise.resolve();
  if (globals[GLOBAL_KEY]) return globals[GLOBAL_KEY]!;

  const run = (async () => {
    // Fast path: everything the current code needs is already there.
    // 快路径：当前代码需要的表和列都齐了，一次轻量查询就结束。
    if (isReady(await probe(env))) return;

    await applySchema(env);
    await patchColumns(env);
  })();

  globals[GLOBAL_KEY] = run.catch((err) => {
    // Do not cache a failure forever: the next request gets a clean retry.
    // 失败结果不长期缓存，下一个请求重新尝试。
    delete globals[GLOBAL_KEY];
    throw err;
  });
  return globals[GLOBAL_KEY]!;
}

/**
 * True when the core schema exists. Used by /api/setup to report readiness.
 * 核心表是否建好；/api/setup 靠它告诉配置页「数据库就绪」。
 */
export async function schemaReady(env: Env): Promise<boolean> {
  if (!env.DB) return false;
  return isReady(await probe(env));
}

/**
 * Force a full schema check on the next request. Exposed for the console's
 * "repair database" action and for tests.
 *
 * 让下一次请求重新完整检查建表。控制台的「修复数据库」按钮和测试会用到。
 */
export function forgetSchema(): void {
  delete globals[GLOBAL_KEY];
}
