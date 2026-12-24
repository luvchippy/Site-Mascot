import type { TabProps } from '../SiteView';
import { Card, Check, Color, Field, Select, Slider } from '../ui';
import { useI18n } from '../i18n';

export default function LookTab({ cfg, set }: TabProps) {
  const { t } = useI18n();
  // Pure presentation settings: everything here is read by public/embed.js on the
  // visitor's page, so changes only show up after Save + a preview reload.
  // 纯外观设置：这些值最终由访客页面里的 public/embed.js 读取，
  // 所以改完要保存、并刷新预览才能看到效果。
  return (
    <>
      <Card title="Colour & theme">
        <div className="grid two">
          <Field label="Accent colour">
            <Color value={cfg.brand.accent} onChange={(v) => set('brand', { accent: v })} />
          </Field>
          <Field label="Theme">
            <Select
              value={cfg.brand.theme}
              onChange={(v) => set('brand', { theme: v })}
              options={[
                { value: 'auto', label: 'Follow the visitor’s OS' },
                { value: 'light', label: 'Always light' },
                { value: 'dark', label: 'Always dark' },
              ]}
            />
          </Field>
          <Field
            label="Dialog language"
            help="The whole dialog and the mascot’s answers use this language. Default: Simplified Chinese."
            wide
          >
            <Select
              value={cfg.prompt.language}
              onChange={(v) => set('prompt', { language: v })}
              options={[
                { value: 'zh', label: 'Simplified Chinese (default)' },
                { value: 'en', label: 'English' },
                { value: 'auto', label: 'Match the visitor' },
              ]}
            />
          </Field>
        </div>
      </Card>

      <Card title="Launcher" hint="the half-hidden bubble at the edge">
        <div className="grid two">
          <Field label="Side">
            <Select
              value={cfg.launcher.side}
              onChange={(v) => set('launcher', { side: v })}
              options={[
                { value: 'right', label: 'Bottom right' },
                { value: 'left', label: 'Bottom left' },
              ]}
            />
          </Field>
          <Field label="Animation">
            <Select
              value={cfg.launcher.animation}
              onChange={(v) => set('launcher', { animation: v })}
              options={[
                { value: 'slide', label: 'Slide up' },
                { value: 'scale', label: 'Scale in' },
                { value: 'fade', label: 'Fade' },
              ]}
            />
          </Field>
          <Field label="Distance from bottom">
            <Slider value={cfg.launcher.bottom} min={0} max={120} suffix="px" onChange={(v) => set('launcher', { bottom: v })} />
          </Field>
          <Field label="Bubble size">
            <Slider value={cfg.launcher.size} min={40} max={96} suffix="px" onChange={(v) => set('launcher', { size: v })} />
          </Field>
          <Field label="Open / close speed">
            <Slider value={cfg.launcher.speed} min={80} max={600} step={20} suffix="ms" onChange={(v) => set('launcher', { speed: v })} />
          </Field>
          <Field label="Panel width">
            <Slider value={cfg.panel.width} min={300} max={480} step={4} suffix="px" onChange={(v) => set('panel', { width: v })} />
          </Field>
          <Field label="Panel corner radius">
            <Slider value={cfg.panel.radius} min={0} max={28} suffix="px" onChange={(v) => set('panel', { radius: v })} />
          </Field>
          <div className="field">
            {/* A checkbox still gets a field label, so it lines up with the
                sliders above instead of jumping to the left edge. */}
            {/* 复选框也套一层 field 标签，这样它和上面的滑块对齐，不会突然贴到左边缘。 */}
            <label>{t('Edge peek')}</label>
            <Check
              checked={cfg.launcher.peek}
              onChange={(v) => set('launcher', { peek: v })}
              label="Hide half the bubble until hover"
              help="The signature move: the clerk waits half-off-screen, then slides out."
            />
          </div>
        </div>
      </Card>

      <Card title="Feedback">
        <div className="grid two">
          <Check
            checked={cfg.panel.sound}
            onChange={(v) => set('panel', { sound: v })}
            label="Soft chime on reply"
            help="Synthesised in the browser, no audio file."
          />
          <Check
            checked={cfg.panel.notify}
            onChange={(v) => set('panel', { notify: v })}
            label="Unread badge"
            help="Red dot when an answer arrives while the panel is closed."
          />
          <Check
            checked={cfg.panel.sources}
            onChange={(v) => set('panel', { sources: v })}
            label="Show “answered from” chips"
            help="Small labels naming the page the answer came from."
          />
        </div>
      </Card>
    </>
  );
}