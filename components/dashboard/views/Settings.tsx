'use client';

import { type FormEvent, useState } from 'react';
import { money, perMonth, plans } from '@/lib/rules';
import { ThemeToggle } from '../../ThemeToggle';
import { useWorkspace } from '../store';
import { Modal, PageHead } from '../ui';

export function Settings() {
  const { data, run, reset } = useWorkspace();
  const [confirming, setConfirming] = useState(false);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run({ type: 'save-gym', name: String(form.get('name')), address: String(form.get('address')), phone: String(form.get('phone')), hours: String(form.get('hours')) });
  }

  return (
    <>
      <PageHead title="Settings" subline="Gym details for receipts, the price list and this demo’s data." />

      <section className="setting">
        <div><h2>Gym details</h2><p className="muted">Printed at the top of every receipt.</p></div>
        <form className="panel form" onSubmit={save}>
          <div className="field-row">
            <label className="field"><span>Gym name</span><input name="name" required maxLength={60} defaultValue={data.gym.name} /></label>
            <label className="field"><span>Phone</span><input name="phone" required maxLength={24} defaultValue={data.gym.phone} /></label>
          </div>
          <label className="field"><span>Address</span><input name="address" required maxLength={160} defaultValue={data.gym.address} /></label>
          <label className="field"><span>Opening hours</span><input name="hours" required maxLength={80} defaultValue={data.gym.hours} /></label>
          <div className="form-actions"><button type="submit" className="btn btn-primary">Save details</button></div>
        </form>
      </section>

      <section className="setting">
        <div><h2>Price list</h2><p className="muted">The plans staff can choose when adding or renewing a member.</p></div>
        <div className="panel">
          <table className="table">
            <thead><tr><th scope="col">Plan</th><th scope="col" className="num">Days</th><th scope="col" className="num">Price</th><th scope="col" className="num">Per month</th></tr></thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.id}><th scope="row">{plan.name}</th><td className="num">{plan.days}</td><td className="num">{money(plan.price)}</td><td className="num">{money(perMonth(plan))}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="setting">
        <div><h2>Appearance</h2><p className="muted">Light or dark, for this browser.</p></div>
        <div className="panel switch-row"><p>Theme</p><ThemeToggle className="theme-toggle theme-toggle-boxed" /></div>
      </section>

      <section className="setting">
        <div><h2>Demo data</h2><p className="muted">Sample members, payments and check-ins are stored only in this browser.</p></div>
        <div className="panel switch-row">
          <p>Undo every change made in this browser and restore the sample gym.</p>
          <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>Reset demo data</button>
        </div>
      </section>

      <Modal title="Reset demo data?" open={confirming} onClose={() => setConfirming(false)}>
        <p className="form-note">Members, payments, check-ins and enquiries you added in this browser will be replaced with the sample gym. This can’t be undone.</p>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={() => { reset(); setConfirming(false); }}>Reset demo data</button>
        </div>
      </Modal>
    </>
  );
}
