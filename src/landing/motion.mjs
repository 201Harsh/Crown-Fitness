import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const html = document.documentElement;
const formatNumber = new Intl.NumberFormat('en-IN');

// ---------- Text splitting (done once, survives matchMedia reverts) ----------
function splitChars(element) {
  if (element.dataset.splitDone) return $$('.char', element);
  const text = element.textContent;
  element.textContent = '';
  const label = document.createElement('span');
  label.className = 'sr-only';
  label.textContent = text;
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  for (const character of text) {
    const span = document.createElement('span');
    span.className = 'char';
    span.textContent = character === ' ' ? ' ' : character;
    visual.append(span);
  }
  element.append(label, visual);
  element.dataset.splitDone = 'true';
  return $$('.char', element);
}

function splitWords(element) {
  if (element.dataset.splitDone) return $$('.word', element);
  const words = element.textContent.trim().split(/\s+/);
  element.textContent = '';
  words.forEach((word, index) => {
    const span = document.createElement('span');
    span.className = 'word';
    span.textContent = word;
    element.append(span);
    if (index < words.length - 1) element.append(' ');
  });
  element.dataset.splitDone = 'true';
  return $$('.word', element);
}

const heroChars = splitChars($('.hero-line-a [data-split]'));
const manifestoWords = splitWords($('[data-words]'));
const footerChars = splitChars($('[data-footer-word]'));

// Duplicate the marquee once so the loop is seamless.
const marquee = $('[data-marquee]');
if (!marquee.dataset.cloned) {
  marquee.append(...[...marquee.children].map((node) => node.cloneNode(true)));
  marquee.dataset.cloned = 'true';
}

// ---------- 3D scene ----------
function scheduleScene(target, onMount, signal) {
  if (navigator.connection?.saveData) return;
  const start = async () => {
    if (signal.aborted) return;
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) { html.classList.add('no-webgl'); return; }
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      const { mountScene } = await import('./scene.jsx');
      if (!signal.aborted) onMount(mountScene(target));
    } catch {
      html.classList.add('no-webgl');
    }
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 900 });
  else window.setTimeout(start, 120);
}

// ---------- Cursor ----------
function customCursor(signal) {
  const cursor = $('.cursor');
  const dot = $('.cursor-dot', cursor);
  const ring = $('.cursor-ring', cursor);
  const dotX = gsap.quickTo(dot, 'x', { duration: .08, ease: 'power3.out' });
  const dotY = gsap.quickTo(dot, 'y', { duration: .08, ease: 'power3.out' });
  const ringX = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3.out' });
  const ringY = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3.out' });
  let visible = false;
  gsap.set(cursor, { opacity: 0 });
  cursor.hidden = false;
  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    if (!visible) {
      gsap.set([dot, ring], { x: event.clientX, y: event.clientY });
      gsap.to(cursor, { opacity: 1, duration: .3 });
      visible = true;
    }
    dotX(event.clientX); dotY(event.clientY);
    ringX(event.clientX); ringY(event.clientY);
    const interactive = event.target.closest('a, button, summary, select, input, label, [data-tilt]');
    cursor.classList.toggle('is-link', Boolean(interactive));
  }, { passive: true, signal });
  html.addEventListener('pointerleave', () => {
    visible = false;
    gsap.to(cursor, { opacity: 0, duration: .2 });
  }, { signal });
  return () => { cursor.hidden = true; cursor.classList.remove('is-link'); };
}

// ---------- Magnetic buttons ----------
function magnetic(signal) {
  for (const button of $$('[data-magnetic]')) {
    const x = gsap.quickTo(button, 'x', { duration: .5, ease: 'power3.out' });
    const y = gsap.quickTo(button, 'y', { duration: .5, ease: 'power3.out' });
    button.addEventListener('pointermove', (event) => {
      const box = button.getBoundingClientRect();
      x((event.clientX - box.left - box.width / 2) * .28);
      y((event.clientY - box.top - box.height / 2) * .4);
    }, { signal });
    button.addEventListener('pointerleave', () => {
      gsap.to(button, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1, .4)' });
    }, { signal });
  }
}

// ---------- Tilt + spotlight cards ----------
function tiltCards(signal) {
  for (const card of $$('[data-tilt]')) {
    const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3.out' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3.out' });
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width;
      const py = (event.clientY - box.top) / box.height;
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
      rx((.5 - py) * 7);
      ry((px - .5) * 7);
    }, { signal });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); }, { signal });
  }
  for (const plan of $$('[data-spotlight]')) {
    plan.addEventListener('pointermove', (event) => {
      const box = plan.getBoundingClientRect();
      plan.style.setProperty('--mx', `${event.clientX - box.left}px`);
      plan.style.setProperty('--my', `${event.clientY - box.top}px`);
    }, { signal });
  }
}

function countUp(element, delay = 0) {
  const target = Number(element.dataset.count);
  const state = { value: 0 };
  element.textContent = '0';
  return gsap.to(state, {
    value: target, duration: 2, delay, ease: 'expo.out',
    onUpdate: () => { element.textContent = formatNumber.format(Math.round(state.value)); },
  });
}

// ---------- The landing page choreography ----------
function animateLanding({ conditions }) {
  const { desktop, wide, pointer } = conditions;
  const events = new AbortController();
  const { signal } = events;
  const cleanups = [];
  html.classList.add('motion-ready');

  // Smooth scrolling for mouse and trackpad users.
  let smoother;
  if (pointer && desktop) {
    smoother = ScrollSmoother.create({ wrapper: '#smooth-wrapper', content: '#smooth-content', smooth: 1.05, effects: false });
    html.classList.add('has-smoother');
  }

  // In-page links go through the smoother so pinned sections land correctly.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    if (smoother) smoother.scrollTo(target, true, 'top top');
    else target.scrollIntoView({ behavior: 'smooth' });
    history.replaceState(null, '', link.getAttribute('href'));
  }, { signal });

  // Navigation: hide on the way down, return on the way up, mark the section in view.
  const nav = $('[data-nav]');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate(self) {
      const y = self.scroll();
      nav.classList.toggle('is-scrolled', y > 40);
      const menuOpen = $('#site-nav').classList.contains('is-open');
      nav.classList.toggle('is-hidden', self.direction === 1 && y > window.innerHeight * .9 && !menuOpen);
    },
  });
  for (const link of $$('#site-nav a[href^="#"]')) {
    const section = $(link.getAttribute('href'));
    if (!section) continue;
    ScrollTrigger.create({
      trigger: section, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => link.classList.toggle('is-active', self.isActive),
    });
  }
  cleanups.push(() => nav.classList.remove('is-hidden', 'is-scrolled'));

  // ----- Hero -----
  const hero = $('.hero');
  const pose = { progress: 0, x: 0, y: 0, intro: 0 };
  let artwork;
  const sync = () => artwork?.update(pose);
  scheduleScene($('.hero-scene'), (mounted) => { artwork = mounted; sync(); }, signal);

  const freshLoad = window.scrollY < 40 && !window.location.hash;
  if (freshLoad) {
    const introDelay = Math.max(.1, 1.55 - performance.now() / 1000);
    gsap.timeline({ delay: introDelay, defaults: { ease: 'expo.out' } })
      .from(heroChars, { yPercent: 115, rotate: 8, duration: 1.3, stagger: .04 })
      .from('.hero-line-b > span', { yPercent: 115, duration: 1.4 }, '<.18')
      .to(pose, { intro: 1, duration: 2.4, ease: 'power3.out', onUpdate: sync }, '<')
      .from('.hero-glow', { opacity: 0, scale: .7, duration: 2 }, '<')
      .from('.nav-pill', { y: -90, opacity: 0, duration: 1.2 }, '<.2')
      .from('.hero-intro > *, .scroll-cue, .hero-card', { y: 40, opacity: 0, duration: 1.1, stagger: .09 }, '<.15');
  } else {
    pose.intro = 1;
  }

  if (pointer) {
    const moveX = gsap.quickTo(pose, 'x', { duration: .8, ease: 'power3.out', onUpdate: sync });
    const moveY = gsap.quickTo(pose, 'y', { duration: .8, ease: 'power3.out', onUpdate: sync });
    window.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      moveX((event.clientX / window.innerWidth - .5) * 2);
      moveY((event.clientY / window.innerHeight - .5) * 2);
    }, { passive: true, signal });
  }

  const portal = $('.hero-portal');
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: hero, start: 'top top',
      end: () => `+=${window.innerHeight * (desktop ? 1.9 : 1.4)}`,
      pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
    },
  })
    .to(pose, { progress: 1, duration: 1, onUpdate: sync }, 0)
    .to('.hero-line-a', { xPercent: -38, opacity: 0, duration: .55 }, 0)
    .to('.hero-line-b', { xPercent: 38, opacity: 0, duration: .55 }, 0)
    .to('.hero-foot', { y: 70, opacity: 0, duration: .25 }, 0)
    .to('.hero-bg', { scale: 1.2, opacity: .25, duration: 1 }, 0)
    .fromTo(portal, { clipPath: 'inset(50% 50% 50% 50% round 40px)' }, { clipPath: 'inset(38% 34% 38% 34% round 40px)', duration: .12 }, .3)
    .to(portal, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: .43, ease: 'power2.inOut' }, .42)
    .fromTo('.hero-portal img', { scale: 1.45 }, { scale: 1, duration: .7 }, .3)
    .to('.hero-scene', { opacity: 0, duration: .15 }, .7)
    .from('.hero-portal-copy span', { yPercent: 80, opacity: 0, stagger: .06, duration: .18, ease: 'power2.out' }, .78);
  cleanups.push(() => gsap.set(portal, { clearProps: 'clipPath' }));

  // ----- Manifesto -----
  gsap.to(manifestoWords, {
    opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '[data-words]', start: 'top 82%', end: 'bottom 50%', scrub: .6 },
  });
  gsap.from('.manifesto-crown', {
    scale: .4, rotate: -20, opacity: 0, ease: 'back.out(2)', duration: 1,
    scrollTrigger: { trigger: '.manifesto', start: 'top 75%', once: true },
  });

  // ----- Generic reveals -----
  for (const element of $$('[data-reveal]')) {
    gsap.from(element, {
      y: 60, opacity: 0, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: element, start: 'top 90%', once: true },
    });
  }

  for (const counter of $$('[data-count]')) counter.textContent = '0';

  // ----- Bento -----
  const cards = $$('.bento .card');
  gsap.set(cards, { y: 90, opacity: 0, rotationX: -10, transformPerspective: 1200 });
  ScrollTrigger.batch(cards, {
    start: 'top 92%', once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, rotationX: 0, duration: 1.3, stagger: .1, ease: 'expo.out', overwrite: 'auto' }),
  });
  for (const media of $$('[data-parallax]')) {
    gsap.fromTo(media, { yPercent: -7 }, {
      yPercent: 7, ease: 'none',
      scrollTrigger: { trigger: media.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
  const area = $('.b-area');
  gsap.fromTo($$('.area-plan :is(path, rect, circle)'), { strokeDashoffset: 600 }, {
    strokeDashoffset: 0, duration: 2.4, stagger: .12, ease: 'power2.inOut',
    scrollTrigger: { trigger: area, start: 'top 85%', once: true },
  });
  ScrollTrigger.create({
    trigger: area, start: 'top 85%', once: true,
    onEnter: () => countUp($('.stat-num', area), .2),
  });
  gsap.fromTo('.ring-fill', { strokeDashoffset: 100 }, {
    strokeDashoffset: 28, duration: 2.2, ease: 'expo.out',
    scrollTrigger: { trigger: '.b-nutrition', start: 'top 85%', once: true },
  });
  gsap.from('.week li', {
    scale: .4, opacity: 0, duration: .8, stagger: .06, ease: 'back.out(2.2)',
    scrollTrigger: { trigger: '.b-days', start: 'top 85%', once: true },
  });

  // ----- Marquee, nudged by scroll speed -----
  const loop = gsap.to(marquee, { xPercent: -50, ease: 'none', duration: 38, repeat: -1 });
  let direction = 1;
  ScrollTrigger.create({
    trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onUpdate(self) {
      direction = self.direction;
      const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 260, 6);
      gsap.timeline({ overwrite: true })
        .to(loop, { timeScale: boost * direction, duration: .2 })
        .to(loop, { timeScale: direction, duration: 1.2 }, '+=.1');
    },
  });

  // ----- Horizontal tour -----
  const tour = $('.tour');
  const track = $('[data-tour-track]');
  if (desktop) {
    tour.classList.add('is-pinned');
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const slide = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: '.tour-pin', start: 'top top', end: () => `+=${distance()}`,
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
      },
    });
    gsap.fromTo('[data-tour-bar]', { scaleX: .08 }, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.tour-pin', start: 'top top', end: () => `+=${distance()}`, scrub: true, invalidateOnRefresh: true },
    });
    for (const panel of $$('.tour-panel')) {
      gsap.fromTo($('[data-tour-img]', panel), { xPercent: -14 }, {
        xPercent: 0, ease: 'none',
        scrollTrigger: { trigger: panel, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.from($('.tour-caption', panel), {
        y: 50, opacity: 0, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: panel, containerAnimation: slide, start: 'left 65%', toggleActions: 'play none none reverse' },
      });
    }
    cleanups.push(() => tour.classList.remove('is-pinned'));
  }

  // ----- Statement image -----
  gsap.fromTo('[data-statement]', { clipPath: 'inset(10% 16% 10% 16% round 48px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 32px)', ease: 'none',
    scrollTrigger: { trigger: '.statement', start: 'top 85%', end: 'center 55%', scrub: true },
  });
  gsap.fromTo('[data-statement] img', { scale: 1.35 }, {
    scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  cleanups.push(() => gsap.set('[data-statement]', { clearProps: 'clipPath' }));

  // ----- Coaching stack -----
  const stack = $$('[data-stack]');
  if (wide) {
    const topFor = (index) => 120 + index * 26;
    const last = stack.at(-1);
    const endAt = `top ${topFor(stack.length - 1)}px`;
    ScrollTrigger.create({
      trigger: '.coaching-intro', start: 'top 120px', endTrigger: last, end: endAt,
      pin: true, pinSpacing: false,
    });
    stack.forEach((card, index) => {
      if (index === stack.length - 1) return;
      ScrollTrigger.create({ trigger: card, start: `top ${topFor(index)}px`, endTrigger: last, end: endAt, pin: true, pinSpacing: false });
      gsap.to(card, {
        scale: 1 - (stack.length - 1 - index) * .045, filter: 'brightness(.55)', ease: 'none',
        scrollTrigger: { trigger: stack[index + 1], start: 'top bottom', endTrigger: last, end: endAt, scrub: true },
      });
    });
  } else {
    for (const card of stack) {
      gsap.from(card, { y: 70, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 90%', once: true } });
    }
  }

  // ----- Memberships -----
  const plans = $$('.plan');
  gsap.set(plans, { y: 80, opacity: 0 });
  ScrollTrigger.batch(plans, {
    start: 'top 90%', once: true,
    onEnter: (batch) => {
      gsap.to(batch, { y: 0, opacity: 1, duration: 1.2, stagger: .1, ease: 'expo.out', overwrite: 'auto', clearProps: 'transform' });
      batch.forEach((plan, index) => countUp($('[data-count]', plan), .15 + index * .1));
    },
  });

  // ----- FAQ -----
  gsap.from('.faq-item', {
    y: 40, opacity: 0, duration: 1, stagger: .08, ease: 'expo.out',
    scrollTrigger: { trigger: '.faq-list', start: 'top 85%', once: true },
  });

  // ----- Visit -----
  gsap.fromTo('[data-visit-img]', { yPercent: -8 }, {
    yPercent: 8, ease: 'none',
    scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.from('.detail', {
    x: -40, opacity: 0, duration: 1, stagger: .1, ease: 'expo.out',
    scrollTrigger: { trigger: '.visit-details', start: 'top 88%', once: true },
  });

  // ----- Footer -----
  gsap.from(footerChars, {
    yPercent: 100, ease: 'none', stagger: .08,
    scrollTrigger: { trigger: '.footer', start: 'top 85%', end: 'bottom bottom', scrub: 1 },
  });

  // ----- Pointer extras -----
  if (pointer) {
    cleanups.push(customCursor(signal));
    magnetic(signal);
    tiltCards(signal);
  }

  const refresh = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(refresh);
  window.addEventListener('load', refresh, { once: true, signal });

  return () => {
    events.abort();
    cleanups.forEach((cleanup) => cleanup?.());
    artwork?.dispose();
    smoother?.kill();
    html.classList.remove('motion-ready', 'has-smoother');
  };
}

const media = gsap.matchMedia();
media.add({
  allowMotion: '(prefers-reduced-motion: no-preference)',
  desktop: '(min-width: 701px)',
  wide: '(min-width: 901px)',
  pointer: '(hover: hover) and (pointer: fine)',
}, (context) => {
  if (context.conditions.allowMotion) return animateLanding(context);
});
