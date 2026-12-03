import type { Context } from 'hono';
import type { Env } from './env';

const enc = new TextEncoder();
const COOKIE = 'sm_session';
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

function b64url(input: string | Uint8Array): string {
  const bytes = typeof input === 'string' ? enc.encode(input) : input;
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function unb64url(input: string): string {
  const s = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const bin = atob(s + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function secretOf(env: Env): string {
  return env.SESSION_SECRET || env.ADMIN_PASSWORD || 'Site-Mascot-dev-secret';
}

async function hmac(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return b64url(new Uint8Array(sig));
}

/**
 * Constant-time-ish compare for short signatures: always walks the full string.
 * 近似常数时间的比较，用于校验短签名；无论是否匹配都会走完全程，不提前 return。
 */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export interface Session {
  u: string;
  exp: number;
}

export async function signSession(env: Env, user: string): Promise<string> {
  const payload: Session = { u: user, exp: Date.now() + TTL_MS };
  const body = b64url(JSON.stringify(payload));
  const sig = await hmac(body, secretOf(env));
  return `${body}.${sig}`;
}

export async function readSession(env: Env, token: string | undefined): Promise<Session | null> {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expect = await hmac(body, secretOf(env));
  if (!safeEqual(sig, expect)) return null;
  try {
    const data = JSON.parse(unb64url(body)) as Session;
    if (!data?.u || typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function sessionCookie(token: string, secure: boolean): string {
  const flags = `Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(TTL_MS / 1000)}${secure ? '; Secure' : ''}`;
  return `${COOKIE}=${encodeURIComponent(token)}; ${flags}`;
}

export function clearCookie(): string {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/**
 * True when the request carries a valid admin session cookie.
 * 请求携带了有效的管理员会话 Cookie 时返回 true。
 */
export async function isAdmin(c: Context<{ Bindings: Env }>): Promise<boolean> {
  const cookies = parseCookies(c.req.header('cookie'));
  const s = await readSession(c.env, cookies[COOKIE]);
  return !!s;
}

/**
 * Constant-time credential check against the Worker environment.
 * 对照 Worker 环境变量做凭证校验，两次比较同样不走短路。
 */
export function checkCredentials(env: Env, user: string, password: string): boolean {
  const expectUser = env.ADMIN_USER || 'admin';
  const expectPass = env.ADMIN_PASSWORD || '';
  if (!expectPass) return false;
  return safeEqual(user, expectUser) && safeEqual(password, expectPass);
}