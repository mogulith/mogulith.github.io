// The example page: swaps the picture between today's screen and my suggestion, once by itself and then on request.
const swap = document.getElementById('swap'), buttons = [...swap.querySelectorAll('[data-show]')];
const show = which => { swap.dataset.now = which; buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.show === which)); };
let touched = false;
buttons.forEach(b => b.addEventListener('click', () => { touched = true; show(b.dataset.show); }));
new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); setTimeout(() => { if (!touched) show('next'); }, 2600); } }, { threshold: .5 }).observe(swap.querySelector('.swap-pics'));
