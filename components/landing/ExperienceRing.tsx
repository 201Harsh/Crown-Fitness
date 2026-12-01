'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { canRender3D } from './Hero';
import type { RingPose } from './RingScene';

const RingScene = dynamic(() => import('./RingScene'), { ssr: false });

// The club's own posters and photographs, alternating so no two neighbours look alike.
const cards = [
  ['/assets/posters/legacy.webp', 'Crown Fitness poster: Your kingdom awaits'],
  ['/assets/campaign-strength.webp', 'Deadlift on the strength floor'],
  ['/assets/posters/training.webp', 'Training styles: Hyrox-style, functional, CrossFit-style, group, yoga and Zumba'],
  ['/assets/campaign-rooftop.webp', 'The rooftop training rig at sunset'],
  ['/assets/posters/facilities.webp', 'Facilities: rooftop, Crown Café, steam room, sauna, lockers and showers'],
  ['/assets/campaign-cardio.webp', 'Treadmills on the cardio floor'],
  ['/assets/posters/coaching.webp', 'Personal training, nutrition guidance and body composition analysis'],
  ['/assets/campaign-recovery.webp', 'The timber sauna'],
  ['/assets/posters/memberships.webp', 'Membership plans from ₹3,599'],
  ['/assets/hero.webp', 'Two members under the gold crown'],
  ['/assets/posters/biggest-gym.webp', 'Anand’s biggest gym, 16,000 sq. ft.'],
  ['/assets/campaign-hero.webp', 'An athlete holding a dumbbell'],
] as const;

export function ExperienceRing() {
  const stage = useRef<HTMLElement>(null);
  const pose = useRef<RingPose>({ progress: 0 });
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => { setWebgl(canRender3D()); }, []);

  useEffect(() => {
    const element = stage.current;
    if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cleanup = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const context = gsap.context(() => {
        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: element, start: 'top top', end: '+=120%', pin: true, scrub: 0.6, invalidateOnRefresh: true, refreshPriority: 1 },
        })
          .to(pose.current, { progress: 1, duration: 1 }, 0);
        // The ring and its title arrive while the section is still scrolling into view, so the screen is never empty.
        gsap.timeline({ scrollTrigger: { trigger: element, start: 'top 90%', end: 'top 15%', scrub: 0.6 } })
          .from('.ring-stage', { scale: 0.8, opacity: 0, ease: 'power2.out' }, 0)
          .from('.ring-centre > *', { y: 40, opacity: 0, stagger: 0.08, ease: 'power2.out' }, 0.1);
      }, element);
      ScrollTrigger.refresh();
      cleanup = () => context.revert();
    })();
    return () => { cancelled = true; cleanup(); };
  }, []);

  return (
    <section className="experience" id="experience" ref={stage} aria-labelledby="experience-title">
      <div className={ready ? 'ring-stage is-ready' : 'ring-stage'} aria-hidden="true">
        {webgl && <RingScene images={cards.map(([src]) => src)} pose={pose} stage={stage} onReady={() => setReady(true)} />}
      </div>
      {webgl === false && (
        <ul className="ring-fallback">
          {cards.slice(0, 6).map(([src, alt]) => <li key={src}><Image src={src} alt={alt} width={240} height={320} /></li>)}
        </ul>
      )}
      <div className="ring-centre">
        <Image src="/assets/crown-mark.webp" alt="" width={72} height={38} />
        <h2 id="experience-title">The Crown experience</h2>
        <p>Six ways to train, a rooftop above Anand, steam and sauna, and coaches who plan the work with you.</p>
      </div>
      <ul className="sr-only">{cards.map(([src, alt]) => <li key={src}>{alt}</li>)}</ul>
    </section>
  );
}
