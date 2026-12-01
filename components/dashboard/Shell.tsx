'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { reminderQueue } from '@/lib/workspace';
import { ThemeToggle } from '../ThemeToggle';
import { useWorkspace } from './store';

const icons: Record<string, React.ReactNode> = {
  overview: <path d="M4 11.5 12 5l8 6.5V20h-5v-5H9v5H4Z" />,
  members: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-3.6 3-5.5 6.5-5.5s6 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2" /></>,
  checkins: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4M8.5 15l2.2 2.2L15.5 13" /></>,
  payments: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h3" /></>,
  renewals: <><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" /><path d="M18 3v4h-4M6 21v-4h4" /></>,
  enquiries: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></>,
  reminders: <><path d="M20 11.5a8.5 8.5 0 0 1-12.4 7.6L3 20.5l1.4-4.5A8.5 8.5 0 1 1 20 11.5Z" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  classes: <><rect x="3.5" y="4.5" width="17" height="16" rx="2" /><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4M8 13.5h3M8 17h6" /></>,
  workouts: <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />,
  challenges: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0Z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></>,
  supplements: <><rect x="7" y="3" width="10" height="4" rx="1" /><path d="M6 7h12v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z" /><path d="M10 13h4m-2-2v4" /></>,
  finances: <path d="M12 2.5v19M16.5 6H9.8a3.3 3.3 0 0 0 0 6.6h4.4a3.3 3.3 0 0 1 0 6.6H7" />,
  campaigns: <><path d="m3.5 11 17-5v12l-17-4v-3Z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></>,
  staff: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-3.6 3-5.5 6.5-5.5s6 1.9 6.5 5.5M19 8v6M22 11h-6" /></>,
  tasks: <><rect x="3.5" y="4" width="17" height="17" rx="2" /><path d="m8 11 2.5 2.5L16 8M8 17h8" /></>,
};

type NavItem = { href: string; label: string; icon: string; count?: 'renewals' | 'enquiries' | 'reminders' | 'tasks' };
const groups: { label: string; items: NavItem[] }[] = [
  { label: '', items: [{ href: '/dashboard', label: 'Overview', icon: 'overview' }] },
  { label: 'Management', items: [
    { href: '/dashboard/members', label: 'Members', icon: 'members' },
    { href: '/dashboard/enquiries', label: 'Enquiries', icon: 'enquiries', count: 'enquiries' },
    { href: '/dashboard/payments', label: 'Payments', icon: 'payments' },
    { href: '/dashboard/renewals', label: 'Renewals', icon: 'renewals', count: 'renewals' },
    { href: '/dashboard/reminders', label: 'Reminders', icon: 'reminders', count: 'reminders' },
    { href: '/dashboard/campaigns', label: 'Campaigns', icon: 'campaigns' },
    { href: '/dashboard/supplements', label: 'Supplements', icon: 'supplements' },
    { href: '/dashboard/finances', label: 'Salaries & expenses', icon: 'finances' },
  ] },
  { label: 'Fitness', items: [
    { href: '/dashboard/check-ins', label: 'Check-ins', icon: 'checkins' },
    { href: '/dashboard/classes', label: 'Classes', icon: 'classes' },
    { href: '/dashboard/workouts', label: 'Workouts', icon: 'workouts' },
    { href: '/dashboard/challenges', label: 'Challenges', icon: 'challenges' },
  ] },
  { label: 'Admin', items: [
    { href: '/dashboard/staff', label: 'Staff & trainers', icon: 'staff' },
    { href: '/dashboard/tasks', label: 'Tasks', icon: 'tasks', count: 'tasks' },
  ] },
];
const nav = groups.flatMap((group) => group.items);


function Icon({ name }: { name: string }) {
  return <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data, day, toast } = useWorkspace();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  // Counts sit only on queues that need someone to act.
  const counts = {
    renewals: data.members.filter((member) => member.ends >= day && member.ends <= addDays(day, 7)).length,
    enquiries: data.leads.filter((lead) => lead.status === 'New').length,
    reminders: data.reminders.enabled ? reminderQueue(data, day).length : 0,
    tasks: data.tasks.filter((task) => !task.done).length,
  };
  const current = [...nav].reverse().find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)) ?? (pathname.startsWith('/dashboard/settings') ? { label: 'Settings' } : nav[0]);

  const links = (
    <>
      <nav className="dash-nav" aria-label="Dashboard">
        {groups.map((group) => (<div key={group.label || 'main'} className="dash-group">{group.label && <p className="dash-group-label">{group.label}</p>}{group.items.map((item) => {
          const active = item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href);
          const count = item.count ? counts[item.count] : 0;
          return (
            <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {count > 0 && <span className="nav-count" aria-label={`${count} to do`}>{count}</span>}
            </Link>
          );
        })}</div>))}
      </nav>
      <div className="dash-nav-foot">
        <Link href="/dashboard/settings" aria-current={pathname.startsWith('/dashboard/settings') ? 'page' : undefined}>
          <Icon name="settings" /><span>Settings</span>
        </Link>
        <Link href="/">View website</Link>
      </div>
    </>
  );

  return (
    <div className="dash">
      <a className="skip-link" href="#dash-main">Skip to content</a>
      <aside className="dash-side">
        <div className="dash-brand">
          <Image src="/assets/crown-mark.webp" alt="" width={30} height={16} />
          <div><strong>{data.gym.name}</strong><span>Anand · demo data</span></div>
        </div>
        {links}
        <div className="dash-theme"><span>Theme</span><ThemeToggle /></div>
      </aside>

      <header className="dash-bar">
        <div className="dash-brand">
          <Image src="/assets/crown-mark.webp" alt="" width={26} height={14} />
          <strong>{current.label}</strong>
        </div>
        <div className="dash-bar-actions">
          <ThemeToggle />
          <button type="button" className="btn btn-ghost" aria-expanded={open} aria-controls="dash-sheet" onClick={() => setOpen((value) => !value)}>
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </header>
      {open && <div id="dash-sheet" className="dash-sheet">{links}</div>}

      <main id="dash-main" className="dash-main" tabIndex={-1}>{children}</main>

      <div className="toast-region" aria-live="polite">
        {toast && <p key={toast.id} className={toast.error ? 'toast toast-error' : 'toast'}>{toast.text}</p>}
      </div>
    </div>
  );
}

const addDays = (day: string, days: number) => new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);
