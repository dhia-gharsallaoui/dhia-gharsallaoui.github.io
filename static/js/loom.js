/* Draws the fibres behind the skills list. Positions come from the real text, so the list works without it. */
{
const $ = id => document.getElementById(id), sec = $('skills'), loom = $('loom'), base = $('fibre'), glow = $('light');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, B = base.getContext('2d'), G = glow.getContext('2d');
const ns = 'http://www.w3.org/2000/svg';
const areas = [...loom.querySelectorAll('.area')].map(el => ({ el, h: el.querySelector('h3'), li: [...el.querySelectorAll('li')], c: getComputedStyle(el).getPropertyValue('--c').trim(), o: +getComputedStyle(el).getPropertyValue('--o'), left: !!el.closest('.l'), t: calm ? 1 : 0, on: calm }));
let trunk = calm ? 1 : 0, F = [], W = 0, H = 0, dpr = 1, small = false, hotA = null, hotL = null, dirty = true, seen = false, raf = 0, last = 0, lw = 2;

const layout = () => {
  small = innerWidth <= 1270; const box = sec.getBoundingClientRect(); W = box.width; H = box.height; dpr = Math.min(devicePixelRatio || 1, 2);
  const groups = small ? [[areas.slice().sort((a, b) => a.o - b.o), 1]] : [[areas.filter(a => a.left), -1], [areas.filter(a => !a.left), 1]];
  const sp = small ? 1.15 : 2.9, mid = small ? 10 : W / 2; lw = small ? .85 : 1.9;
  for (const [list, dir] of groups) { let k = list.reduce((s, a) => s + a.li.length, 0); for (const a of list) { a.k0 = k; a.dir = dir; k -= a.li.length; a.el.style.setProperty('--pad', (small ? k * sp + 6 : a.k0 * sp + 22 + (dir < 0 ? 2 : 2)) + 'px'); a.el.style.setProperty('--n', a.li.length); a.el.style.setProperty('--sp', sp + 'px'); } }
  const r = sec.getBoundingClientRect(); H = r.height; F = [];
  for (const a of areas) {
    const hb = a.h.getBoundingClientRect(), y0 = hb.bottom - r.top + (small ? 10 : 9), R = small ? 12 : 24, turn = mid + a.dir * (a.k0 * sp) + a.dir * R, rg = document.createRange(); rg.selectNodeContents(a.h);
    const nb = rg.getBoundingClientRect(), edge = (a.dir > 0 ? nb.right : nb.left) - r.left; // fibres start to fan out past the name
    a.li.forEach((li, j) => {
      const x = mid + a.dir * (a.k0 - j) * sp, y = y0 + j * sp, rad = R + j * sp, b = li.getBoundingClientRect();
      let d = `M${x} -4V${y - rad}A${rad} ${rad} 0 0 ${a.dir > 0 ? 0 : 1} ${turn} ${y}`, end = null;
      if (small) d += `H${W + 6}`;
      else { const xs = (a.dir < 0 ? b.right : b.left) - r.left - a.dir * 24, ys = b.top - r.top + b.height / 2, fan = Math.min(112, Math.max(66, a.dir * (xs - edge) - 4)), xf = xs - a.dir * fan, hd = a.dir * fan * .58; d += `L${xf} ${y}C${xf + hd} ${y} ${xs - hd} ${ys} ${xs} ${ys}`; end = [xs, ys]; }
      const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d);
      F.push({ a, li, path: new Path2D(d), len: p.getTotalLength(), end, j, al: 1, down: y - rad + 4 });
    });
  }
  for (const c of [base, glow]) { c.width = W * dpr; c.height = H * dpr; }
  dirty = true; wake();
};

const aim = f => !hotA ? 1 : hotL ? (f.li === hotL ? 1 : f.a === hotA ? .34 : .1) : f.a === hotA ? 1 : .12;
const paint = () => {
  B.setTransform(dpr, 0, 0, dpr, 0, 0); B.clearRect(0, 0, W, H); B.lineCap = 'butt';
  for (const f of F) {
    // the trunk drops first; each area's fibres then run out to their plugs when that area comes into view
    const q = Math.min(1, Math.max(0, f.a.t * 1.35 - f.j * .035)), e = 1 - (1 - q) ** 3, reach = f.down * (1 - (1 - trunk) ** 3) * (1 - e) + f.len * e;
    B.globalAlpha = f.al; B.strokeStyle = f.a.c; B.lineWidth = f.li === hotL ? lw + 1 : lw;
    B.setLineDash(e < 1 ? [reach, f.len + 9] : []); B.stroke(f.path);
    if (f.end && e > .985) { // the plug
      const [x, y] = f.end, d = f.a.dir; B.fillStyle = f.a.c; B.fillRect(d > 0 ? x : x - 9, y - 3.5, 9, 7); B.fillStyle = '#fff'; B.fillRect(d > 0 ? x + 9 : x - 13, y - 1.5, 4, 3);
    }
  }
  B.globalAlpha = 1; B.setLineDash([]);
};

/* light travelling through the fibres */
const P = []; let next = 0;
const pulse = dt => {
  next -= dt; const ready = F.filter(f => f.a.t >= 1 && (!hotA || (hotL ? f.li === hotL : f.a === hotA)));
  if (next <= 0 && ready.length) { next = hotA ? .07 : .09; const f = ready[Math.floor(Math.random() * ready.length)]; if (!P.some(p => p.f === f && p.s < 260)) P.push({ f, s: 0 }); }
  G.setTransform(dpr, 0, 0, dpr, 0, 0); G.clearRect(0, 0, W, H); G.lineCap = 'round';
  for (let k = P.length; k--;) {
    const p = P[k], n = small ? 26 : 46; p.s += dt * (small ? 620 : 900); if (p.s > p.f.len + n || !F.includes(p.f)) { P.splice(k, 1); continue; }
    if (hotA && p.f.a !== hotA) { P.splice(k, 1); continue; }
    G.setLineDash([n, p.f.len + n]); G.lineDashOffset = n - p.s;
    G.strokeStyle = p.f.a.c; G.globalAlpha = .35; G.lineWidth = lw + (small ? 2.5 : 6); G.stroke(p.f.path);
    G.strokeStyle = '#fff'; G.globalAlpha = 1; G.lineWidth = lw + .5; G.stroke(p.f.path);
  }
  G.globalAlpha = 1;
};
function wake() { if (!raf && (seen || calm)) raf = requestAnimationFrame(step); }
function step(now) {
  raf = 0; const dt = last ? Math.min((now - last) / 1000, .05) : .016; last = now;
  if (trunk < 1) { trunk = Math.min(1, trunk + dt / 1.1); dirty = true; }
  for (const a of areas) { if (!a.on && a.h.getBoundingClientRect().top < innerHeight * .9) a.on = true; if (a.on && trunk > .45 && a.t < 1) { a.t = Math.min(1, a.t + dt / 1.25); dirty = true; } }
  for (const f of F) { const w = aim(f); if (Math.abs(w - f.al) > .01) { f.al = calm ? w : f.al + (w - f.al) * Math.min(1, dt * 14); dirty = true; } else f.al = w; }
  if (dirty) { dirty = false; paint(); }
  if (!calm) { pulse(dt); if (seen && !document.hidden) raf = requestAnimationFrame(step); }
}
const heat = e => {
  const el = e && e.target.closest('.area'), li = e && e.target.closest('.area li'), a = areas.find(x => x.el === el) || null, on = li || (e && e.target.closest('.area h3')) ? a : null;
  if (on === hotA && li === hotL) return; hotA && hotA.el.classList.remove('hot'); hotL && hotL.classList.remove('hot');
  hotA = on; hotL = on ? li : null; on && on.el.classList.add('hot'); hotL && hotL.classList.add('hot'); loom.classList.toggle('trace', !!on); dirty = true; wake();
};
loom.addEventListener('pointerover', e => e.pointerType === 'mouse' && heat(e)); loom.addEventListener('pointerleave', () => heat(null));
new IntersectionObserver(e => { seen = e[0].isIntersecting; last = 0; wake(); }).observe(sec);
new ResizeObserver(() => { const b = sec.getBoundingClientRect(); if (Math.abs(b.width - W) > 1 || Math.abs(b.height - H) > 1) layout(); }).observe(sec);
document.addEventListener('visibilitychange', () => { last = 0; wake(); });
layout(); document.fonts && document.fonts.ready.then(layout);
}
