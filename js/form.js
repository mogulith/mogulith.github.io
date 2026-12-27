// The form: link, then email in the same box, then a few optional questions once those two have been sent.
// Where it all goes is set in js/config.js.

// ---------- Reading what people type ----------
const SLIPS = { con: 'com', cmo: 'com', ocm: 'com', comm: 'com', vom: 'com', cpm: 'com' }; // endings nobody has, and what they meant
export function readLink(raw) {
  let t = String(raw || '').trim();
  if (!t) return { error: 'Your product’s link goes here first.' };
  if (/\s/.test(t)) return { error: 'I just need the link, something like acme.com.' };
  if (/^[^/@]+@[^/@]+$/.test(t)) return { error: 'That looks like an email. I need the link people use to sign up.' };
  t = t.replace(/^(h?t?t?ps?:?\/{1,2}|\/\/)/i, '').replace(/^([^/?#]*)/, m => m.replace(/,/g, '.').replace(/\.+$/, ''));
  if (/^[a-z][a-z+.-]*:(?!\d)/i.test(t)) return { error: 'I need a web link, something like acme.com.' };
  let url;
  try { url = new URL('https://' + t); } catch { return { error: 'I can’t read that one. Something like acme.com works.' }; }
  const host = url.hostname.toLowerCase();
  if (!host.includes('.')) return { error: /^[a-z0-9-]{2,40}$/.test(host) && host !== 'localhost' ? `Almost. Add the ending too, like ${host}.com or ${host}.ai.` : 'I need a link I can open, something like acme.com.' };
  if (/^www\.[^.]+$/.test(host)) return { error: `Almost. Add the ending too, like ${host.slice(4)}.com or ${host.slice(4)}.ai.` };
  if (/^[\d.]+$/.test(host)) return { error: 'I need a link anyone can open, something like acme.com.' };
  if (url.username || host.length > 253 || !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,24}|xn--[a-z0-9-]{2,59})$/.test(host)) return { error: 'I can’t read that one. Something like acme.com works.' };
  const tail = (url.pathname === '/' ? '' : url.pathname) + url.search + url.hash;
  const slip = SLIPS[host.split('.').pop()];
  if (slip) return { error: `Did you mean ${host.replace(/[^.]+$/, slip)}?` };
  return { href: 'https://' + host + (url.port ? ':' + url.port : '') + tail, host: host.replace(/^www\./, '') };
}
export function readEmail(raw) {
  const t = String(raw || '').trim().replace(/^mailto:/i, '');
  if (!t) return { error: 'I need your email, so I know where to send the video.' };
  if (/\s/.test(t)) return { error: 'I just need the address, with no spaces in it.' };
  if (!t.includes('@')) return { error: 'There’s no @ in that one. Have another look?' };
  if (!/^[^@,;:<>()"\\]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/i.test(t) || t.includes('..')) return { error: 'That doesn’t look right. It should look like you@acme.com.' };
  const slip = SLIPS[t.toLowerCase().split('.').pop()];
  if (slip) return { error: `Did you mean ${t.replace(/[^.]+$/, slip)}?` };
  return { email: t };
}

// ---------- Sending ----------
const visit = { id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36), page: location.origin + location.pathname, from: document.referrer };
new URLSearchParams(location.search).forEach((v, k) => { if (/^utm_[a-z_]{1,30}$/i.test(k)) visit[k.toLowerCase()] = v.slice(0, 200); });
const told = { link: '', email: '', more: [] };

// Google Forms doesn't let a page read its reply, so "sent" means the request got through.
async function send() {
  const form = window.MOGULITH?.form;
  if (!form?.action) return true;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const lines = [...(told.more.length ? told.more : ['Only the link and email so far.']), `Time zone: ${zone}`,
    ...(visit.from ? [`Came from: ${visit.from}`] : []), ...Object.entries(visit).filter(([k]) => k.startsWith('utm_')).map(([k, v]) => `${k}: ${v}`), `Page: ${visit.page}`, `Visit: ${visit.id}`];
  const body = new URLSearchParams({ [form.product]: told.link, [form.email]: told.email, [form.answers]: lines.join('\n') });
  for (let i = 0; i < 2; i++) {
    try { await fetch(form.action, { method: 'POST', mode: 'no-cors', body, keepalive: true, signal: AbortSignal.timeout(8000) }); return true; } catch { /* one more go */ }
  }
  return false;
}

// ---------- The screens ----------
const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const picks = (name, title, options) => `<fieldset><legend>${title}</legend><div class="pick">${options.map(o => `<label><input type="radio" name="${name}" value="${o}"><span>${o}</span></label>`).join('')}</div></fieldset>`;
let forms = [], count = 0;

export function mountForms() {
  forms = [...document.querySelectorAll('[data-ask]')];
  forms.forEach(form => {
    form.first = form.innerHTML;
    form.addEventListener('submit', e => { e.preventDefault(); form.step === 'email' ? takeEmail(form) : takeLink(form); });
    form.addEventListener('input', () => { form.querySelector('.ask-err').textContent = ''; form.querySelector('input').removeAttribute('aria-invalid'); });
  });
}
function complain(form, words) {
  const input = form.querySelector('.ask-row input');
  form.querySelector('.ask-err').textContent = words;
  input.setAttribute('aria-invalid', 'true');
  input.focus();
}
function takeLink(form) {
  const r = readLink(form.querySelector('input').value);
  if (r.error) return complain(form, r.error);
  form.link = r.href;
  const id = 'email' + ++count;
  form.step = 'email';
  form.innerHTML = `<p class="got"><span>Your link is <b></b></span><button type="button" class="text-btn change">Change the link</button></p>
    <label for="${id}">Where should I send the video?</label>
    <div class="ask-row"><input id="${id}" name="email" type="email" autocomplete="email" placeholder="you@yourcompany.com" aria-describedby="err-${id}"><button class="btn">Send my video here</button></div>
    <p class="ask-err" id="err-${id}" role="alert"></p><p class="where">This comes only to me. No mailing list, and I won’t chase you.</p>
    <details class="where"><summary>What gets saved?</summary>Your link, your email, any answers you add, your time zone, the page or advert that sent you here, and a random visit number. It’s kept in a private Google Form.</details>`;
  form.querySelector('b').textContent = r.host;
  form.querySelector('.text-btn').onclick = () => { form.typed = form.querySelector('input').value; form.step = ''; form.innerHTML = form.first; const i = form.querySelector('input'); i.value = r.href.replace(/^https:\/\//, ''); i.focus(); };
  const input = form.querySelector('input');
  input.value = form.typed || told.email;
  input.focus({ preventScroll: true });
}
async function takeEmail(form) {
  const r = readEmail(form.querySelector('input').value), button = form.querySelector('.btn');
  if (r.error) return complain(form, r.error);
  if (button.disabled) return;
  told.email = r.email; told.link = form.link;
  const change = form.querySelector('.change');
  button.disabled = change.disabled = true; button.textContent = 'Sending…';
  if (await send()) return finish(form);
  button.disabled = change.disabled = false; button.textContent = 'Try again';
  complain(form, 'That didn’t go through. Check your connection and try again.');
}
function finish(from) {
  document.documentElement.dataset.sent = from.id || 'top'; dispatchEvent(new Event('mogulith-sent'));
  let mine;
  // The other form becomes a thank-you too, unless there's something different in it.
  forms = forms.filter(form => {
    const typed = form.step === 'email' ? form.link : form.querySelector('input').value.trim(), other = typed && (readLink(typed).href || typed);
    if (form !== from && other && other !== from.link) return true;
    const n = ++count, done = make(`<div class="done"><h3 tabindex="-1">Sent. Thank you.</h3><p>The video will come to <b></b>. If it isn’t there after three working days, <a href="https://www.linkedin.com/company/mogulith" target="_blank" rel="noopener">message Mogulith on LinkedIn</a>. If you have another minute, these help me look in the right place.</p>
      ${picks('open' + n, 'Can people sign up without talking to you?', ['Yes', 'Not yet'])}
      ${picks('pay' + n, 'Does anybody pay you for it yet?', ['Yes', 'Not yet'])}
      ${picks('need' + n, 'Do I need anything to get past sign-up?', ['No', 'A file or data', 'An invite'])}
      <fieldset><legend id="say${n}">Where do you think people stop?</legend><textarea aria-labelledby="say${n}" maxlength="1200"></textarea></fieldset>
      <button type="button" class="btn">Send these too</button><p class="ask-err" role="alert"></p></div>`);
    done.querySelector('b').textContent = told.email;
    done.querySelector('.btn').onclick = async e => {
      const val = i => done.querySelectorAll('fieldset')[i].querySelector('input:checked')?.value, words = done.querySelector('textarea').value.trim(), button = e.target;
      const more = [val(0) && `Open sign-up: ${val(0)}`, val(1) && `Paying customers: ${val(1)}`, val(2) && `Needed to get past sign-up: ${val(2)}`, words && `Where they think people stop: ${words}`].filter(Boolean);
      if (!more.length) { done.querySelector('.ask-err').textContent = 'Nothing’s filled in yet. That’s fine, I already have your link.'; return; }
      told.more = more; button.disabled = true; button.textContent = 'Sending…';
      if (await send()) { document.querySelectorAll('.done').forEach(d => { d.innerHTML = '<h3 tabindex="-1">That’s everything. Thank you.</h3><p>I’ll watch for the places you mentioned.</p>'; if (!words) d.querySelector('p').textContent = 'The video will come by email within three working days.'; }); done.scrollIntoView({ block: 'center' }); done.querySelector('h3').focus({ preventScroll: true }); }
      else { button.disabled = false; button.textContent = 'Try again'; done.querySelector('.ask-err').textContent = 'That didn’t go through, but I do have your link and email.'; }
    };
    form.replaceWith(done);
    done.parentElement.querySelector('.why')?.setAttribute('hidden', '');
    if (form === from) mine = done;
    return false;
  });
  document.documentElement.classList.toggle('all-sent', !forms.length);
  if (!forms.length) document.querySelector('.starts a')?.replaceWith('I have your link');
  // Last, so nothing above it changes height while the page is moving.
  mine.scrollIntoView({ block: mine.offsetHeight > innerHeight * .8 ? 'start' : 'center' }); mine.querySelector('h3').focus({ preventScroll: true });
}
