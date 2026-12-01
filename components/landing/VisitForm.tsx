'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { demoEnabled, loadWorkspace, saveWorkspace } from '@/lib/demo-store';
import type { Enquiry } from '@/lib/enquiry';
import { plans } from '@/lib/rules';
import { apply } from '@/lib/workspace';

type Result = { kind: 'sent' | 'whatsapp' | 'error'; text: string; whatsapp?: string };

export function VisitForm() {
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  // "Enquire about 6 months" on a plan tile preselects that plan here.
  useEffect(() => {
    const pick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest<HTMLElement>('[data-plan]');
      const select = form.current?.elements.namedItem('interest') as HTMLSelectElement | null;
      if (link && select) select.value = link.dataset.plan ?? 'Tour';
    };
    document.addEventListener('click', pick);
    return () => document.removeEventListener('click', pick);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const fields = new FormData(element);
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fields.get('name'), phone: fields.get('phone'), interest: fields.get('interest'), contact: fields.get('contact') === 'on',
        }),
      });
      const data = (await response.json()) as { error?: string; delivered?: boolean; whatsapp?: string; enquiry?: Enquiry };
      if (!response.ok || !data.enquiry) throw new Error(data.error ?? 'Something went wrong. Try again or call +91 81415 21111.');
      if (demoEnabled) {
        const workspace = loadWorkspace();
        apply(workspace, { type: 'add-enquiry', name: data.enquiry.name, phone: data.enquiry.phone, interest: data.enquiry.interestLabel, source: 'Website' });
        saveWorkspace(workspace);
      }
      element.reset();
      const first = data.enquiry.name.split(' ')[0];
      setResult(data.delivered
        ? { kind: 'sent', text: `Thanks, ${first}. The team will call you to arrange your visit.` }
        : { kind: 'whatsapp', text: `Thanks, ${first}. Send your request to the front desk on WhatsApp to confirm it.`, whatsapp: data.whatsapp });
    } catch (error) {
      setResult({ kind: 'error', text: error instanceof Error ? error.message : 'Something went wrong. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={form} className="pass-form" onSubmit={submit} noValidate={false}>
      <label className="field">
        <span>Full name</span>
        <input name="name" required minLength={2} maxLength={80} autoComplete="name" />
      </label>
      <label className="field">
        <span>Mobile number</span>
        <input name="phone" type="tel" required maxLength={24} autoComplete="tel" inputMode="tel" />
      </label>
      <label className="field">
        <span>I’m interested in</span>
        <select name="interest" defaultValue="Tour">
          <option value="Tour">A tour of the club</option>
          {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} membership</option>)}
        </select>
      </label>
      <label className="check">
        <input type="checkbox" name="contact" required />
        <span>Crown Fitness may call or message me about this visit.</span>
      </label>
      <button className="button button-primary pass-submit" type="submit" disabled={busy}>
        {busy ? 'Sending…' : 'Request my visit'}
      </button>
      <div className="pass-result" role="status" aria-live="polite">
        {result && (
          <p data-kind={result.kind}>
            {result.text}{' '}
            {result.whatsapp && <a href={result.whatsapp} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>}
          </p>
        )}
        {result && result.kind !== 'error' && demoEnabled && (
          <p className="pass-demo">Demo: this request now appears under <Link href="/dashboard/enquiries">Enquiries</Link> in the dashboard.</p>
        )}
      </div>
    </form>
  );
}
