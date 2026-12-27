// Puts the page's parts together. Each part lives in its own file and the words work without any of them.
import {mountStart} from './start.js';
import {mountTeardown} from './teardown.js';

mountStart();
mountTeardown(document.getElementById('teardown'));

/* The hundred people. The number who stayed comes from data-stay in the HTML. */
for (const grid of document.querySelectorAll('.stay-grid')) {
  const stayed = +grid.dataset.stay;
  grid.innerHTML = Array.from({length: 100}, (_, i) =>
    `<svg style="--i:${i}" class="${i < stayed ? 'in-stays' : ''}" aria-hidden="true"><use href="#man"/></svg>`).join('');
}
const seen = new IntersectionObserver(list => {
  for (const e of list) if (e.isIntersecting) { e.target.classList.add('is-seen'); seen.unobserve(e.target); }
}, {threshold: .15});
document.querySelectorAll('.stay-two,.join-row,.days,.twenty-two').forEach(el => seen.observe(el));

/* The opening scene. Typing a link or pressing the switch sends the crowd in. */
const button = document.getElementById('switch');
let pressed = false, typing = false, crowd;
const update = () => {
  const on = pressed || typing;
  crowd?.setFixed(on);
  button.setAttribute('aria-pressed', on);
};
button.addEventListener('click', () => { pressed = !(pressed || typing); typing = false; update(); });
addEventListener('mogulith:typing', e => { typing = e.detail.on; update(); });
import('./crowd.js').then(m => { crowd = m.mountCrowd(document.getElementById('crowd'), {}); update(); })
  .catch(() => {});   // the still picture stays up
