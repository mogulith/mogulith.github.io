// The old Fi Money setup and the new one. A cursor shows both once, then the visitor can try them.
import { cursor, calm, wait, onceSeen } from './cursor.js?v=4';

export function mountStage(stage) {
  const box = stage.querySelector('.stage-mid'), me = cursor(stage.querySelector('#cur')), score = stage.querySelector('#score b'), ticks = stage.querySelector('#ticks');
  const tabs = [...stage.querySelectorAll('[data-show]')], old = stage.querySelector('.before'), fresh = stage.querySelector('.after');
  const much = old.querySelector('input'), dates = [...old.querySelectorAll('.dates button')], confirm = old.querySelector('.go'), chips = [...fresh.querySelectorAll('.chips button')], rule = fresh.querySelector('mark'), on = fresh.querySelector('.go'), again = stage.querySelector('.stage-name');
  ticks.innerHTML = Array.from({ length: 100 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
  const count = n => { score.textContent = n; [...ticks.children].forEach((t, i) => t.classList.toggle('y', i < n)); };
  // Measured from layout, so a card that is still sliding in doesn't throw the cursor off.
  const spot = (name, fx = .5, fy = .55) => {
    const el = stage.querySelector(`[data-at=${name}]`);
    let x = el.offsetWidth * fx, y = el.offsetHeight * fy;
    for (let n = el; n && n !== box; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return [x, y];
  };
  let run = 0;
  const pick = (list, b) => list.forEach(d => d.setAttribute('aria-pressed', d === b));
  const turnOn = yes => { stage.classList.toggle('is-on', yes); on.textContent = yes ? 'It’s on' : 'Turn it on'; count(stage.dataset.now === 'after' ? 79 : 53); };
  function show(which) {
    stage.dataset.now = which; stage.classList.remove('left-it'); turnOn(false);
    tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.show === which));
    old.inert = which !== 'before'; fresh.inert = which !== 'after';
    much.value = ''; pick(dates); confirm.disabled = true; confirm.textContent = 'Confirm';
  }

  async function demo() {
    const mine = ++run, still = () => mine === run;
    const go = async (name, words, stay, fx) => { me.say(''); await me.to(...spot(name, fx)); if (!still()) return; me.say(words); await wait(stay); };
    show('before'); me.say(''); me.jump(box.clientWidth * .9, box.clientHeight * .9);
    stage.classList.add('demo'); again.textContent = 'Stop';
    if (calm) { me.jump(...spot('amount', .4)); me.say('How much can I promise?'); return; }
    await wait(300); if (!still()) return;
    await go('amount', 'How much can I promise every month?', 1600, .4); if (!still()) return;
    await go('date', 'What if I’m short that day?', 1300, .3); if (!still()) return;
    await go('close', 'I’ll do this later.', 500); if (!still()) return;
    me.press(); stage.classList.add('left-it'); await wait(900); if (!still()) return;
    show('after'); me.say(''); await wait(700); if (!still()) return;
    await go('go', '₹50 when I order food? Sure.', 1200, .42); if (!still()) return;
    me.press(); turnOn(true); me.say('Oh, that’s it?'); await wait(2400); if (!still()) return;
    stage.classList.remove('demo'); again.textContent = 'Watch it again';
  }
  // The moment somebody touches it, the show is over and it's theirs.
  const mine = () => { if (stage.classList.contains('demo') || run) { run++; } stage.classList.remove('demo', 'left-it'); stage.dataset.tried = '1'; again.textContent = 'Watch it again'; me.say(''); };
  const think = (name, words, fx) => { me.jump(...spot(name, fx), true); stage.classList.add('demo'); me.say(words); };

  tabs.forEach(b => b.addEventListener('click', () => { mine(); show(b.dataset.show); }));
  again.addEventListener('click', () => { if (stage.classList.contains('demo') && again.textContent === 'Stop') { mine(); delete stage.dataset.tried; } else demo(); });
  old.addEventListener('focusin', () => { if (stage.classList.contains('demo') && !much.value) mine(); });
  old.addEventListener('pointerdown', () => { if (stage.classList.contains('demo')) { mine(); show('before'); } });
  fresh.addEventListener('pointerdown', () => { if (stage.classList.contains('demo') && !stage.classList.contains('is-on')) mine(); });
  old.addEventListener('submit', e => { e.preventDefault(); if (confirm.disabled) return; confirm.textContent = 'Confirmed'; think('date', `And if I don’t have ₹${much.value} on the ${dates.find(d => d.ariaPressed === 'true').textContent}?`); });
  const ready = () => { stage.classList.remove('demo'); me.say(''); confirm.textContent = 'Confirm'; confirm.disabled = !(+much.value > 0 && dates.some(d => d.getAttribute('aria-pressed') === 'true')); };
  much.addEventListener('input', () => { much.value = much.value.replace(/\D/g, ''); ready(); });
  dates.forEach(d => d.addEventListener('click', () => { pick(dates, d); ready(); }));
  chips.forEach(c => c.addEventListener('click', () => { pick(chips, c); rule.textContent = c.textContent; }));
  on.addEventListener('click', () => { const was = stage.classList.contains('is-on'); mine(); turnOn(!was); });

  show('before'); me.say('');
  onceSeen(box, .6, () => { if (!stage.dataset.tried) demo(); });
}
