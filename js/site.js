// Puts the page's parts together. The words all work without any of this.
import { mountForms } from './form.js?v=4';
import { mountSample } from './sample.js?v=4';
import { mountStage } from './stage.js?v=4';
import { mountReplay } from './replay.js?v=4';
import { onceSeen } from './cursor.js?v=4';

mountForms();
mountSample(document.getElementById('sample'));
mountStage(document.getElementById('stage'));
mountReplay(document.getElementById('replay'));

/* The header's button steps aside while a form is already on screen. */
const header = document.querySelector('.hd'), shown = new Set();
addEventListener('scroll', () => header.classList.toggle('on', scrollY > 8), { passive: true });
const forms = new IntersectionObserver(l => { l.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)); header.classList.toggle('has-form', shown.size > 0); });
document.querySelectorAll('[data-ask],.done').forEach(f => forms.observe(f));
// On a phone the first form sits under the sample, so the button goes to whichever form is nearer.
document.getElementById('hd-btn').addEventListener('click', e => { const first = document.querySelector('.hero [data-ask]'); if (first && scrollY < first.offsetTop) { e.preventDefault(); first.scrollIntoView({ block: 'center' }); } });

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
  pic.innerHTML = `<div class="runs" role="img" aria-label="${through} of five people got through.">${runs.map((to, i) => `<div class="run${to === 1 ? ' through' : ''}" style="--to:${to};--i:${i}">${body}<i></i><u>${to === 1 ? tick : arrow}</u></div>`).join('')}</div><p class="tally"><b>${through} of 5</b>got through</p>`;
});
const three = document.getElementById('three');
onceSeen(three, .3, () => three.classList.add('seen'));
