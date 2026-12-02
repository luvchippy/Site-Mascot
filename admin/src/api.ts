import type { AnswerResponse, SiteBundle, SiteConfig, Stats, Site } from './types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    ...init,
  });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text.slice(0, 200) };
  }
  if (!res.ok) {
    const msg = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

export const api = {
  me: () => req<{ ok: boolean; configured: boolean; adminUser: string; mock: boolean; ai: boolean }>('/me'),

  login: (username: string, password: string) =>
    req<{ ok: boolean; user: string }>('/login', { method: 'POST', body: JSON.stringify({ username, password }) }),

  logout: () => req<{ ok: boolean }>('/logout', { method: 'POST' }),

  sites: () => req<{ sites: Omit<Site, 'config'>[] }>('/sites'),

  createSite: (name: string, origin: string) =>
    req<{ site: Site }>('/sites', { method: 'POST', body: JSON.stringify({ name, origin }) }),

  site: (id: string) => req<SiteBundle>(`/sites/${id}`),

  saveSite: (id: string, patch: { name?: string; origin?: string; config?: SiteConfig; rotate?: boolean }) =>
    req<{ site: Site }>(`/sites/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),

  deleteSite: (id: string) => req<{ ok: boolean }>(`/sites/${id}`, { method: 'DELETE' }),

  addText: (id: string, title: string, body: string) =>
    req<{ doc: { id: string; chunks: number; chars: number } | null }>(`/sites/${id}/docs/text`, {
      method: 'POST',
      body: JSON.stringify({ title, body, kind: 'text' }),
    }),

  addUrl: (id: string, url: string, crawl: boolean, max: number) =>
    req<{ added: { title: string; chunks: number }[]; failed: { url: string; reason: string }[]; pages: number }>(
      `/sites/${id}/docs/url`,
      { method: 'POST', body: JSON.stringify({ url, crawl, max }) },
    ),

  deleteDoc: (id: string, docId: string) => req<{ ok: boolean }>(`/sites/${id}/docs/${docId}`, { method: 'DELETE' }),

  saveFaqs: (id: string, items: { q: string; a: string }[]) =>
    req<{ faqs: { id: string; q: string; a: string; ord: number }[] }>(`/sites/${id}/faqs`, {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }),

  createKey: (id: string, name: string) =>
    req<{ key: string; id: string }>(`/sites/${id}/keys`, { method: 'POST', body: JSON.stringify({ name }) }),

  deleteKey: (id: string, keyId: string) => req<{ ok: boolean }>(`/sites/${id}/keys/${keyId}`, { method: 'DELETE' }),

  test: (id: string, messages: { role: string; content: string }[], config?: SiteConfig) =>
    req<AnswerResponse>(`/sites/${id}/test`, { method: 'POST', body: JSON.stringify({ messages, config }) }),

  stats: (id: string) => req<Stats>(`/sites/${id}/stats`),
};