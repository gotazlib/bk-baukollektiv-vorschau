// Menü, Sprachauswahl und Kontaktformular. Alles andere funktioniert ohne JavaScript.
const burger = document.querySelector('.burger');
const nav = document.getElementById('nav');
const lang = document.querySelector('.lang');
const setMenu = (open) => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); };
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
lang.addEventListener('toggle', () => { if (lang.open) setMenu(false); });
document.addEventListener('click', (e) => { if (!lang.contains(e.target)) lang.open = false; });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (lang.open) { lang.open = false; lang.querySelector('summary').focus(); }
  if (nav.classList.contains('open')) { setMenu(false); burger.focus(); }
});
document.querySelector('[data-year]').textContent = new Date().getFullYear();

const form = document.querySelector('.form');
if (form) {
  const text = JSON.parse(form.dataset.text);
  const status = form.querySelector('[role="status"]');
  const submit = form.querySelector('[type="submit"]');
  const label = submit.textContent;
  // Gleiche Regeln wie auf dem Server
  const rules = {
    name: (v) => v.length >= 2,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    message: (v) => v.length >= 10,
  };
  const field = (id) => document.getElementById(`f-${id}`);
  const check = (id) => {
    const input = field(id);
    const error = document.getElementById(`e-${id}`);
    const ok = rules[id](input.value.trim());
    error.hidden = ok;
    error.textContent = ok ? '' : text[id];
    input.setAttribute('aria-invalid', String(!ok));
    if (ok) input.removeAttribute('aria-describedby'); else input.setAttribute('aria-describedby', error.id);
    return ok;
  };
  const say = (message, bad) => { status.textContent = message; status.classList.toggle('bad', bad); };
  Object.keys(rules).forEach((id) => field(id).addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') check(id); }));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    say('', false);
    const wrong = Object.keys(rules).filter((id) => !check(id));
    if (wrong.length) { field(wrong[0]).focus(); return; }
    submit.disabled = true;
    submit.textContent = text.sending;
    try {
      const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
      const response = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, language: form.dataset.lang }), signal: AbortSignal.timeout(20000) });
      const result = await response.json().catch(() => null);
      // Erfolg nur melden, wenn der Server den Versand bestätigt
      if (response.ok && result?.ok === true) { form.reset(); say(text.success, false); } else say(response.status === 429 ? text.rate : text.failed, true);
    } catch { say(text.failed, true); }
    submit.disabled = false;
    submit.textContent = label;
    status.focus();
  });
}
