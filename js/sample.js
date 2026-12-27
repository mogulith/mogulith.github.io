// The sample on the first screen: a first visit to Datawrapper, told with real pictures of it, a moving view and a cursor.
// To use a real recording instead, set `sampleVideo` in js/config.js to the address of an .mp4 file.
import { cursor, calm, clock, onceSeen, slider } from './cursor.js?v=11';

const W = 1512, H = 771;
// t = seconds. pic = which picture. x,y = where the cursor goes. see = middle of the view and how much of the page's width it shows. m = another middle for phones.
const DATA = 0, CHECK = 1, EMPTY = 2, AFTER = 3;
const BEATS = [
  { t: 0, pic: DATA, x: 900, y: 600, see: [480, 365, 960], m: [360, 430, 900] },
  { t: .6, x: 690, y: 400, say: 'I need a chart. It wants my data first.' },
  { t: 3.8, x: 130, y: 664, see: [390, 500, 760], m: [286, 566, 640], press: 1, say: 'What if I press Proceed?' },
  { t: 6.4, pic: CHECK, x: 360, y: 560, see: [400, 385, 860], m: [300, 380, 680] },
  { t: 7.2, x: 470, y: 356, see: [400, 380, 760], m: [300, 380, 680], say: '“Make sure the data looks right.” What data?' },
  { t: 10.4, x: 196, y: 738, see: [400, 500, 760], m: [300, 566, 680], press: 1, say: '' },
  { t: 11.9, pic: EMPTY, x: 900, y: 620, see: [960, 385, 900] },
  { t: 12.7, x: 960, y: 412, see: [990, 390, 760], m: [990, 330, 760], say: 'Not enough data. Now it’s sending me back.' },
  { t: 15.7, note: 'Where a newcomer could give up' },
  { t: 18.5, pic: DATA, x: 560, y: 660, see: [420, 500, 860], m: [286, 540, 640] },
  { t: 19.3, x: 420, y: 596, see: [330, 540, 620], m: [286, 540, 640], say: 'There were samples here all along.' },
  { t: 22.6, pic: AFTER, x: 300, y: 700, see: [514, 385, 1028], m: [514, 440, 1285], note: 'My suggestion', say: '' },
  { t: 23.8, x: 110, y: 512, say: 'Oh nice. I can start from this one.', note: 'My suggestion' },
];
const END = 29, LEFT_AT = 15.7;
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;

export function mountSample(root, ended = () => {}) {
  const film = root.querySelector('.film'), reel = root.querySelector('.reel'), pics = [...reel.querySelectorAll('img')], me = cursor(root.querySelector('.cur'));
  const button = root.querySelector('.play'), bar = root.querySelector('.track'), fill = bar.querySelector('i'), time = root.querySelector('time'), note = root.querySelector('.mark-note');
  const video = window.MOGULITH?.sampleVideo;
  if (video) {
    film.innerHTML = '<video controls playsinline preload="metadata"></video>';
    film.firstChild.src = video;
    root.querySelector('.film-bar').remove(); root.querySelector('figcaption').textContent = window.MOGULITH.sampleCaption || '';
    return;
  }
  bar.querySelector('b').style.left = LEFT_AT / END * 100 + '%';
  // Fill the gaps, so every beat knows its picture, place and view.
  let last = {};
  const beats = BEATS.map(b => (last = { note: '', pic: last.pic, x: last.x, y: last.y, see: last.see, ...b, m: b.m ?? (b.see ? null : last.m), say: b.say ?? (b.note ? last.say : ''), press: b.press, up: !!b.up }));
  let now = 0, playing = false, from = 0, begun = 0, pressed = -1, watched = 0;
  let wanted = false, near = true; // wanted: it should be running. It waits while it's off screen or the tab is hidden, then carries on.

  function draw(t) { // everything on screen at second t
    const i = beats.findLastIndex(b => b.t <= t), b = beats[i], a = beats[i - 1] || b, cut = a.pic !== b.pic;
    const k = i && !cut ? ease(Math.min(1, (t - b.t) / .9)) : 1, move = i && !cut ? ease(Math.min(1, (t - b.t) / .75)) : 1;
    const w = film.clientWidth, h = film.clientHeight, tight = w < 480 ? .8 : 1;
    const from = tight < 1 && a.m ? [a.m[0], a.m[1], a.m[2] ?? a.see[2]] : a.see, to = tight < 1 && b.m ? [b.m[0], b.m[1], b.m[2] ?? b.see[2]] : b.see, see = [0, 1, 2].map(n => from[n] + (to[n] - from[n]) * k);
    let z = Math.max(w / (see[2] * tight), h / H);
    const cx = Math.min(W - w / z / 2, Math.max(w / z / 2, see[0])), cy = Math.min(H - h / z / 2, Math.max(h / z / 2, see[1]));
    reel.style.transform = `translate(${w / 2 - cx * z}px,${h / 2 - cy * z}px) scale(${z})`;
    pics.forEach((p, n) => p.classList.toggle('on', n === b.pic));
    const x = a.x + (b.x - a.x) * move, y = a.y + (b.y - a.y) * move;
    me.jump(Math.max(10, Math.min(w - 30, (x - cx) * z + w / 2)), (y - cy) * z + h / 2, b.up);
    me.say(t - b.t > .55 || a.say === b.say ? b.say : '');
    if (b.press && t - b.t > .8 && pressed !== i) { pressed = i; if (playing) me.press(); }
    if (b.note) note.textContent = b.note; note.classList.toggle('on', !!b.note);
    fill.style.width = t / END * 100 + '%'; time.textContent = clock(t); bar.setAttribute('aria-valuenow', Math.round(t)); bar.setAttribute('aria-valuetext', clock(t));
  }
  function frame() {
    if (!playing) return;
    const next = Math.min(END, from + (performance.now() - begun) / 1000);
    watched += next - now; now = next;
    draw(now);
    if (now >= END) { wanted = false; if (watched > END * .8) root.dataset.done = '1'; set(false); return ended(); }
    requestAnimationFrame(frame);
  }
  function set(on) {
    playing = on;
    if (on) { if (now >= END) now = 0; from = now; begun = performance.now(); pressed = -1; root.dataset.played = '1'; frame(); }
    root.classList.toggle('playing', on);
    button.textContent = on ? 'Pause' : now >= END ? 'Play again' : 'Play';
    button.setAttribute('aria-label', { Play: 'Play the sample', Pause: 'Pause the sample' }[button.textContent] || 'Play the sample again');
  }
  const check = () => { const on = wanted && near && !document.hidden; if (on !== playing) set(on); };
  const flip = () => { root.querySelector('.yours')?.remove(); wanted = !playing; check(); };
  button.addEventListener('click', flip);
  film.addEventListener('click', flip);
  slider(bar, 'Place in the sample', () => END, () => now, s => { now = from = s; begun = performance.now(); draw(s); if (!playing) button.textContent = 'Play'; });
  new ResizeObserver(() => { if (!playing) draw(now); }).observe(film);
  document.addEventListener('visibilitychange', check);
  if (calm) draw(17); // a still of the moment that matters. Pressing Play starts from the beginning
  else { draw(0); let asked = false; button.addEventListener('click', () => { asked = true; }); onceSeen(film, .5, () => Promise.all(pics.map(p => p.decode().catch(() => {}))).then(() => { if (!asked) { wanted = true; check(); } })); }
  new IntersectionObserver(l => { near = l.at(-1).isIntersecting; check(); }).observe(film);
}
