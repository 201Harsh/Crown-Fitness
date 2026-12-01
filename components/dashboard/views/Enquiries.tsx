'use client';

import { useState } from 'react';
import { dateLabel } from '@/lib/rules';
import { type Lead, type LeadStatus, leadStatuses } from '@/lib/workspace';
import { JoinForm } from '../forms';
import { useMemberModal } from '../member-modal';
import { useWorkspace } from '../store';
import { Empty, Modal, PageHead, Pill, relative } from '../ui';

const tone = (status: LeadStatus) => (status === 'Joined' ? 'positive' : status === 'New' ? 'warning' : 'neutral');

export function Enquiries() {
  const { data, day, run } = useWorkspace();
  const member = useMemberModal();
  const [joining, setJoining] = useState<Lead | null>(null);
  const open = data.leads.filter((lead) => lead.status !== 'Joined' && lead.status !== 'Not interested');

  return (
    <>
      <PageHead
        title="Enquiries"
        subline={`${data.leads.filter((lead) => lead.status === 'New').length} new and waiting for a call. Requests from the website’s visit form land here.`}
      />
      <section className="panel">
        {data.leads.length ? (
          <table className="table">
            <thead>
              <tr><th scope="col">Received</th><th scope="col">Name</th><th scope="col">Interested in</th><th scope="col">Came from</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Action</span></th></tr>
            </thead>
            <tbody>
              {data.leads.map((lead) => {
                const closed = lead.status === 'Joined' || lead.status === 'Not interested';
                return (
                  <tr key={lead.id}>
                    <td>{dateLabel(lead.date)}<span className="cell-sub">{relative(lead.date, day)}</span></td>
                    <th scope="row">{lead.name}<span className="cell-sub">{lead.phone || 'Number on the call sheet'}</span></th>
                    <td>{lead.interest}</td>
                    <td>{lead.source}</td>
                    <td>
                      {closed ? <Pill tone={tone(lead.status)}>{lead.status}</Pill> : (
                        <label className="inline-select">
                          <span className="sr-only">Status for {lead.name}</span>
                          <select value={lead.status} onChange={(event) => run({ type: 'update-enquiry', id: lead.id, status: event.target.value as LeadStatus })}>
                            {leadStatuses.filter((status) => status !== 'Joined').map((status) => <option key={status}>{status}</option>)}
                          </select>
                        </label>
                      )}
                    </td>
                    <td className="cell-action">
                      {lead.status === 'Joined' && lead.memberId && (
                        <button type="button" className="btn btn-ghost btn-small" onClick={() => member.open(lead.memberId!)}>Open member</button>
                      )}
                      {!closed && <button type="button" className="btn btn-primary btn-small" onClick={() => setJoining(lead)}>Make member</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty>No enquiries yet. Requests from the website’s visit form appear here.</Empty>}
        <p className="table-foot">{open.length} open, {data.leads.length - open.length} closed</p>
      </section>
      <Modal title={joining ? `Make ${joining.name} a member` : ''} open={Boolean(joining)} onClose={() => setJoining(null)}>
        {joining && <JoinForm lead={joining} onDone={() => setJoining(null)} />}
      </Modal>
      {member.modal}
    </>
  );
}
