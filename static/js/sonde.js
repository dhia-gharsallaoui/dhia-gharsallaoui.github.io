/* The dark map, and only the map: generic labels, no product interface. */
{
const box = document.getElementById('map'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const I = {
  disk: 'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3',
  cloud: 'M7 18.5a4.2 4.2 0 0 1-.6-8.35A6 6 0 0 1 18 9.9a4.35 4.35 0 0 1-.4 8.6z',
  fw: 'M12 3l7.5 3v5c0 4.6-3.2 8.2-7.5 10-4.3-1.8-7.5-5.4-7.5-10V6z',
  sw: 'M2.5 8.5h19v7h-19zM6 12h.01M9 12h.01M12 12h.01M15 12h.01M18 12h.01',
  srv: 'M4 4.5h16v6H4zM4 13.5h16v6H4zM7.5 7.5h.01M7.5 16.5h.01M11 7.5h6M11 16.5h6',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
};
// id: icon, label, x, y, seconds after the first node
const N = {
  c1: ['sw', 'Core', 690, 405, 0], c2: ['sw', 'Core', 690, 165, .5], fw: ['fw', 'Firewall', 530, 285, .8],
  r7: ['sw', 'Rack', 880, 500, .6], r6: ['disk', 'Storage', 880, 375, .9], r8: ['sw', 'Rack', 880, 240, 1.1], r3: ['sw', 'Rack', 880, 105, 1.4],
  cl: ['cloud', 'Cloud', 350, 215, 1.5], g7: ['srv', 'Servers', 1070, 500, 1.3], g8: ['srv', 'Servers', 1070, 240, 1.8], g3: ['srv', 'Servers', 1070, 105, 2.1],
  st: ['disk', 'Storage', 160, 105, 2.2], of: ['home', 'Office', 160, 265, 2.4],
};
const L = [['c1', 'c2'], ['c1', 'fw'], ['c1', 'r7'], ['c1', 'r6'], ['c1', 'r8'], ['c2', 'fw'], ['c2', 'r8'], ['c2', 'r3'], ['r7', 'g7'], ['r8', 'g8'], ['r3', 'g3'], ['fw', 'cl'], ['cl', 'st'], ['cl', 'of']];
const CUT = ['fw', 'c1', 'r7', 'g7'];
const curve = (a, b) => { const [, , x1, y1] = N[a], [, , x2, y2] = N[b], m = (x1 + x2) / 2; return x1 === x2 ? [x1, y1, x1, (y1 + y2) / 2, x2, (y1 + y2) / 2, x2, y2] : [x1, y1, m, y1, m, y2, x2, y2]; };
const cut = (...k) => k.every(q => CUT.includes(q)) ? ' cut' : '';
box.innerHTML = `<svg viewBox="0 0 1170 600" aria-hidden="true"><g id="net">
${L.map(([a, b]) => { const c = curve(a, b); return `<path class="ln${cut(a, b)}" pathLength="1" style="--d:${Math.max(0, N[b][4] - .35)}s" d="M${c[0]} ${c[1]}C${c.slice(2).join(' ')}"/>`; }).join('')}
<g id="pks"></g>
${Object.entries(N).map(([k, [i, t, x, y, d]]) => `<g transform="translate(${x} ${y})"><g class="nd${cut(k)}${k === 'fw' ? ' root' : ''}" style="--d:${d}s"><circle class="halo" r="48"/><rect x="-29" y="-29" width="58" height="58" rx="17"/><path transform="translate(-14.5 -14.5) scale(1.21)" d="${I[i]}"/><text y="53">${t}</text></g></g>`).join('')}
</g></svg>`;
const net = box.querySelector('#net'), pks = box.querySelector('#pks');
if (calm) net.classList.add('on', 'bad');
else {
  // traffic between servers and storage, as white dots on the cables
  const ROUTES = [['g7', 'r7', 'c1', 'fw', 'cl', 'st'], ['g8', 'r8', 'c2', 'fw', 'cl', 'st'], ['g3', 'r3', 'c2', 'fw', 'cl', 'of'], ['g7', 'r7', 'c1', 'r6'], ['g8', 'r8', 'c1', 'r6'], ['of', 'cl', 'fw', 'c2', 'r3', 'g3']];
  const at = (c, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(j => k[0] * c[j] + k[1] * c[2 + j] + k[2] * c[4 + j] + k[3] * c[6 + j]); };
  const dots = Array.from({ length: 14 }, (_, i) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); e.setAttribute('r', 4); e.setAttribute('class', 'pk'); pks.append(e); return { e, r: ROUTES[i % ROUTES.length], o: i * .83 }; });
  const DRAWN = 3.4, BREAK = 7.2, MEND = 11.8, END = 16.5; // one loop, in seconds
  let t = 0, last = 0, raf = 0, seen = false;
  const step = now => {
    raf = 0; const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now; t += dt;
    if (t > END + .9) t = 0;
    const bad = t > BREAK && t < MEND;
    net.classList.toggle('on', t > .05 && t < END); net.classList.toggle('bad', bad);
    for (const d of dots) {
      const legs = d.r.length - 1, p = ((t * 1.15 + d.o) % (legs + .6)), leg = Math.floor(p), a = d.r[leg], b = d.r[leg + 1];
      let o = t > DRAWN && t < END && b ? 1 : 0;
      if (bad && b && (CUT.includes(d.r[0]) && d.r.includes('fw'))) o = leg < 3 && p < 2.72 ? 1 : 0; // stops at the firewall
      if (b) { const [x, y] = at(curve(a, b), p - leg); d.e.setAttribute('cx', x); d.e.setAttribute('cy', y); }
      d.e.setAttribute('opacity', o * Math.min(1, Math.max(0, (t - DRAWN) * 2)));
    }
    if (seen && !document.hidden) raf = requestAnimationFrame(step);
  };
  const go = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(step); } };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; go(); }, { threshold: .15 }).observe(box);
  document.addEventListener('visibilitychange', go);
}
}
