/*
  The sample teardown. An invented product, one new user, five minutes, played twice.

  Everything on screen is worked out from one number, `f` (seconds into the film), so playing,
  pausing and dragging backwards all use the same code. Each film second maps to a moment in the
  five-minute session through `warp`, because the film slows down where there is something to read.

  To change the words, edit STORY and the scene markup below it.
*/

const FIVE = 300; // seconds in the session
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- the story: two versions of the same five minutes ---------- */

// moment: at = film second it starts, t = session second, show = film second where everything is visible.
// mark: what gets drawn, on which element (data-a name). draw = film second the pen goes down.
const STORY = {
  broken: {
    name: 'As it was', end: 27, gone: 22,
    warp: [[0, 0], [3.5, 8], [4, 12], [9.2, 46], [9.8, 50], [15, 124], [15.6, 130], [21.4, 214], [22, 220], [25.6, 264], [27, 300]],
    moments: [
      { at: 0, t: 0, show: 3, label: 'the ad', think: 'Yes. That’s me, every Friday.', thinkAt: .5,
        note: 'Good ad. One plain promise.', mark: 'under', on: 'promise', draw: 1.5 },
      { at: 4, t: 12, show: 6.4, label: 'the page', think: 'Wait, is this the invoice thing?', thinkAt: 4.7,
        note: 'The ad said invoices. This page never does.', mark: 'strike', on: 'claim', draw: 5.4 },
      { at: 9.8, t: 50, show: 14, label: 'the sign-up', think: 'A card? I haven’t seen anything yet.', thinkAt: 12,
        note: 'Three questions and a card, and nothing has worked yet.', mark: 'circle', on: 'card', draw: 12.7 },
      { at: 15.6, t: 130, show: 20.9, label: 'the first screen', think: 'Help me how? You tell me.', thinkAt: 16.6,
        note: 'A blank box is homework. Show them their late invoices.', mark: 'arrow', on: 'ask', draw: 19.6 },
      { at: 22, t: 220, show: 25.2, label: 'gone', think: 'I’ll just email them myself.', thinkAt: 22.7,
        note: 'Gone at 3:40. You still paid for the click.', mark: 'cross', on: null, draw: 23.3 }
    ],
    cursor: [[0, 'ad', -3, 1.6], [.6, 'ad', -4, 1], [2.4, 'promise', 2, 3], [3.2, 'adgo'], [3.6, 'adgo'],
      [4.6, 'claim', 6, 5], [5.6, 'claim', -5, 2.5], [6.6, 'claim', 9, 6], [7.7, 'claim', 7, 7], [8.5, 'go', 3, 2.4], [9.1, 'go'], [9.9, 'go'],
      [10.5, 'co'], [11.1, 'co', 1, .4], [11.6, 'size'], [12, 'role'], [12.6, 'card', 2, .4], [13.4, 'card', 6, 3.4], [14, 'card', 7.5, 3], [14.3, 'card', 1, .3], [14.8, 'next'], [15.3, 'next'],
      [16.4, 'ask', 6, -5], [17, 'ask', -2, .2], [19, 'ask', 1, 1.6], [20.4, 'ask', 4, 3], [21.1, 'x', 1, 2.2], [21.8, 'x'], [27, 'x']],
    clicks: [3.5, 9.2, 10.55, 11.65, 12.05, 14.35, 15, 17, 21.95]
  },
  fixed: {
    name: 'Fixed', end: 25.6, gone: Infinity,
    warp: [[0, 0], [2.6, 7], [3.1, 12], [6.9, 31], [7.4, 35], [10.7, 58], [11.4, 65], [15.7, 104], [16.3, 110], [19.2, 134], [23.4, 262], [25.6, 300]],
    moments: [
      { at: 0, t: 0, show: 2.2, label: 'the ad', think: 'Yes. That’s me, every Friday.', thinkAt: .2,
        note: 'Same ad. We didn’t touch it.', mark: 'under', on: 'promise', draw: .7 },
      { at: 3.1, t: 12, show: 6.2, label: 'the page', think: 'Right. This is the thing.', thinkAt: 3.6,
        note: 'The page says what the ad said, then shows how.', mark: 'under', on: 'claim', draw: 4.2 },
      { at: 7.4, t: 35, show: 9.6, label: 'the sign-up', think: 'One button? Fine.', thinkAt: 7.9,
        note: 'One step. The card can wait until it has earned it.', mark: 'circle', on: 'join', draw: 8.4 },
      { at: 11.4, t: 65, show: 14.8, label: 'the first screen', think: 'Oh. That’s my actual money.', thinkAt: 12.4,
        note: 'The first screen does the job. No blank box.', mark: 'circle', on: 'sum', draw: 13.1 },
      { at: 16.3, t: 110, show: 18.8, label: 'first reminder sent', think: 'Sent. That was easy.', thinkAt: 16.8,
        note: 'First one sent at 1:50. This is what the ad was for.', mark: 'circle', on: 'sent', draw: 17.3 },
      { at: 23.5, t: 264, show: 25.6, label: 'still here', think: 'What else can it do?', thinkAt: 23.7,
        note: 'Five minutes in, and still here.', mark: 'under', on: 'weekly', draw: 24, hidden: true }
    ],
    cursor: [[0, 'ad', -3, 1.6], [.9, 'promise', 2, 3], [2.3, 'adgo'], [2.7, 'adgo'],
      [3.7, 'claim', 4, 6], [4.8, 'proof', 3, 4], [5.8, 'proof', 1, 2], [6.7, 'go'], [7.4, 'go'],
      [8.4, 'join', 6, 3], [9.7, 'join'], [11.3, 'join'],
      [12.3, 'sum', 7, 3], [14, 'letter', 2, 1], [15.6, 'send'], [19.2, 'send'], [19.8, 'send', 1, 3], [20.3, 'send'], [21, 'send', 1, 2.4], [21.4, 'send'], [22.6, 'weekly'], [23.4, 'weekly'], [24.4, 'weekly', 8, 2]],
    clicks: [2.6, 6.9, 9.8, 16.2, 20.35, 21.45, 22.7]
  }
};

/* ---------- the invented product ---------- */

const logo = '<span class="tdp-logo"><i></i>Example AI</span>';

const AD = `
  <div class="tdp-feed">
    <div class="tdp-side"><i></i><i></i><i></i><i></i></div>
    <div class="tdp-ghost tdp-ghost--top"><i></i><i></i></div>
    <article class="tdp-ad" data-a="ad">
      <header><span class="tdp-ava"></span><span><b>Example AI</b><small>Sponsored</small></span></header>
      <div class="tdp-art">
        <p><span>Stop chasing </span><span data-a="promise">late invoices.</span></p>
        <div class="tdp-slips" aria-hidden="true"><i></i><i></i><i><b>Late</b></i></div>
      </div>
      <footer><span>Get paid without the awkward emails.</span><span class="tdp-btn" data-a="adgo">Try it free</span></footer>
    </article>
    <div class="tdp-ghost"><i></i><i></i></div>
  </div>`;

const LETTERS = [
  ['Harbour Café', '$1,240', '31 days late', 'Hi Sam, a quick nudge about May’s flowers. Invoice 208 for $1,240 is 31 days late. You can pay it here. Thank you, June'],
  ['Finch Studio', '$860', '19 days late', 'Hi Priya, just a reminder that invoice 214 for $860 is 19 days late. You can pay it here. Thank you, June'],
  ['Olive Dental', '$2,300', '12 days late', 'Hi Marcus, invoice 219 for $2,300 slipped past its date. It’s 12 days late. You can pay it here. Thank you, June']
];

// Each scene: from = film second it cuts in, cam = camera moves [film second, look at, zoom on desktop, zoom on phone],
// scroll = [film second, distance in em], live = anything that changes while it plays.
const SCENES = {
  broken: [
    { from: 0, html: AD, cam: [[0, 'ad', 1, 1], [2.4, null, 1.1, 1]] },
    { from: 3.7, cls: 'tdp-land',
      html: `
        <nav class="tdp-nav">${logo}<span class="tdp-links"><span>Platform</span><span>Solutions</span><span>Resources</span><span>Company</span></span><span class="tdp-btn tdp-btn--s">Get started</span></nav>
        <div class="tdp-hero" data-a="hero">
          <h4><span data-a="claim">The agentic <br>finance platform</span> <span>for modern teams</span></h4>
          <p>Orchestrate receivables with autonomous intelligence, and bring every revenue workflow into one connected layer.</p>
          <div class="tdp-row"><span class="tdp-btn" data-a="go">Get started</span><span class="tdp-btn tdp-btn--o">Book a demo</span></div>
        </div>
        <div class="tdp-flow"><span>Ingest</span><i></i><span>Reason</span><i></i><span class="on">Orchestrate</span><i></i><span>Act</span></div>
        <div class="tdp-three">
          <div><b>Autonomous workflows</b><p>Agents that plan, reason and act across your stack.</p></div>
          <div><b>Unified intelligence</b><p>One contextual layer for every finance signal.</p></div>
          <div><b>Control at scale</b><p>Policies and approvals for teams of any shape.</p></div>
        </div>
        <div class="tdp-band">Finance, reimagined for the age of agents.</div>`,
      cam: [[3.7, null, 1, 1], [5.4, null, 1.04, 1], [6.5, null, 1.04, 1], [7, null, 1, 1], [8.4, null, 1, 1], [9.2, null, 1, 1]],
      scroll: [[6.5, 0], [7.2, 17], [7.6, 17], [7.9, 13], [8.4, 0]],
      live(f, q) { fadeUp(f, 3.75, [q('hero')]); hover(q('go'), f > 8.9); } },
    { from: 9.5, cls: 'tdp-join',
      html: `
        <div class="tdp-card">
          <header>${logo}<small>Step 1 of 4</small></header>
          <h4>Set up your workspace</h4>
          <label><small>Company name</small><span class="tdp-in" data-a="co"></span></label>
          <div class="tdp-duo">
            <label><small>Company size</small><span class="tdp-in tdp-in--pick" data-a="size">Select</span></label>
            <label><small>Your role</small><span class="tdp-in tdp-in--pick" data-a="role">Select</span></label>
          </div>
          <label><small>Card number</small><span class="tdp-in" data-a="card"></span></label>
          <span class="tdp-btn tdp-btn--w" data-a="next">Continue</span>
          <small class="tdp-fine">Your 14-day trial starts today. Cancel any time.</small>
        </div>`,
      cam: [[9.5, null, 1, 1], [12.4, null, 1, 1], [13.2, null, 1.05, 1], [14.3, null, 1.05, 1], [14.9, null, 1, 1]],
      live(f, q) {
        field(q('co'), typed(f, [[10.6, 'June Flowers', .55]]), f > 10.5 && f < 11.6, f, '');
        pick(q('size'), f > 11.8, '1 to 10'); pick(q('role'), f > 12.15, 'Owner');
        field(q('card'), typed(f, [[14.4, '•••• •••• •••• 4021', .35]]), f > 12.6 && f < 14.9, f, '0000 0000 0000 0000');
        hover(q('next'), f > 14.75);
      } },
    { from: 15.3, cls: 'tdp-chat',
      html: `
        <aside>${logo}<span class="on">New chat</span><span>Workflows</span><span>Agents</span><span>Data sources</span><span>Settings</span></aside>
        <div class="tdp-main">
          <h4 data-a="how">How can I help you today?</h4>
          <span class="tdp-in tdp-ask" data-a="ask"></span>
          <small class="tdp-fine">Example AI can make mistakes. Check important information.</small>
        </div>`,
      cam: [[15.3, null, 1, 1], [21.2, null, 1, 1]],
      live(f, q) {
        field(q('ask'), typed(f, [[17.2, 'chase my late inv', .7], [18.2, 'cha', .35], [18.6, 'what do you do', .55], [19.5, '', .4]]), f > 17 && f < 21, f, 'Ask me anything');
      } }
  ],
  fixed: [
    { from: 0, html: AD, cam: [[0, 'ad', 1, 1], [1.5, null, 1.1, 1]] },
    { from: 2.8, cls: 'tdp-land tdp-land--good',
      html: `
        <nav class="tdp-nav">${logo}<span class="tdp-links"></span><span>Sign in</span></nav>
        <div class="tdp-split">
          <div data-a="hero">
            <h4><span>Stop chasing </span><span data-a="claim">late invoices.</span></h4>
            <p>We find the ones that are late and write the reminder. You press send.</p>
            <span class="tdp-btn tdp-btn--l" data-a="go">Find my late invoices</span>
          </div>
          <div class="tdp-proof" data-a="proof">
            <header><b>Harbour Café</b><span>31 days late</span></header>
            <p>Hi Sam, a quick nudge about May’s flowers. Invoice 208 for $1,240 is 31 days late.</p>
            <footer><span>Written for you</span><b>Send</b></footer>
          </div>
        </div>`,
      cam: [[2.8, null, 1, 1]],
      live(f, q) { fadeUp(f, 2.85, [q('hero')]); fadeUp(f, 4.3, [q('proof')]); hover(q('go'), f > 6.5); } },
    { from: 7.1, cls: 'tdp-join tdp-join--good',
      html: `
        <div class="tdp-card">
          <header>${logo}</header>
          <h4>Which inbox do you send invoices from?</h4>
          <p>We look for the ones nobody has paid. Nothing goes out until you say so.</p>
          <span class="tdp-btn tdp-btn--l tdp-btn--w" data-a="join"><i data-a="load"></i><span data-a="jointext">Connect my email</span></span>
          <small class="tdp-fine">That’s the whole sign-up. No card.</small>
        </div>`,
      cam: [[7.1, null, 1, 1]],
      live(f, q) {
        const p = prog(f, 9.85, 1.1);
        set(q('load'), 'transform', `scaleX(${p.toFixed(3)})`);
        text(q('jointext'), f < 9.85 ? 'Connect my email' : p < 1 ? 'Reading your invoices' : 'Found 3 late ones');
        hover(q('join'), f > 9.5);
      } },
    { from: 11.2, cls: 'tdp-owed',
      html: `
        <nav class="tdp-nav">${logo}<span class="tdp-links"></span><span>June Flowers</span></nav>
        <div class="tdp-money">
          <div class="tdp-list">
            <h4>You are owed <b data-a="sum">$4,400.</b></h4>
            <ul>${LETTERS.map(([who, sum, late], i) => `<li data-a="row${i}"><span><b>${who}</b><small>${late}</small></span><em>${sum}</em><span class="tdp-state" data-a="${i ? 'state' + i : 'sent'}">Reminder ready</span></li>`).join('')}</ul>
          </div>
          <div class="tdp-letter" data-a="letter">
            <small data-a="to"></small><p data-a="body"></p>
            <span class="tdp-btn tdp-btn--l tdp-btn--w" data-a="send">Send reminder</span>
            <span class="tdp-weekly" data-a="weekly"><i data-a="knob"></i>Check again every Friday</span>
          </div>
        </div>`,
      cam: [[11.2, null, 1, 1]],
      live(f, q) {
        const n = easeOut(prog(f, 11.4, .9)) * 4400;
        text(q('sum'), `$${Math.round(n / 10) * 10 >= 1000 ? (Math.round(n / 10) * 10).toLocaleString('en-US') : Math.round(n / 10) * 10}.`);
        const sentAt = [16.3, 20.4, 21.5];
        const on = f < 19.4 ? 0 : f < 20.8 ? 1 : 2;
        LETTERS.forEach((l, i) => {
          fadeUp(f, 11.9 + i * .14, [q('row' + i)]);
          const done = f >= sentAt[i];
          text(q(i ? 'state' + i : 'sent'), done ? 'Sent' : 'Reminder ready');
          flag(q(i ? 'state' + i : 'sent'), 'done', done);
          flag(q('row' + i), 'on', i === on && f < 21.9);
        });
        text(q('to'), `To ${LETTERS[on][0]}`); text(q('body'), LETTERS[on][3]);
        fadeUp(f, 12.4, [q('letter')]);
        const done = f >= sentAt[on];
        text(q('send'), done ? (on === 2 ? 'All three sent' : 'Sent') : 'Send reminder');
        flag(q('send'), 'done', done); hover(q('send'), f > 15.4 && !done);
        const w = prog(f, 21.8, .35);
        set(q('weekly'), 'opacity', w.toFixed(2)); flag(q('weekly'), 'on', f > 22.75); flag(q('letter'), 'fin', f > 21.8);
      } }
  ]
};

/* ---------- small helpers ---------- */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (f, from, dur) => clamp((f - from) / dur);
const easeOut = p => 1 - (1 - p) ** 3;
const easeIO = p => (p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const mix = (a, b, p) => a + (b - a) * p;
const clockOf = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// Write to the page only when something has changed.
function set(el, prop, v) { const m = el._td || (el._td = {}); if (m[prop] !== v) { m[prop] = v; el.style[prop] = v; } }
function text(el, v) { if (el._txt !== v) { el._txt = v; el.textContent = v; } }
function flag(el, name, on) { const k = '_f' + name; if (el[k] !== on) { el[k] = on; el.classList.toggle(name, on); } }
const hover = (el, on) => flag(el, 'hover', on);

function fadeUp(f, at, els) {
  els.forEach((el, i) => {
    const p = easeOut(prog(f, at + i * .08, .45));
    set(el, 'opacity', p.toFixed(3)); set(el, 'transform', p < 1 ? `translateY(${((1 - p) * 1.1).toFixed(3)}em)` : 'none');
  });
}

// Typing and deleting: each step is [film second, text to end up with, how long it takes].
function typed(f, steps) {
  let now = '';
  for (const [at, to, dur] of steps) {
    if (f < at) break;
    let same = 0; while (same < now.length && now[same] === to[same]) same++;
    const total = (now.length - same) + (to.length - same), done = Math.round(prog(f, at, dur) * total);
    const cut = now.length - same;
    now = done < cut ? now.slice(0, now.length - done) : to.slice(0, same + done - cut);
  }
  return now;
}
function field(el, value, focus, f, hint) {
  flag(el, 'focus', focus); flag(el, 'empty', !value);
  flag(el, 'caret', focus && (f * 1.9) % 1 < .62);
  text(el, value || hint || '\u00a0');
}
function pick(el, on, value) { flag(el, 'empty', !on); text(el, on ? value : 'Select'); }

// Read a list of [film second, value...] keys at f, with easing between them.
function track(keys, f) {
  if (f <= keys[0][0]) return [keys[0], keys[0], 0];
  for (let i = 1; i < keys.length; i++) if (f < keys[i][0]) return [keys[i - 1], keys[i], easeIO((f - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))];
  const last = keys[keys.length - 1]; return [last, last, 0];
}
function warp(keys, v, from, to) {
  for (let i = 1; i < keys.length; i++) if (v <= keys[i][from] || i === keys.length - 1) {
    const a = keys[i - 1], b = keys[i]; return mix(a[to], b[to], clamp((v - a[from]) / (b[from] - a[from])));
  }
}
const toSession = (s, f) => warp(s.warp, f, 0, 1);
const toFilm = (s, t) => warp(s.warp, t, 1, 0);

/* ---------- the orange pen ----------
   Marks are drawn as filled brush shapes with pressure, so they look made by a hand. */

function penLine(x0, y0, x1, y1, bend, seed) {
  const pts = [], len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  for (let i = 0; i <= 40; i++) {
    const s = i / 40, o = Math.sin(s * Math.PI) * bend * len + Math.sin(s * 9 + seed) * len * .004;
    pts.push([mix(x0, x1, s) + nx * o, mix(y0, y1, s) + ny * o]);
  }
  return pts;
}
function penRing(b, padX, padY, seed) {
  const pts = [], cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  for (let i = 0; i <= 84; i++) {
    const s = i / 84, a = -2.5 + s * (Math.PI * 2 + .62);
    const k = 1.05 - s * .075 + Math.sin(a * 2 + seed) * .018, q = 2.6; // a slightly squared oval
    const c = Math.cos(a), n = Math.sin(a), r = (Math.abs(c) ** q + Math.abs(n) ** q) ** (-1 / q);
    pts.push([cx + c * r * (b.w / 2 + padX) * k, cy + n * r * (b.h / 2 + padY) * k - c * padY * .3]);
  }
  return pts;
}
function strokesFor(type, b, em, view) {
  if (type === 'circle') return b.h > em * 3.2 // big numerals carry empty space above and below, so aim inside it
    ? [penRing({ ...b, y: b.y + b.h * .13, h: b.h * .78 }, em * .9, em * .55, 1.3)] : [penRing(b, em * .95, em * .52, 1.3)];
  if (type === 'strike') return view.phone // two lines of type on a phone, one on a desktop
    ? [penLine(b.x - em * .4, b.y + b.h * .33, b.x + b.w * .8, b.y + b.h * .25, .012, 2), penLine(b.x - em * .3, b.y + b.h * .82, b.x + b.w + em * .5, b.y + b.h * .74, .01, 4)]
    : [penLine(b.x - em * .7, b.y + b.h * .62, b.x + b.w + em * .8, b.y + b.h * .5, .01, 2)];
  if (type === 'under') return [
    penLine(b.x - em * .3, b.y + b.h + em * .22, b.x + b.w + em * .5, b.y + b.h + em * .02, .012, 2),
    penLine(b.x + b.w + em * .1, b.y + b.h + em * .46, b.x + b.w * .22, b.y + b.h + em * .72, -.012, 4)];
  if (type === 'arrow') {
    const x = b.x + b.w * .3, y = b.y + b.h + em * .5, h = view.phone ? 5.6 : 6.4;
    return [penLine(x + em * 7, y + em * h, x, y, -.2, 1), penLine(x - em * .1, y + em * .1, x - em * .5, y + em * 2.1, .06, 2), penLine(x, y, x + em * 2.1, y + em * .5, -.06, 3)];
  }
  // cross, over the empty screen
  const { w, h } = view, k = view.phone ? .26 : .2, r = Math.min(w, h) * k * 1.5, cx = w * .5, cy = h * .46;
  return [penLine(cx - r, cy - r * .82, cx + r * 1.04, cy + r * .86, .03, 1), penLine(cx + r * .94, cy - r * .9, cx - r * .98, cy + r * .84, -.04, 5)];
}
function brush(pts, p, size) {
  const n = Math.floor((pts.length - 1) * p); if (n < 2) return '';
  const span = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) / size; // so pressure changes at the same pace in long and short strokes
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], s = i / (pts.length - 1);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    const press = (.82 + .16 * Math.sin(i * span * .07 + .9) + .06 * Math.sin(i * span * .31)) * Math.min(1, .55 + s * 8) * Math.min(1, .3 + (1 - s) * 6);
    const w = size * press;
    L.push(`${(pts[i][0] + nx * w).toFixed(1)} ${(pts[i][1] + ny * w).toFixed(1)}`);
    R.unshift(`${(pts[i][0] - nx * w).toFixed(1)} ${(pts[i][1] - ny * w).toFixed(1)}`);
  }
  return `M${L.join('L')}L${R.join('L')}Z`;
}

/* ---------- one screen: the product, the cursor, the marks and the note ---------- */

class Screen {
  // only: build just the scene a single still needs.
  constructor(version, only) {
    this.s = STORY[version];
    this.scenes = SCENES[version].map((sc, i) => ({ ...sc, i })).filter((sc, i) => only == null || i === only);
    const el = this.el = document.createElement('div');
    el.className = 'td-view'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="td-bar"><span class="td-tab" data-a="tab"><span data-a="tabname">Your feed</span><i data-a="x"></i></span><span class="td-label">An invented product, to show you what you’d get.</span></div>
      <div class="td-stage"><div class="td-cam">${this.scenes.map(sc => `<div class="td-scene ${sc.cls || ''}"><div class="td-scroll">${sc.html}<svg class="td-pen"></svg></div></div>`).join('')}</div><svg class="td-pen td-pen--view"></svg></div>
      <div class="td-cursor"><svg viewBox="0 0 24 30"><path d="M2 2v22.5l6-5.4 3.9 8.6 4-1.8-3.8-8.4 8-.7z"/></svg><i></i></div>
      <p class="td-note"><span></span></p>`;
    this.$ = s => el.querySelector(s);
    this.names = {}; el.querySelectorAll('[data-a]').forEach(n => { this.names[n.dataset.a] = n; });
    el.querySelectorAll('.td-scene').forEach((n, i) => { this.scenes[i].el = n; this.scenes[i].roll = n.firstElementChild; this.scenes[i].pen = n.querySelector('.td-pen'); });
    this.q = n => this.names[n];
    this.stage = this.$('.td-stage'); this.cam = this.$('.td-cam'); this.cursor = this.$('.td-cursor'); this.note = this.$('.td-note');
  }

  // Measure once per size, so playing never has to read the layout.
  measure() {
    const W = this.stage.clientWidth, H = this.stage.clientHeight; if (!W || !H) return false;
    this.stage.style.setProperty('--h', H + 'px'); // full-height pages in the product use this
    this.W = W; this.H = H; this.phone = W < 600; this.top = this.stage.offsetTop;
    this.em = parseFloat(getComputedStyle(this.cam).fontSize); this.box = {};
    // Every line of text at its fullest, so nothing is measured half typed.
    for (const sc of this.scenes) sc.live?.(Math.min(this.s.end, sc.from + 9), this.q);
    for (const [name, n] of Object.entries(this.names)) {
      let x = 0, y = 0, e = n; const sc = this.scenes.find(k => k.el.contains(n)), stop = sc ? sc.roll : this.el;
      while (e && e !== stop) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      this.box[name] = { x, y, w: n.offsetWidth, h: n.offsetHeight, sc };
    }
    this.cursorAt = this.s.cursor.filter(k => this.box[k[1]]).map(([f, name, dx = 0, dy = 0]) => {
      const b = this.box[name], btn = this.names[name].matches('.tdp-btn'); // press buttons off-centre, so the words stay readable
      const x = b.x + b.w * (btn ? .88 : .5), y = b.y + b.h * (btn ? .74 : .55), m = this.phone ? .5 : 1;
      if (!b.sc) return [f, x + dx * this.em, y + dy * this.em];
      const c = this.camera(b.sc, f), roll = this.rollAt(b.sc, f);
      return [f, clamp((x + dx * m * this.em) * c.z + c.x, 6, W - 16), clamp((y - roll + dy * m * this.em) * c.z + c.y, 6, H - 16) + this.top];
    });
    this.marks = this.s.moments.map(m => {
      const b = m.on ? this.box[m.on] : { x: 0, y: 0, w: W, h: H }; if (!b) return null;
      const svg = m.on ? b.sc.pen : this.$('.td-pen--view');
      let path = svg.querySelector(`[data-m="${m.at}"]`);
      if (!path) { path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.dataset.m = m.at; svg.append(path); }
      const strokes = strokesFor(m.mark, b, this.em, { w: W, h: H, phone: this.phone });
      const len = strokes.map(p => p.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0));
      return { m, path, strokes, len, sum: len.reduce((a, b) => a + b, 0), size: m.on ? this.em * (this.phone ? .2 : .19) : Math.min(W, H) * .02 };
    });
    return true;
  }
  rollAt(sc, f) { if (!sc.scroll) return 0; const [a, b, p] = track(sc.scroll, f); return mix(a[1], b[1], p) * this.em * (this.phone ? 1.25 : 1); }
  camera(sc, f) {
    const at = k => { const b = k[1] && this.box[k[1]]; const z = this.phone ? k[3] : k[2]; return b ? [b.x + b.w / 2, b.y + b.h / 2, z] : [this.W / 2, this.H / 2, z]; };
    const [ka, kb, p] = track(sc.cam, f), a = at(ka), b = at(kb), z = mix(a[2], b[2], p), hold = (v, L) => clamp(L / 2 - v * z, L - L * z, 0);
    return { z, x: hold(mix(a[0], b[0], p), this.W), y: hold(mix(a[1], b[1], p), this.H) };
  }

  render(f) {
    if (!this.box) return;
    const s = this.s, live = this.scenes.filter(sc => sc.from <= f).pop() || this.scenes[0];
    // the page on show
    for (const sc of this.scenes) set(sc.el, 'visibility', sc === live ? 'inherit' : 'hidden');
    const c = this.camera(live, f); live.live?.(f, this.q);
    set(this.cam, 'transform', `translate(${c.x.toFixed(2)}px,${c.y.toFixed(2)}px) scale(${c.z.toFixed(4)})`);
    set(live.roll, 'transform', `translateY(${(-this.rollAt(live, f)).toFixed(1)}px)`);
    // the tab, and closing it
    const shut = easeOut(prog(f, s.gone, .4));
    text(this.q('tabname'), live.i ? 'Example AI' : 'Your feed');
    set(this.q('tab'), 'opacity', (1 - shut).toFixed(2)); set(this.q('tab'), 'transform', `translateY(${(shut * 100).toFixed(0)}%)`);
    flag(this.q('x'), 'hover', f > s.gone - .5 && f < s.gone + 1);
    set(this.stage, 'backgroundColor', shut > .02 ? 'transparent' : '#fff');
    set(this.cam, 'opacity', (1 - shut).toFixed(3)); set(this.cam, 'clipPath', shut ? `inset(0 0 ${(shut * 100).toFixed(1)}% 0)` : 'none');
    // the cursor, or a fingertip on a phone
    const [ka, kb, p] = track(this.cursorAt, f), bow = Math.sin(p * Math.PI) * Math.min(26, Math.hypot(kb[1] - ka[1], kb[2] - ka[2]) * .1);
    const click = s.clicks.find(k => f >= k - .08 && f < k + .4), hit = click == null ? 0 : prog(f, click - .08, .48);
    set(this.cursor, 'transform', `translate(${(mix(ka[1], kb[1], p) + bow * .4).toFixed(1)}px,${(mix(ka[2], kb[2], p) + bow).toFixed(1)}px)`);
    set(this.cursor, 'opacity', (1 - prog(f, s.gone + .15, .3)).toFixed(2));
    set(this.cursor.firstElementChild, 'transform', `scale(${(1 - Math.sin(clamp(hit * 2.4) * Math.PI) * .2).toFixed(3)})`);
    set(this.cursor.lastElementChild, 'transform', `scale(${(.3 + easeOut(hit)).toFixed(3)})`); set(this.cursor.lastElementChild, 'opacity', hit ? (1 - hit).toFixed(2) : '0');
    // the marks and the note
    const now = momentAt(s, f);
    for (const k of this.marks) {
      if (!k) continue;
      const on = k.m === now, at = `${this.W}x${this.H}`, dur = k.strokes.length > 1 ? .75 : .85, q = on ? easeIO(prog(f, k.m.draw, dur)) : 0, key = q.toFixed(3);
      if (k.path._p === key + at) continue; k.path._p = key + at;
      let left = q * k.sum; k.path.setAttribute('d', q ? k.strokes.map((pts, i) => { const d = brush(pts, clamp(left / k.len[i]), k.size); left -= k.len[i]; return d; }).join('') : '');
    }
    const next = s.moments[s.moments.indexOf(now) + 1], away = next ? prog(f, next.at - .55, .25) : now === s.moments.at(-1) && s.gone < f ? prog(f, 25.5, .25) : 0;
    const n = easeOut(prog(f, now.draw + .45, .5));
    text(this.note.firstElementChild, now.note);
    set(this.note, 'clipPath', `inset(0 ${((1 - n) * 100).toFixed(1)}% 0 0)`); set(this.note, 'opacity', (1 - away).toFixed(2)); set(this.note, 'visibility', n && away < 1 ? 'inherit' : 'hidden');
  }
}
const momentAt = (s, f) => s.moments.filter(m => m.at <= f + .001).pop();

/* ---------- the player ---------- */

const PERSON = `<svg viewBox="0 0 20 40"><circle cx="10" cy="5" r="4.2"/><path d="M5.6 10.6h8.8v15.6H5.6z"/><path class="l" d="M6 25h3.7v15H6z"/><path class="r" d="M10.3 25H14v15h-3.7z"/></svg>`;
const ICON = {
  play: '<path d="M6 3l15 9-15 9z"/>', pause: '<path d="M5 3h5v18H5zM14 3h5v18h-5z"/>',
  again: '<path d="M12 3a9 9 0 1 1-8.6 6.3l2.9.9A6 6 0 1 0 12 6v4L5.5 5.2 12 .5z"/>',
  back: '<path d="M4 3h3.4v18H4zM21 3v18L8.6 12z"/>', next: '<path d="M16.6 3H20v18h-3.4zM3 3v18l12.4-9z"/>'
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

function buildPlayer(host) {
  const lane = (v, ends) => `
    <div class="td-lane" data-v="${v}">
      <input type="range" min="0" max="${FIVE}" step="1" value="0" aria-label="${v === 'broken' ? 'The first visit as it was' : 'The same visit, fixed'}, drag to any second">
      <div class="td-line" aria-hidden="true"><i class="td-fill"></i>${STORY[v].moments.filter(m => !m.hidden).map(m => `<i class="td-tick" style="left:${m.t / 3}%"></i>`).join('')}<i class="td-head"></i><span class="td-person">${PERSON}</span></div>
      <p aria-hidden="true"><b>${STORY[v].name}</b>${ends}</p>
    </div>`;
  host.innerHTML = `
    <div class="td-player" role="group" aria-label="Sample recording player">
      <p class="td-clock" aria-hidden="true"></p>
      <p class="td-think" aria-hidden="true"></p>
      <div class="td-screen"><button class="td-again" type="button" hidden><span>Play it again, fixed</span>${icon('play')}</button></div>
      <div class="td-ctrl">
        <div class="td-keys"><button type="button" class="td-play" aria-label="Play">${icon('play')}</button><button type="button" class="td-back" aria-label="Previous moment">${icon('back')}</button><button type="button" class="td-next" aria-label="Next moment">${icon('next')}</button></div>
        <div class="td-pick" role="group" aria-label="Which version"><button type="button" data-v="broken" aria-pressed="true">As it was</button><button type="button" data-v="fixed" aria-pressed="false">Play it fixed</button></div>
      </div>
      <div class="td-lanes">
        ${lane('broken', `<span class="td-end" data-t="220" style="left:${220 / 3}%">Gone at 3:40</span>`)}
        ${lane('fixed', `<span class="td-end" data-t="110" style="left:${110 / 3}%"><span class="td-wide">First reminder sent</span><span class="td-slim">Sent</span> at 1:50</span><span class="td-end td-end--r" data-t="300">Still here<span class="td-wide"> at 5:00</span></span>`)}
      </div>
    </div>`;
  const $ = s => host.querySelector(s), box = $('.td-screen'), again = $('.td-again'), think = $('.td-think'), clock = $('.td-clock'), playBtn = $('.td-play'), pickFixed = $('.td-pick [data-v=fixed]');
  const screens = { broken: new Screen('broken'), fixed: new Screen('fixed') };
  box.prepend(screens.broken.el, screens.fixed.el);
  const lanes = {}; host.querySelectorAll('.td-lane').forEach(el => {
    lanes[el.dataset.v] = { el, input: el.querySelector('input'), fill: el.querySelector('.td-fill'), head: el.querySelector('.td-head'), man: el.querySelector('.td-person'), l: el.querySelector('.l'), r: el.querySelector('.r'), ends: [...el.querySelectorAll('.td-end')], seen: 0, f: 0 };
  });
  clock.innerHTML = '<span>0</span><i>:</i><span>0</span><span>0</span>'; const digits = clock.querySelectorAll('span');

  let v = 'broken', f = 0, playing = false, wanted = false, inView = false, last = 0, raf = 0, said = null, words = [];

  function draw() {
    const s = STORY[v], L = lanes[v], t = toSession(s, f), m = momentAt(s, f);
    screens[v].render(f);
    clockOf(t).replace(':', '').split('').forEach((d, i) => text(digits[i], d));
    // what they are thinking, a word at a time; the last thought stays until the next one starts
    const i = s.moments.indexOf(m), who = f < m.thinkAt && i ? s.moments[i - 1] : m;
    if (said !== who) { said = who; think.innerHTML = who.think.split(' ').map(w => `<span>${w}</span>`).join(' '); words = [...think.children]; }
    words.forEach((w, k) => { const p = easeOut(prog(f, who.thinkAt + k * .07, .4)); set(w, 'opacity', p.toFixed(2)); set(w, 'transform', `translateY(${((1 - p) * .35).toFixed(3)}em)`); });
    const fade = who !== m ? 1 - prog(f, m.thinkAt - .3, .25) : 1; set(think, 'opacity', fade.toFixed(2));
    // the two timelines
    L.f = f; L.seen = Math.max(L.seen, t);
    for (const key in lanes) {
      const K = lanes[key], S = STORY[key], kt = toSession(S, K.f), left = kt >= 220 && key === 'broken', walk = key === v && playing;
      set(K.fill, 'transform', `scaleX(${(Math.min(kt, key === 'broken' ? 220 : FIVE) / FIVE).toFixed(4)})`);
      set(K.head, 'left', `${(kt / 3).toFixed(2)}%`);
      const off = left ? prog(K.f, 22, 1.1) : 0; // turned away: a few steps back, then gone
      set(K.man, 'left', `${(Math.min(kt, key === 'broken' ? 220 : FIVE) / 3 - off * 5).toFixed(2)}%`); set(K.man, 'opacity', (1 - prog(off, .45, .55)).toFixed(2));
      const step = walk && K.f < S.end ? Math.sin(performance.now() / 85) * 24 : 0;
      K.l.style.transform = `rotate(${step.toFixed(1)}deg)`; K.r.style.transform = `rotate(${(-step).toFixed(1)}deg)`;
      flag(K.el, 'on', key === v); flag(K.el, 'left', left);
      K.ends.forEach(e => flag(e, 'show', K.seen >= +e.dataset.t - .5));
      if (document.activeElement !== K.input || key !== v || playing) K.input.value = Math.round(kt);
      const say = `${clockOf(kt)}, ${left ? 'gone' : momentAt(S, K.f).label}`; if (K.say !== say) { K.say = say; K.input.setAttribute('aria-valuetext', say); }
    }
    if (lanes.fixed.seen) { text(pickFixed, 'Fixed'); flag(pickFixed, 'seen', true); }
    flag(lanes.broken.el, 'void', lanes.broken.seen >= 220);
    const ask = v === 'broken' ? easeOut(prog(f, 25.6, .9)) : 0;
    again.hidden = !ask; set(again, 'clipPath', `inset(${((1 - ask) * 100).toFixed(1)}% 0 0 0)`);
  }
  function face() {
    const done = f >= STORY[v].end, n = playing ? 'pause' : done ? 'again' : 'play'; if (playBtn._n === n) return; playBtn._n = n;
    playBtn.innerHTML = icon(n); playBtn.setAttribute('aria-label', n === 'pause' ? 'Pause' : n === 'again' ? 'Play again' : 'Play');
  }
  function tick(now) {
    raf = 0; if (!playing) return;
    f = Math.min(STORY[v].end, f + clamp((now - last) / 1000, 0, .1)); last = now;
    if (f >= STORY[v].end) { playing = wanted = false; }
    draw(); face(); if (playing) raf = requestAnimationFrame(tick);
  }
  function run() { // play only while someone can see it
    const go = wanted && inView && !document.hidden; if (go === playing) return;
    playing = go; if (go) { last = performance.now(); if (!raf) raf = requestAnimationFrame(tick); } else draw(); face();
  }
  function play() { if (f >= STORY[v].end) f = 0; wanted = true; run(); }
  function pause() { wanted = false; run(); }
  function show(version) {
    v = version; host.querySelector('.td-player').dataset.v = v;
    for (const k in screens) set(screens[k].el, 'visibility', k === v ? 'visible' : 'hidden');
    host.querySelectorAll('.td-pick button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  }
  function seek(to) { f = clamp(to, 0, STORY[v].end); draw(); face(); }
  function step(dir) {
    const ms = STORY[v].moments, i = ms.indexOf(momentAt(STORY[v], f)), to = ms[clamp(i + dir, 0, ms.length - 1)];
    seek(wanted ? to.at : to.show);
  }
  function playFixed() { show('fixed'); f = 0; draw(); wanted = true; run(); face(); }

  playBtn.onclick = () => (wanted ? pause() : play());
  $('.td-back').onclick = () => step(-1); $('.td-next').onclick = () => step(1);
  again.onclick = () => {
    const wipe = again.cloneNode(true); wipe.classList.add('td-wipe'); wipe.tabIndex = -1; wipe.setAttribute('aria-hidden', 'true'); box.append(wipe);
    playBtn.focus({ preventScroll: true }); playFixed();
    wipe.animate([{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 700, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = () => wipe.remove();
  };
  // The switch keeps the same second, so the two versions can be held side by side.
  // The first press on "Fixed" plays it from the top instead.
  host.querySelectorAll('.td-pick button').forEach(b => { b.onclick = () => {
    if (b.dataset.v === v) return;
    if (b.dataset.v === 'fixed' && !lanes.fixed.seen) return playFixed();
    const t = toSession(STORY[v], f), was = wanted && f < STORY[v].end; show(b.dataset.v); seek(toFilm(STORY[v], t)); wanted = was; run();
  }; });
  for (const key in lanes) {
    const { input } = lanes[key];
    input.oninput = () => { const t = +input.value; if (v !== key) show(key); wanted = false; run(); seek(toFilm(STORY[key], t)); };
    input.onkeydown = e => {
      const move = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
      if (e.key === ' ') { e.preventDefault(); if (v !== key) show(key), seek(lanes[key].f); return wanted ? pause() : play(); }
      if (!move && !/^Page/.test(e.key)) return;
      e.preventDefault(); if (v !== key) { show(key); f = lanes[key].f; } wanted = false; run();
      if (move) seek(toFilm(STORY[key], clamp(Math.round(toSession(STORY[key], f)) + move, 0, FIVE))); else step(e.key === 'PageUp' ? 1 : -1);
      input.value = Math.round(toSession(STORY[key], f));
    };
  }

  const size = () => { for (const k in screens) screens[k].measure(); for (const k in screens) if (k !== v) screens[k].render(lanes[k].f); draw(); };
  show('broken'); size(); face();
  const ro = new ResizeObserver(size); ro.observe(box);
  document.fonts?.ready.then(size);
  let started = false;
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting && e.intersectionRatio > .15;
    if (!started && e.intersectionRatio >= .55) { started = true; if (!f) wanted = true; }
    run();
  }, { threshold: [0, .16, .3, .56, .8] });
  io.observe(box); document.addEventListener('visibilitychange', run);
  return {
    version: () => v, time: () => f, seek: (version, film) => { started = true; wanted = false; run(); if (version !== v) show(version); seek(film); }, play, pause,
    destroy() { wanted = false; run(); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', run); host.innerHTML = ''; }
  };
}

/* ---------- still storyboard, for people who ask for less motion ---------- */

function buildBoard(host) {
  const board = document.createElement('div'); board.className = 'td-board'; const all = [];
  host.insertAdjacentHTML('beforeend', '<p class="td-boardnote">An invented product, to show you what you’d get.</p>');
  for (const v of ['broken', 'fixed']) {
    const s = STORY[v], row = document.createElement('div'); row.className = 'td-strip'; row.tabIndex = 0; row.setAttribute('role', 'group');
    row.setAttribute('aria-label', v === 'broken' ? 'Five moments, as it was' : 'The same five minutes, fixed');
    row.innerHTML = `<h3>${v === 'broken' ? 'As it was' : 'The same five minutes, fixed'}</h3>`;
    s.moments.filter(m => !m.hidden).forEach(m => {
      const fig = document.createElement('figure'), scene = SCENES[v].filter(sc => sc.from <= m.show).length - 1, scr = new Screen(v, scene);
      const cap = document.createElement('figcaption'); cap.innerHTML = `<b>${clockOf(m.t)}</b><span>${m.think}</span>`;
      const said = document.createElement('p'); said.className = 'td-said'; said.textContent = m.note;
      fig.append(cap, scr.el, said); row.append(fig); all.push([scr, m.show]);
    });
    board.append(row);
  }
  host.append(board);
  const size = () => all.forEach(([scr, f]) => { if (scr.measure()) scr.render(f); });
  size(); const ro = new ResizeObserver(size); ro.observe(board); document.fonts?.ready.then(size);
  return { destroy() { ro.disconnect(); host.innerHTML = ''; } };
}

/* ---------- start ---------- */

export function mountTeardown(root) {
  if (!root) return null;
  const host = root.querySelector('[data-td]'), read = root.querySelector('.td-read');
  if (!host) return null;
  let now = null;
  const start = () => { now?.destroy(); root.classList.add('td-live'); now = reduce.matches ? buildBoard(host) : buildPlayer(host); };
  read?.removeAttribute('open'); start(); reduce.addEventListener('change', start);
  return { get player() { return now; }, story: STORY };
}
