import { request } from './shared.mjs';
import {
  applyWidths, area, areaChart, avatar, badge, barChart, button, card, checkbox, compact, dateLabel, donut, esc, field,
  form, heading, heatmap, icon, kpi, meter, money, number, percent, person, row, select, sparkline, table,
} from './staff-ui.mjs';

const $ = (selector) => document.querySelector(selector);
const main = $('#main');
const nav = $('#staff-nav');
const panel = $('#panel');
const panelBody = $('#panel-body');
const palette = $('#palette');
const toast = $('#toast');

const groups = [
  { label: 'Overview', items: [['dashboard', 'Dashboard'], ['analytics', 'Analytics']] },
  { label: 'Management', items: [['members', 'Members'], ['leads', 'Leads'], ['payments', 'Payments'], ['bills', 'Bills & receipts'], ['supplements', 'Supplements (GST)'], ['finances', 'Salaries & expenses'], ['renewals', 'Renewals'], ['overdue', 'Overdue tracking'], ['reminders', 'WhatsApp reminders'], ['campaigns', 'Campaigns'], ['history', 'WA history'], ['classes', 'Classes']] },
  { label: 'Fitness', items: [['attendance', 'Attendance'], ['workouts', 'Workouts'], ['challenges', 'Challenges']] },
  { label: 'Admin', items: [['tasks', 'Tasks'], ['employees', 'Employees'], ['trainers', 'Trainers']] },
  { label: 'Settings', items: [['settings', 'Settings']] },
];
const pages = Object.fromEntries(groups.flatMap((group) => group.items.map(([id, name]) => [id, { name, group: group.label }])));
const legacy = { overview: 'dashboard', enquiries: 'leads', automation: 'reminders' };
const deskPages = ['members', 'leads', 'payments', 'attendance', 'classes'];
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const methods = ['UPI', 'Card', 'Cash', 'Bank transfer'];
const lists = {
  genders: ['Male', 'Female', 'Other'],
  goals: ['Fitness', 'Bodybuilding', 'Fat loss', 'Weight gain', 'Other'],
  memberSources: ['Walk-in', 'Word of mouth', 'Referral', 'Instagram', 'Promotions', 'Other'],
  leadSources: ['Website', 'Walk-in', 'WhatsApp', 'Referral', 'Instagram', 'Phone call', 'Other'],
  pipeline: ['New', 'Contacted', 'Trial scheduled', 'Trial done', 'Converted', 'Lost'],
  roles: ['Trainer', 'Front desk', 'Manager', 'Housekeeping'],
  expenseCategories: ['Rent', 'Utilities', 'Equipment', 'Maintenance', 'Marketing', 'Supplies', 'Software', 'Other'],
  challengeTypes: ['Attendance', 'Workout count', 'Weight loss', 'Custom'],
  levels: ['Beginner', 'Intermediate', 'Advanced', 'All levels'],
  audiences: ['Active members', 'Expiring members', 'Expired members', 'Open leads'],
};
const tonesFor = ['gold', 'bronze', 'sand', 'teal', 'rose', 'slate'];

let state;
let D;
let toastTimer;
const view = { query: '', status: 'All', plan: 'All', method: 'All', renewals: 'week', payQuery: '' };

const storage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } },
};
let role = storage.get('crown-role') === 'desk' ? 'desk' : 'admin';

// ---------- Dates ----------
const addDays = (date, days) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);
const diffDays = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
const monthKey = (date) => date.slice(0, 7);
const monthLabel = (key, style = 'short') => dateLabel(`${key}-01`, { month: style });
function lastMonths(count) {
  const [year, month] = state.day.split('-').map(Number);
  return Array.from({ length: count }, (_, index) => new Date(Date.UTC(year, month - 1 - (count - 1 - index), 1)).toISOString().slice(0, 7));
}
const sum = (list, key = 'amount') => list.reduce((total, item) => total + (typeof key === 'function' ? key(item) : item[key]), 0);

// ---------- Derived data ----------
function derive() {
  const day = state.day;
  const memberById = new Map(state.members.map((member) => [member.id, member]));
  const staffById = new Map(state.staff.map((item) => [item.id, item]));
  const lastVisit = new Map();
  const visits30 = new Map();
  for (const visit of state.visits) {
    if (!lastVisit.has(visit.memberId) || lastVisit.get(visit.memberId) < visit.date) lastVisit.set(visit.memberId, visit.date);
    if (diffDays(visit.date, day) < 30) visits30.set(visit.memberId, (visits30.get(visit.memberId) || 0) + 1);
  }
  const months = lastMonths(6);
  const byMonth = (list, dateKey = 'date', valueKey = 'amount') => months.map((key) => sum(list.filter((item) => monthKey(item[dateKey]) === key), valueKey));
  const revenue = byMonth(state.payments);
  const expenses = byMonth(state.expenses);
  const salaries = months.map((key) => sum(state.salaries.filter((item) => item.month === key)));
  const supplements = byMonth(state.invoices, 'date', 'total');
  const active = state.members.filter((member) => member.status !== 'Expired');
  const visitsByDay = Array.from({ length: 14 }, (_, index) => {
    const date = addDays(day, index - 13);
    return { date, count: state.visits.filter((visit) => visit.date === date).length };
  });
  const thisMonth = monthKey(day);
  const within = (date, from, to) => { const age = diffDays(date, day); return age >= from && age < to; };
  const window30 = {
    payments: state.payments.filter((item) => within(item.date, 0, 30)),
    previous: state.payments.filter((item) => within(item.date, 30, 60)),
    expenses: sum(state.expenses.filter((item) => within(item.date, 0, 30))),
    salaries: sum(state.salaries.filter((item) => within(item.date, 0, 30))),
    supplements: sum(state.invoices.filter((item) => within(item.date, 0, 30)), 'total'),
    tax: sum(state.invoices.filter((item) => within(item.date, 0, 30)), 'tax'),
    invoices: state.invoices.filter((item) => within(item.date, 0, 30)).length,
    expenseCount: state.expenses.filter((item) => within(item.date, 0, 30)).length,
  };
  return {
    window30,
    day, memberById, staffById, lastVisit, visits30, months, revenue, expenses, salaries, supplements, active, visitsByDay, thisMonth,
    todayPayments: state.payments.filter((payment) => payment.date === day),
    monthPayments: state.payments.filter((payment) => monthKey(payment.date) === thisMonth),
    expiring: state.members.filter((member) => member.status === 'Expiring'),
    expired: state.members.filter((member) => member.status === 'Expired'),
    openLeads: state.leads.filter((lead) => !['Converted', 'Lost', 'Closed'].includes(lead.status)),
    openTasks: state.tasks.filter((task) => !task.done),
    todayVisits: state.visits.filter((visit) => visit.date === day),
  };
}

const planName = (id) => state.plans.find((plan) => plan.id === id)?.name || 'Membership';
const planPrice = (id) => state.plans.find((plan) => plan.id === id)?.price || 0;
const staffName = (id) => D.staffById.get(id)?.name || '—';
const trend = (current, previous) => previous ? (current - previous) / previous * 100 : null;
const memberOptions = (filter = () => true) => state.members.filter(filter).sort((a, b) => a.name.localeCompare(b.name)).map((member) => [member.id, `${member.name} · ${member.id}`]);
const trainers = () => state.staff.filter((item) => item.role === 'Trainer' && item.active);
const relative = (date) => {
  const days = diffDays(D.day, date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
};
const timeAgo = (iso) => {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
};

// ---------- Shared fragments ----------
function memberRow(member, actions) {
  const last = D.lastVisit.get(member.id);
  return `<tr>
    <th scope="row"><button class="link-person" type="button" data-action="profile" data-id="${esc(member.id)}">${person(member.name, member.id)}</button></th>
    <td>${planName(member.plan)}</td><td>${member.trainerId ? esc(staffName(member.trainerId)) : '<span class="muted">—</span>'}</td>
    <td>${dateLabel(member.ends)}<small class="cell-sub">${relative(member.ends)}</small></td>
    <td>${badge(member.status)}</td><td>${last ? relative(last) : '<span class="muted">No visits</span>'}</td>
    <td class="actions">${actions(member)}</td></tr>`;
}
const memberHeaders = ['Member', 'Plan', 'Trainer', 'Valid through', 'Status', 'Last visit', ''];

function renewList(members, limit = 6) {
  if (!members.length) return '<div class="empty small"><p>No renewals due. Nice work.</p></div>';
  return `<ul class="list">${members.slice(0, limit).map((member) => `<li>
    ${person(member.name, `${planName(member.plan)} · ends ${dateLabel(member.ends)}`)}
    ${badge(member.status)}${button('Renew', 'renew', member.id, 'ghost small')}</li>`).join('')}</ul>`;
}

function segment(name, options, current) {
  return `<div class="segment" role="group" aria-label="${name}">${options.map(([value, text]) => `<button type="button" data-segment="${name}" data-value="${value}" aria-pressed="${value === current}">${text}</button>`).join('')}</div>`;
}

// ---------- Pages ----------
function dashboard() {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const monthTotal = sum(D.window30.payments);
  const avgVisits = Math.round(sum(D.visitsByDay.slice(0, 13), 'count') / 11);
  // Month-to-date comparisons: the same number of days into last month.
  const dayOfMonth = D.day.slice(8);
  const lastMonthToDate = (date) => monthKey(date) === D.months.at(-2) && date.slice(8) <= dayOfMonth;
  const newThisMonth = state.members.filter((member) => monthKey(member.joined) === D.thisMonth).length;
  const newLastMonth = state.members.filter((member) => lastMonthToDate(member.joined)).length;
  const monthExpenses = D.window30.expenses;
  const monthSalaries = D.window30.salaries;
  const supplementSales = D.window30.supplements;
  const net = monthTotal + supplementSales - monthExpenses - monthSalaries;
  const methodTotals = methods.map((method, index) => ({ label: method, value: sum(D.window30.payments.filter((payment) => payment.method === method)), tone: tonesFor[index] })).filter((item) => item.value);
  methodTotals.forEach((item) => { item.display = compact(item.value); });
  const statusSegments = [
    { label: 'Active', value: state.members.filter((member) => member.status === 'Active').length, tone: 'gold' },
    { label: 'Expiring', value: D.expiring.length, tone: 'sand' },
    { label: 'Expired', value: D.expired.length, tone: 'rose' },
  ];
  const due = [...D.expiring, ...D.expired.filter((member) => diffDays(member.ends, D.day) <= 7)].sort((a, b) => a.ends.localeCompare(b.ends));
  const pipeline = lists.pipeline.map((status) => [status, state.leads.filter((lead) => lead.status === status).length]);
  const pipeMax = Math.max(1, ...pipeline.map(([, count]) => count));

  return `${heading(`${greeting}, Owner`, `Here’s how Crown Fitness is doing on ${dateLabel(D.day, { weekday: 'long', day: 'numeric', month: 'long' })}.`,
    button('Record payment', 'record-payment', '', 'ghost', 'payments') + button('Add member', 'add-member', '', 'gold', 'plus'))}
    <div class="quick">
      ${[['check-in', 'Check in', 'attendance'], ['add-lead', 'New lead', 'leads'], ['add-expense', 'Add expense', 'finances'], ['sell-supplement', 'GST invoice', 'supplements'], ['add-task', 'New task', 'tasks'], ['new-campaign', 'Campaign', 'campaigns']]
        .map(([action, label, symbol]) => `<button type="button" class="quick-item" data-action="${action}">${icon(symbol, 20)}<span>${label}</span></button>`).join('')}
    </div>
    <div class="kpis">
      ${kpi('Active members', number(D.active.length), `${newThisMonth} joined this month · ${state.members.length} total`, 'members', newThisMonth || newLastMonth ? trend(newThisMonth, newLastMonth) : null)}
      ${kpi('Collected in 30 days', money(monthTotal), `${money(sum(D.todayPayments))} today`, 'payments', trend(monthTotal, sum(D.window30.previous)), sparkline(D.revenue))}
      ${kpi('Expiring in 7 days', number(D.expiring.length), `${D.expired.length} already expired`, 'renewals')}
      ${kpi('Check-ins today', number(D.todayVisits.length), `${avgVisits} a day on average`, 'attendance', null, sparkline(D.visitsByDay.map((item) => item.count), 'teal'))}
    </div>
    <div class="grid grid-main">
      ${card('Revenue', 'Membership collections over the last six months (* month to date)', areaChart(D.months.map((key, index) => ({ label: key === D.thisMonth ? `${monthLabel(key, 'long')} so far` : monthLabel(key, 'long'), short: key === D.thisMonth ? `${monthLabel(key)}*` : monthLabel(key), value: D.revenue[index] })), { label: 'Monthly revenue' }), `<a class="text-link" href="#analytics">Open analytics</a>`, 'span-2')}
      ${card('Cashflow', 'Last 30 days', `<ul class="cashflow">
        <li><span>${icon('payments', 16)}Memberships</span><strong>${money(monthTotal)}</strong></li>
        <li><span>${icon('supplements', 16)}Supplement sales</span><strong>${money(supplementSales)}</strong></li>
        <li class="out"><span>${icon('finances', 16)}Expenses</span><strong>− ${money(monthExpenses)}</strong></li>
        <li class="out"><span>${icon('employees', 16)}Salaries</span><strong>− ${money(monthSalaries)}</strong></li>
        <li class="net ${net < 0 ? 'neg' : ''}"><span>Net cashflow</span><strong>${money(net)}</strong></li></ul>`, `<a class="text-link" href="#finances">Details</a>`)}
    </div>
    <div class="grid grid-3">
      ${card('Renewals due', 'Expiring this week and recently expired', renewList(due), `<a class="text-link" href="#renewals">All renewals</a>`)}
      ${card('Payment methods', 'Share of collections, last 30 days', methodTotals.length ? donut(methodTotals, { center: compact(monthTotal), caption: '30 days', label: 'Payment methods' }) : '<div class="empty small"><p>No payments in the last 30 days.</p></div>')}
      ${card('Membership status', 'All members in the directory', donut(statusSegments, { center: String(state.members.length), caption: 'members', label: 'Membership status' }))}
    </div>
    <div class="grid grid-3">
      ${card('Recent payments', 'Latest collections at the desk', `<ul class="list">${state.payments.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map((payment) => `<li>${person(payment.name, `${payment.note} · ${payment.method}`)}<span class="amount">${money(payment.amount)}<small>${relative(payment.date)}</small></span></li>`).join('')}</ul>`, `<a class="text-link" href="#payments">View all</a>`)}
      ${card('Lead pipeline', `${D.openLeads.length} open leads`, `<ul class="bars">${pipeline.map(([status, count]) => `<li><span>${status}</span>${meter(count, pipeMax, status === 'Converted' ? 'green' : status === 'Lost' ? 'red' : '')}<strong>${count}</strong></li>`).join('')}</ul>`, `<a class="text-link" href="#leads">Pipeline</a>`)}
      ${card('Activity', 'Recent actions in this workspace', `<ul class="feed">${state.log.slice(0, 6).map((item) => `<li><span class="feed-dot"></span><div><p>${esc(item.text)}</p><small>${timeAgo(item.time)}</small></div></li>`).join('') || '<li class="muted">No activity yet.</li>'}</ul>`, `<a class="text-link" href="#settings">Logs</a>`)}
    </div>`;
}

function analytics() {
  const monthRevenue = D.revenue.at(-1);
  const arpm = D.active.length ? Math.round(monthRevenue / D.active.length) : 0;
  const firstEnded = state.members.filter((member) => state.periods.some((period) => period.memberId === member.id && period.ends < D.day));
  const renewed = firstEnded.filter((member) => state.periods.filter((period) => period.memberId === member.id).length > 1 || member.ends >= D.day);
  const renewalRate = firstEnded.length ? renewed.length / firstEnded.length * 100 : 0;
  const decided = state.leads.filter((lead) => ['Converted', 'Lost', 'Closed'].includes(lead.status));
  const conversion = decided.length ? state.leads.filter((lead) => lead.status === 'Converted').length / decided.length * 100 : 0;
  const days28 = Array.from({ length: 28 }, (_, index) => addDays(D.day, index - 27)).filter((date) => new Date(date).getUTCDay() !== 0);
  const avgDaily = Math.round(state.visits.filter((visit) => days28.includes(visit.date)).length / days28.length);
  const hours = Array.from({ length: 17 }, (_, index) => index + 6);
  const heat = [1, 2, 3, 4, 5, 6].map((weekday) => hours.map((hour) => state.visits.filter((visit) => new Date(visit.date).getUTCDay() === weekday && Number(visit.time.slice(0, 2)) === hour && diffDays(visit.date, D.day) < 28).length));
  const newMembers = D.months.map((key) => ({ label: monthLabel(key, 'long'), short: monthLabel(key), value: state.members.filter((member) => monthKey(member.joined) === key).length }));
  const flows = D.months.map((key, index) => ({ label: monthLabel(key, 'long'), short: monthLabel(key), income: D.revenue[index] + D.supplements[index], costs: D.expenses[index] + D.salaries[index] }));
  const planMix = state.plans.map((plan, index) => ({ label: plan.name, value: D.active.filter((member) => member.plan === plan.id).length, tone: tonesFor[index] }));
  const groupCount = (key, values) => values.map((value) => [value, state.members.filter((member) => member[key] === value).length]).filter(([, count]) => count);
  const meters = (pairs) => {
    const max = Math.max(1, ...pairs.map(([, count]) => count));
    return `<ul class="bars">${pairs.map(([label, count]) => `<li><span>${esc(label)}</span>${meter(count, max)}<strong>${count}</strong></li>`).join('')}</ul>`;
  };
  return `${heading('Analytics', 'Revenue, retention, attendance and growth across the club.', button('Export payments', 'export', '', 'ghost', 'download'))}
    <div class="kpis">
      ${kpi('Revenue per active member', money(arpm), 'Collected this month ÷ active members', 'payments')}
      ${kpi('Renewal rate', percent(renewalRate), `${renewed.length} of ${firstEnded.length} members renewed`, 'renewals')}
      ${kpi('Lead conversion', percent(conversion), `${decided.length} leads closed`, 'leads')}
      ${kpi('Average daily visits', number(avgDaily), 'Last four weeks, Mon–Sat', 'attendance')}
    </div>
    <div class="grid grid-main">
      ${card('Income vs costs', 'Memberships and supplements against expenses and salaries', barChart(flows, { series: [{ key: 'income', tone: 'gold', name: 'Income' }, { key: 'costs', tone: 'slate', name: 'Costs' }], label: 'Income versus costs' }), '', 'span-2')}
      ${card('Active plan mix', 'Which terms members choose', donut(planMix, { center: String(D.active.length), caption: 'active', label: 'Active plan mix' }))}
    </div>
    <div class="grid grid-main">
      ${card('When members train', 'Check-ins by weekday and hour, last four weeks', heatmap(heat, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], hours.map((hour) => `${hour > 12 ? hour - 12 : hour}${hour >= 12 ? 'p' : 'a'}`), 'Attendance heatmap'), '', 'span-2')}
      ${card('New members', 'Joins per month', barChart(newMembers, { format: (value) => String(value), label: 'New members per month' }))}
    </div>
    <div class="grid grid-3">
      ${card('How members found us', 'Acquisition source', meters(groupCount('source', lists.memberSources)))}
      ${card('Fitness goals', 'What members are training for', meters(groupCount('goal', lists.goals)))}
      ${card('Lead sources', 'Where enquiries come from', meters(lists.leadSources.map((source) => [source, state.leads.filter((lead) => (lead.source || 'Website') === source).length]).filter(([, count]) => count)))}
    </div>`;
}

function filteredMembers() {
  const text = view.query.trim().toLowerCase();
  return state.members.filter((member) => (view.status === 'All' || member.status === view.status)
    && (view.plan === 'All' || member.plan === view.plan)
    && (!text || member.name.toLowerCase().includes(text) || member.id.toLowerCase().includes(text) || member.phone.includes(text)));
}
function memberTable() {
  return table('Members', memberHeaders, filteredMembers().map((member) => memberRow(member, (item) =>
    (item.status === 'Expired' ? '' : button('Check in', 'quick-check-in', item.id, 'ghost small')) + button('Renew', 'renew', item.id, 'ghost small'))), 'No members match these filters.');
}
function members() {
  const counts = ['All', 'Active', 'Expiring', 'Expired'].map((status) => [status, status === 'All' ? state.members.length : state.members.filter((member) => member.status === status).length]);
  return `${heading('Members', 'Profiles, memberships, trainers and visit history.', button('Add member', 'add-member', '', 'gold', 'plus'))}
    <div class="chips">${counts.map(([status, count]) => `<button type="button" class="chip" data-filter-status="${status}" aria-pressed="${view.status === status}">${status}<span>${count}</span></button>`).join('')}</div>
    <section class="card">
      <div class="toolbar">
        <label class="search">${icon('search', 16)}<input id="member-search" type="search" placeholder="Search by name or member ID" value="${esc(view.query)}" aria-label="Search members"></label>
        <label class="mini-select"><span class="sr-only">Plan</span><select id="plan-filter">${[['All', 'All plans'], ...state.plans.map((plan) => [plan.id, plan.name])].map(([value, text]) => `<option value="${value}"${view.plan === value ? ' selected' : ''}>${text}</option>`).join('')}</select></label>
      </div>
      <div id="member-results">${memberTable()}</div>
    </section>`;
}

function leads() {
  const due = D.openLeads.filter((lead) => lead.followUp && lead.followUp <= D.day);
  const thisMonth = state.leads.filter((lead) => monthKey(lead.date) === D.thisMonth);
  const decided = state.leads.filter((lead) => ['Converted', 'Lost', 'Closed'].includes(lead.status));
  const converted = state.leads.filter((lead) => lead.status === 'Converted').length;
  const column = (status) => {
    const items = state.leads.filter((lead) => lead.status === status || (status === 'Lost' && lead.status === 'Closed'));
    return `<section class="lane" aria-label="${status}"><header><h2>${status}</h2><span>${items.length}</span></header>
      ${items.map((lead) => {
        const overdue = lead.followUp && lead.followUp < D.day && !['Converted', 'Lost', 'Closed'].includes(lead.status);
        return `<article class="lead-card">
          <div class="lead-top">${avatar(lead.name)}<div><strong>${esc(lead.name)}</strong><small>${esc(lead.source || 'Website')} · ${relative(lead.date)}</small></div></div>
          <p class="lead-interest">${icon('bolt', 14)}${esc(lead.interest === 'Tour' ? 'Gym tour' : `${lead.interest} membership`)}</p>
          ${lead.followUp && !['Converted', 'Lost', 'Closed'].includes(lead.status) ? `<p class="lead-follow ${overdue ? 'late' : ''}">${icon('clock', 14)}Follow up ${relative(lead.followUp).toLowerCase()}</p>` : ''}
          ${lead.notes ? `<p class="lead-notes">${esc(lead.notes)}</p>` : ''}
          <div class="lead-actions">${['Converted', 'Lost', 'Closed'].includes(lead.status) ? (lead.memberId ? `<button class="text-link" type="button" data-action="profile" data-id="${esc(lead.memberId)}">Open member</button>` : '') : button('Update', 'update-enquiry', lead.id, 'ghost small') + button('Convert', 'convert-lead', lead.id, 'gold small')}</div>
        </article>`;
      }).join('') || '<p class="lane-empty">No leads here.</p>'}</section>`;
  };
  return `${heading('Leads', 'Website enquiries, walk-ins and referrals, from first contact to membership.', button('Add lead', 'add-lead', '', 'gold', 'plus'))}
    <div class="kpis">
      ${kpi('Open leads', number(D.openLeads.length), 'Not yet converted or lost', 'leads')}
      ${kpi('Follow-ups due', number(due.length), 'Today or overdue', 'clock')}
      ${kpi('New this month', number(thisMonth.length), `${thisMonth.filter((lead) => lead.source === 'Website').length} from the website`, 'bolt')}
      ${kpi('Conversion rate', percent(decided.length ? converted / decided.length * 100 : 0), `${converted} converted`, 'check')}
    </div>
    <div class="kanban">${lists.pipeline.map(column).join('')}</div>`;
}

function payments() {
  const text = view.payQuery.trim().toLowerCase();
  const list = state.payments.slice().sort((a, b) => b.date.localeCompare(a.date))
    .filter((payment) => (view.method === 'All' || payment.method === view.method) && (!text || payment.name.toLowerCase().includes(text) || payment.id.toLowerCase().includes(text)));
  const last = sum(state.payments.filter((payment) => monthKey(payment.date) === D.months.at(-2)));
  const month = sum(D.monthPayments);
  return `${heading('Payments', 'Every membership collection, with receipts and export.', button('Export CSV', 'export', '', 'ghost', 'download') + button('Record payment', 'record-payment', '', 'gold', 'plus'))}
    <div class="kpis">
      ${kpi('Today', money(sum(D.todayPayments)), `${D.todayPayments.length} payments`, 'payments')}
      ${kpi('This month', money(month), `${D.monthPayments.length} payments`, 'analytics', null, sparkline(D.revenue))}
      ${kpi('Last month', money(last), monthLabel(D.months.at(-2), 'long'), 'history')}
      ${kpi('Average ticket', money(D.monthPayments.length ? Math.round(month / D.monthPayments.length) : 0), 'This month', 'bolt')}
    </div>
    <section class="card">
      <div class="toolbar">
        <label class="search">${icon('search', 16)}<input id="payment-search" type="search" placeholder="Search by member or receipt" value="${esc(view.payQuery)}" aria-label="Search payments"></label>
        ${segment('method', [['All', 'All'], ...methods.map((method) => [method, method])], view.method)}
      </div>
      ${table('Payments', ['Receipt', 'Member', 'Description', 'Date', 'Method', 'Amount', ''], list.map((payment) => `<tr>
        <td><code>${esc(payment.id)}</code></td><th scope="row">${person(payment.name, payment.memberId)}</th><td>${esc(payment.note)}</td>
        <td>${dateLabel(payment.date)}</td><td>${badge(payment.method)}</td><td class="num">${money(payment.amount)}</td>
        <td class="actions">${button('Receipt', 'receipt', payment.id, 'ghost small', 'bills')}</td></tr>`), 'No payments match.')}
    </section>`;
}

function bills() {
  const list = state.payments.slice().sort((a, b) => b.date.localeCompare(a.date));
  return `${heading('Bills & receipts', 'Printable receipts for every membership payment.', button('Record payment', 'record-payment', '', 'gold', 'plus'))}
    <div class="receipt-grid">${list.slice(0, 24).map((payment) => `<article class="receipt-card card">
      <header><span class="receipt-no">${esc(payment.id)}</span>${badge('Paid')}</header>
      ${person(payment.name, payment.memberId)}
      <p class="receipt-note">${esc(payment.note)}</p>
      <div class="receipt-foot"><div><small>${dateLabel(payment.date)} · ${esc(payment.method)}</small><strong>${money(payment.amount)}</strong></div>${button('View', 'receipt', payment.id, 'ghost small', 'print')}</div>
    </article>`).join('')}</div>
    ${list.length > 24 ? `<p class="footnote">Showing the latest 24 receipts. Find older ones under <a class="text-link" href="#payments">Payments</a>.</p>` : ''}`;
}

function supplements() {
  const low = state.products.filter((product) => product.stock <= 5);
  const stockBadge = (stock) => badge(stock === 0 ? 'Out of stock' : stock <= 5 ? 'Low stock' : 'In stock');
  return `${heading('Supplements (GST)', 'Stock, sales and GST invoices for the supplement counter.', button('Add product', 'add-product', '', 'ghost', 'plus') + button('New invoice', 'sell-supplement', '', 'gold', 'bills'))}
    <div class="kpis">
      ${kpi('Sales, 30 days', money(D.window30.supplements), `${D.window30.invoices} invoices`, 'supplements')}
      ${kpi('GST collected', money(D.window30.tax), 'Included in sales, last 30 days', 'bills')}
      ${kpi('Products', number(state.products.length), `${sum(state.products, 'stock')} units in stock`, 'dashboard')}
      ${kpi('Low stock', number(low.length), low.length ? low.map((item) => item.name).slice(0, 2).join(', ') : 'All stocked', 'overdue')}
    </div>
    <div class="grid grid-main">
      ${card('Inventory', 'Prices include GST', table('Inventory', ['Product', 'Price', 'GST', 'Stock', 'Status', ''], state.products.map((product) => `<tr>
        <th scope="row">${esc(product.name)}</th><td class="num">${money(product.price)}</td><td>${product.gst}%</td><td class="num">${product.stock}</td><td>${stockBadge(product.stock)}</td>
        <td class="actions">${button('Restock', 'restock', product.id, 'ghost small')}${button('Sell', 'sell-supplement', product.id, 'ghost small')}</td></tr>`), 'Add your first product.'), '', 'span-2')}
      ${card('Recent invoices', 'GST breakdown per sale', `<ul class="list">${state.invoices.slice(0, 6).map((invoice) => `<li><div class="stack"><strong>${esc(invoice.customer)}</strong><small>${esc(invoice.id)} · ${esc(invoice.lines.map((line) => `${line.qty}× ${line.name}`).join(', '))}</small></div><span class="amount">${money(invoice.total)}<small>GST ${money(invoice.tax)}</small></span>${button('View', 'invoice', invoice.id, 'ghost small')}</li>`).join('') || '<li class="muted">No invoices yet.</li>'}</ul>`)}
    </div>`;
}

function finances() {
  const month = D.thisMonth;
  const income = sum(D.window30.payments) + D.window30.supplements;
  const expenses = D.window30.expenses;
  const salaries = D.window30.salaries;
  const recent = state.expenses.slice().sort((a, b) => b.date.localeCompare(a.date));
  const categories = lists.expenseCategories.map((category) => [category, sum(state.expenses.filter((item) => item.category === category && diffDays(item.date, D.day) < 90))]).filter(([, value]) => value).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...categories.map(([, value]) => value));
  const payroll = state.staff.filter((item) => item.active).map((item) => ({ ...item, paid: state.salaries.find((salary) => salary.staffId === item.id && salary.month === month) }));
  const admin = role === 'admin';
  return `${heading('Salaries & expenses', 'Cashflow, running costs and payroll for the club.', button('Add expense', 'add-expense', '', 'gold', 'plus'))}
    <div class="kpis">
      ${kpi('Income, 30 days', money(income), 'Memberships and supplements', 'payments')}
      ${kpi('Expenses, 30 days', money(expenses), `${D.window30.expenseCount} bills recorded`, 'finances')}
      ${kpi('Salaries, 30 days', money(salaries), `${payroll.filter((item) => item.paid).length} of ${payroll.length} paid for ${monthLabel(month, 'long')}`, 'employees')}
      ${kpi('Net cashflow', money(income - expenses - salaries), 'Last 30 days', 'analytics')}
    </div>
    <div class="grid grid-main">
      ${card('Payroll', `${monthLabel(month, 'long')} salaries`, table('Payroll', ['Team member', 'Role', 'Monthly salary', 'Status', ''], payroll.map((item) => `<tr>
        <th scope="row">${person(item.name, item.speciality)}</th><td>${badge(item.role)}</td><td class="num">${money(item.salary)}</td>
        <td>${item.paid ? badge('Paid') : badge('Due')}</td><td class="actions">${item.paid ? `<small class="muted">${dateLabel(item.paid.date)}</small>` : admin ? button('Pay salary', 'pay-salary', item.id, 'ghost small') : ''}</td></tr>`), 'No active team members.'), '', 'span-2')}
      ${card('Where the money goes', 'Expenses by category, last 90 days', `<ul class="bars">${categories.map(([category, value]) => `<li><span>${category}</span>${meter(value, max)}<strong>${compact(value)}</strong></li>`).join('')}</ul>`)}
    </div>
    ${card('Expenses', 'All recorded running costs', table('Expenses', ['Date', 'Description', 'Category', 'Vendor', 'Method', 'Amount'], recent.map((item) => `<tr>
      <td>${dateLabel(item.date)}</td><th scope="row">${esc(item.description)}</th><td>${badge(item.category)}</td><td>${esc(item.vendor || '—')}</td><td>${esc(item.method)}</td><td class="num">${money(item.amount)}</td></tr>`), 'No expenses recorded.'))}`;
}

function renewals() {
  const tabs = [['week', 'Due in 7 days'], ['month', 'Due in 30 days'], ['expired', 'Expired']];
  const list = state.members.filter((member) => {
    const days = diffDays(D.day, member.ends);
    if (view.renewals === 'week') return days >= 0 && days <= 7;
    if (view.renewals === 'month') return days >= 0 && days <= 30;
    return days < 0;
  }).sort((a, b) => view.renewals === 'expired' ? b.ends.localeCompare(a.ends) : a.ends.localeCompare(b.ends));
  const value = sum(list, (member) => planPrice(member.plan));
  return `${heading('Renewals', 'Memberships coming up for renewal, and those that have lapsed.', button('Open reminders', 'go', 'reminders', 'ghost', 'whatsapp'))}
    <div class="kpis">
      ${kpi('Due this week', number(state.members.filter((member) => { const days = diffDays(D.day, member.ends); return days >= 0 && days <= 7; }).length), 'Expiring in the next 7 days', 'renewals')}
      ${kpi('Due this month', number(state.members.filter((member) => { const days = diffDays(D.day, member.ends); return days >= 0 && days <= 30; }).length), 'Next 30 days', 'classes')}
      ${kpi('Expired', number(D.expired.length), 'Need a renewal to train', 'overdue')}
      ${kpi('Renewal value', money(value), 'In the current view, at plan prices', 'payments')}
    </div>
    <section class="card"><div class="toolbar">${segment('renewals', tabs, view.renewals)}</div>
      ${table('Renewals', memberHeaders, list.map((member) => memberRow(member, (item) => button('Renew', 'renew', item.id, 'gold small'))), 'Nothing due in this window.')}
    </section>`;
}

function overdue() {
  const list = D.expired.map((member) => ({ member, days: diffDays(member.ends, D.day) })).sort((a, b) => b.days - a.days);
  const bucket = (min, max) => list.filter((item) => item.days >= min && item.days <= max);
  const buckets = [['1–7 days', bucket(1, 7)], ['8–30 days', bucket(8, 30)], ['31+ days', bucket(31, 100000)]];
  return `${heading('Overdue tracking', 'Lapsed memberships ranked by how long they have been overdue.', button('Run WhatsApp reminders', 'go', 'reminders', 'gold', 'whatsapp'))}
    <div class="kpis">
      ${buckets.map(([label, items], index) => kpi(`Overdue ${label}`, number(items.length), money(sum(items, (item) => planPrice(item.member.plan))) + ' at plan prices', ['clock', 'overdue', 'history'][index])).join('')}
      ${kpi('Recoverable revenue', money(sum(list, (item) => planPrice(item.member.plan))), `${list.length} lapsed members`, 'payments')}
    </div>
    ${card('Overdue members', 'Renewing here records the payment and restarts the membership', table('Overdue members', ['Member', 'Plan', 'Expired on', 'Overdue', 'Last visit', 'WhatsApp', ''], list.map(({ member, days }) => `<tr>
      <th scope="row"><button class="link-person" type="button" data-action="profile" data-id="${esc(member.id)}">${person(member.name, member.id)}</button></th>
      <td>${planName(member.plan)}</td><td>${dateLabel(member.ends)}</td><td>${badge(days > 30 ? 'Overdue' : days > 7 ? 'Expiring' : 'New')} <small class="cell-sub">${days} days</small></td>
      <td>${D.lastVisit.get(member.id) ? relative(D.lastVisit.get(member.id)) : '—'}</td><td>${member.consent ? 'Opted in' : '<span class="muted">No opt-in</span>'}</td>
      <td class="actions">${button('Renew', 'renew', member.id, 'gold small')}</td></tr>`), 'No overdue memberships.'))}`;
}

function reminders() {
  const enabled = state.settings.enabled;
  return `${heading('WhatsApp reminders', 'Automatic renewal reminders before and after a membership ends.', button('Run reminder check', 'run-automations', '', 'gold', 'whatsapp'))}
    <div class="grid grid-main">
      <section class="card span-2 automation">
        <div class="automation-head">
          <span class="wa-mark">${icon('whatsapp', 26)}</span>
          <div><h2>Renewal reminders</h2><p>${state.demo ? 'Demo mode: messages are simulated and logged, nothing is sent.' : state.whatsappReady ? 'Connected to WhatsApp Business.' : 'Connect WhatsApp Business to enable live sending.'}</p></div>
          <button class="switch" type="button" role="switch" aria-checked="${enabled}" data-action="toggle-automation" aria-label="Renewal reminders"><span></span></button>
        </div>
        <div class="rules">
          <div><strong>Before expiry</strong><p>Sent when a membership ends within 3 days.</p></div>
          <div><strong>After expiry</strong><p>Sent up to 14 days after a membership lapses.</p></div>
          <div><strong>Last run</strong><p>${state.settings.lastRun ? `${dateLabel(state.settings.lastRun.slice(0, 10))} · ${timeAgo(state.settings.lastRun)}` : 'Not run yet'}</p></div>
        </div>
      </section>
      ${kpi('Ready for next run', number(state.queue.length), 'Members with WhatsApp opt-in', 'reminders')}
    </div>
    ${card('Queue', 'Reminders the next check will send', table('Reminder queue', ['Member', 'Stage', 'Membership ends', ''], state.queue.map((item) => `<tr>
      <th scope="row">${person(item.name, item.id)}</th><td>${badge(item.stage === 'upcoming' ? 'Expiring' : 'Expired')}</td><td>${dateLabel(item.ends)}</td>
      <td class="actions">${button('Preview', 'message', item.id, 'ghost small')}</td></tr>`), 'Nobody is due a reminder right now.'))}`;
}

function campaigns() {
  return `${heading('Campaigns', 'Broadcast WhatsApp messages to members and leads who opted in.', button('New campaign', 'new-campaign', '', 'gold', 'plus'))}
    <div class="campaign-grid">${state.campaigns.map((campaign) => `<article class="card campaign">
      <header><span class="kpi-icon">${icon('campaigns', 18)}</span><div><h2>${esc(campaign.name)}</h2><small>${dateLabel(campaign.date)} · ${esc(campaign.audience)}</small></div>${badge(campaign.status)}</header>
      <div class="bubble">${esc(campaign.message)}</div>
      <footer><span><strong>${campaign.recipients}</strong> recipients</span></footer></article>`).join('') || '<div class="empty"><p>No campaigns yet. Create one to reach members on WhatsApp.</p></div>'}</div>`;
}

function history() {
  const items = [
    ...state.messages.map((message) => ({ date: message.date, name: message.name, kind: message.stage === 'upcoming' ? 'Renewal reminder' : 'Expiry follow-up', status: message.status, text: message.message })),
    ...state.campaigns.map((campaign) => ({ date: campaign.date, name: `${campaign.recipients} recipients`, kind: `Campaign · ${campaign.name}`, status: campaign.status, text: campaign.message })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return `${heading('WA history', 'Every WhatsApp reminder and campaign this workspace has sent or simulated.', button('Run reminder check', 'run-automations', '', 'gold', 'whatsapp'))}
    ${card('Message log', `${items.length} messages`, table('WhatsApp history', ['Date', 'Recipient', 'Type', 'Message', 'Status'], items.map((item) => `<tr>
      <td>${dateLabel(item.date)}</td><th scope="row">${esc(item.name)}</th><td>${esc(item.kind)}</td><td class="clip">${esc(item.text)}</td><td>${badge(item.status)}</td></tr>`), 'No messages yet. Run the reminder check to simulate one.'))}`;
}

function classes() {
  const today = new Date(D.day).getUTCDay();
  return `${heading('Classes', 'Weekly group timetable, trainers and bookings.', button('Add class', 'add-class', '', 'gold', 'plus'))}
    <div class="kpis">
      ${kpi('Classes a week', number(state.classes.length), `${new Set(state.classes.map((item) => item.name)).size} formats`, 'classes')}
      ${kpi('Bookings this week', number(sum(state.classes, 'booked')), `of ${sum(state.classes, 'capacity')} spots`, 'members')}
      ${kpi('Average fill', percent(sum(state.classes, 'booked') / Math.max(1, sum(state.classes, 'capacity')) * 100), 'Across the timetable', 'analytics')}
      ${kpi('Today', number(state.classes.filter((item) => item.day === today).length), weekdays[today] === 'Sun' ? 'Closed on Sunday' : `${weekdays[today]} sessions`, 'clock')}
    </div>
    <div class="timetable">${[1, 2, 3, 4, 5, 6].map((weekday) => `<section class="day ${weekday === today ? 'today' : ''}"><h2>${weekdays[weekday]}${weekday === today ? '<span>Today</span>' : ''}</h2>
      ${state.classes.filter((item) => item.day === weekday).sort((a, b) => a.time.localeCompare(b.time)).map((item) => `<article class="session">
        <time>${item.time}</time><strong>${esc(item.name)}</strong><small>${esc(staffName(item.trainerId))} · ${item.duration} min</small>
        <div class="session-fill">${meter(item.booked, item.capacity, item.booked >= item.capacity ? 'red' : '')}<span>${item.booked}/${item.capacity}</span></div>
        ${item.booked < item.capacity ? button('Book spot', 'book-class', item.id, 'ghost small') : badge('Full')}
      </article>`).join('') || '<p class="lane-empty">No classes.</p>'}</section>`).join('')}</div>`;
}

function attendance() {
  const days = D.visitsByDay.filter((item) => new Date(item.date).getUTCDay() !== 0);
  const avg = Math.round(sum(days.slice(0, -1), 'count') / Math.max(1, days.length - 1));
  const hourCounts = Array.from({ length: 24 }, (_, hour) => state.visits.filter((visit) => Number(visit.time.slice(0, 2)) === hour).length);
  const peak = hourCounts.indexOf(Math.max(...hourCounts));
  const weekMembers = new Set(state.visits.filter((visit) => diffDays(visit.date, D.day) < 7).map((visit) => visit.memberId)).size;
  const hours = Array.from({ length: 17 }, (_, index) => index + 6);
  const heat = [1, 2, 3, 4, 5, 6].map((weekday) => hours.map((hour) => state.visits.filter((visit) => new Date(visit.date).getUTCDay() === weekday && Number(visit.time.slice(0, 2)) === hour && diffDays(visit.date, D.day) < 28).length));
  const log = state.visits.filter((visit) => visit.date === D.day).sort((a, b) => b.time.localeCompare(a.time));
  return `${heading('Attendance', 'Check-ins, peak hours and who is training.', button('Check in member', 'check-in', '', 'gold', 'check'))}
    <div class="kpis">
      ${kpi('Check-ins today', number(D.todayVisits.length), `Limit of ${state.maxCheckIns || 2} per member a day`, 'attendance')}
      ${kpi('Daily average', number(avg), 'Last two weeks, Mon–Sat', 'analytics', null, sparkline(days.map((item) => item.count), 'teal'))}
      ${kpi('Peak hour', `${peak > 12 ? peak - 12 : peak}:00 ${peak >= 12 ? 'pm' : 'am'}`, 'Busiest time on the floor', 'clock')}
      ${kpi('Members this week', number(weekMembers), `${percent(weekMembers / Math.max(1, D.active.length) * 100)} of active members`, 'members')}
    </div>
    <div class="grid grid-main">
      ${card('Peak times', 'Check-ins by weekday and hour, last four weeks', heatmap(heat, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], hours.map((hour) => `${hour > 12 ? hour - 12 : hour}${hour >= 12 ? 'p' : 'a'}`), 'Attendance heatmap'), '', 'span-2')}
      ${card('Last 14 days', 'Daily check-ins', barChart(D.visitsByDay.map((item) => ({ label: dateLabel(item.date, { weekday: 'long', day: 'numeric', month: 'short' }), short: dateLabel(item.date, { weekday: 'narrow' }), value: item.count })), { format: (value) => String(value), label: 'Daily check-ins' }))}
    </div>
    ${card('Today’s log', `${log.length} check-ins`, table('Today’s check-ins', ['Time', 'Member', 'Plan', 'Status'], log.map((visit) => {
      const member = D.memberById.get(visit.memberId);
      return `<tr><td><code>${esc(visit.time)}</code></td><th scope="row">${person(visit.name, visit.memberId)}</th><td>${member ? planName(member.plan) : '—'}</td><td>${member ? badge(member.status) : ''}</td></tr>`;
    }), 'No check-ins yet today.'))}`;
}

function workouts() {
  return `${heading('Workouts', 'Training plans your coaches assign to members.', button('New plan', 'add-workout', '', 'gold', 'plus'))}
    <div class="plan-grid">${state.workouts.map((plan) => `<article class="card workout">
      <header><div><h2>${esc(plan.name)}</h2><small>${esc(plan.program)} · ${esc(plan.level)} · ${plan.days} days a week</small></div>${badge(plan.program === 'Bodybuilding' ? 'Trainer' : 'Active')}</header>
      <ol class="exercises">${plan.exercises.map((exercise) => `<li>${esc(exercise)}</li>`).join('')}</ol>
      <footer><div class="faces">${plan.members.slice(0, 5).map((id) => avatar(D.memberById.get(id)?.name || id)).join('')}${plan.members.length > 5 ? `<span class="avatar more">+${plan.members.length - 5}</span>` : ''}</div><span class="muted">${plan.members.length} members</span>${button('Assign', 'assign-workout', plan.id, 'ghost small')}</footer>
    </article>`).join('')}</div>`;
}

function challengeStatus(challenge) {
  if (challenge.starts > D.day) return 'Upcoming';
  if (challenge.ends < D.day) return 'Completed';
  return 'Ongoing';
}
function challenges() {
  return `${heading('Challenges', 'Friendly competitions that keep members coming back.', button('New challenge', 'add-challenge', '', 'gold', 'plus'))}
    <div class="plan-grid">${state.challenges.map((challenge) => {
      const ranked = challenge.participants.slice().sort((a, b) => b.progress - a.progress);
      return `<article class="card challenge">
        <header><span class="kpi-icon">${icon('challenges', 18)}</span><div><h2>${esc(challenge.name)}</h2><small>${dateLabel(challenge.starts)} – ${dateLabel(challenge.ends)} · Target ${challenge.target} ${esc(challenge.unit)}</small></div>${badge(challengeStatus(challenge))}</header>
        ${challenge.prize ? `<p class="prize">${icon('bolt', 14)}Prize: ${esc(challenge.prize)}</p>` : ''}
        <ol class="leaderboard">${ranked.slice(0, 5).map((item, index) => `<li><span class="rank">${index + 1}</span>${avatar(item.name)}<span class="lb-name">${esc(item.name)}</span>${meter(item.progress, challenge.target)}<strong>${item.progress}</strong></li>`).join('') || '<li class="muted">No participants yet.</li>'}</ol>
        <footer><span class="muted">${challenge.participants.length} participants</span>${challengeStatus(challenge) === 'Completed' ? '' : button('Add participant', 'join-challenge', challenge.id, 'ghost small')}</footer>
      </article>`;
    }).join('')}</div>`;
}

function tasks() {
  const groupsList = [
    ['Overdue', state.tasks.filter((task) => !task.done && task.due < D.day)],
    ['Today', state.tasks.filter((task) => !task.done && task.due === D.day)],
    ['Upcoming', state.tasks.filter((task) => !task.done && task.due > D.day)],
    ['Done', state.tasks.filter((task) => task.done)],
  ];
  return `${heading('Tasks', 'Admin to-dos for the team, with owners and due dates.', button('New task', 'add-task', '', 'gold', 'plus'))}
    <div class="task-columns">${groupsList.map(([label, items]) => `<section class="card task-group"><header class="card-head"><div><h2>${label}</h2></div><span class="count">${items.length}</span></header>
      <ul class="task-list">${items.sort((a, b) => a.due.localeCompare(b.due)).map((task) => `<li class="${task.done ? 'done' : ''}">
        <button class="tick" type="button" data-action="toggle-task" data-id="${esc(task.id)}" aria-pressed="${task.done}" aria-label="${task.done ? 'Reopen' : 'Complete'} ${esc(task.title)}">${icon('check', 14)}</button>
        <div><p>${esc(task.title)}</p><small>${task.assignee ? esc(staffName(task.assignee)) : 'Unassigned'} · ${relative(task.due)}</small></div>${badge(task.priority)}</li>`).join('') || '<li class="muted">Nothing here.</li>'}</ul></section>`).join('')}</div>`;
}

function employees() {
  return `${heading('Employees', 'Your team, roles, salaries and status.', button('Add team member', 'add-staff', '', 'gold', 'plus'))}
    <div class="kpis">
      ${kpi('Team size', number(state.staff.filter((item) => item.active).length), `${state.staff.length} on record`, 'employees')}
      ${kpi('Trainers', number(trainers().length), 'Coaching on the floor', 'trainers')}
      ${kpi('Monthly payroll', money(sum(state.staff.filter((item) => item.active), 'salary')), 'Active team members', 'finances')}
      ${kpi('Open tasks', number(D.openTasks.length), 'Assigned across the team', 'tasks')}
    </div>
    ${card('Team', 'Everyone who works at the club', table('Team', ['Name', 'Role', 'Focus', 'Joined', 'Salary', 'Status', ''], state.staff.map((item) => `<tr>
      <th scope="row">${person(item.name, item.id)}</th><td>${badge(item.role)}</td><td>${esc(item.speciality || '—')}</td><td>${dateLabel(item.joined)}</td>
      <td class="num">${money(item.salary)}</td><td>${badge(item.active ? 'Active' : 'Inactive')}</td>
      <td class="actions">${button(item.active ? 'Deactivate' : 'Activate', 'toggle-staff', item.id, 'ghost small')}</td></tr>`), 'Add your first team member.'))}`;
}

function trainersPage() {
  return `${heading('Trainers', 'Coaches, their clients and their classes.', button('Add trainer', 'add-staff', 'Trainer', 'gold', 'plus'))}
    <div class="plan-grid">${trainers().map((coach) => {
      const clients = state.members.filter((member) => member.trainerId === coach.id);
      const sessions = state.classes.filter((item) => item.trainerId === coach.id);
      return `<article class="card trainer">
        <header>${avatar(coach.name, 'avatar-lg avatar-gold')}<div><h2>${esc(coach.name)}</h2><small>${esc(coach.speciality)}</small></div></header>
        <dl class="trainer-stats"><div><dt>Clients</dt><dd>${clients.length}</dd></div><div><dt>Classes a week</dt><dd>${sessions.length}</dd></div><div><dt>Since</dt><dd>${dateLabel(coach.joined, { month: 'short', year: 'numeric' })}</dd></div></dl>
        <ul class="list compact">${clients.slice(0, 4).map((member) => `<li>${person(member.name, planName(member.plan))}${badge(member.status)}</li>`).join('') || '<li class="muted">No personal clients yet.</li>'}</ul>
      </article>`;
    }).join('')}</div>`;
}

function settings() {
  const gym = state.gym;
  const permissions = [['Members, check-ins and payments', true, true], ['Leads and classes', true, true], ['Analytics and dashboard', true, false], ['Salaries, expenses and supplements', true, false], ['Team, tasks and settings', true, false], ['WhatsApp campaigns', true, false]];
  return `${heading('Settings', 'Gym profile, plans, team access and the action log.')}
    <div class="grid grid-main">
      ${card('Gym profile', 'Shown on receipts and GST invoices', form('save-gym', 'Save profile', row(field('name', 'Gym name', 'required maxlength="60"', gym.name), field('phone', 'Phone', 'required maxlength="24"', gym.phone)) + field('address', 'Address', 'required maxlength="160"', gym.address) + row(field('hours', 'Opening hours', 'required maxlength="80"', gym.hours), field('gstin', 'GSTIN (optional)', 'maxlength="15" placeholder="24ABCDE1234F1Z5"', gym.gstin))).replace('<button class="btn ghost" type="button" data-dismiss>Cancel</button>', ''), '', 'span-2')}
      ${card('Plans & pricing', 'Membership terms offered at the desk', `<ul class="list">${state.plans.map((plan) => `<li><div class="stack"><strong>${plan.name}</strong><small>${plan.days} days</small></div><span class="amount">${money(plan.price)}<small>${money(Math.round(plan.price / (plan.days / 30)))} a month</small></span></li>`).join('')}</ul>`)}
    </div>
    <div class="grid grid-main">
      ${card('Team & access', 'What each role can open', table('Permissions', ['Area', 'Super admin', 'Front desk'], permissions.map(([areaName, admin, desk]) => `<tr><th scope="row">${areaName}</th><td>${admin ? badge('Enabled') : '—'}</td><td>${desk ? badge('Enabled') : '<span class="muted">Hidden</span>'}</td></tr>`), ''), '', 'span-2')}
      ${card('Demo workspace', state.demo ? 'Sample data for this browser' : 'Live workspace', state.demo ? `<p class="muted">Restore the original sample members, payments and records for this browser.</p><div class="form-actions start">${button('Reset demo', 'reset-demo', '', 'ghost')}</div>` : '<p class="muted">Live data is stored on the server.</p>')}
    </div>
    ${card('Action log', 'Recent changes made in this workspace', table('Action log', ['When', 'Action'], state.log.slice(0, 40).map((item) => `<tr><td>${dateLabel(item.time.slice(0, 10))}<small class="cell-sub">${timeAgo(item.time)}</small></td><td>${esc(item.text)}</td></tr>`), 'No actions yet.'))}`;
}

const renderers = { dashboard, analytics, members, leads, payments, bills, supplements, finances, renewals, overdue, reminders, campaigns, history, classes, attendance, workouts, challenges, tasks, employees, trainers: trainersPage, settings };

// ---------- Shell ----------
function current() {
  let name = location.hash.slice(1);
  name = legacy[name] || name;
  if (!Object.hasOwn(pages, name)) name = role === 'desk' ? 'members' : 'dashboard';
  if (role === 'desk' && !deskPages.includes(name)) name = 'members';
  return name;
}

function navBadge(id) {
  const map = {
    members: [state.members.length, ''], leads: [D.openLeads.length, 'amber'], renewals: [D.expiring.length, 'amber'],
    overdue: [D.expired.length, 'red'], tasks: [D.openTasks.length, 'violet'], reminders: [state.queue.length, 'green'],
  };
  const [count, tone] = map[id] || [];
  return count ? `<span class="nav-badge ${tone}">${count}</span>` : '';
}

function renderNav(active) {
  const visible = role === 'admin' ? groups : [{ label: 'Front desk', items: groups.flatMap((group) => group.items).filter(([id]) => deskPages.includes(id)) }];
  nav.innerHTML = visible.map((group) => `<div class="nav-group"><p>${group.label}</p>${group.items.map(([id, name]) => `<a href="#${id}" ${id === active ? 'aria-current="page"' : ''}>${icon(id === 'trainers' ? 'workouts' : id, 18)}<span>${name}</span>${navBadge(id)}</a>`).join('')}</div>`).join('');
  const bottom = (role === 'desk' ? ['members', 'attendance', 'payments', 'leads'] : ['dashboard', 'members', 'attendance', 'payments']);
  $('#bottom-nav').innerHTML = bottom.map((id) => `<a href="#${id}" ${id === active ? 'aria-current="page"' : ''}>${icon(id, 20)}<span>${pages[id].name}</span></a>`).join('') + `<button type="button" data-open-nav>${icon('dashboard', 20)}<span>More</span></button>`;
}

function render(focus = false) {
  D = derive();
  const name = current();
  renderNav(name);
  $('#crumb-group').textContent = role === 'desk' ? 'Front desk' : pages[name].group;
  $('#crumb-page').textContent = pages[name].name;
  document.title = `${pages[name].name} | Crown Fitness Admin`;
  main.innerHTML = renderers[name]();
  main.setAttribute('aria-busy', 'false');
  applyWidths(main);
  for (const control of document.querySelectorAll('[data-role]')) control.setAttribute('aria-pressed', String(control.dataset.role === role));
  $('#role-banner').hidden = role !== 'desk';
  $('#role-label').textContent = role === 'desk' ? 'Front desk' : 'Super admin';
  $('.profile .avatar').textContent = role === 'desk' ? 'FD' : 'SA';
  $('.profile strong').textContent = role === 'desk' ? 'Hetal Panchal' : 'Owner';
  $('#gym-name').textContent = state.gym?.name || 'Crown Fitness';
  if (focus) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}

async function load() {
  try {
    state = await request('/api/staff/state');
    const mode = $('#mode');
    mode.hidden = false;
    mode.textContent = state.demo ? 'Demo workspace' : 'Live';
    mode.dataset.live = String(!state.demo);
    render();
  } catch (error) {
    main.innerHTML = `<div class="empty">${icon('overdue', 22)}<p>${esc(error.message)}</p>${button('Try again', 'reload', '', 'gold')}</div>`;
  }
}

function notice(text, error = false) {
  toast.innerHTML = `${icon(error ? 'overdue' : 'check', 16)}<span>${esc(text)}</span>`;
  toast.dataset.status = error ? 'error' : 'success';
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

function openPanel(title, html, wide = false) {
  $('#panel-title').textContent = title;
  panelBody.innerHTML = html;
  panel.classList.toggle('wide', wide);
  applyWidths(panelBody);
  if (!panel.open) panel.showModal();
  panelBody.querySelector('input:not([type=hidden]), select, textarea')?.focus();
}

// ---------- Forms & detail panels ----------
const methodSelect = (optional) => select('method', optional ? 'Payment received' : 'Payment method', [...(optional ? [['', 'Record payment later']] : []), ...methods], optional ? 'UPI' : 'UPI');
const planSelect = (selected = 'monthly') => select('plan', 'Membership plan', state.plans.map((plan) => [plan.id, `${plan.name} · ${money(plan.price)}`]), selected);
const memberSelect = (filter, label = 'Member', name = 'id', optional = '') => select(name, label, [...(optional ? [['', optional]] : []), ...memberOptions(filter)]);
const staffSelect = (name, label, filter = () => true, optional = '') => select(name, label, [...(optional ? [['', optional]] : []), ...state.staff.filter((item) => item.active && filter(item)).map((item) => [item.id, `${item.name} · ${item.role}`])]);

function memberForm(member) {
  const fields = row(field('name', 'Full name', 'required maxlength="80" autocomplete="off"', member?.name), field('phone', 'Mobile number', `type="tel" maxlength="24" ${member && !member.phone ? '' : 'required'} placeholder="${state.demo ? 'Sample: +1 202 555 0101' : '10-digit mobile'}"`, member?.phone))
    + (member ? '' : row(planSelect(), methodSelect(true)))
    + row(select('gender', 'Gender', [['', 'Not specified'], ...lists.genders], member?.gender || ''), select('goal', 'Fitness goal', [['', 'Not specified'], ...lists.goals], member?.goal || ''))
    + row(select('source', 'How they found us', [['', 'Not specified'], ...lists.memberSources], member?.source || ''), staffSelect('trainerId', 'Personal trainer', (item) => item.role === 'Trainer', 'No trainer'))
    + checkbox('consent', 'Member agreed to receive WhatsApp renewal reminders', member?.consent);
  openPanel(member ? 'Edit member' : 'Add member', form(member ? 'edit-member' : 'add-member', member ? 'Save changes' : 'Add member', fields, member?.id));
  if (member?.trainerId) panelBody.querySelector('[name=trainerId]').value = member.trainerId;
}

function profile(id) {
  const member = D.memberById.get(id);
  if (!member) return;
  const paymentsList = state.payments.filter((payment) => payment.memberId === id).sort((a, b) => b.date.localeCompare(a.date));
  const periods = state.periods.filter((period) => period.memberId === id).sort((a, b) => b.starts.localeCompare(a.starts));
  const visits = state.visits.filter((visit) => visit.memberId === id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const plansFor = state.workouts.filter((plan) => plan.members.includes(id));
  const challengesFor = state.challenges.filter((challenge) => challenge.participants.some((item) => item.memberId === id));
  const total = state.plans.find((plan) => plan.id === member.plan)?.days || 30;
  const left = Math.max(0, diffDays(D.day, member.ends) + 1);
  openPanel(member.name, `<div class="profile-head">${avatar(member.name, 'avatar-xl avatar-gold')}<div><p class="profile-name">${esc(member.name)}</p><p class="muted">${esc(member.id)} · Member since ${dateLabel(member.joined)}</p><div class="profile-tags">${badge(member.status)}${member.goal ? badge(member.goal) : ''}${member.trainerId ? `<span class="badge neutral">Coach: ${esc(staffName(member.trainerId))}</span>` : ''}</div></div></div>
    <div class="profile-stats">
      <div><small>Membership</small><strong>${planName(member.plan)}</strong><span class="muted">until ${dateLabel(member.ends)}</span>${meter(left, total, member.status === 'Expired' ? 'red' : '')}</div>
      <div><small>Visits in 30 days</small><strong>${D.visits30.get(id) || 0}</strong><span class="muted">${visits[0] ? `Last ${relative(visits[0].date).toLowerCase()}` : 'No visits yet'}</span></div>
      <div><small>Total paid</small><strong>${money(sum(paymentsList))}</strong><span class="muted">${paymentsList.length} payment${paymentsList.length === 1 ? "" : "s"}</span></div>
    </div>
    <div class="detail-actions">${button('Renew', 'renew', id, 'gold', 'renewals')}${member.status === 'Expired' ? '' : button('Check in', 'quick-check-in', id, 'ghost', 'check')}${role === 'admin' ? button('Edit', 'edit-member', id, 'ghost') : ''}</div>
    <div class="profile-cols">
      <section><h3>Membership history</h3>${table('Membership history', ['Plan', 'From', 'Through'], periods.map((period) => `<tr><th scope="row">${planName(period.plan)}</th><td>${dateLabel(period.starts)}</td><td>${dateLabel(period.ends)}</td></tr>`), 'No history.')}</section>
      <section><h3>Payments</h3>${table('Payments', ['Date', 'Description', 'Amount'], paymentsList.map((payment) => `<tr><td>${dateLabel(payment.date)}</td><td>${esc(payment.note)}<small class="cell-sub">${esc(payment.method)}</small></td><td class="num">${money(payment.amount)}</td></tr>`), 'No payments.')}</section>
    </div>
    <div class="profile-cols">
      <section><h3>Training</h3><ul class="list compact">${plansFor.map((plan) => `<li><div class="stack"><strong>${esc(plan.name)}</strong><small>${esc(plan.program)} · ${plan.days} days a week</small></div></li>`).join('') || '<li class="muted">No workout plan assigned.</li>'}${challengesFor.map((challenge) => `<li><div class="stack"><strong>${esc(challenge.name)}</strong><small>Challenge · ${challenge.participants.find((item) => item.memberId === id).progress}/${challenge.target} ${esc(challenge.unit)}</small></div></li>`).join('')}</ul></section>
      <section><h3>Recent visits</h3><ul class="list compact">${visits.slice(0, 5).map((visit) => `<li><span>${dateLabel(visit.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span><code>${esc(visit.time)}</code></li>`).join('') || '<li class="muted">No visits yet.</li>'}</ul></section>
    </div>`, true);
}

function receipt(payment) {
  const member = D.memberById.get(payment.memberId);
  const gym = state.gym;
  openPanel(`Receipt ${payment.id}`, `<article class="paper" id="printable">
    <header><div class="paper-brand"><img src="/assets/crown-mark.webp" alt="" width="46" height="24"><div><strong>${esc(gym.name)}</strong><small>${esc(gym.address)}</small><small>${esc(gym.phone)}${gym.gstin ? ` · GSTIN ${esc(gym.gstin)}` : ''}</small></div></div><div class="paper-meta"><strong>Payment receipt</strong><small>${esc(payment.id)}</small><small>${dateLabel(payment.date)}</small></div></header>
    <dl class="paper-grid"><div><dt>Received from</dt><dd>${esc(payment.name)}</dd></div><div><dt>Member ID</dt><dd>${esc(payment.memberId)}</dd></div>
      <div><dt>Payment method</dt><dd>${esc(payment.method)}</dd></div><div><dt>Membership valid through</dt><dd>${member ? dateLabel(member.ends) : '—'}</dd></div></dl>
    <table class="paper-table"><thead><tr><th scope="col">Description</th><th scope="col">Amount</th></tr></thead><tbody><tr><td>${esc(payment.note)}</td><td>${money(payment.amount)}</td></tr></tbody>
      <tfoot><tr><th scope="row">Total received</th><td>${money(payment.amount)}</td></tr></tfoot></table>
    <p class="paper-note">Thank you for training with ${esc(gym.name)}. ${state.demo ? 'This is a demo receipt.' : ''}</p></article>
    <div class="form-actions">${button('Close', 'close', '', 'ghost')}${button('Print receipt', 'print', '', 'gold', 'print')}</div>`, true);
}

function invoice(item) {
  const gym = state.gym;
  openPanel(`GST invoice ${item.id}`, `<article class="paper" id="printable">
    <header><div class="paper-brand"><img src="/assets/crown-mark.webp" alt="" width="46" height="24"><div><strong>${esc(gym.name)}</strong><small>${esc(gym.address)}</small><small>${gym.gstin ? `GSTIN ${esc(gym.gstin)}` : 'GSTIN not set (Settings → Gym profile)'}</small></div></div><div class="paper-meta"><strong>Tax invoice</strong><small>${esc(item.id)}</small><small>${dateLabel(item.date)}</small></div></header>
    <dl class="paper-grid"><div><dt>Billed to</dt><dd>${esc(item.customer)}</dd></div><div><dt>Payment method</dt><dd>${esc(item.method)}</dd></div></dl>
    <table class="paper-table"><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Rate (incl. GST)</th><th scope="col">GST</th><th scope="col">Amount</th></tr></thead>
      <tbody>${item.lines.map((line) => `<tr><td>${esc(line.name)}</td><td>${line.qty}</td><td>${money(line.price)}</td><td>${line.gst}%</td><td>${money(line.price * line.qty)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row" colspan="4">Taxable value</th><td>${money(item.subtotal)}</td></tr><tr><th scope="row" colspan="4">CGST + SGST</th><td>${money(item.tax)}</td></tr><tr><th scope="row" colspan="4">Total</th><td>${money(item.total)}</td></tr></tfoot></table>
    <p class="paper-note">${state.demo ? 'Demo invoice for illustration.' : ''}</p></article>
    <div class="form-actions">${button('Close', 'close', '', 'ghost')}${button('Print invoice', 'print', '', 'gold', 'print')}</div>`, true);
}

function exportPayments() {
  const rows = [['Receipt', 'Member', 'Description', 'Date', 'Method', 'Amount (INR)'], ...state.payments.map((item) => [item.id, item.name, item.note, item.date, item.method, item.amount])];
  const cell = (value) => {
    const text = String(value);
    const safe = /^[=+\-@\s]/u.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const url = URL.createObjectURL(new Blob(['﻿', rows.map((line) => line.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `crown-fitness-payments-${state.day}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const noMembers = '<p class="dialog-copy">Add a member first.</p>';
const handlers = {
  reload: () => load(),
  go: (id) => { location.hash = id; },
  close: () => panel.close(),
  print: () => window.print(),
  export: exportPayments,
  palette: () => openPalette(),
  profile,
  'add-member': () => memberForm(),
  'edit-member': (id) => memberForm(D.memberById.get(id)),
  renew(id) {
    const member = D.memberById.get(id);
    openPanel('Renew membership', form('renew', 'Confirm renewal', `<div class="dialog-summary">${person(member.name, `Current membership ends ${dateLabel(member.ends)}`)}${badge(member.status)}</div><input type="hidden" name="previousEnd" value="${esc(member.ends)}">${row(planSelect(member.plan), methodSelect(true))}<p class="hint">A renewal starts the day after the current membership ends, or today if it has lapsed.</p>`, id));
  },
  'check-in'() {
    const eligible = (member) => member.status !== 'Expired';
    openPanel('Check in member', state.members.some(eligible) ? form('check-in', 'Record check-in', memberSelect(eligible)) : noMembers);
  },
  'quick-check-in': (id, control) => quickAction(control, { action: 'check-in', id }),
  'record-payment'() {
    openPanel('Record payment', state.members.length ? form('record-payment', 'Save payment', memberSelect() + row(field('amount', 'Amount (₹)', 'type="number" required min="1" max="1000000" step="1" inputmode="numeric"'), methodSelect(false)) + field('note', 'Description', 'required maxlength="100" placeholder="e.g. Personal training, 8 sessions"')) : noMembers);
  },
  'add-lead'() {
    openPanel('Add lead', form('add-lead', 'Add lead', row(field('name', 'Name', 'required maxlength="80"'), field('phone', 'Mobile number', `type="tel" maxlength="24" ${state.demo ? 'placeholder="Optional in demo"' : 'required'}`))
      + row(select('source', 'Source', lists.leadSources, 'Walk-in'), select('interest', 'Interested in', [['Tour', 'Gym tour'], ...state.plans.map((plan) => [plan.id, `${plan.name} membership`])]))
      + row(field('followUp', 'Follow up on', `type="date" value="${addDays(D.day, 1)}"`), '<span></span>') + area('notes', 'Notes', 'maxlength="240" rows="2" placeholder="e.g. Wants evening batch"')));
  },
  'update-enquiry'(id) {
    const lead = state.leads.find((item) => item.id === id);
    openPanel('Update lead', form('update-enquiry', 'Save', `<div class="dialog-summary">${person(lead.name, `${lead.source || 'Website'} · ${lead.interest}`)}${badge(lead.status)}</div>`
      + row(select('status', 'Stage', lists.pipeline.filter((status) => status !== 'Converted'), lead.status), field('followUp', 'Follow up on', 'type="date"', lead.followUp || ''))
      + area('notes', 'Notes', 'maxlength="240" rows="2"', lead.notes || ''), id));
  },
  'convert-lead'(id) {
    const lead = state.leads.find((item) => item.id === id);
    const plan = state.plans.find((item) => item.name === lead.interest)?.id || 'monthly';
    openPanel('Convert to member', form('convert-lead', 'Create membership', `<div class="dialog-summary">${person(lead.name, `${lead.source || 'Website'} lead · ${relative(lead.date)}`)}</div>${row(planSelect(plan), methodSelect(true))}${checkbox('consent', 'Member agreed to receive WhatsApp renewal reminders', true)}`, id));
  },
  'add-expense'() {
    openPanel('Add expense', form('add-expense', 'Save expense', field('description', 'Description', 'required maxlength="100" placeholder="e.g. Electricity bill"')
      + row(select('category', 'Category', lists.expenseCategories, 'Utilities'), field('amount', 'Amount (₹)', 'type="number" min="1" step="1" required'))
      + row(select('method', 'Paid by', methods, 'Bank transfer'), field('date', 'Date', `type="date" max="${D.day}" value="${D.day}"`)) + field('vendor', 'Vendor (optional)', 'maxlength="80"')));
  },
  'pay-salary'(id) {
    const item = D.staffById.get(id);
    openPanel('Pay salary', form('pay-salary', `Pay ${money(item.salary)}`, `<div class="dialog-summary">${person(item.name, `${item.role} · ${money(item.salary)} a month`)}</div>${row(field('month', 'Salary month', `type="month" required value="${D.thisMonth}"`), select('method', 'Paid by', methods, 'Bank transfer'))}`, id));
  },
  'add-staff'(presetRole) {
    openPanel('Add team member', form('add-staff', 'Add to team', row(field('name', 'Full name', 'required maxlength="80"'), select('role', 'Role', lists.roles, presetRole === 'Trainer' ? 'Trainer' : 'Front desk'))
      + row(field('speciality', 'Focus or speciality', 'maxlength="80" placeholder="e.g. Strength & conditioning"'), field('salary', 'Monthly salary (₹)', 'type="number" min="1000" step="500" required'))));
  },
  'toggle-staff': (id, control) => quickAction(control, { id }),
  'add-class'() {
    openPanel('Add class', trainers().length ? form('add-class', 'Add to timetable', row(field('name', 'Class name', 'required maxlength="60" placeholder="e.g. Rooftop HIIT"'), staffSelect('trainerId', 'Trainer', (item) => item.role === 'Trainer'))
      + row(select('day', 'Day', [1, 2, 3, 4, 5, 6].map((day) => [day, weekdays[day]]), 1), field('time', 'Start time', 'type="time" required value="07:00"'))
      + row(field('duration', 'Duration (minutes)', 'type="number" min="15" max="180" value="60" required'), field('capacity', 'Capacity', 'type="number" min="1" max="200" value="20" required'))) : '<p class="dialog-copy">Add a trainer first.</p>');
  },
  'book-class': (id, control) => quickAction(control, { id }),
  'add-challenge'() {
    openPanel('New challenge', form('add-challenge', 'Create challenge', row(field('name', 'Name', 'required maxlength="60"'), select('type', 'Type', lists.challengeTypes, 'Attendance'))
      + row(field('starts', 'Starts', `type="date" required value="${D.day}"`), field('ends', 'Ends', `type="date" required value="${addDays(D.day, 30)}"`))
      + row(field('target', 'Target', 'type="number" min="1" required value="20"'), field('unit', 'Unit', 'required maxlength="20" value="visits"')) + field('prize', 'Prize (optional)', 'maxlength="80"')));
  },
  'join-challenge'(id) {
    const challenge = state.challenges.find((item) => item.id === id);
    const joined = new Set(challenge.participants.map((item) => item.memberId));
    openPanel(`Add to ${challenge.name}`, form('join-challenge', 'Add participant', memberSelect((member) => !joined.has(member.id) && member.status !== 'Expired', 'Member', 'memberId'), id));
  },
  'add-task'() {
    openPanel('New task', form('add-task', 'Add task', field('title', 'Task', 'required maxlength="120"') + row(staffSelect('assignee', 'Assign to', () => true, 'Unassigned'), field('due', 'Due', `type="date" required value="${D.day}"`)) + select('priority', 'Priority', ['High', 'Medium', 'Low'], 'Medium')));
  },
  'toggle-task': (id, control) => quickAction(control, { id }),
  'add-product'() {
    openPanel('Add product', form('add-product', 'Add product', field('name', 'Product name', 'required maxlength="80"') + row(field('price', 'Price incl. GST (₹)', 'type="number" min="1" required'), select('gst', 'GST rate', [0, 5, 12, 18, 28].map((rate) => [rate, `${rate}%`]), 18)) + field('stock', 'Opening stock', 'type="number" min="0" value="0" required')));
  },
  restock(id) {
    const product = state.products.find((item) => item.id === id);
    openPanel(`Restock ${product.name}`, form('restock', 'Add stock', `<p class="dialog-copy">${product.stock} in stock now.</p>${field('qty', 'Units received', 'type="number" min="1" value="10" required')}`, id));
  },
  'sell-supplement'(productId) {
    const available = state.products.filter((item) => item.stock > 0);
    openPanel('New GST invoice', available.length ? form('sell-supplement', 'Create invoice', row(select('productId', 'Product', available.map((item) => [item.id, `${item.name} · ${money(item.price)} · ${item.stock} left`]), productId || available[0].id), field('qty', 'Quantity', 'type="number" min="1" max="100" value="1" required'))
      + row(memberSelect(() => true, 'Customer', 'memberId', 'Walk-in customer'), select('method', 'Payment method', methods, 'UPI'))) : '<p class="dialog-copy">Everything is out of stock. Restock a product first.</p>');
  },
  invoice: (id) => invoice(state.invoices.find((item) => item.id === id)),
  receipt: (id) => receipt(state.payments.find((item) => item.id === id)),
  'new-campaign'() {
    openPanel('New WhatsApp campaign', form('send-campaign', state.demo ? 'Send (simulated)' : 'Send campaign', row(field('name', 'Campaign name', 'required maxlength="60" placeholder="e.g. New rooftop timings"'), select('audience', 'Audience', lists.audiences))
      + area('message', 'Message', 'required maxlength="500" rows="4" placeholder="Hi {{name}}, …"', 'Hi {{name}}, ') + '<p class="hint">Only members and leads who opted in to WhatsApp receive campaigns. {{name}} is replaced with each recipient’s first name.</p>'));
  },
  'add-workout'() {
    openPanel('New workout plan', form('add-workout', 'Save plan', row(field('name', 'Plan name', 'required maxlength="60"'), select('program', 'Programme', lists.goals, 'Fitness'))
      + row(select('level', 'Level', lists.levels, 'Beginner'), field('days', 'Days a week', 'type="number" min="1" max="7" value="3" required')) + area('exercises', 'Exercises (one per line)', 'required rows="6" placeholder="Back squat 4×8"')));
  },
  'assign-workout'(id) {
    const plan = state.workouts.find((item) => item.id === id);
    openPanel(`Assign ${plan.name}`, form('assign-workout', 'Assign plan', memberSelect((member) => !plan.members.includes(member.id) && member.status !== 'Expired', 'Member', 'memberId'), id));
  },
  message(id) {
    const item = state.queue.find((entry) => entry.id === id);
    openPanel(`Reminder for ${item.name}`, `<div class="phone"><div class="bubble">${esc(item.message)}</div></div>`);
  },
  'reset-demo'() {
    openPanel('Reset demo workspace', form('reset-demo', 'Restore sample data', '<p class="dialog-copy">This clears the changes you made in this browser’s demo workspace and restores the original sample records.</p>'));
  },
  'toggle-automation': (_, control) => quickAction(control, { enabled: !state.settings.enabled }),
  'run-automations': (_, control) => quickAction(control),
};

async function quickAction(control, extra = {}) {
  control.disabled = true;
  try {
    const result = await request('/api/staff/action', { action: control.dataset.action, ...extra });
    await load();
    notice(result.notice);
  } catch (error) {
    notice(error.message, true);
  } finally {
    control.disabled = false;
  }
}

// ---------- Command palette ----------
let paletteIndex = 0;
function paletteItems(query) {
  const text = query.trim().toLowerCase();
  const pageItems = Object.entries(pages).filter(([id]) => role === 'admin' || deskPages.includes(id)).map(([id, info]) => ({ kind: 'Page', label: info.name, sub: info.group, run: () => { location.hash = id; } }));
  const memberItems = state.members.map((member) => ({ kind: 'Member', label: member.name, sub: `${member.id} · ${member.status}`, run: () => profile(member.id) }));
  const leadItems = state.leads.map((lead) => ({ kind: 'Lead', label: lead.name, sub: `${lead.status} · ${lead.interest}`, run: () => { location.hash = 'leads'; } }));
  const all = [...pageItems, ...memberItems, ...leadItems];
  return (text ? all.filter((item) => `${item.label} ${item.sub}`.toLowerCase().includes(text)) : pageItems).slice(0, 9);
}
function renderPalette() {
  const items = paletteItems($('#palette-query').value);
  paletteIndex = Math.min(paletteIndex, Math.max(0, items.length - 1));
  $('#palette-results').innerHTML = items.map((item, index) => `<li role="option" aria-selected="${index === paletteIndex}" data-index="${index}"><span class="kind">${item.kind}</span><strong>${esc(item.label)}</strong><small>${esc(item.sub)}</small></li>`).join('') || '<li class="muted">No results.</li>';
  return items;
}
function openPalette() {
  if (!state) return;
  $('#palette-query').value = '';
  paletteIndex = 0;
  renderPalette();
  palette.showModal();
  $('#palette-query').focus();
}
function runPalette(index) {
  const item = paletteItems($('#palette-query').value)[index];
  if (!item) return;
  palette.close();
  item.run();
}
$('#palette-query').addEventListener('input', () => { paletteIndex = 0; renderPalette(); });
$('#palette-query').addEventListener('keydown', (event) => {
  const count = paletteItems($('#palette-query').value).length;
  if (event.key === 'ArrowDown') { paletteIndex = (paletteIndex + 1) % Math.max(1, count); renderPalette(); event.preventDefault(); }
  if (event.key === 'ArrowUp') { paletteIndex = (paletteIndex - 1 + count) % Math.max(1, count); renderPalette(); event.preventDefault(); }
  if (event.key === 'Enter') { runPalette(paletteIndex); event.preventDefault(); }
});
$('#palette-results').addEventListener('click', (event) => {
  const item = event.target.closest('[data-index]');
  if (item) runPalette(Number(item.dataset.index));
});
palette.addEventListener('click', (event) => { if (event.target === palette) palette.close(); });

// ---------- Events ----------
function setNav(open) {
  document.body.classList.toggle('nav-open', open);
  $('#nav-toggle').setAttribute('aria-expanded', String(open));
  document.querySelector('.scrim').hidden = !open;
}

document.addEventListener('click', (event) => {
  const control = event.target.closest('button[data-action]');
  if (control) handlers[control.dataset.action]?.(control.dataset.id, control);
  if (event.target.closest('[data-dismiss]')) panel.close();
  if (event.target.closest('[data-close-nav]') || event.target.closest('#staff-nav a')) setNav(false);
  if (event.target.closest('[data-open-nav]')) setNav(true);
  const roleButton = event.target.closest('[data-role]');
  if (roleButton) {
    role = roleButton.dataset.role;
    storage.set('crown-role', role);
    render(true);
    notice(role === 'desk' ? 'Viewing as front desk staff.' : 'Back to the super admin view.');
  }
  const statusChip = event.target.closest('[data-filter-status]');
  if (statusChip) { view.status = statusChip.dataset.filterStatus; render(); }
  const seg = event.target.closest('[data-segment]');
  if (seg) {
    if (seg.dataset.segment === 'method') view.method = seg.dataset.value;
    if (seg.dataset.segment === 'renewals') view.renewals = seg.dataset.value;
    render();
  }
});
$('#nav-toggle').addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
panel.addEventListener('click', (event) => { if (event.target === panel) panel.close(); });

document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openPalette(); }
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) setNav(false);
});

panel.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formElement = event.target;
  const input = Object.fromEntries(new FormData(formElement));
  if (formElement.elements.namedItem('consent')) input.consent = formElement.elements.consent.checked;
  if ('amount' in input && formElement.dataset.form === 'record-payment') input.amount = Number(input.amount);
  if (formElement.dataset.id) input.id = formElement.dataset.id;
  if (!input.method && 'method' in input) delete input.method;
  const submit = formElement.querySelector('button[type=submit]');
  const errorBox = formElement.querySelector('.form-error');
  errorBox.hidden = true;
  submit.disabled = true;
  try {
    const result = await request('/api/staff/action', { action: formElement.dataset.form, ...input });
    panel.close();
    await load();
    notice(result.notice);
  } catch (error) {
    errorBox.hidden = false;
    errorBox.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

// Settings form lives on the page rather than in the dialog.
main.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formElement = event.target;
  const submit = formElement.querySelector('button[type=submit]');
  const errorBox = formElement.querySelector('.form-error');
  errorBox.hidden = true;
  submit.disabled = true;
  try {
    const result = await request('/api/staff/action', { action: formElement.dataset.form, ...Object.fromEntries(new FormData(formElement)) });
    await load();
    notice(result.notice);
  } catch (error) {
    errorBox.hidden = false;
    errorBox.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

main.addEventListener('input', (event) => {
  if (event.target.id === 'member-search') { view.query = event.target.value; $('#member-results').innerHTML = memberTable(); }
  if (event.target.id === 'plan-filter') { view.plan = event.target.value; $('#member-results').innerHTML = memberTable(); }
  if (event.target.id === 'payment-search') {
    view.payQuery = event.target.value;
    const position = event.target.selectionStart;
    render();
    const input = $('#payment-search');
    input.focus();
    input.setSelectionRange(position, position);
  }
});

window.addEventListener('hashchange', () => {
  view.query = '';
  view.status = 'All';
  view.plan = 'All';
  if (state) render(true);
});

load();
