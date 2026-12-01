'use client';

import { useState } from 'react';
import { dateAfter, dateLabel, money, planFor, statusFor } from '@/lib/rules';
import { useMemberModal } from '../member-modal';
import { useWorkspace } from '../store';
import { Empty, PageHead, StatusPill, relative } from '../ui';

const views = [
  { id: 'week', label: 'Next 7 days' },
  { id: 'month', label: 'Next 30 days' },
  { id: 'ended', label: 'Ended, last 60 days' },
] as const;
type View = (typeof views)[number]['id'];

export function Renewals() {
  const { data, day } = useWorkspace();
  const member = useMemberModal();
  const [view, setView] = useState<View>('week');

  const inView = (id: View) => data.members.filter((item) => {
    if (id === 'week') return item.ends >= day && item.ends <= dateAfter(day, 7);
    if (id === 'month') return item.ends >= day && item.ends <= dateAfter(day, 30);
    return item.ends < day && item.ends >= dateAfter(day, -60);
  });
  const rows = inView(view).sort((a, b) => (view === 'ended' ? b.ends.localeCompare(a.ends) : a.ends.localeCompare(b.ends)));
  const value = rows.reduce((sum, item) => sum + planFor(item.plan).price, 0);

  return (
    <>
      <PageHead
        title="Renewals"
        subline={rows.length ? `${rows.length} memberships, worth ${money(value)} if each renews on the same plan.` : 'Nothing to renew in this window.'}
      />
      <section className="panel">
        <div className="toolbar">
          <div className="segmented" role="group" aria-label="Show">
            {views.map((item) => (
              <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)}>
                {item.label} <span className="num">{inView(item.id).length}</span>
              </button>
            ))}
          </div>
        </div>
        {rows.length ? (
          <table className="table">
            <thead>
              <tr><th scope="col">Member</th><th scope="col">Plan</th><th scope="col">Membership {view === 'ended' ? 'ended' : 'ends'}</th><th scope="col">Status</th><th scope="col">WhatsApp reminder</th><th scope="col"><span className="sr-only">Action</span></th></tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <th scope="row"><button type="button" className="cell-link" onClick={() => member.open(item.id)}>{item.name}</button><span className="cell-sub">{item.id}</span></th>
                  <td>{planFor(item.plan).name}<span className="cell-sub">{money(planFor(item.plan).price)}</span></td>
                  <td>{dateLabel(item.ends)}<span className="cell-sub">{relative(item.ends, day)}</span></td>
                  <td><StatusPill status={statusFor(item.ends, day)} /></td>
                  <td>{item.consent ? 'Yes' : <span className="muted">Not opted in</span>}</td>
                  <td className="cell-action"><button type="button" className="btn btn-primary btn-small" onClick={() => member.open(item.id, 'renew')}>Renew</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No memberships {view === 'ended' ? 'ended in the last 60 days' : 'end in this window'}.</Empty>}
      </section>
      {member.modal}
    </>
  );
}
