// SIPANDU POIRU — latar 3D halaman masuk: "Senja di Numfor".
// Pesisir Pulau Numfor saat senja: rumah adat Rumsram, perahu Manjur, dan sembilan kampung
// Distrik Poiru yang menyala bergantian. Semua bentuk dibangun dengan kode (tanpa model unduhan).
// Memakai Three.js r188 (MIT) yang disimpan di /js/vendor/three — aman untuk CSP script-src 'self'.
import * as THREE from './vendor/three/three.module.min.js';

const kanvas = document.querySelector('[data-senja]');
const kartu = document.querySelector('[data-kartu-kaca]');
const formMasuk = document.querySelector('[data-form-masuk]');
const tirai = document.querySelector('[data-tirai]');
const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)').matches;
const kecil = () => innerWidth < 700;
const lemah = (navigator.hardwareConcurrency || 4) <= 4 || kecil();

function buatRenderer() {
  try {
    const r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: !lemah, powerPreference: 'high-performance' });
    return r;
  } catch (e) { return null; }
}
const renderer = kanvas ? buatRenderer() : null;
if (renderer) jalankan();

function jalankan() {
renderer.setPixelRatio(Math.min(devicePixelRatio, lemah ? 1.25 : 1.75));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = !lemah;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 1200);

const WARNA = {
  langit: new THREE.Color('#1f5f74'),
  cakrawala: new THREE.Color('#f2b183'),
  matahari: new THREE.Color('#ffd2a0'),
  lautDalam: new THREE.Color('#134e5a'),
  lautDangkal: new THREE.Color('#4fb3a9'),
};
const ARAH_MATAHARI = new THREE.Vector3(-0.32, 0.085, -1).normalize();
const KABUT = { dekat: 70, jauh: 380 };
scene.fog = new THREE.Fog(WARNA.cakrawala.clone().lerp(WARNA.langit, 0.32), KABUT.dekat, KABUT.jauh);

/* ------------------------------------------------------------------ derau */
function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function derau(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * derau(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return s; }
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------------ pulau Numfor */
const PULAU = { x: 2, z: -17, rx: 27, rz: 14 };
function tinggiPulau(x, z) {
  const dx = (x - PULAU.x) / PULAU.rx, dz = (z - PULAU.z) / PULAU.rz;
  let d = Math.sqrt(dx * dx + dz * dz);
  d += (fbm(x * 0.07 + 11, z * 0.07 - 4) - 0.5) * 0.42;
  const s = ss(1.0, 0.72, d);
  const bukit = ss(0.86, 0.18, d);
  return -2.4 + s * 3.0 + bukit * bukit * (2.5 + 8.5 * fbm(x * 0.055, z * 0.055));
}
// fungsi ombak yang sama di JS dan GLSL
function ombak(x, z, t) {
  return 0.10 * Math.sin((x * 0.8 + z * 0.6) * 0.35 + t * 1.1)
       + 0.07 * Math.sin((-x * 0.5 + z * 0.85) * 0.55 + t * 1.5)
       + 0.04 * Math.sin((x * 0.2 - z * 1.0) * 1.1 + t * 2.1)
       + 0.025 * Math.sin((x * 0.9 - z * 0.3) * 2.0 + t * 2.7);
}

{
  const lebar = PULAU.rx * 2.7, dalam = PULAU.rz * 2.9;
  const g = new THREE.PlaneGeometry(lebar, dalam, 220, 130);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, warna = [];
  const pasir = new THREE.Color('#dcc497'), pasirBasah = new THREE.Color('#a98f62'),
        rumput = new THREE.Color('#87a862'), hutan = new THREE.Color('#40693f'), hutanTua = new THREE.Color('#2e5132');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + PULAU.x, z = pos.getZ(i) + PULAU.z, h = tinggiPulau(x, z);
    pos.setXYZ(i, x, h, z);
    const n = fbm(x * 0.2, z * 0.2);
    if (h < 0.05) c.copy(pasirBasah);
    else if (h < 0.55) c.copy(pasir);
    else if (h < 1.4) c.copy(pasir).lerp(rumput, ss(0.55, 1.4, h));
    else c.copy(rumput).lerp(n > 0.5 ? hutanTua : hutan, ss(1.4, 3.2, h));
    c.offsetHSL(0, 0, (n - 0.5) * 0.06);
    warna.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true;
  scene.add(m);
}

// peta tinggi untuk air (dangkal dan buih)
const PETA = { min: new THREE.Vector2(PULAU.x - 45, PULAU.z - 30), ukuran: new THREE.Vector2(90, 60), n: 256 };
const petaTinggi = (() => {
  const n = PETA.n, data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = PETA.min.x + PETA.ukuran.x * i / (n - 1), z = PETA.min.y + PETA.ukuran.y * j / (n - 1);
    const h = Math.max(-3, Math.min(3, tinggiPulau(x, z)));
    const k = (j * n + i) * 4; data[k] = Math.round((h + 3) / 6 * 255); data[k + 3] = 255;
  }
  const tx = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; tx.needsUpdate = true;
  return tx;
})();

/* ------------------------------------------------------------------ langit */
const LANGIT_GLSL = /* glsl */`
  uniform vec3 uLangit, uCakrawala, uMatahari, uArah;
  vec3 warnaLangit(vec3 d){
    float y = d.y;
    vec3 c = mix(uCakrawala, uLangit, pow(clamp(y, 0.0, 1.0), 0.45)); c = mix(c, vec3(0.93,0.62,0.55), exp(-abs(y-0.07)*16.0)*0.28);
    c = mix(c, uCakrawala * 0.75, smoothstep(0.0, -0.25, y));
    float s = max(dot(d, uArah), 0.0);
    c += uMatahari * (pow(s, 900.0) * 9.0 + pow(s, 60.0) * 0.55 + pow(s, 6.0) * 0.28);
    return c;
  }`;
const uniformLangit = {
  uLangit: { value: WARNA.langit }, uCakrawala: { value: WARNA.cakrawala },
  uMatahari: { value: WARNA.matahari }, uArah: { value: ARAH_MATAHARI },
};
{
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: uniformLangit,
    vertexShader: `varying vec3 vArah; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vArah = normalize(w.xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w; }`,
    fragmentShader: LANGIT_GLSL + `varying vec3 vArah; void main(){ gl_FragColor = vec4(warnaLangit(normalize(vArah)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const langit = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), mat);
  langit.renderOrder = -1; langit.frustumCulled = false;
  scene.add(langit);
  camera.add(langit); // ikut kamera
  scene.add(camera);
}

/* ------------------------------------------------------------------ laut */
const OMBAK_GLSL = /* glsl */`
  float ombak(vec2 p, float t){
    return 0.10*sin((p.x*0.8 + p.y*0.6)*0.35 + t*1.1)
         + 0.07*sin((-p.x*0.5 + p.y*0.85)*0.55 + t*1.5)
         + 0.04*sin((p.x*0.2 - p.y*1.0)*1.1 + t*2.1)
         + 0.025*sin((p.x*0.9 - p.y*0.3)*2.0 + t*2.7);
  }`;
const uniformLaut = Object.assign({
  uWaktu: { value: 0 }, uDalam: { value: WARNA.lautDalam }, uDangkal: { value: WARNA.lautDangkal },
  uPeta: { value: petaTinggi }, uPetaMin: { value: PETA.min }, uPetaUkuran: { value: PETA.ukuran },
  uKabut: { value: scene.fog.color }, uKabutJarak: { value: new THREE.Vector2(KABUT.dekat, KABUT.jauh) },
}, uniformLangit);
{
  const mat = new THREE.ShaderMaterial({
    uniforms: uniformLaut,
    vertexShader: OMBAK_GLSL + `uniform float uWaktu; varying vec3 vPos;
      void main(){ vec3 p = position; vec4 w = modelMatrix * vec4(p,1.0); w.y += ombak(w.xz, uWaktu); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: LANGIT_GLSL + OMBAK_GLSL + `
      uniform float uWaktu; uniform vec3 uDalam, uDangkal, uKabut; uniform vec2 uKabutJarak, uPetaMin, uPetaUkuran; uniform sampler2D uPeta;
      varying vec3 vPos;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float dr(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float t = uWaktu; vec2 p = vPos.xz; float e = 0.12;
        float h0 = ombak(p,t), hx = ombak(p+vec2(e,0.0),t), hz = ombak(p+vec2(0.0,e),t);
        vec3 N = normalize(vec3(-(hx-h0)/e, 1.0, -(hz-h0)/e));
        // riak halus untuk kilau
        vec2 q = p*1.7 + vec2(t*0.35, -t*0.25);
        N = normalize(N + vec3(dr(q)-0.5, 0.0, dr(q+19.3)-0.5)*0.09 + vec3(dr(q*2.6)-0.5, 0.0, dr(q*2.6+7.1)-0.5)*0.045);
        vec3 V = normalize(cameraPosition - vPos);
        float fr = 0.02 + 0.98*pow(1.0 - max(dot(N,V), 0.0), 5.0);
        vec3 R = reflect(-V, N); R.y = abs(R.y);
        vec3 pantul = warnaLangit(R);
        vec2 uv = (p - uPetaMin)/uPetaUkuran;
        float h = (uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) ? -3.0 : texture2D(uPeta, uv).r*6.0 - 3.0;
        float dangkal = smoothstep(-2.9, -0.4, h);
        vec3 air = mix(uDalam, uDangkal, dangkal);
        air += uMatahari * 0.05 * max(N.y,0.0);
        vec3 c = mix(air, pantul, clamp(fr*0.7, 0.0, 1.0));
        float s = max(dot(R, uArah), 0.0);
        c += uMatahari * (pow(s, 700.0)*14.0 + pow(s, 90.0)*0.6);
        float buih = smoothstep(-0.6, -0.12, h) * (1.0 - smoothstep(-0.12, 0.25, h));
        buih *= 0.55 + 0.45*sin(t*1.6 + h*14.0 + dr(p*1.3)*6.0);
        c = mix(c, vec3(0.97,0.93,0.86), clamp(buih,0.0,1.0)*0.75);
        float jarak = length(vPos - cameraPosition);
        c = mix(c, uKabut, smoothstep(uKabutJarak.x, uKabutJarak.y, jarak));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.PlaneGeometry(900, 900, 320, 320);
  g.rotateX(-Math.PI / 2);
  const laut = new THREE.Mesh(g, mat);
  laut.position.set(0, 0, -200);
  scene.add(laut);
}

/* ------------------------------------------------------------------ cahaya */
const surya = new THREE.DirectionalLight(WARNA.matahari, 2.6);
surya.position.copy(ARAH_MATAHARI).multiplyScalar(120).add(new THREE.Vector3(PULAU.x, 0, PULAU.z));
surya.target.position.set(PULAU.x, 0, PULAU.z);
surya.castShadow = true;
surya.shadow.mapSize.set(2048, 2048);
Object.assign(surya.shadow.camera, { left: -45, right: 45, top: 30, bottom: -30, near: 10, far: 260 });
surya.shadow.bias = -0.0006; surya.shadow.normalBias = 0.04;
scene.add(surya, surya.target);
scene.add(new THREE.HemisphereLight('#a9cfd8', '#3a4a36', 1.0));
const isi = new THREE.DirectionalLight('#ffd9b8', 0.55); isi.position.set(10, 14, 40); scene.add(isi);

/* ------------------------------------------------------------------ tekstur cahaya */
function teksturPendar() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,240,210,.85)');
  g.addColorStop(0.5, 'rgba(255,200,140,.22)'); g.addColorStop(1, 'rgba(255,180,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const PENDAR = teksturPendar();
function pendar(warna, ukuran, kekuatan = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: PENDAR, color: warna, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: kekuatan, fog: false }));
  s.scale.set(ukuran, ukuran, 1); return s;
}

/* ------------------------------------------------------------------ titik pesisir */
function titikPesisir(sudut, ke = 0.35) {
  const arah = new THREE.Vector2(Math.cos(sudut) * PULAU.rx, Math.sin(sudut) * PULAU.rz);
  let kLaut = 1.4;
  for (let k = 0.2; k < 1.5; k += 0.005) { if (tinggiPulau(PULAU.x + arah.x * k, PULAU.z + arah.y * k) < 0) { kLaut = k; break; } }
  for (let k = kLaut; k > 0.2; k -= 0.004) {
    const x = PULAU.x + arah.x * k, z = PULAU.z + arah.y * k, h = tinggiPulau(x, z);
    if (h >= ke) return new THREE.Vector3(x, h, z);
  }
  return new THREE.Vector3(PULAU.x, 1, PULAU.z);
}

/* ------------------------------------------------------------------ pohon kelapa */
const bahanBatang = new THREE.MeshStandardMaterial({ color: '#6e5638', roughness: 1, flatShading: true });
const bahanDaun = new THREE.MeshStandardMaterial({ color: '#3f6b3a', roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
const geoBatang = (() => {
  const g = new THREE.CylinderGeometry(0.07, 0.13, 3.2, 6, 8); g.translate(0, 1.6, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 3.2; p.setX(i, p.getX(i) + y * y * 0.7); }
  g.computeVertexNormals(); return g;
})();
const geoDaun = (() => {
  const g = new THREE.PlaneGeometry(0.42, 2.0, 1, 8); g.translate(0, 1.0, 0); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = -p.getZ(i), u = z / 2.0;
    p.setY(i, Math.sin(u * Math.PI * 0.85) * 0.55 - u * u * 1.1);
    p.setX(i, p.getX(i) * Math.sin(Math.min(1, u * 1.2 + 0.1) * Math.PI));
  }
  g.computeVertexNormals(); return g;
})();
const pohonKelapa = [];
function kelapa(pos, skala, putar) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(geoBatang, bahanBatang); b.castShadow = true; g.add(b);
  const mahkota = new THREE.Group(); mahkota.position.set(0.7, 3.15, 0);
  for (let k = 0; k < 8; k++) {
    const d = new THREE.Mesh(geoDaun, bahanDaun); d.rotation.y = k / 8 * Math.PI * 2 + Math.random() * 0.3;
    d.rotation.z = (Math.random() - 0.5) * 0.25; d.castShadow = true; mahkota.add(d);
  }
  g.add(mahkota);
  g.position.copy(pos); g.scale.setScalar(skala); g.rotation.y = putar;
  scene.add(g); pohonKelapa.push({ mahkota, fase: Math.random() * 6 });
}

/* ------------------------------------------------------------------ hutan */
{
  const geo = new THREE.ConeGeometry(0.75, 2.2, 6); geo.translate(0, 1.0, 0);
  const geo2 = new THREE.IcosahedronGeometry(0.95, 0); geo2.translate(0, 1.2, 0);
  const bahan = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
  const jumlah = 520, a = new THREE.InstancedMesh(geo, bahan, jumlah), b = new THREE.InstancedMesh(geo2, bahan, jumlah);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let ia = 0, ib = 0, coba = 0;
  while ((ia < jumlah || ib < jumlah) && coba < 20000) {
    coba++;
    const x = PULAU.x + (Math.random() * 2 - 1) * PULAU.rx, z = PULAU.z + (Math.random() * 2 - 1) * PULAU.rz, h = tinggiPulau(x, z);
    if (h < 1.3) continue;
    const k = 0.6 + Math.random() * 0.8; p.set(x, h - 0.2, z); s.set(k, k * (0.8 + Math.random() * 0.5), k);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28); m.compose(p, q, s);
    c.set(Math.random() > 0.5 ? '#3a6a3c' : '#4c7a43').offsetHSL(0, 0, (Math.random() - 0.5) * 0.08);
    if (Math.random() > 0.5 && ia < jumlah) { a.setMatrixAt(ia, m); a.setColorAt(ia, c); ia++; }
    else if (ib < jumlah) { b.setMatrixAt(ib, m); b.setColorAt(ib, c); ib++; }
  }
  a.count = ia; b.count = ib;
  [a, b].forEach(x => { x.castShadow = true; x.receiveShadow = true; scene.add(x); });
}

/* ------------------------------------------------------------------ Rumsram */
const RUMSRAM = (() => {
  const g = new THREE.Group();
  const kayu = new THREE.MeshStandardMaterial({ color: '#6b4a2e', roughness: 0.95, flatShading: true });
  const kayuMuda = new THREE.MeshStandardMaterial({ color: '#8a6640', roughness: 0.95, flatShading: true });
  const atap = new THREE.MeshStandardMaterial({ color: '#9a7646', roughness: 1, flatShading: true, side: THREE.DoubleSide });
  // tiang panggung
  for (let i = -2; i <= 2; i++) for (const z of [-1.05, 1.05]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.0, 6), kayu);
    t.position.set(i * 1.3, 0.1, z); t.castShadow = true; g.add(t);
  }
  const lantai = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 2.8), kayuMuda); lantai.position.y = 1.6; lantai.castShadow = lantai.receiveShadow = true; g.add(lantai);
  const dinding = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.25, 2.2), kayu); dinding.position.y = 2.3; dinding.castShadow = dinding.receiveShadow = true; g.add(dinding);
  // atap perahu terbalik
  const nu = 48, nv = 22, L = 4.3, pos = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu * 2 - 1, v = j / nv * 2 - 1, au = Math.abs(u), av = Math.abs(v);
    const x = u * L * (1 + 0.08 * au * au * au);
    const y = 2.85 + 1.15 * Math.pow(au, 2.4) + (1 - Math.pow(av, 1.25)) * 1.35 * (1 - 0.25 * au * au);
    const z = v * 1.8 * (1 - 0.32 * Math.pow(au, 2.2));
    pos.push(x, y, z);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const ga = new THREE.BufferGeometry(); ga.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ga.setIndex(idx); ga.computeVertexNormals();
  const ma = new THREE.Mesh(ga, atap); ma.castShadow = true; ma.receiveShadow = true; g.add(ma);
  // bubungan
  const bub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 9.6, 6), kayu); bub.rotation.z = Math.PI / 2; bub.position.y = 4.22; g.add(bub);
  // jendela menyala
  const kaca = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb866').multiplyScalar(2.2), toneMapped: true });
  const jendela = [];
  for (const x of [-1.9, -0.65, 0.65, 1.9]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.5), kaca); w.position.set(x, 2.35, 1.11); g.add(w);
    const p = pendar('#ffb15c', 2.4, 0.55); p.position.set(x, 2.35, 1.3); g.add(p); jendela.push(p);
  }
  const lampu = new THREE.PointLight('#ffb267', 14, 16, 1.6); lampu.position.set(0, 2.4, 2.2); g.add(lampu);
  // tangga
  const tg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 2.0), kayuMuda); tg.position.set(2.6, 0.75, 1.9); tg.rotation.x = -0.75; g.add(tg);
  return { g, jendela, lampu };
})();
{
  const p = titikPesisir(Math.PI * 0.74, 0.0);
  RUMSRAM.g.position.set(p.x + 1.5, 0, p.z + 2.6);
  RUMSRAM.g.rotation.y = 0.32;
  scene.add(RUMSRAM.g);
}

/* ------------------------------------------------------------------ perahu Manjur */
const perahu = [];
function buatPerahu(x, z, putar, skala) {
  const g = new THREE.Group();
  const kayu = new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 0.9, flatShading: true });
  const lambung = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kayu);
  lambung.scale.set(2.6, 0.55, 0.42); lambung.castShadow = true; g.add(lambung);
  const bibir = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 4, 24), kayu); bibir.rotation.x = Math.PI / 2; bibir.scale.set(2.6, 0.42, 1); g.add(bibir);
  const cadik = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 2.6, 4, 8), kayu); cadik.rotation.z = Math.PI / 2; cadik.position.set(0, -0.05, 1.5); g.add(cadik);
  for (const xx of [-0.9, 0.9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.6), kayu); p.position.set(xx, 0.15, 0.75); g.add(p); }
  const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 5), kayu); tiang.position.y = 1.6; g.add(tiang);
  const layar = new THREE.BufferGeometry();
  layar.setAttribute('position', new THREE.Float32BufferAttribute([-0.1, 3.1, 0, -0.1, 0.5, 0, 1.9, 0.55, 0.05, -0.1, 3.1, 0, 1.9, 0.55, 0.05, 0.6, 2.4, 0.18], 3));
  layar.computeVertexNormals();
  const ml = new THREE.Mesh(layar, new THREE.MeshStandardMaterial({ color: '#efe0c4', roughness: 0.8, side: THREE.DoubleSide, flatShading: true }));
  ml.castShadow = true; g.add(ml);
  g.scale.setScalar(skala); g.position.set(x, 0, z); g.rotation.y = putar;
  scene.add(g); perahu.push({ g, putar, fase: Math.random() * 6, x, z });
}
buatPerahu(9, 5, -0.5, 0.9);
buatPerahu(19, -1, 0.4, 0.75);
buatPerahu(-25, -4, 1.2, 0.7);

/* ------------------------------------------------------------------ kelapa di pantai */
for (let i = 0; i < 46; i++) {
  const sudut = Math.PI * (0.05 + Math.random() * 0.95) * (Math.random() > 0.25 ? 1 : -1);
  const p = titikPesisir(sudut, 0.45 + Math.random() * 0.4);
  kelapa(p, 0.8 + Math.random() * 0.45, Math.random() * 6.28);
}

/* ------------------------------------------------------------------ sembilan kampung */
const KAMPUNG = ['Andei', 'Andei Sup', 'Koryakam', 'Syoribo', 'Sauribru', 'Manggari', 'Sordori', 'Serdori', 'Bawei'];
const lampuKampung = KAMPUNG.map((nama, i) => {
  const sudut = Math.PI * (0.16 + i * 0.085) ; // pesisir yang menghadap kamera
  const p = titikPesisir(sudut, 0.55); p.y += 0.6;
  const inti = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc27a').multiplyScalar(3) }));
  inti.position.copy(p); scene.add(inti);
  const s = pendar('#ffbe73', 3.2, 0.7); s.position.copy(p); scene.add(s);
  return { nama, s, inti };
});

/* ------------------------------------------------------------------ Pulau Biak di kejauhan */
{
  const g = new THREE.PlaneGeometry(160, 40, 80, 20); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.sqrt((x / 75) ** 2 + (z / 16) ** 2);
    p.setY(i, -3 + ss(1, 0.4, d) * (6 + 10 * fbm(x * 0.05 + 40, z * 0.05)));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#4d6d6c', roughness: 1, flatShading: true }));
  m.position.set(150, 0, -300); m.rotation.y = -0.25; scene.add(m);
}

/* ------------------------------------------------------------------ awan */
function teksturAwan() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const cx = 40 + Math.random() * 176, cy = 54 + Math.random() * 34, r = 18 + Math.random() * 30;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const awan = [];
for (let i = 0; i < 14; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: teksturAwan(), color: i % 2 ? '#ffe2c6' : '#f7cfb0', transparent: true, depthWrite: false, opacity: 0.55, fog: false }));
  const w = 90 + Math.random() * 120; s.scale.set(w, w * 0.32, 1);
  s.position.set(-320 + Math.random() * 640, 28 + Math.random() * 70, -380 - Math.random() * 120);
  scene.add(s); awan.push({ s, v: 0.6 + Math.random() * 1.2 });
}

/* ------------------------------------------------------------------ burung */
const burung = [];
{
  const bahan = new THREE.MeshBasicMaterial({ color: '#2c3a3c', side: THREE.DoubleSide, fog: true });
  const sayap = new THREE.BufferGeometry();
  sayap.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.15, 0, 0, 0.15, 1.1, 0.05, 0.05], 3));
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(), ki = new THREE.Mesh(sayap, bahan), ka = new THREE.Mesh(sayap, bahan);
    ka.scale.x = -1; g.add(ki, ka); scene.add(g);
    burung.push({ g, ki, ka, r: 30 + Math.random() * 25, y: 14 + Math.random() * 8, v: 0.04 + Math.random() * 0.03, f: Math.random() * 6 });
  }
}

/* ------------------------------------------------------------------ kamera */
const TUJUAN = new THREE.Vector3(), POSISI = new THREE.Vector3();
function posisiIstirahat() { return kecil() ? new THREE.Vector3(-6, 11, 46) : new THREE.Vector3(0, 5.2, 38); }
function targetIstirahat() { return kecil() ? new THREE.Vector3(-5, -10.5, -12) : new THREE.Vector3(-1, 4.2, -14); }
let jalurMasuk = null;
function siapkanJalur() {
  jalurMasuk = new THREE.CatmullRomCurve3([
    new THREE.Vector3(40, 70, 150), new THREE.Vector3(18, 34, 95), new THREE.Vector3(4, 12, 52), posisiIstirahat(),
  ]);
}
function aturFov() { camera.fov = innerWidth / innerHeight < 0.8 ? 62 : 45; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
aturFov(); siapkanJalur();

const tikus = { x: 0, y: 0, hx: 0, hy: 0 };
addEventListener('pointermove', (e) => { tikus.x = e.clientX / innerWidth * 2 - 1; tikus.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });

// Pembuka kamera hanya sekali per sesi browser, dan tidak diputar ulang
// setelah salah sandi (supaya pengguna langsung bisa mencoba lagi).
const adaSalah = document.querySelector('.masuk[data-ada-salah]') !== null;
let sudahPembuka = false;
try { sudahPembuka = sessionStorage.getItem('sipandu-senja') === '1'; sessionStorage.setItem('sipandu-senja', '1'); } catch (e) { /* mode privat */ }
const LAMA_PEMBUKA = (kurangiGerak || adaSalah || sudahPembuka) ? 0 : 5.5;

/* ------------------------------------------------------------------ kartu kaca */
let pergi = false;
function miringKartu() {
  if (!kartu || kurangiGerak || pergi || kecil()) return;
  kartu.style.transform = `rotateX(${(-tikus.hy * 4).toFixed(2)}deg) rotateY(${(tikus.hx * 6).toFixed(2)}deg)`;
  kartu.style.setProperty('--kilau', `${(tikus.hx * 30).toFixed(1)}%`);
}

/* ------------------------------------------------------------------ peralihan masuk */
// Saat menekan Masuk: kamera terbang ke jendela Rumsram, lalu formulir benar-benar dikirim.
let masuk = null;
if (formMasuk) formMasuk.addEventListener('submit', (e) => {
  const u = formMasuk.querySelector('#username'), s = formMasuk.querySelector('#password');
  if (kurangiGerak || !u || !s || !u.value.trim() || !s.value) return; // biarkan server yang memeriksa
  e.preventDefault();
  if (masuk) return;
  const tombol = formMasuk.querySelector('button[type="submit"]');
  if (tombol) { tombol.disabled = true; tombol.textContent = 'Memeriksa…'; }
  pergi = true; kartu.style.transform = ''; kartu.classList.add('pergi');
  const pintu = new THREE.Vector3(); RUMSRAM.g.localToWorld(pintu.set(0, 2.3, 1.2));
  const depan = new THREE.Vector3(); RUMSRAM.g.localToWorld(depan.set(0.4, 2.6, 7.5));
  masuk = { mulai: jam.getElapsedTime(), dari: camera.position.clone(), lihatDari: TUJUAN.clone(), depan, pintu };
});

/* ------------------------------------------------------------------ jalan */
const jam = { awal: performance.now(), getElapsedTime() { return (performance.now() - this.awal) / 1000; } };
const mulus = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
let siap = false, terkirim = false, jumlahBingkai = 0, waktuUkur = 0, sudahDiturunkan = false;

function bingkai() {
  const t = jam.getElapsedTime();
  uniformLaut.uWaktu.value = t;
  tikus.hx += (tikus.x - tikus.hx) * 0.05; tikus.hy += (tikus.y - tikus.hy) * 0.05;

  const akhir = posisiIstirahat(), target = targetIstirahat();
  if (masuk) {
    const k = Math.min(1, (t - masuk.mulai) / 2.4);
    if (k < 0.55) { const u = mulus(k / 0.55); POSISI.lerpVectors(masuk.dari, masuk.depan, u); TUJUAN.lerpVectors(masuk.lihatDari, masuk.pintu, u); }
    else { const u = mulus((k - 0.55) / 0.45); POSISI.lerpVectors(masuk.depan, masuk.pintu, u * 0.92); TUJUAN.copy(masuk.pintu); }
    camera.position.copy(POSISI); camera.lookAt(TUJUAN);
    if (k > 0.55 && tirai) tirai.classList.add('tutup');
    if (k >= 1 && !terkirim) { terkirim = true; formMasuk.submit(); }
  } else if (t < LAMA_PEMBUKA) {
    jalurMasuk.getPointAt(mulus(t / LAMA_PEMBUKA), POSISI);
    TUJUAN.lerpVectors(new THREE.Vector3(-30, 8, -260), target, mulus(Math.min(1, t / (LAMA_PEMBUKA * 0.8))));
    camera.position.copy(POSISI); camera.lookAt(TUJUAN);
  } else {
    const goyang = kurangiGerak ? 0 : 1;
    POSISI.copy(akhir).add(new THREE.Vector3(Math.sin(t * 0.09) * 1.2 * goyang + tikus.hx * 1.6 * goyang, Math.sin(t * 0.13) * 0.25 * goyang - tikus.hy * 0.5 * goyang, 0));
    if (LAMA_PEMBUKA === 0 && !siap) { camera.position.copy(POSISI); TUJUAN.copy(target); }
    camera.position.lerp(POSISI, 0.06);
    TUJUAN.lerp(target, 0.06); camera.lookAt(TUJUAN);
  }
  miringKartu();

  // kehidupan di pesisir
  for (const p of perahu) {
    const y = ombak(p.x, p.z, t);
    p.g.position.y = y - 0.05;
    p.g.rotation.z = (ombak(p.x + 1, p.z, t) - y) * 0.9;
    p.g.rotation.x = (ombak(p.x, p.z + 1, t) - y) * 0.6;
  }
  for (const k of pohonKelapa) k.mahkota.rotation.z = Math.sin(t * 0.9 + k.fase) * 0.035;
  for (const a of awan) { a.s.position.x += a.v * 0.016; if (a.s.position.x > 360) a.s.position.x = -360; }
  for (const b of burung) {
    const s = t * b.v + b.f; b.g.position.set(PULAU.x + Math.cos(s) * b.r, b.y + Math.sin(s * 3) * 0.6, PULAU.z + Math.sin(s) * b.r * 0.45);
    b.g.rotation.y = -s - Math.PI / 2;
    const kepak = Math.sin(t * 7 + b.f) * 0.5; b.ki.rotation.z = kepak; b.ka.rotation.z = -kepak;
  }
  // sembilan kampung menyala bergantian, perlahan
  lampuKampung.forEach((k, i) => {
    const fase = (((t / 1.6) - i) % 9 + 9) % 9, nyala = Math.exp(-fase * 1.2);
    k.s.material.opacity = 0.45 + 0.55 * nyala; const u = 3.0 + 4.5 * nyala; k.s.scale.set(u, u, 1);
  });
  const kedip = 0.9 + 0.1 * Math.sin(t * 2.3) * Math.sin(t * 1.7);
  RUMSRAM.lampu.intensity = 14 * kedip; RUMSRAM.jendela.forEach(j => { j.material.opacity = 0.5 * kedip; });

  renderer.render(scene, camera);
  if (!siap) { siap = true; kanvas.classList.add('siap'); }

  // komputer lambat: turunkan mutu sekali (resolusi dan bayangan)
  if (!sudahDiturunkan && t > 1.5 && t < 6) {
    jumlahBingkai++; if (!waktuUkur) waktuUkur = performance.now();
    if (jumlahBingkai === 60) {
      const ms = (performance.now() - waktuUkur) / 60;
      if (ms > 34) { sudahDiturunkan = true; renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; renderer.setSize(innerWidth, innerHeight, false); }
      else sudahDiturunkan = true;
    }
  }
}

/* ------------------------------------------------------------------ mulai */
function ukur() { renderer.setSize(innerWidth, innerHeight, false); aturFov(); }
addEventListener('resize', ukur);
document.addEventListener('visibilitychange', () => renderer.setAnimationLoop(document.hidden ? null : bingkai));
// kembali dari tombol "back" browser: buka lagi tirai dan kartu
addEventListener('pageshow', (e) => { if (e.persisted) { tirai && tirai.classList.remove('tutup'); kartu && kartu.classList.remove('pergi'); pergi = false; masuk = null; terkirim = false;
  const tombol = formMasuk && formMasuk.querySelector('button[type="submit"]'); if (tombol) { tombol.disabled = false; tombol.textContent = 'Masuk'; } } });
renderer.setAnimationLoop(bingkai);
}