'use client';

import { useMemo, useState } from 'react';
import { type MemberStatus, dateLabel, plans, statusFor } from '@/lib/rules';
import { MemberForm } from '../forms';
import { useMemberModal } from '../member-modal';
import { useWorkspace } from '../store';
import { Empty, Modal, PageHead, StatusPill, relative, statusText } from '../ui';

const filters: ('All' | MemberStatus)[] = ['All', 'Active', 'Expiring', 'Expired'];
const PAGE = 25;

export function Members() {
  const { data, day } = useWorkspace();
  const member = useMemberModal();
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<'All' | MemberStatus>('All');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const lastVisit = useMemo(() => {
    const map = new Map<string, string>();
    for (const visit of data.visits) if (!map.has(visit.memberId)) map.set(visit.memberId, visit.date);
    return map;
  }, [data.visits]);

  const counts = Object.fromEntries(filters.map((name) => [name, name === 'All' ? data.members.length : data.members.filter((item) => statusFor(item.ends, day) === name).length]));
  const text = query.trim().toLowerCase();
  const rows = data.members
    .filter((item) => filter === 'All' || statusFor(item.ends, day) === filter)
    .filter((item) => !text || item.name.toLowerCase().includes(text) || item.id.toLowerCase().includes(text) || item.phone.includes(text))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHead title="Members" subline={`${counts.Active} active, ${counts.Expiring} ending within a week, ${counts.Expired} ended.`}>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Add member</button>
      </PageHead>

      <section className="panel">
        <div className="toolbar">
          <label className="search">
            <span className="sr-only">Search members</span>
            <input type="search" placeholder="Search by name, ID or number" value={query} onChange={(event) => { setQuery(event.target.value); setShown(PAGE); }} />
          </label>
          <div className="segmented" role="group" aria-label="Show">
            {filters.map((name) => (
              <button key={name} type="button" aria-pressed={filter === name} onClick={() => { setFilter(name); setShown(PAGE); }}>
                {name === 'All' ? 'All' : statusText[name]} <span className="num">{counts[name]}</span>
              </button>
            ))}
          </div>
        </div>

        {rows.length ? (
          <>
            <table className="table">
              <thead>
                <tr><th scope="col">Member</th><th scope="col">Plan</th><th scope="col">Membership ends</th><th scope="col">Status</th><th scope="col">Last visit</th><th scope="col"><span className="sr-only">Action</span></th></tr>
              </thead>
              <tbody>
                {rows.slice(0, shown).map((item) => {
                  const status = statusFor(item.ends, day);
                  const visit = lastVisit.get(item.id);
                  return (
                    <tr key={item.id}>
                      <th scope="row">
                        <button type="button" className="cell-link" onClick={() => member.open(item.id)}>{item.name}</button>
                        <span className="cell-sub">{item.id}</span>
                      </th>
                      <td>{plans.find((plan) => plan.id === item.plan)?.name}</td>
                      <td>{dateLabel(item.ends)}<span className="cell-sub">{relative(item.ends, day)}</span></td>
                      <td><StatusPill status={status} /></td>
                      <td>{visit ? relative(visit, day) : <span className="muted">—</span>}</td>
                      <td className="cell-action">
                        <button type="button" className="btn btn-ghost btn-small" onClick={() => member.open(item.id, status === 'Active' ? 'detail' : 'renew')}>
                          {status === 'Active' ? 'Open' : 'Renew'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="table-foot">
              Showing {Math.min(shown, rows.length)} of {rows.length}
              {shown < rows.length && <button type="button" className="text-link" onClick={() => setShown(shown + PAGE)}>Show more</button>}
            </p>
          </>
        ) : <Empty>{text ? `No members match “${query}”.` : 'No members in this view.'}</Empty>}
      </section>

      <Modal title="Add member" open={adding} onClose={() => setAdding(false)}>
        <MemberForm onDone={() => setAdding(false)} />
      </Modal>
      {member.modal}
    </>
  );
}
