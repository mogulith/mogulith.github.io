// Plays the visitor's own visit back to them at the end of the page, with what I'd have noticed.
// Everything here stays in this tab's memory. Nothing is saved or sent.
import { cursor, calm, clock, onceSeen } from './cursor.js';

export function mountReplay(root) {
  const parts = [...document.querySelectorAll('[data-part]')].filter(p => !p.contains(root)), frameWide = () => document.documentElement.clientWidth;
  const film = [], stay = parts.map(() => 0), did = { opened: [], form: false, steps: false };
  let t = 0, last = 0, mouse = null, width = innerWidth, done = false;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; }, { passive: true });
  document.querySelector('.hero [data-ask]')?.addEventListener('focusin', () => { did.form = true; });
  document.querySelectorAll('.qs details').forEach(d => d.addEventListener('toggle', () => { if (d.open && !done) did.opened.push(d.querySelector('summary').textContent); }));
  document.getElementById('steps').addEventListener('click', () => { did.steps = true; });
  const partNow = () => { const mid = innerHeight * .45; return parts.findIndex(p => { const r = p.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }); };

  const timer = setInterval(() => {
    const now = performance.now(), gap = last ? Math.min(400, now - last) / 1000 : 0; last = now;
    if (document.hidden || done) return;
    if (Math.abs(innerWidth - width) > 40) { width = innerWidth; film.length = 0; stay.fill(0); t = 0; } // turned or resized: start again
    t += gap;
    const k = partNow(), y = Math.round(scrollY), prev = film.at(-1), [x, m] = mouse || [innerWidth * .5, innerHeight * .5];
    if (k >= 0) stay[k] += gap;
    if (!prev || prev.y !== y || prev.x !== x || prev.m !== m) film.push({ t, y, x, m, k });
    if (film.length > 6000) film.splice(1, 1000);
  }, 100);

  new IntersectionObserver((list, watch) => {
    if (!list[0].isIntersecting) return;
    if (t < 6 || stay.filter(s => s > .4).length < 2) return;   // came straight here, so there's nothing to show yet
    watch.disconnect(); clearInterval(timer); done = true; ready();
  }, { rootMargin: '0px 0px -4% 0px' }).observe(root.parentElement);

  // What each part of the visit gets as a note. The most telling thing wins.
  function note(i, longest) {
    const s = stay[i], quick = s < 1.8, el = parts[i];
    if (i === 0) return did.form ? 'You clicked into the box, then thought about it.' : document.getElementById('sample').dataset.done ? 'You watched the whole sample.' : quick ? 'You were off before the sample got going.' : longest ? 'You took your time here.' : 'You had a look, then moved on.';
    if (el.id === 'fi' && document.getElementById('stage').dataset.tried) return 'You tried the form yourself.';
    if (el.id === 'job' && did.steps) return 'You clicked through the steps.';
    if (el.id === 'questions' && did.opened.length) return `You opened “${did.opened[0]}”`;
    if (quick) return 'You went straight past this.';
    if (longest) return 'You slowed down here.';
    return { fi: 'You read this bit.', job: 'You looked at what I’d do.', pranav: 'You checked who I am.', questions: 'You read the questions and opened none.' }[el.id] || 'You read about Claude.';
  }
  function ending(longest) {
    if (did.opened.length) return `You opened “${did.opened[0]}” first. If you were testing my page, that’s where I’d start.`;
    if (did.form) return 'You nearly sent me your link. I’d want to know what stopped you.';
    return `You spent longest on ${parts[longest].dataset.part}. I’d want to know what you were looking for.`;
  }

  function ready() {
    root.hidden = false;
    const view = root.querySelector('.film'), page = root.querySelector('.rp-page'), time = root.querySelector('time'), button = root.querySelector('.play'), fill = root.querySelector('.track i'), last = root.querySelector('.rp-end');
    root.parentElement.querySelector('h2').textContent = 'That was your visit. Now let me visit yours.';
    const copy = document.querySelector('main').cloneNode(true);
    copy.querySelectorAll('#send,.cur,.sr').forEach(e => e.remove());
    copy.removeAttribute('id'); copy.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    copy.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
    copy.querySelectorAll('[name]').forEach(i => i.removeAttribute('name'));
    page.inert = true; page.append(copy);
    page.style.width = frameWide() + 'px';

    let scale;
    const size = () => { scale = view.clientWidth / frameWide(); view.style.height = view.clientWidth * Math.min(1.7, Math.max(.6, innerHeight / frameWide())) + 'px'; };
    view.classList.toggle('tall', innerHeight > innerWidth); size();
    const me = cursor(view.querySelector(':scope > .cur')), top = document.querySelector('.hd').offsetHeight, total = t;
    const put = f => { page.style.transform = `translateY(${-(f.y - top) * scale}px) scale(${scale})`; me.jump(f.x * scale, f.m * scale); };

    // One run of staying in each part: the longest. The note comes at the end of it, once there's something to notice.
    const runs = []; film.forEach((f, n) => { const r = runs.at(-1); r?.k === f.k ? r.to = film[n + 1]?.t ?? total : runs.push({ k: f.k, from: f.t, to: film[n + 1]?.t ?? total }); });
    const longest = stay.indexOf(Math.max(...stay)), marks = [];
    parts.forEach((_, k) => { const mine = runs.filter(r => r.k === k).sort((a, b) => (b.to - b.from) - (a.to - a.from))[0]; if (mine && stay[k] > .25) marks.push({ k, t: Math.max(mine.from, mine.to - .15), say: note(k, k === longest) }); });
    marks.sort((a, b) => a.t - b.t);
    const secs = Math.max(6, Math.min(13, total / 8)), hold = 1.7, length = secs + marks.length * hold;
    // Seconds on screen to seconds of the visit, stopping at each note long enough to read it.
    const at = s => { let left = s, before = 0; for (const m of marks) { const chunk = (m.t - before) / total * secs; if (left < chunk) return { v: before + left / secs * total }; left -= chunk; if (left < hold) return { v: m.t, say: m.say }; left -= hold; before = m.t; } return { v: Math.min(total, before + left / secs * total) }; };
    const show = s => {
      const { v, say } = at(s), i = Math.max(0, film.findLastIndex(f => f.t <= v)), f = film[i], n = film[i + 1], mix = n && n.t - f.t < .35 ? (v - f.t) / (n.t - f.t) : 0;
      put(n ? { y: f.y + (n.y - f.y) * mix, x: f.x + (n.x - f.x) * mix, m: f.m + (n.m - f.m) * mix } : f);
      me.say(say || ''); time.textContent = clock(v); fill.style.width = s / length * 100 + '%';
    };
    let now = 0, playing = false, begun = 0;
    const frame = () => { if (!playing) return; now = Math.min(length, (performance.now() - begun) / 1000); show(now); if (now >= length) { set(false); finish(); } else requestAnimationFrame(frame); };
    const set = on => { playing = on; if (on) { if (now >= length) now = 0; begun = performance.now() - now * 1000; frame(); } button.textContent = on ? 'Pause' : now >= length ? 'Play again' : 'Play'; };
    const finish = () => { last.textContent = ending(longest); };
    button.addEventListener('click', () => set(!playing));
    root.querySelector('.track').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); now = (e.clientX - r.left) / r.width * length; begun = performance.now() - now * 1000; show(now); });
    addEventListener('resize', () => { size(); show(now); });
    show(0);
    if (calm) finish(); else onceSeen(view, .6, () => setTimeout(() => { if (!playing && !now) set(true); }, 500));
  }
}
