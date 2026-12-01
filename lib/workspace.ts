import {
  type PlanId, type ReminderStage, dateAfter, dateLabel, maxCheckIns, membershipPeriod, normalisePhone, planFor, plans,
  reminderStage, reminderText, statusFor, today,
} from './rules.ts';
import { type Extras, sampleExtras } from './gym-extras.ts';

export const methods = ['UPI', 'Card', 'Cash', 'Bank transfer'] as const;
export type Method = (typeof methods)[number];
export const leadStatuses = ['New', 'Contacted', 'Visit booked', 'Joined', 'Not interested'] as const;
export type LeadStatus = (typeof leadStatuses)[number];

export type Member = { id: string; name: string; phone: string; plan: PlanId; starts: string; ends: string; joined: string; consent: boolean };
export type Period = { id: string; memberId: string; plan: PlanId; starts: string; ends: string };
export type Payment = { id: string; memberId: string; name: string; amount: number; method: Method; date: string; note: string };
export type Visit = { id: string; memberId: string; name: string; date: string; time: string };
export type Lead = { id: string; name: string; phone: string; interest: string; date: string; status: LeadStatus; source: string; memberId?: string };
export type Message = { key: string; memberId: string; name: string; stage: ReminderStage; text: string; date: string };
export type Gym = { name: string; address: string; phone: string; hours: string };
export type Workspace = Extras & {
  version: 3;
  members: Member[]; periods: Period[]; payments: Payment[]; visits: Visit[]; leads: Lead[]; messages: Message[];
  reminders: { enabled: boolean; lastRun: string | null };
  gym: Gym;
};

export class ActionError extends Error {}

const id = (prefix: string) => `${prefix}${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
const clean = (value: unknown, label: string, max: number, required = true) => {
  const text = typeof value === 'string' ? value.trim() : '';
  if ((required && !text) || text.length > max) throw new ActionError(`Enter a valid ${label}.`);
  return text;
};
const methodFor = (value: unknown): Method => {
  if (!methods.includes(value as Method)) throw new ActionError('Choose how they paid.');
  return value as Method;
};

export function emptyWorkspace(): Workspace {
  return {
    version: 3, members: [], periods: [], payments: [], visits: [], leads: [], messages: [],
    staff: [], salaries: [], expenses: [], classes: [], products: [], invoices: [], campaigns: [], tasks: [], workouts: [], challenges: [],
    reminders: { enabled: true, lastRun: null },
    gym: {
      name: 'Crown Fitness', phone: '+91 81415 21111', hours: 'Monday to Saturday',
      address: '4th & 5th Floor, H.R. Stone, Near Croma, A.V. Road, Anand',
    },
  };
}

// ---------- Sample gym ----------

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const first = ['Aarav', 'Ishita', 'Rohan', 'Diya', 'Karan', 'Ananya', 'Neel', 'Meera', 'Dev', 'Kavya', 'Dhruv', 'Nisha', 'Harsh', 'Jinal', 'Yash',
  'Riddhi', 'Parth', 'Hetvi', 'Om', 'Krupa', 'Jay', 'Mansi', 'Kunal', 'Prachi', 'Smit', 'Tanvi', 'Rushil', 'Foram', 'Viraj', 'Aditi', 'Hemang',
  'Shreya', 'Chirag', 'Bansari', 'Nirav', 'Khushi', 'Ketan', 'Vidhi', 'Tirth', 'Zeel'];
const last = ['Patel', 'Shah', 'Desai', 'Mehta', 'Joshi', 'Parmar', 'Trivedi', 'Vyas', 'Bhatt', 'Gandhi', 'Soni', 'Solanki', 'Panchal', 'Modi',
  'Chauhan', 'Kothari', 'Rana', 'Dave', 'Prajapati', 'Sheth', 'Pandya', 'Raval', 'Amin', 'Pathak', 'Nayak', 'Barot', 'Doshi', 'Jani', 'Dalal'];

/** A believable gym of about a hundred members, with a year of payments, four weeks of check-ins and recent enquiries. */
export function sampleWorkspace(day = today()): Workspace {
  const data = emptyWorkspace();
  const random = seeded(2026);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const used = new Set<string>();
  const planMix: PlanId[] = ['monthly', 'monthly', 'monthly', 'quarterly', 'quarterly', 'halfyear', 'annual'];
  // The first members are pinned so every renewal state is on screen whatever the date.
  const pinned: [PlanId, number, boolean][] = [
    ['quarterly', 2, true], ['annual', -2, true], ['halfyear', 4, true], ['monthly', 0, false], ['quarterly', -5, true],
    ['monthly', -11, true], ['monthly', 6, true], ['annual', -40, false],
  ];

  for (let index = 0; index < 104; index++) {
    let name = `${first[index % first.length]} ${last[(index * 7 + Math.floor(index / first.length)) % last.length]}`;
    if (used.has(name)) name = `${pick(first)} ${pick(last)}`;
    if (used.has(name)) continue;
    used.add(name);
    const memberId = `CF-${String(101 + index)}`;
    const [plan, endsIn, consent] = pinned[index] ?? [pick(planMix), null, random() > 0.12];
    const option = planFor(plan);
    let ends: string;
    let starts: string;
    const history: { starts: string; ends: string }[] = [];
    if (endsIn !== null) {
      ends = dateAfter(day, endsIn);
      starts = dateAfter(ends, 1 - option.days);
      history.push({ starts, ends });
    } else {
      starts = dateAfter(day, -(10 + Math.floor(random() * 340)));
      ends = dateAfter(starts, option.days - 1);
      history.push({ starts, ends });
      const lapses = random() < 0.1;
      while (ends < day && !(lapses && history.length > 1)) {
        starts = dateAfter(ends, 1);
        ends = dateAfter(starts, option.days - 1);
        history.push({ starts, ends });
      }
    }
    history.forEach((period, step) => {
      data.periods.push({ id: `${memberId}-${step}`, memberId, plan, ...period });
      data.payments.push({
        id: `R-${memberId.slice(3)}${step}`, memberId, name, amount: option.price, method: pick(methods),
        date: period.starts > day ? day : period.starts, note: `${option.name} ${step ? 'renewal' : 'membership'}`,
      });
    });
    data.members.push({ id: memberId, name, phone: '', plan, starts, ends, joined: history[0].starts, consent });
  }

  // Four weeks of check-ins, busiest early morning and evening; today only up to the current hour.
  const hours = [6, 6, 7, 7, 7, 8, 8, 9, 10, 11, 17, 18, 18, 19, 19, 19, 20, 20, 21];
  const nowHour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
  const training = data.members.filter((member) => member.ends >= dateAfter(day, -28) && member.starts <= day);
  for (let offset = 27; offset >= 0; offset--) {
    const date = dateAfter(day, -offset);
    if (new Date(date).getUTCDay() === 0) continue;
    const open = offset === 0 ? hours.filter((hour) => hour < nowHour) : hours;
    if (!open.length) continue;
    const count = Math.round((34 + Math.floor(random() * 16)) * open.length / hours.length);
    const seen = new Set<string>();
    for (let i = 0; i < count; i++) {
      const member = pick(training);
      if (seen.has(member.id) || member.ends < date || member.starts > date) continue;
      seen.add(member.id);
      const time = `${String(pick(open)).padStart(2, '0')}:${String(Math.floor(random() * 60)).padStart(2, '0')}`;
      data.visits.push({ id: `V-${offset}-${i}`, memberId: member.id, name: member.name, date, time });
    }
  }
  data.visits.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  data.payments.sort((a, b) => b.date.localeCompare(a.date));

  const leads: [string, string, LeadStatus, string, number][] = [
    ['Saanvi Rao', 'Website', 'New', 'Gym tour', 0],
    ['Isha Bhatt', 'WhatsApp', 'New', '1 month membership', 0],
    ['Arjun Thakkar', 'Website', 'Contacted', '6 months membership', -2],
    ['Malhar Joshi', 'Referral', 'Contacted', 'Gym tour', -3],
    ['Aryan Kothari', 'Instagram', 'Visit booked', '3 months membership', -1],
    ['Sneha Desai', 'Walk-in', 'Visit booked', '12 months membership', -4],
    ['Komal Shah', 'Website', 'Joined', '3 months membership', -9],
    ['Rahul Vora', 'Phone call', 'Not interested', '6 months membership', -12],
  ];
  leads.forEach(([name, source, status, interest, ago], index) => {
    data.leads.push({ id: `E-${101 + index}`, name, phone: '', interest, date: dateAfter(day, ago), status, source });
  });

  // Last week's reminders, so the history is not empty before the first run.
  data.members.filter((member) => member.consent && member.ends < dateAfter(day, -4) && member.ends >= dateAfter(day, -14)).slice(0, 3)
    .forEach((member) => {
      data.messages.push({
        key: `${member.id}:${member.ends}:expired`, memberId: member.id, name: member.name, stage: 'expired',
        text: reminderText(member, 'expired'), date: dateAfter(member.ends, 1),
      });
    });
  data.reminders.lastRun = data.messages.length ? `${data.messages[0].date}T03:30:00.000Z` : null;
  Object.assign(data, sampleExtras(day, data.members, random));
  return data;
}

// ---------- Reading ----------

export const memberStatus = (member: Member, day = today()) => statusFor(member.ends, day);

export function reminderQueue(data: Workspace, day = today()) {
  const sent = new Set(data.messages.map((message) => message.key));
  return data.members.flatMap((member) => {
    const stage = reminderStage(member.ends, day);
    const key = `${member.id}:${member.ends}:${stage}`;
    if (!stage || !member.consent || sent.has(key)) return [];
    return [{ key, stage, member, text: reminderText(member, stage) }];
  });
}

// ---------- Actions ----------
// Each action changes the workspace it is given and returns the sentence shown to the person who did it.

function memberFor(data: Workspace, memberId: unknown) {
  const member = data.members.find((item) => item.id === memberId);
  if (!member) throw new ActionError('That member is no longer in the list. Refresh and try again.');
  return member;
}

function pay(data: Workspace, member: Member, amount: number, method: Method, note: string, day: string) {
  data.payments.unshift({ id: id('R-'), memberId: member.id, name: member.name, amount, method, date: day, note });
}

function startPeriod(data: Workspace, member: Member, plan: PlanId, day: string) {
  const period = membershipPeriod(member.ends || undefined, planFor(plan), day);
  data.periods.unshift({ id: id('P-'), memberId: member.id, plan, ...period });
  Object.assign(member, { plan, ...period });
}

function phoneFor(data: Workspace, value: unknown, exceptId?: string) {
  const raw = clean(value, 'mobile number', 24, false);
  if (!raw) return '';
  const phone = normalisePhone(raw);
  if (!phone) throw new ActionError('Enter a 10-digit mobile number, or include the country code.');
  if (data.members.some((member) => member.phone === phone && member.id !== exceptId)) throw new ActionError('Another member already uses this number.');
  return phone;
}

export type Action =
  | { type: 'add-member'; name: string; phone: string; plan: PlanId; method: Method | ''; consent: boolean }
  | { type: 'edit-member'; id: string; name: string; phone: string; consent: boolean }
  | { type: 'renew'; id: string; plan: PlanId; method: Method | ''; previousEnd: string }
  | { type: 'check-in'; id: string }
  | { type: 'record-payment'; id: string; amount: number; method: Method; note: string }
  | { type: 'add-enquiry'; name: string; phone: string; interest: string; source: string }
  | { type: 'update-enquiry'; id: string; status: LeadStatus }
  | { type: 'convert-enquiry'; id: string; plan: PlanId; method: Method | ''; consent: boolean }
  | { type: 'set-reminders'; enabled: boolean }
  | { type: 'run-reminders' }
  | { type: 'save-gym'; name: string; address: string; phone: string; hours: string }
  | { type: 'pay-salary'; id: string }
  | { type: 'add-expense'; description: string; category: string; amount: number }
  | { type: 'book-class'; id: string }
  | { type: 'sell-product'; id: string; qty: number; customer: string }
  | { type: 'restock'; id: string; qty: number }
  | { type: 'send-campaign'; name: string; audience: string; message: string }
  | { type: 'toggle-task'; id: string }
  | { type: 'add-task'; title: string; assignee: string; due: string; priority: 'High' | 'Medium' | 'Low' }
  | { type: 'assign-workout'; id: string; memberId: string }
  | { type: 'join-challenge'; id: string; memberId: string };

export function apply(data: Workspace, action: Action, day = today(), now = new Date()): string {
  switch (action.type) {
    case 'add-member': {
      const member: Member = {
        id: id('CF-'), name: clean(action.name, 'full name', 80), phone: phoneFor(data, action.phone),
        plan: planFor(action.plan).id, starts: '', ends: '', joined: day, consent: action.consent === true,
      };
      startPeriod(data, member, member.plan, day);
      if (action.method) pay(data, member, planFor(action.plan).price, methodFor(action.method), `${planFor(action.plan).name} membership`, day);
      data.members.unshift(member);
      return `${member.name} added, member until ${dateLabel(member.ends)}.`;
    }
    case 'edit-member': {
      const member = memberFor(data, action.id);
      member.name = clean(action.name, 'full name', 80);
      member.phone = phoneFor(data, action.phone, member.id);
      member.consent = action.consent === true;
      return 'Member details saved.';
    }
    case 'renew': {
      const member = memberFor(data, action.id);
      if (action.previousEnd !== member.ends) throw new ActionError('This membership changed in the meantime. Close the form and try again.');
      startPeriod(data, member, action.plan, day);
      if (action.method) pay(data, member, planFor(action.plan).price, methodFor(action.method), `${planFor(action.plan).name} renewal`, day);
      return `${member.name} renewed until ${dateLabel(member.ends)}.`;
    }
    case 'check-in': {
      const member = memberFor(data, action.id);
      if (statusFor(member.ends, day) === 'Expired') throw new ActionError(`${member.name}'s membership has ended. Renew it first.`);
      const visits = data.visits.filter((visit) => visit.memberId === member.id && visit.date === day);
      if (visits.length >= maxCheckIns) throw new ActionError(`${member.name} has already checked in twice today.`);
      const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
      if (visits.some((visit) => visit.time === time)) throw new ActionError('This check-in was just recorded.');
      data.visits.unshift({ id: id('V-'), memberId: member.id, name: member.name, date: day, time });
      return `${member.name} checked in at ${time}.`;
    }
    case 'record-payment': {
      const member = memberFor(data, action.id);
      const amount = Number(action.amount);
      if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1_000_000) throw new ActionError('Enter an amount between ₹1 and ₹10,00,000.');
      pay(data, member, amount, methodFor(action.method), clean(action.note, 'description', 100), day);
      return `Payment of ₹${amount.toLocaleString('en-IN')} recorded for ${member.name}.`;
    }
    case 'add-enquiry': {
      const name = clean(action.name, 'name', 80);
      const phone = normalisePhone(action.phone ?? '') ?? '';
      if (data.leads.some((lead) => lead.phone && lead.phone === phone && lead.interest === action.interest && lead.date === day)) return 'Enquiry already received today.';
      data.leads.unshift({ id: id('E-'), name, phone, interest: clean(action.interest, 'interest', 60), date: day, status: 'New', source: clean(action.source, 'source', 30) });
      return `Enquiry from ${name} added.`;
    }
    case 'update-enquiry': {
      const lead = data.leads.find((item) => item.id === action.id);
      if (!lead) throw new ActionError('That enquiry is no longer in the list.');
      if (!leadStatuses.includes(action.status)) throw new ActionError('Choose a status.');
      lead.status = action.status;
      return `${lead.name}: ${lead.status.toLowerCase()}.`;
    }
    case 'convert-enquiry': {
      const lead = data.leads.find((item) => item.id === action.id);
      if (!lead) throw new ActionError('That enquiry is no longer in the list.');
      if (lead.status === 'Joined') throw new ActionError(`${lead.name} is already a member.`);
      const message = apply(data, { type: 'add-member', name: lead.name, phone: lead.phone, plan: action.plan, method: action.method, consent: action.consent }, day, now);
      lead.status = 'Joined';
      lead.memberId = data.members[0].id;
      return message;
    }
    case 'set-reminders':
      data.reminders.enabled = action.enabled === true;
      return data.reminders.enabled ? 'Renewal reminders are on.' : 'Renewal reminders are paused.';
    case 'run-reminders': {
      if (!data.reminders.enabled) throw new ActionError('Turn reminders on before sending.');
      const queue = reminderQueue(data, day);
      for (const item of queue) {
        data.messages.unshift({ key: item.key, memberId: item.member.id, name: item.member.name, stage: item.stage, text: item.text, date: day });
      }
      data.reminders.lastRun = now.toISOString();
      return queue.length ? `${queue.length} reminder${queue.length === 1 ? '' : 's'} recorded. In this demo no WhatsApp message is actually sent.` : 'Nobody is due a reminder right now.';
    }
    case 'pay-salary': {
      const person = data.staff.find((item) => item.id === action.id);
      if (!person) throw new ActionError('That team member is no longer listed.');
      const month = day.slice(0, 7);
      if (data.salaries.some((item) => item.staffId === person.id && item.month === month)) throw new ActionError(`${person.name} is already paid for this month.`);
      data.salaries.unshift({ id: id('SAL-'), staffId: person.id, name: person.name, amount: person.salary, month, date: day });
      return `Salary of ₹${person.salary.toLocaleString('en-IN')} paid to ${person.name}.`;
    }
    case 'add-expense': {
      const amount = Number(action.amount);
      if (!Number.isSafeInteger(amount) || amount < 1 || amount > 10_000_000) throw new ActionError('Enter the amount in whole rupees.');
      data.expenses.unshift({ id: id('EXP-'), description: clean(action.description, 'description', 100), category: clean(action.category, 'category', 40), amount, date: day });
      return 'Expense recorded.';
    }
    case 'book-class': {
      const session = data.classes.find((item) => item.id === action.id);
      if (!session) throw new ActionError('That class is no longer on the timetable.');
      if (session.booked >= session.capacity) throw new ActionError(`${session.name} is full.`);
      session.booked += 1;
      return `Spot booked in ${session.name}.`;
    }
    case 'sell-product': {
      const product = data.products.find((item) => item.id === action.id);
      const qty = Number(action.qty);
      if (!product) throw new ActionError('That product is no longer listed.');
      if (!Number.isSafeInteger(qty) || qty < 1) throw new ActionError('Enter a quantity.');
      if (qty > product.stock) throw new ActionError(`Only ${product.stock} left in stock.`);
      const total = product.price * qty;
      product.stock -= qty;
      data.invoices.unshift({ id: `GST-${1001 + data.invoices.length}`, customer: clean(action.customer, 'customer', 80, false) || 'Walk-in customer', product: product.name, qty, total, tax: total - Math.round(total / (1 + product.gst / 100)), date: day });
      return `GST invoice for ₹${total.toLocaleString('en-IN')} created.`;
    }
    case 'restock': {
      const product = data.products.find((item) => item.id === action.id);
      if (!product) throw new ActionError('That product is no longer listed.');
      product.stock += Math.max(1, Math.floor(Number(action.qty) || 0));
      return `${product.name} restocked.`;
    }
    case 'send-campaign': {
      const audiences: Record<string, number> = {
        'Active members': data.members.filter((m) => m.consent && statusFor(m.ends, day) !== 'Expired').length,
        'Ending this week': data.members.filter((m) => m.consent && statusFor(m.ends, day) === 'Expiring').length,
        'Ended memberships': data.members.filter((m) => m.consent && statusFor(m.ends, day) === 'Expired').length,
        'Open enquiries': data.leads.filter((lead) => lead.status !== 'Joined' && lead.status !== 'Not interested').length,
      };
      const recipients = audiences[action.audience];
      if (recipients === undefined) throw new ActionError('Choose who receives it.');
      if (!recipients) throw new ActionError('Nobody in this group has opted in to WhatsApp.');
      data.campaigns.unshift({ id: id('CMP-'), name: clean(action.name, 'campaign name', 60), audience: action.audience, message: clean(action.message, 'message', 500), recipients, date: day });
      return `Campaign recorded for ${recipients} people. In this demo nothing is sent.`;
    }
    case 'toggle-task': {
      const task = data.tasks.find((item) => item.id === action.id);
      if (!task) throw new ActionError('That task is no longer listed.');
      task.done = !task.done;
      return task.done ? 'Task done.' : 'Task reopened.';
    }
    case 'add-task':
      data.tasks.unshift({ id: id('TK-'), title: clean(action.title, 'task', 120), assignee: clean(action.assignee, 'assignee', 80, false), due: action.due || day, priority: action.priority, done: false });
      return 'Task added.';
    case 'assign-workout': {
      const plan = data.workouts.find((item) => item.id === action.id);
      const member = memberFor(data, action.memberId);
      if (!plan) throw new ActionError('That plan is no longer listed.');
      if (plan.members.includes(member.id)) throw new ActionError(`${member.name} already follows this plan.`);
      plan.members.push(member.id);
      return `${plan.name} assigned to ${member.name}.`;
    }
    case 'join-challenge': {
      const challenge = data.challenges.find((item) => item.id === action.id);
      const member = memberFor(data, action.memberId);
      if (!challenge) throw new ActionError('That challenge is no longer listed.');
      if (challenge.participants.some((item) => item.memberId === member.id)) throw new ActionError(`${member.name} has already joined.`);
      challenge.participants.push({ memberId: member.id, name: member.name, progress: 0 });
      return `${member.name} joined ${challenge.name}.`;
    }
    case 'save-gym':
      data.gym = {
        name: clean(action.name, 'gym name', 60), address: clean(action.address, 'address', 160),
        phone: clean(action.phone, 'phone number', 24), hours: clean(action.hours, 'opening hours', 80),
      };
      return 'Gym details saved.';
  }
}

export const planOptions = plans;
