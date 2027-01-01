/* Contact form: checks the fields, then sends through Web3Forms. */
{
const form = document.getElementById('note'), status = document.getElementById('note-status');
const button = form.querySelector('button[type=submit]');
const PROBLEM = {
  'n-name': 'Add your name.',
  'n-email': 'Add an email address so I can reply.',
  'n-msg': 'Write a short message first.',
};
const FAILED = 'Your message wasn’t sent. Try again, or reach me on LinkedIn.';
form.noValidate = true;

const firstProblem = () => {
  const fields = [...form.querySelectorAll('input[required],textarea[required]')];
  const bad = fields.filter(f => !f.checkValidity() || !f.value.trim());
  fields.forEach(f => f.removeAttribute('aria-invalid'));
  bad.forEach(f => f.setAttribute('aria-invalid', 'true'));
  return bad[0];
};

form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = firstProblem();
  if (bad) { status.textContent = PROBLEM[bad.id]; bad.focus(); return; }
  status.textContent = 'Sending…';
  button.disabled = true;
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const out = await res.json();
    if (!res.ok || !out.success) throw new Error(out.message || `HTTP ${res.status}`);
    form.reset();
    status.textContent = 'Message sent. I’ll get back to you soon.';
  } catch (err) {
    console.error('Contact form:', err);
    status.textContent = FAILED;
  } finally {
    button.disabled = false;
  }
});
}
