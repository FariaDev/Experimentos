import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/unifrakturmaguntia/400.css';
import './style.css';
import * as THREE from 'three';
import { RING, PLATES, CHAPTERS, buildBeats } from './content.js';
import { Particles, R, D, HZ, KH, TH, NM, FLOOR, ICO_R, loadImage } from './particles.js';
import { Emblem, CUTS, SETTLE } from './emblem.js';
import { Gallery, skyline } from './gallery.js';
import { Sound } from './audio.js';
import { buildMark } from './mark.js';

// ---------- utilidades ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vmix = (a, b, t) => a.clone().lerp(b, t);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ease2 = (t) => t * t * (3 - 2 * t);
function cr(P, t) {
  const n = P.length - 1, f = Math.min(n - 1e-6, Math.max(0, t) * n), i = Math.floor(f), u = f - i;
  const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)];
  const o = new THREE.Vector3();
  for (const k of ['x', 'y', 'z']) o[k] = 0.5 * (2 * b[k] + (-a[k] + c[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * u * u * u);
  return o;
}
// bézier cúbica percorrida por comprimento de arco: velocidade igual do começo ao fim (o ease fica por conta de u)
function bez(a, b, c, d, t) { const m = 1 - t; return a.clone().multiplyScalar(m * m * m).addScaledVector(b, 3 * m * m * t).addScaledVector(c, 3 * m * t * t).addScaledVector(d, t * t * t); }
function arcAt(a, b, c, d, u) {
  const N = 48, L = [0]; let prev = a;
  for (let i = 1; i <= N; i++) { const q = bez(a, b, c, d, i / N); L.push(L[i - 1] + q.distanceTo(prev)); prev = q; }
  const want = Math.min(1, Math.max(0, u)) * L[N]; let i = 1; while (i < N && L[i] < want) i++;
  const f = (want - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1]);
  return bez(a, b, c, d, (i - 1 + f) / N);
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- DOM ----------
const BEATS = buildBeats();
const IDX = Object.fromEntries(BEATS.map((b, i) => [b.id, i]));
const caps = document.getElementById('caps');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
BEATS.forEach((b, i) => {
  if (!b.cap) return;
  const c = b.cap, el = document.createElement('figure');
  el.className = `cap ${c.kind}`; el.dataset.k = i;
  const src = c.src || (b.zone != null ? 'Corpus Hermeticum I, 25' : '');
  let h = '';
  if (c.kind === 'folio') {
    h = `<div class="leaf"><span class="rub">${esc(c.rubric)}</span><blockquote lang="la"><p class="la"><b class="ini">${esc(c.la[0])}</b>${esc(c.la.slice(1))}</p></blockquote><figcaption><span class="pt">${esc(c.pt)}</span><span class="src">${esc(src)}<br>${esc(c.img)}</span></figcaption></div>`;
  } else {
    h = `${c.given?.length ? `<ol class="given" aria-label="já entregue">${c.given.map((g) => `<li>${esc(g)}</li>`).join('')}</ol>` : ''}${c.kicker ? `<span class="kick">${c.kicker}</span>` : ''}<blockquote lang="${c.lang}"><p class="la">${esc(c.la)}</p></blockquote><figcaption><span class="pt">${esc(c.pt)}</span>${src ? `<span class="src">${esc(src)}</span>` : ''}</figcaption>`;
  }
  el.innerHTML = h; caps.appendChild(el);
});
const capEls = [...caps.children];
capEls.forEach((el) => el.setAttribute('aria-hidden', 'true'));
const srEl = document.getElementById('sr');
const nav = document.getElementById('nav');
nav.innerHTML = CHAPTERS.map((c, i) => `<button type="button" data-ch="${i}"><span class="num">${c.n}</span><span class="nm">${c.name}</span></button>`).join('');
const navBtns = [...nav.children];
const prog = document.getElementById('prog');

// ---------- renderização ----------
const canvas = document.getElementById('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch (e) {
  document.getElementById('err').textContent = 'Este navegador não abriu o WebGL 2, de que a peça precisa. Tente o Chrome, o Firefox ou o Safari atualizados, com aceleração de hardware ligada.';
  document.body.classList.add('failed'); throw e;
}
// a GPU pode ser tomada pelo sistema (driver, aba em segundo plano no celular): sem ela não há o que salvar do estado
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.body.classList.add('lost'); });
document.getElementById('reload').addEventListener('click', () => location.reload());
renderer.autoClear = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const sceneP = new THREE.Scene();
const camP = new THREE.PerspectiveCamera(38, 1, 0.05, 160);
const particles = new Particles(renderer);
const emblem = new Emblem();
const gallery = new Gallery();
const sound = new Sound();
if (import.meta.env.DEV) window.__sound = sound;

const RT = (w, h, samples = 0) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples });
let rtP, rtE, rtC, rtF, rtB1, rtB2, W = 1, H = 1, dpr = 1;
// resolução adaptativa: se a máquina não segura o quadro, a imagem perde um pouco de definição antes de perder fluidez
const perf = { acc: 0, n: 0, slow: 0, fast: 0, q: 1, ups: 0 };
const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene.add(quad);
const VQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const compMat = new THREE.ShaderMaterial({ vertexShader: VQ, depthTest: false, depthWrite: false, uniforms: {
  tP: { value: null }, tE: { value: null }, tC: { value: null }, wP: { value: 1 }, wE: { value: 0 }, wC: { value: 0 }, holeW: { value: 0 }, flash: { value: 0 }, fade: { value: 1 } },
  fragmentShader: `uniform sampler2D tP, tE, tC; uniform float wP, wE, wC, holeW, flash, fade; varying vec2 vUv;
  void main(){
    vec3 p = texture2D(tP, vUv).rgb; vec4 e = texture2D(tE, vUv); vec3 c = pow(max(texture2D(tC, vUv).rgb, 0.), vec3(1./2.2));
    vec3 o = p*wP + e.rgb*wE + c*wC;
    o = mix(o, c, clamp(e.a*holeW, 0., 1.));
    o = o*fade + flash;
    gl_FragColor = vec4(o, 1.);
  }` });
const brightMat = new THREE.ShaderMaterial({ vertexShader: VQ, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, th: { value: 0.6 } },
  fragmentShader: `uniform sampler2D t; uniform float th; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c*smoothstep(th, th + .5, l), 1.); }` });
const blurMat = new THREE.ShaderMaterial({ vertexShader: VQ, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } },
  fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){
    vec3 c = texture2D(t, vUv).rgb*.227027;
    c += (texture2D(t, vUv + d*1.3846).rgb + texture2D(t, vUv - d*1.3846).rgb)*.3162162;
    c += (texture2D(t, vUv + d*3.2307).rgb + texture2D(t, vUv - d*3.2307).rgb)*.0702703;
    gl_FragColor = vec4(c, 1.); }` });
const outMat = new THREE.ShaderMaterial({ vertexShader: VQ, depthTest: false, depthWrite: false, uniforms: {
  t: { value: null }, b: { value: null }, time: { value: 0 }, bloom: { value: 0.6 }, vig: { value: 0.55 }, grain: { value: 0.05 }, res: { value: new THREE.Vector2() }, warmth: { value: 0 } },
  fragmentShader: `uniform sampler2D t, b; uniform float time, bloom, vig, grain, warmth; uniform vec2 res; varying vec2 vUv;
  float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); }
  float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){
    vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb*bloom;
    c = c/(1. + max(c - 1., 0.)*.6);
    vec2 q = vUv - .5; q.x *= res.x/res.y;
    c *= 1. - vig*smoothstep(.35, 1.05, length(q));
    c = mix(c, c*vec3(1.04, .99, .9), warmth);
    float g = hs(floor(gl_FragCoord.xy*.75) + fract(time*13.)*917.) - .5;
    c += g*grain*(.35 + .65*(1. - c));
    float u = ign(gl_FragCoord.xy + fract(time)*61.);
    c = floor(clamp(c, 0., 1.)*255. + u)/255.;
    gl_FragColor = vec4(c, 1.);
  }` });
function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }

function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.max(0.75, Math.min(devicePixelRatio || 1, 2) * perf.q);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
  const w = Math.round(W * dpr), h = Math.round(H * dpr);
  [rtP, rtE, rtC, rtF, rtB1, rtB2].forEach((r) => r && r.dispose());
  rtP = RT(w, h); rtC = RT(w, h, 4); rtF = RT(w, h); // galeria: molduras e máscaras pedem antialias
  rtE = RT(w, h); // a chapa tem traço fino: resolução cheia
  rtB1 = RT(w >> 2, h >> 2); rtB2 = RT(w >> 2, h >> 2);
  camP.aspect = W / H; camP.updateProjectionMatrix();
  gallery.cam.aspect = W / H; gallery.cam.updateProjectionMatrix();
  emblem.mat.uniforms.res.value.set(rtE.width, rtE.height);
  // tela estreita: a chapa inteira cabe na largura
  emblem.mat.uniforms.fit.value = Math.max(1, 1.08 / ((W / H) * 1.63));
  outMat.uniforms.res.value.set(w, h);
  capRect = null;
}
function adapt(raw) {
  if (!dir.live || raw > 0.1 || document.hidden) { perf.acc = perf.n = 0; return; } // aba escondida, travada isolada: não conta
  perf.acc += raw; perf.n++;
  if (perf.acc < 1) return;
  const avg = perf.acc / perf.n; perf.acc = perf.n = 0;
  if (avg > 1 / 45) {
    perf.fast = 0;
    if (++perf.slow >= 2 && perf.q > 0.55) { perf.q = Math.max(0.55, perf.q - 0.15); perf.slow = 0; resize(); }
  } else {
    perf.slow = 0;
    // volta a subir devagar, e no máximo duas vezes: cada troca realoca os alvos e custa um quadro
    if (avg < 1 / 57 && perf.q < 1 && perf.ups < 2 && ++perf.fast >= 12) { perf.q = Math.min(1, perf.q + 0.15); perf.fast = 0; perf.ups++; resize(); }
  }
}

// ---------- máscara-herói (foto com relevo) ----------
let hero = null;
function heroNormals(img, n) {
  const k = document.createElement('canvas'); k.width = k.height = n;
  const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n);
  const px = x.getImageData(0, 0, n, n).data;
  let a = new Float32Array(n * n), b = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) a[i] = px[i * 4] / 255;
  // três passadas de caixa ≈ gaussiana
  const box = (src, dst, r, horiz) => {
    for (let o = 0; o < n; o++) {
      let acc = 0;
      for (let t = -r; t <= r; t++) { const q = Math.min(n - 1, Math.max(0, t)); acc += horiz ? src[o * n + q] : src[q * n + o]; }
      for (let q = 0; q < n; q++) {
        if (horiz) dst[o * n + q] = acc / (2 * r + 1); else dst[q * n + o] = acc / (2 * r + 1);
        const add = Math.min(n - 1, q + r + 1), sub = Math.max(0, q - r);
        acc += horiz ? src[o * n + add] - src[o * n + sub] : src[add * n + o] - src[sub * n + o];
      }
    }
  };
  for (let p = 0; p < 3; p++) { box(a, b, 3, true); box(b, a, 3, false); }
  const out = new Uint8Array(n * n * 4), at = (i, j) => a[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (at(i + 1, j) - at(i - 1, j)) * 0.5 * n, dy = (at(i, j - 1) - at(i, j + 1)) * 0.5 * n; // imagem: y para baixo
    const q = ((n - 1 - j) * n + i) * 4; // textura: y para cima
    out[q] = Math.max(0, Math.min(255, 128 + dx * 4)); out[q + 1] = Math.max(0, Math.min(255, 128 + dy * 4)); out[q + 3] = 255;
  }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace;
  return t;
}

async function buildHero(info) {
  const base = import.meta.env.BASE_URL;
  const [img, dimg] = [particles.heroImg, particles.heroDepth];
  const tC = new THREE.Texture(img); tC.needsUpdate = true; tC.colorSpace = THREE.NoColorSpace; tC.anisotropy = 4;
  // o mapa de profundidade tem 8 bits: derivado cru vira degrau, e o degrau vira listra no brilho.
  // As normais saem de uma cópia alisada em ponto flutuante; a forma continua vindo do mapa original
  const tD = new THREE.Texture(dimg); tD.needsUpdate = true;
  const tN = heroNormals(dimg, 512);
  const geo = new THREE.PlaneGeometry(2.1, 2.1, 320, 320);
  const mat = new THREE.ShaderMaterial({ transparent: false, uniforms: { tC: { value: tC }, tD: { value: tD }, tN: { value: tN }, zm: { value: info.zm }, zk: { value: info.zk }, dis: { value: 0 }, light: { value: V(0, 0, 25) }, camPos: { value: V() }, time: { value: 0 } },
    vertexShader: `uniform sampler2D tD, tN; uniform float zm, zk; varying vec2 vUv; varying vec3 vW;
      void main(){ vUv = uv;
        float d = texture2D(tD, uv).r;
        vec3 p = position; p.z = (d - zm)*zk;
        vec4 w = modelMatrix*vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D tC, tN; uniform float dis, time, zk; uniform vec3 light, camPos; varying vec2 vUv; varying vec3 vW;
      float h(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); }
      void main(){
        vec3 c = texture2D(tC, vUv).rgb; float l = dot(c, vec3(.299, .587, .114));
        // o grão da dissolução é do tamanho do pixel da tela, e só existe quando ela começa
        float a = l*.9 + h(gl_FragCoord.xy)*.2*step(.001, dis) + .06 - dis*1.25;
        if(a < 0.) discard;
        // normal por pixel (a malha é a forma; o brilho não pode depender dos triângulos dela)
        vec2 g = (texture2D(tN, vUv).rg - 128./255.)*(255./4.)*2.1;
        vec3 n = normalize(vec3(-g*zk*.2, 1.)), v = normalize(camPos - vW), L = normalize(light - vW);
        float sp = pow(max(dot(reflect(-L, n), v), 0.), 24.);
        float df = max(dot(n, L), 0.);
        c = c*(.72 + .42*df) + vec3(1., .97, .92)*sp*(.25 + l)*.9;
        vec2 ed = smoothstep(0., .07, vUv)*smoothstep(1., .93, vUv)*smoothstep(.1, .34, length(vec2(vUv.x - 1., vUv.y)));
        gl_FragColor = vec4(c*mix(1., smoothstep(0., .1, a), step(.001, dis))*(1. - dis*dis)*ed.x*ed.y, 1.);
      }` });
  hero = new THREE.Mesh(geo, mat);
  hero.position.set(0, 0, HZ); hero.scale.setScalar(KH);
  sceneP.add(hero);
}

// ---------- câmera e estados ----------
const narrow = () => W < 720;
const dirv = (t) => V(Math.sin(t), 0, Math.cos(t)), rightv = (t) => V(-Math.cos(t), 0, Math.sin(t));
// enquadramento de cada máscara do anel, pelo metal: d distância, y altura da câmera, yaw giro em volta da máscara,
// side/ly para onde se olha (desvio lateral e vertical). Sete paradas iguais cansavam: o chumbo pesa de perto,
// o ferro se vê de perfil, o Sol (no meio das sete) de frente e no centro, a prata de cima
const FDEF = { d: D, y: 0, yaw: 0, side: 0.8, ly: 0 };
const FRAME = { 0: { d: 2.7, y: 0.05, side: 0.5, ly: 0.04 }, 2: { d: 4.3, yaw: 0.62, side: 0.55 }, 3: { d: 4.6, side: 0, ly: -0.3 }, 6: { d: 4.5, y: 2.1, side: 0.75, ly: 0.4 } };
// no celular a legenda fica embaixo, sobre a máscara: nada de tão perto
const frameP = (slot) => { const p = { ...FDEF, ...FRAME[slot] }; if (narrow()) { p.d = Math.max(p.d, 4.4); p.ly = Math.min(p.ly, 0); } return p; };
function frameAt(th, p) {
  const m = dirv(th).multiplyScalar(R);
  return { pos: m.clone().add(dirv(th + Math.PI + p.yaw).multiplyScalar(p.d)).add(V(0, p.y, 0)),
    look: m.add(narrow() ? V(0, -0.3 + p.ly, 0) : rightv(th).multiplyScalar(p.side).add(V(0, p.ly, 0))) };
}
function station(slot) { return frameAt(TH(slot), frameP(slot)); }
const P_HERO = () => (narrow() ? { pos: V(0, -1.6, HZ + 11.5), look: V(0, -1.6, HZ) } : { pos: V(-1.05, 0, HZ + 7.2), look: V(-1.05, 0, HZ) });
const P_BOE = () => (narrow() ? { pos: V(0, -1.9, HZ + 11.5), look: V(0, -1.9, HZ) } : { pos: V(1.7, 0, HZ + 7.4), look: V(1.7, 0, HZ) });
const EYE = V((0.337 - 0.5) * 2.1 * KH, -(0.534 - 0.5) * 2.1 * KH, HZ);
const P_SEN = { pos: V(0, 0.45, 4.8), look: V(0, 0.05, -7) };
const P_CIRCLE = { pos: V(0, 12.5, 14), look: V(0, -1.4, 0) };
const RINGC = V(0, 4.4, 0);
const P_DIS = { pos: V(0, 4.4, 9.6), look: V(0, 4.4, 0) };
const ZONE_RING = [6, 5, 4, 3, 2, 1, 0];

function baseState() {
  return { pos: V(), look: V(), fov: 38, dis: 1, F: new Array(7).fill(0.3), A: new Array(7).fill(0), Dz: new Array(7).fill(0), A7: 0, F7: 1, floorA: 0, icoA: 0, dustA: 0.6,
    wP: 1, wE: 0, wC: 0, holeW: 0, flash: 0, fade: 1, mat: 6, burin: 1, pk: 1, esz: 0, eye: 0, open: 0, zoom: 0, reveal: 0, warm: 0, montage: 0,
    plate: -1, room: 0, lift: 0, gold: 0, heroCol: 1, aper: 0.022, lux: 0, cutoff: 2600, drone: 0.5, wet: 0.55, music: 0.85, send: 0.4, deep: 0, ringBoost: 1, orbit: 0, bloom: 0.3, sun: 0 };
}
// visitados ficam formados
function zoneForm(S, s) {
  const z0 = IDX.zone0;
  for (let j = 0; j < 7; j++) {
    const ring = ZONE_RING[j], k = z0 + j;
    const f = ss(k - 0.75, k - 0.05, s);
    S.F[ring] = Math.max(S.F[ring], 0.3 + 0.7 * f);
  }
}

function stateAt(s) {
  const S = baseState();
  const k = Math.min(BEATS.length - 1, Math.floor(s)), t = s - k;
  const u = ease(clamp((t - 0.06) / 0.88));
  const id = BEATS[k].id;
  const inn = (x) => { for (let i = 0; i < 7; i++) S.A[i] = x; };
  zoneForm(S, s);
  if (id === 'hero') {
    const a = P_HERO(), b = P_BOE();
    S.pos = vmix(a.pos, b.pos, u); S.look = vmix(a.look, b.look, u);
    S.dis = ss(0.05, 0.8, u); S.A7 = ss(0.0, 0.5, u); S.cutoff = 2200;
  } else if (id === 'boethius') {
    const b = P_BOE(), e = station(6);
    const far = V(EYE.x, EYE.y, HZ - 30);
    S.pos = cr([b.pos, V(EYE.x, EYE.y, HZ + 1.6), V(EYE.x, EYE.y, HZ - 1.3), V(0.4, 0.35, R + 2.8), P_SEN.pos], u);
    S.look = vmix(vmix(b.look, far, ss(0, 0.3, u)), P_SEN.look, ss(0.55, 0.97, u));
    S.dis = 1; S.A7 = 1 - ss(0.3, 0.42, u); inn(ss(0.2, 0.55, u) * 0.85); S.floorA = ss(0.28, 0.8, u) * 0.6;
    S.cutoff = mix(2200, 1500, u); S.drone = mix(0.5, 0.8, u);
    S.fov = 38 + 18 * Math.sin(Math.PI * ss(0.15, 0.5, u));
  } else if (id === 'seneca') {
    const e = station(6);
    S.pos = cr([P_SEN.pos, V(0.6, 0.3, 1.5), V(1.5, 0.2, 0.5), e.pos], u); S.look = vmix(P_SEN.look, e.look, ss(0.2, 0.95, u));
    inn(0.8 + 0.2 * u); S.floorA = 0.5 + 0.2 * u; S.cutoff = 1500; S.drone = 0.8;
    // ficta cito in naturam suam recidunt: as sete se juntam um instante e voltam a pó
    // em repouso: um ciclo lento de onze segundos; rolando adiante, o ciclo se desfaz
    const ph = (time / 11) % 1, feign = 0.3 + 0.55 * ss(0.05, 0.4, ph) * (1 - ss(0.62, 0.95, ph)) * (1 - ss(0, 0.45, u));
    for (let j = 0; j < 7; j++) S.F[j] = Math.max(S.F[j], feign);
    S.fov = mix(56, 38, ss(0.45, 1, u));
  } else if (id.startsWith('zone')) {
    const z = BEATS[k].zone;
    if (z < 6) {
      const a = ZONE_RING[z], b = ZONE_RING[z + 1];
      const pa = frameP(a), pb = frameP(b), p = {};
      for (const key in FDEF) p[key] = mix(pa[key], pb[key], u);
      const f = frameAt(mix(TH(a), TH(b), u), p); S.pos = f.pos; S.look = f.look;
    } else {
      const e = station(0);
      // um arco só, subindo por cima da máscara até a vista do alto. Antes passava pelo centro do anel
      // e voltava: a câmera mergulhava, quase parava e invertia (a "travada" antes do icosaedro)
      S.pos = arcAt(e.pos, e.pos.clone().add(V(0, 4, 0.5)), P_CIRCLE.pos.clone().add(V(0, -1, -4.5)), P_CIRCLE.pos, u); S.look = vmix(e.look, P_CIRCLE.look, ss(0.1, 0.8, u));
      S.ringBoost = 1 + 0.9 * u; S.aper = mix(0.022, 0.009, u);
      // a órbita lenta do círculo entra aos poucos: ligada de uma vez, a câmera saltava de lado na chegada
      S.orbit = ss(0.3, 1, u);
      // o som do círculo também já vem chegando (antes mudava num degrau ao cruzar a fronteira)
      S.send = mix(0.4, 0.8, ss(0.3, 1, u)); S.wet = mix(0.55, 0.75, ss(0.3, 1, u)); S.deep = 0.3 * ss(0.3, 1, u);
    }
    inn(1); S.floorA = 0.7 + 0.3 * (z === 6 ? u : 0); S.icoA = z === 6 ? ss(0.68, 1, u) : 0; S.cutoff = 1600 + (z === 6 ? u * 3000 : 0); S.drone = z === 6 ? mix(0.75, 0.55, ss(0.3, 1, u)) : 0.75;
  } else if (id === 'circle') {
    S.pos = cr([P_CIRCLE.pos, V(0, 9, 13.5), V(0, 5.5, 11.5), P_DIS.pos], u); S.look = vmix(P_CIRCLE.look, P_DIS.look, ss(0.2, 0.9, u));
    inn(1); S.ringBoost = 1.9; S.aper = 0.009; S.floorA = 1 - ss(0.5, 1, u) * 0.85; S.icoA = 1 - ss(0.45, 0.85, u); S.bloom = mix(0.3, 0.6, ss(0.2, 0.8, u));
    for (let j = 0; j < 7; j++) { const ring = ZONE_RING[j], a0 = 0.08 + j * 0.085; S.Dz[ring] = ss(a0, a0 + 0.3, u); }
    S.cutoff = 4600; S.drone = 0.55; S.orbit = 1 - u; S.send = 0.8 + 0.2 * u; S.wet = 0.75; S.deep = 0.3 + 0.55 * u;
  } else if (id === 'dissolve') {
    S.pos = P_DIS.pos.clone(); S.look = P_DIS.look.clone();
    inn(1); S.ringBoost = 1.9; S.aper = 0.009; S.floorA = 0.15 * (1 - u); S.bloom = 0.6;
    for (let j = 0; j < 7; j++) S.Dz[ZONE_RING[j]] = 1;
    // o anel se apaga e fica o breu, sem grão e quase sem som (só a cauda dos sinos); então o corte seco para o ouroboros.
    // em tempo corrido (t, não u): o breu dura o mesmo em qualquer ponto da passagem
    const dark = ss(0.1, 0.3, t), cut = t > 0.62 ? 1 : 0;
    S.wP = 1 - cut; S.wE = cut; S.fade = cut ? 1 : 1 - dark; S.flash = cut * Math.exp(-(t - 0.62) * 24) * 0.9;
    S.montage = cut; S.lift = 0.1; S.cutoff = 6000 + 12000 * cut; S.drone = 0.4 * (1 - cut) * (1 - dark); S.music = cut ? 0.85 : 0.85 * (1 - 0.88 * dark);
    S.send = cut ? 0.5 : 0.95; S.wet = 0.8; S.deep = cut ? 0.25 : 0.95;
  } else if (id === 'ouroboros') {
    S.wP = 0; S.wE = 1; S.montage = 1 - ss(0.25, 0.4, u); S.lift = 0.1 + 0.12 * ss(0.5, 1, u);
    // a montagem para; o buril corta a serpente na chapa limpa, da cabeça à cauda; depois o olho
    S.burin = ss(0.36, 0.72, u); S.eye = ss(0.6, 0.85, u); S.reveal = ss(0.62, 0.98, u); S.open = ss(0.8, 1, u);
    // aberto o olho, a serpente afunda na chapa e o olho cresce no lugar dela
    S.pk = 1 - ss(0.76, 0.97, u); S.esz = ss(0.74, 1, u);
    // ἡλιοειδής: só com o olho aberto de todo a íris vira sol; é o único brilho forte desde o anel
    S.sun = ss(0.88, 1, u); S.bloom = 0.42 + 0.33 * S.sun;
    S.cutoff = mix(18000, 3600, ss(0.3, 0.9, u)); S.wet = mix(0.55, 0.8, u); S.drone = 0.3 * u; S.send = mix(0.5, 0.9, u); S.deep = 0.2 + 0.15 * u;
  } else if (id === 'eye') {
    S.wP = 0; S.wE = 1; S.eye = 1; S.reveal = 1; S.open = 1; S.pk = 0; S.esz = 1; S.sun = 1; S.bloom = 0.75 - 0.3 * ss(0.5, 1, u);
    S.zoom = ss(0.15, 1, u); S.warm = ss(0.3, 1, u); S.lift = 0.22;
    S.holeW = ss(0.55, 0.8, u); S.plate = -0.999; S.room = 0.3 * ss(0.6, 1, u); S.cutoff = mix(3600, 1200, u); S.wet = 0.9; S.drone = 0.5; S.send = 0.9 + 0.3 * u; S.deep = 0.35 + 0.55 * S.zoom;
  } else if (id === 'pupil' || id.startsWith('plate')) {
    S.wP = 0; S.wE = 0; S.wC = 1; S.plate = id === 'pupil' ? -0.999 + u : BEATS[k].plate + (id === 'plate8' ? t : u); // o fim anda em tempo corrido
    S.cutoff = id === 'pupil' ? mix(1200, 18000, u) : 18000; S.wet = 0.65; S.drone = id === 'pupil' ? 0.5 * (1 - u) : 0; S.send = id === 'pupil' ? mix(1.2, 0.55, u) : 0.5 + 0.25 * Math.sin(Math.PI * u);
    S.lux = 0; S.deep = id === 'pupil' ? mix(0.9, 0.3, u) : 0.3; S.cutoff = id === 'pupil' ? S.cutoff : 9000; S.drone = id === 'pupil' ? S.drone : 0.35;
    // no corredor a música toca na sala ao lado, com a porta entreaberta
    S.room = 0.3; S.bloom = 0.45; // a porta mais aberta: com 0.55 a música ficava abafada demais
    if (id === 'plate8') {
      // o fim do corredor: as luzes morrem, olha-se para cima, e a luz do alto cresce até cegar.
      // a música sai da sala ao lado e vem inteira, aberta, com o abismo do reverb; o clímax é o branco
      const k = skyline(t), open = ss(0.46, 0.84, t), peak = ss(0.64, 0.9, t);
      S.room = 0.3 * (1 - open); S.cutoff = mix(9000, 18000, ss(0.5, 0.86, t)); S.deep = mix(0.3, 0.75, peak); S.send = mix(0.5, 0.85, peak);
      S.music = 0.85 + 0.45 * peak; S.drone = 0.35 * (1 - k.dark) + 0.7 * ss(0.4, 0.66, t) * (1 - peak);
      S.flash = k.flash; S.fade = k.fade; S.bloom = mix(0.45, 0.9, peak);
    }
  } else if (id === 'larva') {
    const n = narrow();
    const a = n ? { pos: V(0, -1.7, HZ + 11.5), look: V(0, -1.7, HZ) } : { pos: V(1.75, 0.15, HZ + 8.4), look: V(1.75, 0.15, HZ) };
    const b = n ? { pos: V(0, -1.5, HZ + 12.5), look: V(0, -1.5, HZ) } : { pos: V(1.5, 0.3, HZ + 9.8), look: V(1.5, 0.35, HZ) };
    S.pos = vmix(a.pos, b.pos, u); S.look = vmix(a.look, b.look, u);
    // o branco do clímax não corta: assenta devagar, e a máscara de ouro aparece por dentro dele
    const wh = 1 - ss(0, 0.62, t); S.flash = 1.4 * wh * wh;
    S.A7 = 1; S.F7 = 1; S.gold = 1; S.heroCol = 0; S.bloom = 0.6; S.cutoff = 1400; S.drone = 0.4; S.wet = 0.8; S.dustA = 0.35; S.send = 0.85; S.deep = mix(0.7, 0.45, u);
  } else if (id === 'prodeo') {
    const b = narrow() ? { pos: V(0, -1.5, HZ + 12.5), look: V(0, -1.5, HZ) } : { pos: V(1.5, 0.3, HZ + 9.8), look: V(1.5, 0.35, HZ) };
    S.pos = vmix(b.pos, V(0, 0.6, HZ + 14), ease2(ss(0, 1, u))); S.look = vmix(b.look, V(0, 0.45, HZ), ss(0, 0.7, u));
    S.A7 = 1 - ss(0.3, 0.8, u); S.F7 = 1 - ss(0.04, 0.55, u) * 0.95; S.gold = 1; S.heroCol = 0; S.bloom = 0.6; S.cutoff = mix(1400, 600, u); S.music = 0.85 * (1 - ss(0.5, 1, u) * 0.6); S.dustA = 0.35 * (1 - u); S.send = 1.2; S.deep = mix(0.45, 0.75, u);
  } else {
    // colofão; adiante dele, a volta: a câmera reencontra o primeiro quadro e a máscara
    // se refaz da poeira até virar de novo a fotografia. Em s = LAST + 1 tudo é igual a s = 0
    const h = P_HERO(), m = ease2(ss(0.12, 1, u));
    S.pos = vmix(V(0, 0.6, HZ + 14), h.pos, m); S.look = vmix(V(0, 0.45, HZ), h.look, ss(0.12, 0.9, u));
    S.A7 = ss(0.05, 0.4, u); S.F7 = ss(0.12, 0.62, u); S.dis = 1 - ss(0.6, 0.99, u);
    S.gold = 1 - ss(0.25, 0.75, u); S.heroCol = ss(0.25, 0.75, u);
    S.cutoff = mix(600, 2200, ss(0.1, 0.9, u)); S.music = mix(0.3, 0.85, ss(0.05, 0.8, u)); S.dustA = 0.6 * ss(0.3, 1, u); S.deep = 0.7 * (1 - ss(0.3, 1, u));
  }
  return S;
}
// larva: o herói precisa se formar a partir da poeira, vindo do branco
function heroForm(s) { const k = IDX.larva; if (s < k - 0.5 || s > k + 0.5) return 1; return ss(k - 0.35, k - 0.02, s); }

// ---------- entrada ----------
const ptr = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, push: 0, last: 0, speed: 0 };
addEventListener('pointermove', (e) => {
  ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = -((e.clientY / innerHeight) * 2 - 1); ptr.last = performance.now();
});
addEventListener('pointerdown', (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = -((e.clientY / innerHeight) * 2 - 1); ptr.last = performance.now(); });
document.addEventListener('pointerleave', () => { ptr.last = 0; });

// ---------- direção ----------
// nada de scroll arrastado: cada gesto pede a cena seguinte, e a passagem toca no seu tempo.
// a inércia do trackpad continua mandando eventos depois do gesto; enquanto não houver
// um silêncio de 180 ms, é o mesmo gesto e não conta de novo.
const LAST = BEATS.length - 1;
const dir = { s: 0, target: 0, live: false, lastWheel: 0, acc: 0, armed: true, veil: false };
const segDur = (k) => { const b = BEATS[Math.min(LAST, k)]; return b.dur ?? 0.8 + b.len * 1.05; };
function step(d) {
  if (!dir.live || dir.veil) return;
  if (d > 0 && dir.s > LAST - 1e-4) { dir.target = LAST + 1; return; } // o fim continua no começo
  const base = d > 0 ? Math.max(dir.target, Math.floor(dir.s + 1e-4)) : Math.min(dir.target, Math.ceil(dir.s - 1e-4));
  // no máximo uma cena à frente de onde se está
  dir.target = clamp(base + d, Math.max(0, Math.ceil(dir.s - 1e-4) - 1), Math.min(LAST, Math.floor(dir.s + 1e-4) + 2));
  dir.target = clamp(dir.target, 0, LAST);
}
const veilEl = document.getElementById('veil');
function jump(k) {
  if (!dir.live || dir.veil) return;
  k = clamp(k, 0, LAST); if (Math.abs(k - dir.s) < 1.01) { dir.target = k; return; }
  dir.veil = true; veilEl.classList.add('on');
  setTimeout(() => { dir.s = dir.target = k; arrived = -1; if (k === 0) sound.restart(); setTimeout(() => { veilEl.classList.remove('on'); dir.veil = false; }, 250); }, 900);
}
const inColophon = (e, dy) => { const c = document.getElementById('colophon'); if (!c.classList.contains('on') || !c.contains(e.target)) return false; return dy > 0 ? c.scrollTop + c.clientHeight < c.scrollHeight - 2 : c.scrollTop > 2; };
addEventListener('wheel', (e) => {
  if (!dir.live || aboutOpen) return;
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1);
  if (inColophon(e, dy)) return;
  e.preventDefault();
  const now = performance.now();
  if (now - dir.lastWheel > 180) { dir.acc = 0; dir.armed = true; }
  dir.lastWheel = now;
  if (!dir.armed) return;
  dir.acc += dy;
  if (Math.abs(dir.acc) > 24) { step(Math.sign(dir.acc)); dir.armed = false; dir.acc = 0; }
}, { passive: false });
let touchY = null;
addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', (e) => { if (dir.live && !aboutOpen && !inColophon(e, touchY - e.touches[0].clientY)) e.preventDefault(); }, { passive: false });
addEventListener('touchend', (e) => {
  if (touchY == null || !dir.live || aboutOpen) return; const dy = touchY - e.changedTouches[0].clientY; touchY = null;
  if (Math.abs(dy) > 36 && !inColophon(e, dy)) step(Math.sign(dy));
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && aboutOpen) { setAbout(false); return; }
  if (e.target.closest?.('a, button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === 'f' || e.key === 'F') { toggleFS(); return; }
  if ((e.key === 'm' || e.key === 'M') && dir.live) { sndBtn.click(); return; }
  if (!dir.live || aboutOpen) return;
  if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); if (!e.repeat) step(1); }
  if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); if (!e.repeat) step(-1); }
  if (e.key === 'Home') jump(0);
  if (e.key === 'End') jump(LAST);
});
navBtns.forEach((b) => b.addEventListener('click', () => { const ch = +b.dataset.ch; jump(BEATS.findIndex((x) => x.ch === ch)); }));
document.getElementById('again')?.addEventListener('click', () => { if (dir.s > LAST - 1e-3) { if (dir.live && !dir.veil) dir.target = LAST + 1; } else jump(0); });
let lastInput = performance.now(), looped = false, restarted = false;
for (const ev of ['wheel', 'keydown', 'pointerdown', 'touchstart', 'pointermove']) addEventListener(ev, () => { lastInput = performance.now(); }, { passive: true });
if (import.meta.env.DEV) { window.__dir = dir; window.__gal = gallery; window.__perf = perf; window.__camP = camP; }
function advance(dt) {
  if (dir.s === dir.target) {
    // parado no colofão por muito tempo, a peça recomeça sozinha
    if (dir.live && !dir.veil && dir.s === LAST && performance.now() - lastInput > 45000) dir.target = LAST + 1;
    return;
  }
  if (dir.target > dir.s) {
    const ahead = dir.target - dir.s > 1.001 ? 1.7 : 1; // pediu a próxima no meio da passagem: apressa
    dir.s = Math.min(dir.target, dir.s + dt * ahead / segDur(Math.floor(dir.s)));
    if (dir.s > LAST + 0.1 && !restarted) { restarted = true; sound.restart(); }
    if (dir.s >= LAST + 1) { dir.s = dir.target = 0; arrived = -1; looped = true; restarted = false; }
  } else {
    dir.s = Math.max(dir.target, dir.s - dt * 1.8 / segDur(Math.ceil(dir.s) - 1)); // voltar é mais rápido
  }
}
const sndBtn = document.getElementById('snd');
sndBtn.addEventListener('click', () => {
  if (!sound.ctx) { sound.init(`${import.meta.env.BASE_URL}audio/contemplation.mp3`); sound.start(); sndBtn.setAttribute('aria-pressed', 'true'); return; }
  const on = sndBtn.getAttribute('aria-pressed') !== 'true'; sndBtn.setAttribute('aria-pressed', String(on)); sound.mute(!on);
});

let hiddenMute = false;
document.addEventListener('visibilitychange', () => {
  if (!sound.ctx) return;
  if (document.hidden) {
    if (sound.on) { hiddenMute = true; sound.mute(true); setTimeout(() => { if (document.hidden) sound.ctx.suspend(); }, 1300); }
  } else if (hiddenMute) { hiddenMute = false; sound.ctx.resume().then(() => sound.mute(false)); }
});

// toque: as instruções falam de dedo, não de cursor
if (matchMedia('(pointer: coarse)').matches) {
  document.querySelector('.gate-note').textContent = 'Com fones de ouvido. Toque nas máscaras; deslize para seguir.';
  document.getElementById('hint').textContent = 'deslize para atravessar o olho';
  document.querySelector('#about .keys').textContent = 'Deslize para cima para seguir, para baixo para voltar.';
}

// ---------- tela cheia, sobre, cantos que somem ----------
const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
function toggleFS() {
  if (!fsOK) return;
  if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else { const r = (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement); r?.catch?.(() => {}); }
}
const fsBtns = [document.getElementById('fs'), document.getElementById('in-fs')];
const syncFS = () => { const on = !!fsEl(); fsBtns.forEach((b) => b.setAttribute('aria-pressed', String(on))); fsBtns[0].textContent = on ? 'Janela' : 'Tela cheia'; };
fsBtns.forEach((b) => { if (!fsOK) b.hidden = true; b.addEventListener('click', toggleFS); });
document.addEventListener('fullscreenchange', syncFS); document.addEventListener('webkitfullscreenchange', syncFS);

let aboutOpen = false, aboutRet = null, aboutKey = false;
const aboutEl = document.getElementById('about');
{ const col = document.getElementById('colophon'), chs = CHAPTERS.map((c) => `<li><b>${c.n}</b>${c.name}</li>`).join('');
  col.querySelector('.chs').innerHTML = aboutEl.querySelector('.chs').innerHTML = chs;
  for (const k of ['.lede', '.cols']) aboutEl.querySelector(k).innerHTML = col.querySelector(k).innerHTML; }
function setAbout(on) {
  if (on === aboutOpen) return; aboutOpen = on; document.body.classList.toggle('about', on);
  if (on) { aboutRet = document.activeElement; aboutEl.scrollTop = 0; aboutEl.focus({ preventScroll: true }); } else if (aboutKey) aboutRet?.focus?.({ preventScroll: true }); else document.activeElement?.blur?.();
}
document.getElementById('about-b').addEventListener('click', (e) => { aboutKey = e.detail === 0; setAbout(!aboutOpen); });
document.getElementById('about-x').addEventListener('click', () => setAbout(false));
aboutEl.addEventListener('click', (e) => { if (e.target === aboutEl) setAbout(false); });

// o índice e o canto aparecem só quando o cursor chega perto (ou um toque na tela)
const wake = { nav: 0, ctl: 0 };
addEventListener('pointermove', (e) => {
  const now = performance.now();
  if (e.clientX > innerWidth - 150) wake.nav = now + 1400;
  if (e.clientX > innerWidth - 380 && e.clientY > innerHeight - 130) wake.ctl = now + 1600;
});
addEventListener('touchstart', () => { wake.ctl = wake.nav = performance.now() + 3200; }, { passive: true });

// ---------- laço ----------
let larvaT = 0, capRect = null, progV = -1, time = 0, last = 0, sNow = 0, sPrev = 0, vel = 0, arrived = -1, mt = -1, cutIdx = -1, dissolveFired = new Set(), lastCapK = -2;
const ico = { yaw: 0.6 };
const ray = new THREE.Raycaster(); const prevW = V(); const lightP = V();
const settle = { k: -1, t: 0 };
let lastF = 0;
function frame(now) {
  requestAnimationFrame(frame); if (import.meta.env.DEV) window.__f = (window.__f || 0) + 1;
  if (lastF) adapt((now - lastF) / 1000); lastF = now;
  render(now);
}
function render(now) {
  const dt = Math.min(0.05, (now - (last || now)) / 1000) || 0.016; last = now;
  if (!reduce) time += dt;
  advance(dt);
  sNow = dir.s;
  vel = mix(vel, Math.abs(sNow - sPrev) / dt, 0.15); sPrev = sNow;
  const S = stateAt(sNow);
  const s = sNow;
  // larva: parado ali, o branco do clímax assenta sozinho (antes só saía rolando adiante, e a legenda ficava branca no branco)
  { const k = IDX.larva; if (s > k - 0.02 && s < k + 1) larvaT += dt; else if (s < k - 0.5) larvaT = 0;
    if (Math.floor(s) === k) S.flash *= 1 - ss(0.3, 5, larvaT); }
  // ponteiro suavizado
  const kk = 1 - Math.exp(-dt * 4);
  ptr.sx += (ptr.x - ptr.sx) * kk; ptr.sy += (ptr.y - ptr.sy) * kk;
  const alive = now - ptr.last < 2500 ? 1 : 0;
  ptr.push = mix(ptr.push, alive, 1 - Math.exp(-dt * 3));
  const mvx = (ptr.x - ptr.px) / dt, mvy = (ptr.y - ptr.py) / dt; ptr.px = ptr.x; ptr.py = ptr.y;
  const sp = Math.min(6, Math.hypot(mvx, mvy));
  ptr.speed = sp > ptr.speed ? mix(ptr.speed, sp, 0.35) : ptr.speed * Math.exp(-dt * 2.2);

  // ----- camada de partículas -----
  if (S.wP > 0) {
    let pos = S.pos.clone(), look = S.look.clone();
    if (S.orbit > 0 && !reduce) { const a = Math.sin(time * 0.05) * 0.35 * S.orbit; const c = Math.cos(a), sn = Math.sin(a); const rot = (v) => V(v.x * c + v.z * sn, v.y, -v.x * sn + v.z * c); pos = rot(pos); }
    const fwd = look.clone().sub(pos).normalize(), rt = fwd.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fwd);
    pos.add(rt.multiplyScalar(ptr.sx * 0.12)).add(up.multiplyScalar(ptr.sy * 0.08));
    camP.position.copy(pos); camP.lookAt(look); camP.fov = S.fov * (narrow() ? 1.3 : 1); camP.updateProjectionMatrix();
    const focus = pos.distanceTo(look);
    // matrizes das máscaras
    const M = particles.M;
    RING.forEach((m, i) => { const t = TH(i); M[i].compose(V(Math.sin(t) * R, 0, Math.cos(t) * R), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(-Math.sin(t), -Math.cos(t)), 0)), V(1, 1, 1)); });
    const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-ptr.sy * 0.08 * S.A7, ptr.sx * 0.14 * S.A7, 0));
    M[7].compose(V(0, 0, HZ), hq, V(KH, KH, KH));
    M[8].identity(); M[9].makeRotationY(time * 0.01);
    if (hero) { hero.quaternion.copy(hq); hero.visible = S.dis < 0.999; hero.material.uniforms.dis.value = S.dis; hero.material.uniforms.camPos.value.copy(pos);
      lightP.set(ptr.sx * 4 + Math.sin(time * 0.3) * 0.6, ptr.sy * 3 + 1, HZ + 6); hero.material.uniforms.light.value.copy(lightP); }
    for (let i = 0; i < 7; i++) { particles.F[i] = S.F[i]; particles.Dz[i] = S.Dz[i]; particles.A[i] = S.A[i] * S.ringBoost; particles.C[i].set(...RING[i].tint); particles.K[i] = 26; }
    particles.F[7] = Math.min(S.F7, heroForm(s)); particles.A[7] = S.A7 * ss(0.02, 0.6, S.dis); particles.C[7].set(1.5, 1.52, 1.62); particles.K[7] = 30;
    particles.F[8] = 1; particles.A[8] = S.floorA; particles.C[8].set(2.1, 0.32, 0.2); particles.K[8] = 10;
    // o icosaedro gira devagar sobre o centro do chão, num eixo inclinado
    // girar sem parar era protetor de tela: fica quase parado
    ico.yaw += 0.008 * dt;
    M[10].compose(V(0, 0.5, 2.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.36, ico.yaw, 0.18)), V(1, 1, 1));
    // cinábrio, não neon: pigmento abaixo do limiar do brilho, que só acende onde a lanterna bate
    particles.F[10] = 1; particles.A[10] = S.icoA * 2.6; particles.C[10].set(1.55, 0.3, 0.17); particles.K[10] = 10;
    particles.F[9] = 1; particles.A[9] = S.dustA; particles.C[9].set(1.1, 1.12, 1.25); particles.K[9] = 2;
    const u = particles.vVel.material.uniforms;
    u.ringC.value.copy(RINGC); u.ringR.value = 2.15;
    // raio do cursor
    ray.setFromCamera(new THREE.Vector2(ptr.x, ptr.y), camP);
    u.rayO.value.copy(ray.ray.origin); u.rayD.value.copy(ray.ray.direction);
    const wpt = ray.ray.origin.clone().add(ray.ray.direction.clone().multiplyScalar(focus));
    const cv = wpt.clone().sub(prevW).divideScalar(dt); prevW.copy(wpt);
    if (cv.length() > 30) cv.setLength(30);
    u.cvel.value.copy(cv); u.push.value = ptr.push * (0.18 + 0.82 * Math.min(1, ptr.speed / 1.2)) * (reduce ? 0 : 1);
    particles.step(dt, time);
    const mu = particles.mat.uniforms;
    // lanterna: acompanha quem olha, um pouco acima, e segue o cursor; respira devagar
    { const f = look.clone().sub(pos).normalize(), r = f.clone().cross(V(0, 1, 0)).normalize(), up2 = r.clone().cross(f);
      mu.lamp.value.copy(pos).add(r.multiplyScalar(-1.9 + ptr.sx * 3.2 + Math.sin(time * 0.23) * 0.9)).add(up2.multiplyScalar(2.1 + ptr.sy * 2.2 + Math.sin(time * 0.17) * 0.35)).add(f.multiplyScalar(1.2));
      mu.camW.value.copy(pos); }
    mu.px.value = (dpr * H) / 800; mu.focus.value = focus; mu.aper.value = S.aper; mu.resY.value = H * dpr; mu.gold.value = S.gold; mu.heroCol.value = S.heroCol;
    renderer.setRenderTarget(rtP); renderer.setClearColor(0x000000, 1); renderer.clear();
    renderer.render(sceneP, camP);
  }

  // ----- emblema -----
  if (S.wE > 0 || S.holeW > 0) {
    const u = emblem.mat.uniforms;
    let mat = S.mat;
    if (S.montage > 0.5) {
      // cada plano tem o seu tempo, como numa edição; dentro dele a câmera empurra devagar
      if (mt < 0 || time - mt > CUTS[Math.max(0, cutIdx)][5]) {
        mt = time; cutIdx = (cutIdx + 1) % CUTS.length; sound.cut(CUTS[cutIdx][5] > 0.55 ? 1 : 0.6);
        const c = CUTS[cutIdx]; u.eI.value = 1; u.cell.value = c[0];
        u.tiltC.value.set((Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.12);
        u.sweep.value = -2.2 + Math.random() * 0.6;
      }
      const c = CUTS[cutIdx], q = clamp((time - mt) / c[5]);
      u.crop.value.set(c[1], c[2], c[3] * (1 - 0.07 * q), c[4]);
      u.sweep.value += dt * 5.5;
      mat = cutIdx % 7; showMetal(cutIdx % 7); u.burin.value = 1;
    } else { showMetal(-1); u.tiltC.value.multiplyScalar(Math.exp(-dt * 2.5)); u.eI.value = 0; u.crop.value.set(...SETTLE); u.burin.value = S.burin; mt = -1; }
    u.pk.value = S.montage > 0.5 ? 1 : S.pk; u.ES.value = 0.76 + 0.24 * S.esz;
    u.lift.value = S.lift;
    u.time.value = time; u.mat.value = mat; u.eye.value = S.eye; u.open.value = S.open; u.pulse.value = S.zoom < 0.05 ? pulse(time) : 0;
    u.zoom.value = S.zoom; u.reveal.value = S.reveal; u.warm.value = S.warm; u.alpha.value = 1; u.sun.value = S.sun;
    u.mouse.value.set(ptr.sx, ptr.sy);
    if (!capRect) { const el = document.querySelector('.cap.cartouche'); capRect = el ? el.getBoundingClientRect() : { left: 0, right: 0, top: 0, bottom: 0 }; }
    { const r = capRect; u.cart.value.set(r.left / W, 1 - r.bottom / H, r.right / W, 1 - r.top / H); }
    renderer.setRenderTarget(rtE); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(emblem.scene, emblem.cam);
  }

  if (S.wE <= 0) showMetal(-1);
  // ----- pintura -----
  if (S.wC > 0 || S.holeW > 0) {
    const pf = S.plate < -1 ? -1 : S.plate;
    const pc = gallery.pose(pf, narrow());
    const gc = gallery.cam, par = pf < 0 ? Math.min(1, pf + 1) : 1;
    // a cabeça segue um pouco o cursor e respira; sem isso a câmera vira trilho
    const look = pc.look.clone().sub(pc.pos);
    const side = V(-look.z, 0, look.x).normalize();
    look.add(side.multiplyScalar(ptr.sx * 0.45 * par)).add(V(0, ptr.sy * 0.3 * par + Math.sin(time * 0.31) * 0.02, 0));
    gc.position.copy(pc.pos).add(V(Math.sin(time * 0.13) * 0.02, Math.sin(time * 0.37) * 0.008, 0));
    gc.lookAt(gc.position.clone().add(look)); gc.fov = pc.fov; gc.updateProjectionMatrix();
    gallery.update(time, dt, pf, pc.focus);
    if (gallery.fired) gallery.fired = 0; // a luz que falha pisca em silêncio: o zumbido soava como interferência
    // o fim do corredor: um golpe quando a última luz morre, o fôlego que sobe com a luz, e o clímax no branco
    if (pc.t >= 0) {
      const cue = (i, at, fn) => { if (pc.t > at && !skyCue[i]) { skyCue[i] = true; if (sound.on) fn(); } };
      // a virada: um golpe grave quando os rostos entram no quadro
      cue(3, 0.19, () => { sound.strike(-29, 0.9); sound.strike(-41, 0.7, 0.02); });
      cue(0, 0.5, () => { sound.strike(-41, 0.9); sound.strike(-29, 0.5, 0.03); });
      cue(1, 0.62, () => sound.swell(6.5, 4200));
      cue(2, 0.885, () => { sound.strike(-29, 1.1); sound.strike(-41, 1, 0.01); sound.chord([-12, -5, 0, 4, 7, 12, 16], 1.15); });
    } else skyCue.fill(false);
    gallery.dustMat.uniforms.px.value = (dpr * H) / 800;
    renderer.setRenderTarget(rtC); renderer.setClearColor(0x020202, 1); renderer.clear();
    renderer.render(gallery.scene, gc);
  }

  // ----- composição -----
  const cu = compMat.uniforms;
  cu.tP.value = rtP.texture; cu.tE.value = rtE.texture; cu.tC.value = rtC.texture;
  cu.wP.value = S.wP; cu.wE.value = S.wE; cu.wC.value = S.wC; cu.holeW.value = S.holeW; cu.flash.value = S.flash; cu.fade.value = S.fade;
  pass(compMat, rtF);
  brightMat.uniforms.t.value = rtF.texture; brightMat.uniforms.th.value = S.lux ? 0.72 : 0.45; pass(brightMat, rtB1);
  for (let i = 0; i < 3; i++) {
    blurMat.uniforms.t.value = rtB1.texture; blurMat.uniforms.d.value.set((1 + i) / rtB1.width, 0); pass(blurMat, rtB2);
    blurMat.uniforms.t.value = rtB2.texture; blurMat.uniforms.d.value.set(0, (1 + i) / rtB1.height); pass(blurMat, rtB1);
  }
  const ou = outMat.uniforms;
  ou.t.value = rtF.texture; ou.b.value = rtB1.texture; ou.time.value = time;
  ou.bloom.value = S.lux ? 0.35 : S.bloom; ou.vig.value = S.lux ? 0.35 : 0.6; ou.grain.value = (S.lux ? 0.035 : 0.055) * Math.min(1, S.fade * 3 + S.flash); ou.warmth.value = S.lux ? 1 : 0;
  pass(outMat, null);

  // ----- legendas, índice, som -----
  const near = Math.round(s), dist = Math.abs(s - near);
  let capK = dist < 0.16 ? near : -1;
  if (capK === IDX.larva && larvaT < 2.6) capK = -1; // busquei a mim mesmo: quando a máscara já se vê
  if (capK !== lastCapK) {
    capEls.forEach((el) => { const on = +el.dataset.k === capK; el.classList.toggle('on', on); el.setAttribute('aria-hidden', String(!on)); });
    lastCapK = capK;
    const el = capEls.find((e) => +e.dataset.k === capK);
    if (el) srEl.textContent = [...el.querySelectorAll('.la, .pt, .src')].map((x) => x.textContent.trim()).join(' — ');
  }
  document.body.classList.toggle('lux', S.lux > 0.5 || (S.holeW > 0.9));
  const ch = BEATS[Math.min(BEATS.length - 1, Math.round(s))].ch;
  navBtns.forEach((b, i) => b.classList.toggle('on', i === ch));
  { const v = Math.round(Math.min(1, s / LAST) * 2000); if (v !== progV) { progV = v; prog.style.transform = `scaleX(${v / 2000})`; } }
  document.getElementById('hint').classList.toggle('off', s > 0.15 || looped);
  const colOn = s > IDX.colophon - 0.18 && s < IDX.colophon + 0.12;
  document.getElementById('colophon').classList.toggle('on', colOn);
  { const n = performance.now(); document.body.classList.toggle('wake-nav', n < wake.nav); document.body.classList.toggle('wake-ctl', n < wake.ctl || colOn || aboutOpen); }
  if (sound.on) {
    sound.tick(); // sem percussão nem os plins do cursor: soavam como enfeite
    sound.set({ cutoff: S.cutoff, music: S.music, drone: S.drone * 0.25, wet: S.wet, send: S.send, deep: S.deep, room: S.room, wind: Math.min(1, vel * 0.9) * (1 - S.wC) }); // no corredor, sem vento: era o chiado entre os quadros
    if (dist < 0.04 && near !== arrived && near <= LAST) { arrived = near; onArrive(near); }
    if (dist > 0.3) arrived = -1;
    // dissolução: um sino por máscara
    if (BEATS[Math.floor(s)].id === 'circle') {
      for (let j = 0; j < 7; j++) if (S.Dz[ZONE_RING[j]] > 0.02 && !dissolveFired.has(j)) { dissolveFired.add(j); sound.bell([12, 10, 7, 5, 3, 0, -2][j], 0.7); }
    } else if (s < IDX.circle) dissolveFired.clear();
  }
}
let strikeN = 0; const skyCue = [false, false, false, false];
function onArrive(k) {
  const b = BEATS[k];
  if (b.id.startsWith('zone')) { sound.strike(strikeN++ % 2 ? -16 : -17, 0.9); sound.strike(strikeN % 2 ? -28 : -29, 0.5, 0.01); }
  else if (b.id === 'seneca' || b.id === 'boethius') sound.strike(-17, 0.8);
  else if (b.id === 'circle') { sound.strike(-29, 1); sound.chord([-21, -14, -9, -5]); }
  else if (b.id === 'eye') { sound.swell(2.5, 2400); sound.bell(7, 0.5, 2.4); }
  else if (b.id === 'pupil') sound.chord([-12, -5, 0, 3]);
  else if (b.id.startsWith('plate')) { const i = b.plate, sc = [0, 3, 7, 10, 12, 15, 19, 22]; if (i < 8) sound.chord([sc[i] - 12, sc[i] - 5], 1.5); }
  else if (b.id === 'larva') sound.strike(-29, 1);
  else if (b.id === 'prodeo') sound.bell(-5, 0.6);
}
// o olho não pisca (é gravura: a pálpebra arrastaria o traço); de tempos em tempos a pupila se fecha, como diante de luz, e volta devagar
function pulse(t) { const p = t % 9.1; return p < 0.18 ? p / 0.18 : Math.exp(-(p - 0.18) * 1.6); }
const metalEl = document.getElementById('metal');
let lastMetal = -2;
const METALS = [...RING.map((m) => `${m.g}︎ ${m.metal}`), 'Opus'];
function showMetal(i) { if (i === lastMetal) return; lastMetal = i; metalEl.textContent = i >= 0 ? METALS[i] : ''; metalEl.classList.toggle('on', i >= 0); }

// ---------- pré-aquecimento ----------
// a primeira vez que cada cena aparece, a GPU compila os shaders e sobe as texturas: era a travada
// na entrada da montagem, no olho e no corredor. Faz-se tudo aqui, atrás da tela de entrada
// Em fatias, com um respiro entre elas: feito de uma vez, era um bloco de segundos em que a entrada congelava
// e parecia travada (numa GPU que compila devagar, bem mais). on(f) recebe 0..1.
async function prewarm(on) {
  const tex = new Set(), add = (x) => { if (Array.isArray(x)) x.forEach(add); else if (x && x.isTexture) tex.add(x); };
  for (const sc of [sceneP, emblem.scene, gallery.scene]) sc.traverse((o) => {
    for (const m of [o.material].flat()) { if (!m) continue; Object.values(m.uniforms || {}).forEach((v) => add(v.value)); ['map', 'normalMap', 'roughnessMap'].forEach((k) => add(m[k])); }
  });
  const STATES = [5, 11.7, 12.6, 13.6, 14.4, 15.1, 15.45, 15.8, 16.4, 17.1, 18.5, 20.1, 22.5, 23.3, 23.6, 24.1, 26.5];
  const T = [...tex], TB = 4, n = 3 + Math.ceil(T.length / TB) + STATES.length; let d = 0;
  const step = async () => { on(++d / n); await breathe(); };
  // com KHR_parallel_shader_compile o driver compila em outra thread e a página segue viva
  for (const [sc, cam] of [[sceneP, camP], [emblem.scene, emblem.cam], [gallery.scene, gallery.cam]]) { try { await renderer.compileAsync(sc, cam); } catch (e) { /* compila no render */ } await step(); }
  for (let i = 0; i < T.length; i += TB) { T.slice(i, i + TB).forEach((t) => renderer.initTexture(t)); await step(); }
  const keep = { s: dir.s, t: dir.target, mt, cutIdx, time };
  for (const k of STATES) { dir.s = dir.target = k; render(performance.now()); await step(); }
  dir.s = keep.s; dir.target = keep.t; mt = keep.mt; cutIdx = keep.cutIdx; time = keep.time; arrived = -1; lastCapK = -2; last = 0; larvaT = 0;
  gallery.fired = 0; showMetal(-1); emblem.mat.uniforms.eI.value = 0;
}

// ---------- início ----------
// um respiro: deixa o navegador pintar a entrada entre um bloco de trabalho e outro (o setTimeout cobre a aba em segundo plano)
const breathe = () => new Promise((r) => { let d = 0; const go = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 80); });
async function boot() {
  const mark = buildMark(document.getElementById('mark'));
  // o carregamento é contado em duas partes: baixar e montar (até 0,72) e acender cada cena uma vez (o resto)
  const stEl = document.getElementById('gate-st'), stLab = stEl.querySelector('.l'), stPct = stEl.querySelector('.p');
  let shown = 0;
  const prog = (v, label) => { shown = Math.max(shown, v); mark.set(Math.min(0.995, shown)); stPct.textContent = Math.round(Math.min(0.99, shown) * 100) + '%'; if (label) stLab.textContent = label; };
  let done = 0; const total = 3 + PLATES.length;
  const tick = () => { done++; prog(0.08 + 0.64 * done / total); };
  prog(0.06, 'as máscaras');
  resize();
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 140); });
  document.fonts?.ready.then(() => { capRect = null; });
  try {
    await particles.load(breathe); tick(); prog(0, 'o rosto'); await breathe();
    await buildHero(particles.heroInfo); tick(); prog(0, 'o corredor e a gravura');
    sceneP.add(particles.points);
    await Promise.all([gallery.load(tick), emblem.load().then(tick)]);
  } catch (e) { document.getElementById('err').textContent = 'A cena não carregou: ' + e.message; document.body.classList.add('failed'); throw e; }
  prog(0.72, 'acendendo a sala'); await breathe();
  if (!(import.meta.env.DEV && /noprewarm/.test(location.search))) await prewarm((f) => prog(0.72 + 0.27 * f));
  // primeiro quadro: matrizes no lugar antes de semear
  const S0 = stateAt(0);
  RING.forEach((m, i) => { const t = TH(i); particles.M[i].compose(V(Math.sin(t) * R, 0, Math.cos(t) * R), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(-Math.sin(t), -Math.cos(t)), 0)), V(1, 1, 1)); });
  particles.M[7].compose(V(0, 0, HZ), new THREE.Quaternion(), V(KH, KH, KH));
  particles.seedPositions();
  mark.set(1);
  document.body.classList.add('ready');
  requestAnimationFrame(frame);
  const enter = async (withSound) => {
    document.body.classList.remove('gated');
    if (withSound) { sound.init(`${import.meta.env.BASE_URL}audio/contemplation.mp3`); await sound.start(); sndBtn.setAttribute('aria-pressed', 'true'); }
    dir.live = true; wake.ctl = wake.nav = performance.now() + 4500;
    const h = Number((location.hash.match(/s=([\d.]+)/) || [])[1]);
    if (h) dir.s = dir.target = clamp(h, 0, LAST);
  };
  document.getElementById('in-sound').addEventListener('click', () => enter(true));
  document.getElementById('in-quiet').addEventListener('click', () => enter(false));
  if (/[?&]auto/.test(location.search)) enter(false);
}
boot();
