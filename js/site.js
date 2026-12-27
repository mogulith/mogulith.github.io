// Puts the page's parts together. The words all work without any of this.
import { mountForms } from './form.js';
import { mountSample } from './sample.js';
import { mountStage } from './stage.js';
import { mountReplay } from './replay.js';
import { cursor, calm, wait, onceSeen } from './cursor.js';

mountForms();
mountSample(document.getElementById('sample'));
mountStage(document.getElementById('stage'));
mountReplay(document.getElementById('replay'));

/* The header's button steps aside while a form is already on screen. */
const header = document.querySelector('.hd'), shown = new Set();
addEventListener('scroll', () => header.classList.toggle('on', scrollY > 8), { passive: true });
const forms = new IntersectionObserver(l => { l.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)); header.classList.toggle('has-form', shown.size > 0); });
document.querySelectorAll('.hero-words,.end-words').forEach(f => forms.observe(f));

/* The list Claude might give you, and the one line that matters */
const list = document.getElementById('list'), hand = cursor(list.querySelector('.cur')), right = list.querySelector('[data-pick]');
const at = li => [li.offsetLeft + Math.min(li.offsetWidth * .62, 250), li.offsetTop + li.offsetHeight * .55];
onceSeen(list, .6, async () => {
  const lines = [...list.querySelectorAll('li')];
  if (!calm) {
    hand.jump(list.clientWidth * .85, list.clientHeight * .9); list.classList.add('looking');
    for (const n of [1, 9, 3]) { await hand.to(...at(lines[n]), 520); await wait(260); }
  }
  await hand.to(...at(right), 620); hand.press();
  list.classList.add('found'); hand.say('This one. Three of the five stopped here.');
});

/* The job, as one chart that changes with the step */
const STEPS = ['Sign up', 'Look around', 'Upload a file', 'First result'], stops = [[2, 1, 2, 2, 3], [3, 3, 1, 3, 3]];
const chart = document.getElementById('chart'), inside = chart.querySelector('.chart-in'), steps = [...document.querySelectorAll('#steps li')];
const person = n => `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.600"/><path d="M3.500 21c.6-4.700 4-7.200 8.500-7.200s7.900 2.500 8.500 7.200z"/></svg><span>${n}</span>`;
inside.innerHTML = `<div class="cols">${STEPS.map((s, i) => `<span data-c="${i}">${i === 2 ? '<s>Upload a file</s><em>Try our file</em>' : s}</span>`).join('')}</div>`
  + `<div class="lane"><div><svg viewBox="0 0 24 24"><path d="M6 2.500h8l5 5V21.500H6z"/><path d="M14 2.500v5h5M9.500 12.500h6M9.500 16h6"/></svg>sample.csv<b>Open it</b></div></div><div class="rows">${[0, 1, 2, 3, 4].map(i => `<div class="row" style="--a:${stops[0][i]};--b:${stops[1][i]};--i:${i}"><b><span class="p1">${person(i + 1)}</span><span class="p2">${person(i + 6)}</span></b><i></i><svg class="tip"><use href="#arrow"/></svg><svg class="tick" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><path d="m7 12.500 3.500 3.500L17 8.500"/></svg></div>`).join('')}</div><p class="say"></p>`;
const SAY = ['“Which file does it want?”', '3 of 5 stopped here', 'Now there’s nothing to upload', '4 of 5 got a result'];
let step = 0, auto = !calm;
function go(n) {
  step = n; chart.dataset.step = n; inside.querySelector('.say').textContent = SAY[n];
  steps.forEach((s, i) => { s.classList.toggle('on', i === n); s.firstElementChild.setAttribute('aria-pressed', i === n); });
}
steps.forEach((s, i) => s.firstElementChild.addEventListener('click', () => { auto = false; go(i); }));
go(0);
onceSeen(chart, .6, async () => { for (let n = 1; auto && n < 4; n++) { await wait(n === 1 ? 2600 : 2900); if (auto) go(n); } });
