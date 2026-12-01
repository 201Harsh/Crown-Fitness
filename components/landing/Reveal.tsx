'use client';

import { useEffect } from 'react';

/**
 * Each section's parts rise into place once as the section enters: heading, then text, then picture.
 * Content is only hidden by this script, so it stays visible without JavaScript or with reduced motion.
 */
export function Reveal() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cleanup = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const context = gsap.context(() => {
        for (const section of document.querySelectorAll<HTMLElement>('main section:not(.hero)')) {
          const parts = section.querySelectorAll<HTMLElement>('[data-rise]');
          if (!parts.length) continue;
          gsap.set(parts, { y: 28, opacity: 0 });
          ScrollTrigger.create({
            trigger: section,
            start: 'top 82%',
            once: true,
            onEnter: () => gsap.to(parts, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08, clearProps: 'transform' }),
          });
        }
      });
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener('load', refresh);
      cleanup = () => { window.removeEventListener('load', refresh); context.revert(); };
    })();
    return () => { cancelled = true; cleanup(); };
  }, []);
  return null;
}
