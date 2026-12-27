// The orange cursor: a visitor, thinking out loud. Used on every part of the page.
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function cursor(el) {
  const words = el.querySelector('p'), box = el.parentElement;
  let at = { x: 0, y: 0 }, size = [0, 0], above = false;
  // Keeps the words inside the frame: right of the arrow if they fit, then left of it, then wherever there's room.
  function place() {
    const W = box.clientWidth, H = box.clientHeight, [w, h] = size, right = at.x + 20 + w <= W - 8, left = !right && at.x - 4 - w >= 8;
    const dx = right ? 20 : left ? -4 - w : W - 8 - w - at.x, up = above || (at.y + 22 + h > H - 8 && at.y - 10 - h > 4);
    words.style.left = Math.max(8 - at.x, dx) + 'px'; words.style.top = (up ? -10 - h : 22) + 'px';
    words.style.borderRadius = !right && !left ? '14px' : up ? (left ? '14px 14px 4px 14px' : '14px 14px 14px 4px') : left ? '14px 4px 14px 14px' : '4px 14px 14px 14px';
  }
  // A wrapped label keeps the full 236px and leaves an empty right half, so shrink it to its longest line.
  function fit() {
    words.style.width = '';
    const range = document.createRange(); range.selectNodeContents(words);
    const k = words.getBoundingClientRect().width / words.offsetWidth || 1, pad = parseFloat(getComputedStyle(words).paddingLeft) * 2;
    words.style.width = Math.ceil(range.getBoundingClientRect().width / k + pad) + 1 + 'px';
  }
  const me = {
    say(text) { if (text && words.textContent !== text) { words.textContent = text; fit(); size = [words.offsetWidth, words.offsetHeight]; place(); } el.classList.toggle('quiet', !text); },
    jump(x, y, up = false) { at = { x, y }; above = up; el.style.transform = `translate(${x}px,${y}px)`; if (size[0]) place(); },
    async to(x, y, ms = 650) {
      if (calm) return me.jump(x, y);
      const from = at, bend = Math.min(40, Math.hypot(x - from.x, y - from.y) * .14);
      me.jump(x, y);
      await el.animate([{ transform: `translate(${from.x}px,${from.y}px)` }, { transform: `translate(${(from.x + x) / 2 + bend}px,${(from.y + y) / 2 - bend}px)`, offset: .5, easing: 'ease-out' }, { transform: `translate(${x}px,${y}px)` }], { duration: ms, easing: 'ease-in-out' }).finished.catch(() => {});
    },
    press() { if (!calm) el.firstElementChild.animate([{ scale: 1 }, { scale: .76 }, { scale: 1 }], 240); }
  };
  return me;
}
// A film's bar: click it, drag it, or use the arrow keys. `go` gets a second between 0 and `length()`.
export function slider(track, name, length, now, go) {
  const put = s => go(Math.max(0, Math.min(length(), s)));
  const at = e => { const r = track.getBoundingClientRect(); put((e.clientX - r.left) / r.width * length()); };
  track.tabIndex = 0; Object.entries({ role: 'slider', 'aria-label': name, 'aria-valuemin': 0, 'aria-valuenow': 0, 'aria-valuemax': Math.round(length()) }).forEach(([k, v]) => track.setAttribute(k, v));
  track.addEventListener('pointerdown', e => { track.setPointerCapture(e.pointerId); at(e); });
  track.addEventListener('pointermove', e => { if (track.hasPointerCapture(e.pointerId)) at(e); });
  track.addEventListener('keydown', e => { const to = { ArrowLeft: now() - 2, ArrowDown: now() - 2, ArrowRight: now() + 2, ArrowUp: now() + 2, Home: 0, End: length() }[e.key]; if (to !== undefined) { e.preventDefault(); put(to); } });
}
// Runs something once, the first time enough of it is on screen.
export const onceSeen = (el, threshold, run) => new IntersectionObserver((l, o) => { if (l.some(e => e.isIntersecting)) { o.disconnect(); run(); } }, { threshold }).observe(el);
