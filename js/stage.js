// The old Fi Money setup and the new one. A cursor shows both once, then the visitor can try them.
import { cursor, calm, wait, onceSeen } from './cursor.js?v=16';

export function mountStage(stage) {
  const box = stage.querySelector('.stage-mid'), me = cursor(stage.querySelector('#cur')), score = stage.querySelector('#score b'), ticks = stage.querySelector('#ticks');
  const tabs = [...stage.querySelectorAll('[data-show]')], old = stage.querySelector('.before'), fresh = stage.querySelector('.after');
  const much = old.querySelector('input'), dates = [...old.querySelectorAll('.dates button')], confirm = old.querySelector('.go'), chips = [...fresh.querySelectorAll('.chips button')], rule = fresh.querySelector('mark'), on = fresh.querySelector('.go'), again = stage.querySelector('.stage-name');
  ticks.innerHTML = Array.from({ length: 100 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
  let shown = 0, climb = 0;
  const paint = n => { shown = n; score.textContent = Math.round(n); [...ticks.children].forEach((t, i) => t.classList.toggle('y', i < Math.round(n))); };
  const count = n => { // climbs to the new number, and goes straight back to the old one
    cancelAnimationFrame(climb); if (calm || n <= shown || !shown) return paint(n);
    const from = shown, start = performance.now(), step = () => { const k = Math.min(1, (performance.now() - start) / 900); paint(from + (n - from) * (1 - (1 - k) ** 3)); if (k < 1) climb = requestAnimationFrame(step); }; step();
  };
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
    much.value = ''; pick(dates); confirm.disabled = true; confirm.textContent = 'Confirm'; pick(chips, chips[1]); rule.textContent = chips[1].textContent;
  }

  async function demo() {
    const mine = ++run, still = () => mine === run;
    const go = async (name, words, stay, fx, fy) => { me.say(''); await me.to(...spot(name, fx, fy)); if (!still()) return; me.say(words); await wait(stay); };
    show('before'); me.say(''); me.jump(box.clientWidth * .9, box.clientHeight * .9);
    stage.classList.add('demo'); again.textContent = 'Stop';
    if (calm) { me.jump(...spot('amount', .4)); me.say('How much can I promise?'); again.textContent = 'Watch it again'; again.hidden = true; return; }
    await wait(300); if (!still()) return;
    await go('amount', 'How much can I promise every month?', 1600, .4, .1); if (!still()) return;
    await go('date', 'What if I’m short that day?', 1300, .3); if (!still()) return;
    await go('close', 'I’ll do this later.', 500); if (!still()) return;
    me.press(); stage.classList.add('left-it'); await wait(900); if (!still()) return;
    me.say(''); show('after'); await me.to(box.clientWidth * .5, box.clientHeight * .95); await wait(300); if (!still()) return;
    await go('go', '₹50 when I order food? Sure.', 1200, .42); if (!still()) return;
    me.press(); turnOn(true); me.say('Oh, that was easy.'); await wait(2400); if (!still()) return;
    stage.classList.remove('demo'); again.textContent = 'Watch it again';
  }
  // The moment somebody touches it, the show is over and it's theirs.
  const mine = (touched = true) => { run++; stage.classList.remove('demo', 'left-it'); if (touched) stage.dataset.tried = '1'; again.textContent = 'Watch it again'; me.say(''); };
  const think = (name, words, fx) => { me.jump(...spot(name, fx)); stage.classList.add('demo'); me.say(words); };

  tabs.forEach(b => b.addEventListener('click', () => { mine(); show(b.dataset.show); }));
  again.addEventListener('click', () => { if (stage.classList.contains('demo') && again.textContent === 'Stop') mine(false); else demo(); });
  old.addEventListener('focusin', () => { if (stage.classList.contains('demo') && !much.value) mine(false); });
  old.addEventListener('pointerdown', () => { if (stage.classList.contains('demo')) { mine(); show('before'); } });
  fresh.addEventListener('pointerdown', () => { if (stage.classList.contains('demo') && !stage.classList.contains('is-on')) mine(); });
  old.addEventListener('submit', e => { e.preventDefault(); if (confirm.disabled) return; confirm.textContent = 'Confirmed'; think('amount', `And if I don’t have ₹${much.value} on the ${dates.find(d => d.ariaPressed === 'true').textContent}?`, .45); });
  const ready = () => { stage.classList.remove('demo'); me.say(''); confirm.textContent = 'Confirm'; confirm.disabled = !(+much.value > 0 && dates.some(d => d.getAttribute('aria-pressed') === 'true')); };
  much.addEventListener('input', () => { stage.dataset.tried = stage.dataset.used = '1'; much.value = much.value.replace(/\D/g, ''); ready(); });
  dates.forEach(d => d.addEventListener('click', () => { stage.dataset.tried = stage.dataset.used = '1'; pick(dates, d); ready(); }));
  const leave = old.querySelector('.x');
  leave.addEventListener('click', async () => { mine(); const mineNow = run; stage.classList.add('left-it'); think('close', 'I’ll do this later.'); await wait(1900); if (run === mineNow) { stage.classList.remove('demo'); me.say(''); show('before'); } });
  chips.forEach(c => c.addEventListener('click', () => { stage.dataset.tried = stage.dataset.used = '1'; pick(chips, c); rule.textContent = c.textContent; }));
  on.addEventListener('click', () => { const was = stage.classList.contains('is-on'); mine(); turnOn(!was); });

  show('before'); me.say('');
  // Waits for the number under the card, so nobody misses it going from 53 to 79.
  onceSeen(score.parentElement, .9, () => { if (!stage.dataset.tried) demo(); });
}
