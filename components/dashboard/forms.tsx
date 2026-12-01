'use client';

import { type FormEvent, useState } from 'react';
import { type PlanId, dateLabel, money, plans, statusFor } from '@/lib/rules';
import { type Lead, type Member, type Method, type Payment, methods } from '@/lib/workspace';
import { useWorkspace } from './store';
import { Empty, StatusPill, relative } from './ui';

const fieldsOf = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  return new FormData(event.currentTarget);
};

function PlanSelect({ value }: { value?: PlanId }) {
  return (
    <label className="field">
      <span>Plan</span>
      <select name="plan" defaultValue={value ?? 'monthly'}>
        {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · {money(plan.price)}</option>)}
      </select>
    </label>
  );
}

function MethodSelect({ optional }: { optional?: boolean }) {
  return (
    <label className="field">
      <span>{optional ? 'Paid now?' : 'Paid by'}</span>
      <select name="method" defaultValue="UPI">
        {optional && <option value="">Not paid yet</option>}
        {methods.map((method) => <option key={method}>{method}</option>)}
      </select>
    </label>
  );
}

function Actions({ onCancel, label }: { onCancel: () => void; label: string }) {
  return (
    <div className="form-actions">
      <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      <button type="submit" className="btn btn-primary">{label}</button>
    </div>
  );
}

export function MemberForm({ member, onDone }: { member?: Member; onDone: () => void }) {
  const { run } = useWorkspace();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fieldsOf(event);
    const common = { name: String(form.get('name')), phone: String(form.get('phone')), consent: form.get('consent') === 'on' };
    const ok = member
      ? run({ type: 'edit-member', id: member.id, ...common })
      : run({ type: 'add-member', ...common, plan: form.get('plan') as PlanId, method: form.get('method') as Method | '' });
    if (ok) onDone();
  };
  return (
    <form className="form" onSubmit={submit}>
      <label className="field"><span>Full name</span><input name="name" required maxLength={80} defaultValue={member?.name} autoComplete="off" /></label>
      <label className="field">
        <span>Mobile number</span>
        <input name="phone" type="tel" maxLength={24} defaultValue={member?.phone} required={!member} placeholder="98765 43210" />
      </label>
      {!member && <div className="field-row"><PlanSelect /><MethodSelect optional /></div>}
      <label className="check"><input type="checkbox" name="consent" defaultChecked={member?.consent ?? true} /><span>Send renewal reminders on WhatsApp</span></label>
      <Actions onCancel={onDone} label={member ? 'Save' : 'Add member'} />
    </form>
  );
}

export function RenewForm({ member, onDone }: { member: Member; onDone: () => void }) {
  const { run, day } = useWorkspace();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fieldsOf(event);
    if (run({ type: 'renew', id: member.id, plan: form.get('plan') as PlanId, method: form.get('method') as Method | '', previousEnd: member.ends })) onDone();
  };
  const ended = statusFor(member.ends, day) === 'Expired';
  return (
    <form className="form" onSubmit={submit}>
      <p className="form-note">
        {member.name}’s {plans.find((plan) => plan.id === member.plan)?.name} membership {ended ? 'ended' : 'ends'} on {dateLabel(member.ends)}.
        The new one starts {ended ? 'today' : 'the day after'}.
      </p>
      <div className="field-row"><PlanSelect value={member.plan} /><MethodSelect optional /></div>
      <Actions onCancel={onDone} label="Renew" />
    </form>
  );
}

export function PaymentForm({ member, onDone }: { member?: Member; onDone: () => void }) {
  const { run, data } = useWorkspace();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fieldsOf(event);
    const ok = run({
      type: 'record-payment', id: member?.id ?? String(form.get('member')), amount: Number(form.get('amount')),
      method: form.get('method') as Method, note: String(form.get('note')),
    });
    if (ok) onDone();
  };
  return (
    <form className="form" onSubmit={submit}>
      {!member && (
        <label className="field">
          <span>Member</span>
          <select name="member" required>
            {[...data.members].sort((a, b) => a.name.localeCompare(b.name)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      )}
      <div className="field-row">
        <label className="field"><span>Amount (₹)</span><input name="amount" type="number" min={1} max={1000000} step={1} required inputMode="numeric" /></label>
        <MethodSelect />
      </div>
      <label className="field"><span>What it’s for</span><input name="note" required maxLength={100} placeholder="Personal training, 8 sessions" /></label>
      <Actions onCancel={onDone} label="Record payment" />
    </form>
  );
}

export function JoinForm({ lead, onDone }: { lead: Lead; onDone: () => void }) {
  const { run } = useWorkspace();
  const guess = plans.find((plan) => lead.interest.startsWith(plan.name))?.id ?? 'monthly';
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fieldsOf(event);
    const ok = run({ type: 'convert-enquiry', id: lead.id, plan: form.get('plan') as PlanId, method: form.get('method') as Method | '', consent: form.get('consent') === 'on' });
    if (ok) onDone();
  };
  return (
    <form className="form" onSubmit={submit}>
      <p className="form-note">{lead.name} asked about {lead.interest.toLowerCase()} on {dateLabel(lead.date)}.</p>
      <div className="field-row"><PlanSelect value={guess} /><MethodSelect optional /></div>
      <label className="check"><input type="checkbox" name="consent" defaultChecked /><span>Send renewal reminders on WhatsApp</span></label>
      <Actions onCancel={onDone} label="Add as member" />
    </form>
  );
}

export function Receipt({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  const { data } = useWorkspace();
  const member = data.members.find((item) => item.id === payment.memberId);
  return (
    <div className="receipt-wrap">
      <article className="receipt" id="receipt">
        <header>
          <div><strong>{data.gym.name}</strong><span>{data.gym.address}</span><span>{data.gym.phone}</span></div>
          <div className="receipt-meta"><strong>Receipt</strong><span>{payment.id}</span><span>{dateLabel(payment.date)}</span></div>
        </header>
        <dl>
          <div><dt>Received from</dt><dd>{payment.name}</dd></div>
          <div><dt>Paid by</dt><dd>{payment.method}</dd></div>
          <div><dt>Member until</dt><dd>{member ? dateLabel(member.ends) : '—'}</dd></div>
        </dl>
        <table>
          <tbody><tr><td>{payment.note}</td><td className="num">{money(payment.amount)}</td></tr></tbody>
          <tfoot><tr><th scope="row">Total received</th><td className="num">{money(payment.amount)}</td></tr></tfoot>
        </table>
        <p className="receipt-foot">Thank you for training with {data.gym.name}.</p>
      </article>
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onDone}>Close</button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print</button>
      </div>
    </div>
  );
}

/** Everything about one member, and the three things staff do for them. */
export function MemberDetail({ member, onRenew, onPay, onEdit }: { member: Member; onRenew: () => void; onPay: () => void; onEdit: () => void }) {
  const { data, day, run } = useWorkspace();
  const status = statusFor(member.ends, day);
  const payments = data.payments.filter((payment) => payment.memberId === member.id);
  const visits = data.visits.filter((visit) => visit.memberId === member.id);
  const recent = visits.filter((visit) => visit.date >= dateAfterDays(day, -29)).length;
  return (
    <div className="detail">
      <div className="detail-top">
        <div>
          <p className="detail-plan">{plans.find((plan) => plan.id === member.plan)?.name} membership <StatusPill status={status} /></p>
          <p className="muted">{status === 'Expired' ? 'Ended' : 'Ends'} {dateLabel(member.ends)} ({relative(member.ends, day)}) · Member since {dateLabel(member.joined)}</p>
          <p className="muted">{member.phone || 'No mobile number'} · {member.consent ? 'Gets WhatsApp reminders' : 'No WhatsApp reminders'}</p>
        </div>
        <div className="detail-actions">
          <button type="button" className="btn btn-primary" onClick={onRenew}>Renew</button>
          {status !== 'Expired' && <button type="button" className="btn btn-ghost" onClick={() => run({ type: 'check-in', id: member.id })}>Check in</button>}
          <button type="button" className="btn btn-ghost" onClick={onPay}>Record payment</button>
          <button type="button" className="btn btn-ghost" onClick={onEdit}>Edit</button>
        </div>
      </div>
      <dl className="figures figures-3">
        <div><dt>Visits, last 30 days</dt><dd className="num">{recent}</dd></div>
        <div><dt>Last visit</dt><dd>{visits[0] ? relative(visits[0].date, day) : '—'}</dd></div>
        <div><dt>Paid in total</dt><dd className="num">{money(payments.reduce((sum, payment) => sum + payment.amount, 0))}</dd></div>
      </dl>
      <h3 className="detail-title">Payments</h3>
      {payments.length ? (
        <table className="table">
          <thead><tr><th scope="col">Date</th><th scope="col">For</th><th scope="col">Paid by</th><th scope="col" className="num">Amount</th></tr></thead>
          <tbody>{payments.slice(0, 6).map((payment) => (
            <tr key={payment.id}><td>{dateLabel(payment.date)}</td><td>{payment.note}</td><td>{payment.method}</td><td className="num">{money(payment.amount)}</td></tr>
          ))}</tbody>
        </table>
      ) : <Empty>No payments recorded.</Empty>}
    </div>
  );
}

const dateAfterDays = (day: string, days: number) => new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);
