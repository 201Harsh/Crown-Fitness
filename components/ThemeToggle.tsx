'use client';

import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

/** Switches between the light and dark themes and remembers the choice in this browser. */
export function ThemeToggle({ className = 'theme-toggle' }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  }, []);

  function toggle() {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('crown-theme', next); } catch { /* private mode keeps the choice for this page only */ }
    setTheme(next);
    window.dispatchEvent(new CustomEvent('crown-theme', { detail: next }));
  }

  const label = theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme';
  return (
    <button type="button" className={className} onClick={toggle} aria-label={label} title={label}>
      {theme === 'light' ? (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
      )}
    </button>
  );
}
