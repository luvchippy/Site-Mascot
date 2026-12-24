import type { TabProps } from '../SiteView';
import { localizeDefaultText, type DefaultTextKey } from '../defaultTexts';
import { Area, Card, Check, Field, Select, Slider, Text } from '../ui';

export default function AssistantTab({ cfg, set }: TabProps) {
  // Every field writes straight into the draft config; nothing hits D1 until the
  // top bar saves. `set(group, patch)` merges one group only.
  // 这里每个控件都只改本地草稿配置，不点顶栏的保存就不会写进 D1；
  // `set(group, patch)` 只合并指定的那一个分组。
  //
  // A field that still holds a built-in default shows the default for the selected
  // dialog language (and switching the language rewrites those fields right away),
  // so the form, the preview and the widget all speak the same language.
  // 仍为内置默认值的字段按所选对话框语言显示；切换语言时立即改写这些字段，
  // 让表单、预览与挂件保持同一种语言。
  const lang = cfg.prompt.language;
  const panelTitle = localizeDefaultText(cfg.panel.title, 'panelTitle', lang);
  const panelSubtitle = localizeDefaultText(cfg.panel.subtitle, 'panelSubtitle', lang);
  const panelGreeting = localizeDefaultText(cfg.panel.greeting, 'panelGreeting', lang);
  const panelPlaceholder = localizeDefaultText(cfg.panel.placeholder, 'panelPlaceholder', lang);
  const promptFallback = localizeDefaultText(cfg.prompt.fallback, 'fallback', lang);
  const promptHandoff = localizeDefaultText(cfg.prompt.handoff, 'handoff', lang);
  const contactLabel = localizeDefaultText(cfg.contact.label, 'contactLabel', lang);
  const loc = (value: string, key: DefaultTextKey, targetLang: string) => localizeDefaultText(value, key, targetLang);
  function changeLanguage(next: string) {
    set('panel', {
      title: loc(cfg.panel.title, 'panelTitle', next),
      subtitle: loc(cfg.panel.subtitle, 'panelSubtitle', next),
      greeting: loc(cfg.panel.greeting, 'panelGreeting', next),
      placeholder: loc(cfg.panel.placeholder, 'panelPlaceholder', next),
    });
    set('contact', { label: loc(cfg.contact.label, 'contactLabel', next) });
    set('prompt', {
      language: next as 'auto' | 'zh' | 'en',
      fallback: loc(cfg.prompt.fallback, 'fallback', next),
      handoff: loc(cfg.prompt.handoff, 'handoff', next),
    });
  }
  return (
    <>
      <Card title="Identity" hint="what visitors see on the bubble">
        <div className="grid two">
          <Field label="Assistant name">
            <Text value={cfg.brand.name} onChange={(v) => set('brand', { name: v })} placeholder="Clerk" />
          </Field>
          <Field label="Avatar" help="Emoji, or a full image URL.">
            <Text value={cfg.brand.avatar} onChange={(v) => set('brand', { avatar: v })} placeholder="🛎️" />
          </Field>
          <Field label="Panel title">
            <Text value={panelTitle} onChange={(v) => set('panel', { title: v })} />
          </Field>
          <Field label="Panel subtitle">
            <Text value={panelSubtitle} onChange={(v) => set('panel', { subtitle: v })} />
          </Field>
          <Field label="Greeting" wide help="Shown when the panel is first opened.">
            <Area
              rows={3}
              value={panelGreeting}
              onChange={(v) => set('panel', { greeting: v })}
              placeholder="Hi! Ask me anything about this site."
            />
          </Field>
          <Field label="Input placeholder" wide>
            <Text value={panelPlaceholder} onChange={(v) => set('panel', { placeholder: v })} />
          </Field>
        </div>
      </Card>

      <Card title="Behaviour" hint="the rules the clerk follows">
        <div className="grid two">
          <Field label="Tone">
            <Select
              value={cfg.prompt.tone}
              onChange={(v) => set('prompt', { tone: v })}
              options={[
                { value: 'warm', label: 'Warm and human' },
                { value: 'neutral', label: 'Plain and factual' },
                { value: 'concise', label: 'Very brief' },
              ]}
            />
          </Field>
          <Field
            label="Dialog language"
            help="The whole dialog and the mascot’s answers use this language. Default: Simplified Chinese."
          >
            <Select
              value={cfg.prompt.language}
              onChange={(v) => changeLanguage(v)}
              options={[
                { value: 'zh', label: 'Simplified Chinese (default)' },
                { value: 'en', label: 'English' },
                { value: 'auto', label: 'Match the visitor' },
              ]}
            />
          </Field>
          <Field
            label="Owner instructions"
            wide
            help="Appended to the built-in rules. Say what to do, not what to be: e.g. “Never quote delivery times.”"
          >
            <Area
              rows={6}
              value={cfg.prompt.system}
              onChange={(v) => set('prompt', { system: v })}
              placeholder={'Example:\n- We only ship within the EU.\n- If someone asks about refunds, ask for their order number first.\n- Never promise a delivery date.'}
            />
          </Field>
          <Field label="When it can't find an answer" wide>
            <Area rows={3} value={promptFallback} onChange={(v) => set('prompt', { fallback: v })} />
          </Field>
        </div>
      </Card>

      <Card title="Human hand-off" hint="your inbox, one click away">
        <div className="grid two">
          <Field label="Email">
            <Text value={cfg.contact.email} onChange={(v) => set('contact', { email: v })} placeholder="you@studio.com" />
          </Field>
          <Field label="Or a link" help="Calendly, contact form, WhatsApp…">
            <Text value={cfg.contact.url} onChange={(v) => set('contact', { url: v })} placeholder="https://cal.com/you" />
          </Field>
          <Field label="Button label">
            <Text value={contactLabel} onChange={(v) => set('contact', { label: v })} placeholder="Email the owner" />
          </Field>
          <Field label="Line before the button">
            <Text value={promptHandoff} onChange={(v) => set('prompt', { handoff: v })} />
          </Field>
          <Field label="Auto-open after" help="Seconds. 0 disables automatic opening." wide>
            <Slider
              value={cfg.panel.autoOpenDelay}
              min={0}
              max={60}
              suffix="s"
              // `autoOpen` and the delay are one switch: 0 seconds means "never".
              // `autoOpen` 和延时其实是同一个开关：延时为 0 就等于不自动打开。
              onChange={(v) => set('panel', { autoOpenDelay: v, autoOpen: v > 0 })}
            />
          </Field>
        </div>
      </Card>

      <Card title="Ping me" hint="forward hand-offs to your phone or inbox - no extra service">
        <div className="grid two">
          <div style={{ gridColumn: '1 / -1' }}>
            <Check
              checked={cfg.notify.enabled}
              onChange={(v) => set('notify', { enabled: v })}
              label="Enable notifications"
              help="Sends a message when the clerk hands off, or (optionally) when the model call fails."
            />
          </div>
          <Check
            checked={cfg.notify.onHandoff}
            onChange={(v) => set('notify', { onHandoff: v })}
            label="On hand-off"
            help="Visitor asked for a human, or nothing in the knowledge base matched."
          />
          <Check
            checked={cfg.notify.onError}
            onChange={(v) => set('notify', { onError: v })}
            label="On model errors"
            help="Upstream provider returned an error."
          />
          <Field label="Telegram bot token" help="From @BotFather. Leave empty to skip Telegram.">
            <Text type="password" value={cfg.notify.telegramToken} onChange={(v) => set('notify', { telegramToken: v })} />
          </Field>
          <Field label="Telegram chat id" help="Send /start to your bot, then use @userinfobot to read your id.">
            <Text value={cfg.notify.telegramChat} onChange={(v) => set('notify', { telegramChat: v })} placeholder="123456789" />
          </Field>
          <Field label="Webhook URL" help="Any endpoint. Gets a JSON POST with text (Slack-friendly) and content (Discord-friendly).">
            <Text value={cfg.notify.webhook} onChange={(v) => set('notify', { webhook: v })} placeholder="https://hooks.slack.com/services/…" />
          </Field>
          <Field label="Cooldown" help="Minutes per conversation, so one chatty visitor is not a pager.">
            <Slider
              value={cfg.notify.windowMinutes}
              min={1}
              max={120}
              suffix=" min"
              onChange={(v) => set('notify', { windowMinutes: v })}
            />
          </Field>
          <Field label="Resend API key" help="Email needs an HTTP sender - resend.com free tier is 3k/month.">
            <Text type="password" value={cfg.notify.resendKey} onChange={(v) => set('notify', { resendKey: v })} />
          </Field>
          <Field label="From address" help="Must be verified in Resend.">
            <Text value={cfg.notify.emailFrom} onChange={(v) => set('notify', { emailFrom: v })} placeholder="clerk@yoursite.com" />
          </Field>
          <Field label="Send the email to" wide>
            <Text value={cfg.notify.emailTo} onChange={(v) => set('notify', { emailTo: v })} placeholder="you@yoursite.com" />
          </Field>
        </div>
      </Card>

      <Card title="Guard rails" hint="cheap protection for a public endpoint">
        <div className="grid two">
          <Field label="Questions per visitor per day">
            <Slider value={cfg.limits.perIpPerDay} min={10} max={2000} step={10} onChange={(v) => set('limits', { perIpPerDay: v })} />
          </Field>
          <Field label="Max characters per message">
            <Slider value={cfg.limits.maxInputChars} min={200} max={4000} step={100} onChange={(v) => set('limits', { maxInputChars: v })} />
          </Field>
        </div>
      </Card>
    </>
  );
}