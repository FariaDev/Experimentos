import * as THREE from 'three';
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js';
import { RING } from './content.js';

// Mundo
export const R = 7, D = 4.9, HZ = 18, KH = 2.2, FLOOR = -1.5, RO = 8.6, RI = 0.635 * RO;
export const TH = (i) => ((i + 0.5) / 7) * Math.PI * 2;
export const NM = 11; // 0-6 anel, 7 herói, 8 chão, 9 poeira, 10 icosaedro

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function loadImage(url) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('falhou: ' + url)); i.src = url; });
}
function pixels(img, w, h) {
  const k = document.createElement('canvas'); k.width = w; k.height = h;
  const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
  return x.getImageData(0, 0, w, h).data;
}

// mesma moldura da foto do herói: bordas e canto da marca d'água somem
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function heroEdge(u, v) { return sm(0, 0.07, u) * sm(1, 0.93, u) * sm(0, 0.07, v) * sm(1, 0.93, v) * sm(0.1, 0.34, Math.hypot(u - 1, v)); }

// Amostra pontos de uma máscara. Relevo vem do mapa de profundidade (Depth Anything V2).
function sampleMask(img, dimg, id, count, out, opt = {}) {
  const res = opt.res || 300;
  const sc = res / Math.max(img.width, img.height), w = Math.round(img.width * sc), h = Math.round(img.height * sc);
  const P = pixels(img, w, h), Dp = pixels(dimg, w, h);
  const W = new Float32Array(w * h), L = new Float32Array(w * h), Z = new Float32Array(w * h);
  let sum = 0, zs = 0, zn = 0;
  for (let i = 0; i < w * h; i++) {
    const l = (P[i * 4] * 0.299 + P[i * 4 + 1] * 0.587 + P[i * 4 + 2] * 0.114) / 255, a = P[i * 4 + 3] / 255;
    L[i] = l; Z[i] = Dp[i * 4] / 255;
    if (a > 0.5 && l > (opt.minL ?? 0.12) && l <= (opt.maxL ?? 1)) {
      W[i] = opt.hero ? Math.pow(l, 1.15) * heroEdge((i % w + 0.5) / w, 1 - (Math.floor(i / w) + 0.5) / h) * sm(0.52, 0.64, Z[i]) : 0.12 + 0.88 * Math.min(1, (l - 0.12) / 0.7);
      if (W[i] < 0.01) { W[i] = 0; continue; }
      sum += W[i]; zs += Z[i]; zn++;
    }
  }
  if (opt.clean) ({ sum, zs, zn } = cleanMask(W, L, Z, w, h, opt.clean));
  const zm = zs / Math.max(1, zn), dens = count / sum, s = 2.1 / Math.max(w, h), zk = opt.zk ?? 0.95;
  let n = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const wt = W[j * w + i]; if (!wt) continue;
    for (let c = wt * dens; c > 0; c -= 1) {
      if (rnd() >= c) continue;
      const u = i + rnd(), v = j + rnd();
      const x0 = (u - w / 2) * s, y0 = -(v - h / 2) * s, l = L[j * w + i];
      const z = (Z[j * w + i] - zm) * zk + (rnd() - 0.5) * 0.012;
      const k = (j * w + i) * 4;
      // normal do relevo: diferença central larga no mapa de profundidade
      const zi = (a, b) => Z[Math.min(h - 1, Math.max(0, b)) * w + Math.min(w - 1, Math.max(0, a))];
      const gx = (zi(i + 2, j) - zi(i - 2, j)) * zk / (4 * s), gy = -(zi(i, j + 2) - zi(i, j - 2)) * zk / (4 * s);
      const nl = Math.hypot(gx, gy, 1);
      out.nrm.push(-gx / nl, -gy / nl, 1 / nl, 1);
      out.home.push(x0, y0, z, id);
      out.meta.push(Math.min(1, opt.hero ? l * 1.05 : l / 0.85), rnd(), rnd(), rnd());
      out.col.push(P[k] / 255, P[k + 1] / 255, P[k + 2] / 255, 1);
      n++;
    }
  }
  return { w, h, zm, zk };
}

// recorte à mão, em código: tira o fundo chapado que a remoção deixou (olhos brancos,
// boca cinza, a barra da orelha) e as ilhas soltas, guardando só o corpo da máscara
const CLEAN = {
  bronze: { white: 0.8, flat: 0.018, keep: 0.08, erase: [[0.9, 0.25, 1, 0.45], [0.785, 0.62, 0.87, 0.74]] },
  ferro: { flat: 0.012, keep: 0.08 },
};

function cleanMask(W, L, Z, w, h, o) {
  const at = (i, j) => L[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  if (o.flat) {
    const kill = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * w + i; if (!W[q]) continue;
      let m = 0, m2 = 0;
      for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const v = at(i + a, j + b); m += v; m2 += v * v; }
      m /= 49; const sd = Math.sqrt(Math.max(0, m2 / 49 - m * m));
      if (sd < o.flat && m > (o.flatMin ?? 0.35)) kill[q] = 1;
    }
    for (let q = 0; q < w * h; q++) if (kill[q]) W[q] = 0;
  }
  // borracha: retângulos em uv (y para baixo) apagados à mão
  for (const [u0, v0, u1, v1] of o.erase || []) for (let j = Math.floor(v0 * h); j < Math.ceil(v1 * h); j++) for (let i = Math.floor(u0 * w); i < Math.ceil(u1 * w); i++) W[j * w + i] = 0;
  if (o.white) for (let q = 0; q < w * h; q++) if (L[q] > o.white) W[q] = 0;
  // componentes conexas: fica a maior e o que tiver ao menos keep dela
  const lab = new Int32Array(w * h).fill(-1), size = [], st = [];
  for (let q0 = 0; q0 < w * h; q0++) {
    if (!W[q0] || lab[q0] >= 0) continue;
    const id = size.length; let n = 0; st.push(q0); lab[q0] = id;
    while (st.length) {
      const q = st.pop(); n++; const i = q % w, j = (q - i) / w;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const r = y * w + x; if (W[r] && lab[r] < 0) { lab[r] = id; st.push(r); }
      }
    }
    size.push(n);
  }
  const big = Math.max(...size), keep = o.keep ?? 0.04;
  let sum = 0, zs = 0, zn = 0;
  for (let q = 0; q < w * h; q++) {
    if (!W[q]) continue;
    if (size[lab[q]] < big * keep) { W[q] = 0; continue; }
    sum += W[q]; zs += Z[q]; zn++;
  }
  return { sum, zs, zn };
}

function floorPts(img, out) {
  const w = 520, Dp = pixels(img, w, w), T = []; let sum = 0;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w * 2 - 1, v = (j + 0.5) / w * 2 - 1, r = Math.hypot(u, v);
    if (r < 0.64 || r > 0.995) continue;
    const l = Dp[(j * w + i) * 4] / 255, k = Math.pow(Math.max(0, 1 - l * 1.15), 1.6);
    if (k < 0.04) continue; T.push(u, v, k); sum += k;
  }
  const dens = 52000 / sum;
  const push = (x, z, b) => { out.home.push(x, FLOOR, z, 8); out.meta.push(b, rnd(), rnd(), rnd()); out.col.push(0, 0, 0, 1); out.nrm.push(0, 1, 0, 0); };
  for (let n = 0; n < T.length; n += 3) {
    const k = T[n + 2];
    for (let c = k * dens; c > 0; c -= 1) { if (rnd() >= c) continue; push((T[n] + (rnd() - 0.5) * 2 / w) * RO, (T[n + 1] + (rnd() - 0.5) * 2 / w) * RO, 0.25 + 0.55 * k); }
  }
}

// icosaedro regular em pó de cinábrio; gira sobre o chão (M[10])
// é o sólido da água no Timeu; aqui fica suspenso no meio das sete, como o oitavo lugar.
// Não é aramado: cada aresta é uma viga de pó, à maneira dos sólidos que Leonardo desenhou para o
// De divina proportione de Pacioli, com lado claro e lado escuro (a normal sai do eixo da viga, e a lanterna decide).
// O pó falha em trechos, como uma gravura pontilhada: a forma fica implícita e o olho completa.
export const ICO_R = 2.5;
function icoPts(out) {
  const g = (1 + Math.sqrt(5)) / 2, k = ICO_R / Math.hypot(1, g), P = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) P.push([0, a * k, b * g * k], [a * k, b * g * k, 0], [b * g * k, 0, a * k]);
  const push = (x, y, z, n, b) => { out.home.push(x, y, z, 10); out.meta.push(b, rnd(), rnd(), rnd()); out.col.push(0, 0, 0, 1); out.nrm.push(n[0], n[1], n[2], 1); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const E = 2 * k, RB = 0.03;
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
    const a = P[i], b = P[j], ab = sub(b, a), d = len(ab);
    if (Math.abs(d - E) > 1e-3) continue;
    const ax = nrm(ab), u = nrm(crs(ax, Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = crs(ax, u);
    // falhas: duas ondas de fase sorteada por aresta; onde somam pouco, o pó rareia até sumir
    const f1 = 5 + rnd() * 6, f2 = 13 + rnd() * 9, p1 = rnd() * 6.28, p2 = rnd() * 6.28;
    const n = Math.round(d / 0.0022);
    for (let q = 0; q < n; q++) {
      const t = rnd(), w = 0.62 * Math.sin(t * f1 + p1) + 0.38 * Math.sin(t * f2 + p2);
      // nas quinas a viga se gasta mais
      const keep = Math.min(1, Math.max(0, (w + 0.75) / 0.45)) * (0.7 + 0.3 * Math.min(1, Math.min(t, 1 - t) * 9));
      if (rnd() > keep) continue;
      const th = rnd() * 6.2832, r = RB * (0.6 + 0.4 * Math.sqrt(rnd())), c = Math.cos(th), sn = Math.sin(th);
      const nn = [u[0] * c + v[0] * sn, u[1] * c + v[1] * sn, u[2] * c + v[2] * sn];
      push(a[0] + ab[0] * t + nn[0] * r, a[1] + ab[1] * t + nn[1] * r, a[2] + ab[2] * t + nn[2] * r, nn, 0.45 + 0.5 * rnd());
    }
  }
  // vértices: um nó de pó, mais escasso que antes
  for (const p of P) for (let q = 0; q < 140; q++) {
    const dv = nrm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]), r = 0.045 * Math.sqrt(rnd());
    push(p[0] + dv[0] * r, p[1] + dv[1] * r, p[2] + dv[2] * r, dv, 0.35 + 0.45 * rnd());
  }
}

const SIM_VEL = /* glsl */`
uniform sampler2D tHome, tMeta;
uniform mat4 M[${NM}];
uniform float F[${NM}], Dz[${NM}], K[${NM}];
uniform float time, dt, push;
uniform vec3 rayO, rayD, cvel;
uniform vec3 ringC, ringU, ringV; uniform float ringR;
// figura de Chladni de uma placa quadrada, modos (n, m): zero nas linhas nodais
vec3 flow(vec3 p, float t){
  return vec3(sin(p.y*1.7+t*.9)+sin(p.z*.9-t*.6), sin(p.z*1.3+t*.7)+sin(p.x*1.1+t*.5), sin(p.x*1.5-t*.8)+sin(p.y*.8+t*.4))*.5;
}
void main(){
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 P = texture2D(tPos, uv), V = texture2D(tVel, uv), H = texture2D(tHome, uv), Me = texture2D(tMeta, uv);
  int id = int(H.w + .5);
  if(id > ${NM - 1}){ gl_FragColor = vec4(0.); return; }
  vec3 p = P.xyz, v = V.xyz;
  vec3 home = (M[id] * vec4(H.xyz, 1.)).xyz;
  vec3 org = (M[id] * vec4(0.,0.,0.,1.)).xyz;
  // formação: cada ponto chega numa hora (Me.y)
  // o herói se desfaz de cima para baixo; os outros, em ordem aleatória
  float ord = id == 7 ? clamp(H.y/2.1 + .5, 0., 1.)*.75 + Me.y*.25 : Me.y;
  float f = clamp(F[id]*1.6 - ord*.6, 0., 1.); f = f*f*(3.-2.*f);
  vec3 sph = vec3(Me.z*2.-1., Me.w*2.-1., fract(Me.y*7.31)*2.-1.);
  sph = normalize(sph+1e-4) * pow(fract(Me.y*13.7+Me.z), .45) * 3.2;
  float sw = time*.12 + Me.y*6.283;
  vec3 scat = org + sph + vec3(cos(sw), sin(sw*1.3)*.6, sin(sw))*.4;
  if(id == 7) scat = home + vec3(0., 1.4 + 4.*Me.w, 0.) + sph*.4 + vec3(cos(sw), 0., sin(sw))*.6; // cinza que sobe
  vec3 tgt = mix(scat, home, f);
  // cada metal tem um jeito de estar parado, visível sem tocar (na dissolução o alvo é outro e isto some)
  if(id < 7){
    mat3 R = mat3(M[id]); vec2 q = H.xy; vec3 o = vec3(0.);
    if(id == 0){
      // chumbo: uns poucos grãos escorrem devagar, como metal que amolece, e voltam sem ser vistos (ver RV)
      if(Me.w > .955){ float ph = fract(time*.05 + Me.z*5.); o.y -= ph*ph*.32; }
    } else if(id == 2){
      // ferro: um ímã passa devagar por trás da máscara e a limalha se penteia ao longo das linhas dele
      // (lento e liso: o tremor rápido de antes parecia travamento)
      vec2 d = q - vec2(sin(time*.21)*.9, cos(time*.17)*.6);
      vec2 fd = normalize(vec2(2.*d.x*d.y, d.y*d.y - d.x*d.x) + 1e-4);
      o.xy = fd*sin(time*.7 + dot(q, vec2(5., 3.)))*.014*smoothstep(1.2, .2, length(d));
    } else if(id == 4){
      // cobre: o sino ressoa; anéis de densidade correm do centro para a borda depois de cada toque
      float r = length(q), ph = mod(time + 3., 7.);
      o.xy = q/(r + 1e-3)*sin(r*22. - ph*6.)*.012*exp(-ph*.55);
    } else if(id == 5){
      // prata viva: a superfície escorre e não para
      o = flow(vec3(q*3., 1.7), time*.6)*.012;
    }
    tgt += R*o*f;
  }
  // icosaedro: uns poucos grãos se soltam das vigas e escorrem, caindo cada vez mais depressa, e somem antes do chão
  if(id == 10 && Me.w > .93){ float ph = fract(time*.11 + Me.z*7.); tgt.y -= ph*ph*1.6; }
  // dissolução: sobe em espiral e forma um anel de frente para a câmera
  float dz = clamp(Dz[id]*1.5 - Me.y*.5, 0., 1.);
  float a;
  // limbo de astrolábio: dois filetes, graduação de 84 traços (7 maiores), um aro externo
  // e sete engastes, cada um feito da poeira da sua própria máscara
  float lw = Me.w, rr, j1 = fract(Me.y*91.7) - .5, j2 = fract(Me.y*31.3);
  if(lw < .5){
    float sub = fract(lw*2.);
    a = Me.z*6.2832;
    rr = sub < .34 ? 1. + j1*.007 : sub < .68 ? .925 + j1*.007 : mix(.93, .995, j2)*(1. + j1*.002);
  } else if(lw < .72){
    float tk = floor(Me.z*84.);
    bool major = abs(mod(tk, 12.) - 6.) < .5;
    a = tk/84.*6.2832 + j1*.0035;
    rr = mix(major ? .8 : .935, major ? 1.06 : .995, j2);
  } else if(lw < .86){
    a = Me.z*6.2832; rr = 1.1 + j1*.006;
  } else {
    float ang = Me.z*6.2832, rad = j2 < .62 ? .05 + j1*.004 : (j2 < .7 ? .032 + j1*.003 : sqrt(fract(j2*13.))*.013); // aro, filete, ponto
    a = (float(id) + .5)/7.*6.2832 + cos(ang)*rad/1.19; rr = 1.19 + sin(ang)*rad;
  }
  a += time*.04;
  rr *= ringR;
  vec3 ringP = ringC + (ringU*cos(a) + ringV*sin(a))*rr + cross(ringU, ringV)*(Me.y-.5)*.025;
  float lift = sin(dz*3.1416);
  vec3 mid = mix(home, ringP, dz) + vec3(0., lift*2.2, 0.);
  tgt = mix(tgt, mid, step(.0001, Dz[id]));
  float k = mix(2.5, K[id], f) * (1. - .6*lift);
  vec3 acc = (tgt - p) * k;
  acc += flow(p*.8, time) * ((1.-f)*.7 + lift*5.);
  // cursor: um raio no mundo; empurra para fora do raio e arrasta junto com o movimento
  vec3 w = p - rayO; float tr = max(dot(w, rayD), 0.); vec3 dv = p - (rayO + rayD*tr);
  float dist = length(dv), sig = .045*tr + .03;
  float fall = exp(-dist*dist/(sig*sig));
  vec3 rad = dv/(dist + 1e-4);
  // cada máscara responde ao cursor como o seu metal. Base do giro em volta do raio:
  vec3 e1 = normalize(cross(rayD, vec3(0., 1., 0.)) + 1e-4), e2 = cross(rayD, e1);
  float ang = atan(dot(dv, e2), dot(dv, e1)), fp = fall*push;
  if(id == 0){
    // Saturno, chumbo: pesa. O que o cursor toca despenca e volta devagar
    acc += vec3(0., -1., 0.)*fp*11. + rad*fp*1.2 + cvel*fp*2.;
  } else if(id == 1){
    // Júpiter, estanho: cristal. Racha em facetas, só ao longo dos três eixos
    vec3 aq = abs(rad);
    vec3 sn = aq.x > aq.y && aq.x > aq.z ? vec3(sign(rad.x), 0., 0.) : aq.y > aq.z ? vec3(0., sign(rad.y), 0.) : vec3(0., 0., sign(rad.z));
    acc += sn*fp*9. + cvel*fp*2.;
  } else if(id == 2){
    // Marte, ferro: ímã. Puxa o pó para o raio, menos ao longo de nove espinhos, que se eriçam
    float sp = pow(.5 + .5*cos(ang*9.), 6.);
    acc += rad*fp*(9.*sp - 5.*(1. - sp)) + cvel*fp*3.;
  } else if(id == 3){
    // Sol, ouro: irradia. Empurra para fora em raios que giram devagar
    float sp = pow(.5 + .5*cos(ang*14. + time*.25), 8.);
    acc += rad*fp*(3. + 12.*sp);
  } else if(id == 4){
    // Vênus, cobre: sino. Ondas que correm a partir do cursor, para dentro e para fora da face
    float fw = exp(-dist*dist/(4.*sig*sig));
    acc += -rayD*sin(dist/sig*4.5 - time*9.)*fw*push*7. + rad*fp*1.5;
  } else if(id == 6){
    // Lua, prata: maré. Não empurra: arrasta um rastro longo com o gesto
    float fw = exp(-dist*dist/(1.6*sig*sig));
    acc += cvel*fw*push*5.5 + rad*fp*.5;
  } else {
    // Mercúrio, prata viva, e a máscara-herói: líquido. Gira em volta do raio e arrasta com o gesto
    acc += rad*fp*5.5 + cross(rayD, rad)*fp*8. + cvel*fp*9.;
  }
  acc -= v * 5.2;
  v += acc * dt;
  gl_FragColor = vec4(v, fall);
}`;
const SIM_POS = /* glsl */`
uniform float dt;
void main(){
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 P = texture2D(tPos, uv), V = texture2D(tVel, uv);
  gl_FragColor = vec4(P.xyz + V.xyz*dt, 1.);
}`;

const RV = /* glsl */`
uniform sampler2D tPos, tVel, tHome, tMeta, tCol, tNrm;
uniform float A[${NM}]; uniform vec3 C[${NM}]; uniform mat4 M[${NM}];
uniform vec3 lamp, camW; uniform vec4 relief;
uniform float px, focus, aper, resY, gold, heroCol, tm;
attribute vec2 ref;
varying vec3 vCol; varying float vSoft;
void main(){
  vec4 P = texture2D(tPos, ref), H = texture2D(tHome, ref), Me = texture2D(tMeta, ref), V = texture2D(tVel, ref);
  int id = int(H.w + .5);
  if(id > ${NM - 1} || A[id] < .002){ gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; vCol = vec3(0.); vSoft = 0.; return; }
  vec4 mv = modelViewMatrix * vec4(P.xyz, 1.);
  gl_Position = projectionMatrix * mv;
  float d = max(-mv.z, .01);
  float base = px * (.75 + Me.x) * 2.1 / d;
  float coc = min(aper * abs(d - focus) / d * resY, 3.2*px);
  float s = clamp(base + coc, 1., 8.*px);
  gl_PointSize = s;
  float e = max(base, 1.) / s;
  vec3 c = C[id] * (.22 + 1.08*Me.x);
  if(id == 7){ vec3 pc = texture2D(tCol, ref).rgb; c = mix(c, pc*1.9 + .05, heroCol); }
  // luz de lanterna sobre o relevo: difusa rasante e um brilho de metal
  vec4 Nm = texture2D(tNrm, ref);
  if(Nm.w > .5){
    vec3 n = normalize(mat3(M[id]) * Nm.xyz);
    vec3 L = normalize(lamp - P.xyz), Vv = normalize(camW - P.xyz);
    float lam = max(dot(n, L), 0.), sp = pow(max(dot(n, normalize(L + Vv)), 0.), 38.);
    float k = id == 7 ? relief.y : id == 10 ? .4 : relief.x;
    float sh = .14 + 1.55*pow(lam, 1.4);
    if(id < 7){
      // gravura em pontilhado: a luz decide quantos pontos ficam, não quão claros
      vec3 hw = (M[id]*vec4(H.xyz, 1.)).xyz;
      float att = smoothstep(.12, .02, length(P.xyz - hw));
      float tone = clamp((.55 + .6*Me.x)*sh*.72 + sp*.6, 0., 1.), th = fract(Me.y*57.31 + Me.z*13.7);
      float keep = smoothstep(th - .06, th + .06, pow(tone, 1.25));
      c = mix(c*sh, C[id]*(1.05 + .45*Me.x)*keep, att*relief.w);
    } else c *= mix(1., sh, k);
    c += (id == 7 ? vec3(1., .96, .9) : C[id]) * sp * relief.z * (.4 + Me.x);
  }
  if(id < 7){
    if(id == 0 && Me.w > .955){ float ph = fract(tm*.05 + Me.z*5.); c *= smoothstep(.0, .1, ph)*(1. - smoothstep(.7, 1., ph)); }
    else if(id == 1){
      // estanho: a flor do metal, grãos de cristal irregulares; cada um pega a luz numa hora diferente
      vec2 g = H.xy*6.5, gi = floor(g), gf = fract(g), cid = gi; float md = 9.;
      for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){
        vec2 o = vec2(float(x), float(y)), cc = gi + o;
        vec2 r = o + fract(sin(vec2(dot(cc, vec2(127.1, 311.7)), dot(cc, vec2(269.5, 183.3))))*43758.5) - gf;
        float dd = dot(r, r); if(dd < md){ md = dd; cid = cc; }
      }
      float hh = fract(sin(dot(cid, vec2(41.3, 289.1)))*7151.3);
      c *= .4 + 1.5*pow(.5 + .5*cos(hh*6.2832 + tm*.35), 5.);
    }
    else if(id == 2) c *= mix(vec3(1.), vec3(1.3, .6, .4), step(.72, Me.z)*.65); // ferrugem
    else if(id == 3){
      // ouro: uma faixa de luz rasante atravessa a folha devagar
      float sw = fract(tm*.085)*3.6 - 1.8; float bd = dot(H.xy, vec2(.8, .6)) - sw;
      c *= 1. + 2.2*exp(-bd*bd*20.);
    }
    else if(id == 4) c = mix(c, vec3(dot(c, vec3(.33)))*vec3(.6, 1.05, .9), step(.8, Me.z)*.7); // azinhavre
    else if(id == 6){
      // lua: o terminador passa pela face; cresce da direita, enche, mingua pela direita. O lado escuro guarda a luz cinzenta
      // nunca chega à lua nova: na chegada, a máscara não pode estar apagada
      float ph = fract(tm/18.), fp = fract(ph*2.), x0 = ph < .5 ? .6 - 2.3*fp : 1.7 - 2.3*fp;
      float lit = ph < .5 ? smoothstep(x0 - .14, x0 + .14, H.x) : 1. - smoothstep(x0 - .14, x0 + .14, H.x);
      c *= mix(.16, 1., lit);
    }
  }
  c = mix(c, vec3(1.,.74,.34)*(.25+1.2*Me.x), gold * step(6.5, float(id)) * step(float(id), 7.5));
  float sp = length(V.xyz);
  c *= 1. + min(sp*.35, 1.6) + V.w*.6;
  vCol = c * A[id] * e*e * min(1., 1.5*base/px) * smoothstep(.15, .9, d) * smoothstep(70., 22., d);
  if(id == 10 && Me.w > .93){ float ph = fract(tm*.11 + Me.z*7.); vCol *= smoothstep(.08, .16, ph)*(1. - smoothstep(.6, .95, ph))*.85; } // a volta ao topo não se vê
  vSoft = clamp(coc/(3.*px), 0., 1.);
}`;
const RF = /* glsl */`
varying vec3 vCol; varying float vSoft;
void main(){
  float r = length(gl_PointCoord - .5) * 2.;
  if(r > 1.) discard;
  vec3 c = vCol * mix(1. - r*r*.8, 1. - .7*smoothstep(.6, 1., r), vSoft);
  gl_FragColor = vec4(c, 1.);
}`;

export class Particles {
  constructor(renderer) { this.renderer = renderer; }

  // breathe: um respiro entre as máscaras, para a entrada não congelar enquanto se amostra cada uma
  async load(breathe = async () => {}) {
    const base = import.meta.env.BASE_URL;
    const ims = await Promise.all(RING.map((m) => Promise.all([loadImage(`${base}masks/${m.k}.png`), loadImage(`${base}masks/${m.k}.depth.png`)])));
    const [hero, heroD, fludd] = await Promise.all([loadImage(`${base}masks/hero.jpg`), loadImage(`${base}masks/hero.depth.png`), loadImage(`${base}masks/fludd.png`)]);
    const out = { home: [], meta: [], col: [], nrm: [] };
    for (let i = 0; i < RING.length; i++) { sampleMask(ims[i][0], ims[i][1], i, 24000, out, { minL: 0.13, clean: CLEAN[RING[i].k] || {} }); await breathe(); }
    this.heroInfo = sampleMask(hero, heroD, 7, 125000, out, { hero: true, res: 460, minL: 0.06, zk: 0.95 }); await breathe();
    floorPts(fludd, out); icoPts(out);
    for (let i = 0; i < 7000; i++) {
      const a = rnd() * Math.PI * 2, b = Math.acos(rnd() * 2 - 1), r = 8 + rnd() * 26;
      out.home.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r * 0.5, Math.sin(b) * Math.sin(a) * r, 9);
      out.meta.push(rnd() * rnd() * 0.7, rnd(), rnd(), rnd()); out.col.push(0, 0, 0, 1); out.nrm.push(0, 0, 1, 0);
    }
    this.heroImg = hero; this.heroDepth = heroD;
    await breathe();
    this.build(out);
  }

  build(out) {
    const N = out.home.length / 4, S = Math.ceil(Math.sqrt(N));
    this.N = N; this.S = S;
    const gpu = new GPUComputationRenderer(S, S, this.renderer);
    const mk = (arr, fill) => { const t = gpu.createTexture(); const d = t.image.data; d.fill(fill); d.set(arr); return t; };
    const pad = (arr, v) => { const a = new Float32Array(S * S * 4); a.fill(v); a.set(arr); return a; };
    const homeA = pad(out.home, 0); for (let i = N; i < S * S; i++) homeA[i * 4 + 3] = 99;
    const tHome = new THREE.DataTexture(homeA, S, S, THREE.RGBAFormat, THREE.FloatType); tHome.needsUpdate = true;
    const tMeta = new THREE.DataTexture(pad(out.meta, 0), S, S, THREE.RGBAFormat, THREE.FloatType); tMeta.needsUpdate = true;
    const tCol = new THREE.DataTexture(pad(out.col, 0), S, S, THREE.RGBAFormat, THREE.FloatType); tCol.needsUpdate = true;
    const tNrm = new THREE.DataTexture(pad(out.nrm, 0), S, S, THREE.RGBAFormat, THREE.FloatType); tNrm.needsUpdate = true;
    // posição inicial: espalhado ao redor de cada máscara (o herói já começa no lugar)
    const p0 = gpu.createTexture(), v0 = gpu.createTexture();
    this.tHome = tHome; this.tMeta = tMeta; this.tCol = tCol;
    this._p0 = p0;
    const vVel = gpu.addVariable('tVel', SIM_VEL, v0);
    const vPos = gpu.addVariable('tPos', SIM_POS, p0);
    gpu.setVariableDependencies(vVel, [vPos, vVel]);
    gpu.setVariableDependencies(vPos, [vPos, vVel]);
    const M = Array.from({ length: NM }, () => new THREE.Matrix4());
    this.M = M;
    this.F = new Float32Array(NM).fill(1); this.Dz = new Float32Array(NM); this.K = new Float32Array(NM).fill(26);
    this.A = new Float32Array(NM); this.C = Array.from({ length: NM }, () => new THREE.Vector3(1, 1, 1));
    Object.assign(vVel.material.uniforms, {
      tHome: { value: tHome }, tMeta: { value: tMeta }, M: { value: M }, F: { value: this.F }, Dz: { value: this.Dz }, K: { value: this.K },
      time: { value: 0 }, dt: { value: 0.016 }, push: { value: 0 }, rayO: { value: new THREE.Vector3() }, rayD: { value: new THREE.Vector3(0, 0, -1) },
      cvel: { value: new THREE.Vector3() }, ringC: { value: new THREE.Vector3(0, 4, 0) }, ringU: { value: new THREE.Vector3(1, 0, 0) }, ringV: { value: new THREE.Vector3(0, 1, 0) }, ringR: { value: 2 },
    });
    vPos.material.uniforms.dt = { value: 0.016 };
    const err = gpu.init(); if (err) throw new Error(err);
    this.gpu = gpu; this.vVel = vVel; this.vPos = vPos;
    this.out = out;

    const geo = new THREE.BufferGeometry();
    const ref = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { ref[i * 2] = ((i % S) + 0.5) / S; ref[i * 2 + 1] = (Math.floor(i / S) + 0.5) / S; }
    geo.setAttribute('ref', new THREE.BufferAttribute(ref, 2));
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: RV, fragmentShader: RF, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { tPos: { value: null }, tVel: { value: null }, tHome: { value: tHome }, tMeta: { value: tMeta }, tCol: { value: tCol }, tNrm: { value: tNrm },
        M: { value: M }, lamp: { value: new THREE.Vector3(0, 2, 10) }, camW: { value: new THREE.Vector3() }, relief: { value: new THREE.Vector4(0.85, 0.6, 0.55, 1) },
        A: { value: this.A }, C: { value: this.C }, px: { value: 1 }, focus: { value: 5 }, aper: { value: 0.02 }, resY: { value: 800 }, gold: { value: 0 }, heroCol: { value: 1 }, tm: { value: 0 } },
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
  }

  // posições iniciais coerentes com as matrizes do primeiro quadro
  seedPositions() {
    const S = this.S, N = this.N, h = this.out.home, me = this.out.meta;
    const P = new Float32Array(S * S * 4);
    const v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const id = h[i * 4 + 3];
      v.set(h[i * 4], h[i * 4 + 1], h[i * 4 + 2]).applyMatrix4(this.M[id]);
      if (id < 7) { const o = new THREE.Vector3().setFromMatrixPosition(this.M[id]); v.lerp(o, 0.3).add(new THREE.Vector3(me[i * 4 + 2] - 0.5, me[i * 4 + 3] - 0.5, me[i * 4 + 1] - 0.5).multiplyScalar(6)); }
      P.set([v.x, v.y, v.z, 1], i * 4);
    }
    const t = new THREE.DataTexture(P, S, S, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true;
    for (const rt of this.vPos.renderTargets) this.gpu.renderTexture(t, rt);
    const z = new THREE.DataTexture(new Float32Array(S * S * 4), S, S, THREE.RGBAFormat, THREE.FloatType); z.needsUpdate = true;
    for (const rt of this.vVel.renderTargets) this.gpu.renderTexture(z, rt);
  }

  step(dt, time) {
    const u = this.vVel.material.uniforms;
    u.dt.value = dt; u.time.value = time; this.vPos.material.uniforms.dt.value = dt;
    this.gpu.compute();
    this.mat.uniforms.tPos.value = this.gpu.getCurrentRenderTarget(this.vPos).texture; this.mat.uniforms.tm.value = time;
    this.mat.uniforms.tVel.value = this.gpu.getCurrentRenderTarget(this.vVel).texture;
  }
}
