/**
 * Built-in dialog text, in both languages. Mirrors DEFAULT_TEXTS in src/env.ts.
 * 内置对话框文案（中英两份），与 src/env.ts 的 DEFAULT_TEXTS 保持一致。
 */
export const DEFAULT_TEXTS = {
  zh: {
    panelTitle: '有什么可以帮你的？',
    panelSubtitle: '回答来自本站自己的页面。',
    panelGreeting: '你好！关于本站的任何问题都可以问我——我会根据这里的页面和文档回答。',
    panelPlaceholder: '输入你的问题…',
    fallback: '我在已知的页面里没有找到相关内容。可以给站长留言，他会尽快回复你。',
    handoff: '需要真人回复吗？',
    contactLabel: '联系站长',
  },
  en: {
    panelTitle: 'Ask us anything',
    panelSubtitle: 'Answers come from this site’s own pages.',
    panelGreeting: 'Hi! Ask me anything about this site - I answer from the pages and docs here.',
    panelPlaceholder: 'Type your question…',
    fallback: 'I could not find that in the pages I know about. Leave a message for the owner and they will get back to you.',
    handoff: 'Want a human reply?',
    contactLabel: 'Email the owner',
  },
} as const;

export type DefaultTextKey = keyof typeof DEFAULT_TEXTS.zh;

/** True when the stored string is empty or still a built-in default in either language. */
export function isDefaultText(value: string, key: DefaultTextKey): boolean {
  return !value || value === DEFAULT_TEXTS.zh[key] || value === DEFAULT_TEXTS.en[key];
}

/** Replace a stored default (either language) with the active language's default. */
export function localizeDefaultText(value: string, key: DefaultTextKey, language: string): string {
  const lang: 'zh' | 'en' = language === 'en' ? 'en' : 'zh';
  return isDefaultText(value, key) ? DEFAULT_TEXTS[lang][key] : value;
}
