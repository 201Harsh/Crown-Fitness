'use client';

import { useEffect, useRef } from 'react';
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
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? power * 10;
  return step;
};

/**
 * Columns with square corners, 4 faint gridlines and round ticks above the maximum.
 * The highlighted bar takes the one data hue; a `mark` draws a short comparison tick on the same scale.
 */
export function BarChart({ data, format, label, height = 200 }: {
  data: { label: string; value: number; highlight?: boolean; mark?: number; title?: string }[];
  format: (value: number) => string;
  label: string;
  height?: number;
}) {
  const width = 640;
  const pad = { left: 52, right: 8, top: 10, bottom: 28 };
  const max = Math.max(1, ...data.map((item) => Math.max(item.value, item.mark ?? 0)));
  const step = niceStep(max);
  const top = Math.ceil((max * 1.05) / step) * step;
  const plotH = height - pad.top - pad.bottom;
  const slot = (width - pad.left - pad.right) / data.length;
  const bar = Math.min(40, slot * 0.62);
  const y = (value: number) => pad.top + plotH * (1 - value / top);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const every = Math.ceil(data.length / 8);
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      {ticks.map((tick) => (
        <g key={tick}>
          <line className={tick === 0 ? 'chart-base' : 'chart-grid'} x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} />
          <text className="chart-tick" x={pad.left - 10} y={y(tick) + 4} textAnchor="end">{format(tick)}</text>
        </g>
      ))}
      {data.map((item, index) => {
        const x = pad.left + slot * index + (slot - bar) / 2;
        return (
          <g key={item.label}>
            <rect className={item.highlight ? 'chart-bar is-current' : 'chart-bar'} x={x} y={y(item.value)} width={bar} height={Math.max(0, plotH + pad.top - y(item.value))}>
              <title>{item.title ?? `${item.label}: ${format(item.value)}`}</title>
            </rect>
            {item.mark !== undefined && <line className="chart-mark" x1={x - 3} x2={x + bar + 3} y1={y(item.mark)} y2={y(item.mark)} />}
            {index % every === 0 && <text className="chart-tick" x={x + bar / 2} y={height - 8} textAnchor="middle">{item.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}
