// The sample on the first screen: a first visit to Gamma's site, told with real pictures of it, a moving view and a cursor.
// To use a real recording instead, set `sampleVideo` in js/config.js to the address of an .mp4 file.
import { cursor, calm, clock, onceSeen } from './cursor.js';

const W = 1512, H = 771;
// t = seconds. pic = which picture. x,y = where the cursor goes. see = middle of the view and how much of the page's width it shows.
const BEATS = [
  { t: 0, pic: 0, x: 1150, y: 690, see: [756, 385, 1028] },
  { t: .8, x: 330, y: 420, say: 'I need slides for a pitch. Someone said try Gamma.' },
  { t: 5, x: 640, y: 158, up: 1, see: [756, 260, 760], say: '“Visual storytelling.” Is that slides?' },
  { t: 8.600, x: 812, y: 352, say: 'Presentations. Good.' },
  { t: 11.400, pic: 1, x: 690, y: 330, see: [756, 385, 1028] },
  { t: 12.600, x: 560, y: 124, see: [520, 240, 760], say: 'Oh, I just say what I want. I like this.' },
  { t: 16.400, x: 430, y: 112, press: 1, say: 'I can’t type in it. It’s a film of the box.' },
  { t: 20.400, x: 930, y: 330, see: [756, 385, 1028], press: 1, say: 'Fine. Start for free.' },
  { t: 22.600, pic: 2, x: 470, y: 330, see: [514, 385, 1028] },
  { t: 23.600, x: 400, y: 398, see: [440, 330, 760], say: 'It wants my email, and I haven’t made anything yet.' },
  { t: 28.400, note: 'This is where I’d have left.' },
  { t: 32, pic: 3, x: 1120, y: 620, see: [756, 385, 1028] },
  { t: 33, x: 850, y: 462, see: [756, 372, 760], note: 'What I’d try first', say: 'Put the box here. Let me type, then ask for my email.' },
];
const END = 41, LEFT_AT = 28.400, TYPED = 'A pitch for my coffee van', TYPE_AT = 33.400;
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;

export function mountSample(root) {
  const film = root.querySelector('.film'), reel = root.querySelector('.reel'), pics = [...reel.querySelectorAll('img')], me = cursor(root.querySelector('.cur'));
  const button = root.querySelector('.play'), bar = root.querySelector('.track'), fill = bar.querySelector('i'), time = root.querySelector('time'), note = root.querySelector('.mark-note'), idea = root.querySelector('.idea'), typed = idea.querySelector('span');
  const video = window.MOGULITH?.sampleVideo;
  if (video) {
    film.innerHTML = '<video controls playsinline preload="metadata"></video>';
    film.firstChild.src = video;
    root.querySelector('.film-bar').remove();
    return;
  }
  bar.querySelector('b').style.left = LEFT_AT / END * 100 + '%';
  // Fill the gaps, so every beat knows its picture, place and view.
  let last = {};
  const beats = BEATS.map(b => (last = { say: '', note: '', ...{ pic: last.pic, x: last.x, y: last.y, see: last.see }, ...b, say: b.say ?? (b.note && !b.pic ? last.say : ''), press: b.press, up: !!b.up }));
  let now = 0, playing = false, from = 0, begun = 0, pressed = -1;

  function draw(t) {
    const i = beats.findLastIndex(b => b.t <= t), b = beats[i], a = beats[i - 1] || b, cut = a.pic !== b.pic;
    const k = i ? ease(Math.min(1, (t - b.t) / .9)) : 1, move = i ? ease(Math.min(1, (t - b.t) / .75)) : 1;
    const w = film.clientWidth, h = film.clientHeight, tight = w < 480 ? .74 : 1;
    const see = [0, 1, 2].map(n => a.see[n] + (b.see[n] - a.see[n]) * k);
    let z = Math.max(w / (see[2] * tight), h / H);
    const cx = Math.min(W - w / z / 2, Math.max(w / z / 2, see[0])), cy = Math.min(H - h / z / 2, Math.max(h / z / 2, see[1]));
    reel.style.transform = `translate(${w / 2 - cx * z}px,${h / 2 - cy * z}px) scale(${z})`;
    // The second picture is the same page further down, so it slides in. The others are new pages, so they cut.
    pics.forEach((p, n) => { const on = n === (b.pic === 3 ? 0 : b.pic), sliding = b.pic === 1 && cut && k < 1 && n === 0; p.classList.toggle('on', on || sliding); p.style.transform = b.pic === 1 && cut && k < 1 ? `translateY(${n === 1 ? (1 - k) * H : -k * H}px)` : ''; });
    idea.classList.toggle('on', b.pic === 3);
    typed.textContent = b.pic === 3 && t > TYPE_AT ? TYPED.slice(0, Math.ceil((t - TYPE_AT) * 14)) : '';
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
  if (calm) { now = 24.500; draw(now); }
  else { draw(0); onceSeen(film, .5, () => Promise.all(pics.map(p => p.decode().catch(() => {}))).then(() => set(true))); }
  new IntersectionObserver(l => { if (!l[0].isIntersecting && playing) set(false); }).observe(film);
}
