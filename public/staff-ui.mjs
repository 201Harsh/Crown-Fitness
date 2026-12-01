import { dateLabel, escape as esc, money } from './shared.mjs';

export { dateLabel, esc, money };

const paths = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
  analytics: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/>',
  members: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 7.8"/><circle cx="9" cy="7" r="4"/>',
  leads: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  payments: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
  bills: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6"/>',
  supplements: '<rect x="7" y="3" width="10" height="4" rx="1"/><path d="M6 7h12v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z"/><path d="M10 12h4m-2-2v4"/>',
  finances: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  renewals: '<path d="M3 12a9 9 0 1 1 3 6.7M3 20v-5h5m4-8v5l3 2"/>',
  overdue: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3.5v.5"/>',
  reminders: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  campaigns: '<path d="m3 11 18-5v12L3 14v-3Z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
  classes: '<rect x="3" y="4" width="18" height="18" rx="2.5"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
  attendance: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4m8-4v4m-7 8 2 2 4-4"/>',
  workouts: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
  challenges: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  tasks: '<rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="m8 11 2 2 4-4M8 17h8"/>',
  employees: '<circle cx="9" cy="8" r="4"/><path d="M3 21v-1a6 6 0 0 1 12 0v1m4-13v6m3-3h-6"/>',
  trainers: '<path d="M14.4 14.4 9.6 9.6M18.7 21.5l2.8-2.8M2.5 5.3l2.8-2.8M6.3 7.4 3.5 4.6m16 15.8-2.8-2.8M13 6.1l4.9 4.9M6.1 13l4.9 4.9M4.9 11 11 4.9M13 19.1l6.1-6.1"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  whatsapp: '<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3 21l1.9-5.4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1.2-1.2 1.8.9c-.4 1.2-1.4 1.8-2.6 1.6-2.9-.5-5.2-2.8-5.7-5.7-.2-1.2.4-2.2 1.6-2.6l.9 1.8Z"/>',
  print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
  logout: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
};

export const icon = (name, size = 18) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.dashboard}</svg>`;

export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => [...part][0]).join('').toUpperCase();
export const avatar = (name, tone = '') => `<span class="avatar ${tone}" aria-hidden="true">${esc(initials(name))}</span>`;
export const compact = (value) => value >= 100000 ? `₹${(value / 100000).toFixed(value >= 1000000 ? 1 : 2).replace(/\.0+$/, '')}L` : value >= 1000 ? `₹${(value / 1000).toFixed(value >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : `₹${value}`;
export const number = (value) => new Intl.NumberFormat('en-IN').format(value);
export const percent = (value) => `${Math.round(value)}%`;

const tones = {
  green: ['Active', 'Paid', 'Simulated', 'Accepted', 'Converted', 'Done', 'In stock', 'Completed', 'Enabled', 'Ongoing', 'Live'],
  amber: ['Expiring', 'New', 'Queued', 'Trial scheduled', 'Medium', 'Low stock', 'Upcoming', 'Due', 'Due today', 'Partial'],
  red: ['Expired', 'Lost', 'Rejected', 'Review required', 'High', 'Overdue', 'Out of stock', 'Inactive'],
  blue: ['Contacted', 'Trial done', 'Low', 'Trainer', 'Front desk', 'Manager', 'Housekeeping'],
};
export function badge(text) {
  const tone = Object.entries(tones).find(([, list]) => list.includes(text))?.[0] || 'neutral';
  return `<span class="badge ${tone}">${esc(text)}</span>`;
}

export function button(label, action, id = '', tone = 'ghost', symbol = '', extra = '') {
  return `<button class="btn ${tone}" type="button" data-action="${action}" data-id="${esc(id)}" ${extra}>${symbol ? icon(symbol, 16) : ''}<span>${label}</span></button>`;
}

export function heading(title, description, actions = '') {
  return `<header class="page-head"><div><h1>${title}</h1><p>${description}</p></div>${actions ? `<div class="page-actions">${actions}</div>` : ''}</header>`;
}

export function kpi(label, value, note = '', symbol = 'dashboard', trend = null, spark = '') {
  const delta = trend === null ? '' : `<span class="delta ${trend >= 0 ? 'up' : 'down'}">${icon(trend >= 0 ? 'up' : 'down', 12)}${Math.abs(Math.round(trend))}%</span>`;
  return `<article class="kpi card"><div class="kpi-top"><span class="kpi-icon">${icon(symbol, 18)}</span><span class="kpi-label">${label}</span>${delta}</div>
    <strong class="kpi-value">${value}</strong><div class="kpi-foot"><small>${note}</small>${spark}</div></article>`;
}

export function card(title, subtitle, body, action = '', extraClass = '') {
  return `<section class="card ${extraClass}"><header class="card-head"><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${action}</header>${body}</section>`;
}

export function table(label, headers, rows, empty, extraClass = '') {
  if (!rows.length) return `<div class="empty">${icon('search', 22)}<p>${empty}</p></div>`;
  return `<div class="table-wrap ${extraClass}" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${headers.map((column) => `<th scope="col">${column}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

export function person(name, sub = '', tone = '') {
  return `<div class="person">${avatar(name, tone)}<span><strong>${esc(name)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span></div>`;
}

// Width is applied after render through the CSSOM (the CSP blocks inline style attributes).
export const meter = (value, max, tone = '') => `<span class="meter ${tone}"><span data-w="${max ? Math.min(100, value / max * 100).toFixed(1) : 0}"></span></span>`;
export function applyWidths(root) {
  for (const node of root.querySelectorAll('[data-w]')) node.style.width = `${node.dataset.w}%`;
}

// ---------- Forms ----------
export function field(name, label, attributes = '', value = '') {
  return `<label class="field"><span>${label}</span><input name="${name}" value="${esc(value)}" ${attributes}></label>`;
}
export function area(name, label, attributes = '', value = '') {
  return `<label class="field"><span>${label}</span><textarea name="${name}" ${attributes}>${esc(value)}</textarea></label>`;
}
export function select(name, label, options, selected = '', attributes = '') {
  const items = options.map((option) => {
    const [value, text] = Array.isArray(option) ? option : [option, option];
    return `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(text)}</option>`;
  }).join('');
  return `<label class="field"><span>${label}</span><select name="${name}" ${attributes}>${items}</select></label>`;
}
export function checkbox(name, label, checked = false) {
  return `<label class="check"><input type="checkbox" name="${name}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
}
export function form(action, submitLabel, fields, id = '') {
  return `<form data-form="${action}" ${id ? `data-id="${esc(id)}"` : ''} novalidate>${fields}<p class="form-error" role="alert" hidden></p><div class="form-actions"><button class="btn ghost" type="button" data-dismiss>Cancel</button><button class="btn gold" type="submit">${submitLabel}</button></div></form>`;
}
export const row = (...fields) => `<div class="field-row">${fields.join('')}</div>`;

// ---------- Charts (SVG) ----------
let gradientId = 0;
export function areaChart(points, { height = 220, format = compact, label = 'Trend' } = {}) {
  const width = 640;
  const pad = { l: 46, r: 14, t: 16, b: 30 };
  const max = Math.max(1, ...points.map((point) => point.value)) * 1.15;
  const step = (width - pad.l - pad.r) / Math.max(1, points.length - 1);
  const xy = points.map((point, index) => [pad.l + index * step, pad.t + (height - pad.t - pad.b) * (1 - point.value / max)]);
  const line = xy.map(([x, y], index) => {
    if (!index) return `M${x},${y}`;
    const [px, py] = xy[index - 1];
    const c = (x - px) / 2;
    return `C${px + c},${py} ${x - c},${y} ${x},${y}`;
  }).join(' ');
  const id = `ag${++gradientId}`;
  const base = height - pad.b;
  const grid = [0, .25, .5, .75, 1].map((ratio) => {
    const y = pad.t + (height - pad.t - pad.b) * ratio;
    return `<line class="gridline" x1="${pad.l}" x2="${width - pad.r}" y1="${y}" y2="${y}"/><text class="axis" x="${pad.l - 8}" y="${y + 4}" text-anchor="end">${format(Math.round(max * (1 - ratio)))}</text>`;
  }).join('');
  const dots = xy.map(([x, y], index) => `<g class="dot"><circle cx="${x}" cy="${y}" r="4"/><title>${esc(points[index].label)}: ${esc(format(points[index].value))}</title></g>
    <text class="axis" x="${x}" y="${height - 8}" text-anchor="middle">${esc(points[index].short || points[index].label)}</text>`).join('');
  const summary = points.map((point) => `${point.label} ${format(point.value)}`).join(', ');
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}: ${esc(summary)}">
    <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e2bd7f" stop-opacity=".42"/><stop offset="1" stop-color="#e2bd7f" stop-opacity="0"/></linearGradient></defs>
    ${grid}<path d="${line} L${xy.at(-1)[0]},${base} L${xy[0][0]},${base} Z" fill="url(#${id})"/><path class="line" d="${line}"/>${dots}</svg>`;
}

export function barChart(groups, { height = 220, series = [{ key: 'value', tone: 'gold', name: 'Value' }], format = compact, label = 'Chart' } = {}) {
  const width = 640;
  const pad = { l: 46, r: 10, t: 14, b: 30 };
  const max = Math.max(1, ...groups.flatMap((group) => series.map((item) => group[item.key]))) * 1.12;
  const slot = (width - pad.l - pad.r) / groups.length;
  const barWidth = Math.min(34, (slot * .7) / series.length);
  const usable = height - pad.t - pad.b;
  const grid = [0, .5, 1].map((ratio) => {
    const y = pad.t + usable * ratio;
    return `<line class="gridline" x1="${pad.l}" x2="${width - pad.r}" y1="${y}" y2="${y}"/><text class="axis" x="${pad.l - 8}" y="${y + 4}" text-anchor="end">${format(Math.round(max * (1 - ratio)))}</text>`;
  }).join('');
  const bars = groups.map((group, index) => {
    const start = pad.l + slot * index + (slot - barWidth * series.length - 4 * (series.length - 1)) / 2;
    return series.map((item, s) => {
      const h = usable * group[item.key] / max;
      const x = start + s * (barWidth + 4);
      return `<rect class="bar ${item.tone}" x="${x}" y="${pad.t + usable - h}" width="${barWidth}" height="${Math.max(h, 1)}" rx="5"><title>${esc(group.label)} · ${esc(item.name)}: ${esc(format(group[item.key]))}</title></rect>`;
    }).join('') + `<text class="axis" x="${pad.l + slot * index + slot / 2}" y="${height - 8}" text-anchor="middle">${esc(group.short || group.label)}</text>`;
  }).join('');
  const legend = series.length > 1 ? `<div class="legend">${series.map((item) => `<span><i class="swatch ${item.tone}"></i>${item.name}</span>`).join('')}</div>` : '';
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">${grid}${bars}</svg>${legend}`;
}

export function donut(segments, { center = '', caption = '', label = 'Breakdown' } = {}) {
  const total = segments.reduce((sum, item) => sum + item.value, 0) || 1;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const arcs = segments.map((item) => {
    const length = circumference * item.value / total;
    const arc = `<circle class="arc ${item.tone}" cx="70" cy="70" r="${radius}" stroke-dasharray="${Math.max(0, length - 2)} ${circumference}" stroke-dashoffset="${-offset}"><title>${esc(item.label)}: ${item.value}</title></circle>`;
    offset += length;
    return arc;
  }).join('');
  const legend = segments.map((item) => `<li><i class="swatch ${item.tone}"></i><span>${esc(item.label)}</span><strong>${esc(item.display ?? item.value)}</strong><small>${percent(item.value / total * 100)}</small></li>`).join('');
  return `<div class="donut"><svg viewBox="0 0 140 140" role="img" aria-label="${esc(label)}"><circle class="arc-track" cx="70" cy="70" r="${radius}"/>${arcs}
    <text class="donut-value" x="70" y="70" text-anchor="middle">${esc(center)}</text><text class="donut-caption" x="70" y="88" text-anchor="middle">${esc(caption)}</text></svg><ul class="donut-legend">${legend}</ul></div>`;
}

export function sparkline(values, tone = 'gold') {
  const max = Math.max(1, ...values);
  const step = 96 / Math.max(1, values.length - 1);
  const pointsText = values.map((value, index) => `${(index * step).toFixed(1)},${(30 - value / max * 26).toFixed(1)}`).join(' ');
  return `<svg class="spark ${tone}" viewBox="0 0 96 32" aria-hidden="true"><polyline points="${pointsText}"/></svg>`;
}

export function heatmap(matrix, rows, columns, label) {
  const max = Math.max(1, ...matrix.flat());
  const cell = 26;
  const gap = 4;
  const left = 40;
  const top = 6;
  const cells = matrix.map((values, r) => values.map((value, c) => {
    const x = left + c * (cell + gap);
    const y = top + r * (cell + gap);
    const level = value ? Math.max(.12, value / max) : 0;
    return `<rect class="heat${value ? '' : ' none'}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="6" fill-opacity="${level.toFixed(2)}"><title>${esc(rows[r])} ${esc(columns[c])}: ${value} check-ins</title></rect>`;
  }).join('')).join('');
  const rowLabels = rows.map((name, r) => `<text class="axis" x="${left - 8}" y="${top + r * (cell + gap) + cell / 2 + 4}" text-anchor="end">${esc(name)}</text>`).join('');
  const colLabels = columns.map((name, c) => c % 2 ? '' : `<text class="axis" x="${left + c * (cell + gap) + cell / 2}" y="${top + rows.length * (cell + gap) + 12}" text-anchor="middle">${esc(name)}</text>`).join('');
  const width = left + columns.length * (cell + gap);
  const height = top + rows.length * (cell + gap) + 20;
  return `<div class="heatmap-scroll"><svg class="heatmap" viewBox="0 0 ${width} ${height}" width="${width}" role="img" aria-label="${esc(label)}">${cells}${rowLabels}${colLabels}</svg></div>`;
}
