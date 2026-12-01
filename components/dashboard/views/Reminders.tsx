'use client';

import { useState } from 'react';
import { dateLabel } from '@/lib/rules';
import { reminderQueue } from '@/lib/workspace';
import { useWorkspace } from '../store';
import { Empty, Modal, PageHead, Panel, Pill } from '../ui';

export function Reminders() {
  const { data, day, run } = useWorkspace();
  const [preview, setPreview] = useState<string | null>(null);
  const queue = reminderQueue(data, day);
  const enabled = data.reminders.enabled;
  const lastRun = data.reminders.lastRun;

  return (
    <>
      <PageHead
        title="WhatsApp reminders"
        subline="Members who opted in get one message 3 days before their membership ends and one after it ends."
      >
        <button type="button" className="btn btn-primary" disabled={!enabled || !queue.length} onClick={() => run({ type: 'run-reminders' })}>
          Send {queue.length || ''} reminder{queue.length === 1 ? '' : 's'}
        </button>
      </PageHead>

      <section className="panel switch-row">
        <div>
          <h2>Automatic reminders</h2>
          <p className="muted">
            {enabled ? 'On.' : 'Paused.'} {lastRun ? `Last sent ${dateLabel(lastRun.slice(0, 10))}.` : 'Not sent yet.'} This demo records each message here and sends nothing.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Automatic reminders"
          className="switch"
          onClick={() => run({ type: 'set-reminders', enabled: !enabled })}
        >
          <span />
        </button>
      </section>

      <div className="grid-1-1">
        <Panel title={`Ready to send (${queue.length})`}>
          {queue.length ? (
            <ul className="rows">
              {queue.map((item) => (
                <li key={item.key}>
                  <div className="row-main"><strong>{item.member.name}</strong><span>Membership {item.stage === 'expired' ? 'ended' : 'ends'} {dateLabel(item.member.ends)}</span></div>
                  <Pill tone={item.stage === 'expired' ? 'negative' : 'warning'}>{item.stage === 'expired' ? 'After it ended' : 'Before it ends'}</Pill>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setPreview(item.text)}>Preview</button>
                </li>
              ))}
            </ul>
          ) : <Empty>Nobody is due a reminder today.</Empty>}
        </Panel>
        <Panel title="Sent">
          {data.messages.length ? (
            <ul className="rows">
              {data.messages.slice(0, 10).map((message) => (
                <li key={message.key}>
                  <div className="row-main"><strong>{message.name}</strong><span>{message.stage === 'expired' ? 'After it ended' : 'Before it ends'} · {dateLabel(message.date)}</span></div>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setPreview(message.text)}>View</button>
                </li>
              ))}
            </ul>
          ) : <Empty>No reminders sent yet.</Empty>}
        </Panel>
      </div>

      <Modal title="Message" open={Boolean(preview)} onClose={() => setPreview(null)}>
        <p className="message">{preview}</p>
      </Modal>
    </>
  );
}
