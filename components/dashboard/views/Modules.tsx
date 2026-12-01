'use client';

import { type FormEvent, useState } from 'react';
import { dateLabel, money } from '@/lib/rules';
import { useWorkspace } from '../store';
import { Empty, Modal, PageHead, Panel, Pill, relative } from '../ui';

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fields = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); return new FormData(event.currentTarget); };

function MemberPicker({ exclude = [] }: { exclude?: string[] }) {
  const { data } = useWorkspace();
  return (
    <label className="field"><span>Member</span>
      <select name="member" required>
        {data.members.filter((m) => !exclude.includes(m.id)).sort((a, b) => a.name.localeCompare(b.name)).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
    </label>
  );
}

export function Campaigns() {
  const { data, run } = useWorkspace();
  const [open, setOpen] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fields(event);
    if (run({ type: 'send-campaign', name: String(form.get('name')), audience: String(form.get('audience')), message: String(form.get('message')) })) setOpen(false);
  };
  return (
    <>
      <PageHead title="Campaigns" subline="WhatsApp messages to members who opted in.">
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>New campaign</button>
      </PageHead>
      <div className="card-grid">
        {data.campaigns.map((c) => (
          <section key={c.id} className="panel">
            <header className="panel-head"><h2>{c.name}</h2><Pill tone="positive">{c.recipients} sent</Pill></header>
            <p className="bubble">{c.message}</p>
            <p className="muted small">{c.audience} · {dateLabel(c.date)}</p>
          </section>
        ))}
      </div>
      <Modal title="New campaign" open={open} onClose={() => setOpen(false)}>
        <form className="form" onSubmit={submit}>
          <label className="field"><span>Name</span><input name="name" required maxLength={60} /></label>
          <label className="field"><span>Send to</span><select name="audience">{['Active members', 'Ending this week', 'Ended memberships', 'Open enquiries'].map((a) => <option key={a}>{a}</option>)}</select></label>
          <label className="field"><span>Message</span><textarea name="message" required maxLength={500} rows={4} /></label>
          <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn btn-primary">Send</button></div>
        </form>
      </Modal>
    </>
  );
}

export function Supplements() {
  const { data, run } = useWorkspace();
  const [selling, setSelling] = useState<string | null>(null);
  const product = data.products.find((p) => p.id === selling);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fields(event);
    if (product && run({ type: 'sell-product', id: product.id, qty: Number(form.get('qty')), customer: String(form.get('customer')) })) setSelling(null);
  };
  return (
    <>
      <PageHead title="Supplements" subline="Stock and GST invoices." />
      <div className="grid-2-1">
        <Panel title="Stock">
          <table className="table">
            <thead><tr><th scope="col">Product</th><th scope="col" className="num">Price</th><th scope="col" className="num">Stock</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{data.products.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.name}<span className="cell-sub">GST {p.gst}%</span></th>
                <td className="num">{money(p.price)}</td>
                <td className="num">{p.stock <= 5 ? <Pill tone={p.stock ? 'warning' : 'negative'}>{p.stock}</Pill> : p.stock}</td>
                <td className="cell-action">
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => run({ type: 'restock', id: p.id, qty: 10 })}>+10</button>{' '}
                  <button type="button" className="btn btn-primary btn-small" disabled={!p.stock} onClick={() => setSelling(p.id)}>Sell</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </Panel>
        <Panel title="GST invoices">
          <ul className="rows">{data.invoices.slice(0, 8).map((i) => (
            <li key={i.id}><div className="row-main"><strong>{i.customer}</strong><span>{i.qty}× {i.product} · {dateLabel(i.date)}</span></div><span className="num">{money(i.total)}</span></li>
          ))}</ul>
        </Panel>
      </div>
      <Modal title={product ? `Sell ${product.name}` : ''} open={Boolean(product)} onClose={() => setSelling(null)}>
        <form className="form" onSubmit={submit}>
          <div className="field-row">
            <label className="field"><span>Quantity</span><input name="qty" type="number" min={1} max={product?.stock} defaultValue={1} required /></label>
            <label className="field"><span>Customer</span><input name="customer" placeholder="Walk-in customer" maxLength={80} /></label>
          </div>
          <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setSelling(null)}>Cancel</button><button className="btn btn-primary">Create GST invoice</button></div>
        </form>
      </Modal>
    </>
  );
}

export function Finances() {
  const { data, day, run } = useWorkspace();
  const [adding, setAdding] = useState(false);
  const month = day.slice(0, 7);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fields(event);
    if (run({ type: 'add-expense', description: String(form.get('description')), category: String(form.get('category')), amount: Number(form.get('amount')) })) setAdding(false);
  };
  return (
    <>
      <PageHead title="Salaries & expenses" subline={`Payroll for ${dateLabel(`${month}-01`, { month: 'long' })} and running costs.`}>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>Add expense</button>
      </PageHead>
      <div className="grid-1-1">
        <Panel title="Payroll">
          <ul className="rows">{data.staff.filter((s) => s.active).map((s) => {
            const paid = data.salaries.some((pay) => pay.staffId === s.id && pay.month === month);
            return (
              <li key={s.id}>
                <div className="row-main"><strong>{s.name}</strong><span>{s.role} · {money(s.salary)}</span></div>
                {paid ? <Pill tone="positive">Paid</Pill> : <button type="button" className="btn btn-primary btn-small" onClick={() => run({ type: 'pay-salary', id: s.id })}>Pay</button>}
              </li>
            );
          })}</ul>
        </Panel>
        <Panel title="Expenses">
          <ul className="rows">{data.expenses.slice(0, 9).map((e) => (
            <li key={e.id}><div className="row-main"><strong>{e.description}</strong><span>{e.category} · {dateLabel(e.date)}</span></div><span className="num">{money(e.amount)}</span></li>
          ))}</ul>
        </Panel>
      </div>
      <Modal title="Add expense" open={adding} onClose={() => setAdding(false)}>
        <form className="form" onSubmit={submit}>
          <label className="field"><span>Description</span><input name="description" required maxLength={100} /></label>
          <div className="field-row">
            <label className="field"><span>Category</span><select name="category">{['Utilities', 'Maintenance', 'Equipment', 'Marketing', 'Supplies', 'Software', 'Rent', 'Other'].map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="field"><span>Amount (₹)</span><input name="amount" type="number" min={1} required /></label>
          </div>
          <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary">Save</button></div>
        </form>
      </Modal>
    </>
  );
}

export function Classes() {
  const { data, day, run } = useWorkspace();
  const today = new Date(day).getUTCDay();
  const trainer = (id: string) => data.staff.find((s) => s.id === id)?.name ?? '';
  return (
    <>
      <PageHead title="Classes" subline="This week’s timetable. Select Book to add a member." />
      <div className="timetable">
        {[1, 2, 3, 4, 5, 6].map((weekday) => (
          <section key={weekday} className={weekday === today ? 'panel day is-today' : 'panel day'}>
            <h2>{days[weekday]}</h2>
            {data.classes.filter((c) => c.day === weekday).sort((a, b) => a.time.localeCompare(b.time)).map((c) => (
              <article key={c.id} className="session">
                <span className="muted small num">{c.time} · {c.duration} min</span>
                <strong>{c.name}</strong>
                <span className="muted small">{trainer(c.trainerId)}</span>
                <div className="session-row"><span className="num small">{c.booked}/{c.capacity}</span>
                  <button type="button" className="btn btn-ghost btn-small" disabled={c.booked >= c.capacity} onClick={() => run({ type: 'book-class', id: c.id })}>{c.booked >= c.capacity ? 'Full' : 'Book'}</button>
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}

export function Workouts() {
  const { data, run } = useWorkspace();
  const [assigning, setAssigning] = useState<string | null>(null);
  const plan = data.workouts.find((w) => w.id === assigning);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fields(event);
    if (plan && run({ type: 'assign-workout', id: plan.id, memberId: String(form.get('member')) })) setAssigning(null);
  };
  return (
    <>
      <PageHead title="Workouts" subline="Plans your trainers assign to members." />
      <div className="card-grid">
        {data.workouts.map((w) => (
          <section key={w.id} className="panel">
            <header className="panel-head"><h2>{w.name}</h2><Pill tone="neutral">{w.days} days/week</Pill></header>
            <p className="muted small">{w.goal} · {w.level}</p>
            <ol className="exercise-list">{w.exercises.map((e) => <li key={e}>{e}</li>)}</ol>
            <div className="session-row"><span className="muted small">{w.members.length} members</span><button type="button" className="btn btn-ghost btn-small" onClick={() => setAssigning(w.id)}>Assign</button></div>
          </section>
        ))}
      </div>
      <Modal title={plan ? `Assign ${plan.name}` : ''} open={Boolean(plan)} onClose={() => setAssigning(null)}>
        <form className="form" onSubmit={submit}><MemberPicker exclude={plan?.members} /><div className="form-actions"><button className="btn btn-primary">Assign</button></div></form>
      </Modal>
    </>
  );
}

export function Challenges() {
  const { data, run } = useWorkspace();
  const [joining, setJoining] = useState<string | null>(null);
  const challenge = data.challenges.find((c) => c.id === joining);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fields(event);
    if (challenge && run({ type: 'join-challenge', id: challenge.id, memberId: String(form.get('member')) })) setJoining(null);
  };
  return (
    <>
      <PageHead title="Challenges" subline="Leaderboards that keep members coming back." />
      <div className="card-grid">
        {data.challenges.map((c) => (
          <section key={c.id} className="panel">
            <header className="panel-head"><h2>{c.name}</h2><button type="button" className="btn btn-ghost btn-small" onClick={() => setJoining(c.id)}>Add member</button></header>
            <p className="muted small">Target {c.target} {c.unit} · ends {dateLabel(c.ends)} · Prize: {c.prize}</p>
            <ol className="leaderboard">
              {[...c.participants].sort((a, b) => b.progress - a.progress).slice(0, 6).map((p, index) => (
                <li key={p.memberId}><span className="num muted">{index + 1}</span><span>{p.name}</span>
                  <span className="hbar-track"><span className="hbar-fill is-current" style={{ width: `${Math.min(100, (p.progress / c.target) * 100)}%` }} /></span>
                  <strong className="num">{p.progress}</strong></li>
              ))}
            </ol>
            {!c.participants.length && <Empty>Nobody has joined yet.</Empty>}
          </section>
        ))}
      </div>
      <Modal title={challenge ? `Add to ${challenge.name}` : ''} open={Boolean(challenge)} onClose={() => setJoining(null)}>
        <form className="form" onSubmit={submit}><MemberPicker exclude={challenge?.participants.map((p) => p.memberId)} /><div className="form-actions"><button className="btn btn-primary">Add</button></div></form>
      </Modal>
    </>
  );
}

export function Staff() {
  const { data } = useWorkspace();
  return (
    <>
      <PageHead title="Staff & trainers" subline={`${data.staff.filter((s) => s.active).length} people on the team.`} />
      <section className="panel">
        <table className="table">
          <thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Focus</th><th scope="col">Clients</th><th scope="col" className="num">Salary</th></tr></thead>
          <tbody>{data.staff.map((s) => (
            <tr key={s.id}>
              <th scope="row">{s.name}<span className="cell-sub">since {dateLabel(s.joined, { month: 'short', year: 'numeric' })}</span></th>
              <td><Pill tone={s.role === 'Trainer' ? 'positive' : 'neutral'}>{s.role}</Pill></td>
              <td>{s.speciality}</td>
              <td>{s.role === 'Trainer' ? `${data.classes.filter((c) => c.trainerId === s.id).length} classes a week` : '—'}</td>
              <td className="num">{money(s.salary)}</td>
            </tr>
          ))}</tbody>
        </table>
      </section>
    </>
  );
}

export function Tasks() {
  const { data, day, run } = useWorkspace();
  const [adding, setAdding] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = fields(event);
    if (run({ type: 'add-task', title: String(form.get('title')), assignee: String(form.get('assignee')), due: String(form.get('due')), priority: form.get('priority') as 'High' | 'Medium' | 'Low' })) setAdding(false);
  };
  const tone = { High: 'negative', Medium: 'warning', Low: 'neutral' } as const;
  return (
    <>
      <PageHead title="Tasks" subline={`${data.tasks.filter((t) => !t.done).length} open.`}>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>New task</button>
      </PageHead>
      <section className="panel">
        <ul className="rows">{[...data.tasks].sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due)).map((t) => (
          <li key={t.id} className={t.done ? 'is-done' : undefined}>
            <input type="checkbox" checked={t.done} onChange={() => run({ type: 'toggle-task', id: t.id })} aria-label={`Done: ${t.title}`} />
            <div className="row-main"><strong>{t.title}</strong><span>{t.assignee || 'Unassigned'} · due {relative(t.due, day)}</span></div>
            <Pill tone={tone[t.priority]}>{t.priority}</Pill>
          </li>
        ))}</ul>
      </section>
      <Modal title="New task" open={adding} onClose={() => setAdding(false)}>
        <form className="form" onSubmit={submit}>
          <label className="field"><span>Task</span><input name="title" required maxLength={120} /></label>
          <div className="field-row">
            <label className="field"><span>Assign to</span><select name="assignee">{data.staff.map((s) => <option key={s.id}>{s.name}</option>)}</select></label>
            <label className="field"><span>Due</span><input name="due" type="date" defaultValue={day} required /></label>
          </div>
          <label className="field"><span>Priority</span><select name="priority" defaultValue="Medium"><option>High</option><option>Medium</option><option>Low</option></select></label>
          <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary">Add task</button></div>
        </form>
      </Modal>
    </>
  );
}
