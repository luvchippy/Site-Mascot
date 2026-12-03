import type { CSSProperties, ReactNode } from 'react';
import { useI18n } from './i18n';

export function Field(props: { label: string; help?: string; children: ReactNode; wide?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="field" style={props.wide ? { gridColumn: '1 / -1' } : undefined}>
      <label>{t(props.label)}</label>
      {props.children}
      {props.help ? <div className="help">{t(props.help)}</div> : null}
    </div>
  );
}

export function Text(props: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  mono?: boolean;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <input
      type={props.type || 'text'}
      value={props.value}
      disabled={props.disabled}
      placeholder={props.placeholder ? t(props.placeholder) : undefined}
      onChange={(e) => props.onChange(e.target.value)}
      style={props.mono ? { fontFamily: 'var(--mono)', fontSize: 12.5 } : undefined}
      spellCheck={false}
    />
  );
}

export function Area(props: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const { t } = useI18n();
  return (
    <textarea
      rows={props.rows ?? 5}
      value={props.value}
      placeholder={props.placeholder ? t(props.placeholder) : undefined}
      onChange={(e) => props.onChange(e.target.value)}
    />
  );
}

export function Select<T extends string>(props: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const { t } = useI18n();
  return (
    <select value={props.value} onChange={(e) => props.onChange(e.target.value as T)}>
      {props.options.map((o) => (
        <option key={o.value} value={o.value}>
          {t(o.label)}
        </option>
      ))}
    </select>
  );
}

export function Check(props: { checked: boolean; onChange: (v: boolean) => void; label: string; help?: string }) {
  const { t } = useI18n();
  return (
    <label style={{ display: 'flex', gap: 9, alignItems: 'flex-start', cursor: 'pointer' }}>
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} style={{ marginTop: 2 }} />
      <span>
        <span style={{ fontSize: 13.5 }}>{t(props.label)}</span>
        {props.help ? <div className="help">{t(props.help)}</div> : null}
      </span>
    </label>
  );
}

export function Slider(props: {
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="row">
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      <span style={{ fontFamily: 'var(--mono)', fontSize: 12, minWidth: 52, textAlign: 'right' }}>
        {props.value}
        {props.suffix || ''}
      </span>
    </div>
  );
}

export function Color(props: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="row">
      <input type="color" value={props.value} onChange={(e) => props.onChange(e.target.value)} />
      <input
        type="text"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        style={{ fontFamily: 'var(--mono)', fontSize: 12.5, maxWidth: 120 }}
      />
    </div>
  );
}

export function Btn(props: {
  children: ReactNode;
  onClick?: () => void;
  kind?: 'primary' | 'ghost' | 'danger' | 'plain';
  size?: 'sm';
  disabled?: boolean;
  style?: CSSProperties;
  title?: string;
  /** Extra classes for one-off shapes (e.g. a ghost button that hugs its label). */
  /** 一次性形态用的附加类名（例如贴住文字的幽灵按钮）。 */
  className?: string;
}) {
  const { t } = useI18n();
  // Labels are written in English and translated at render time; free-form
  // children (icons, JSX fragments) are rendered as-is.
  // 按钮文案统一写英文、渲染时翻译；非字符串 children（图标、JSX 片段）原样输出。
  const cls = [
    'btn',
    props.kind && props.kind !== 'plain' ? props.kind : '',
    props.size === 'sm' ? 'sm' : '',
    props.className || '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button className={cls} onClick={props.onClick} disabled={props.disabled} style={props.style} title={props.title}>
      {typeof props.children === 'string' ? t(props.children) : props.children}
    </button>
  );
}

export function Card(props: {
  title?: string;
  hint?: string;
  children: ReactNode;
  actions?: ReactNode;
  /** Layout escape hatch (e.g. span every column of a card grid). */
  /** 布局逃生舱（例如在卡片网格里横跨整行）。 */
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <div className={props.className ? `card ${props.className}` : 'card'}>
      {props.title ? (
        <div className="card-head">
          <h3>{t(props.title)}</h3>
          {props.hint ? <span className="hint">{t(props.hint)}</span> : null}
          {props.actions ? <div className="right">{props.actions}</div> : null}
        </div>
      ) : null}
      <div className="card-body">{props.children}</div>
    </div>
  );
}

export function Toast(props: { msg: string | null; err?: boolean }) {
  if (!props.msg) return null;
  return <div className={'toast' + (props.err ? ' err' : '')}>{props.msg}</div>;
}

export function Spinner() {
  return <span className="pill mute">working…</span>;
}