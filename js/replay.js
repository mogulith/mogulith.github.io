// Plays the visitor's own visit back to them at the end of the page, with what I'd have noticed and one guess about why.
// Everything here stays in this tab's memory. Nothing is saved or sent, unless the visitor keeps the picture themselves.
import { cursor, calm, clock, onceSeen, slider } from './cursor.js?v=6';

export function mountReplay(root, live) {
  const parts = [...document.querySelectorAll('[data-part]')].filter(p => !p.contains(root)), frameWide = () => document.documentElement.clientWidth;
  const at = id => parts.findIndex(p => p.id === id), asks = at('questions');
  const film = [], stay = parts.map(() => 0), did = { opened: [], form: false, at: {} };
  let t = 0, last = 0, mouse = null, width = innerWidth, done = false;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; }, { passive: true });
  const boxed = e => { if (done || !e.target.matches('input')) return; did.form = true; did.at[0] ??= t + .15; };
  ['pointerdown', 'input'].forEach(n => document.querySelector('.hero [data-ask]')?.addEventListener(n, boxed)); // passing by with the Tab key doesn't count
  document.querySelectorAll('.qs details').forEach(d => d.addEventListener('toggle', () => { if (d.open && !done) { const q = d.querySelector('summary').textContent; if (/cost/.test(q)) did.at[asks] = t + .15; did.at[asks] ??= t + .15; did.opened.push(q); } }));
  const partNow = () => { const mid = innerHeight * .45; return parts.findIndex(p => { const r = p.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }); };
  const clear = () => { width = innerWidth; film.length = 0; stay.fill(0); did.at = {}; t = 0; };

  const timer = setInterval(() => {
    const now = performance.now(), gap = last ? Math.min(400, now - last) / 1000 : 0; last = now;
    if (document.hidden || done) return;
    if (Math.abs(innerWidth - width) > 40) clear(); // turned or resized: start again
    t += gap;
    const k = partNow(), y = Math.round(scrollY), prev = film.at(-1), [x, m] = mouse || [innerWidth * .5, innerHeight * .5];
    if (k >= 0) stay[k] += gap;
    if (!prev || prev.y !== y || prev.x !== x || prev.m !== m || prev.k !== k) film.push({ t, y, x, m, k });
    if (film.length > 6000) film.splice(1, 1000);
    live.lastElementChild.textContent = clock(t);
    const far = root.parentElement.getBoundingClientRect().top; if (root.hidden && far > innerHeight * .95 && far < innerHeight * 1.7) open();
  }, 100);

  // It takes its place early, so nothing jumps, but it keeps recording until the visitor has rested on it for a moment.
  const view = root.querySelector('.film'), heading = root.parentElement.querySelector('h2'), lead = document.getElementById('end-lead'), firstWords = [heading.textContent, lead.textContent];
  const shape = () => { view.classList.toggle('tall', innerHeight > innerWidth); view.style.height = view.clientWidth * Math.min(1.7, Math.max(.6, innerHeight / frameWide())) + 'px'; };
  let opened = false;
  function open(asked) {
    if (opened || (!asked && (t < 2.5 || stay.filter(s => s > .4).length < 2))) return;   // came straight here: nothing to show yet
    opened = true; root.hidden = false; heading.textContent = 'That was your visit. Now let me visit yours.'; shape();
    let rest; new IntersectionObserver((l, o) => { clearTimeout(rest); if (l.at(-1).isIntersecting) rest = setTimeout(() => { o.disconnect(); clearInterval(timer); done = true; ready(); }, 900); }, { threshold: .6 }).observe(view);
  }
  live.addEventListener('click', () => open(true));
  new IntersectionObserver((l, o) => { if (l.at(-1).isIntersecting) open(); if (opened) o.disconnect(); }, { rootMargin: '0px 0px 60% 0px' }).observe(root.parentElement);

  const long = (s, big) => { const n = Math.round(s), w = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || String(n); return (big ? w[0].toUpperCase() + w.slice(1) : w) + (n === 1 ? ' second' : ' seconds'); };
  const sent = () => document.documentElement.dataset.sent;
  const seenAll = () => document.getElementById('sample').dataset.done, tried = () => document.getElementById('stage').dataset.tried;
  // What each part of the visit gets as a note. Parts with nothing to say get none.
  function note(i, longest) {
    const id = parts[i].id, s = stay[i];
    if (i === 0 && sent()) return 'You sent me your link.';
    if (i === 0 && did.form) return 'You went to the box, then moved on.';
    if (i === 0 && seenAll()) return 'You watched the whole sample.';
    if (id === 'fi' && tried()) return `You tried the form yourself, for ${long(s)}.`;
    if (id === 'questions' && did.opened.length) return `You opened “${did.opened.find(o => /cost/.test(o)) || did.opened[0]}”`;
    if (longest && stay.filter(n => n > 1).length > 1) return `You stayed here the longest, ${long(s)}.`;
    if (s < 1.6) return '';
    return i === 0 ? `You gave the first screen ${long(s)}.` : { fi: `You gave Fi Money ${long(s)}.`, job: `You gave the paid job ${long(s)}.`, pranav: `${long(s, 1)} on me. Fair enough.`, questions: 'You looked at the questions and opened none.' }[id] || `You gave Claude’s list ${long(s)}.`;
  }
  // The end: one thing I saw, and one guess about why.
  function guess(longest) {
    const q = did.opened.join(' '), told = did.opened.find(o => /cost/.test(o)) || did.opened[0], id = parts[longest].id;
    if (sent()) return ['You’ve already sent me your link. Thank you.', 'I’ll get stuck in.'];
    if (/cost/.test(q)) return ['You opened the question about cost.', 'My guess is you were working out how big a step this is. The first one’s free.'];
    if (did.form) return ['You went to the box and didn’t send it.', 'My guess is you weren’t sure what you’d be signing up for. It’s one video, and no call.'];
    if (did.opened.length) return [`You opened “${told}”`, 'My guess is that’s the doubt you came with. I’d answer it higher up.'];
    if (t < 35 && stay[longest] < 8) return ['You got to the end quickly.', 'My guess is nothing gave you a reason to stop. That would be my problem to fix.'];
    return { fi: ['You stayed longest on Fi Money.', 'My guess is you wanted to know if that number’s real. Ask me about it.'], job: ['You stayed longest on the paid job.', 'My guess is you were working out what it would cost you.'],
      pranav: ['You stayed longest on the part about me.', 'My guess is you were deciding if one person is enough.'], questions: ['You stayed longest on the questions.', 'My guess is yours wasn’t there.'] }[id]
      || (longest ? ['You stayed longest on what Claude said.', 'My guess is you’ve already asked it about your own product.'] : ['You stayed longest on the first screen.', seenAll() ? 'My guess is you were picturing it done to your product.' : 'My guess is you were deciding if this was worth your time.']);
  }

  function ready() {
    const page = root.querySelector('.rp-page'), time = root.querySelector(':scope > .film-bar time'), button = root.querySelector(':scope > .film-bar .play'), bar = root.querySelector(':scope > .film-bar .track'), fill = bar.querySelector('i');
    const copy = document.querySelector('main').cloneNode(true), wide = frameWide();
    copy.querySelectorAll('#send,.cur,.sr').forEach(e => e.remove());
    copy.removeAttribute('id'); copy.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    copy.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
    copy.querySelectorAll('[name]').forEach(i => i.removeAttribute('name'));
    copy.querySelectorAll('[role=alert],[role=status]').forEach(i => i.removeAttribute('role'));
    page.inert = true; page.append(copy); page.style.width = wide + 'px';
    shape();
    let scale = view.clientWidth / wide;
    const me = cursor(view.querySelector(':scope > .cur')), top = document.querySelector('.hd').offsetHeight, total = t;
    const put = f => { page.style.transform = `translateY(${-(f.y - top) * scale}px) scale(${scale})`; me.jump(f.x * scale, f.m * scale); };

    // One note for each part, at the end of the longest run in it, once there's something to notice. Five at most.
    const runs = []; film.forEach((f, n) => { const r = runs.at(-1), to = film[n + 1]?.t ?? total; r?.k === f.k ? r.to = to : runs.push({ k: f.k, from: f.t, to }); }); // k is -1 where the page's end begins
    const longest = stay.indexOf(Math.max(...stay));
    let marks = parts.map((_, k) => { const mine = runs.filter(r => r.k === k).sort((a, b) => (b.to - b.from) - (a.to - a.from))[0]; return { k, t: Math.min(total, did.at[k] ?? (mine ? Math.max(mine.from, mine.to - .15) : 0)), say: mine && stay[k] > .25 ? note(k, k === longest) : '' }; }).filter(m => m.say);
    if (!marks.length) { root.hidden = true; heading.textContent = firstWords[0]; return; }   // turned the phone at the very end: nothing left to show
    while (marks.length > 5) marks.splice(marks.indexOf(marks.reduce((a, b) => stay[a.k] < stay[b.k] || b.k === longest || did.at[b.k] ? a : b)), 1);
    marks.sort((a, b) => a.t - b.t);
    // For each note: the three seconds before it, then a stop long enough to read it. Everything between is cut.
    const before = 1.8, hold = 2.1, length = marks.length * (before + hold);
    const moment = s => { const n = Math.min(marks.length - 1, Math.floor(s / (before + hold))), m = marks[n], into = s - n * (before + hold), from = Math.max(0, m.t - 3); return into < before ? { v: from + (m.t - from) * into / before } : { v: m.t, say: m.say }; };
    const show = s => {
      const { v, say } = moment(s), i = Math.max(0, film.findLastIndex(f => f.t <= v)), f = film[i], n = film[i + 1], mix = n && n.t - f.t < .35 ? (v - f.t) / (n.t - f.t) : 0;
      put(n ? { y: f.y + (n.y - f.y) * mix, x: f.x + (n.x - f.x) * mix, m: f.m + (n.m - f.m) * mix } : f);
      me.say(say || ''); time.textContent = clock(v); fill.style.width = s / length * 100 + '%'; bar.setAttribute('aria-valuenow', Math.round(s)); bar.setAttribute('aria-valuetext', say || clock(v));
    };
    let now = 0, playing = false, begun = 0;
    const frame = () => { if (!playing) return; now = Math.min(length, (performance.now() - begun) / 1000); show(now); if (now >= length) { set(false); finish(); } else requestAnimationFrame(frame); };
    const set = on => { playing = on; if (on) { if (now >= length) now = 0; begun = performance.now() - now * 1000; frame(); } button.textContent = on ? 'Pause' : now >= length ? 'Play again' : 'Play'; };
    const [saw, why] = guess(longest);
    const finish = () => { lead.innerHTML = '<b></b> <span></span>'; lead.firstChild.textContent = saw; lead.lastChild.textContent = why; };
    button.addEventListener('click', () => set(!playing)); view.addEventListener('click', () => set(!playing));
    slider(bar, length, () => now, s => { now = s; begun = performance.now() - s * 1000; show(s); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing) set(false); });
    root.querySelector('.rp-save').addEventListener('click', () => keep(marks, total, saw, why));
    // The replay is a copy of the page at the width it was visited at. After a real resize or a turn, that's gone.
    addEventListener('resize', () => { if (Math.abs(frameWide() - wide) > 40) { set(false); root.hidden = true; heading.textContent = firstWords[0]; lead.textContent = firstWords[1]; } else { shape(); scale = view.clientWidth / wide; show(now); } });
    show(0); root.classList.add('ready');
    if (calm) finish(); else onceSeen(view, .6, () => setTimeout(() => { if (!playing && !now) set(true); }, 400));
  }

  // Draws the whole visit as one orange line down a small copy of the page, and hands it over as a picture.
  async function keep(marks, total, saw, why) {
    await document.fonts.ready;
    const W = 1200, H = 1500, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    const main = document.querySelector('main'), off = scrollY, wide = frameWide(), tall = document.getElementById('send').offsetTop, k = Math.min(1130 / tall, 440 / wide), left = 70, top = 270, thin = wide * k < 160, plot = 330, across = wide * k + (thin ? plot + 40 : 0), px = f => thin ? left + wide * k + 20 + f.t / total * plot : left + f.x * k;
    const type = (size, weight = 640) => { g.font = `${weight} ${size}px Archivo, Arial, sans-serif`; g.letterSpacing = -size * .025 + 'px'; };
    const wrap = (text, w) => { const lines = ['']; for (const word of text.split(' ')) { const next = (lines.at(-1) + ' ' + word).trim(); g.measureText(next).width > w && lines.at(-1) ? lines.push(word) : lines[lines.length - 1] = next; } return lines; };
    const box = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#121110'; type(64); g.fillText('My first visit to Mogulith', left, 118);
    g.fillStyle = '#625e5b'; type(30, 400); g.fillText(`${clock(total)} on the page, drawn in my own browser`, left, 172);
    g.save(); g.beginPath(); g.roundRect(left, top, across, tall * k, 14); g.clip();
    g.fillStyle = '#f4f3f2'; g.fillRect(left, top, across, tall * k);
    const put = (e, fill, r = 2) => { const b = e.getBoundingClientRect(); if (b.width) box(left + b.left * k, top + (b.top + off) * k, b.width * k, Math.max(1.5, b.height * k), r, fill); };
    main.querySelectorAll(':scope > section:not(#send)').forEach(e => put(e, e.classList.contains('dark') ? '#121110' : '#fff', 0));
    if (thin) main.querySelectorAll(':scope > section.dark').forEach(e => { const b = e.getBoundingClientRect(); box(left, top + (b.top + off) * k, across, b.height * k, 0, '#121110'); });
    main.querySelectorAll('.stage,.pic,.photo,.film').forEach(e => { if (!e.closest('#send')) put(e, '#dedad7', 4); });
    main.querySelectorAll('h1,h2,h3,p,li,summary,.ask-row,figcaption').forEach(e => {
      if (!e.checkVisibility({ visibilityProperty: true }) || e.closest('#send,.film,.stage,.pic,.sr,.card') || (e.tagName === 'LI' && e.querySelector('p'))) return;
      if (e.matches('.ask-row')) return put(e, '#ff4a1c', 3);
      const b = e.getBoundingClientRect(), dark = e.closest('.dark'), big = /^H/.test(e.tagName), step = parseFloat(getComputedStyle(e).lineHeight) || 24, rows = Math.max(1, Math.round(b.height / step));
      for (let n = 0; n < rows; n++) box(left + b.left * k, top + (b.top + off + n * step + step * .24) * k, b.width * k * (n === rows - 1 && rows > 1 ? .6 : big ? .94 : .97), step * .5 * k, 1, big ? (dark ? '#fff' : '#121110') : dark ? '#57514e' : '#cbc6c2');
    });
    // Standing still isn't recorded, so hold the line level until the next move: on a strip, a flat run is a pause.
    const dots = film.flatMap((f, n) => { const stop = film[n + 1]?.t ?? total, y = top + (f.y + f.m) * k; return thin && stop - f.t > .25 ? [[px(f), y], [px({ t: stop - .1 }), y]] : [[px(f), y]]; });
    g.lineWidth = 7; g.lineJoin = g.lineCap = 'round';
    const line = colour => { g.strokeStyle = colour; g.beginPath(); dots.forEach(([x, y], n) => { if (!n) return g.moveTo(x, y); const [a, b] = dots[n - 1]; g.quadraticCurveTo(a, b, (a + x) / 2, (b + y) / 2); }); g.stroke(); };
    line('#fff'); g.lineWidth = 4.5; line('#ff4a1c'); g.restore();
    g.strokeStyle = '#e2dfdd'; g.lineWidth = 2; g.beginPath(); g.roundRect(left, top, across, tall * k, 14); g.stroke();
    // Each note sits level with the place it's about, pushed down if two would touch.
    const from = left + across + 46; let floor = top; type(27, 600);
    [...marks].sort((a, b) => a.k - b.k).forEach(m => {
      const i = Math.max(0, film.findLastIndex(f => f.t <= m.t)), f = film[i], y = top + (f.y + f.m) * k, lines = wrap(m.say, W - from - 110), h = lines.length * 34 + 30, at = Math.max(floor, Math.min(y - h / 2, H - 330 - h));
      g.strokeStyle = '#ff4a1c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(px(f), y); g.lineTo(from - 4, at + h / 2); g.stroke();
      const w = Math.max(...lines.map(l => g.measureText(l).width)) + 40; box(from, at, w, h, 13, '#ff4a1c');
      box(px(f) - 9, y - 9, 18, 18, 9, '#ff4a1c'); g.fillStyle = '#121110'; lines.forEach((l, n) => g.fillText(l, from + 20, at + 42 + n * 34)); floor = at + h + 18;
    });
    type(33); g.fillStyle = '#121110'; let y = Math.max(floor + 60, H - 250); for (const l of wrap(saw, W - from - 60)) { g.fillText(l, from, y); y += 42; }
    type(28, 400); g.fillStyle = '#625e5b'; for (const l of wrap(why, W - from - 60)) { g.fillText(l, from, y); y += 38; }
    type(26, 620); g.fillStyle = '#121110'; g.fillText('mogulith.github.io', left, H - 44);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'my-visit-to-mogulith.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return () => open();
}
