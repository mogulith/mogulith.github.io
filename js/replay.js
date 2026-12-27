// Plays the visitor's own visit back to them at the end of the page, with what I'd have noticed and one guess about why.
// Everything here stays in this tab's memory. Nothing is saved or sent, unless the visitor keeps the picture themselves.
import { cursor, calm, clock, slider } from './cursor.js?v=7';

export function mountReplay(root, live) {
  const main = document.querySelector('main'), parts = [...document.querySelectorAll('[data-part]')].filter(p => !p.contains(root)), frameWide = () => document.documentElement.clientWidth;
  const at = id => parts.findIndex(p => p.id === id), asks = at('questions');
  const film = [], stay = parts.map(() => 0), did = { opened: [], form: false, at: {} };
  let t = 0, last = 0, mouse = null, width = frameWide(), resting = false; // resting: the visitor is looking at the replay, so nothing is recorded
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; }, { passive: true });
  const boxed = e => { if (!e.target.matches('input')) return; did.form = true; did.at[0] ??= t + .15; };
  ['pointerdown', 'input'].forEach(n => document.querySelector('.hero [data-ask]')?.addEventListener(n, boxed)); // passing by with the Tab key doesn't count
  document.querySelectorAll('.qs details').forEach(d => d.firstElementChild.addEventListener('click', () => { if (d.open) return; const q = d.firstElementChild.textContent; did.at[asks] ??= t + .15; did.opened.push(q); }));
  const partNow = () => { const mid = innerHeight * .45; return parts.findIndex(p => { const r = p.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }); };

  setInterval(() => {
    const now = performance.now(), gap = last ? Math.min(400, now - last) / 1000 : 0; last = now;
    if (document.hidden) return;
    const k = partNow(); if (k >= 0) resting = false;   // back on the page: the recording carries on, and the replay is made again at the end
    if (resting) return;
    if (k >= 0 && Math.abs(frameWide() - width) > 40) { width = frameWide(); film.length = 0; stay.fill(0); did.at = {}; t = 0; } // turned or resized: start again
    t += gap;
    const y = Math.round(scrollY), prev = film.at(-1), [x, m] = mouse || [innerWidth * .5, innerHeight * .5];
    if (k >= 0) stay[k] += gap;
    if (!prev || prev.y !== y || prev.x !== x || prev.m !== m || prev.k !== k) film.push({ t, y, x, m, k });
    if (film.length > 6000) film.splice(1, 1000);
    live.lastElementChild.textContent = clock(t);
    if (!live.classList.contains('on') && notes().length) live.classList.add('on');
    const far = root.parentElement.getBoundingClientRect().top; if (root.hidden && far > -innerHeight && far < innerHeight * 1.7) open();
  }, 100);

  // It takes its place early, so nothing jumps, but it keeps recording until the visitor has rested on it for a moment.
  const view = root.querySelector('.film'), heading = root.parentElement.querySelector('h2'), lead = document.getElementById('end-lead'), firstWords = [heading.textContent, lead.textContent];
  const shape = () => { view.classList.toggle('tall', innerHeight > innerWidth); view.style.height = view.clientWidth * Math.min(1.7, Math.max(.6, innerHeight / frameWide())) + 'px'; };
  const put = (hidden, h = hidden ? firstWords[0] : 'That was your visit to my page. Now let me visit your product.') => { root.hidden = hidden; heading.textContent = h; };
  function open() {
    if (!root.hidden || Math.abs(frameWide() - width) > 40 || !notes().length) return;   // came straight here, or turned the phone since: nothing to show
    put(false); shape();
  }
  let rest, made = -1; // made: how long the visit was when the replay was last put together
  new IntersectionObserver(l => { clearTimeout(rest); if (l.at(-1).isIntersecting) rest = setTimeout(() => { resting = true; if (t > made + .5) ready(); }, 900); }, { threshold: .6 }).observe(view);
  live.addEventListener('click', open);

  const long = (s, big) => { const n = Math.round(s), w = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || String(n); return (big ? w[0].toUpperCase() + w.slice(1) : w) + (n === 1 ? ' second' : ' seconds'); };
  const sent = () => document.documentElement.dataset.sent;
  const seenAll = () => document.getElementById('sample').dataset.done, tried = () => document.getElementById('stage').dataset.tried;
  // One note for each part, at the end of the longest run in it, once there's something to notice. Five at most.
  function notes() {
    const runs = []; film.forEach((f, n) => { const r = runs.at(-1), to = film[n + 1]?.t ?? t; r?.k === f.k ? r.to = to : runs.push({ k: f.k, from: f.t, to }); }); // k is -1 where the page's end begins
    const longest = stay.indexOf(Math.max(...stay));
    const marks = parts.map((_, k) => { const mine = runs.filter(r => r.k === k).sort((a, b) => (b.to - b.from) - (a.to - a.from))[0]; return { k, t: Math.min(t, did.at[k] ?? (mine ? Math.max(mine.from, mine.to - .15) : 0)), say: mine && stay[k] > .25 ? note(k, k === longest) : '' }; }).filter(m => m.say);
    while (marks.length > 5) marks.splice(marks.indexOf(marks.reduce((a, b) => stay[a.k] < stay[b.k] || b.k === longest || did.at[b.k] ? a : b)), 1);
    return marks.sort((a, b) => a.t - b.t);
  }
  // What each part of the visit gets as a note. Parts with nothing to say get none.
  function note(i, longest) {
    const id = parts[i].id, s = stay[i];
    if (i === 0 && sent()) return 'You sent me your link.';
    if (i === 0 && did.form) return 'You went to the box, then moved on.';
    if (i === 0 && seenAll()) return 'You watched the whole sample.';
    if (id === 'fi' && tried()) return `You tried the form yourself, for ${long(s)}.`;
    if (id === 'questions' && did.opened.length) return `You opened “${did.opened[0]}”`;
    if (longest && t > 2.5 && stay.filter(n => n > .3).length > 1) return s < 1.5 ? 'You slowed down here.' : `You stayed here the longest, ${long(s)}.`;
    if (s < 1.6) return '';
    return i === 0 ? `You gave the first screen ${long(s)}.` : { fi: `You gave Fi Money ${long(s)}.`, job: `You gave the paid job ${long(s)}.`, pranav: `${long(s, 1)} on me. Fair enough.`, questions: `You gave the questions ${long(s)}.` }[id] || `You gave Claude’s list ${long(s)}.`;
  }
  // The end: one thing I saw, and one guess about why.
  function guess(longest) {
    const told = did.opened[0], id = parts[longest].id;
    if (sent()) return ['You’ve already sent me your link. Thank you.', 'The video will come by email within three working days.'];
    if (did.form) return ['You went to the box and didn’t send it.', 'My guess is you weren’t sure what you’d be signing up for. It’s one video, and no call.'];
    if (did.opened.length) return [`You opened “${told}”`, 'My guess is that this question was on your mind when you arrived.'];
    if (t < 35 && stay[longest] < 8) return ['You got to the end quickly.', 'My guess is nothing gave you a reason to stop. That would be my problem to fix.'];
    return { fi: ['You stayed longest on Fi Money.', 'My guess is you wanted to know if that number’s real. Ask me about it.'], job: ['You stayed longest on the paid job.', 'My guess is you were working out what it would cost you.'],
      pranav: ['You stayed longest on the part about me.', 'My guess is you were deciding if one person is enough.'], questions: ['You stayed longest on the questions.', 'My guess is yours wasn’t there.'] }[id]
      || (longest ? ['You stayed longest on what Claude said.', 'My guess is you’ve already asked it about your own product.'] : ['You stayed longest on the first screen.', seenAll() ? 'My guess is you were picturing it done to your product.' : 'My guess is you were deciding if this was worth your time.']);
  }

  // A copy of the page, laid out at the width it was visited at and shrunk to fit. `put` moves it to one moment of the visit.
  function copyInto(page, cur, scale) {
    const copy = main.cloneNode(true), me = cursor(cur), top = document.querySelector('.hd').offsetHeight;
    copy.querySelectorAll('#send,.cur,.sr,.yours,.peek').forEach(e => e.remove());
    copy.removeAttribute('id'); copy.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    copy.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
    copy.querySelectorAll('[name]').forEach(i => i.removeAttribute('name'));
    copy.querySelectorAll('[role]').forEach(i => i.removeAttribute('role'));
    page.inert = true; page.replaceChildren(copy); page.style.width = width + 'px';
    return { me, put: f => { page.style.transform = `translateY(${-(f.y - top) * scale()}px) scale(${scale()})`; me.jump(f.x * scale(), f.m * scale()); } };
  }

  // The replay at the end. It's put together when the visitor rests on it, and again if they went back to the page in between.
  const time = root.querySelector(':scope > .film-bar time'), button = root.querySelector(':scope > .film-bar .play'), bar = root.querySelector(':scope > .film-bar .track'), fill = bar.querySelector('i');
  const before = 1.8, hold = 2.1; // for each note: the three seconds before it, played in 1.8, then a stop long enough to read it
  let cut = null, now = 0, playing = false, begun = 0;
  const length = () => cut ? cut.marks.length * (before + hold) : 1;
  const show = s => {
    const n = Math.min(cut.marks.length - 1, Math.floor(s / (before + hold))), mark = cut.marks[n], into = s - n * (before + hold), from = Math.max(0, mark.t - 3), v = into < before ? from + (mark.t - from) * into / before : mark.t, say = into < before ? '' : mark.say;
    const i = Math.max(0, cut.film.findLastIndex(f => f.t <= v)), f = cut.film[i], next = cut.film[i + 1], mix = next && next.t - f.t < .35 ? (v - f.t) / (next.t - f.t) : 0;
    cut.put(next ? { y: f.y + (next.y - f.y) * mix, x: f.x + (next.x - f.x) * mix, m: f.m + (next.m - f.m) * mix } : f);
    cut.me.say(say); time.textContent = clock(v); fill.style.width = s / length() * 100 + '%'; bar.setAttribute('aria-valuenow', Math.round(s)); bar.setAttribute('aria-valuetext', say || clock(v));
  };
  const frame = () => { if (!playing) return; now = Math.min(length(), (performance.now() - begun) / 1000); show(now); if (now >= length()) { set(false); finish(); } else requestAnimationFrame(frame); };
  const set = on => { playing = on && !!cut; if (playing) { if (now >= length()) now = 0; begun = performance.now() - now * 1000; frame(); } button.textContent = playing ? 'Pause' : cut && now >= length() ? 'Play again' : 'Play'; };
  const finish = () => { lead.innerHTML = '<b></b> <span></span>'; lead.firstChild.textContent = cut.saw; lead.lastChild.textContent = cut.why; };
  const read = () => { cut.marks = notes(); [cut.saw, cut.why] = guess(stay.indexOf(Math.max(...stay))); };

  function ready() {
    if (!notes().length) return put(true);
    set(false); shape(); now = 0; made = t;
    const wide = width;
    cut = { film: film.slice(), total: t, wide, ...copyInto(root.querySelector('.rp-page'), view.querySelector(':scope > .cur'), () => view.clientWidth / wide) };
    read(); bar.setAttribute('aria-valuemax', Math.round(length())); lead.textContent = firstWords[1];
    show(0); root.classList.add('ready');
    if (calm) finish(); else setTimeout(() => { if (!playing && !now) set(true); }, 400);
  }
  button.addEventListener('click', () => set(!playing)); view.addEventListener('click', () => set(!playing));
  slider(bar, 'Place in your visit', length, () => now, s => { if (!cut) return; now = s; begun = performance.now() - s * 1000; show(s); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) set(false); });
  root.querySelector('.rp-save').addEventListener('click', () => { if (cut) keep(cut.marks, cut.total, cut.saw, cut.why); });
  addEventListener('mogulith-sent', () => { if (!cut) return; read(); if (now >= length() || !playing) { now = Math.min(now, length()); finish(); show(now); } });
  // The replay is a copy of the page at the width it was visited at. It steps aside while the window is another width, and comes back with it.
  addEventListener('resize', () => {
    if (!cut) return;
    const fits = Math.abs(frameWide() - cut.wide) <= 40;
    if (!fits) { set(false); if (!root.hidden) { put(true); lead.textContent = firstWords[1]; } } else { if (root.hidden) put(false); shape(); show(now); }
  });

  // The visit so far, played inside the sample's own frame. Only the moments where something moved, in about six seconds.
  const moved = () => film.length > 14 && Math.abs(frameWide() - width) <= 40;
  function peek(box) {
    const wrap = document.createElement('div'); wrap.className = 'peek';
    wrap.innerHTML = '<div class="rp-view"><div class="rp-page"></div><div class="cur quiet"><svg><use href="#arrow"/></svg><p></p></div></div><p class="mark-note on">This is you. It never leaves your browser.</p>';
    box.append(wrap);
    const seen = wrap.firstChild, scale = Math.min(box.clientWidth / width, box.clientHeight / innerHeight), w = width * scale, h = innerHeight * scale;
    Object.assign(seen.style, { width: w + 'px', height: h + 'px', left: (box.clientWidth - w) / 2 + 'px', top: (box.clientHeight - h) / 2 + 'px' });
    const { me, put } = copyInto(wrap.querySelector('.rp-page'), wrap.querySelector('.cur'), () => scale), moves = film.slice(), long = Math.min(6, moves.length * .1), start = performance.now();
    const go = () => {
      if (!wrap.isConnected) return;
      const v = Math.min(1, (performance.now() - start) / 1000 / long) * (moves.length - 1), i = Math.floor(v), f = moves[i], n = moves[i + 1] || f, mix = v - i;
      put({ y: f.y + (n.y - f.y) * mix, x: f.x + (n.x - f.x) * mix, m: f.m + (n.m - f.m) * mix });
      if (v < moves.length - 1) return requestAnimationFrame(go);
      me.say(note(0) || 'You stopped here.'); wrap.lastChild.textContent = 'That was you. Now let me visit your product.';
    };
    go();
  }

  // Draws the whole visit as one orange line down a small copy of the page, and hands it over as a picture.
  async function keep(marks, total, saw, why) {
    await document.fonts.ready;
    const W = 1200, H = 1500, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    const off = scrollY, wide = frameWide(), tall = document.getElementById('send').offsetTop, k = Math.min(1130 / tall, 440 / wide), left = 70, top = 270, kx = Math.max(k, 240 / wide), across = wide * kx, px = f => left + f.x * kx; // a phone's page is a thread at this height, so its blocks are drawn wider
    const type = (size, weight = 640) => { g.font = `${weight} ${size}px Archivo, Arial, sans-serif`; g.letterSpacing = -size * .025 + 'px'; };
    const wrap = (text, w) => { const lines = ['']; for (const word of text.split(' ')) { const next = (lines.at(-1) + ' ' + word).trim(); g.measureText(next).width > w && lines.at(-1) ? lines.push(word) : lines[lines.length - 1] = next; } return lines; };
    const box = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#121110'; type(64); g.fillText('Your visit to Mogulith', left, 118);
    g.fillStyle = '#625e5b'; type(30, 400); g.fillText(`${clock(total)} on the page, drawn in your own browser`, left, 172);
    g.save(); g.beginPath(); g.roundRect(left, top, across, tall * k, 14); g.clip();
    g.fillStyle = '#f4f3f2'; g.fillRect(left, top, across, tall * k);
    const block = (e, fill, r = 2) => { const b = e.getBoundingClientRect(); if (b.width) box(left + b.left * kx, top + (b.top + off) * k, b.width * kx, Math.max(1.5, b.height * k), r, fill); };
    main.querySelectorAll(':scope > section:not(#send)').forEach(e => block(e, e.classList.contains('dark') ? '#121110' : '#fff', 0));
    main.querySelectorAll('.stage,.panel,.photo,.film').forEach(e => { if (!e.closest('#send')) block(e, '#dedad7', 4); });
    main.querySelectorAll('h1,h2,h3,p,li,summary,.ask-row,figcaption').forEach(e => {
      if (!e.checkVisibility({ visibilityProperty: true }) || e.closest('#send,.film,.stage,.panel,.sr,.card') || (e.tagName === 'LI' && e.querySelector('p'))) return;
      if (e.matches('.ask-row')) return block(e, '#ff4a1c', 3);
      const b = e.getBoundingClientRect(), dark = e.closest('.dark'), big = /^H/.test(e.tagName), step = parseFloat(getComputedStyle(e).lineHeight) || 24, rows = Math.max(1, Math.round(b.height / step));
      for (let n = 0; n < rows; n++) box(left + b.left * kx, top + (b.top + off + n * step + step * .24) * k, b.width * kx * (n === rows - 1 && rows > 1 ? .6 : big ? .94 : .97), step * .5 * k, 1, big ? (dark ? '#fff' : '#121110') : dark ? '#57514e' : '#cbc6c2');
    });
    const dots = film.map(f => [px(f), top + (f.y + f.m) * k]);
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
      const r = Math.min(24, 5 + 4 * Math.sqrt(stay[m.k])); box(px(f) - r, y - r, r * 2, r * 2, r, '#ff4a1c'); g.fillStyle = '#121110'; lines.forEach((l, n) => g.fillText(l, from + 20, at + 42 + n * 34)); floor = at + h + 18;
    });
    type(33); g.fillStyle = '#121110'; let y = Math.max(floor + 60, H - 250); for (const l of wrap(saw, W - from - 60)) { g.fillText(l, from, y); y += 42; }
    type(28, 400); g.fillStyle = '#625e5b'; for (const l of wrap(why, W - from - 60)) { g.fillText(l, from, y); y += 38; }
    type(26, 620); g.fillStyle = '#121110'; g.fillText('mogulith.github.io', left, H - 44);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'your-visit-to-mogulith.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return { open, moved, peek };
}
