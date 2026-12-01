'use client';

import { useState } from 'react';
import { dateLabel, money } from '@/lib/rules';
import type { Payment } from '@/lib/workspace';
import { PaymentForm, Receipt } from '../forms';
import { useWorkspace } from '../store';
import { Empty, Figures, Modal, PageHead } from '../ui';

const PAGE = 25;

function exportCsv(payments: Payment[], day: string) {
  const rows = [['Receipt', 'Member', 'For', 'Date', 'Paid by', 'Amount (INR)'], ...payments.map((p) => [p.id, p.name, p.note, p.date, p.method, String(p.amount)])];
  const cell = (value: string) => `"${(/^[=+\-@]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
  const url = URL.createObjectURL(new Blob(['﻿', rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `crown-fitness-payments-${day}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Payments() {
  const { data, day } = useWorkspace();
  const [adding, setAdding] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [shown, setShown] = useState(PAGE);

  const month = day.slice(0, 7);
  const [year, m] = day.split('-').map(Number);
  const lastMonth = new Date(Date.UTC(year, m - 2, 1)).toISOString().slice(0, 7);
  const total = (list: Payment[]) => list.reduce((sum, p) => sum + p.amount, 0);
  const todays = data.payments.filter((p) => p.date === day);
  const thisMonth = data.payments.filter((p) => p.date.startsWith(month));
  const previous = data.payments.filter((p) => p.date.startsWith(lastMonth));

  return (
    <>
      <PageHead title="Payments" subline={`${thisMonth.length} payments this month, ${money(total(thisMonth))} in total.`}>
        <button type="button" className="btn btn-ghost" onClick={() => exportCsv(data.payments, day)}>Download CSV</button>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Record payment</button>
      </PageHead>

      <Figures items={[
        { label: 'Today', value: money(total(todays)), note: `${todays.length} payment${todays.length === 1 ? '' : 's'}` },
        { label: dateLabel(`${month}-01`, { month: 'long' }), value: money(total(thisMonth)), note: 'So far this month' },
        { label: dateLabel(`${lastMonth}-01`, { month: 'long' }), value: money(total(previous)), note: `${previous.length} payments` },
      ]} />

      <section className="panel">
        {data.payments.length ? (
          <>
            <table className="table">
              <thead>
                <tr><th scope="col">Date</th><th scope="col">Member</th><th scope="col">For</th><th scope="col">Paid by</th><th scope="col" className="num">Amount</th><th scope="col"><span className="sr-only">Receipt</span></th></tr>
              </thead>
              <tbody>
                {data.payments.slice(0, shown).map((p) => (
                  <tr key={p.id}>
                    <td>{dateLabel(p.date)}</td>
                    <th scope="row">{p.name}</th>
                    <td>{p.note}</td>
                    <td>{p.method}</td>
                    <td className="num">{money(p.amount)}</td>
                    <td className="cell-action"><button type="button" className="btn btn-ghost btn-small" onClick={() => setReceipt(p)}>Receipt</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="table-foot">
              Showing {Math.min(shown, data.payments.length)} of {data.payments.length}
              {shown < data.payments.length && <button type="button" className="text-link" onClick={() => setShown(shown + PAGE)}>Show more</button>}
            </p>
          </>
        ) : <Empty>No payments yet. Record the first one.</Empty>}
      </section>

      <Modal title="Record payment" open={adding} onClose={() => setAdding(false)}>
        <PaymentForm onDone={() => setAdding(false)} />
      </Modal>
      <Modal title="Receipt" open={Boolean(receipt)} onClose={() => setReceipt(null)} wide>
        {receipt && <Receipt payment={receipt} onDone={() => setReceipt(null)} />}
      </Modal>
    </>
  );
}
