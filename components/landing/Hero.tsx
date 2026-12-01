'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Pose } from './DumbbellScene';

const DumbbellScene = dynamic(() => import('./DumbbellScene'), { ssr: false });

export function canRender3D() {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    probe?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(probe);
  } catch {
    return false;
  }
}

const chars = (text: string) => [...text].map((char, index) => (
  <span key={index} className="char" aria-hidden="true">{char === ' ' ? ' ' : char}</span>
));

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
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { pose.current.intro = 1; return; }

    let cleanup = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      document.documentElement.classList.add('has-motion');
      const context = gsap.context(() => {
        gsap.to(pose.current, { intro: 1, duration: 2.4, ease: 'power3.out', delay: 0.2 });
        gsap.from('.hero-line-a .char', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.035 });
        gsap.from('.hero-line-b .char', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.035, delay: 0.15 });
        gsap.from('.hero-rise', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, delay: 0.5 });

        // The headline parts, the card shrinks into the page, and the dumbbell turns away.
        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: element, start: 'top top', end: '+=100%', pin: true, scrub: 0.6, invalidateOnRefresh: true, refreshPriority: 2 },
        })
          .to(pose.current, { progress: 1, duration: 1 }, 0)
          .to('.hero-line-a', { xPercent: -30, opacity: 0, duration: 0.6 }, 0)
          .to('.hero-line-b', { xPercent: 30, opacity: 0, duration: 0.6 }, 0)
          .to('.hero-foot', { y: 60, opacity: 0, duration: 0.35 }, 0)
          .to('.hero-card', { scale: 0.9, borderRadius: 56, duration: 1 }, 0);
      }, element);

      const move = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        pose.current.x = (event.clientX / window.innerWidth - 0.5) * 2;
        pose.current.y = (event.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('pointermove', move, { passive: true });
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
      <div className="hero-card">
        <h1 id="hero-title" className="hero-title">
          <span className="sr-only">Train like royalty</span>
          <span className="hero-line hero-line-a" aria-hidden="true">{chars('Train like')}</span>
          <span className="hero-line hero-line-b" aria-hidden="true">{chars('Royalty')}</span>
        </h1>
        <div className={ready ? 'hero-scene is-ready' : 'hero-scene'} aria-hidden="true">
          {webgl && <DumbbellScene pose={pose} stage={stage} onReady={() => setReady(true)} />}
          {webgl === false && <Image className="hero-fallback" src="/assets/crown-mark.webp" alt="" width={128} height={67} />}
        </div>
        <div className="hero-foot">
          <div className="hero-intro hero-rise">
            <p>Anand’s biggest gym. 16,000 sq.&nbsp;ft. of strength, conditioning, rooftop training and recovery on the 4th and 5th floors of H.R. Stone.</p>
            <div className="button-row">
              <a className="button button-primary" href="#visit">Book a visit</a>
              <a className="button button-quiet" href="#memberships">See memberships</a>
            </div>
          </div>
          <a className="scroll-cue hero-rise" href="#experience"><span className="scroll-cue-line" aria-hidden="true" />Scroll</a>
          <div className="hero-badge hero-rise">
            <Image src="/assets/crown-mark.webp" alt="" width={44} height={23} />
            <div><strong>Open Monday to Saturday</strong><span>Near Croma, A.V. Road, Anand</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}
