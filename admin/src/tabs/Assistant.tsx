import type { TabProps } from '../SiteView';
import { Area, Card, Field, Select, Slider, Text } from '../ui';

export default function AssistantTab({ cfg, set }: TabProps) {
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
            <Text value={cfg.panel.title} onChange={(v) => set('panel', { title: v })} />
          </Field>
          <Field label="Panel subtitle">
            <Text value={cfg.panel.subtitle} onChange={(v) => set('panel', { subtitle: v })} />
          </Field>
          <Field label="Greeting" wide help="Shown when the panel is first opened.">
            <Area
              rows={3}
              value={cfg.panel.greeting}
              onChange={(v) => set('panel', { greeting: v })}
              placeholder="Hi! Ask me anything about this site."
            />
          </Field>
          <Field label="Input placeholder" wide>
            <Text value={cfg.panel.placeholder} onChange={(v) => set('panel', { placeholder: v })} />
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
          <Field label="Answer language">
            <Select
              value={cfg.prompt.language}
              onChange={(v) => set('prompt', { language: v })}
              options={[
                { value: 'auto', label: 'Match the visitor' },
                { value: 'zh', label: 'Always Chinese' },
                { value: 'en', label: 'Always English' },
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
            <Area rows={3} value={cfg.prompt.fallback} onChange={(v) => set('prompt', { fallback: v })} />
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
            <Text value={cfg.contact.label} onChange={(v) => set('contact', { label: v })} placeholder="Email the owner" />
          </Field>
          <Field label="Line before the button">
            <Text value={cfg.prompt.handoff} onChange={(v) => set('prompt', { handoff: v })} />
          </Field>
          <Field label="Auto-open after" help="Seconds. 0 disables automatic opening." wide>
            <Slider
              value={cfg.panel.autoOpenDelay}
              min={0}
              max={60}
              suffix="s"
              onChange={(v) => set('panel', { autoOpenDelay: v, autoOpen: v > 0 })}
            />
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