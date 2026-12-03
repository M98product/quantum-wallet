// Home backdrop: a quantum core. A breathing sphere of 6,000 points, a wireframe lattice,
// three orbital rings with satellites, rising data particles and a circuit floor with light pulses.
import * as THREE from "three";

const canvas = document.getElementById("stage");
if (canvas) {
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
catch (e) { canvas.style.display = "none"; }
if (renderer) {
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DPR = Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(DPR);
renderer.setClearColor(0x04080c, 1);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x04080c, 0.045);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
camera.position.set(0, 0.8, 9.5);

const ICE = new THREE.Color(0x9fdcf0), CREAM = new THREE.Color(0xf3e9d6), GREEN = new THREE.Color(0x3ef0a1);
const U = { uTime: { value: 0 }, uPx: { value: DPR } };
const core = new THREE.Group(); scene.add(core);

/* --- 1. point sphere with travelling waves --- */
{
  const N = 6000, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), th = i * 2.39996323; pos.set([Math.cos(th) * r * 1.55, y * 1.55, Math.sin(th) * r * 1.55], i * 3); seed[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime; uniform float uPx; attribute float seed; varying float vW; varying float vS;
      void main(){ vec3 p = position; vec3 n = normalize(p);
        float w = sin(dot(n, vec3(0.8,0.5,0.3)) * 9.0 - uTime * 1.6) * 0.5 + 0.5;
        float w2 = sin(n.y * 14.0 + uTime * 0.9 + seed * 6.28) * 0.5 + 0.5;
        p += n * (w * 0.09 + w2 * 0.025);
        vW = w; vS = seed;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (1.2 + w * 2.4 + step(0.985, seed) * 3.0) * uPx * (6.0 / -mv.z);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vW; varying float vS;
      void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;
        vec3 ice = vec3(0.62,0.86,0.94), cream = vec3(0.95,0.91,0.84), green = vec3(0.24,0.94,0.63);
        vec3 col = mix(ice, cream, vW); col = mix(col, green, step(0.993, vS));
        gl_FragColor = vec4(col, (1.0 - d * 2.0) * (0.35 + vW * 0.65)); }` });
  core.add(new THREE.Points(g, m));
}
/* --- 2. inner glow --- */
{
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
  const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(159,220,240,.55)"); gr.addColorStop(.35, "rgba(159,220,240,.16)"); gr.addColorStop(1, "rgba(159,220,240,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(7, 7, 1); core.add(s);
}
/* --- 3. wireframe lattice --- */
const lattice = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.05, 1)), new THREE.LineBasicMaterial({ color: ICE, transparent: true, opacity: .45, blending: THREE.AdditiveBlending }));
core.add(lattice);
const lattice2 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.15, 0)), new THREE.LineBasicMaterial({ color: CREAM, transparent: true, opacity: .12 }));
core.add(lattice2);
/* --- 4. orbital rings + satellites --- */
const rings = [];
[[2.35, .35, .2, ICE, .55], [2.75, -.6, .9, CREAM, .3], [3.2, 1.1, -.4, ICE, .22]].forEach(([r, tx, tz, col, op], k) => {
  const pts = new THREE.EllipseCurve(0, 0, r, r).getPoints(180).map(p => new THREE.Vector3(p.x, 0, p.y));
  const ring = new THREE.Group(); ring.rotation.set(tx, 0, tz);
  ring.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: col, transparent: true, opacity: op, dashSize: .08, gapSize: .06 })));
  ring.children[0].computeLineDistances();
  const sat = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial({ color: k === 0 ? GREEN : CREAM }));
  ring.add(sat); core.add(ring); rings.push({ ring, sat, r, sp: [.32, -.22, .15][k], ph: k * 2 });
});
/* --- 5. rising data particles --- */
const RN = 900, rp = new Float32Array(RN * 3), rv = new Float32Array(RN);
for (let i = 0; i < RN; i++) { const a = Math.random() * 6.283, d = 1.8 + Math.random() * 3.2; rp.set([Math.cos(a) * d, -2.2 + Math.random() * 6, Math.sin(a) * d], i * 3); rv[i] = .004 + Math.random() * .012; }
const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
const rise = new THREE.Points(rg, new THREE.PointsMaterial({ color: ICE, size: .035, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }));
core.add(rise);
/* --- 6. circuit floor --- */
const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 1, 1), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float uTime; varying vec2 vP;
    float h(float n){ return fract(sin(n*91.7)*43758.5); }
    void main(){ vec2 p = vP; float dist = length(p);
      vec2 g = abs(fract(p * 0.5) - 0.5); float line = 1.0 - smoothstep(0.0, 0.035, min(g.x, g.y));
      vec2 g2 = abs(fract(p * 2.0) - 0.5); float fine = (1.0 - smoothstep(0.0, 0.05, min(g2.x, g2.y))) * 0.25;
      float lane = floor(p.x * 0.5); float s = h(lane);
      float ph = fract(-p.y * 0.04 + uTime * (0.08 + s * 0.12) + s * 7.0);
      float pulse = smoothstep(0.0, 0.02, ph) * smoothstep(0.12, 0.0, ph) * step(0.55, s) * (1.0 - smoothstep(0.0, 0.03, g.x));
      float fade = exp(-dist * 0.07) * smoothstep(0.0, 4.0, dist);
      vec3 col = vec3(0.35,0.62,0.72) * (line * 0.55 + fine) + vec3(0.62,0.86,0.94) * pulse * 2.2;
      gl_FragColor = vec4(col, (line * 0.5 + fine + pulse) * fade); }` }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -2.6; scene.add(floor);
/* --- 7. distant stars --- */
{ const SN = 1200, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) sp.set([(Math.random() - .5) * 120, Math.random() * 50 - 5, -20 - Math.random() * 60], i * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: CREAM, size: .08, transparent: true, opacity: .55, depthWrite: false }))); }

/* --- layout, input, loop --- */
let mobile = false;
const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; mobile = w < 900;
  camera.fov = mobile ? 62 : 48; camera.updateProjectionMatrix();
  core.position.set(mobile ? 0 : 5.5, mobile ? -2.55 : 0.75, mobile ? -1.2 : -.6); core.scale.setScalar(mobile ? .95 : .92); };
new ResizeObserver(resize).observe(canvas); resize();
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener("pointermove", e => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
let visible = true; new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(canvas);
const clock = new THREE.Clock();
const frame = () => {
  requestAnimationFrame(frame); if (!visible || document.hidden) return;
  const t = RM ? 4 : clock.getElapsedTime(); U.uTime.value = t;
  mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
  const scrollK = Math.min(1, Math.max(0, -canvas.parentElement.getBoundingClientRect().top / innerHeight));
  core.rotation.y = t * .12 + mouse.x * .35; core.rotation.x = mouse.y * .15;
  lattice.rotation.set(t * .21, -t * .17, 0); lattice2.rotation.set(-t * .05, t * .07, 0);
  for (const r of rings) { const a = t * r.sp + r.ph; r.sat.position.set(Math.cos(a) * r.r, 0, Math.sin(a) * r.r); }
  const arr = rg.attributes.position.array; for (let i = 0; i < RN; i++) { arr[i * 3 + 1] += RM ? 0 : rv[i]; if (arr[i * 3 + 1] > 3.6) arr[i * 3 + 1] = -2.3; } rg.attributes.position.needsUpdate = true;
  camera.position.x = mouse.x * .5; camera.position.y = .8 - mouse.y * .3 + scrollK * 1.5; camera.lookAt(mobile ? 0 : 1.9, mobile ? -.4 : 0, 0);
  renderer.render(scene, camera);
};
frame();
}}
