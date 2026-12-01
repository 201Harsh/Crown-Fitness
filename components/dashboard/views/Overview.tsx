'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { dateAfter, dateLabel, plans, statusFor } from '@/lib/rules';
import { leadStatuses } from '@/lib/workspace';
import { MemberForm } from '../forms';
import { useWorkspace } from '../store';
import { BarChart, HBars, Modal, PageHead, Panel, Segmented, SplitBar } from '../ui';

const monthKey = (date: string) => date.slice(0, 7);
const rupeesShort = (value: number) => (value >= 100000 ? `₹${(value / 100000).toFixed(1)}L` : value >= 1000 ? `₹${Math.round(value / 1000)}k` : `₹${value}`);
const hourLabel = (hour: number) => `${hour % 12 || 12}${hour < 12 ? 'am' : 'pm'}`;

/** The overview is charts only: money, members, attendance, enquiries and renewals, each one click from its screen. */
export function Overview() {
  const { data, day } = useWorkspace();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [months, setMonths] = useState<'6' | '12'>('6');
  const [days, setDays] = useState<'7' | '14' | '28'>('14');

  const [year, month] = day.split('-').map(Number);
  const monthKeys = Array.from({ length: Number(months) }, (_, index) => new Date(Date.UTC(year, month - Number(months) + index, 1)).toISOString().slice(0, 7));
  const collections = monthKeys.map((key) => {
    const value = data.payments.filter((p) => monthKey(p.date) === key).reduce((sum, p) => sum + p.amount, 0);
    const current = key === monthKey(day);
    return { label: dateLabel(`${key}-01`, { month: 'short' }), value, highlight: current, title: `${dateLabel(`${key}-01`, { month: 'long', year: 'numeric' })}${current ? ' so far' : ''}: ₹${value.toLocaleString('en-IN')}` };
  });

  const byStatus = (['Active', 'Expiring', 'Expired'] as const).map((status) => ({ status, count: data.members.filter((item) => statusFor(item.ends, day) === status).length }));
  const active = data.members.filter((item) => statusFor(item.ends, day) !== 'Expired');
  const byPlan = plans.map((plan) => ({ label: plan.name, value: active.filter((item) => item.plan === plan.id).length }));

  const checkins = Array.from({ length: Number(days) }, (_, index) => {
    const date = dateAfter(day, index - Number(days) + 1);
    const count = data.visits.filter((visit) => visit.date === date).length;
    return { label: dateLabel(date, { day: 'numeric' }), value: count, highlight: date === day, title: `${dateLabel(date, { weekday: 'short', day: 'numeric', month: 'short' })}: ${count} check-ins` };
  });

  const recent = data.visits.filter((visit) => visit.date >= dateAfter(day, -27));
  const openDays = new Set(recent.map((visit) => visit.date)).size || 1;
  const nowHour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
  const hours = Array.from({ length: 16 }, (_, index) => index + 6).map((hour) => {
    const average = recent.filter((visit) => Number(visit.time.slice(0, 2)) === hour).length / openDays;
    return { label: hourLabel(hour), value: Math.round(average * 10) / 10, highlight: hour === nowHour, title: `${hourLabel(hour)}: ${average.toFixed(1)} check-ins on an average day` };
  });

  const weeks = [
    { label: 'Ended', from: -14, to: -1 },
    { label: 'This week', from: 0, to: 6 },
    { label: 'Next week', from: 7, to: 13 },
    { label: 'In 2 weeks', from: 14, to: 20 },
    { label: 'In 3 weeks', from: 21, to: 27 },
  ].map(({ label, from, to }) => {
    const count = data.members.filter((item) => item.ends >= dateAfter(day, from) && item.ends <= dateAfter(day, to)).length;
    return { label, value: count, highlight: label === 'This week', title: `${label}: ${count} memberships` };
  });

  const pipeline = leadStatuses.map((status) => ({ label: status, value: data.leads.filter((lead) => lead.status === status).length, highlight: status === 'New' }));
  const dueSoon = weeks[1].value;

  return (
    <>
      <PageHead title="Overview" subline={`${dueSoon} memberships end this week and ${weeks[0].value} ended in the last two weeks. Select any bar to open its list.`}>
        <Link className="btn btn-ghost" href="/dashboard/check-ins">Check someone in</Link>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Add member</button>
      </PageHead>

      <div className="grid-2-1">
        <Panel title="Collections" action={<Segmented label="Range" value={months} onChange={setMonths} options={[{ value: '6', label: '6 months' }, { value: '12', label: '12 months' }]} />}>
          <BarChart data={collections} label="Membership collections by month" format={rupeesShort} height={260} onSelect={() => router.push('/dashboard/payments')} />
        </Panel>
        <Panel title={`Members (${data.members.length})`}>
          <SplitBar parts={byStatus} onSelect={(status) => router.push(status === 'Active' ? '/dashboard/members' : '/dashboard/renewals')} />
          <h3 className="panel-sub">Active members by plan</h3>
          <HBars rows={byPlan} onSelect={() => router.push('/dashboard/members')} />
        </Panel>
      </div>

      <div className="grid-2-1">
        <Panel title="Check-ins" action={<Segmented label="Range" value={days} onChange={setDays} options={[{ value: '7', label: '7 days' }, { value: '14', label: '14 days' }, { value: '28', label: '28 days' }]} />}>
          <BarChart data={checkins} label="Check-ins per day" format={(count) => String(count)} height={240} onSelect={() => router.push('/dashboard/check-ins')} />
        </Panel>
        <Panel title="Enquiries">
          <HBars rows={pipeline} onSelect={() => router.push('/dashboard/enquiries')} />
        </Panel>
      </div>

      <div className="grid-2-1">
        <Panel title="Busiest hours, average day">
          <BarChart data={hours} label="Average check-ins by hour over the last four weeks" format={(count) => String(count)} height={220} />
        </Panel>
        <Panel title="Renewals ahead">
          <BarChart data={weeks} label="Memberships ending by week" format={(count) => String(count)} height={220} onSelect={() => router.push('/dashboard/renewals')} />
        </Panel>
      </div>

      <Modal title="Add member" open={adding} onClose={() => setAdding(false)}>
        <MemberForm onDone={() => setAdding(false)} />
      </Modal>
    </>
  );
}
