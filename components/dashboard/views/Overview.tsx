'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { dateAfter, dateLabel, money, planFor, statusFor } from '@/lib/rules';
import { leadStatuses, reminderQueue } from '@/lib/workspace';
import { MemberForm } from '../forms';
import { useWorkspace } from '../store';
import { BarChart, HBars, LineChart, Modal, Panel, Segmented, StatCard } from '../ui';

const monthKey = (date: string) => date.slice(0, 7);
const short = (value: number) => (value >= 100000 ? `₹${(value / 100000).toFixed(1)}L` : value >= 1000 ? `₹${Math.round(value / 1000)}k` : `₹${value}`);
const sum = <T,>(list: T[], pick: (item: T) => number) => list.reduce((total, item) => total + pick(item), 0);

export function Overview() {
  const { data, day } = useWorkspace();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [months, setMonths] = useState<'6' | '12'>('6');
  const [days, setDays] = useState<'7' | '14' | '28'>('14');

  const status = (member: { ends: string }) => statusFor(member.ends, day);
  const active = data.members.filter((m) => status(m) === 'Active').length;
  const ending = data.members.filter((m) => status(m) === 'Expiring');
  const ended = data.members.filter((m) => status(m) === 'Expired').length;
  const thisMonth = data.payments.filter((p) => monthKey(p.date) === monthKey(day));
  const today = data.payments.filter((p) => p.date === day);
  const visitsToday = data.visits.filter((v) => v.date === day).length;
  const usual = Math.round(sum([7, 14, 21], (back) => data.visits.filter((v) => v.date === dateAfter(day, -back)).length) / 3);
  const leads = (s: string) => data.leads.filter((lead) => lead.status === s).length;
  const classes = data.classes;
  const sales = data.invoices.filter((invoice) => invoice.date >= dateAfter(day, -29));
  const lowStock = data.products.filter((product) => product.stock <= 5).length;
  const expenses = sum(data.expenses.filter((e) => monthKey(e.date) === monthKey(day)), (e) => e.amount);
  const salariesDue = data.staff.filter((s) => s.active && !data.salaries.some((pay) => pay.staffId === s.id && pay.month === monthKey(day))).length;
  const queue = reminderQueue(data, day).length;

  const [year, month] = day.split('-').map(Number);
  const collections = Array.from({ length: Number(months) }, (_, index) => {
    const key = new Date(Date.UTC(year, month - Number(months) + index, 1)).toISOString().slice(0, 7);
    return { label: dateLabel(`${key}-01`, { month: 'short' }), value: sum(data.payments.filter((p) => monthKey(p.date) === key), (p) => p.amount) };
  });
  const checkins = Array.from({ length: Number(days) }, (_, index) => {
    const date = dateAfter(day, index - Number(days) + 1);
    return { label: dateLabel(date, { day: '2-digit', month: 'short' }), value: data.visits.filter((v) => v.date === date).length };
  });
  const byStatus = [
    { label: 'Active', value: active, highlight: true },
    { label: 'Ending soon', value: ending.length },
    { label: 'Ended', value: ended },
  ];
  const pipeline = leadStatuses.map((s) => ({ label: s, value: leads(s), highlight: s === 'New' }));

  return (
    <>
      <header className="dash-title-row">
        <h1>Dashboard</h1>
        <div className="page-actions">
          <span className="date-chip">{dateLabel(day, { day: '2-digit', month: 'short', year: 'numeric' })}</span>
          <button type="button" className="btn btn-ghost" onClick={() => router.push('/dashboard/check-ins')}>Check in</button>
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Add member</button>
        </div>
      </header>

      <div className="stat-grid">
        <StatCard href="/dashboard/members" label="Members" value={data.members.length} icon="members" tone="blue"
          notes={[{ text: `${active} active`, tone: 'positive' }, { text: `${ending.length} ending`, tone: 'warning' }, { text: `${ended} ended`, tone: 'negative' }]} />
        <StatCard href="/dashboard/payments" label="Collected" value={short(sum(thisMonth, (p) => p.amount))} icon="money" tone="orange"
          notes={[{ text: `${money(sum(today, (p) => p.amount))} today`, tone: 'info' }]} />
        <StatCard href="/dashboard/check-ins" label="Check-ins today" value={visitsToday} icon="checkin" tone="green"
          notes={[{ text: `usually ${usual}` }]} />
        <StatCard href="/dashboard/enquiries" label="Enquiries" value={leads('New')} icon="enquiry" tone="purple"
          notes={[{ text: `${leads('Contacted')} contacted`, tone: 'info' }, { text: `${leads('Visit booked')} visits`, tone: 'positive' }]} />
        <StatCard href="/dashboard/renewals" label="Renewals due" value={ending.length} icon="renew" tone="teal"
          notes={[{ text: short(sum(ending, (m) => planFor(m.plan).price)), tone: 'positive' }]} />

        <StatCard href="/dashboard/classes" label="Classes" value={classes.length} icon="classes" tone="teal"
          notes={[{ text: `${sum(classes, (c) => c.booked)} booked`, tone: 'positive' }, { text: `${classes.filter((c) => c.booked >= c.capacity).length} full`, tone: 'warning' }]} />
        <StatCard href="/dashboard/supplements" label="Supplements" value={short(sum(sales, (i) => i.total))} icon="shop" tone="purple"
          notes={[{ text: `${sales.length} invoices`, tone: 'info' }, { text: `${lowStock} low stock`, tone: lowStock ? 'negative' : undefined }]} />
        <StatCard href="/dashboard/finances" label="Expenses" value={short(expenses)} icon="expense" tone="orange"
          notes={[{ text: `${salariesDue} salaries due`, tone: salariesDue ? 'warning' : 'positive' }]} />
        <StatCard href="/dashboard/staff" label="Staff" value={data.staff.filter((s) => s.active).length} icon="staff" tone="blue"
          notes={[{ text: `${data.staff.filter((s) => s.role === 'Trainer').length} trainers`, tone: 'positive' }]} />
        <StatCard href="/dashboard/reminders" label="Reminders" value={queue} icon="whatsapp" tone="green"
          notes={[{ text: `${data.messages.length} sent`, tone: 'positive' }]} />
      </div>

      <div className="chart-grid-2">
        <Panel title="Collections" action={<Segmented label="Range" value={months} onChange={setMonths} options={[{ value: '6', label: '6M' }, { value: '12', label: '12M' }]} />}>
          <LineChart data={collections} format={short} label="Collections by month" tone="blue" />
        </Panel>
        <Panel title="Check-ins" action={<Segmented label="Range" value={days} onChange={setDays} options={[{ value: '7', label: '7D' }, { value: '14', label: '14D' }, { value: '28', label: '28D' }]} />}>
          <LineChart data={checkins} format={(n) => String(n)} label="Check-ins per day" tone="green" />
        </Panel>
        <Panel title="Membership status">
          <BarChart data={byStatus} format={(n) => String(n)} label="Members by status" height={240} onSelect={(index) => router.push(index === 0 ? '/dashboard/members' : '/dashboard/renewals')} />
        </Panel>
        <Panel title="Enquiry pipeline">
          <HBars rows={pipeline} onSelect={() => router.push('/dashboard/enquiries')} />
        </Panel>
      </div>

      <Modal title="Add member" open={adding} onClose={() => setAdding(false)}>
        <MemberForm onDone={() => setAdding(false)} />
      </Modal>
    </>
  );
}
