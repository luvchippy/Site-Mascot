/** Cryptographically random, URL-safe id. / 密码学随机、URL 安全的 id。 */
export function newId(prefix = ''): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const body = btoa(String.fromCharCode(...bytes))
    .replace(/=+$/, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return prefix ? `${prefix}_${body}` : body;
}

/** Public widget key: safe to paste into HTML. / 挂件的公钥，可以放心写进 HTML。 */
export function newPublicKey(): string {
  return newId('pk');
}

/** API key shown once, stored as a SHA-256 hash. / 只在创建时显示一次，库里只存 SHA-256。 */
export function newApiKey(): string {
  return newId('sm');
}

export async function sha256(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function now(): number {
  return Date.now();
}

export function dayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}