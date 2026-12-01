import * as THREE from 'three';
import { PLATES, RING } from './content.js';
import { loadImage } from './particles.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Galeria: um corredor fechado à noite. As pranchas nas paredes, cada uma sob um foco quente;
// entre elas, sete máscaras planetárias na altura de um rosto, sob uma luz fria. Não há corpo:
// o breu é a capa. Ninguém foi modelado; o que se vê é só o que se veria.
// As figuras nunca se movem enquanto estão à vista: só mudam de lugar fora do quadro.
const CW = 2.6, SP = 3.4, PH = 1.9, EYE = 1.6, Z0 = -2.2;
const NP = PLATES.length, NF = RING.length;
const ZEND = Z0 - (NP - 2) * SP - 4.6;
const side = (i) => (i % 2 ? 1 : -1);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => t * t * (3 - 2 * t);
const mixA = (a, b, t) => a + (b - a) * t;

// o fim do corredor: vira-se, e as máscaras estão todas atrás, a um passo; as luzes morrem, o olhar sobe,
// e lá no alto, acima delas, no escuro, uma luz que cresce até cegar.
// t: 0..1 da passagem que sai da última prancha
export function skyline(t) {
  const grow = ss(0.64, 0.9, t);
  return { turn: ss(0.05, 0.25, t), dark: ss(0.36, 0.5, t), up: ss(0.44, 0.64, t), sky: ss(0.52, 0.64, t) * 0.1 + grow * grow * 1.5,
    flash: ss(0.88, 0.97, t) * 1.4, fade: 1 - ss(0.93, 1, t) };
}
const SKY_DIR = V(0, Math.sin(1.33), Math.cos(1.33)); // a luz nasce do lado das máscaras
export function plateCenter(i) { return i < NP - 1 ? V(side(i) * CW, 1.8, Z0 - i * SP) : V(0, 1.95, ZEND); }
function plateNormal(i) { return i < NP - 1 ? V(-side(i), 0, 0) : V(0, 0, 1); }
const yawDir = (y) => V(-Math.sin(y), 0, -Math.cos(y));
const plateYaw = (i) => (i < NP - 1 ? side(i) * -Math.PI / 2 : 0);

const LIGHT = /* glsl */`
uniform vec3 sP[${NP}]; uniform vec3 sD[${NP}]; uniform float sI[${NP}];
uniform vec3 fP[${NF}]; uniform float fI, fR; uniform vec2 lE; uniform vec4 sky;
vec3 lightAt(vec3 p, vec3 n, vec3 v, float gloss, out vec3 spec){
  vec3 acc = vec3(0.); spec = vec3(0.);
  for(int k = 0; k < ${NP}; k++){
    vec3 d = p - sP[k]; float r = length(d); vec3 l = d/r;
    float cone = smoothstep(.885, .968, dot(l, sD[k])) * sI[k] / (1. + .05*r*r);
    acc += vec3(1., .82, .6) * cone * max(dot(n, -l), 0.);
    spec += vec3(1., .85, .65) * cone * pow(max(dot(n, normalize(v - l)), 0.), gloss);
  }
  for(int k = 0; k < ${NF}; k++){
    vec3 d = p - fP[k]; float r = length(d); vec3 l = d/r;
    float cone = smoothstep(.45, .85, -l.y) * fI * fR * .75 / (1. + .32*r*r);
    acc += vec3(.62, .7, .86) * cone * max(dot(n, -l), 0.);
    spec += vec3(.7, .78, .95) * cone * pow(max(dot(n, normalize(v - l)), 0.), gloss) * .6;
  }
  // a luz do alto: quase vertical, quente; a parede a recebe de raspão
  if(sky.w > 0.){
    vec3 sl = normalize(sky.xyz - p);
    acc += vec3(1., .9, .74)*sky.w*(max(dot(n, sl), 0.)*.8 + .12)*.55;
    spec += vec3(1., .92, .8)*sky.w*pow(max(dot(n, normalize(v + sl)), 0.), gloss)*.4;
  }
  // lE: queda da rede (x) e a luz que vira vermelha (y)
  vec3 tn = lE.x*mix(vec3(1.), vec3(1.3, .06, .045), lE.y);
  spec *= tn;
  return acc*tn;
}
// mapa de normais sem tangentes: quadro tangente pelas derivadas de tela
vec3 bump(vec3 n, vec3 p, vec2 uv, vec3 tn){
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 q1p = cross(q1, n), q0p = cross(n, q0);
  vec3 T = q1p*s0.x + q0p*s1.x, B = q1p*s0.y + q0p*s1.y;
  float d = max(dot(T, T), dot(B, B)), sc = d == 0. ? 0. : inversesqrt(d);
  return normalize(T*(tn.x*sc) + B*(tn.y*sc) + n*tn.z);
}
float hsh(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f);
  return mix(mix(mix(hsh(i), hsh(i + vec3(1,0,0)), f.x), mix(hsh(i + vec3(0,1,0)), hsh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hsh(i + vec3(0,0,1)), hsh(i + vec3(1,0,1)), f.x), mix(hsh(i + vec3(0,1,1)), hsh(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const VS_W = /* glsl */`varying vec3 vW, vN; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;

export class Gallery {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.03, 80);
    this.U = { sP: { value: [] }, sD: { value: [] }, sI: { value: new Array(NP).fill(1) }, fP: { value: [] }, fI: { value: 1 }, fR: { value: 1 }, lE: { value: new THREE.Vector2(1, 0) }, sky: { value: new THREE.Vector4(0, 40, 0, 0) }, camP: { value: V() }, time: { value: 0 } };
    for (let i = 0; i < NP; i++) {
      const c = plateCenter(i), n = plateNormal(i), sp = c.clone().add(n.clone().multiplyScalar(2.1)).add(V(0, 2.5, 0));
      this.U.sP.value.push(sp); this.U.sD.value.push(c.clone().add(V(0, -0.15, 0)).sub(sp).normalize());
    }
    for (let j = 0; j < NF; j++) this.U.fP.value.push(V(0, -50, 0));
    this.figs = []; this.plates = [];
  }

  async load(onEach) {
    const base = import.meta.env.BASE_URL;
    await Promise.all([this.room(base), this.loadFrame(base)]);
    await Promise.all(PLATES.map(async (p, i) => { await this.plate(i, await loadImage(`${base}plates/${p.k}.jpg`)); onEach && onEach(); }));
    const ims = await Promise.all(RING.map((m) => Promise.all([loadImage(`${base}masks/${m.k}.png`), loadImage(`${base}masks/${m.k}.depth.png`)])));
    RING.forEach((m, j) => this.figure(j, m.k, ims[j][0], ims[j][1]));
    this.dust();
    this.skyLight();
  }

  // ---------- sala ----------
  // paredes forradas de jacquard vermelho (Poly Haven, Quatrefoil Jacquard Fabric, CC0), rodapé e friso
  // de madeira; chão de parquet em espinha encerado (Poly Haven, Herringbone Parquet, CC0)
  async room(base) {
    const L = -ZEND + 6, zc = (ZEND + 4) / 2;
    const tl = new THREE.TextureLoader();
    const get = (f, srgb) => tl.loadAsync(`${base}room/${f}.jpg`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
    const [wD, wN, wR, fD, fN, fR] = await Promise.all([get('wall_diff'), get('wall_nor_gl'), get('wall_rough'), get('floor_diff'), get('floor_nor_gl'), get('floor_rough')]);
    const mat = (kind) => new THREE.ShaderMaterial({ uniforms: { ...this.U, fR: { value: 0.035 }, wD: { value: wD }, wN: { value: wN }, wR: { value: wR }, fD: { value: fD }, fN: { value: fN }, fRo: { value: fR } }, vertexShader: VS_W, fragmentShader: /* glsl */`
      ${LIGHT}
      uniform sampler2D wD, wN, wR, fD, fN, fRo; uniform vec3 camP; varying vec3 vW, vN;
      vec3 lin3(vec3 c){ return pow(c, vec3(2.2)); }
      void main(){
        vec3 n = normalize(vN), v = normalize(camP - vW), sp;
        ${kind === 'floor' ? `
        vec2 uv = vW.xz/1.6;
        n = bump(n, vW, uv, texture2D(fN, uv).xyz*2. - 1.);
        float r = texture2D(fRo, uv).g;
        vec3 alb = lin3(texture2D(fD, uv).rgb)*vec3(.3, .24, .2);
        // encerado: o brilho dos focos corre pelas tábuas; onde se pisa mais, fosco
        float worn = smoothstep(.9, .2, abs(vW.x))*.35;
        vec3 li = lightAt(vW, n, v, mix(140., 14., clamp(r + worn, 0., 1.)), sp);
        vec3 c = alb*li*1.3 + sp*(1. - r)*(1. - worn)*.35;` : `
        // forro de tecido até o friso; abaixo, lambri de madeira escura; rodapé
        bool side = abs(n.x) > .5;
        vec2 uv = vec2(side ? vW.z : vW.x, vW.y)/.75;
        float skirt = 1. - step(.22, vW.y), rail = step(.94, vW.y)*(1. - step(1.02, vW.y)), wain = 1. - step(.94, vW.y);
        vec3 tn = texture2D(wN, uv).xyz*2. - 1.;
        vec3 alb = lin3(texture2D(wD, uv).rgb)*vec3(.36, .25, .26);
        float r = texture2D(wR, uv).g;
        if(wain > .5){
          vec2 wu = vec2(side ? vW.z : vW.x, vW.y)*vec2(.35, 1.8);
          tn = texture2D(fN, wu).xyz*2. - 1.; tn.xy *= .5;
          alb = lin3(texture2D(fD, wu).rgb)*vec3(.16, .12, .1)*(1. - .4*skirt);
          r = .55;
        }
        if(rail > .5){ alb = vec3(.035, .022, .015); tn = vec3(0., 0., 1.); r = .3; }
        n = bump(n, vW, uv, tn);
        vec3 li = lightAt(vW, n, v, mix(60., 6., r), sp);
        // veludo: um véu de brilho rasante na trama
        float sheen = pow(1. - max(dot(n, v), 0.), 3.)*(1. - wain);
        vec3 c = alb*li*1.35 + sp*(1. - r)*mix(.25, .06, 1. - wain) + alb*length(li)*sheen*.5;`}
        float fog = exp(-max(0., length(camP - vW) - 3.)*.16);
        gl_FragColor = vec4(c*fog, 1.);
      }` });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, L), mat('floor'));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, zc);
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(L, 6), mat('wall')); wl.rotation.y = Math.PI / 2; wl.position.set(-CW, 3, zc);
    const wr = new THREE.Mesh(new THREE.PlaneGeometry(L, 6), mat('wall')); wr.rotation.y = -Math.PI / 2; wr.position.set(CW, 3, zc);
    const we = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, 6), mat('wall')); we.position.set(0, 3, ZEND);
    const wb = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, 6), mat('wall')); wb.rotation.y = Math.PI; wb.position.set(0, 3, zc + L / 2);
    this.scene.add(floor, wl, wr, we, wb);
  }

  // ---------- pranchas emolduradas ----------
  async plate(i, img) {
    const tC = new THREE.Texture(img); tC.colorSpace = THREE.SRGBColorSpace; tC.anisotropy = 8; tC.needsUpdate = true;
    const tB = blurred(img, 320, 3);
    const asp = img.width / img.height, h = i === NP - 1 ? PH * 1.25 : PH, w = h * asp;
    const g = new THREE.Group();
    const m = new THREE.ShaderMaterial({ uniforms: { ...this.U, tC: { value: tC }, tB: { value: tB }, focus: { value: 3 }, aper: { value: 0.3 }, glint: { value: 1 }, fade: { value: 1 } } });
    m.vertexShader = `varying vec3 vW, vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;
    m.fragmentShader = /* glsl */`
      ${LIGHT}
      uniform sampler2D tC, tB; uniform float focus, aper, glint, fade; uniform vec3 camP; varying vec3 vW, vN; varying vec2 vUv;
      void main(){
        float z = length(camP - vW), coc = clamp(abs(z - focus)*aper, 0., 1.);
        vec3 c = mix(texture2D(tC, vUv).rgb, texture2D(tB, vUv).rgb, coc);
        vec3 cs = pow(max(c, 0.), vec3(1./2.2));
        float mx = max(cs.r, max(cs.g, cs.b)), mn = min(cs.r, min(cs.g, cs.b));
        float sat = (mx - mn)/(mx + 1e-3), hue = (cs.g - cs.b)/(mx - mn + 1e-3);
        float gold = smoothstep(.3, .5, sat)*smoothstep(.42, .62, mx)*smoothstep(.25, .55, hue)*step(cs.b, cs.g)*step(cs.g, cs.r + .02);
        vec3 n = normalize(vN), v = normalize(camP - vW), sp;
        vec3 li = lightAt(vW, n, v, 30., sp);
        vec3 o = c*(li*1.25 + .012) + sp*gold*glint*1.3 + c*gold*glint*.12*length(li);
        gl_FragColor = vec4(o*fade, 1.);
      }`;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); g.add(pic);
    // moldura: entalhe barroco dourado (Poly Haven, Fancy Picture Frame 02, CC0), esticado só nas réguas:
    // as quinas guardam a escala do entalhador, e a tela some, que o quadro é a prancha
    const frame = new THREE.Mesh(this.frameFit(w, h), this.frameMat);
    pic.position.z = this.frameIn;
    g.add(frame);
    const c = plateCenter(i), n = plateNormal(i);
    g.position.copy(c).add(n.clone().multiplyScalar(0.004));
    g.lookAt(c.clone().add(n));
    this.scene.add(g);
    this.plates[i] = { g, m, w, h };
  }

  async loadFrame(base) {
    // a moldura vem num .json só (o buffer em base64 dentro): monta um GLB na memória e o loader
    // não precisa buscar mais nada além das texturas
    const j = await (await fetch(`${base}frame/frame.json`)).json();
    const b64 = j.buffers[0].uri.split(',')[1]; delete j.buffers[0].uri;
    const bin = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const enc = new TextEncoder().encode(JSON.stringify(j)), pad4 = (n) => (n + 3) & ~3;
    const jl = pad4(enc.length), bl = pad4(bin.length), glb = new Uint8Array(12 + 8 + jl + 8 + bl), dv = new DataView(glb.buffer);
    dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true);
    dv.setUint32(12, jl, true); dv.setUint32(16, 0x4e4f534a, true); glb.fill(0x20, 20, 20 + jl); glb.set(enc, 20);
    dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004e4942, true); glb.set(bin, 28 + jl);
    const gl = await new GLTFLoader().parseAsync(glb.buffer, `${base}frame/`);
    let src; gl.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    const sm = src.material, geo = src.geometry;
    for (const t of [sm.map, sm.normalMap, sm.roughnessMap]) { t.anisotropy = 8; }
    // a tela original: meia largura, meia altura, centro e profundidade
    this.frameSrc = { geo, cw: 0.196, ch: 0.2498, cy: -0.0041, cz: 0.0093 };
    this.frameMat = new THREE.ShaderMaterial({ uniforms: { ...this.U, tD: { value: sm.map }, tN: { value: sm.normalMap }, tR: { value: sm.roughnessMap } },
      vertexShader: `varying vec3 vW, vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
      ${LIGHT}
      uniform sampler2D tD, tN, tR; uniform vec3 camP; varying vec3 vW, vN; varying vec2 vUv;
      void main(){
        vec3 n = normalize(vN);
        if(!gl_FrontFacing) n = -n;
        // mapa de normais pelo quadro tangente das derivadas de tela (sem tangentes no modelo)
        n = bump(n, vW, vUv, texture2D(tN, vUv).xyz*2. - 1.);
        vec3 alb = pow(texture2D(tD, vUv).rgb, vec3(2.2));
        float r = texture2D(tR, vUv).g;
        // ouro velho: o claro do ouro puxa para o latão escuro, os fundos ficam mais sujos
        float lum = dot(alb, vec3(.3, .59, .11));
        alb = max(mix(vec3(lum), alb, 1.45), 0.)*vec3(1.12, 1., .62)*(.75 + .25*smoothstep(.02, .2, lum));
        vec3 v = normalize(camP - vW), sp;
        vec3 li = lightAt(vW, n, v, mix(90., 12., r), sp);
        float met = smoothstep(.02, .12, lum);
        vec3 c = alb*li*mix(1.2, .75, met) + sp*mix(vec3(.05), alb*5.5 + vec3(.06, .04, .01), met)*(1. - r*.5);
        float fog = exp(-max(0., length(camP - vW) - 3.)*.16);
        gl_FragColor = vec4(c*fog, 1.);
      }` });
    this.frameMat.side = THREE.DoubleSide;
  }
  // estica a moldura até a prancha: dentro da tela escala para caber, fora dela a borda cresce por K
  frameFit(w, h) {
    const F = this.frameSrc, K = 2.35, g = F.geo.clone();
    const P = g.attributes.position, N = g.attributes.normal;
    const sx = (w / 2) / F.cw, sy = (h / 2) / F.ch;
    const map = (v, c, half, s) => { const d = v - c, a = Math.abs(d); return a <= half ? d * s : Math.sign(d) * (half * s + (a - half) * K); };
    for (let q = 0; q < P.count; q++) {
      const x = P.getX(q), y = P.getY(q), z = P.getZ(q);
      const kx = Math.abs(x) <= F.cw ? sx : K, ky = Math.abs(y - F.cy) <= F.ch ? sy : K;
      P.setXYZ(q, map(x, 0, F.cw, sx), map(y, F.cy, F.ch, sy), z * K);
      const nx = N.getX(q) / kx, ny = N.getY(q) / ky, nz = N.getZ(q) / K, l = Math.hypot(nx, ny, nz) || 1;
      N.setXYZ(q, nx / l, ny / l, nz / l);
    }
    this.frameIn = F.cz * K + 0.002;
    return g;
  }

  // ---------- figuras ----------
  figure(j, k, img, dimg) {
    const g = new THREE.Group();
    // máscara: relevo pelo mapa de profundidade, recorte pela transparência, pelo fundo escuro ou pela profundidade
    const tM = new THREE.Texture(img); tM.colorSpace = THREE.SRGBColorSpace; tM.needsUpdate = true;
    const tD = new THREE.Texture(dimg); tD.needsUpdate = true;
    // [profundidade mínima, luz mínima, luz máxima, elipse]: as fotos de quadro inteiro saem do escuro numa elipse
    const key = { bauta: [0.0, 0.1, 2, 0, 0.55], chorosa: [0.0, 0.035, 2, 1], romana: [0.0, 0.035, 2, 1], bronze: [0.0, 0.08, 0.8, 0] }[k] || [0, 0.04, 2, 0, 1];
    const asp = img.width / img.height, mh = 0.25, mw = mh * asp;
    const mm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...this.U, tM: { value: tM }, tD: { value: tD }, key: { value: new THREE.Vector4(...key) }, alb: { value: key[4] ?? 1 }, texel: { value: new THREE.Vector2(2 / dimg.width, 2 / dimg.height) } },
      vertexShader: `uniform sampler2D tD; uniform vec2 texel; varying vec3 vW, vN; varying vec2 vUv;
        void main(){ vUv = uv; float d = texture2D(tD, uv).r;
          float dx = texture2D(tD, uv + vec2(texel.x, 0.)).r - texture2D(tD, uv - vec2(texel.x, 0.)).r;
          float dy = texture2D(tD, uv + vec2(0., texel.y)).r - texture2D(tD, uv - vec2(0., texel.y)).r;
          vec3 p = position; p.z += d*.075;
          vN = normalize(mat3(modelMatrix)*normalize(vec3(-dx*5., -dy*5., 1.)));
          vec4 w = modelMatrix*vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
      ${LIGHT}
      uniform sampler2D tM, tD; uniform vec4 key; uniform float alb; uniform vec3 camP; varying vec3 vW, vN; varying vec2 vUv;
      void main(){
        vec4 t = texture2D(tM, vUv); float d = texture2D(tD, vUv).r, l = dot(t.rgb, vec3(.299, .587, .114));
        float a = t.a*smoothstep(key.x, key.x + .1, d)*smoothstep(key.y, key.y + .05, l)*(1. - smoothstep(key.z - .04, key.z, l));
        // a borda nunca é um recorte: tudo se desfaz no breu, mais ainda nas fotos de quadro inteiro
        float ov = length((vUv - vec2(.5, .47))*vec2(2.05, 1.9));
        a *= 1. - smoothstep(mix(.82, .6, key.w), mix(1.05, .96, key.w), ov);
        if(a < .01) discard;
        vec3 n = normalize(vN), v = normalize(camP - vW), sp;
        vec3 li = lightAt(vW, n, v, 46., sp);
        // terminador duro: um lado do rosto na luz, o outro afunda; a parte de baixo some
        float lum = dot(li, vec3(.33));
        li *= smoothstep(.012, .4, lum) * mix(.35, 1., smoothstep(.15, .75, vUv.y));
        vec3 c = t.rgb*alb*li*1.25 + sp*(.25 + l)*.45*smoothstep(.04, .5, lum);
        float fog = exp(-max(0., length(camP - vW) - 3.)*.17);
        gl_FragColor = vec4(c*fog, a); }` });
    const mask = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh, 96, Math.round(96 / asp)), mm);
    mask.position.set(0, 1.62 + 0.13 * ((j * 5) % 7) / 6, 0);
    g.add(mask);
    g.userData = { yaw: 0, pos: V(0, 0, 0), niche: -1, ph: j * 1.7, rate: 0.55 + 0.12 * (j % 3) };
    this.scene.add(g); this.figs.push(g);
  }

  // nichos: paredes laterais, fora da frente das pranchas
  niches() {
    if (this._n) return this._n;
    const out = [];
    for (let m = 0; m < 40; m++) {
      const z = Z0 + 1.2 - m * SP / 2;
      if (z < ZEND + 4.6) break;
      for (const sd of [-1, 1]) {
        let blocked = false;
        for (let i = 0; i < NP - 1; i++) if (side(i) === sd && Math.abs(z - (Z0 - i * SP)) < 1.3) blocked = true;
        if (!blocked) out.push({ p: V(sd * (CW - 0.62), 0, z), sd });
      }
    }
    return (this._n = out);
  }

  // ---------- câmera ----------
  station(i) {
    if (i >= NP - 1) return { pos: V(0, EYE, ZEND + 3.4), yaw: 0 };
    return { pos: V(0, EYE, Z0 - i * SP), yaw: plateYaw(i) };
  }
  // pf: -1..0 sai da pupila; i..i+1 anda da prancha i à seguinte; o último é a virada
  pose(pf, narrowScreen) {
    let pos, yaw, focus = 2.6, pitch = 0, turn = 0, stepN = -1;
    if (pf < 0) {
      // da pupila sai-se diante da primeira prancha, a um passo e meio, já em foco; depois recua
      const u = ease(clamp(pf + 1)), st = this.station(0), c = plateCenter(0).add(V(0, 0.08, 0));
      pos = c.clone().add(plateNormal(0).multiplyScalar(1.7)).lerp(st.pos, ss(0.15, 1, u));
      pos.y = mixA(c.y, st.pos.y, ss(0.15, 1, u));
      yaw = st.yaw; pitch = mixA(0.05, 0, ss(0.1, 1, u)); focus = pos.distanceTo(c);
    } else if (pf < NP - 1) {
      const i = Math.floor(pf), t = pf - i, a = this.station(i), b = this.station(i + 1);
      const u = ease(clamp((t - 0.03) / 0.94));
      pos = a.pos.clone().lerp(b.pos, ease(ss(0.12, 0.92, u)));
      pos.y += Math.sin(ss(0.12, 0.92, u) * Math.PI * 5) * 0.012; // passo
      const last = i + 1 === NP - 1;
      yaw = u < 0.5 ? mixA(a.yaw, 0, ss(0.0, 0.45, u)) : mixA(0, b.yaw, ss(last ? 0.5 : 0.62, 1, u));
      // o foco anda junto: do quadro que fica para o meio do corredor e daí para o próximo, sem salto
      const fa = a.pos.distanceTo(plateCenter(i)), fb = b.pos.distanceTo(plateCenter(i + 1));
      focus = mixA(mixA(fa, 5, ss(0.12, 0.35, u)), fb, ss(0.65, 0.92, u));
      stepN = ss(0.12, 0.92, u) * 5;
    } else {
      // diante do Sol oriens, vira-se: as máscaras estão atrás. As luzes morrem e o olhar sobe, acima delas, para o escuro onde nasce a luz.
      // sem passo à frente; o foco vai do quadro para os rostos e depois para o alto
      const t = clamp(pf - (NP - 1)), st = this.station(NP - 1), k = skyline(t);
      pos = st.pos.clone();
      yaw = Math.PI * ease(k.turn) * 0.97; pitch = 1.33 * ease(k.up); turn = k.turn;
      focus = mixA(mixA(pos.distanceTo(plateCenter(NP - 1)), 1.6, ss(0.3, 0.8, k.turn)), 33, ss(0.4, 0.95, k.up));
      const f = yawDir(yaw).multiplyScalar(Math.cos(pitch)); f.y = Math.sin(pitch);
      return { pos, look: pos.clone().add(f.multiplyScalar(4)), focus, turn, fov: (narrowScreen ? 64 : 50) + 6 * k.up, t };
    }
    const f = yawDir(yaw); f.y = Math.sin(pitch);
    return { pos, look: pos.clone().add(f.multiplyScalar(4)), focus, turn, fov: narrowScreen ? 64 : 50, t: -1, stepN };
  }

  visible(p, margin = 1.25) {
    const cam = this.cam;
    for (const y of [0.2, 1.7]) {
      const q = V(p.x, y, p.z).project(cam);
      const inFront = V(p.x, y, p.z).sub(cam.position).dot(cam.getWorldDirection(V())) > 0;
      if (inFront && Math.abs(q.x) < margin && Math.abs(q.y) < margin) return true;
    }
    return false;
  }

  update(time, dt, pf, focus, light) {
    const U = this.U; U.time.value = time; U.camP.value.copy(this.cam.position);
    for (const P of this.plates) { const u = P.m.uniforms; u.focus.value = focus; }
    this.events(time, pf);
    // o apagar: os focos morrem do fundo para perto, o último é o do Sol oriens
    const e = pf > NP - 1 ? skyline(clamp(pf - (NP - 1))) : null;
    if (e) {
      for (let k = 0; k < NP; k++) { const a = 0.34 + 0.12 * (k / (NP - 1)); U.sI.value[k] *= 1 - ss(a, a + 0.06, clamp(pf - (NP - 1))); }
      U.fI.value = 1 - e.dark; if (this.dustMat) this.dustMat.uniforms.on.value = 1 - e.dark;
      U.sky.value.set(this.cam.position.x, this.cam.position.y + 60 * SKY_DIR.y, this.cam.position.z + 60 * SKY_DIR.z).w = e.sky;
    } else { U.fI.value = 1; U.sky.value.w = 0; if (this.dustMat) this.dustMat.uniforms.on.value = 1; }
    if (this.sun) {
      const I = e ? e.sky : 0; this.sun.visible = this.beam.visible = I > 0.001;
      this.sun.position.copy(this.cam.position).addScaledVector(SKY_DIR, 30); this.sun.quaternion.copy(this.cam.quaternion);
      this.sun.material.uniforms.I.value = I; this.sun.material.uniforms.time.value = time;
      this.beam.position.copy(this.cam.position); this.beam.material.uniforms.I.value = I; this.beam.material.uniforms.time.value = time;
    }
    // as figuras: cada uma tem um nicho; quando o nicho fica para trás, ela vai para o fim da fila
    const N = this.niches(), cz = this.cam.position.z, end = pf >= NP - 1 - 1e-3;
    const taken = new Set(this.figs.map((g) => g.userData.niche));
    this.figs.forEach((g, j) => {
      const d = g.userData;
      let target;
      if (end) {
        // no fim, todas atrás de quem olha o Sol oriens: de perto, em duas fileiras desencontradas, dentro do quadro de quem se vira
        const a = (j / (NF - 1) - 0.5) * 1.25, r = 1.3 + 0.55 * (j % 2);
        target = V(Math.sin(a) * r, 0, ZEND + 2.9 + Math.cos(a) * r);
      } else {
        if (d.niche < 0 || N[d.niche].p.z > cz + 0.9) {
          // vai para o fim da fila, à frente de quem olha
          const ahead = []; for (let q = 0; q < N.length; q++) if (!taken.has(q) && N[q].p.z < cz - 1.6) ahead.push(q);
          const far = Math.max(-1, ...this.figs.map((g2) => g2.userData.niche));
          const pick = ahead.find((q) => q > far) ?? ahead[0];
          if (pick != null) { taken.delete(d.niche); d.niche = pick; taken.add(pick); }
        }
        target = d.niche >= 0 ? N[d.niche].p : d.pos;
      }
      if (!d.placed || (d.pos.distanceToSquared(target) > 1e-4 && !this.visible(d.pos) && !this.visible(target))) {
        d.pos.copy(target); d.placed = true;
        d.yaw = Math.atan2(this.cam.position.x - d.pos.x, this.cam.position.z - d.pos.z);
      }
      const want = Math.atan2(this.cam.position.x - d.pos.x, this.cam.position.z - d.pos.z);
      let dy = want - d.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      d.yaw += dy * (1 - Math.exp(-dt * d.rate));
      g.position.copy(d.pos); g.rotation.y = d.yaw;
      g.position.y = 0.006 * Math.sin(time * 1.05 + d.ph) + 0.003 * Math.sin(time * 0.37 + d.ph * 2.3);
      g.rotation.z = 0.02 * Math.sin(time * 0.23 + d.ph);
      { const to = this.cam.position.clone().sub(d.pos).setY(0).normalize();
        const sd = (j % 2 ? 1 : -1) * 0.75; // rasante, de um lado: o relevo aparece, o outro lado afunda
        U.fP.value[j].set(d.pos.x + to.x * 0.55 - to.z * sd, 2.75, d.pos.z + to.z * 0.55 + to.x * sd); }
    });
    if (this.dustMat) { this.dustMat.uniforms.time.value = time; this.dustMat.uniforms.focus.value = focus; }
  }

  // raro e sem aviso: um refletor que falha, ou a sala inteira que cai e volta vermelha
  events(time, pf) {
    const U = this.U, ev = (this.ev ??= { next: time + 9 + Math.random() * 12, t0: -1, kind: 0, k: 0 });
    const h = (x) => { const s = Math.sin(x * 12.9898 + ev.t0 * 7.13) * 43758.5453; return s - Math.floor(s); };
    const active = pf > 0.3 && pf < NP - 1.7;
    if (!active && ev.t0 < 0) ev.next = Math.max(ev.next, time + 5);
    if (active && ev.t0 < 0 && time > ev.next) {
      ev.t0 = time; ev.kind = this.force || (this.lastKind === 2 || Math.random() < 0.45 ? 1 : 2); this.force = 0; this.lastKind = ev.kind;
      ev.k = Math.min(NP - 2, Math.max(0, Math.round(pf))); this.fired = ev.kind;
    }
    U.sI.value.fill(1); let k = 1, red = 0;
    if (ev.t0 >= 0) {
      const u = time - ev.t0, ss = THREE.MathUtils.smoothstep;
      if (ev.kind === 1) {
        // o refletor do quadro engasga: apaga, tenta, apaga, volta
        const on = u > 1.9 || (u > 0.12 && h(Math.floor(u * 15)) > 0.55);
        U.sI.value[ev.k] = on ? 1 : 0.04 + 0.08 * h(Math.floor(u * 60) + 3);
        if (u > 2) ev.t0 = -1;
      } else {
        // tudo cai, volta vermelho, zumbe, e só então devolve a cor
        const drop = u < 0.5 ? (h(Math.floor(u * 22)) > 0.7 ? 0.7 : 0.05) : 1;
        red = u < 0.5 ? 0 : 1 - ss(u, 6.2, 7.6);
        k = drop * (u < 0.5 ? 1 : 0.72 + 0.05 * Math.sin(u * 37) * Math.sin(u * 5.3) - 0.5 * (h(Math.floor(u * 9) + 11) > 0.96 ? 1 : 0));
        if (u > 7.6) ev.t0 = -1;
      }
      if (ev.t0 < 0) ev.next = time + 22 + Math.random() * 30;
    }
    U.lE.value.set(k, red);
  }

  // a luz do alto: um disco que queima, um halo, e os fachos paralelos que, vistos de baixo,
  // convergem para ele; poeira suspensa dentro do facho
  skyLight() {
    const sm = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { I: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
      fragmentShader: `uniform float I, time; varying vec2 vUv;
        float h(float x){ return fract(sin(x*127.1)*43758.5453); }
        float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(h(i), h(i + 1.), f); }
        void main(){
          vec2 p = (vUv - .5)*2.; float r = length(p), a = atan(p.y, p.x);
          float g = clamp(I/1.6, 0., 1.);
          float core = smoothstep(.01 + .018*g, .003 + .01*g, r);
          float halo = exp(-r*(34. - 20.*g))*.7 + exp(-r*(9. - 4.*g))*.1*g;
          // fachos: largos, de pouco contraste, que mal se mexem; é o ar que se vê, não um desenho
          float s = n1(a*5. + time*.012)*.6 + n1(a*13. - time*.02 + 7.)*.4;
          float rays = smoothstep(.35, .95, s)*exp(-r*(4.2 - 2.*g))*smoothstep(0., .08, r)*g;
          vec3 c = vec3(1., .95, .86)*core*3. + vec3(1., .88, .7)*(halo + rays*.22);
          gl_FragColor = vec4(c*I*smoothstep(1., .7, r), 1.);
        }` });
    this.sun = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), sm); this.sun.renderOrder = 10; this.sun.frustumCulled = false; this.sun.visible = false;
    const N = 900, pos = new Float32Array(N * 3), rnd = new Float32Array(N);
    for (let n = 0; n < N; n++) { const r = 2.2 * Math.sqrt(Math.random()), a = Math.random() * 6.283; pos.set([Math.cos(a) * r, Math.random() * 9 - 1, Math.sin(a) * r + 1.2], n * 3); rnd[n] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
    this.beam = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { I: { value: 0 }, time: { value: 0 }, px: this.dustMat.uniforms.px },
      vertexShader: `attribute float rnd; uniform float time, px, I; varying float vA;
        void main(){ vec3 p = position; float t = time*.04 + rnd*50.;
          p += vec3(sin(t*1.3)*.15, mod(time*.05*(.4 + rnd) + rnd*9., 9.) - 4.5, cos(t*1.1)*.15);
          vec4 mv = modelViewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*mv;
          float d = -mv.z; gl_PointSize = clamp((.7 + rnd)*px*2.2/max(d, .2), 1., 5.*px);
          vA = I*(.3 + .7*rnd)*smoothstep(.2, 1., d)*(.55 + .45*sin(time*1.3 + rnd*40.)); }`,
      fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - .5)*2.; if(r > 1.) discard; gl_FragColor = vec4(vec3(1., .9, .72)*(1. - r*r)*vA*.22, 1.); }` }));
    this.beam.frustumCulled = false; this.beam.visible = false;
    this.scene.add(this.sun, this.beam);
  }

  // poeira dentro dos fachos
  dust() {
    const N = 1300, pos = new Float32Array(N * 3), rnd = new Float32Array(N);
    for (let n = 0; n < N; n++) {
      const k = Math.floor(Math.random() * NP), sp = this.U.sP.value[k], c = plateCenter(k);
      const t = 0.15 + Math.random() * 0.8, p = sp.clone().lerp(c, t);
      const r = t * 0.75 * Math.sqrt(Math.random()), a = Math.random() * 6.283;
      p.add(V(Math.cos(a) * r, Math.sin(a) * r * 0.6, Math.sin(a) * r));
      pos.set([p.x, p.y, p.z], n * 3); rnd[n] = Math.random();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
    this.dustMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, px: { value: 1 }, focus: { value: 3 }, on: { value: 1 } },
      vertexShader: `attribute float rnd; uniform float time, px, focus; varying float vA;
        void main(){ vec3 p = position; float t = time*.05 + rnd*40.;
          p += vec3(sin(t*1.3 + rnd*9.)*.12, sin(t*.7)*.15 - mod(time*.012*(.5 + rnd), .3), cos(t*1.1)*.12);
          vec4 mv = modelViewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*mv;
          float d = -mv.z, coc = abs(d - focus)*.6*px;
          gl_PointSize = clamp((.8 + rnd*1.1)*px*1.4/max(d, .1) + coc, 1., 4.*px);
          vA = (.25 + .75*rnd)*smoothstep(.3, 1., d)*smoothstep(12., 5., d)*(.5 + .5*sin(time*1.7 + rnd*30.))/(1. + coc*.25); }`,
      fragmentShader: `uniform float on; varying float vA; void main(){ float r = length(gl_PointCoord - .5)*2.; if(r > 1.) discard; gl_FragColor = vec4(vec3(1., .8, .55)*(1. - r*r)*vA*.4*on, 1.); }`,
    });
    const pts = new THREE.Points(g, this.dustMat); pts.frustumCulled = false; this.scene.add(pts);
  }
}

function blurred(img, w, px) {
  const k = document.createElement('canvas'); k.width = w; k.height = Math.round(w * img.height / img.width);
  const x = k.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(img, -px * 2, -px * 2, k.width + px * 4, k.height + px * 4);
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t;
}
