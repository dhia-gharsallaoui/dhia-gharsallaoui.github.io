/* One fleet of 4,096 cells (64 racks x 8 nodes x 8 GPUs) drawn with WebGL2.
   The same instances take three formations: the data hall, the four-layer stack, and the wordmark.
   64 racks = 4 layers x 16 tiles = a 16 x 4 board of 8 x 8 cells, so nothing is added or hidden. */
window.Fleet = (canvas, calm) => {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true });
  if (!gl) return null;
  const RACKS = 64, CELLS = 4096, N = RACKS + CELLS, AGENTS = 12;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  /* ---------- formations ---------- */
  const A = name => ({ hp: 0, hs: 3, kp: 6, ks: 9, wp: 12, ws: 15, meta: 18 }[name]);
  const S = 22, buf = new Float32Array(N * S);
  const put = (i, at, x, y, z) => { buf[i * S + at] = x; buf[i * S + at + 1] = y; buf[i * S + at + 2] = z; };
  const rackAt = r => ({ x: (r % 16 - 7.5) * .7, z: (1.5 - (r >> 4)) * 2.15 });
  const agentOf = new Int8Array(CELLS).fill(-1), podH = new Float32Array(CELLS), podC = new Uint8Array(CELLS);
  for (let r = 0; r < RACKS; r++) {
    const { x, z } = rackAt(r), L = r >> 4, tx = (r & 3) - 1.5, tz = ((r >> 2) & 3) - 1.5;
    put(r, A('hp'), x, 1, z); put(r, A('hs'), .62, 2, 1);
    put(r, A('kp'), tx * 1.05, (L - 1.5) * 1.05, tz * 1.05); put(r, A('ks'), 1, .07, 1);
    put(r, A('wp'), (r % 16 - 7.5) * .8, (1.5 - (r >> 4)) * .8, -.2); put(r, A('ws'), 0, 0, 0);
    buf.set([1, r, L, rnd()], r * S + 18);
  }
  for (let c = 0; c < CELLS; c++) {
    const i = RACKS + c, r = c >> 6, n = (c >> 3) & 7, g = c & 7, { x, z } = rackAt(r);
    const L = r >> 4, tx = (r & 3) - 1.5, tz = ((r >> 2) & 3) - 1.5, ox = tx * 1.05, oz = tz * 1.05, top = (L - 1.5) * 1.05 + .035;
    put(i, A('hp'), x + (g - 3.5) * .068, .2 + n * .23, z + .505); put(i, A('hs'), .05, .17, .03);
    let px = ox + (g - 3.5) * .12, pz = oz + (n - 3.5) * .12, sx = .08, sy = .07, sz = .08;
    if (L === 0) { sy = (g === 0 || g === 7) ? .05 : .15; sz = .085; sx = .095; }
    if (L === 1) {
      const lane = (g & 3) * .25 - .375, along = (n - 3.5) * .131;
      if (g < 4) { px = ox + along; pz = oz + lane; sx = .131; sy = .022; sz = .03; }
      else { px = ox + lane; pz = oz + along; sx = .03; sy = .022; sz = .131; }
    }
    if (L === 2) {
      const q = (r * 16 + (n >> 1) * 4 + (g >> 1)) * 2654435761 >>> 0;
      px = ox + ((g >> 1) - 1.5) * .25 + ((g & 1) - .5) * .095; pz = oz + ((n >> 1) - 1.5) * .25 + ((n & 1) - .5) * .095;
      podH[c] = [.05, .05, .12, .2, .32][(q >>> 8) % 5]; podC[c] = (q >>> 16) % 4; sx = sz = .088; sy = podH[c];
    }
    if (L === 3) {
      const k = c - 3 * 1024;
      if (k % 85 === 0 && k / 85 < AGENTS) { agentOf[c] = k / 85; px = pz = 0; sx = sz = .2; sy = .2; }
      else { sx = sz = .04; sy = .016; }
    }
    const lift = L === 1 && g > 3 ? .06 : 0;
    put(i, A('kp'), px, top + lift + sy / 2, pz); put(i, A('ks'), sx, sy, sz);
    const col = (r % 16) * 8 + g, row = (r >> 4) * 8 + n;
    put(i, A('wp'), (col - 63.5) * .1, (15.5 - row) * .1, 0); put(i, A('ws'), .03, .03, .03);
    buf.set([0, r, L, rnd()], i * S + 18);
  }
  /* rasterise the wordmark onto the 128 x 32 board */
  const ink = new Uint8Array(CELLS);
  const letter = (text) => {
    const c = Object.assign(document.createElement('canvas'), { width: 512, height: 128 }), x = c.getContext('2d', { willReadFrequently: true });
    x.font = '800 100px Archivo, Arial, sans-serif'; try { x.fontStretch = 'extra-expanded'; } catch (e) {}
    const m = x.measureText(text), h = m.actualBoundingBoxAscent, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    x.setTransform(496 / w, 0, 0, 120 / h, 8, 124); x.fillText(text, m.actualBoundingBoxLeft, 0);
    const d = x.getImageData(0, 0, 512, 128).data;
    for (let k = 0; k < CELLS; k++) {
      const r = k >> 6, n = (k >> 3) & 7, g = k & 7, col = (r % 16) * 8 + g, row = (r >> 4) * 8 + n;
      let a = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) a += d[((row * 4 + v) * 512 + col * 4 + u) * 4 + 3];
      ink[k] = a > 2040 ? 1 : 0;
      put(RACKS + k, A('ws'), ...(ink[k] ? [.09, .09, .34] : [.03, .03, .03]));
    }
  };

  /* ---------- GL ---------- */
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU;
  layout(location=3) in vec3 hp; layout(location=4) in vec3 hs; layout(location=5) in vec3 kp; layout(location=6) in vec3 ks;
  layout(location=7) in vec3 wp; layout(location=8) in vec3 ws; layout(location=9) in vec4 meta; layout(location=10) in vec4 aC;
  uniform float uA,uB,uT,uActive,uHover,uHoverT,uShadow,uGlow,uSc,uD; uniform mat3 uR; uniform vec3 uTarget; uniform vec2 uCenter,uRes; uniform vec3 uPtr;
  out vec3 vN; out vec2 vU; out vec4 vC; out float vShell,vDim,vHot;
  void main(){
    float shell=meta.x, L=meta.z, rd=meta.w;
    float a=smoothstep(0.,1.,clamp(uA*1.5-rd*.5,0.,1.));
    vec3 kq=kp; float ld=clamp(L-uActive,-1.,1.); kq.y+=ld>0.?ld*1.25:ld*.6;
    vec3 kz=ks;
    vec3 p=mix(hp,kq,a), s=mix(hs,kz,a);
    p.y+=sin(a*3.14159)*(.5+rd*1.3);
    if(abs(meta.y-uHover)<.5) p.y+=.16*uHoverT*(1.-a);
    float b=uB>0.?smoothstep(0.,1.,clamp(uB*1.7-rd*.7,0.,1.)):0.;
    vHot=0.;
    if(uB>0.){
      vec3 w=wp, z=ws;
      float d=distance(wp.xy,uPtr.xy); float h=uPtr.z*exp(-d*d*1.1);
      h=max(h,.34*exp(-pow((wp.x-(mod(uT*2.2,22.)-9.)),2.)*1.4));
      z.xy+=h*.03*step(ws.x,.05); z.z+=h*.9; vHot=h*step(.05,ws.x);
      w.z+=z.z*.5;
      w+=(1.-b)*vec3(rd*3.-1.5,-3.-rd*5.,rd*4.); p=w; s=z*b*(1.-shell);
    }
    vDim=clamp(abs(L-uActive),0.,1.)*smoothstep(.8,1.,a)*(uB>0.?0.:1.);
    vec3 q=p+aP*s;
    if(uGlow>.5){ q=p; }
    if(uShadow>.5){ q.x+=q.y*.62; q.z-=q.y*.12; q.y=0.; }
    vec3 v=uR*(q-uTarget);
    float zc=uD-v.z, n=uD*.35, f=uD*2.2;
    vec2 c=v.xy*uSc*2./uRes;
    if(uGlow>.5){ vec2 e=mix(vec2(.11,.2),vec2(.05+1.1*max(s.x,s.z)),a); if(uB>0.) e=vec2(.2)*step(.05,ws.x); c+=aP.xy*2.*e*uSc*2./uRes; }
    gl_Position=vec4(uCenter*zc/uD+c, ((f+n)/(f-n)*zc-2.*f*n/(f-n))/uD, zc/uD);
    vN=aN; vU=uGlow>.5?aP.xy*2.:aU; vC=aC; vShell=shell;
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vN; in vec2 vU; in vec4 vC; in float vShell,vDim,vHot;
  uniform vec3 uTop,uFront,uSide,uEdge,uIdle,uPaper,uHotC; uniform float uShadow,uGlow,uGlowK; uniform vec4 uShadowC;
  out vec4 o;
  void main(){
    if(uShadow>.5){ o=uShadowC; return; }
    if(uGlow>.5){ float d=dot(vU,vU); float g=pow(max(0.,1.-d),2.4)*vC.a*uGlowK*(1.-vDim*.9); o=vec4(vC.rgb*g,0.); return; }
    float t=step(.5,abs(vN.y)), fr=step(.5,abs(vN.z));
    vec3 face=t>.5?uTop:fr>.5?uFront:uSide; float sh=t>.5?1.:fr>.5?.86:.66;
    vec2 w=fwidth(vU), e=min(vU,1.-vU)/max(w,vec2(1e-5)); float ed=1.-smoothstep(.5,1.5,min(e.x,e.y));
    vec3 c;
    if(vShell>.5) c=mix(face,uEdge,ed*.75);
    else c=mix(uIdle*sh,vC.rgb*mix(sh,1.,.35),vC.a);
    c=mix(c,uHotC*sh,clamp(vHot*1.15,0.,1.));
    c=mix(c,uPaper,vDim*(vShell>.5?.8:.86));
    o=vec4(c,1.);
  }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const U = new Proxy({}, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(pr, k)) });
  const cube = [];
  for (const [n, u, v] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]]])
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]])
      cube.push(...[0, 1, 2].map(k => n[k] * .5 + u[k] * (s - .5) + v[k] * (t - .5)), ...n, s, t);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const mk = (d, mode) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, mode); return b; };
  mk(new Float32Array(cube), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); });
  const inst = mk(buf, gl.STATIC_DRAW);
  [3, 4, 5, 6, 7, 8].forEach((l, k) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, S * 4, k * 12); gl.vertexAttribDivisor(l, 1); });
  gl.enableVertexAttribArray(9); gl.vertexAttribPointer(9, 4, gl.FLOAT, false, S * 4, 72); gl.vertexAttribDivisor(9, 1);
  const col = new Uint8Array(N * 4), cbuf = mk(col, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(10); gl.vertexAttribPointer(10, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.vertexAttribDivisor(10, 1);
  const upload = () => { gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf); };

  /* ---------- scheduler: 8-GPU nodes, packed by rack, big jobs kept in one row ---------- */
  const node = new Int32Array(512), jobs = new Map(); let next = 1, now = 0, spawnAt = 0, listeners = [];
  const say = m => listeners.forEach(f => f(m));
  const freeIn = r => { let k = 0; for (let n = 0; n < 8; n++) k += !node[r * 8 + n]; return k; };
  const end = (id, requeue) => { const j = jobs.get(id); if (!j) return; j.nodes.forEach(n => node[n] = 0); jobs.delete(id); j.gone = now; fading.push(j); if (requeue) queue.push(j.nodes.length); };
  const fading = [], queue = [];
  const held = r => r > 7 && r < 12; // four front racks stay free for the visitor while there is room elsewhere
  const place = (k, mine) => {
    let pick = null, moved = 0;
    if (k <= 8) {
      const o = [...Array(RACKS).keys()].map(r => [freeIn(r) + (!mine && held(r) ? 99 : 0), r]).filter(q => q[0] >= k).sort((a, b) => a[0] - b[0] || (mine ? a[1] - b[1] : 0));
      if (o.length) { const r = o[0][1]; pick = []; for (let n = 0; n < 8 && pick.length < k; n++) if (!node[r * 8 + n]) pick.push(r * 8 + n); }
    } else {
      const q = k / 8, w = [];
      for (let row = 0; row < 4; row++) for (let s = 0; s + q <= 16; s++) { let busy = 0; for (let r = 0; r < q; r++) busy += 8 - freeIn(row * 16 + s + r); w.push([busy, row * 16 + s, !mine && row === 0 && s + q > 8 && s < 12 ? 1 : 0]); }
      w.sort((a, b) => a[2] - b[2] || a[0] - b[0] || (mine ? a[1] - b[1] : 0));
      if (w[0][0] === 0 || mine) {
        const s = w[0][1]; const hit = new Set(); for (let n = s * 8; n < (s + q) * 8; n++) if (node[n]) hit.add(node[n]);
        hit.forEach(id => end(id, true)); moved = hit.size; pick = Array.from({ length: k }, (_, n) => s * 8 + n);
      }
    }
    if (!pick && mine) { const v = [...jobs.values()].filter(j => !j.mine && j.nodes.length >= k).sort((a, b) => a.nodes.length - b.nodes.length)[0]; if (v) { end(v.id, true); moved = 1; return { ...place(k, mine), moved }; } }
    if (!pick) return null;
    const id = next++; const j = { id, nodes: pick, mine, tint: mine ? 3 : Math.floor(rnd() * 3), t0: now, until: now + (mine ? 14 : 9 + rnd() * 26) };
    pick.forEach(n => node[n] = id); jobs.set(id, j); return { j, moved };
  };
  const SIZES = [1, 1, 2, 2, 4, 4, 8, 8, 16, 16, 32];
  const busy = () => { let b = 0; for (let n = 0; n < 512; n++) b += !!node[n]; return b * 8; };
  const warm = () => { for (let k = 0; k < 200 && busy() < 2900; k++) place(SIZES[Math.floor(rnd() * SIZES.length)]); jobs.forEach(j => { j.t0 = -9; j.until = 2 + rnd() * 30; }); };
  warm();
  const tick = () => {
    for (const j of [...jobs.values()]) if (now > j.until) { end(j.id); if (j.mine) say({ type: 'done', gpus: j.nodes.length * 8 }); }
    for (let k = fading.length; k--;) if (now - fading[k].gone > 2) fading.splice(k, 1);
    if (now > spawnAt) { spawnAt = now + .35 + rnd() * .5; if (busy() < 3050) place(queue.length ? queue.shift() : SIZES[Math.floor(rnd() * SIZES.length)]); }
  };
  const submit = gpus => {
    for (const j of [...jobs.values()]) if (j.mine) end(j.id);
    const r = place(gpus / 8, true); if (!r || !r.j) return null;
    const racks = [...new Set(r.j.nodes.map(n => (n >> 3) + 1))];
    return { racks, row: (racks[0] - 1 >> 4) + 1, moved: r.moved };
  };

  /* ---------- colour ---------- */
  let theme, tints;
  const hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  const setLights = on => {
    theme = on
      ? { top: '#34332f', front: '#141414', side: '#080808', edge: '#57554d', idle: '#33322e', paper: '#ffffff', hot: '#12b9c9', shadow: [.86 * 255, .69 * 255, 0], glow: 0, word: '#0f0f0f', dot: '#d9b000' }
      : { top: '#26262a', front: '#101012', side: '#070708', edge: '#4b4b52', idle: '#242428', paper: '#000000', hot: '#35e6f5', shadow: [0, 0, 0], glow: .2, word: '#ffd000', dot: '#3a3a3a' };
    tints = (on ? ['#17c3d3', '#ffffff', '#dc62cf', '#ffd000'] : ['#27dbea', '#ffffff', '#e070d6', '#ffd000']).map(hex);
    const f = n => hex(theme[n]).map(v => v / 255);
    gl.uniform3fv(U.uTop, f('top')); gl.uniform3fv(U.uFront, f('front')); gl.uniform3fv(U.uSide, f('side')); gl.uniform3fv(U.uEdge, f('edge'));
    gl.uniform3fv(U.uIdle, f('idle')); gl.uniform3fv(U.uPaper, f('paper')); gl.uniform3fv(U.uHotC, f('hot')); gl.uniform1f(U.uGlowK, theme.glow);
    theme.w = hex(theme.word); theme.d = hex(theme.dot);
  };
  const cur = new Float32Array(CELLS * 4), want = [0, 0, 0, 0];
  const agentXY = k => [1.75 * Math.sin(now * (.21 + .013 * k) + k * 1.7), 1.75 * Math.sin(now * (.17 + .017 * k) + k * 2.9)];
  const paint = (dt, a, b, active) => {
    const k = dt > 1 ? 1 : 1 - Math.exp(-dt * 9), fade = new Map(); fading.forEach(j => j.nodes.forEach((n, i) => fade.set(n, [j, i])));
    const ag = Array.from({ length: AGENTS }, (_, i) => agentXY(i));
    const order = {}; jobs.forEach(j => j.nodes.forEach((n, i) => order[n] = [j, i]));
    for (let c = 0; c < CELLS; c++) {
      const r = c >> 6, L = r >> 4, n = (c >> 3) & 7, g = c & 7, tx = r & 3, tz = (r >> 2) & 3; let tint = null, e = 0;
      if (b > 0) { want[0] = (ink[c] ? theme.w : theme.d)[0]; want[1] = (ink[c] ? theme.w : theme.d)[1]; want[2] = (ink[c] ? theme.w : theme.d)[2]; want[3] = 1; }
      else {
        if (a < .5) {
          const q = order[c >> 3], f = fade.get(c >> 3);
          if (q) { const [j, i] = q, on = j.t0 + (i * 8 + g) / (j.nodes.length * 8) * Math.min(1.4, .25 + j.nodes.length * .03) - (calm ? 9 : 0); tint = tints[j.tint]; e = now > on ? (j.mine ? 1 : .8 + .2 * Math.sin(now * 2.4 + c * 1.7)) : 0; }
          if ((!q || e === 0) && f && !(q && q[0].mine)) { e = 0; }
        } else if (L === 0) { const s = (tz * 8 + n + tx * 5) % 32, t = (now * 7) % 52; tint = tints[0]; e = t > s && t < 46 ? 1 : .0; if (g === 0 || g === 7) { tint = tints[1]; e = 1; } }
        else if (L === 1) { const u = g < 4 ? tx * 8 + n : tz * 8 + n, lane = (g < 4 ? tz : tx) * 4 + (g & 3), dir = lane & 1 ? 1 : -1, m = (((u - dir * now * 9 + lane * 7.3) % 16) + 16) % 16; tint = m < 3 ? tints[lane % 3 === 0 ? 3 : 0] : tints[1]; e = m < 3 ? 1 : .38; }
        else if (L === 2) { tint = [tints[0], tints[2], tints[3], tints[1]][podC[c]]; e = podH[c] > .06 ? 1 : .12; if (Math.sin(now * .5 + (c >> 4) * 2.4) > .93) e = .15; }
        else if (agentOf[c] >= 0) { tint = tints[3]; e = 1; }
        else { const x = (tx - 1.5) * 1.05 + (g - 3.5) * .12, z = (tz - 1.5) * 1.05 + (n - 3.5) * .12; let m = 9; for (const q of ag) m = Math.min(m, (q[0] - x) ** 2 + (q[1] - z) ** 2); tint = m < .2 ? tints[0] : tints[1]; e = m < .2 ? 1 : .5; }
        if (tint) { want[0] = tint[0]; want[1] = tint[1]; want[2] = tint[2]; } else { want[0] = cur[c * 4]; want[1] = cur[c * 4 + 1]; want[2] = cur[c * 4 + 2]; }
        want[3] = e;
      }
      const o = (RACKS + c) * 4;
      for (let h = 0; h < 3; h++) { const v = cur[c * 4 + 3] < .05 ? want[h] : mix(cur[c * 4 + h], want[h], k); cur[c * 4 + h] = v; col[o + h] = v; }
      cur[c * 4 + 3] = mix(cur[c * 4 + 3], want[3], k); col[o + 3] = cur[c * 4 + 3] * 255;
    }
    if (b === 0 && a > 0) { for (let c = 3072; c < CELLS; c++) if (agentOf[c] >= 0) { const q = ag[agentOf[c]]; buf[(RACKS + c) * S + 6] = q[0]; buf[(RACKS + c) * S + 8] = q[1]; } upload(); }
    gl.bindBuffer(gl.ARRAY_BUFFER, cbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, col);
  };

  /* ---------- camera: each formation is fitted to the box of a page element ---------- */
  let W = 1, H = 1, dpr = 1, view = null;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.75 : 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height); };
  const fit = (box, w, h) => ({ cx: box.left + box.width / 2, cy: box.top + box.height / 2, s: Math.min(box.width / w, box.height / h) });
  const rad = d => d * Math.PI / 180, lerpObj = (p, q, t) => Object.fromEntries(Object.keys(p).map(k => [k, mix(p[k], q[k], t)]));
  const draw = (f, dt) => {
    if (!calm) { now += Math.min(dt, .05); tick(); }
    const { a, b, active, ptr } = f, e = ease(a);
    const hall = { ...fit(f.hall, 15, 10.6), yaw: -33 + ptr.x * 3, pitch: 29 + ptr.y * 2, d: 26, tx: 0, ty: .8, tz: 0 };
    const stack = { ...fit(f.stack, 7.1, 8.7), yaw: 45 + (active - 1.5) * 9 + ptr.x * 4, pitch: 29 + ptr.y * 2, d: 46, tx: 0, ty: .3, tz: 0 };
    const word = { ...fit(f.word, 13.9, 4.9), yaw: -16 + ptr.x * 9, pitch: 16 + ptr.y * 5, d: 22, tx: 0, ty: 0, tz: 0 };
    view = b > 0 ? word : lerpObj(hall, stack, e);
    const cy = Math.cos(rad(view.yaw)), sy = Math.sin(rad(view.yaw)), cp = Math.cos(rad(view.pitch)), sp = Math.sin(rad(view.pitch));
    view.R = [cy, 0, sy, sp * sy, cp, -sp * cy, -cp * sy, sp, cp * cy]; // rows: right, up, toward the viewer
    const R = view.R;
    paint(calm ? 9 : dt, a, b, active);
    gl.clearColor(0, 0, 0, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.uniformMatrix3fv(U.uR, false, [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]);
    gl.uniform3f(U.uTarget, view.tx, view.ty, view.tz); gl.uniform2f(U.uCenter, view.cx / W * 2 - 1, 1 - view.cy / H * 2); gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uSc, view.s); gl.uniform1f(U.uD, view.d); gl.uniform1f(U.uA, a); gl.uniform1f(U.uB, b); gl.uniform1f(U.uT, now); gl.uniform1f(U.uActive, active);
    gl.uniform1f(U.uHover, f.hover); gl.uniform1f(U.uHoverT, f.hoverT); gl.uniform3f(U.uPtr, ...(b > 0 && f.px ? wordPoint(f.px, f.py) : [0, 0]), b > 0 && f.px ? 1 : 0);
    gl.uniform1f(U.uShadow, 0); gl.uniform1f(U.uGlow, 0);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    if (b === 0 && a < .5 && !theme.glow) {
      const k = 1 - a * 2, s = theme.shadow; gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      gl.uniform1f(U.uShadow, 1); gl.uniform4f(U.uShadowC, s[0] / 255 * k, s[1] / 255 * k, 0, k); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, RACKS);
      gl.uniform1f(U.uShadow, 0); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    }
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
    if (theme.glow) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.uniform1f(U.uGlow, 1); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, N); gl.depthMask(true); gl.disable(gl.BLEND); }
  };
  const ray = (x, y) => { // pointer to a world-space ray
    const v = view, R = v.R, t = p => [0, 1, 2].map(k => R[k] * p[0] + R[3 + k] * p[1] + R[6 + k] * p[2]);
    const o = t([0, 0, v.d]), d = t([(x - v.cx) / v.s, (v.cy - y) / v.s, -v.d]); return [[o[0] + v.tx, o[1] + v.ty, o[2] + v.tz], d];
  };
  const wordPoint = (x, y) => { const [o, d] = ray(x, y), t = -o[2] / d[2]; return [o[0] + d[0] * t, o[1] + d[1] * t]; };
  const rackUnder = (x, y) => {
    if (!view) return -1; const [o, d] = ray(x, y); let best = -1, near = 1e9;
    for (let r = 0; r < RACKS; r++) {
      const q = rackAt(r), lo = [q.x - .35, 0, q.z - .5], hi = [q.x + .35, 2, q.z + .52]; let t0 = -1e9, t1 = 1e9;
      for (let k = 0; k < 3; k++) { let u = (lo[k] - o[k]) / d[k], v = (hi[k] - o[k]) / d[k]; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); }
      if (t0 < t1 && t0 < near) { near = t0; best = r; }
    }
    return best;
  };
  setLights(true); size();
  return { draw, size, setLights, submit, busy, rackUnder, rackBusy: r => 64 - freeIn(r) * 8, jobCount: () => jobs.size, on: f => listeners.push(f), letter: t => { letter(t); upload(); }, advance: s => { now += s; tick(); } };
};
