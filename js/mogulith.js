// Everything here is an extra: without it the pages still read, the links work and the letter still sends.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width:1001px)');
  const money = n => Math.round(n).toLocaleString('en-US');
  const roll = (el, from, to, pre = '', ms = 1100) => {
    cancelAnimationFrame(el._r); const t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; el.textContent = pre + money(from + (to - from) * e); if (k < 1) el._r = requestAnimationFrame(step); };
    if (calm.matches) el.textContent = pre + money(to); else el._r = requestAnimationFrame(step);
  };

  // things that draw themselves once, when they come into view
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: .35 });
  $$('[data-seen]').forEach(x => seen.observe(x));

  // first screen: four worlds. Point at one to widen it, press its button to open it.
  const row = $('[data-worlds]');
  if (row) {
    const all = $$('.world', row), real = all.filter(w => !w.matches('.you')); let wait;
    const show = w => { if (w.classList.contains('on')) return; row.classList.toggle('open', !!$('[aria-pressed=true]', w)); real.forEach(x => x.classList.toggle('on', x === w)); };
    real.forEach(w => {
      const hit = $('.hit', w), b = $('.press', w), said = b.lastElementChild.textContent;
      hit.addEventListener('click', () => { show(w); b.focus({ preventScroll: true }); });
      w.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && wide.matches && !row.classList.contains('open')) { clearTimeout(wait); wait = setTimeout(() => show(w), 140); } });
      w.addEventListener('pointerleave', () => clearTimeout(wait));
      b.addEventListener('click', () => {
        show(w); const yes = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', yes); b.lastElementChild.textContent = yes ? b.dataset.done : said; row.classList.toggle('open', yes);
        $$('[data-to]', w).forEach(n => { const a = +n.dataset.from, z = +n.dataset.to; yes ? roll(n, a, z, n.dataset.pre) : roll(n, z, a, n.dataset.pre, 400); });
      });
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && row.classList.contains('open')) $('.world.on .press[aria-pressed=true]', row)?.click(); });
  }

  // what the visitor types in the red panel carries on in the letter
  const what = $('#l-what'), start = $('[data-start]');
  if (start) start.addEventListener('submit', e => {
    if (!what) return; e.preventDefault(); const v = $('input', start).value.trim(); if (v) { what.value = v; what.dispatchEvent(new Event('input', { bubbles: true })); }
    $('#start').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); (v ? $('#l-now') : what).focus({ preventScroll: true });
  });

  // ---- the products inside the project pages ----
  const says = d => { const c = $('.cap', d); return i => { if (c) c.textContent = c.dataset.says.split('|')[i]; }; };
  $$('[data-demo=dash]').forEach(d => {
    const side = $$('[data-side]', d), view = $$('[data-view]', d);
    side.forEach((b, i) => b.addEventListener('click', () => { side.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); view.forEach((v, k) => v.hidden = k !== i); }));
  });
  $$('[data-demo=ticket]').forEach(d => {
    const say = says(d), gap = $('[data-gap]', d), g = gap.dataset.gap.split(',').map(Number); let at = 1;
    const go = (n, focus) => { const was = at; at = n; d.dataset.stage = n; d.classList.toggle('moved', n > 1); say(n - 1); if (g[n - 1] !== g[was - 1]) roll(gap, g[was - 1], g[n - 1], '$'); if (focus) ($(`.s${n} .press`, d) || $('.again', d)).focus({ preventScroll: true }); };
    $$('[data-next]', d).forEach(b => b.addEventListener('click', () => go(+b.dataset.next, true)));
    $('.again', d).addEventListener('click', () => go(1, true));
  });
  $$('[data-demo=chat]').forEach(d => {
    const talk = $('.talk', d), end = $('[data-end]', d), bars = $$('.bars i', d), send = $('.press', end), said = send.lastElementChild.textContent; let mine = [];
    const count = n => { $('[data-count]', d).textContent = n; bars.forEach((b, i) => b.classList.toggle('on', i < n)); };
    $$('.pick', d).forEach((p, i, ps) => $$('button', p).forEach(b => b.addEventListener('click', () => {
      p.hidden = true; const m = document.createElement('p'); m.className = 'm me'; m.textContent = b.textContent; talk.insertBefore(m, p); mine.push(m);
      const cell = $(`[data-a="${i + 1}"]`, d); cell.textContent = b.dataset.v; cell.classList.add('new'); count(5 + i); d.classList.add('moved');
      const nx = ps[i + 1] || end; nx.hidden = false; $('button', nx).focus({ preventScroll: true });
    })));
    send.addEventListener('click', () => { const y = send.getAttribute('aria-pressed') !== 'true'; send.setAttribute('aria-pressed', y); send.lastElementChild.textContent = y ? send.dataset.done : said; });
    $('.again', d).addEventListener('click', () => { mine.forEach(m => m.remove()); mine = []; $$('[data-a]', d).forEach(c => { c.textContent = ''; c.classList.remove('new'); }); count(4); end.hidden = true; send.setAttribute('aria-pressed', 'false'); send.lastElementChild.textContent = said; $$('.pick', d).forEach((p, i) => p.hidden = i > 0); d.classList.remove('moved'); $('.pick button', d).focus({ preventScroll: true }); });
  });
  $$('[data-demo=save]').forEach(d => {
    const say = says(d), sw = $('[role=switch]', d), feed = $('.feed', d), jar = $('[data-jar]', d), lvl = $('.lvl', d), coins = $('[data-coins]', d); let sum = 0, n = 0;
    const food = ['Biryani', 'Pizza', 'Noodles', 'Dosa', 'Momos'];
    const line = (a, b) => { $('.none', feed)?.remove(); const li = document.createElement('li'), s = document.createElement('span'); li.textContent = a; s.textContent = b; if (!b.includes('saved')) s.style.color = '#52637A'; li.append(s); feed.prepend(li); while (feed.children.length > 3) feed.lastChild.remove(); };
    sw.addEventListener('click', () => { const on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', on); say(on ? (sum ? 2 : 1) : 0); d.classList.add('moved'); });
    $('[data-order]', d).addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') === 'true'; d.classList.add('moved'); line(food[n++ % food.length], on ? '₹50 saved' : 'nothing saved'); if (!on) return;
      roll(jar, sum, sum += 50, '₹', 500); say(2); lvl.style.transform = `translateY(${Math.max(82, 206 - sum / 50 * 16)}px)`;
      if (!calm.matches) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'g'); c.setAttribute('class', 'coin'); c.innerHTML = '<circle cx="100" cy="80" r="17" fill="#F2C14B" stroke="#16302A" stroke-width="5"/><text x="100" y="87" text-anchor="middle" font-size="19" font-weight="800" fill="#16302A">₹</text>'; coins.append(c); setTimeout(() => c.remove(), 850); }
    });
    $('.again', d).addEventListener('click', () => { sum = 0; n = 0; feed.replaceChildren(); jar.textContent = '₹0'; lvl.style.transform = 'translateY(226px)'; sw.setAttribute('aria-checked', 'false'); say(0); d.classList.remove('moved'); sw.focus({ preventScroll: true }); });
  });

  // ---- the letter ----
  const visit = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const good = v => /^[^@\s,;:<>()"\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/i.test(v) && !v.includes('..');
  $$('form[data-letter]').forEach(form => {
    form.noValidate = true;
    const [thing, now, link, mail] = ['#l-what', '#l-now', '#l-link', '#l-mail'].map(i => $(i, form)), button = $('button', form), note = $('[data-note]', form);
    const err = b => $('#' + b.getAttribute('aria-describedby'));
    const wrong = (b, t) => { err(b).textContent = t; b.setAttribute('aria-invalid', 'true'); };
    [thing, mail].forEach(b => b.addEventListener('input', () => { err(b).textContent = ''; b.removeAttribute('aria-invalid'); }));
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (button.disabled) return;
      const said = thing.value.trim(), to = mail.value.trim(); let first;
      if (!to) { wrong(mail, 'We need your email, so Nav knows where to write back.'); first = mail; }
      else if (!good(to)) { wrong(mail, 'That doesn’t look right. It should look like you@yourcompany.com.'); first = mail; }
      if (!said) { wrong(thing, 'Just a few words about what you’ve made.'); first = thing; }
      if (first) return first.focus();
      const from = [...new URLSearchParams(location.search)].filter(([k]) => /^utm_[a-z_]{1,30}$/i.test(k)).map(([k, v]) => `${k}: ${v.slice(0, 200)}`);
      const body = new URLSearchParams({
        [thing.name]: [`I want people to say yes to ${said}.`, `Right now they ${now.value}.`, '', `Time zone: ${Intl.DateTimeFormat().resolvedOptions().timeZone || ''}`, ...(document.referrer ? [`Came from: ${document.referrer}`] : []), ...from, `Page: ${location.origin}${location.pathname}`, `Visit: ${visit}`].join('\n'),
        [mail.name]: to, [link.name]: link.value.trim() || 'No link given'
      });
      const was = button.textContent; button.disabled = true; button.textContent = 'Sending…'; note.textContent = ''; let sent = false;
      // Google doesn't let a page read its answer, so "sent" means the request got through.
      for (let i = 0; i < 2 && !sent; i++) try { await fetch(form.action, { method: 'POST', mode: 'no-cors', body, keepalive: true, signal: AbortSignal.timeout(8000) }); sent = true; } catch {}
      button.disabled = false; button.textContent = was;
      if (!sent) { note.innerHTML = 'That didn’t send. Your words are still here, so try once more, or <a href="https://www.linkedin.com/company/mogulith">message Mogulith on LinkedIn</a>.'; return; }
      const done = document.createElement('div'); done.className = 'sent'; done.innerHTML = '<p tabindex="-1">Got it, thank you. Nav will write back to <b></b>.</p>';
      $('b', done).textContent = to; form.replaceWith(done); done.firstChild.focus();
    });
  });
})();
