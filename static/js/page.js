{
const $ = id => document.getElementById(id), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const nf = n => n.toLocaleString('en-US');

/* ---------- career chart: keep the months current between builds ---------- */
const work = $('work'), today = new Date(), months = today.getFullYear() * 12 + today.getMonth() - work.dataset.origin + 1;
work.style.setProperty('--m', months);
work.querySelectorAll('.track .now').forEach(bar => bar.style.setProperty('--n', months - bar.style.getPropertyValue('--s')));

/* ---------- menu on small screens ---------- */
const menu = $('menu'), setMenu = open => menu.setAttribute('aria-expanded', open), menuOpen = () => menu.getAttribute('aria-expanded') === 'true';
menu.onclick = () => setMenu(!menuOpen());
$('sections').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('click', e => { if (menuOpen() && !e.target.closest('#nav')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen()) { setMenu(false); menu.focus(); } });

/* ---------- lights ---------- */
let fleet = null;
const lit = () => root.dataset.lights !== 'off';
const showLights = () => { $('lights').setAttribute('aria-checked', lit()); $('lights-label').textContent = lit() ? 'Lights on' : 'Lights off'; fleet && fleet.setLights(lit()); wake(); };
$('lights').onclick = () => { root.dataset.lights = lit() ? 'off' : 'on'; try { localStorage.setItem('lights', root.dataset.lights); } catch (e) {} showLights(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { let s; try { s = localStorage.getItem('lights'); } catch (err) {} if (!s) { root.dataset.lights = e.matches ? 'off' : 'on'; showLights(); } });

/* ---------- scene ---------- */
const canvas = $('scene'), hero = $('hero'), stack = $('stack'), contact = $('contact'), nav = $('nav'), tip = $('tip');
const grounds = [[hero, 'raceway'], [$('skills'), 'ink'], [contact, 'raceway']];
const layers = [...document.querySelectorAll('.layer')], word = $('stage-word');
const ptr = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, mouse: false };
function paintNav() {
  let ground = 'paper'; for (const [el, g] of grounds) { const r = el.getBoundingClientRect(); if (r.top <= 61 && r.bottom > 61) { ground = g; break; } }
  if (nav.dataset.g !== ground) nav.dataset.g = ground;
}
addEventListener('scroll', paintNav, { passive: true }); addEventListener('resize', paintNav); paintNav();
let raf = 0, last = 0, hover = -1, hoverT = 0;
function wake() { if (!raf && fleet) raf = requestAnimationFrame(frame); }
function frame(t) {
  raf = 0; const dt = last ? (t - last) / 1000 : .016; last = t;
  const vh = innerHeight, hr = hero.getBoundingClientRect(), sr = stack.getBoundingClientRect(), cr = contact.getBoundingClientRect();
  const onTop = hr.bottom > 0 || sr.bottom > 0, onEnd = cr.top < vh, seen = onTop || onEnd;
  canvas.style.visibility = seen ? 'visible' : 'hidden';
  if (seen && !document.hidden) {
    const k = 1 - Math.exp(-Math.min(dt, .1) * 5); ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k;
    const p = onEnd && !onTop ? 0 : clamp(1 - (sr.top - vh * .12) / (vh * .78)), a = calm ? Math.round(p) : p;
    const mid = vh * .56, c = layers.map(l => { const r = l.getBoundingClientRect(); return r.top + r.height / 2; });
    let act = 0; for (let i = 0; i < 3; i++) act += clamp((mid - c[i]) / (c[i + 1] - c[i])); const f = act % 1; act = Math.floor(act) + clamp((f - .3) / .4) ** 2 * (3 - 2 * clamp((f - .3) / .4));
    const wr = word.getBoundingClientRect(), b = onEnd && !onTop ? clamp((vh - wr.top) / Math.min(wr.height * .85, vh * .6), .0001) : 0;
    const overHall = ptr.mouse && a < .05 && hr.bottom > 120 && !ptr.busy, h = overHall ? fleet.rackUnder(ptr.px, ptr.py) : -1;
    if (h >= 0) { if (h !== hover) hoverT = 0; hover = h; hoverT += (1 - hoverT) * k * 2; tip.hidden = false; tip.textContent = `Rack ${h + 1}: ${fleet.rackBusy(h)} of 64 GPUs busy`; tip.style.transform = `translate(${Math.min(ptr.px + 16, innerWidth - 230)}px,${ptr.py + 18}px)`; }
    else { hoverT *= 1 - k * 2; tip.hidden = true; }
    const overWord = ptr.mouse && ptr.py > wr.top && ptr.py < wr.bottom;
    fleet.draw({ a, b: calm && b ? 1 : b, active: act, ptr: calm ? { x: 0, y: 0 } : ptr, hall: $('stage-hall').getBoundingClientRect(), stack: $('stage-stack').getBoundingClientRect(), word: wr, hover, hoverT, px: overWord ? ptr.px : 0, py: ptr.py }, dt);
    if (!calm) wake();
  }
}
try { fleet = window.Fleet(canvas, calm); } catch (e) { console.warn(e); }
if (fleet) {
  fleet.letter('DHIA'); (document.fonts ? document.fonts.load('800 100px Archivo') : Promise.resolve()).then(() => { fleet.letter('DHIA'); wake(); });
  addEventListener('resize', () => { fleet.size(); wake(); }); addEventListener('scroll', wake, { passive: true }); document.addEventListener('visibilitychange', () => { last = 0; wake(); });
  addEventListener('pointermove', e => { ptr.mouse = e.pointerType === 'mouse'; ptr.px = e.clientX; ptr.py = e.clientY; ptr.busy = !!e.target.closest('a,button,form,h1,p,nav'); if (ptr.mouse) { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; } wake(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ptr.mouse = false; });
  const st = $('status'), count = () => `${fleet.jobCount()} jobs running on ${nf(fleet.busy())} of 4,096 GPUs.`;
  let hold = 0; st.textContent = count(); setInterval(() => { if (!document.hidden && Date.now() > hold) { st.setAttribute('aria-live', 'off'); st.textContent = count(); } }, 2500);
  fleet.on(m => { if (m.type === 'done') { hold = Date.now() + 4000; st.setAttribute('aria-live', 'polite'); st.textContent = `Your job finished. Its ${nf(m.gpus)} GPUs are free again.`; } });
  $('job').onsubmit = e => {
    e.preventDefault(); const n = +new FormData(e.target).get('gpus'), r = fleet.submit(n); hold = Date.now() + 9000; st.setAttribute('aria-live', 'polite');
    if (!r) { st.textContent = 'No room for that job right now. Try a smaller one.'; return; }
    const first = r.racks[0], end = r.racks[r.racks.length - 1];
    st.textContent = (n === 8 ? `Your 8 GPUs are on one server in rack ${first}.` : n === 64 ? `Your 64 GPUs fill rack ${first}.` : `Your ${nf(n)} GPUs are on racks ${first} to ${end}, side by side in one row to keep traffic local.`)
      + (r.moved ? ` ${r.moved} smaller job${r.moved > 1 ? 's' : ''} moved to make room.` : '');
    wake();
  };
} else { root.classList.add('no-scene'); canvas.remove(); $('job').remove(); }
showLights();
}
