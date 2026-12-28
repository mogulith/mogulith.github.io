// The contact box. Without this file the form still works: it opens Google's own thank-you page.
(() => {
  const visit = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const good = v => /^[^@\s,;:<>()"\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/i.test(v) && !v.includes('..');
  document.querySelectorAll('form[data-ask]').forEach(form => {
    form.noValidate = true;
    const words = form.querySelector('textarea'), email = form.querySelector('[type=email]'), link = form.querySelector('[data-link]'), button = form.querySelector('button'), note = form.querySelector('.note');
    const wrong = (box, text) => { const p = document.getElementById(box.getAttribute('aria-describedby')); p.textContent = text; box.setAttribute('aria-invalid', 'true'); };
    const clear = box => { document.getElementById(box.getAttribute('aria-describedby')).textContent = ''; box.removeAttribute('aria-invalid'); };
    [words, email].forEach(box => box.addEventListener('input', () => clear(box)));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (button.disabled) return;
      const said = words.value.trim(), to = email.value.trim(); let first;
      if (!to) { wrong(email, 'We need your email, so Nav knows where to write back.'); first = email; }
      else if (!good(to)) { wrong(email, 'That doesn’t look right. It should look like you@yourcompany.com.'); first = email; }
      if (!said) { wrong(words, 'A sentence or two goes here, however rough.'); first = words; }
      if (first) return first.focus();
      const from = [...new URLSearchParams(location.search)].filter(([k]) => /^utm_[a-z_]{1,30}$/i.test(k)).map(([k, v]) => `${k}: ${v.slice(0, 200)}`);
      const body = new URLSearchParams({
        [words.name]: [said, '', `Time zone: ${Intl.DateTimeFormat().resolvedOptions().timeZone || ''}`, ...(document.referrer ? [`Came from: ${document.referrer}`] : []), ...from, `Page: ${location.origin}${location.pathname}`, `Visit: ${visit}`].join('\n'),
        [email.name]: to, [form.dataset.product]: (link && link.value.trim()) || 'No link given'
      });
      const was = button.textContent; button.disabled = true; button.textContent = 'Sending…'; note.textContent = '';
      let sent = false;
      // Google doesn't let a page read its answer, so "sent" means the request got through.
      for (let i = 0; i < 2 && !sent; i++) try { await fetch(form.action, { method: 'POST', mode: 'no-cors', body, keepalive: true, signal: AbortSignal.timeout(8000) }); sent = true; } catch {}
      button.disabled = false; button.textContent = was;
      if (!sent) { note.innerHTML = 'That didn’t send. Your words are still in the box, so try once more, or <a href="https://www.linkedin.com/company/mogulith">message Mogulith on LinkedIn</a>.'; return; }
      const done = document.createElement('div'); done.className = 'sent'; done.innerHTML = '<p class="long" tabindex="-1">Got it, thank you.</p><p>Nav will write back to <b></b>.</p>';
      done.querySelector('b').textContent = to; form.replaceWith(done); done.firstChild.focus();
    });
  });
})();
