'use client';

import { useEffect, useRef, useState } from 'react';
import { type MemberStatus, daysBetween } from '@/lib/rules';

export const statusText: Record<MemberStatus, string> = { Active: 'Active', Expiring: 'Ends soon', Expired: 'Ended' };
const statusTone: Record<MemberStatus, 'positive' | 'warning' | 'negative'> = { Active: 'positive', Expiring: 'warning', Expired: 'negative' };

export function Pill({ tone = 'neutral', children }: { tone?: 'positive' | 'warning' | 'negative' | 'neutral'; children: React.ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export function StatusPill({ status }: { status: MemberStatus }) {
  return <Pill tone={statusTone[status]}>{statusText[status]}</Pill>;
}

export function relative(date: string, day: string) {
  const days = daysBetween(day, date);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

export function PageHead({ title, subline, children }: { title: string; subline?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {subline && <p>{subline}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

/** Headline numbers as one container split by dividers: label above, value below, an optional note. */
export function Figures({ items }: { items: { label: string; value: React.ReactNode; note?: React.ReactNode }[] }) {
  return (
    <dl className="figures">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd className="num">{item.value}</dd>
          {item.note && <dd className="figure-note">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function Panel({ title, action, children, className = '' }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-head"><h2>{title}</h2>{action}</header>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="empty">{children}</p>;
}

/** A native dialog: Escape and the Close button both close it, and focus returns to what opened it. */
export function Modal({ title, open, onClose, children, wide = false }: { title: string; open: boolean; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={wide ? 'modal modal-wide' : 'modal'}
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) onClose(); }}
      aria-labelledby="modal-title"
    >
      {open && (
        <div className="modal-inner">
          <header className="modal-head">
            <h2 id="modal-title">{title}</h2>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}

const niceStep = (max: number) => {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough || 1));
  return [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? power * 10;
};

type Bar = { label: string; value: number; highlight?: boolean; title?: string; mark?: number };

/**
 * Columns with square corners, faint gridlines and round ticks above the maximum.
 * Hovering or focusing a column shows its exact value; the highlighted column takes the one data hue.
 */
export function BarChart({ data, format, label, height = 220, onSelect }: {
  data: Bar[];
  format: (value: number) => string;
  label: string;
  height?: number;
  onSelect?: (index: number) => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const width = 640;
  const pad = { left: 52, right: 8, top: 26, bottom: 28 };
  const max = Math.max(1, ...data.map((item) => Math.max(item.value, item.mark ?? 0)));
  const step = niceStep(max);
  const top = Math.ceil((max * 1.05) / step) * step;
  const plotH = height - pad.top - pad.bottom;
  const slot = (width - pad.left - pad.right) / data.length;
  const bar = Math.min(44, slot * 0.64);
  const y = (value: number) => pad.top + plotH * (1 - value / top);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const every = Math.ceil(data.length / 8);
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} onMouseLeave={() => setActive(null)}>
      {ticks.map((tick) => (
        <g key={tick}>
          <line className={tick === 0 ? 'chart-base' : 'chart-grid'} x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} />
          <text className="chart-tick" x={pad.left - 10} y={y(tick) + 4} textAnchor="end">{format(tick)}</text>
        </g>
      ))}
      {data.map((item, index) => {
        const x = pad.left + slot * index + (slot - bar) / 2;
        const shown = active === index;
        return (
          <g
            key={item.label + index}
            className={onSelect ? 'chart-col is-clickable' : 'chart-col'}
            tabIndex={0}
            onMouseEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
            onClick={() => onSelect?.(index)}
            onKeyDown={(event) => { if (onSelect && (event.key === 'Enter' || event.key === ' ')) onSelect(index); }}
            aria-label={item.title ?? `${item.label}: ${format(item.value)}`}
          >
            <rect className="chart-hit" x={pad.left + slot * index} y={pad.top} width={slot} height={plotH} />
            <rect
              className={`chart-bar${item.highlight ? ' is-current' : ''}${active !== null && !shown ? ' is-dim' : ''}`}
              x={x} y={y(item.value)} width={bar} height={Math.max(0, plotH + pad.top - y(item.value))} rx="3"
            />
            {item.mark !== undefined && <line className="chart-mark" x1={x - 3} x2={x + bar + 3} y1={y(item.mark)} y2={y(item.mark)} />}
            {shown && <text className="chart-value" x={x + bar / 2} y={y(item.value) - 8} textAnchor="middle">{format(item.value)}</text>}
            {index % every === 0 && <text className="chart-tick" x={x + bar / 2} y={height - 8} textAnchor="middle">{item.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** A small segmented control for switching a chart's range. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div className="segmented segmented-small" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>
      ))}
    </div>
  );
}

/** Ranked horizontal bars: label, a bar as wide as its share of the largest value, the value. Rows can be links. */
export function HBars({ rows, onSelect }: { rows: { label: string; value: number; highlight?: boolean }[]; onSelect?: (label: string) => void }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="hbars">
      {rows.map((row) => (
        <li key={row.label}>
          <button type="button" className="hbar" onClick={() => onSelect?.(row.label)} disabled={!onSelect}>
            <span className="hbar-label">{row.label}</span>
            <span className="hbar-track"><span className={row.highlight ? 'hbar-fill is-current' : 'hbar-fill'} style={{ width: `${(row.value / max) * 100}%` }} /></span>
            <span className="num hbar-value">{row.value}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const splitTone: Record<MemberStatus, string> = { Active: 'positive', Expiring: 'warning', Expired: 'negative' };

/** One bar split into the members' statuses; each part opens that list. */
export function SplitBar({ parts, onSelect }: { parts: { status: MemberStatus; count: number }[]; onSelect?: (status: MemberStatus) => void }) {
  const total = Math.max(1, parts.reduce((sum, part) => sum + part.count, 0));
  return (
    <div className="split">
      <div className="split-bar">
        {parts.map((part) => part.count > 0 && (
          <button
            key={part.status} type="button" className={`split-${splitTone[part.status]}`} style={{ width: `${(part.count / total) * 100}%` }}
            aria-label={`${statusText[part.status]}: ${part.count}`} onClick={() => onSelect?.(part.status)}
          />
        ))}
      </div>
      <ul className="split-legend">
        {parts.map((part) => (
          <li key={part.status}><span className={`split-dot split-${splitTone[part.status]}`} />{statusText[part.status]}<strong className="num">{part.count}</strong></li>
        ))}
      </ul>
    </div>
  );
}

export type Tone = 'blue' | 'orange' | 'green' | 'purple' | 'teal' | 'gold';
const statIcons: Record<string, React.ReactNode> = {
  members: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-3.6 3-5.5 6.5-5.5s6 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2" /></>,
  money: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>,
  checkin: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  enquiry: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></>,
  renew: <><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" /><path d="M18 3v4h-4M6 21v-4h4" /></>,
  classes: <><rect x="3.5" y="4.5" width="17" height="16" rx="2" /><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4" /></>,
  shop: <><path d="M6 7h12l-1 13H7Z" /><path d="M9 7a3 3 0 0 1 6 0" /></>,
  expense: <path d="M12 2.5v19M16.5 6H9.8a3.3 3.3 0 0 0 0 6.6h4.4a3.3 3.3 0 0 1 0 6.6H7" />,
  staff: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.6-3.6 3.2-5.5 7-5.5s6.4 1.9 7 5.5" /></>,
  whatsapp: <path d="M20 11.5a8.5 8.5 0 0 1-12.4 7.6L3 20.5l1.4-4.5A8.5 8.5 0 1 1 20 11.5Z" />,
};

/** A headline number in a coloured card: label, value, and up to three short status notes underneath. */
export function StatCard({ label, value, icon, tone, notes = [], href }: {
  label: string; value: React.ReactNode; icon: string; tone: Tone; notes?: { text: string; tone?: 'positive' | 'warning' | 'negative' | 'info' }[]; href?: string;
}) {
  const body = (
    <>
      <div className="stat-top"><span className="stat-label">{label}</span><span className="stat-icon"><svg viewBox="0 0 24 24" aria-hidden="true">{statIcons[icon]}</svg></span></div>
      <strong className="stat-value num">{value}</strong>
      {notes.length > 0 && <p className="stat-notes">{notes.map((note) => <span key={note.text} className={`note-${note.tone ?? 'muted'}`}>{note.text}</span>)}</p>}
    </>
  );
  return href ? <a className={`stat-card tone-${tone}`} href={href}>{body}</a> : <div className={`stat-card tone-${tone}`}>{body}</div>;
}

/** A line with a light area and a dot on every point; hovering shows the value. */
export function LineChart({ data, format, label, tone = 'blue', height = 240 }: { data: { label: string; value: number }[]; format: (value: number) => string; label: string; tone?: Tone; height?: number }) {
  const [active, setActive] = useState<number | null>(null);
  const width = 640;
  const pad = { left: 52, right: 14, top: 20, bottom: 28 };
  const max = Math.max(1, ...data.map((item) => item.value));
  const step = niceStep(max);
  const top = Math.ceil((max * 1.05) / step) * step;
  const plotH = height - pad.top - pad.bottom;
  const x = (index: number) => pad.left + ((width - pad.left - pad.right) * index) / Math.max(1, data.length - 1);
  const y = (value: number) => pad.top + plotH * (1 - value / top);
  const points = data.map((item, index) => `${x(index)},${y(item.value)}`).join(' ');
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const every = Math.ceil(data.length / 7);
  return (
    <svg className={`chart line-chart tone-${tone}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} onMouseLeave={() => setActive(null)}>
      {ticks.map((tick) => (
        <g key={tick}>
          <line className={tick === 0 ? 'chart-base' : 'chart-grid'} x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} />
          <text className="chart-tick" x={pad.left - 10} y={y(tick) + 4} textAnchor="end">{format(tick)}</text>
        </g>
      ))}
      <polygon className="line-area" points={`${x(0)},${y(0)} ${points} ${x(data.length - 1)},${y(0)}`} />
      <polyline className="line-path" points={points} />
      {data.map((item, index) => (
        <g key={item.label + index} onMouseEnter={() => setActive(index)}>
          <rect x={x(index) - 14} y={pad.top} width="28" height={plotH} fill="transparent" />
          <circle className="line-dot" cx={x(index)} cy={y(item.value)} r={active === index ? 6 : 4} />
          {active === index && <text className="chart-value" x={x(index)} y={y(item.value) - 12} textAnchor="middle">{format(item.value)}</text>}
          {index % every === 0 && <text className="chart-tick" x={x(index)} y={height - 8} textAnchor="middle">{item.label}</text>}
        </g>
      ))}
    </svg>
  );
}
