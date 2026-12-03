import type { Env } from './env';
import { schemaReady } from './schema';

/**
 * Runtime configuration required before the console can be unlocked.
 *
 * 控制台解锁前需要的运行时配置。
 *
 * Design rule: the only thing a human must provide is a password. Everything
 * else (database, schema, ADMIN_USER, session signing key) is created or
 * defaulted for them, so a first-time deploy is: deploy → set ADMIN_PASSWORD →
 * sign in. DeepSeek/Zhipu/OpenAI keys are *not* Worker variables - they live in
 * the console (AI providers tab) and are stored in D1.
 *
 * 设计原则：用户唯一必须自己提供的是管理员密码。数据库、建表、ADMIN_USER、
 * 会话签名密钥都会自动创建或兜底。首次部署只需：部署 → 设置 ADMIN_PASSWORD →
 * 登录。大模型 Key 不是 Worker 变量，登录后在控制台的「AI 提供商」里填写，存 D1。
 */

export interface RequiredVar {
  name: string;
  required: boolean;
  set: boolean;
  description: string;
  descriptionZh: string;
}

export interface SetupStatus {
  ready: boolean;
  database: boolean;
  schema: boolean;
  adminUser: string;
  missing: string[];
  docs: string;
  /** Where to go after setup is done. / 配置完成后进入的页面。 */
  consolePath: string;
}

export const DOCS_URL = 'https://luvchippy.github.io/Site-Mascot/docs/';

export function requiredVars(env: Env): RequiredVar[] {
  return [
    {
      name: 'ADMIN_PASSWORD',
      required: true,
      set: !!env.ADMIN_PASSWORD,
      description: 'The console password. Set it as a Worker secret.',
      descriptionZh: '控制台管理员密码，作为 Worker Secret 设置。',
    },
    {
      name: 'ADMIN_USER',
      required: false,
      set: !!env.ADMIN_USER,
      description: 'Console username. Wrangler pins it to admin automatically.',
      descriptionZh: '控制台用户名，Wrangler 会自动固定为 admin。',
    },
    {
      name: 'SESSION_SECRET',
      required: false,
      set: !!env.SESSION_SECRET,
      description: 'Optional extra entropy for session cookies. Falls back to ADMIN_PASSWORD.',
      descriptionZh: '可选的会话签名密钥，不填则回退用 ADMIN_PASSWORD 签名。',
    },
  ];
}

/**
 * Build the public setup report. Never include secret values - only booleans.
 * 生成公开的自检报告，只返回是否已设置，绝不含密钥值。
 */
export async function setupStatus(env: Env): Promise<SetupStatus> {
  const vars = requiredVars(env);
  const missing = vars.filter((v) => v.required && !v.set).map((v) => v.name);
  const schema = await schemaReady(env);
  return {
    ready: missing.length === 0 && !!env.DB && schema,
    database: !!env.DB,
    schema,
    adminUser: env.ADMIN_USER || 'admin',
    missing,
    docs: DOCS_URL,
    consolePath: '/app/',
  };
}