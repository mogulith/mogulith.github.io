// The start flow: product link -> email -> three taps -> done (or a calendar, if js/config.js has one). Opens full-screen over the page.
// Every screen is a slab of one colour. The thing you press grows until it is the next screen.
// Use: import { mountStart } from './js/start.js'; mountStart();  Settings live in js/config.js.

// ---------- The mark, cut into the five stones the visitor puts in place (x -1..1, y 0..1) ----------
const STONES = [
  [[-1, 0], [-.49, 0], [-.49, .66], [-1, .66]],                                             // left leg
  [[-.31, 0], [.31, 0], [.31, .66], [.06, .66], [0, .6], [-.06, .66], [-.31, .66]],         // middle
  [[.49, 0], [1, 0], [1, .66], [.49, .66]],                                                 // right leg
  [[-1, .66], [-.06, .66], [-.4, 1], [-1, 1]],                                              // left top
  [[.06, .66], [1, .66], [1, 1], [.4, 1]]                                                   // right top
];
const DOORS = [-.4, .4];          // middle of each doorway
const MARK_W = 224, MARK_H = 262; // drawing units

// ---------- Questions ----------
const CHOICES = {
  signup: [['live', 'Yes, anyone can'], ['waitlist', 'There’s a waitlist'], ['closed', 'Not yet']],
  number: [['signups', 'People who sign up'], ['retention', 'People who come back'], ['paying', 'People who pay'], ['unsure', 'Not sure yet']],
  customers: [['yes', 'Yes'], ['free', 'Only free users so far'], ['no', 'Not yet']]
};
const GROUND = { link: 'hot', email: 'ink', signup: 'hot', number: 'paper', customers: 'ink', calendar: 'paper', early: 'paper', done: 'hot' };

const CHECKS = [
  ['Sign up like a stranger.', 'Use a private window and an email you’ve never used there. Count every field and click before something useful happens, then cut the ones you never look at.'],
  ['Read your last post, then your first screen.', 'If the post promised one thing and the screen talks about five, make the screen keep the promise first.'],
  ['Find the first empty box.', 'If people have to think up what to type, a lot of them won’t. Put a real example in there that runs with one tap.'],
  ['Time the first good result.', 'Start a stopwatch at the sign-up button. Stop when you see something you’d show a friend. Whatever sits in between has to earn its place or move to later.'],
  ['Watch one new person use it.', 'Sit next to them and say nothing, which is harder than it sounds. Write down the first place they stop, and fix that before anything else.']
];

// ---------- Small helpers ----------
const KEY = 'mogulith-start';
const EASE = 'cubic-bezier(.72,0,.12,1)'; // heavy: slow to get going, then a firm stop
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const config = () => window.MOGULITH || {};
const say = (name, detail) => window.dispatchEvent(new CustomEvent('mogulith:' + name, { detail }));

// h('p.st-sub', {id:'x'}, 'text', child). Text is always set as text, never as HTML.
function h(tag, props = {}, ...kids) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name);
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
const SVG = 'http://www.w3.org/2000/svg';
function s(tag, props = {}, ...kids) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
}
const icon = d => { const i = s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'st-icon' }); i.append(s('path', { d })); return i; };
const ARROW_LEFT = 'M21 12H4M11 4.5 3.5 12l7.5 7.5', ARROW_RIGHT = 'M3 12h17M13 4.5l7.5 7.5-7.5 7.5', CROSS = 'M4.5 4.5l15 15M19.5 4.5l-15 15';

// ---------- Reading what people type ----------
const SLIPS = { con: 'com', cmo: 'com', ocm: 'com', comm: 'com', vom: 'com', cpm: 'com' }; // endings nobody has, and what they meant
export function readLink(raw) {
  let t = String(raw || '').trim().replace(/\s+/g, '');
  if (!t) return { error: 'Pop your product’s link in here first.' };
  if (/^[^/@]+@[^/@]+$/.test(t)) return { error: 'That looks like an email. We need the link people use to sign up.' };
  t = t.replace(/^(h?t?t?ps?:?\/{1,2}|\/\/)/i, '').replace(/^([^/?#]*)/, m => m.replace(/,/g, '.').replace(/\.+$/, ''));
  if (/^[a-z][a-z+.-]*:(?!\d)/i.test(t)) return { error: 'We need a web link, something like acme.com.' };
  let url;
  try { url = new URL('https://' + t); } catch { return { error: 'We can’t read that one. Something like acme.com works.' }; }
  const host = url.hostname.toLowerCase();
  if (!host.includes('.')) return { error: /^[a-z0-9-]{2,40}$/.test(host) && host !== 'localhost' ? `Nearly. Add the ending too, like ${host}.com or ${host}.ai.` : 'We need a link we can open, something like acme.com.' };
  if (/^[\d.]+$/.test(host)) return { error: 'We need a link anyone can open, something like acme.com.' };
  if (url.username || host.length > 253 || !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,24}|xn--[a-z0-9-]{2,59})$/.test(host)) return { error: 'We can’t read that one. Something like acme.com works.' };
  const tail = (url.pathname === '/' ? '' : url.pathname) + url.search;
  const slip = SLIPS[host.split('.').pop()];
  if (slip) return { error: `Did you mean ${host.replace(/[^.]+$/, slip)}?` };
  return { href: 'https://' + host + tail, host: host.replace(/^www\./, '') };
}
export function readEmail(raw) {
  const t = String(raw || '').trim().replace(/\s+/g, '').replace(/^mailto:/i, '');
  if (!t) return { error: 'We need an address, or the recording has nowhere to go.' };
  if (!t.includes('@')) return { error: 'There’s no @ in that one. Have another look?' };
  if (!/^[^@,;:<>()"\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/i.test(t) || t.includes('..')) return { error: 'Something’s off after the @. It should end like acme.com.' };
  const slip = SLIPS[t.toLowerCase().split('.').pop()];
  if (slip) return { error: `Did you mean ${t.replace(/[^.]+$/, slip)}?` };
  return { email: t };
}
const hostOf = link => { const { host } = link ? readLink(link) : {}; return host && host.length < 27 ? host : 'your product'; };

// ---------- What the visitor has told us, kept for this browser tab ----------
const blank = () => ({ id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36), ticks: [], ms: 0 });
let state = blank();
function keep() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: it stays in memory */ } }
function recall() {
  try { state = { ...blank(), ...JSON.parse(sessionStorage.getItem(KEY) || '{}') }; } catch { /* nothing kept */ }
}
const goodFit = () => state.signup === 'live'; // we can only record a product we can get into
const ORDER = ['link', 'email', 'signup', 'number', 'customers'];
const answered = { link: () => state.product, email: () => state.email, signup: () => state.signup, number: () => state.number, customers: () => state.customers };
const lastStep = () => !goodFit() ? 'early' : state.finished || !config().calendarUrl ? 'done' : 'calendar';
const nextStep = () => ORDER.find(k => !answered[k]()) || lastStep();
const after = step => ORDER[ORDER.indexOf(step) + 1] || lastStep();
// The questions up to and including `step`; the link is skipped when it came from the page.
function pathTo(step) {
  const all = [...ORDER.filter(k => k !== 'link' || !state.fromForm), ...(step === 'done' && config().calendarUrl ? ['calendar', 'done'] : ORDER.includes(step) ? [] : [step])];
  return all.slice(0, all.indexOf(step) + 1);
}

// ---------- Saving to the form address ----------
// Each save carries everything so far, so the newest row is always complete. Same id every time.
const arrival = { referrer: document.referrer, page: location.origin + location.pathname };
new URLSearchParams(location.search).forEach((v, k) => { if (/^utm_[a-z_]{1,30}$/i.test(k)) arrival[k.toLowerCase()] = v.slice(0, 200); });
let save = 'idle', queued = 0, chain = Promise.resolve(); // save: off | idle | sending | ok | failed

// Google Forms doesn't let a page read its reply, so "sent" here means the request got through.
function post(url, body) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 8000);
  return fetch(url, { method: 'POST', mode: 'no-cors', body, keepalive: true, signal: stop.signal }).finally(() => clearTimeout(timer));
}
function send(event) {
  const form = config().form;
  if (!form?.action) { setSave('off'); return; }
  const more = event === 'started' ? ['Only the link and email so far.'] : [answersAsText()];
  if (state.booked) more.push(`Booked: ${state.bookedAt || state.booked}`);
  more.push(`Time zone: ${zone()}`, ...Object.entries(state.entry || {}).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`), `Visit: ${state.id}`);
  const body = new URLSearchParams({ [form.product]: state.product, [form.email]: state.email, [form.answers]: more.join('\n') });
  const mine = ++queued;
  state.lastEvent = event; keep();
  setSave('sending');
  chain = chain.then(async () => {
    let ok = false;
    for (let i = 0; i < 2 && !ok; i++) {
      if (i) { if (mine !== queued) break; await new Promise(r => setTimeout(r, 700)); }
      ok = await post(form.action, body).then(() => true, () => false);
    }
    if (mine === queued) setSave(ok ? 'ok' : 'failed');
  });
}
function setSave(v) {
  save = v;
  if (v === 'ok' || v === 'failed') { state.unsent = v === 'failed'; keep(); }
  current?.querySelectorAll('[data-st-save]').forEach(fillNotice);
}
// Honest line about where the answers are. Only says they arrived when they did.
function fillNotice(el) {
  const final = el.dataset.stSave === 'final';
  el.replaceChildren();
  el.hidden = false;
  if (save === 'failed') {
    const copied = h('button.st-text', { type: 'button', onclick: () => copy(answersAsText(), copied) }, 'Copy my answers');
    el.append(h('span', {}, 'Your answers haven’t reached us. They’re safe on this screen, so check your connection and try again. '),
      h('button.st-text', { type: 'button', onclick: () => send(state.lastEvent || 'answers') }, 'Try again'), ' ', copied);
  } else if (final && save === 'sending') el.append('Sending us your answers…');
  else if (final && save === 'ok') el.append('We have your answers.');
  else el.hidden = true;
}
function answersAsText() {
  const label = k => (CHOICES[k].find(c => c[0] === state[k]) || [])[1];
  return [`Product: ${state.product}`, `Email: ${state.email}`, `Open sign-up: ${label('signup')}`, `Number to move: ${label('number')}`, `Paying customers: ${label('customers')}`].join('\n');
}
async function copy(text, button) {
  const was = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; }
  catch { button.textContent = 'Your browser won’t let us copy'; }
  setTimeout(() => { button.textContent = was; }, 2200);
}

// ---------- Dates ----------
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } };
const zoneName = () => (zone().split('/').pop() || 'local').replace(/_/g, ' ').replace('Calcutta', 'Kolkata');
const lang = () => /^en/i.test(navigator.language || '') ? navigator.language : 'en-US';
const fmt = (d, o) => new Intl.DateTimeFormat(lang(), o).format(d);
const clockTime = d => fmt(d, { hour: 'numeric', minute: '2-digit' });
const dayName = d => fmt(d, { weekday: 'long' });
const dayDate = d => fmt(d, { day: 'numeric', month: 'long' });
// ---------- The monument and its tiny person ----------
function figure(cls = '') {
  return s('g', { class: 'st-person ' + cls },
    s('g', { class: 'st-body' },
      s('circle', { cx: 0, cy: -22.4, r: 3 }), s('path', { d: 'M-3.6-18.4h7.2l-.7 9.6h-5.8z' }),
      s('path', { class: 'st-leg', d: 'M-2.6-9.4h2.6L-.3 0h-2.2z' }), s('path', { class: 'st-leg st-leg-b', d: 'M0-9.4h2.6L2.5 0H.3z' })));
}
const WALK = [-184, -172, -160, -148, -136, -45]; // where the visitor stands after each stone
function monument(count, { drop = false, open = false } = {}) {
  const at = ([x, y]) => `${(x * MARK_W / 2).toFixed(1)},${(-y * MARK_H).toFixed(1)}`;
  const svg = s('svg', { viewBox: `-206 -${MARK_H} 320 ${MARK_H}`, preserveAspectRatio: 'xMaxYMax meet', class: 'st-mark' + (open ? ' st-open' : ''), 'aria-hidden': 'true' });
  DOORS.forEach(x => svg.append(s('rect', { class: 'st-door', x: x * MARK_W / 2 - 12, y: -MARK_H * .665, width: 24, height: MARK_H * .665 })));
  STONES.forEach((p, i) => {
    const points = p.map(at).join(' ');
    svg.append(s('polygon', { points, class: 'st-ghost' }), s('polygon', { points, class: 'st-stone' + (i < count ? ' is-in' : '') }));
  });
  if (open) crowd(svg);
  const me = figure('st-me');
  me.style.transform = `translate(${WALK[count]}px,0)`;
  svg.append(me);
  const box = h('div.st-monument', {}, svg);
  box.place = (i, on, delay = 0) => {
    const stone = svg.querySelectorAll('.st-stone')[i];
    stone.classList.toggle('is-in', on);
    if (on && !still()) {
      stone.animate([{ transform: 'translateY(-640px)' }, { transform: 'none' }], { duration: 430, delay, easing: 'cubic-bezier(.55,0,.95,.6)', fill: 'backwards' });
      thud(box.closest('.st-screen'), svg, STONES[i], delay + 425);
    }
  };
  if (drop && count) box.arrive = () => {
    box.place(count - 1, true, 300);
    if (still()) return;
    me.classList.add('is-walking');
    me.animate([{ transform: `translate(${WALK[count - 1]}px,0)` }, { transform: `translate(${WALK[count]}px,0)` }], { duration: count === 5 ? 1300 : 420, delay: 1000, easing: 'linear', fill: 'backwards' })
      .finished.then(() => me.classList.remove('is-walking'), () => {});
  };
  return box;
}
// The stone lands: the floor gives a little, the person hops, some grit flies out.
function thud(screen, svg, stone, delay) {
  if (!screen) return;
  const o = { duration: 260, delay, easing: 'ease-out' };
  (screen.querySelector('.st-pair') || screen.querySelector('.st-floor'))?.animate([{ transform: 'none' }, { transform: 'translateY(5px)', offset: .25 }, { transform: 'translateY(-1px)', offset: .7 }, { transform: 'none' }], o);
  svg.querySelector('.st-me .st-body')?.animate([{ transform: 'none' }, { transform: 'translateY(-9px)', offset: .4 }, { transform: 'none' }], { ...o, duration: 300 });
  const xs = stone.map(p => p[0]), y = Math.min(...stone.map(p => p[1]));
  [Math.min(...xs), Math.max(...xs)].forEach((x, side) => {
    for (let n = 0; n < 4; n++) {
      const size = 2 + n, dir = side ? 1 : -1, bit = s('rect', { x: x * MARK_W / 2, y: -y * MARK_H - size, width: size, height: size });
      svg.append(bit);
      bit.animate([{ transform: 'none', opacity: 0 }, { transform: 'none', opacity: 1, offset: .02 }, { transform: `translate(${dir * (12 + n * 9)}px,${-16 + n * 3}px)`, opacity: 1, offset: .45 }, { transform: `translate(${dir * (20 + n * 14)}px,0)`, opacity: 0 }], { duration: 420, delay, easing: 'ease-out', fill: 'both' }).finished.then(() => bit.remove(), () => bit.remove());
    }
  });
}
// The last screen: everyone else walks in too.
function crowd(svg) {
  for (let i = 0; i < 18; i++) {
    const who = figure('is-walking'), door = DOORS[i % 2] * MARK_W / 2, from = -900 - (i * 53) % 140, long = 13000 + (i % 5) * 900;
    who.style.setProperty('--d', (i * .13 % .5) + 's');
    svg.append(who);
    if (still()) { who.classList.remove('is-walking'); who.style.transform = `translate(${-154 - i * 31 - (i * 17) % 13}px,0)`; continue; }
    who.animate([
      { transform: `translate(${from}px,0)`, opacity: 1 },
      { transform: `translate(${door}px,0)`, opacity: 1, offset: .86 },
      { transform: `translate(${door}px,-5px) scale(.62)`, opacity: 0, offset: .96 },
      { transform: `translate(${door}px,-5px) scale(.62)`, opacity: 0 }
    ], { duration: long, delay: 900 - i * long / 18, iterations: Infinity });
  }
}

// ---------- Building a screen ----------
function words(text) { // each word sits in its own slot so it can rise into place
  return text.split(' ').flatMap((w, i) => [i ? ' ' : null, h('span.st-word', {}, h('span', {}, w))]);
}
function screen(step, { title, sub, stones = ORDER.indexOf(step), forId, floor, extra, drop, open, art = true }) {
  const id = 'st-q-' + step;
  const heading = h('h2.st-q', { id, tabindex: '-1' }, forId ? h('label', { for: forId }, words(title)) : words(title));
  const steps = pathTo(step), nth = steps.indexOf(step) + 1;
  const el = h(`section.st-screen.st-on-${GROUND[step]}.st-${step}`, { 'aria-labelledby': id, 'data-step': step },
    h('div.st-top', {},
      nth > 1 ? h('button.st-tool', { type: 'button', onclick: back }, icon(ARROW_LEFT), h('span', {}, 'Back')) : h('span'),
      step === 'early' || step === 'done' ? h('span') : h('p.st-clock', { 'aria-hidden': 'true' }, h('i'), h('span', {}, clockText())),
      h('button.st-tool.st-close', { type: 'button', onclick: () => close() }, 'Close', icon(CROSS))),
    h('div.st-main', {},
      h('div.st-ask', {}, heading, ORDER.includes(step) && h('p.sr', {}, `Question ${nth} of ${steps.length + ORDER.length - 1 - ORDER.indexOf(step)}.`), sub && h('p.st-sub', {}, sub), extra)),
    floor);
  if (art) { el.art = monument(stones, { drop, open }); el.querySelector('.st-main').append(el.art); }
  el.heading = heading;
  return el;
}

// A question answered by typing: the field and its button are two blocks of the floor.
function typed(step, { title, sub, button, input, read, store }) {
  const id = 'st-in-' + step;
  const box = h('input', { id, ...input, 'aria-describedby': id + '-err' });
  const err = h('p.st-warn', { id: id + '-err', role: 'alert' });
  const go = h('button.st-go', {}, button, icon(ARROW_RIGHT));
  const fit = () => { // long addresses shrink so the whole thing stays readable
    const wide = box.clientWidth - 40, len = Math.max((box.value || box.placeholder).length, 1);
    if (wide > 0) box.style.fontSize = `min(var(--st-type),${Math.max(18, wide / len / .63).toFixed(1)}px)`;
  };
  const form = h('form.st-floor.st-field', { novalidate: true, onsubmit: e => {
    e.preventDefault();
    const r = read(box.value);
    err.textContent = r.error || '';
    box.toggleAttribute('aria-invalid', false);
    if (r.error) { box.setAttribute('aria-invalid', 'true'); box.focus(); return; }
    store(r);
    keep();
    forward(after(step), go);
  } }, err, box, go);
  box.addEventListener('input', () => { fit(); if (err.textContent && !read(box.value).error) { err.textContent = ''; box.removeAttribute('aria-invalid'); } });
  const el = screen(step, { title, sub, forId: id, floor: form, drop: true });
  el.origin = () => go;
  el.focusFirst = () => { box.focus({ preventScroll: true }); fit(); };
  el.fit = fit;
  return el;
}

// A question answered by one tap.
function tapped(step, { title, sub }) {
  const list = CHOICES[step];
  const buttons = list.map(([value, label], i) => h('button.st-choice', { type: 'button', 'aria-pressed': String(state[step] === value), 'aria-keyshortcuts': String(i + 1), onclick: e => pick(value, e.currentTarget) }, h('span', {}, label)));
  const pick = (value, button) => {
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    const changed = state[step] !== value;
    state[step] = value;
    if (changed) state.finished = false;
    keep();
    if (step === 'customers') send('answers');
    forward(after(step), button);
  };
  const el = screen(step, {
    title, sub, drop: true,
    extra: h('p.st-hint', { 'aria-hidden': 'true' }, `Click one, or press ${list.map((_, i) => i + 1).slice(0, -1).join(', ')} or ${list.length}.`),
    floor: h('div.st-floor.st-choices', { role: 'group', 'aria-labelledby': 'st-q-' + step }, buttons)
  });
  el.origin = () => buttons.find(b => b.getAttribute('aria-pressed') === 'true') || buttons[0];
  el.keys = e => {
    const n = Number(e.key);
    if (n >= 1 && n <= buttons.length) { buttons[n - 1].click(); return true; }
    if (/^Arrow/.test(e.key)) {
      const step = /Right|Down/.test(e.key) ? 1 : -1, i = buttons.indexOf(document.activeElement);
      buttons[i < 0 ? (step > 0 ? 0 : buttons.length - 1) : (i + step + buttons.length) % buttons.length].focus();
      return true;
    }
    if (e.key === 'Enter' && document.activeElement === el.heading && state[step]) { el.origin().click(); return true; }
  };
  return el;
}

const SCREENS = {
  link: () => typed('link', {
    title: 'What’s the link to your product?', sub: 'The page a brand new person would sign up on.', button: 'Next',
    input: { type: 'text', inputmode: 'url', autocomplete: 'url', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'next', placeholder: 'yourproduct.com', value: state.product ? state.product.replace(/^https:\/\//, '') : null },
    read: readLink, store: r => setProduct(r.href)
  }),
  email: () => typed('email', {
    title: 'Where should we send the recording?',
    sub: `We’ll use it to send you our first five minutes in ${hostOf(state.product)} and to hear what you think. No newsletter, ever.`, button: 'Send it here',
    input: { type: 'email', inputmode: 'email', autocomplete: 'email', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'next', placeholder: 'you@' + (state.product && hostOf(state.product).length < 22 ? hostOf(state.product) : 'work.com'), value: state.email },
    read: readEmail, store: r => { state.email = r.email; send('started'); }
  }),
  signup: () => tapped('signup', { title: 'Can someone sign up today without talking to you?', sub: 'We go in the way a stranger would, so we can only record a product that’s open.' }),
  number: () => tapped('number', { title: 'Which number would you love to move?', sub: 'Pick the one that keeps bugging you.' }),
  customers: () => tapped('customers', { title: 'Does anyone pay for it yet?', sub: 'You get the recording either way.' }),
  calendar: realCalendar,
  early: earlyScreen,
  done: doneScreen
};

// ---------- Calendar ----------
const saveNotice = kind => { const p = h('p.st-save', { 'data-st-save': kind, role: 'status' }); fillNotice(p); return p; };

function realCalendar() {
  let src = config().calendarUrl, origin = '';
  try { const u = new URL(src, location.href); u.searchParams.set('email', state.email || ''); src = u.href; origin = u.origin; } catch { /* use it as written */ }
  const frame = h('iframe', { src, title: 'Pick a time for the call', loading: 'eager', allow: 'fullscreen; payment', referrerpolicy: 'strict-origin-when-cross-origin' });
  const wait = h('p.st-loading', {}, 'Opening the calendar…');
  frame.addEventListener('load', () => wait.remove());
  const finished = when => { state.finished = true; state.ended ??= state.ms; state.booked = when ? 'confirmed' : 'said so'; if (when) state.bookedAt = when; keep(); send('booked'); forward('done', next); };
  const next = h('button.st-confirm', { type: 'button', onclick: () => finished() }, h('span', {}, 'I’ve booked my time'), icon(ARROW_RIGHT));
  const el = screen('calendar', {
    title: 'Pick 20 minutes.', stones: 5, art: false,
    sub: h('span', {}, `We’ll talk about ${hostOf(state.product)} and nothing else. `, h('a', { href: src, target: '_blank', rel: 'noopener' }, 'Calendar not showing? Open it in a new tab.')),
    extra: saveNotice('quiet'),
    floor: h('div.st-floor.st-cal.st-real', {}, h('div.st-frame', {}, wait, frame), next)
  });
  // Cal.com and Calendly tell the page when a booking goes through, if their embed is switched on.
  const heard = e => {
    if (!el.isConnected) return removeEventListener('message', heard);
    if (e.origin !== origin || !e.data || current !== el) return;
    const { type, event, data } = e.data;
    if (type === 'bookingSuccessfulV2' || type === 'bookingSuccessful' || event === 'calendly.event_scheduled') finished(data?.startTime || data?.date || 'yes');
  };
  addEventListener('message', heard);
  el.origin = () => next;
  return el;
}

// ---------- Too early for us ----------
function earlyScreen() {
  const host = hostOf(state.product), waitlist = state.signup === 'waitlist';
  const why = [waitlist ? `We record ${host} the way a stranger meets it, and at the moment a stranger meets a waitlist.` : `We record ${host} the way a stranger meets it, and nobody can get in on their own yet.`,
    'Come back in the week anyone can sign up without you, and we’ll make the recording then. Before the big launch post is even better.'];
  const text = CHECKS.map(c => c.join(' ')).join('\n\n');
  const copyList = h('button.st-block', { type: 'button', onclick: () => copy(text, copyList.firstChild) }, h('span', {}, 'Copy the list'));
  const verdict = h('p.st-verdict', { role: 'status' });
  const tell = () => { verdict.textContent = state.ticks.length === CHECKS.length ? 'That’s all five stones. Your door’s open, so go and get some strangers through it.' : ''; art.firstChild.classList.toggle('st-open', state.ticks.length === CHECKS.length); };
  const list = h('ul.st-checks', {}, CHECKS.map(([a, b], i) => h('li', {}, h('label', {},
    h('input', { type: 'checkbox', checked: state.ticks.includes(i), onchange: e => {
      state.ticks = CHECKS.map((_, n) => n).filter(n => n === i ? e.target.checked : state.ticks.includes(n));
      keep(); art.place(i, e.target.checked); tell();
    } }), h('span', {}, h('b', {}, a), ' ', b)))));
  const art = monument(0);
  const el = screen('early', {
    title: 'You’re a bit early for us.', art: false,
    extra: h('div.st-why', {}, h('p', {}, why[0]), h('p', {}, why[1]), notSentNote(), saveNotice('final')),
    floor: h('div.st-floor.st-early-floor', {},
      h('div.st-list', {}, h('div.st-todo', {}, h('h3', {}, 'Meanwhile, check these five things in your own first five minutes.'), h('p', {}, 'Each one you finish puts a stone in place.'), list, verdict), art),
      h('div.st-pair', {}, copyList,
        h('button.st-block', { type: 'button', onclick: back }, h('span', {}, 'Change an answer')),
        h('button.st-block', { type: 'button', onclick: () => close() }, h('span', {}, 'Back to the page'))))
  });
  state.ticks.forEach(i => art.querySelectorAll('.st-stone')[i].classList.add('is-in'));
  tell();
  return el;
}

// ---------- Done ----------
function notSentNote() {
  return config().form?.action ? null : h('p.st-note', {}, 'This is a preview, so your answers were not sent anywhere.');
}
function doneScreen() {
  const { calendarUrl } = config(), host = hostOf(state.product);
  const when = calendarUrl && state.bookedAt && state.bookedAt !== 'yes' ? new Date(state.bookedAt) : null;
  const dated = when && !isNaN(when);
  const title = dated ? `${dayName(when)} at ${clockTime(when)}.` : calendarUrl ? 'You’re booked.' : 'That’s all we need.';
  const lines = [
    ['First', `We open ${host} for the first time ever and record what happens. We make these by hand, one at a time.`],
    ['Then', `The recording lands in ${state.email}. It’s up to five minutes long, and it’s yours to keep.`],
    ['After that', `It’s up to you. If it’s useful, write back and we’ll talk for 20 minutes about ${{ signups: 'getting more people to sign up', retention: 'getting people to come back', paying: 'getting people to pay' }[state.number] || 'which number matters most'}.`]
  ];
  const took = Math.max(1, Math.round((state.ended ?? state.ms) / 1000));
  return screen('done', {
    title, stones: 5, open: true,
    sub: dated ? `${dayDate(when)}, ${zoneName()} time.` : `Somebody who has never seen ${host} is about to try it.`,
    extra: [notSentNote(), saveNotice('final')],
    floor: h('div.st-floor.st-end', {},
      h('div.st-next', {}, lines.map(([a, b]) => h('div', {}, h('h3', {}, a), h('p', {}, b)))),
      h('div.st-foot', {},
        h('p', {}, took < 300 ? `That took you ${spell(took)}. First sessions should feel like that.` : 'Thanks for sticking with it.'),
        h('button.st-block', { type: 'button', onclick: again }, h('span', {}, 'Send another product')),
        h('button.st-block', { type: 'button', onclick: () => close() }, h('span', {}, 'Back to the page'))))
  });
}
function again() { const { email, entry } = state; state = { ...blank(), email, entry }; keep(); go('link', { origin: current.querySelector('.st-block') }); history.pushState({ st: 'link', d: depth() + 1 }, ''); }

// ---------- The five-minute clock ----------
const spell = n => n < 60 ? `${n} second${n === 1 ? '' : 's'}` : n < 90 ? 'a minute' : n < 150 ? 'two minutes' : `${Math.round(n / 60)} minutes`;
function clockText() {
  const t = Math.floor(state.ms / 1000);
  return t < 2 ? 'Just started' : t < 60 ? `${t} seconds so far` : t < 120 ? `1 minute ${t % 60 ? (t % 60) + ' s ' : ''}so far` : `${Math.floor(t / 60)} minutes so far`;
}
let last = 0;
function tick() {
  const now = performance.now();
  if (dialog.open && !document.hidden && ORDER.concat('calendar').includes(current?.dataset.step)) state.ms += Math.min(now - last, 1500);
  last = now;
  const text = clockText();
  dialog.querySelectorAll('.st-clock').forEach(c => { c.style.setProperty('--t', Math.min(state.ms / 300000, 1).toFixed(4)); if (c.lastChild.textContent !== text) c.lastChild.textContent = text; });
}

// ---------- Moving between screens ----------
let dialog, stage, current = null, opener = null, timer = 0, movedAt = 0, moving = [], scrollY0 = 0;
const depth = () => history.state?.d || 0;
const inset = (el) => { // the pressed block, as a hole in the whole screen
  const a = stage.getBoundingClientRect(), b = el?.isConnected ? el.getBoundingClientRect() : null;
  if (!b || !b.width || b.bottom < a.top || b.top > a.bottom) return 'inset(100% 0 0 0)';
  return `inset(${[b.top - a.top, a.right - b.right, a.bottom - b.bottom, b.left - a.left].map(n => Math.max(0, n).toFixed(1) + 'px').join(' ')})`;
};
function settle() { moving.splice(0).forEach(a => a.finish()); stage.querySelectorAll('.st-screen').forEach(x => { if (x !== current) x.remove(); }); }

function go(step, { origin, backwards = false, first = false, quick = false } = {}) {
  settle();
  stage.classList.add('st-quiet'); // the pointer rests where the last button was, so don't light up what's there now
  const old = current, el = SCREENS[step]();
  current = el;
  movedAt = performance.now();
  old?.setAttribute('inert', '');
  if (backwards) stage.prepend(el); else stage.append(el);
  dialog.setAttribute('aria-labelledby', 'st-q-' + step);
  el.fit?.();
  if (el.focusFirst) el.focusFirst(); else el.heading.focus({ preventScroll: true });
  tick();
  state.at = step; keep();
  say('step', { step, seconds: Math.round(state.ms / 1000) });
  const finish = () => { if (current === el) { dialog.style.background = getComputedStyle(el).backgroundColor; old?.remove(); } };
  if (still() || quick) { finish(); return; }

  if (backwards) { // the slab you're on shrinks back into the answer it came from
    const a = old.animate([{ clipPath: 'inset(0)' }, { clipPath: inset(el.origin?.()) }], { duration: 520, easing: EASE, fill: 'forwards' });
    moving.push(a); a.onfinish = finish;
    return;
  }
  const a = el.animate([{ clipPath: inset(origin) }, { clipPath: 'inset(0)' }], { duration: first ? 620 : 560, easing: EASE, fill: 'backwards' });
  moving.push(a); a.onfinish = finish;
  const rise = (list, from, delay, gap, duration = 520) => list.forEach((x, i) => moving.push(x.animate([from, { transform: 'none', opacity: 1 }], { duration, delay: delay + i * gap, easing: 'cubic-bezier(.16,.84,.24,1)', fill: 'backwards' })));
  rise([...el.querySelectorAll('.st-word>span')], { transform: 'translateY(112%)' }, 230, 22);
  rise([...el.querySelectorAll('.st-ask>:not(.st-q)')], { transform: 'translateY(16px)', opacity: 0 }, 420, 60, 420);
  const floor = el.querySelector('.st-floor');
  const blocks = floor.matches('.st-choices,.st-field') ? [...floor.children].filter(x => !x.matches('.st-warn')) : [floor];
  rise(blocks, { transform: 'translateY(101%)' }, 200, 55, 500);
  el.art?.arrive?.();
}

function forward(step, origin) {
  if (performance.now() - movedAt < 260) return; // a double tap shouldn't answer two questions
  go(step, { origin });
  history.pushState({ st: step, d: depth() + 1 }, '');
}
function back() {
  if (depth() > 1) history.back();
}
function setProduct(href) { // a different product means fresh answers, but the same person
  if (state.product && state.product !== href) { const { email, entry, ms, fromForm } = state; state = { ...blank(), email, entry, ms, fromForm }; state.product = href; state.askAgain = true; }
  state.product = href;
}

function open(from) {
  opener = from.button;
  state.entry ??= arrival;
  if (from.link) { setProduct(from.link); state.fromForm = true; }
  let step = state.askAgain ? 'email' : nextStep();
  delete state.askAgain;
  if (!from.link && !state.product) state.fromForm = false;
  keep();
  show();
  go(step, { origin: from.button, first: true });
  pathTo(step).forEach((st, i) => history.pushState({ st, d: i + 1 }, ''));
}
function show() {
  if (dialog.open) return;
  const root = document.documentElement, bar = innerWidth - root.clientWidth;
  root.style.overflow = 'hidden';
  if (bar) document.body.style.paddingRight = bar + 'px';
  dialog.style.background = 'transparent';
  scrollY0 = scrollY;
  dialog.showModal();
  size();
  last = performance.now();
  timer = setInterval(tick, 250);
}
function hide() {
  clearInterval(timer);
  settle(); current?.remove(); current = null;
  stage.getAnimations().forEach(a => a.cancel());
  if (dialog.open) dialog.close();
  document.documentElement.style.overflow = document.body.style.paddingRight = '';
  if (Math.abs(scrollY - scrollY0) > 2) scrollTo({ top: scrollY0, behavior: 'instant' });
  opener?.focus({ preventScroll: true });
  say('step', { step: 'closed', seconds: Math.round(state.ms / 1000) });
}
let closing = false;
function close({ fromHistory = false } = {}) {
  if (!dialog.open || closing) return;
  closing = true; keep();
  const d = depth();
  if (!fromHistory && d) history.go(-d); // leave the page's own history as we found it
  const end = () => { closing = false; hide(); };
  if (still()) return end();
  dialog.style.background = 'transparent';
  stage.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 460, easing: 'cubic-bezier(.6,0,.6,1)', fill: 'forwards' }).onfinish = end; // the slab drops away
}

// The phone's keyboard shrinks what you can see; the floor stays right above it.
function size() {
  const v = window.visualViewport;
  dialog.style.setProperty('--st-h', (v ? v.height * (v.scale || 1) : innerHeight) + 'px');
  dialog.style.setProperty('--st-y', (v && v.scale <= 1.01 ? v.offsetTop : 0) + 'px');
  current?.fit?.();
}

// ---------- Wiring ----------
export function mountStart() {
  recall();
  stage = h('div.st-stage');
  let px, py;
  stage.addEventListener('pointermove', e => { if (px !== undefined && Math.hypot(e.screenX - px, e.screenY - py) > 3) stage.classList.remove('st-quiet'); px = e.screenX; py = e.screenY; });
  dialog = h('dialog.st-dialog', { closedby: 'none' }, stage); // closedby: a phone's back gesture goes to history, one step back
  document.body.append(dialog);
  window.visualViewport?.addEventListener('resize', size);
  window.visualViewport?.addEventListener('scroll', size);
  addEventListener('resize', size);

  // Forms on the page
  let typing = false;
  const forms = [...document.querySelectorAll('form[data-start]')];
  const heard = () => { const on = forms.some(f => f.elements.product.value.trim()); if (on !== typing) say('typing', { on: typing = on }); };
  forms.forEach(form => {
    const input = form.elements.product, button = form.querySelector('button'), err = form.querySelector('.st-err');
    const bad = text => { err.textContent = text; input.toggleAttribute('aria-invalid', !!text); if (text) input.setAttribute('aria-invalid', 'true'); };
    input.addEventListener('input', () => { heard(); if (err.textContent && !readLink(input.value).error) bad(''); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const r = readLink(input.value);
      bad(r.error || '');
      if (r.error) return input.focus();
      open({ button, link: r.href });
    });
  });
  heard();
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-open-start]');
    if (b) { e.preventDefault(); open({ button: b }); }
  });

  // Keys inside the flow
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.matches('input')) return;
    if (current?.keys?.(e)) e.preventDefault();
  });
  // Older Chrome on Android sends the back gesture here instead of to history.
  dialog.addEventListener('cancel', e => { e.preventDefault(); if (closing) return; if (depth() > 1) history.back(); else close(); });
  dialog.addEventListener('close', () => { if (current && !closing) hide(); });

  addEventListener('popstate', e => {
    const to = e.state?.st;
    if (!to) { if (dialog.open) close({ fromHistory: true }); return; }
    const here = pathTo(current?.dataset.step || to), reachable = ORDER.slice(0, ORDER.indexOf(to) < 0 ? 5 : ORDER.indexOf(to)).every(k => answered[k]()) && (to !== 'done' || state.finished || !config().calendarUrl);
    const step = reachable ? to : nextStep();
    if (closing) return;
    if (!dialog.open) { show(); go(step, { quick: true }); return; }
    if (step === current?.dataset.step) return;
    go(step, { backwards: here.includes(step), origin: null });
  });
  addEventListener('online', () => { if (save === 'failed' || state.unsent) send(state.lastEvent || 'answers'); });

  // A refresh half way through keeps your place
  if (history.state?.st && (state.product || history.state.st === 'link')) { show(); go(history.state.st === 'done' && !state.finished && config().calendarUrl ? nextStep() : history.state.st, { quick: true }); }
}
