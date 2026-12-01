'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ThemeToggle } from '../ThemeToggle';

const links = [
  ['#experience', 'Experience'],
  ['#club', 'The club'],
  ['#coaching', 'Coaching'],
  ['#memberships', 'Memberships'],
  ['#visit', 'Visit'],
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a href="#top" className="wordmark" aria-label="Crown Fitness, back to top">
          <Image src="/assets/crown-mark.webp" alt="" width={34} height={18} priority />
          <span>Crown Fitness</span>
        </a>
        <nav id="site-nav" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Main">
          {links.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
          ))}
          <Link href="/dashboard" className="nav-dashboard" onClick={() => setOpen(false)}>Admin dashboard</Link>
        </nav>
        <div className="site-header-actions">
          <ThemeToggle />
          <a className="button button-primary header-cta" href="#visit">Book a visit</a>
          <button
            type="button"
            className="menu-button"
            aria-controls="site-nav"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>
    </header>
  );
}
