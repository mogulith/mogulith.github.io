// The sample on the first screen: a first visit to Datawrapper, told with real pictures of it, a moving view and a cursor.
// To use a real recording instead, set `sampleVideo` in js/config.js to the address of an .mp4 file.
import { cursor, calm, clock, onceSeen } from './cursor.js?v=4';

const W = 1512, H = 771;
// t = seconds. pic = which picture. x,y = where the cursor goes. see = middle of the view and how much of the page's width it shows. m = another middle for phones.
const HOME = 0, DATA = 1, CHECK = 2, EMPTY = 3, CHART = 4;
const BEATS = [
  { t: 0, pic: HOME, x: 1120, y: 640, see: [756, 385, 1028] },
  { t: .8, x: 560, y: 588, say: 'I need a chart for a report.' },
  { t: 4.200, x: 852, y: 538, see: [756, 440, 760], m: [756, 420, 980], say: 'No account needed. Lovely.' },
  { t: 7.200, x: 790, y: 500, press: 1 },
  { t: 8.300, pic: DATA, x: 700, y: 560, see: [514, 385, 1028], m: [430, 385] },
  { t: 9.200, x: 760, y: 400, see: [514, 385, 1028], m: [430, 385], say: 'It wants my data. I don’t have any yet.' },
  { t: 13.200, x: 130, y: 688, see: [390, 500, 760], m: [320, 500], press: 1, say: 'What if I press Proceed?' },
  { t: 16.400, pic: CHECK, x: 360, y: 560, see: [470, 385, 940], m: [390, 385] },
  { t: 17.200, x: 520, y: 356, see: [400, 380, 760], m: [330, 380], say: '“Make sure the data looks right.” What data?' },
  { t: 21.600, x: 196, y: 738, see: [400, 500, 760], m: [320, 500], press: 1, say: 'Proceed again, then.' },
  { t: 24, pic: EMPTY, x: 900, y: 620, see: [900, 385, 1028] },
  { t: 24.800, x: 960, y: 412, see: [990, 390, 760], say: 'Not enough data. Now it’s sending me back.' },
  { t: 28.200, note: 'Where a newcomer could give up' },
  { t: 31.200, pic: DATA, x: 560, y: 660, see: [470, 500, 940], m: [390, 500] },
  { t: 32, x: 330, y: 610, see: [330, 540, 620], m: [270, 540], say: 'There were samples here all along.' },
  { t: 36, pic: CHART, x: 1240, y: 740, see: [850, 440, 1028] },
  { t: 36.800, x: 1130, y: 560, see: [996, 470, 760], m: [1000, 440, 830], note: 'What I’d try first', say: 'Open on this. Then ask for my data.' },
];
const END = 43, LEFT_AT = 28.200;
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;

export function mountSample(root) {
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
  let now = 0, playing = false, from = 0, begun = 0, pressed = -1;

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
    note.textContent = b.note; note.classList.toggle('on', !!b.note);
    fill.style.width = t / END * 100 + '%'; time.textContent = clock(t);
  }
  function frame() {
    if (!playing) return;
    now = Math.min(END, from + (performance.now() - begun) / 1000);
    draw(now);
    if (now >= END) { root.dataset.done = '1'; return set(false); }
    requestAnimationFrame(frame);
  }
  function set(on) {
    playing = on;
    if (on) { if (now >= END) now = 0; from = now; begun = performance.now(); pressed = -1; root.dataset.played = '1'; frame(); }
    root.classList.toggle('playing', on);
    button.textContent = on ? 'Pause' : now >= END ? 'Play again' : 'Play';
    button.setAttribute('aria-label', button.textContent + ' the sample');
  }
  button.addEventListener('click', () => set(!playing));
  film.addEventListener('click', () => set(!playing));
  bar.addEventListener('click', e => { const r = bar.getBoundingClientRect(); now = (e.clientX - r.left) / r.width * END; from = now; begun = performance.now(); draw(now); if (!playing) button.textContent = 'Play'; });
  new ResizeObserver(() => { if (!playing) draw(now); }).observe(film);
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) set(false); });
  if (calm) { now = 19; draw(now); }
  else { draw(0); let asked = false; button.addEventListener('click', () => { asked = true; }); onceSeen(film, .5, () => Promise.all(pics.map(p => p.decode().catch(() => {}))).then(() => { if (!asked) set(true); })); }
  new IntersectionObserver(l => { if (!l[0].isIntersecting && playing) set(false); }).observe(film);
}
