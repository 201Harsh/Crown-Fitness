'use client';

import Link from 'next/link';
import { useState } from 'react';
import { dateAfter, dateLabel, money, plans, statusFor } from '@/lib/rules';
import { MemberForm } from '../forms';
import { useMemberModal } from '../member-modal';
import { useWorkspace } from '../store';
import { BarChart, Empty, Figures, Modal, PageHead, Panel, Pill, StatusPill, relative } from '../ui';

const planName = (id: string) => plans.find((plan) => plan.id === id)?.name ?? '';
const monthKey = (date: string) => date.slice(0, 7);

export function Overview() {
  const { data, day } = useWorkspace();
  const member = useMemberModal();
  const [adding, setAdding] = useState(false);

  const active = data.members.filter((item) => statusFor(item.ends, day) !== 'Expired');
  const dueSoon = data.members.filter((item) => item.ends >= day && item.ends <= dateAfter(day, 7)).sort((a, b) => a.ends.localeCompare(b.ends));
  const lapsed = data.members.filter((item) => item.ends < day && item.ends >= dateAfter(day, -14)).sort((a, b) => b.ends.localeCompare(a.ends));
  const renewals = [...lapsed, ...dueSoon];

  // This month against the same number of days last month.
  const [year, month] = day.split('-').map(Number);
  const lastMonth = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
  const lastMonthDays = new Date(Date.UTC(year, month - 1, 0)).getUTCDate();
  const sameDayLastMonth = `${lastMonth}-${String(Math.min(Number(day.slice(8)), lastMonthDays)).padStart(2, '0')}`;
  const thisMonthTotal = data.payments.filter((p) => monthKey(p.date) === monthKey(day)).reduce((sum, p) => sum + p.amount, 0);
  const lastMonthToDate = data.payments.filter((p) => monthKey(p.date) === lastMonth && p.date <= sameDayLastMonth).reduce((sum, p) => sum + p.amount, 0);

  const weekday = new Date(day).getUTCDay();
  const todayVisits = data.visits.filter((visit) => visit.date === day).length;
  const sameWeekdays = [7, 14, 21].map((back) => dateAfter(day, -back));
  const usual = Math.round(sameWeekdays.reduce((sum, date) => sum + data.visits.filter((visit) => visit.date === date).length, 0) / sameWeekdays.length);
  const newEnquiries = data.leads.filter((lead) => lead.status === 'New');
  // Everyone still to follow up, newest first: new, then contacted, then visits booked.
  const order = ['New', 'Contacted', 'Visit booked'];
  const toCall = data.leads.filter((lead) => order.includes(lead.status)).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || b.date.localeCompare(a.date));

  const months = Array.from({ length: 6 }, (_, index) => new Date(Date.UTC(year, month - 6 + index, 1)).toISOString().slice(0, 7));
  const collections = months.map((key) => ({
    label: dateLabel(`${key}-01`, { month: 'short' }) + (key === monthKey(day) ? ' so far' : ''),
    value: data.payments.filter((p) => monthKey(p.date) === key).reduce((sum, p) => sum + p.amount, 0),
    highlight: key === monthKey(day),
  }));
  const weekdayName = dateLabel(day, { weekday: 'long' });

  return (
    <>
      <PageHead
        title="Overview"
        subline={`${dueSoon.length} memberships end in the next 7 days and ${lapsed.length} ended in the last 2 weeks.`}
      >
        <Link className="btn btn-ghost" href="/dashboard/check-ins">Check someone in</Link>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Add member</button>
      </PageHead>

      <Figures items={[
        { label: 'Active members', value: active.length, note: `${data.members.length} in total` },
        { label: 'Collected this month', value: money(thisMonthTotal), note: `${money(lastMonthToDate)} by ${dateLabel(sameDayLastMonth, { day: 'numeric', month: 'short' })}` },
        { label: 'Check-ins today', value: todayVisits, note: weekday === 0 ? 'Closed on Sundays' : `Usually ${usual} on a ${weekdayName}` },
        { label: 'New enquiries', value: newEnquiries.length, note: 'Waiting for a call' },
      ]} />

      <div className="grid-2-1">
        <Panel title="Renewals due" action={<Link className="text-link" href="/dashboard/renewals">All renewals</Link>}>
          {renewals.length ? (
            <ul className="rows">
              {renewals.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <button type="button" className="row-main" onClick={() => member.open(item.id)}>
                    <strong>{item.name}</strong>
                    <span>{planName(item.plan)} · {item.ends < day ? 'ended' : 'ends'} {relative(item.ends, day)}</span>
                  </button>
                  <StatusPill status={statusFor(item.ends, day)} />
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => member.open(item.id, 'renew')}>Renew</button>
                </li>
              ))}
            </ul>
          ) : <Empty>Nobody’s membership ends this week.</Empty>}
        </Panel>
        <Panel title="Enquiries to follow up" action={<Link className="text-link" href="/dashboard/enquiries">All enquiries</Link>}>
          {toCall.length ? (
            <ul className="rows">
              {toCall.slice(0, 6).map((lead) => (
                <li key={lead.id}>
                  <div className="row-main"><strong>{lead.name}</strong><span>{lead.interest} · {relative(lead.date, day)}</span></div>
                  <Pill tone={lead.status === 'New' ? 'warning' : 'neutral'}>{lead.status}</Pill>
                </li>
              ))}
            </ul>
          ) : <Empty>No new enquiries. Website requests appear here.</Empty>}
        </Panel>
      </div>

      <div className="grid-2-1">
        <Panel title="Collections by month">
          <BarChart height={222} data={collections} label="Membership collections for the last six months" format={(value) => (value >= 1000 ? `₹${Math.round(value / 1000)}k` : `₹${value}`)} />
        </Panel>
        <Panel title="Latest payments" action={<Link className="text-link" href="/dashboard/payments">All payments</Link>}>
          <ul className="rows">
            {data.payments.slice(0, 5).map((payment) => (
              <li key={payment.id}>
                <div className="row-main"><strong>{payment.name}</strong><span>{payment.note} · {relative(payment.date, day)}</span></div>
                <span className="num">{money(payment.amount)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Modal title="Add member" open={adding} onClose={() => setAdding(false)}>
        <MemberForm onDone={() => setAdding(false)} />
      </Modal>
      {member.modal}
    </>
  );
}
