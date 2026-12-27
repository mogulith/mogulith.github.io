// Puts the page's parts together. The words all work without any of this.
import { mountForms } from './form.js?v=7';
import { mountSample } from './sample.js?v=7';
import { mountStage } from './stage.js?v=7';
import { mountReplay } from './replay.js?v=7';
import { calm, onceSeen } from './cursor.js?v=7';

mountForms();
mountStage(document.getElementById('stage'));
const visit = mountReplay(document.getElementById('replay'), document.getElementById('visit')), sample = document.getElementById('sample');
// When the sample ends, the same frame can show the visitor their own visit so far.
mountSample(sample, () => {
  if (!visit.moved()) return;
  const film = sample.querySelector('.film'), button = document.createElement('button');
  button.type = 'button'; button.className = 'yours'; button.textContent = 'Now watch your own visit';
  button.addEventListener('click', () => { button.remove(); visit.peek(film); });
  film.append(button);
});

/* The header's button steps aside while a form is already on screen. */
const header = document.querySelector('.hd'), shown = new Set();
addEventListener('scroll', () => header.classList.toggle('on', scrollY > 8), { passive: true });
const forms = new IntersectionObserver(l => { l.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)); header.classList.toggle('has-form', shown.size > 0); });
document.querySelectorAll('[data-ask]').forEach(f => forms.observe(f));
// The button goes to whichever form is nearer, and puts you in the box.
document.getElementById('hd-btn').addEventListener('click', e => {
  const far = f => { const r = f.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight / 2); };
  const near = [...document.querySelectorAll('[data-ask]')].sort((a, b) => far(a) - far(b))[0];
  if (near) { e.preventDefault(); if (near.id) visit.open(); near.scrollIntoView({ block: 'center' }); near.querySelector('input').focus({ preventScroll: true }); }
});

/* Claude's list: the lines that matter light up once it's on screen */
const list = document.getElementById('list');
onceSeen(list, .5, () => list.classList.add('seen'));

/* The job: five people meet the old screen, I change it, five new people meet the new one */
const panel = document.getElementById('panel'), steps = [...document.querySelectorAll('#three li')], GOT_THROUGH = [[0, 1], [1, 1], [0, 1], [0, 0], [1, 1]], HOLD = { 1: 3400, 2: 1900 };
const person = '<svg class="who-svg" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.6"/><path d="M3.5 21c.6-4.7 4-7.200 8.500-7.200s7.900 2.500 8.500 7.200z"/></svg>';
const arrow = '<svg><use href="#arrow"/></svg>', tick = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><path d="m7 12.500 3.500 3.500L17 8.500"/></svg>';
panel.querySelector('.rows').innerHTML = GOT_THROUGH.map((row, i) => `<div class="row">${row.map((yes, n) => `<div class="${n ? 'b' : 'a'}${yes ? ' through' : ''}" style="--i:${i}">${person}<i></i><u>${yes ? tick : arrow}</u></div>`).join('')}</div>`).join('');
let turn;
function step(n, go) {
  clearTimeout(turn); panel.dataset.now = n;
  steps.forEach((li, i) => { li.classList.toggle('on', i + 1 === n); li.classList.toggle('was-on', i + 1 < n); li.style.setProperty('--for', (go && HOLD[n] || 400) + 'ms'); });
  if (go && n < 3) turn = setTimeout(() => step(n + 1, true), HOLD[n]);
}
if (calm) step(3); else { step(0); onceSeen(panel, .55, () => step(1, true)); }
steps.forEach((li, i) => li.querySelector('button').addEventListener('click', () => { panel.classList.add('snap'); step(i); panel.offsetWidth; panel.classList.remove('snap'); step(i + 1); })); // from the start of that step
