import assert from 'node:assert/strict';
import test from 'node:test';
import { dateAfter, planFor } from '../lib/rules.ts';
import { ActionError, apply, memberStatus, reminderQueue, sampleWorkspace } from '../lib/workspace.ts';

const day = '2026-12-01';
const at = new Date('2026-12-01T04:30:00Z');

test('the sample gym is consistent: every payment and visit belongs to a member', () => {
  const data = sampleWorkspace(day);
  const ids = new Set(data.members.map((member) => member.id));
  assert.ok(data.members.length >= 90);
  assert.ok(data.payments.every((payment) => ids.has(payment.memberId) && payment.amount > 0 && payment.date <= day));
  assert.ok(data.visits.every((visit) => ids.has(visit.memberId)));
  for (const status of ['Active', 'Expiring', 'Expired'] as const) {
    assert.ok(data.members.some((member) => memberStatus(member, day) === status), `has ${status}`);
  }
  assert.deepEqual(sampleWorkspace(day).members.map((member) => member.id), data.members.map((member) => member.id), 'deterministic');
});

test('renewing a lapsed member starts today, records one payment and leaves the reminder queue', () => {
  const data = sampleWorkspace(day);
  const due = data.members.find((member) => memberStatus(member, day) === 'Expired' && member.consent)!;
  assert.ok(reminderQueue(data, day).some((item) => item.member.id === due.id) || data.messages.some((message) => message.memberId === due.id));
  const before = data.payments.filter((payment) => payment.memberId === due.id).length;
  apply(data, { type: 'renew', id: due.id, plan: 'monthly', method: 'UPI', previousEnd: due.ends }, day, at);
  assert.equal(due.starts, day);
  assert.equal(due.ends, dateAfter(day, 29));
  assert.equal(data.payments.filter((payment) => payment.memberId === due.id).length, before + 1);
  assert.ok(!reminderQueue(data, day).some((item) => item.member.id === due.id));
  assert.throws(() => apply(data, { type: 'renew', id: due.id, plan: 'monthly', method: 'UPI', previousEnd: dateAfter(day, -1) }, day, at), ActionError);
});

test('check-ins are limited and blocked for expired members', () => {
  const data = sampleWorkspace(day);
  const expired = data.members.find((member) => memberStatus(member, day) === 'Expired')!;
  assert.throws(() => apply(data, { type: 'check-in', id: expired.id }, day, at), /Renew it first/);
  const active = data.members.find((member) => memberStatus(member, day) === 'Active' && !data.visits.some((visit) => visit.memberId === member.id && visit.date === day))!;
  apply(data, { type: 'check-in', id: active.id }, day, at);
  assert.throws(() => apply(data, { type: 'check-in', id: active.id }, day, at), /just recorded/);
  apply(data, { type: 'check-in', id: active.id }, day, new Date('2026-12-01T12:00:00Z'));
  assert.throws(() => apply(data, { type: 'check-in', id: active.id }, day, new Date('2026-12-01T13:00:00Z')), /twice/);
});

test('a website enquiry can be converted into a paying member once', () => {
  const data = sampleWorkspace(day);
  apply(data, { type: 'add-enquiry', name: 'Sample Visitor', phone: '+12025550101', interest: '12 months membership', source: 'Website' }, day, at);
  assert.equal(apply(data, { type: 'add-enquiry', name: 'Sample Visitor', phone: '+12025550101', interest: '12 months membership', source: 'Website' }, day, at), 'Enquiry already received today.');
  const lead = data.leads[0];
  apply(data, { type: 'convert-enquiry', id: lead.id, plan: 'annual', method: 'Card', consent: true }, day, at);
  assert.equal(lead.status, 'Joined');
  const member = data.members.find((item) => item.id === lead.memberId)!;
  assert.equal(member.phone, '+12025550101');
  assert.equal(data.payments[0].amount, planFor('annual').price);
  assert.throws(() => apply(data, { type: 'convert-enquiry', id: lead.id, plan: 'annual', method: 'Card', consent: true }, day, at), /already a member/);
});

test('reminder runs are idempotent and respect the switch', () => {
  const data = sampleWorkspace(day);
  const queued = reminderQueue(data, day).length;
  assert.ok(queued > 0);
  apply(data, { type: 'run-reminders' }, day, at);
  assert.equal(reminderQueue(data, day).length, 0);
  assert.equal(apply(data, { type: 'run-reminders' }, day, at), 'Nobody is due a reminder right now.');
  assert.equal(new Set(data.messages.map((message) => message.key)).size, data.messages.length);
  apply(data, { type: 'set-reminders', enabled: false }, day, at);
  assert.throws(() => apply(data, { type: 'run-reminders' }, day, at), /Turn reminders on/);
});

test('payments are validated', () => {
  const data = sampleWorkspace(day);
  const member = data.members[0];
  assert.throws(() => apply(data, { type: 'record-payment', id: member.id, amount: 0, method: 'UPI', note: 'x' }, day, at), /amount/);
  assert.throws(() => apply(data, { type: 'record-payment', id: member.id, amount: 500, method: 'Cheque' as never, note: 'x' }, day, at), /how they paid/);
  apply(data, { type: 'record-payment', id: member.id, amount: 2500, method: 'UPI', note: 'Personal training' }, day, at);
  assert.equal(data.payments[0].amount, 2500);
});

test('gym modules: payroll once a month, stock limits sales, classes fill up', () => {
  const data = sampleWorkspace(day);
  apply(data, { type: 'pay-salary', id: 'ST-1' }, day, at);
  assert.throws(() => apply(data, { type: 'pay-salary', id: 'ST-1' }, day, at), /already paid/);
  const whey = data.products.find((item) => item.id === 'SP-1')!;
  assert.throws(() => apply(data, { type: 'sell-product', id: whey.id, qty: whey.stock + 1, customer: '' }, day, at), /left in stock/);
  apply(data, { type: 'sell-product', id: whey.id, qty: 1, customer: '' }, day, at);
  assert.equal(data.invoices[0].customer, 'Walk-in customer');
  assert.equal(data.invoices[0].total, whey.price);
  const session = data.classes[0];
  session.booked = session.capacity;
  assert.throws(() => apply(data, { type: 'book-class', id: session.id }, day, at), /full/);
  apply(data, { type: 'toggle-task', id: 'TK-1' }, day, at);
  assert.equal(data.tasks.find((task) => task.id === 'TK-1')!.done, true);
});
