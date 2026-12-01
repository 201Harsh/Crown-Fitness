'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Pose } from './DumbbellScene';

const DumbbellScene = dynamic(() => import('./DumbbellScene'), { ssr: false });

function canRender3D() {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    probe?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(probe);
  } catch {
    return false;
  }
}

export function Hero() {
  const stage = useRef<HTMLElement>(null);
  const pose = useRef<Pose>({ progress: 0, intro: 0, x: 0, y: 0 });
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setWebgl(!saveData && canRender3D());
  }, []);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { pose.current.intro = 1; return; }

    let cleanup = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      document.documentElement.classList.add('has-motion');
      const context = gsap.context(() => {
        gsap.to(pose.current, { intro: 1, duration: 2.2, ease: 'power3.out', delay: 0.15 });
        gsap.from('.hero-line', { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.08 });
        gsap.from('.hero-rise', { y: 24, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.35 });

        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: element, start: 'top top', end: '+=110%', pin: true, scrub: 0.5, invalidateOnRefresh: true, refreshPriority: 1 },
        })
          .to(pose.current, { progress: 1, duration: 1 }, 0)
          .to('.hero-copy', { y: -60, opacity: 0, duration: 0.28 }, 0)
          .to('.hero-facts', { y: 40, opacity: 0, duration: 0.25 }, 0)
          .fromTo('.hero-coda', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25 }, 0.7);
      }, element);

      const move = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        pose.current.x = (event.clientX / window.innerWidth - 0.5) * 2;
        pose.current.y = (event.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('pointermove', move, { passive: true });
      const refresh = () => ScrollTrigger.refresh();
      refresh();
      document.fonts?.ready.then(refresh);
      cleanup = () => {
        window.removeEventListener('pointermove', move);
        context.revert();
        document.documentElement.classList.remove('has-motion');
      };
    })();
    return () => { cancelled = true; cleanup(); };
  }, []);

  return (
    <section className="hero" id="top" ref={stage} aria-labelledby="hero-title">
      <div className={ready ? 'hero-scene is-ready' : 'hero-scene'} aria-hidden="true">
        {webgl && <DumbbellScene pose={pose} stage={stage} onReady={() => setReady(true)} />}
        {webgl === false && <Image className="hero-fallback" src="/assets/crown-mark.webp" alt="" width={128} height={67} />}
      </div>
      <div className="hero-copy">
        <h1 id="hero-title" className="hero-title">
          <span className="hero-mask"><span className="hero-line">Train like</span></span>
          <span className="hero-mask"><span className="hero-line">royalty</span></span>
        </h1>
        <p className="hero-lead hero-rise">
          A 16,000 sq.&nbsp;ft. gym on the top two floors of H.R. Stone, Anand. Strength, cardio, rooftop training and recovery on one membership.
        </p>
        <div className="hero-actions hero-rise">
          <a className="button button-primary" href="#visit">Book a visit</a>
          <a className="button button-quiet" href="#memberships">See memberships</a>
        </div>
      </div>
      <dl className="hero-facts hero-rise">
        <div><dt>Training space</dt><dd>16,000 sq.&nbsp;ft.</dd></div>
        <div><dt>At H.R. Stone</dt><dd>4th &amp; 5th floor</dd></div>
        <div><dt>Open</dt><dd>Monday to Saturday</dd></div>
      </dl>
      <p className="hero-coda" aria-hidden="true">Two floors. One standard.</p>
    </section>
  );
}
