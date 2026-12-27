// Puts the page's parts together. The words all work without any of this.
import { mountForms } from './form.js?v=11';
import { mountSample } from './sample.js?v=11';
import { mountStage } from './stage.js?v=11';
import { mountReplay } from './replay.js?v=11';
import { calm, onceSeen } from './cursor.js?v=11';

mountForms();
mountStage(document.getElementById('stage'));
const openReplay = mountReplay(document.getElementById('replay')), sample = document.getElementById('sample');

// Every way to the box puts you in it. The header's button and the link in the paid job go to whichever box is nearer.
function toBox(box) {
  if (box.id) openReplay();
  box.scrollIntoView({ block: 'center' }); box.querySelector('input').focus({ preventScroll: true });
}
document.querySelectorAll('a[href="#end-form"]').forEach(a => a.addEventListener('click', e => {
  const far = f => { const r = f.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight / 2); };
  const near = [...document.querySelectorAll('[data-ask]')].sort((a, b) => far(a) - far(b))[0];
  if (near) { e.preventDefault(); toBox(near); }
}));
mountSample(sample, () => {
  const box = document.querySelector('.hero [data-ask]'), button = document.createElement('button');
  if (!box) return;
  button.type = 'button'; button.className = 'yours'; button.textContent = 'Now let me try yours';
  button.addEventListener('click', () => { button.remove(); toBox(box); });
  sample.querySelector('.play').after(button);
});

/* The header's button steps aside while a form is already on screen. */
const header = document.querySelector('.hd'), shown = new Set();
addEventListener('scroll', () => header.classList.toggle('on', scrollY > 8), { passive: true });
const forms = new IntersectionObserver(l => { l.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)); header.classList.toggle('has-form', shown.size > 0); });
document.querySelectorAll('[data-ask]').forEach(f => forms.observe(f));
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
  steps.forEach((li, i) => { li.classList.toggle('on', i + 1 === n); li.querySelector('button').setAttribute('aria-pressed', i + 1 === n); li.classList.toggle('was-on', i + 1 < n); li.style.setProperty('--for', (go && HOLD[n] || 400) + 'ms'); });
  if (go && n < 3) turn = setTimeout(() => step(n + 1, true), HOLD[n]);
}
if (calm) step(3); else { step(0); onceSeen(panel, Math.min(.6, innerHeight * .6 / panel.offsetHeight), () => step(1, true)); }
const from = (n, go) => { panel.classList.add('snap'); step(n - 1); panel.offsetWidth; panel.classList.remove('snap'); step(n, go); }; // from the start of that step
steps.forEach((li, i) => li.querySelector('button').addEventListener('click', () => from(i + 1)));
document.getElementById('panel-again').addEventListener('click', () => from(1, !calm));
