// Everything here is an extra: without it the pages still read, the links work and the form still sends.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  // ---- the menu: opens on small screens, and takes the colour of the section underneath ----
  const bar = $('#bar'), menu = $('.menu'), links = $('.links'), zones = $$('[data-top]'); let due = 0;
  const paint = () => {
    due = 0; const y = bar.offsetHeight; let hit = null;
    zones.forEach(z => { const r = z.getBoundingClientRect(); if (r.top <= y + 2 && r.bottom > y + 2) hit = z; });
    const dark = !!hit && hit.hasAttribute('data-dark');
    bar.style.setProperty('--mg-top', hit ? hit.dataset.top : '#fff'); bar.style.setProperty('--mg-topink', dark ? '#fff' : '#1C0D11'); bar.classList.toggle('dark', dark);
  };
  const soon = () => { due ||= requestAnimationFrame(paint); };
  addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon); paint();
  const show = on => { links.classList.toggle('shown', on); menu.setAttribute('aria-expanded', on); menu.textContent = on ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => show(!links.classList.contains('shown')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && links.classList.contains('shown')) { show(false); menu.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.bar') || e.target.closest('.links a,.btn')) show(false); });
  // ---- pictures settle in once ----
  const pics = $$('.settle:not(.in)');
  if ('IntersectionObserver' in window) {
    const eye = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); eye.unobserve(e.target); } }), { threshold: .06 });
    pics.forEach(p => eye.observe(p));
  } else pics.forEach(p => p.classList.add('in'));
  // ---- a button on a screen gets pressed once, when most of the picture is in view ----
  if ('IntersectionObserver' in window) {
    const press = new IntersectionObserver(list => list.forEach(e => { if (!e.isIntersecting) return; press.unobserve(e.target); setTimeout(() => e.target.classList.add('done'), 900); }), { threshold: .7 });
    $$('.act').forEach(p => press.observe(p));
  }
  // >> tale
  // (nothing extra)
  // tale <<
  // ---- the services list: the picture follows the row you point at, tab to or scroll past ----
  const rows = $$('#list>li'), shots = $$('.stay figure');
  if (rows.length) {
    let on = 0, hand = false;
    const pick = i => { if (i === on && rows[i].classList.contains('on')) return; on = i; rows.forEach((r, k) => r.classList.toggle('on', k === i)); shots.forEach((s, k) => { s.classList.toggle('was', s.classList.contains('on') && k !== i); s.classList.toggle('on', k === i); }); };
    rows.forEach((r, i) => { r.addEventListener('pointerenter', () => { hand = true; pick(i); }); r.addEventListener('focusin', () => pick(i)); });
    $('#list').addEventListener('pointerleave', () => { hand = false; });
    addEventListener('scroll', () => { if (hand) return; const mid = innerHeight * .45; let i = rows.findIndex(r => r.getBoundingClientRect().bottom > mid); pick(i < 0 ? rows.length - 1 : i); }, { passive: true });
    pick(0);
  }
  // ---- the letter ----
  const visit = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const good = v => /^[^@\s,;:<>()"\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/i.test(v) && !v.includes('..');
  $$('form[data-letter]').forEach(form => {
    form.noValidate = true;
    const [thing, link, mail] = ['#l-what', '#l-link', '#l-mail'].map(i => $(i, form)), button = $('button', form), note = $('[data-note]', form);
    const err = b => $('#' + b.getAttribute('aria-describedby').split(' ')[0]);   // the error's id comes first, then the hint's
    const wrong = (b, t) => { err(b).textContent = t; b.setAttribute('aria-invalid', 'true'); };
    [thing, mail].forEach(b => b.addEventListener('input', () => { err(b).textContent = ''; b.removeAttribute('aria-invalid'); }));
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (button.disabled) return;
      const said = thing.value.trim(), to = mail.value.trim(); let first;
      if (!to) { wrong(mail, 'Add your email, so we can write back to you.'); first = mail; }
      else if (!good(to)) { wrong(mail, 'That email doesn’t look complete. It should look like name@company.com.'); first = mail; }
      if (!said) { wrong(thing, 'Write a line or two about it first, so we have something to go on.'); first = thing; }
      if (first) return first.focus();
      const from = [...new URLSearchParams(location.search)].filter(([k]) => /^utm_[a-z_]{1,30}$/i.test(k)).map(([k, v]) => `${k}: ${v.slice(0, 200)}`);
      const body = new URLSearchParams({
        [thing.name]: [said, '', `Time zone: ${Intl.DateTimeFormat().resolvedOptions().timeZone || ''}`, ...(document.referrer ? [`Came from: ${document.referrer}`] : []), ...from, `Page: ${location.origin}${location.pathname}`, `Visit: ${visit}`].join('\n'),
        [mail.name]: to, [link.name]: link.value.trim() || 'No link given'
      });
      const was = 'Send it to us'; button.disabled = true; button.textContent = 'Sending…'; note.textContent = ''; let sent = false;
      // Google doesn't let a page read its answer, so "sent" means the request got through.
      for (let i = 0; i < 2 && !sent; i++) try { await fetch(form.action, { method: 'POST', mode: 'no-cors', body, keepalive: true, signal: AbortSignal.timeout(8000) }); sent = true; } catch {}
      button.disabled = false; button.textContent = was;
      if (!sent) { note.innerHTML = 'That didn’t send. Your words are still here, so check your connection and press Try again, or <a href="https://www.linkedin.com/company/mogulith">message us on LinkedIn</a>.'; button.textContent = 'Try again'; note.scrollIntoView({ block: 'center' }); return; }
      const ask = form.parentNode.querySelector('.asks'), head = $('[data-ask]', ask), say = $('.say', ask), before = [head.textContent, say.innerHTML];
      const done = document.createElement('div'); done.className = 'sent'; head.tabIndex = -1; head.textContent = 'Thank you, it’s on its way to us';
      say.innerHTML = 'We’ll write back to <b></b>. If you don’t hear from us, <a href="https://www.linkedin.com/company/mogulith">message us on LinkedIn</a>.'; $('b', say).textContent = to;
      done.innerHTML = '<p>This is what you sent:</p><blockquote></blockquote><button class="btn" type="button">Change my email or add something</button>';
      $('blockquote', done).textContent = said; form.replaceWith(done); head.focus({ preventScroll: true }); if (head.getBoundingClientRect().top < bar.offsetHeight || head.getBoundingClientRect().top > innerHeight * .6) head.scrollIntoView();
      $('button', done).addEventListener('click', () => { head.textContent = before[0]; say.innerHTML = before[1]; done.replaceWith(form); thing.focus(); });
    });
  });
})();
