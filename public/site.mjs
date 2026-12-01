import { request } from './shared.mjs';

const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');
const form = document.querySelector('#enquiry');
const feedback = document.querySelector('#form-feedback');
const mode = document.querySelector('#enquiry-mode');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));

document.addEventListener('click', (event) => {
  if (event.target.closest('#site-nav a')) setMenu(false);
  else if (nav.classList.contains('is-open') && !event.target.closest('.nav-pill')) setMenu(false);
  const link = event.target.closest('[data-interest]');
  if (link) form.elements.interest.value = link.dataset.interest;
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    toggle.focus();
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = form.querySelector('button[type=submit]');
  submit.disabled = true;
  feedback.textContent = 'Sending your request…';
  feedback.dataset.status = '';
  try {
    const result = await request('/api/enquiry', {
      name: form.elements.name.value,
      phone: form.elements.phone.value,
      interest: form.elements.interest.value,
      contact: form.elements.contact.checked,
    });
    form.reset();
    feedback.textContent = result.demo
      ? 'Request sent. You can review it under Enquiries in the staff portal.'
      : 'Request sent. The Crown Fitness team will call you to arrange your visit.';
    feedback.dataset.status = 'success';
  } catch (error) {
    feedback.textContent = error.message;
    feedback.dataset.status = 'error';
  } finally {
    submit.disabled = false;
  }
});

request('/api/demo').then(({ demo }) => {
  if (demo) mode.textContent = 'Demo form. Use a sample mobile number.';
}).catch(() => {});

document.querySelector('#year').textContent = new Date().getFullYear();

// Highlight today in the opening-days card (club time is IST).
const day = Number(new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Asia/Kolkata' })
  .formatToParts(new Date()).find((part) => part.type === 'weekday').value
  .replace(/Sun|Mon|Tue|Wed|Thu|Fri|Sat/, (name) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name)));
const todayCell = document.querySelector(`.week [data-day="${day}"]`);
if (todayCell) {
  todayCell.classList.add('is-today');
  todayCell.setAttribute('aria-current', 'date');
  document.querySelector('#today-note').textContent = day === 0
    ? 'Closed today. See you Monday.'
    : 'Open today. Monday to Saturday.';
}

const motionPreference = matchMedia('(prefers-reduced-motion: no-preference)');
function enableMotion() {
  if (!motionPreference.matches) return;
  motionPreference.removeEventListener('change', enableMotion);
  import('/experience/motion.js').catch((error) => console.warn('Crown Fitness motion:', error));
}
motionPreference.addEventListener('change', enableMotion);
enableMotion();
