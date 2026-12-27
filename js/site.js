// Puts the page's parts together. The words all work without any of this.
import { mountForms } from './form.js?v=5';
import { mountSample } from './sample.js?v=5';
import { mountStage } from './stage.js?v=5';
import { mountReplay } from './replay.js?v=5';
import { onceSeen } from './cursor.js?v=5';

mountForms();
mountSample(document.getElementById('sample'));
mountStage(document.getElementById('stage'));
const openReplay = mountReplay(document.getElementById('replay'), document.getElementById('visit'));

/* The header's button steps aside while a form is already on screen. */
const header = document.querySelector('.hd'), shown = new Set();
addEventListener('scroll', () => header.classList.toggle('on', scrollY > 8), { passive: true });
const forms = new IntersectionObserver(l => { l.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)); header.classList.toggle('has-form', shown.size > 0); });
document.querySelectorAll('[data-ask]').forEach(f => forms.observe(f));
// The button goes to whichever form is nearer, and puts you in the box.
document.getElementById('hd-btn').addEventListener('click', e => {
  const far = f => { const r = f.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight / 2); };
  const near = [...document.querySelectorAll('[data-ask]')].sort((a, b) => far(a) - far(b))[0];
  if (near) { e.preventDefault(); if (near.id) openReplay(); near.scrollIntoView({ block: 'center' }); near.querySelector('input').focus({ preventScroll: true }); }
});

/* Claude's list: the lines that matter light up once it's on screen */
const list = document.getElementById('list');
onceSeen(list, .5, () => list.classList.add('seen'));

/* The job: five people before the fix, five new ones after */
const RUNS = { a: [.52, .3, .52, .52, 1], b: [1, 1, .3, 1, 1] };
const body = '<svg class="who-svg" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.6"/><path d="M3.5 21c.6-4.7 4-7.200 8.500-7.200s7.900 2.500 8.500 7.200z"/></svg>';
const arrow = '<svg><use href="#arrow"/></svg>', tick = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><path d="m7 12.500 3.500 3.500L17 8.500"/></svg>';
document.querySelectorAll('[data-run]').forEach(pic => {
  const runs = RUNS[pic.dataset.run], through = runs.filter(n => n === 1).length;
  pic.classList.add(pic.dataset.run);
  pic.innerHTML = `<div class="runs" role="img" aria-label="${through} of five people got through.">${runs.map((to, i) => `<div class="run${to === 1 ? ' through' : ''}" style="--to:${to};--i:${i}">${body}<i></i><u>${to === 1 ? tick : arrow}</u></div>`).join('')}</div><p class="tally"><b>${through} of 5</b>got through<span>Invented<em> example</em></span></p>`;
});
const three = document.getElementById('three');
onceSeen(three, .3, () => three.classList.add('seen'));
