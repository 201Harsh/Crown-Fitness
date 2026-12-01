'use client';

import { type FormEvent, useState } from 'react';
import { dateAfter, dateLabel, plans, statusFor } from '@/lib/rules';
import { useMemberModal } from '../member-modal';
import { useWorkspace } from '../store';
import { BarChart, Empty, PageHead, Panel, StatusPill } from '../ui';

const hours = Array.from({ length: 16 }, (_, index) => index + 6); // 6 am to 9 pm
const hourLabel = (hour: number) => `${hour % 12 || 12}${hour < 12 ? 'am' : 'pm'}`;

export function CheckIns() {
  const { data, day, run } = useWorkspace();
  const member = useMemberModal();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const eligible = data.members.filter((item) => statusFor(item.ends, day) !== 'Expired').sort((a, b) => a.name.localeCompare(b.name));
  const today = data.visits.filter((visit) => visit.date === day);
  const sameWeekdays = [7, 14, 21].map((back) => dateAfter(day, -back));
  const weekdayName = dateLabel(day, { weekday: 'long' });
  const byHour = hours.map((hour) => {
    const inHour = (visit: { time: string }) => Number(visit.time.slice(0, 2)) === hour;
    const usual = sameWeekdays.reduce((sum, date) => sum + data.visits.filter((visit) => visit.date === date && inHour(visit)).length, 0) / sameWeekdays.length;
    const count = today.filter(inHour).length;
    return { label: hourLabel(hour), value: count, highlight: true, mark: Math.round(usual * 10) / 10, title: `${hourLabel(hour)}: ${count} today, usually ${usual.toFixed(1)}` };
  });
  const busiest = byHour.reduce((best, item) => (item.value > best.value ? item : best), byHour[0]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const choice = eligible.find((item) => `${item.name} · ${item.id}` === value || item.id.toLowerCase() === value.trim().toLowerCase());
    if (!choice) { setError('Pick a member from the list. Members whose membership has ended need renewing first.'); return; }
    setError('');
    if (run({ type: 'check-in', id: choice.id })) setValue('');
  }

  return (
    <>
      <PageHead
        title="Check-ins"
        subline={today.length ? `${today.length} check-ins today. Busiest so far: ${busiest.label} with ${busiest.value}.` : 'Nobody has checked in yet today.'}
      />

      <section className="panel">
        <form className="checkin" onSubmit={submit}>
          <label className="field">
            <span>Member</span>
            <input list="members-list" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Start typing a name" autoComplete="off" />
            <datalist id="members-list">
              {eligible.map((item) => <option key={item.id} value={`${item.name} · ${item.id}`} />)}
            </datalist>
          </label>
          <button type="submit" className="btn btn-primary">Check in</button>
        </form>
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>

      <div className="grid-2-1">
        <Panel
          title="Today by hour"
          action={<p className="legend"><span className="legend-bar" />Today <span className="legend-mark" />Usual {weekdayName}</p>}
        >
          <BarChart data={byHour} format={(count) => String(count)} label={`Check-ins today by hour against the usual ${weekdayName}`} height={220} />
        </Panel>
        <Panel title="Today’s list">
          {today.length ? (
            <ul className="rows">
              {today.slice(0, 8).map((visit) => {
                const who = data.members.find((item) => item.id === visit.memberId);
                return (
                  <li key={visit.id}>
                    <span className="num time">{visit.time}</span>
                    <button type="button" className="row-main" onClick={() => member.open(visit.memberId)}>
                      <strong>{visit.name}</strong>
                      <span>{who ? plans.find((plan) => plan.id === who.plan)?.name : ''}</span>
                    </button>
                    {who && <StatusPill status={statusFor(who.ends, day)} />}
                  </li>
                );
              })}
            </ul>
          ) : <Empty>Check-ins appear here as members arrive.</Empty>}
          {today.length > 8 && <p className="table-foot">and {today.length - 8} earlier today</p>}
        </Panel>
      </div>
      {member.modal}
    </>
  );
}
