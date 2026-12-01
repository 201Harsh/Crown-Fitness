import { createServer } from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { dateAfter, dateLabel, maxCheckIns, membershipPeriod, plans, reminderStage, reminderText, statusFor, today } from './src/rules.mjs';
import { newWorkspace, upgradeWorkspace } from './src/demo.mjs';
import { sendTemplate, whatsappReady } from './src/whatsapp.mjs';

const demo = process.env.CROWN_MODE !== 'live';
const origin = process.env.CROWN_PUBLIC_ORIGIN;
const username = process.env.CROWN_STAFF_USER || 'staff';
const password = process.env.CROWN_STAFF_PASSWORD;
if (!demo && (!password || password.length < 16 || !origin || new URL(origin).protocol !== 'https:')) {
  throw new Error('Live mode requires an HTTPS CROWN_PUBLIC_ORIGIN and a staff password of at least 16 characters.');
}
if (origin && new URL(origin).origin !== origin) {
  throw new Error('CROWN_PUBLIC_ORIGIN must be an origin without a trailing slash.');
}

const root = dirname(fileURLToPath(import.meta.url));
const filename = resolve(process.env.CROWN_DB_PATH || join(root, '.data', 'crown.sqlite'));
await mkdir(dirname(filename), { recursive: true });
const database = new DatabaseSync(filename);
database.exec(`
  PRAGMA busy_timeout = 5000;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY, body TEXT NOT NULL, touched INTEGER NOT NULL
  );
`);
const statements = {
  read: database.prepare('SELECT body FROM workspaces WHERE id = ?'),
  write: database.prepare('INSERT INTO workspaces VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET body=excluded.body, touched=excluded.touched'),
  recent: database.prepare("SELECT id FROM workspaces WHERE id LIKE 'demo:%' AND touched > ? LIMIT 200"),
  clean: database.prepare("DELETE FROM workspaces WHERE id LIKE 'demo:%' AND touched < ?"),
};
const DAY = 86_400_000;
const visitorLimits = new Map();
const runs = new Set();
const liveKey = 'live:crown';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function save(key, data) {
  statements.write.run(key, JSON.stringify(data), Date.now());
}

function getData(key) {
  const item = statements.read.get(key);
  if (!item) return newWorkspace(demo);
  const data = JSON.parse(item.body);
  if (upgradeWorkspace(data, demo)) save(key, data);
  return data;
}

function change(key, operation) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const data = getData(key);
    const result = operation(data);
    save(key, data);
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function throttle(request, family, maximum) {
  const now = Date.now();
  const identifier = `${family}:${request.socket.remoteAddress}`;
  let bucket = visitorLimits.get(identifier);
  if (!bucket || bucket.until < now) {
    bucket = { count: 0, until: now + 600_000 };
    visitorLimits.set(identifier, bucket);
  }
  if (++bucket.count > maximum) throw new HttpError(429, 'Too many requests. Try again in a few minutes.');
}

function keyFor(request, response) {
  if (!demo) return liveKey;
  const session = /(?:^|;\s*)crown_demo=([a-f0-9-]{36})(?:;|$)/.exec(request.headers.cookie || '')?.[1];
  if (session && statements.read.get(`demo:${session}`)) return `demo:${session}`;
  throttle(request, 'demo', 40);
  const id = randomUUID();
  const key = `demo:${id}`;
  save(key, newWorkspace(true));
  const secure = origin?.startsWith('https:') ? '; Secure' : '';
  response.setHeader('Set-Cookie', `crown_demo=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`);
  return key;
}

function requireStaff(request, response) {
  if (demo) return;
  const expected = Buffer.from(`${username}:${password}`).toString('base64');
  const received = request.headers.authorization?.replace(/^Basic /i, '') || '';
  const digest = (value) => createHash('sha256').update(value).digest();
  if (timingSafeEqual(digest(expected), digest(received))) return;
  throttle(request, 'staff-auth', 25);
  response.setHeader('WWW-Authenticate', 'Basic realm="Crown Fitness Staff", charset="UTF-8"');
  throw new HttpError(401, 'Sign in with your Crown Fitness staff credentials.');
}

async function readBody(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] || '')) {
    throw new HttpError(415, 'Expected a JSON request.');
  }
  const suppliedOrigin = request.headers.origin;
  const localHosts = new Set([`http://${request.headers.host}`]);
  if (suppliedOrigin && (origin ? suppliedOrigin !== origin : !localHosts.has(suppliedOrigin))) {
    throw new HttpError(403, 'This request must come from Crown Fitness.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 16_384) throw new HttpError(413, 'The request is too large.');
    chunks.push(chunk);
  }
  try {
    const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error();
    return input;
  } catch {
    throw new HttpError(400, 'The request is missing valid form data.');
  }
}

function entry(value, label, max, required = true) {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  if ((required && !cleaned) || cleaned.length > max) throw new HttpError(400, `Enter a valid ${label}.`);
  return cleaned;
}

function phoneNumber(value, required = true) {
  const raw = entry(value, 'mobile number', 24, required);
  if (!raw) return '';
  const digits = raw.replace(/[\s().-]/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (/^\+[1-9]\d{9,14}$/.test(digits)) return digits;
  throw new HttpError(400, 'Enter a 10-digit Indian mobile number or include the country code.');
}

function planFor(id) {
  const plan = plans.find((option) => option.id === id);
  if (!plan) throw new HttpError(400, 'Choose a membership plan.');
  return plan;
}

function memberFor(data, id) {
  const member = data.members.find((item) => item.id === id);
  if (!member) throw new HttpError(404, 'Member not found. Refresh the directory and try again.');
  return member;
}

function methodFor(method) {
  if (!['UPI', 'Card', 'Cash', 'Bank transfer'].includes(method)) throw new HttpError(400, 'Choose a payment method.');
  return method;
}

function recordPayment(data, member, amount, method, note) {
  data.payments.unshift({
    id: `CF-P${randomUUID().slice(0, 8).toUpperCase()}`,
    memberId: member.id, name: member.name, amount, method: methodFor(method), date: today(), note,
  });
}

function addPeriod(data, member, plan) {
  const period = membershipPeriod(member.ends, plan);
  data.periods.unshift({ id: randomUUID(), memberId: member.id, plan: plan.id, ...period });
  member.plan = plan.id;
  member.starts = period.starts;
  member.ends = period.ends;
}

function memberFields(data, input, memberId) {
  const name = entry(input.name, 'full name', 80);
  const existing = data.members.find((item) => item.id === memberId);
  const phone = phoneNumber(input.phone, !demo || !existing || Boolean(existing.phone));
  if (phone && data.members.some((item) => item.phone === phone && item.id !== memberId)) {
    throw new HttpError(409, 'A member already uses that mobile number.');
  }
  const trainerId = input.trainerId ? staffFor(data, input.trainerId).id : '';
  return {
    name, phone, consent: input.consent === true, trainerId,
    gender: choice(input.gender, lists.genders, 'gender', false),
    goal: choice(input.goal, lists.goals, 'fitness goal', false),
    source: choice(input.source, lists.memberSources, 'how they found the club', false),
  };
}

const lists = {
  genders: ['Male', 'Female', 'Other'],
  goals: ['Fitness', 'Bodybuilding', 'Fat loss', 'Weight gain', 'Other'],
  memberSources: ['Walk-in', 'Word of mouth', 'Referral', 'Instagram', 'Promotions', 'Other'],
  leadSources: ['Website', 'Walk-in', 'WhatsApp', 'Referral', 'Instagram', 'Phone call', 'Other'],
  leadStatuses: ['New', 'Contacted', 'Trial scheduled', 'Trial done', 'Converted', 'Lost', 'Closed'],
  roles: ['Trainer', 'Front desk', 'Manager', 'Housekeeping'],
  expenseCategories: ['Rent', 'Utilities', 'Equipment', 'Maintenance', 'Marketing', 'Supplies', 'Software', 'Other'],
  challengeTypes: ['Attendance', 'Workout count', 'Weight loss', 'Custom'],
  priorities: ['High', 'Medium', 'Low'],
  levels: ['Beginner', 'Intermediate', 'Advanced', 'All levels'],
  audiences: ['Active members', 'Expiring members', 'Expired members', 'Open leads'],
  gstRates: [0, 5, 12, 18, 28],
};

const newId = (prefix) => `${prefix}${randomUUID().slice(0, 8).toUpperCase()}`;

function choice(value, options, label, required = true) {
  if (!required && (value === undefined || value === null || value === '')) return '';
  if (!options.includes(value)) throw new HttpError(400, `Choose a ${label}.`);
  return value;
}

function whole(value, label, min, max) {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isSafeInteger(number) || number < min || number > max) {
    throw new HttpError(400, `Enter a whole number for ${label} between ${min.toLocaleString('en-IN')} and ${max.toLocaleString('en-IN')}.`);
  }
  return number;
}

function dateField(value, label, required = true) {
  if (!required && !value) return '';
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new HttpError(400, `Enter a valid ${label}.`);
  }
  return value;
}

function staffFor(data, id) {
  const person = data.staff.find((item) => item.id === id);
  if (!person) throw new HttpError(404, 'Team member not found. Refresh and try again.');
  return person;
}

function itemFor(list, id, label) {
  const item = list.find((entryItem) => entryItem.id === id);
  if (!item) throw new HttpError(404, `${label} not found. Refresh and try again.`);
  return item;
}

function audienceFor(data, audience) {
  const consenting = data.members.filter((member) => member.consent);
  if (audience === 'Active members') return consenting.filter((member) => statusFor(member.ends) !== 'Expired').length;
  if (audience === 'Expiring members') return consenting.filter((member) => statusFor(member.ends) === 'Expiring').length;
  if (audience === 'Expired members') return consenting.filter((member) => statusFor(member.ends) === 'Expired').length;
  return data.leads.filter((lead) => !['Converted', 'Lost', 'Closed'].includes(lead.status)).length;
}

function publicEnquiry(data, input) {
  const name = entry(input.name, 'full name', 80);
  const phone = phoneNumber(input.phone);
  if (input.contact !== true) throw new HttpError(400, 'Confirm that Crown Fitness may contact you about this request.');
  const interest = input.interest === 'Tour' ? 'Tour' : planFor(input.interest).name;
  const day = today();
  if (data.leads.some((lead) => lead.phone === phone && lead.interest === interest && lead.date === day)) return;
  data.leads.unshift({
    id: `CF-L${randomUUID().slice(0, 8).toUpperCase()}`, name, phone, interest, date: day, status: 'New',
    source: 'Website', followUp: day, notes: '',
  });
}

const actions = {
  'add-member'(data, input) {
    const fields = memberFields(data, input);
    const plan = planFor(input.plan);
    const member = { id: `CF-${randomUUID().slice(0, 8).toUpperCase()}`, ...fields, joined: today() };
    if (input.method) recordPayment(data, member, plan.price, input.method, `${plan.name} membership`);
    addPeriod(data, member, plan);
    data.members.unshift(member);
    return 'Member added.';
  },
  'edit-member'(data, input) {
    const member = memberFor(data, input.id);
    Object.assign(member, memberFields(data, input, member.id));
    return 'Member updated.';
  },
  renew(data, input) {
    const member = memberFor(data, input.id);
    if (input.previousEnd !== member.ends) throw new HttpError(409, 'This membership changed. Reopen the renewal form and try again.');
    const plan = planFor(input.plan);
    addPeriod(data, member, plan);
    if (input.method) recordPayment(data, member, plan.price, input.method, `${plan.name} renewal`);
    return `Membership renewed through ${dateLabel(member.ends)}.`;
  },
  'check-in'(data, input) {
    const member = memberFor(data, input.id);
    if (statusFor(member.ends) === 'Expired') throw new HttpError(409, 'Renew this membership before checking in.');
    const date = today();
    const visits = data.visits.filter((visit) => visit.memberId === member.id && visit.date === date);
    if (visits.length >= maxCheckIns) throw new HttpError(409, 'This member has reached today’s check-in limit.');
    const time = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(new Date());
    if (visits.some((visit) => visit.time === time)) throw new HttpError(409, 'This check-in was just recorded.');
    data.visits.unshift({ id: randomUUID(), memberId: member.id, name: member.name, date, time });
    return `${member.name} checked in.`;
  },
  'record-payment'(data, input) {
    const member = memberFor(data, input.id);
    const note = entry(input.note, 'payment description', 100);
    if (typeof input.amount !== 'number' || !Number.isSafeInteger(input.amount) || input.amount < 1 || input.amount > 1_000_000) {
      throw new HttpError(400, 'Enter a whole rupee amount between ₹1 and ₹10,00,000.');
    }
    recordPayment(data, member, input.amount, input.method, note);
    return 'Payment recorded.';
  },
  'update-enquiry'(data, input) {
    const lead = data.leads.find((item) => item.id === input.id);
    if (!lead) throw new HttpError(404, 'Enquiry not found.');
    lead.status = choice(input.status, lists.leadStatuses, 'lead status');
    if ('followUp' in input) lead.followUp = dateField(input.followUp, 'follow-up date', false);
    if ('notes' in input) lead.notes = entry(input.notes, 'note', 240, false);
    return `${lead.name} moved to ${lead.status}.`;
  },
  'add-lead'(data, input) {
    const name = entry(input.name, 'name', 80);
    const phone = phoneNumber(input.phone, !demo);
    const interest = input.interest === 'Tour' ? 'Tour' : planFor(input.interest).name;
    data.leads.unshift({
      id: newId('CF-L'), name, phone, interest, date: today(), status: 'New',
      source: choice(input.source, lists.leadSources, 'lead source'),
      followUp: dateField(input.followUp, 'follow-up date', false), notes: entry(input.notes, 'note', 240, false),
    });
    return `Lead ${name} added.`;
  },
  'convert-lead'(data, input) {
    const lead = itemFor(data.leads, input.id, 'Lead');
    if (lead.status === 'Converted') throw new HttpError(409, 'This lead is already a member.');
    if (!demo && !lead.phone) throw new HttpError(400, 'Add a mobile number to this lead before converting.');
    if (lead.phone && data.members.some((item) => item.phone === lead.phone)) throw new HttpError(409, 'A member already uses this mobile number.');
    const plan = planFor(input.plan);
    const member = {
      id: newId('CF-'), name: lead.name, phone: lead.phone, consent: input.consent === true, joined: today(),
      gender: '', goal: '', trainerId: '', source: lead.source === 'Referral' ? 'Referral' : lead.source === 'Instagram' ? 'Instagram' : 'Walk-in',
    };
    if (input.method) recordPayment(data, member, plan.price, input.method, `${plan.name} membership`);
    addPeriod(data, member, plan);
    data.members.unshift(member);
    lead.status = 'Converted';
    lead.memberId = member.id;
    return `${lead.name} is now a member.`;
  },
  'add-staff'(data, input) {
    const person = {
      id: newId('ST-'), name: entry(input.name, 'name', 80), role: choice(input.role, lists.roles, 'role'),
      speciality: entry(input.speciality, 'speciality', 80, false), salary: whole(input.salary, 'monthly salary', 1000, 1_000_000),
      joined: today(), active: true,
    };
    data.staff.push(person);
    return `${person.name} added to the team.`;
  },
  'toggle-staff'(data, input) {
    const person = staffFor(data, input.id);
    person.active = !person.active;
    return person.active ? `${person.name} is active again.` : `${person.name} marked inactive.`;
  },
  'pay-salary'(data, input) {
    const person = staffFor(data, input.id);
    if (typeof input.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.month)) throw new HttpError(400, 'Choose a salary month.');
    if (data.salaries.some((item) => item.staffId === person.id && item.month === input.month)) {
      throw new HttpError(409, `${person.name}'s salary for this month is already recorded.`);
    }
    data.salaries.unshift({ id: newId('SAL-'), staffId: person.id, name: person.name, amount: person.salary, month: input.month, date: today(), method: methodFor(input.method) });
    return `Salary paid to ${person.name}.`;
  },
  'add-expense'(data, input) {
    const date = dateField(input.date || today(), 'expense date');
    if (date > today()) throw new HttpError(400, 'Expenses can’t be dated in the future.');
    data.expenses.unshift({
      id: newId('EXP-'), description: entry(input.description, 'description', 100),
      category: choice(input.category, lists.expenseCategories, 'category'), amount: whole(input.amount, 'amount', 1, 10_000_000),
      method: methodFor(input.method), vendor: entry(input.vendor, 'vendor', 80, false), date,
    });
    return 'Expense recorded.';
  },
  'add-class'(data, input) {
    const trainer = staffFor(data, input.trainerId);
    if (typeof input.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new HttpError(400, 'Enter a start time.');
    data.classes.push({
      id: newId('CL-'), name: entry(input.name, 'class name', 60), trainerId: trainer.id, day: whole(input.day, 'day', 1, 6),
      time: input.time, duration: whole(input.duration, 'duration', 15, 180), capacity: whole(input.capacity, 'capacity', 1, 200), booked: 0,
    });
    return 'Class added to the timetable.';
  },
  'book-class'(data, input) {
    const session = itemFor(data.classes, input.id, 'Class');
    if (session.booked >= session.capacity) throw new HttpError(409, 'This class is full.');
    session.booked += 1;
    return `Spot booked in ${session.name}.`;
  },
  'add-challenge'(data, input) {
    const starts = dateField(input.starts, 'start date');
    const ends = dateField(input.ends, 'end date');
    if (ends < starts) throw new HttpError(400, 'The end date must be after the start date.');
    data.challenges.unshift({
      id: newId('CH-'), name: entry(input.name, 'challenge name', 60), type: choice(input.type, lists.challengeTypes, 'challenge type'),
      starts, ends, target: whole(input.target, 'target', 1, 100_000), unit: entry(input.unit, 'unit', 20),
      prize: entry(input.prize, 'prize', 80, false), participants: [],
    });
    return 'Challenge created.';
  },
  'join-challenge'(data, input) {
    const challenge = itemFor(data.challenges, input.id, 'Challenge');
    const member = memberFor(data, input.memberId);
    if (challenge.participants.some((item) => item.memberId === member.id)) throw new HttpError(409, `${member.name} already joined.`);
    challenge.participants.push({ memberId: member.id, name: member.name, progress: 0 });
    return `${member.name} joined ${challenge.name}.`;
  },
  'add-task'(data, input) {
    const assignee = input.assignee ? staffFor(data, input.assignee).id : '';
    data.tasks.unshift({
      id: newId('TK-'), title: entry(input.title, 'task', 120), assignee, due: dateField(input.due, 'due date'),
      priority: choice(input.priority, lists.priorities, 'priority'), done: false,
    });
    return 'Task added.';
  },
  'toggle-task'(data, input) {
    const task = itemFor(data.tasks, input.id, 'Task');
    task.done = !task.done;
    return task.done ? 'Task completed.' : 'Task reopened.';
  },
  'add-product'(data, input) {
    data.products.push({
      id: newId('SP-'), name: entry(input.name, 'product name', 80), price: whole(input.price, 'price', 1, 1_000_000),
      gst: choice(Number(input.gst), lists.gstRates, 'GST rate'), stock: whole(input.stock, 'opening stock', 0, 10_000),
    });
    return 'Product added.';
  },
  restock(data, input) {
    const product = itemFor(data.products, input.id, 'Product');
    product.stock += whole(input.qty, 'quantity', 1, 10_000);
    return `${product.name} restocked.`;
  },
  'sell-supplement'(data, input) {
    const product = itemFor(data.products, input.productId, 'Product');
    const qty = whole(input.qty, 'quantity', 1, 100);
    if (qty > product.stock) throw new HttpError(409, `Only ${product.stock} left in stock.`);
    const member = input.memberId ? memberFor(data, input.memberId) : null;
    const total = product.price * qty;
    const subtotal = Math.round(total / (1 + product.gst / 100));
    product.stock -= qty;
    data.invoices.unshift({
      id: `GST-${1001 + data.invoices.length}`, memberId: member?.id || '', customer: member?.name || 'Walk-in customer',
      date: today(), method: methodFor(input.method), lines: [{ productId: product.id, name: product.name, qty, price: product.price, gst: product.gst }],
      subtotal, tax: total - subtotal, total,
    });
    return 'GST invoice created.';
  },
  'send-campaign'(data, input) {
    if (!demo) throw new HttpError(409, 'Campaigns need an approved WhatsApp marketing template before they can be sent.');
    const audience = choice(input.audience, lists.audiences, 'audience');
    const recipients = audienceFor(data, audience);
    if (!recipients) throw new HttpError(409, 'Nobody in this audience has opted in to WhatsApp.');
    data.campaigns.unshift({
      id: newId('CMP-'), name: entry(input.name, 'campaign name', 60), audience, recipients,
      message: entry(input.message, 'message', 500), date: today(), status: 'Simulated',
    });
    return `Campaign simulated for ${recipients} recipients.`;
  },
  'add-workout'(data, input) {
    const exercises = String(input.exercises || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!exercises.length || exercises.length > 15 || exercises.some((line) => line.length > 60)) {
      throw new HttpError(400, 'Add between 1 and 15 exercises, one per line.');
    }
    data.workouts.push({
      id: newId('WK-'), name: entry(input.name, 'plan name', 60), program: choice(input.program, lists.goals, 'programme'),
      level: choice(input.level, lists.levels, 'level'), days: whole(input.days, 'days per week', 1, 7), exercises, members: [],
    });
    return 'Workout plan saved.';
  },
  'assign-workout'(data, input) {
    const plan = itemFor(data.workouts, input.id, 'Workout plan');
    const member = memberFor(data, input.memberId);
    if (plan.members.includes(member.id)) throw new HttpError(409, `${member.name} already follows this plan.`);
    plan.members.push(member.id);
    return `${plan.name} assigned to ${member.name}.`;
  },
  'save-gym'(data, input) {
    const gstin = entry(input.gstin, 'GSTIN', 15, false).toUpperCase();
    if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(gstin)) throw new HttpError(400, 'Enter a valid 15-character GSTIN.');
    Object.assign(data.gym, {
      name: entry(input.name, 'gym name', 60), address: entry(input.address, 'address', 160),
      phone: entry(input.phone, 'phone number', 24), hours: entry(input.hours, 'opening hours', 80), gstin,
    });
    return 'Gym profile saved.';
  },
  'toggle-automation'(data, input) {
    if (!demo && !whatsappReady) throw new HttpError(409, 'Connect WhatsApp Business before enabling automation.');
    data.settings.enabled = input.enabled === true;
    return data.settings.enabled ? 'Renewal reminders enabled.' : 'Renewal reminders paused.';
  },
  'reset-demo'(data) {
    if (!demo) throw new HttpError(403, 'Reset is only available in the demo.');
    Object.assign(data, newWorkspace(true));
    return 'Sample workspace restored.';
  },
};

function queueFor(data) {
  const sent = new Set(data.messages.map((message) => message.key));
  return data.members.flatMap((member) => {
    const stage = reminderStage(member.ends);
    const key = `${member.id}:${member.ends}:${stage}`;
    if (!stage || !member.consent || (!demo && !member.phone) || sent.has(key)) return [];
    return [{ key, stage, member, message: reminderText(member, stage) }];
  });
}

async function runReminders(key) {
  if (!demo && !whatsappReady) throw new HttpError(409, 'WhatsApp Business is not configured.');
  if (runs.has(key)) throw new HttpError(409, 'A reminder run is already in progress.');
  runs.add(key);
  let count = 0;
  try {
    const queued = queueFor(getData(key)).slice(0, demo ? 100 : 20);
    for (const item of queued) {
      const claimed = change(key, (data) => {
        if (!data.settings.enabled) return false;
        const current = data.members.find((member) => member.id === item.member.id);
        if (!current?.consent || current.ends !== item.member.ends || current.phone !== item.member.phone ||
            data.messages.some((message) => message.key === item.key)) return false;
        data.messages.unshift({
          key: item.key, stage: item.stage, name: current.name, message: item.message,
          date: today(), time: new Date().toISOString(), status: demo ? 'Simulated' : 'Processing',
        });
        return true;
      });
      if (!claimed) continue;
      count += 1;
      if (!demo) {
        const result = await sendTemplate(item.member, item.stage);
        change(key, (data) => Object.assign(data.messages.find((message) => message.key === item.key), result));
      }
    }
    change(key, (data) => { data.settings.lastRun = new Date().toISOString(); });
    return count;
  } finally {
    runs.delete(key);
  }
}

function stateFor(key) {
  const data = getData(key);
  const day = today();
  const queue = queueFor(data);
  return {
    ...data, demo, day, plans, whatsappReady: !demo && whatsappReady,
    messages: data.messages.map((message) =>
      message.status === 'Processing' && Date.now() - Date.parse(message.time) > 60_000
        ? { ...message, status: 'Review required' } : message),
    members: data.members.map((member) => ({ ...member, status: statusFor(member.ends) })),
    queue: queue.map(({ stage, member, message }) => ({ stage, id: member.id, name: member.name, ends: member.ends, message })),
    activity: Array.from({ length: 7 }, (_, offset) => {
      const date = dateAfter(day, offset - 6);
      return { date, count: data.visits.filter((visit) => visit.date === date).length };
    }),
  };
}

const types = {
  '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}

function bundleEncoding(header = '') {
  const accepted = new Map(header.split(',').map((entry) => {
    const [name, quality] = entry.trim().toLowerCase().split(/\s*;\s*q=/);
    return [name, quality === undefined ? 1 : Number(quality)];
  }));
  return ['br', 'gzip']
    .filter((name) => accepted.get(name) > 0)
    .sort((a, b) => accepted.get(b) - accepted.get(a))[0];
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/health' && request.method === 'GET') return json(response, 200, { ok: true });
    if (path === '/api/demo' && request.method === 'GET') return json(response, 200, { demo });
    if (path === '/api/enquiry' && request.method === 'POST') {
      throttle(request, 'enquiry', 18);
      const input = await readBody(request);
      change(keyFor(request, response), (data) => publicEnquiry(data, input));
      return json(response, 201, { demo });
    }
    if (path === '/staff' || path.startsWith('/api/staff/')) requireStaff(request, response);
    if (path === '/api/staff/state' && request.method === 'GET') {
      return json(response, 200, stateFor(keyFor(request, response)));
    }
    if (path === '/api/staff/action' && request.method === 'POST') {
      const input = await readBody(request);
      const key = keyFor(request, response);
      if (input.action === 'run-automations') {
        if (!getData(key).settings.enabled) throw new HttpError(409, 'Enable renewal reminders before running a check.');
        const count = await runReminders(key);
        const description = demo ? 'simulated' : 'processed';
        const notice = count ? `${count} reminder${count === 1 ? '' : 's'} ${description}.` : 'No new reminders were due.';
        if (count) change(key, (data) => { data.log.unshift({ time: new Date().toISOString(), text: notice }); });
        return json(response, 200, { notice });
      }
      if (!Object.hasOwn(actions, input.action)) throw new HttpError(400, 'Unknown staff action.');
      const notice = change(key, (data) => {
        const text = actions[input.action](data, input);
        data.log.unshift({ time: new Date().toISOString(), text });
        if (data.log.length > 150) data.log.length = 150;
        return text;
      });
      return json(response, 200, { notice });
    }
    const fixed = { '/': 'index.html', '/staff': 'staff.html', '/shared.mjs': 'shared.mjs', '/site.mjs': 'site.mjs', '/staff.mjs': 'staff.mjs', '/staff-ui.mjs': 'staff-ui.mjs', '/site.css': 'site.css', '/staff.css': 'staff.css' };
    const asset = /^\/assets\/[\w.-]+\.(?:webp|woff2)$/.test(path);
    const bundle = /^\/experience\/[\w-]+\.js$/.test(path);
    const file = Object.hasOwn(fixed, path) ? fixed[path] : asset || bundle ? path.slice(1) : null;
    if (!file || !['GET', 'HEAD'].includes(request.method)) throw new HttpError(404, 'Page not found.');
    const encoding = bundle ? bundleEncoding(request.headers['accept-encoding']) : undefined;
    const suffix = encoding === 'gzip' ? '.gz' : encoding === 'br' ? '.br' : '';
    const contents = await readFile(join(root, 'public', file + suffix));
    const cache = asset ? 'public, max-age=86400' : bundle && path !== '/experience/motion.js' ? 'public, max-age=31536000, immutable' : 'no-cache';
    if (bundle) response.setHeader('Vary', 'Accept-Encoding');
    if (encoding) response.setHeader('Content-Encoding', encoding);
    response.writeHead(200, { 'Content-Type': types[extname(file)], 'Content-Length': contents.length, 'Cache-Control': cache });
    response.end(request.method === 'HEAD' ? undefined : contents);
  } catch (error) {
    if (!error.status && error.code !== 'ENOENT') console.error(error);
    json(response, error.status || (error.code === 'ENOENT' ? 404 : 500), {
      error: error.status ? error.message : error.code === 'ENOENT' ? 'Page not found.' : 'Crown Fitness could not complete this request. Try again.',
    });
  }
});

const interval = setInterval(async () => {
  const now = Date.now();
  for (const [key, value] of visitorLimits) if (value.until < now) visitorLimits.delete(key);
  statements.clean.run(now - 7 * DAY);
  const keys = demo ? statements.recent.all(now - DAY).map((row) => row.id) : whatsappReady ? [liveKey] : [];
  for (const key of keys) {
    const { settings } = getData(key);
    if (!settings.enabled || (settings.lastRun && now - Date.parse(settings.lastRun) < (demo ? DAY : 300_000))) continue;
    if (runs.has(key)) continue;
    try {
      await runReminders(key);
    } catch (error) {
      console.error('Crown Fitness reminder runner:', error.message);
    }
  }
}, 300_000);
interval.unref();

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
server.listen(port, host, () => console.log(`Crown Fitness is running at http://${host}:${server.address().port}`));
