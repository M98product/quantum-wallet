/* Home page: live telemetry, network globe, live hash signer. */
(() => {
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');

/* ---------- live Elysium telemetry (public RPC) ---------- */
const RPC = 'https://rpc.elysium.kinetiq.xyz';
const call = async (method, params = []) => {
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result;
};
let first = null, seen = 0, lastBlock = null;
async function tick() {
  try {
    const [bn, gp] = await Promise.all([call('eth_blockNumber'), call('eth_gasPrice')]);
    const b = parseInt(bn, 16), now = performance.now();
    if (!first) first = { b, t: now };
    if (lastBlock != null && b > lastBlock) seen += b - lastBlock;
    lastBlock = b;
    set('t-block', '#' + fmt(b));
    const dt = now - first.t, db = b - first.b;
    set('t-time', db > 3 ? Math.round(dt / db) + ' ms' : 'measuring…');
    set('t-gas', (parseInt(gp, 16) / 1e9).toFixed(4) + ' gwei');
    set('t-seen', fmt(seen));
    set('t-status', 'LIVE'); document.querySelectorAll('.tele').forEach(e => e.classList.add('live'));
    pulse();
  } catch (e) { set('t-status', 'OFFLINE'); }
}
const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
if ($('t-block')) { tick(); setInterval(() => { if (!document.hidden) tick(); }, 2000); }

/* ---------- network globe ---------- */
const gc = $('globe');
let pulse = () => {};
if (gc) {
  const g = gc.getContext('2d'); let W = 0, H = 0, D = 1;
  const ro = new ResizeObserver(() => { D = Math.min(2, devicePixelRatio || 1); W = gc.clientWidth; H = gc.clientHeight; gc.width = W * D; gc.height = H * D; });
  ro.observe(gc);
  const N = 1300, pts = [];
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), th = i * 2.39996; pts.push([Math.cos(th) * r, y, Math.sin(th) * r]); }
  const nodes = Array.from({ length: 26 }, (_, i) => pts[(i * 487 + 91) % N]);
  const arcs = [];
  const spawn = () => { const a = nodes[Math.floor(Math.random() * nodes.length)], b = nodes[Math.floor(Math.random() * nodes.length)]; if (a !== b) arcs.push({ a, b, t: 0, sp: .006 + Math.random() * .008 }); if (arcs.length > 18) arcs.shift(); };
  pulse = () => { spawn(); spawn(); };
  for (let i = 0; i < 6; i++) spawn();
  setInterval(() => { if (!document.hidden) spawn(); }, 700);
  const slerp = (a, b, t) => { const d = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) || 1e-6, s = Math.sin(d); const k1 = Math.sin((1 - t) * d) / s, k2 = Math.sin(t * d) / s; return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2]; };
  let mx = 0, vis = false;
  new IntersectionObserver(e => vis = e[0].isIntersecting).observe(gc);
  gc.addEventListener('pointermove', e => { const b = gc.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - .5; });
  function draw(t) {
    requestAnimationFrame(draw); if (!vis || !W) return;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const R = Math.min(W, H) * .42, cx = W / 2, cy = H / 2, ry = (RM ? .6 : t * .00012) + mx * .6, tilt = .38;
    const c1 = Math.cos(ry), s1 = Math.sin(ry), c2 = Math.cos(tilt), s2 = Math.sin(tilt);
    const P = p => { let x = p[0] * c1 + p[2] * s1, z = -p[0] * s1 + p[2] * c1; let y = p[1] * c2 - z * s2; z = p[1] * s2 + z * c2; return [cx + x * R, cy + y * R, z]; };
    // halo
    const hg = g.createRadialGradient(cx, cy, R * .7, cx, cy, R * 1.35); hg.addColorStop(0, 'rgba(159,220,240,.10)'); hg.addColorStop(1, 'rgba(159,220,240,0)'); g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, R * 1.35, 0, 7); g.fill();
    for (const p of pts) { const [x, y, z] = P(p); const a = z > 0 ? .28 + z * .6 : .07; g.fillStyle = `rgba(237,229,212,${a})`; const s = z > 0 ? 1.6 : 1; g.fillRect(x - s / 2, y - s / 2, s, s); }
    for (const n of nodes) { const [x, y, z] = P(n); if (z < 0) continue; g.fillStyle = 'rgba(159,220,240,.9)'; g.fillRect(x - 2.5, y - 2.5, 5, 5); g.strokeStyle = 'rgba(159,220,240,.35)'; g.strokeRect(x - 6, y - 6, 12, 12); }
    for (const A of arcs) {
      A.t = Math.min(1.6, A.t + (RM ? .05 : A.sp));
      g.beginPath(); let started = false;
      for (let i = 0; i <= 40; i++) { const u = i / 40; if (u > A.t) break; const q = slerp(A.a, A.b, u), lift = 1 + Math.sin(u * Math.PI) * .22; const [x, y, z] = P([q[0] * lift, q[1] * lift, q[2] * lift]); if (z < -.3) { started = false; continue; } started ? g.lineTo(x, y) : g.moveTo(x, y); started = true; }
      const fade = A.t > 1 ? Math.max(0, 1 - (A.t - 1) / .6) : 1;
      g.strokeStyle = `rgba(159,220,240,${.55 * fade})`; g.lineWidth = 1.2; g.stroke();
      if (A.t <= 1) { const q = slerp(A.a, A.b, A.t), lift = 1 + Math.sin(A.t * Math.PI) * .22; const [x, y, z] = P([q[0] * lift, q[1] * lift, q[2] * lift]); if (z > -.3) { g.fillStyle = '#f3e9d6'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } }
    }
  }
  requestAnimationFrame(draw);
}

/* ---------- live signer: real keccak256 chains in your browser ---------- */
const sg = $('sig-bars');
if (sg && typeof QPQ !== 'undefined') {
  const Q = QPQ, bars = [];
  for (let i = 0; i < 67; i++) { const b = document.createElement('i'); sg.appendChild(b); bars.push(b); }
  let total = 0, runs = 0, vis2 = false;
  new IntersectionObserver(e => vis2 = e[0].isIntersecting).observe(sg);
  const seed = crypto.getRandomValues(new Uint8Array(32));
  async function run() {
    if (!vis2 || document.hidden) { setTimeout(run, 600); return; }
    const msg = crypto.getRandomValues(new Uint8Array(48));
    const m = Q.H(Q.utf8('qw-msg'), msg), d = Q.digits(m);
    set('sig-msg', '0x' + Q.hex(m));
    const t0 = performance.now(); let h = 0; const heads = [];
    for (let c = 0; c < 67; c++) { let v = Q.H(seed, new Uint8Array([runs & 255, c])); h++; for (let s = 0; s < d[c]; s++) { v = Q.keccak(Q.cat(seed, new Uint8Array([c, s]), v)); h++; } heads.push(v); }
    const ms = performance.now() - t0; total += h; runs++;
    bars.forEach((b, i) => { b.style.transitionDelay = (RM ? 0 : i * 9) + 'ms'; b.style.height = (6 + d[i] / 15 * 94) + '%'; b.classList.toggle('hi', i >= 64); });
    set('sig-h', fmt(h)); set('sig-total', fmt(total)); set('sig-ms', ms.toFixed(1) + ' ms'); set('sig-runs', fmt(runs));
    const lg = $('sig-log'); if (lg) { lg.innerHTML = ''; [0, 13, 27, 41, 55, 66].forEach(c => { const div = document.createElement('div'); div.textContent = `chain ${String(c).padStart(2, '0')}  d=${String(d[c]).padStart(2, ' ')}  0x${Q.hex(heads[c]).slice(0, 36)}…`; lg.appendChild(div); }); }
    setTimeout(run, RM ? 3000 : 1900);
  }
  run();
}

/* ---------- count-up numbers ---------- */
const cu = [...document.querySelectorAll('[data-count]')];
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; io.unobserve(e.target); const el = e.target, end = +el.dataset.count, suf = el.dataset.suf || '';
  if (RM) { el.textContent = fmt(end) + suf; return; }
  const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1400), v = Math.round(end * (1 - Math.pow(1 - k, 3))); el.textContent = fmt(v) + suf; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}), { threshold: .4 });
cu.forEach(e => io.observe(e));
})();
