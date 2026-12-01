'use client';

import { useEffect } from 'react';

const format = new Intl.NumberFormat('en-IN');

/**
 * Scroll choreography for everything below the hero and the ring.
 * Content is only hidden by this script, so the page reads fully without JavaScript or with reduced motion.
 */
export function Motion() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cleanup = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const events = new AbortController();
      const media = gsap.matchMedia();
      const $$ = <T extends Element = HTMLElement>(selector: string) => gsap.utils.toArray<T>(selector);

      media.add({ wide: '(min-width: 1000px)', desktop: '(min-width: 760px)', pointer: '(hover: hover) and (pointer: fine)' }, (context) => {
        const { wide, desktop, pointer } = context.conditions as { wide: boolean; desktop: boolean; pointer: boolean };

        // The statement lights up word by word as you read down.
        gsap.to('.manifesto-text .word', {
          opacity: 1, stagger: 0.1, ease: 'none',
          scrollTrigger: { trigger: '.manifesto-text', start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
        });

        // Headings and their sentences rise in once.
        for (const element of $$('[data-reveal]')) {
          gsap.from(element, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: element, start: 'top 90%', once: true } });
        }

        // Bento tiles arrive in a wave; photographs drift inside their frames.
        const tiles = $$('[data-tile]');
        gsap.set(tiles, { y: 70, opacity: 0 });
        ScrollTrigger.batch(tiles, {
          start: 'top 92%', once: true,
          onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: 'expo.out', overwrite: 'auto' }),
        });
        for (const media of $$('[data-parallax]')) {
          gsap.fromTo(media, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: media.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
        }

        // Numbers count up when they come into view.
        for (const counter of $$('[data-count]')) {
          const target = Number(counter.dataset.count);
          const money = counter.closest('.plan-price') !== null;
          const state = { value: 0 };
          ScrollTrigger.create({
            trigger: counter, start: 'top 90%', once: true,
            onEnter: () => gsap.to(state, {
              value: target, duration: 1.8, ease: 'expo.out',
              onUpdate: () => { counter.textContent = `${money ? '₹' : ''}${format.format(Math.round(state.value))}`; },
            }),
          });
        }

        // The marquee speeds up with the scroll, in its direction.
        const marquee = document.querySelector('[data-marquee]');
        if (marquee) {
          const loop = gsap.to(marquee, { xPercent: -50, ease: 'none', duration: 40, repeat: -1 });
          ScrollTrigger.create({
            trigger: '.marquee', start: 'top bottom', end: 'bottom top',
            onUpdate(self) {
              const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 300, 5);
              gsap.timeline({ overwrite: true }).to(loop, { timeScale: boost * self.direction, duration: 0.2 }).to(loop, { timeScale: self.direction, duration: 1.2 }, '+=0.1');
            },
          });
        }

        // The tour slides sideways while the section is held in place.
        const track = document.querySelector<HTMLElement>('[data-tour-track]');
        if (desktop && track) {
          document.querySelector('.tour')?.classList.add('is-pinned');
          const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
          const slide = gsap.to(track, {
            x: () => -distance(), ease: 'none',
            scrollTrigger: { trigger: '.tour-pin', start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
          });
          gsap.fromTo('[data-tour-bar]', { scaleX: 0.1 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.tour-pin', start: 'top top', end: () => `+=${distance()}`, scrub: true, invalidateOnRefresh: true } });
          for (const panel of $$('.tour-panel')) {
            const image = panel.querySelector('img');
            if (image) gsap.fromTo(image, { xPercent: -10, scale: 1.15 }, { xPercent: 0, scale: 1.15, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } });
          }
        }

        // Coaching cards stack on top of each other; the ones underneath shrink and dim.
        const cards = $$('[data-stack]');
        if (wide && cards.length) {
          const top = (index: number) => 120 + index * 24;
          const last = cards[cards.length - 1];
          const end = `top ${top(cards.length - 1)}px`;
          ScrollTrigger.create({ trigger: '.coaching-intro', start: 'top 120px', endTrigger: last, end, pin: true, pinSpacing: false });
          cards.forEach((card, index) => {
            if (index === cards.length - 1) return;
            ScrollTrigger.create({ trigger: card, start: `top ${top(index)}px`, endTrigger: last, end, pin: true, pinSpacing: false });
            gsap.to(card, { scale: 1 - (cards.length - 1 - index) * 0.04, filter: 'brightness(0.7)', ease: 'none', scrollTrigger: { trigger: cards[index + 1], start: 'top bottom', endTrigger: last, end, scrub: true } });
          });
        } else {
          for (const card of cards) gsap.from(card, { y: 60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 90%', once: true } });
        }

        // Plans rise in together.
        gsap.from('[data-plan-card]', { y: 80, opacity: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.plans', start: 'top 85%', once: true } });

        // The footer name rises letter by letter.
        gsap.from('.footer-mark .char', { yPercent: 100, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.site-footer', start: 'top 85%', end: 'bottom bottom', scrub: 1 } });

        // A soft light follows the pointer across tiles and plans.
        if (pointer) {
          for (const card of $$('[data-tile], [data-plan-card]')) {
            card.addEventListener('pointermove', (event) => {
              const box = card.getBoundingClientRect();
              card.style.setProperty('--mx', `${event.clientX - box.left}px`);
              card.style.setProperty('--my', `${event.clientY - box.top}px`);
            }, { signal: events.signal });
          }
        }

        return () => document.querySelector('.tour')?.classList.remove('is-pinned');
      });

      // The hero and ring pins are created by their own components; put every trigger in page order once all exist.
      const settle = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
      const timer = window.setTimeout(settle, 400);
      window.addEventListener('load', settle, { signal: events.signal });
      document.fonts?.ready.then(settle);
      cleanup = () => { window.clearTimeout(timer); events.abort(); media.revert(); };
    })();
    return () => { cancelled = true; cleanup(); };
  }, []);
  return null;
}
