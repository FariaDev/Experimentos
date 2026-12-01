import * as THREE from 'three';

// O ouroboros não é mais um modelo: é uma gravura antiga lida como placa de metal.
// Feito à maneira da tauxia: cada traço do buril vira fio de metal batido no aço enegrecido,
// e a vela (o cursor) corre pelos fios. Onde o original é mancha chapada, o gravador abre talhos.
// O olho gravado continua no mesmo plano, e é por ele que se entra na galeria.
// mat: tinta do metal (0 chumbo … 6 prata, 7 latão); eI: qual chapa; crop: centro, escala, giro.
const FS = /* glsl */`
precision highp float;
uniform vec2 res; uniform float fit, ES, time, mat, eye, open, zoom, reveal, gaze, warm, alpha, lift, burin, eI, cell, pk, sweep, pulse, sun;
uniform vec2 mouse, tiltC, sz0, sz1; uniform vec4 cart, crop, hole0;
uniform sampler2D E0, E1;
varying vec2 vUv;
#define PI 3.14159265
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}

// ---------- traço de gravura ----------
// ph: fase (linhas nos inteiros); w: fração de tinta 0..1
float lin(float ph, float w){
  float aa = fwidth(ph)*.85 + 1e-4;
  float d = abs(fract(ph + .5) - .5);
  float k = smoothstep(w*.5 + aa, w*.5 - aa, d) * clamp(w*.5/aa + .25, 0., 1.);
  return mix(k, w, smoothstep(.14, .4, aa));
}

// ---------- olho gravado (plano z = 0) ----------
float IRIS, IR; // quanto do ponto é íris (fora da pupila), e a que raio relativo
float eyeInk(vec2 e, out float hole){
  hole = 0.; IRIS = 0.; IR = 1.;
  const float W = .7;
  float xn = e.x/W, xq = 1. - xn*xn, x2 = clamp(xq, 0., 1.);
  // pálpebras com inclinação finita nos cantos; fora do olho as curvas continuam e se cruzam em ponta
  float yuO = .36*xq*(1.25 - .25*xq)*(1. + .1*xn) + .01;
  float yl = -.2*xq*(1.1 - .1*xq)*(1. - .08*xn) - .005;
  float yc = -.04*xq;
  float yu = mix(yc, yuO, open);
  float inside = step(abs(xn), 1.)*step(yl, e.y)*step(e.y, yu);
  float tone = 0., ink = 0.;
  vec2 ic = vec2(0., .03) + mouse*vec2(.12, .06)*gaze;
  float ri = .245, rp = (.09 + .025*sin(time*.7)*.3)*(1. - .38*pulse);
  vec2 dI = e - ic; float rI = length(dI);
  if(inside > .5){
    // esclera: linhas curvas que seguem o globo
    float sh = smoothstep(.16, 0., yu - e.y)*.55 + xn*xn*.45;
    tone = .82 - sh;
    float ph = length((e - vec2(0., .55))*vec2(1., 1.35))*54.;
    ink = lin(ph, clamp(tone, 0., 1.)*.75);
    float ph2 = (e.x*.9 + e.y*.4)*62.;
    ink = max(ink, lin(ph2, clamp(.45 - tone, 0., 1.)*.8));
    if(rI < ri){
      float ang = atan(dI.y, dI.x);
      float fib = fbm(vec2(ang*7., rI*18.));
      float t = .5 + .6*(fib - .5)*2.;
      t -= .55*smoothstep(.72*ri, ri, rI);
      t += .25*exp(-pow((rI - .52*ri)/.018, 2.));
      t -= smoothstep(.12, 0., yu - e.y)*.4;
      float rad = lin(ang*(120./(2.*PI)) + (fbm(vec2(ang*3., rI*9.)) - .5)*1.2, clamp(t, 0., 1.)*.85);
      float conc = lin(rI*110., clamp(.35 - t, 0., 1.)*.9*step(.7*ri, rI));
      float ai = smoothstep(ri, ri - .006, rI);
      ink = mix(ink, max(rad, conc), ai);
      IRIS = ai*smoothstep(rp - .002, rp + .012, rI); IR = (rI - rp)/(ri - rp);
      if(rI < rp){ ink = 0.; hole = smoothstep(rp, rp - .004, rI); }
      // reflexo: uma janela
      vec2 cl = (dI - vec2(-.078, .075))/vec2(.04, .05);
      cl += cl*dot(cl, cl)*.12;
      float win = smoothstep(1.06, .94, length(max(abs(cl) - .55, 0.)) + .55);
      float mul = max(smoothstep(.11, .06, abs(cl.x)), smoothstep(.11, .06, abs(cl.y + .1)));
      win *= 1. - mul*.85;
      ink = max(ink, win*.95);
    }
    // borda da pálpebra
    ink = max(ink, smoothstep(.012, .0, yu - e.y)*.9*open);
  } else {
    float dU = e.y - yu, dL = yl - e.y;
    bool up = e.y > .5*(yu + yl);
    float dd = max(up ? dU : dL, 0.);
    float fade = smoothstep(.98, .3, length(e*vec2(.72, up ? 1.5 : 2.)));
    float crease = exp(-pow((dd - .11*open - .035)/.03, 2.))*(up ? 1. : .45);
    float t = (.58 - .42*crease - .22*smoothstep(.0, .32, dd))*fade;
    ink = lin(dd*(up ? 40. : 46.) + fbm(e*2.5)*.45, clamp(t, 0., 1.)*.8);
    ink = max(ink, lin((e.x - e.y*.35)*58., clamp(.3 - t, 0., 1.)*fade*.85));
    ink = max(ink, smoothstep(.014, .004, dd)*(up ? .85 : .65)*smoothstep(1.06, .96, abs(xn)));
    // cílios
    if(up){
      float L = .13*(1. - .5*xn*xn)*open;
      if(dU > 0. && dU < L && abs(xn) < .97){
        float s = dU/L;
        float k = xn*30. - sign(xn)*s*s*2.2 - s*.6;
        ink = max(ink, lin(k, (1. - s)*.55));
      }
    } else {
      float L = .05*(1. - .6*xn*xn);
      if(dd < L && abs(xn) < .9){ float s = dd/L; ink = max(ink, lin(xn*24. + sign(xn)*s*1.2, (1. - s)*.4)); }
    }
  }
  return ink;
}
// em volta do olho, as curvas de nível da pele continuam um pouco pela chapa e se perdem, como o buril que vai levantando.
// Antes eram raios de glória, e o olho radiante lia como o da nota de dólar: aqui o sol não sai do olho, nasce nele.
// O ruído é tomado na direção (não no ângulo, que teria uma costura), e os anéis falham onde o buril levantou
float halo(vec2 e){
  vec2 q = e*vec2(.8, 1.22); float r = length(q); vec2 dn = q/(r + 1e-4);
  float wob = (fbm(dn*1.6 + r*1.8 + 4.) - .5)*1.6 + (fbm(dn*5. + r*5.) - .5)*.35;
  float ph = r*20. + wob - time*.08;
  float t = .22*smoothstep(1.18, .76, r)*smoothstep(.64, .84, r);
  t *= smoothstep(.36, .56, fbm(dn*3.3 + floor(ph)*1.37));
  return lin(ph, clamp(t, 0., 1.))*.4;
}

// ---------- a chapa ----------
vec2 SZ; float LOD;
// plano do olho → coordenada da chapa (altura = 1, largura = aspecto)
vec2 toT(vec2 e){
  float c = cos(crop.w), s = sin(crop.w);
  vec2 q = mat2(c, s, -s, c)*e*crop.z;
  return crop.xy + vec2(q.x*SZ.y/SZ.x, q.y);
}
// E1 é um atlas 4×2 de detalhes (cabeça, olho, escamas, garras, asa), cada um numa célula quadrada
float tex(vec2 t, float lod){
  if(eI < .5) return 1. - textureLod(E0, t, lod).r;
  float r = floor(cell/4.);
  vec2 a = (vec2(mod(cell, 4.), 1. - r) + clamp(t, .002, .998))/vec2(4., 2.);
  return 1. - textureLod(E1, a, lod).r;
}
// quanto da chapa o buril já cortou: anda pelo corpo, da cabeça à cauda
float cut(vec2 t){
  if(burin >= 1.) return 1.;
  vec2 q = (t - hole0.xy)/hole0.zw;
  float a = fract((2.55 - atan(q.y, q.x))/(2.*PI));
  float front = burin*1.06 - .03 + (vn(t*40.) - .5)*.025;
  return smoothstep(front + .004, front - .004, a);
}
// profundidade do sulco: 0 campo, 1 fundo
float depth(vec2 t, float lod){
  float k = tex(t, lod);
  // campo chapado: o gravador não deixa mancha, abre talhos paralelos que seguem o corpo
  float sol = smoothstep(.7, .93, tex(t, lod + 3.5));
  vec2 q = (t - hole0.xy)/hole0.zw;
  float hatch = lin(length(q)*64. + vn(t*30.)*.35, .55);
  k = mix(k, k*hatch, sol);
  vec2 bx = min(t, 1. - t)*vec2(SZ.x/SZ.y, 1.);
  float inside = smoothstep(0., .16, min(bx.x, bx.y));
  return k*inside*cut(t)*pk;
}

vec3 metal(int m){
  if(m == 0) return vec3(.55, .56, .6);
  if(m == 1) return vec3(.84, .85, .88);
  if(m == 2) return vec3(.5, .45, .42);
  if(m == 3) return vec3(1., .76, .38);
  if(m == 4) return vec3(.97, .62, .48);
  if(m == 5) return vec3(.9, .93, 1.);
  if(m == 6) return vec3(.96, .95, .92);
  return vec3(.92, .78, .5);
}

// e: ponto no plano; ro: câmera; devolve a cor da chapa
vec3 plate(vec2 e, vec3 ro, out float field){
  vec2 t = toT(e);
  // nível de mip a partir do tamanho do pixel na chapa
  vec2 tp = vec2(SZ.y)*t;
  LOD = max(0., log2(max(length(dFdx(tp)), length(dFdy(tp)))));
  float de = max(1.4/(SZ.y*crop.z), length(fwidth(e))*.9)*exp2(LOD*.5);
  float l = LOD + .35;
  float h0 = depth(t, l);
  float hx = depth(toT(e + vec2(de, 0.)), l) - depth(toT(e - vec2(de, 0.)), l);
  float hy = depth(toT(e + vec2(0., de)), l) - depth(toT(e - vec2(0., de)), l);
  // campos chapados: fundo rebaixado, fosco, batido a punção
  vec3 n = normalize(vec3(-vec2(hx, hy)*.75, 1.));

  vec3 P = vec3(e, 0.);
  // a vela: segue o cursor, um palmo acima da chapa
  vec3 Lp = vec3(mouse.x*1.6, mouse.y*1.1 + .35, 1.1);
  vec3 L = normalize(Lp - P), V = normalize(ro - P), H = normalize(L + V);
  vec3 rf = reflect(-V, n);
  float dl = length(Lp - P), fall = 1./(1. + dl*dl*.3);
  // tauxia: o traço é fio de metal batido no aço enegrecido. O fio é abaulado:
  // acende onde a parede encara a vela, e nunca some de todo
  float dif = max(dot(n, L), 0.);
  float spec = pow(max(dot(n, H), 0.), 26.);
  float lobe = pow(max(dot(rf, L), 0.), 3.);
  vec3 f0 = metal(int(mat + .5));
  vec3 wire = f0*(.09 + (.3*dif + .9*spec + .2*lobe)*fall);
  vec3 steel = vec3(.010, .010, .012) + f0*.045*lobe*fall;
  vec3 c = mix(steel, wire, smoothstep(.08, .6, h0));
  // a pátina escurece o campo devagar, sem desenho
  c *= .78 + .22*fbm(t*5. + 3.);
  field = h0;
  return c;
}

// montagem: a gravura como desenho, não como relevo. O traço é metal sobre o breu,
// cortado limpo; a vela (o cursor) e uma faixa de luz passam por ele
vec3 drawn(vec2 e){
  vec2 t = toT(e);
  vec2 tp = vec2(SZ.y)*t;
  float lod = max(0., log2(max(length(dFdx(tp)), length(dFdy(tp)))) - .25);
  float v = tex(t, lod);
  // traço fino: o limiar alto não deixa a hachura engordar e virar mancha
  float w = fwidth(v)*.6 + .015;
  float ink = smoothstep(.56 - w, .56 + w, v)*(.75 + .25*smoothstep(.56, .9, v));
  vec3 Lp = vec3(mouse.x*1.6, mouse.y*1.1 + .35, 1.1);
  float dl = length(Lp - vec3(e, 0.)), fall = 1./(1. + dl*dl*.7);
  float band = exp(-pow((dot(e, vec2(.8, .6)) - sweep)/.45, 2.));
  vec3 f0 = metal(int(mat + .5));
  // chapa polida, sulco com tinta: o traço é escuro sobre o metal, como numa matriz de cobre
  vec3 c = f0*(1. - .93*ink)*(.1 + .42*fall + .36*band);
  // o traço não é uniforme: tinta que pegou mais, ou menos
  c *= .9 + .1*fbm(t*60.);
  return c;
}

void main(){
  vec2 uv = vUv, sp = (uv*2. - 1.)*vec2(res.x/res.y, 1.);
  sp.y -= lift*(1. - smoothstep(0., .5, zoom));
  sp *= fit;
  SZ = eI < .5 ? sz0 : sz1;
  float camZ = mix(3.1, .035, pow(zoom, 1.8));
  vec2 pc = (vec2(0., .03) + mouse*vec2(.12, .06)*gaze)*ES;
  vec3 ro = vec3(pc*smoothstep(0., .6, zoom), camZ);
  vec2 tilt = mouse*.08*(1. - zoom) + tiltC;
  vec3 rd = normalize(vec3(sp, -1.9));
  float cy = cos(tilt.x), sy = sin(tilt.x), cx = cos(-tilt.y), sx = sin(-tilt.y);
  mat3 rot = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy)*mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx);
  ro = rot*ro; rd = rot*rd;
  float tp = -ro.z/rd.z;
  vec2 e = (ro + rd*tp).xy;
  float field;
  vec3 col = eI > .5 ? drawn(e) : plate(e, ro, field);
  float hole = 0.;
  if(eye > 0.){
    // o olho mora no vão da serpente
    vec2 q = (toT(e) - hole0.xy)/hole0.zw;
    float inner = mix(1., smoothstep(1.02, .9, length(q)), pk);
    float hl;
    vec2 ee = e/ES;
    float ei = eyeInk(ee, hl);
    float re = length(e);
    float skin = smoothstep(.93, .78, length(ee*vec2(.78, 1.28)));
    float ry = halo(ee)*(1. - skin*.92);
    float rv = smoothstep(reveal*1.5 - .25, reveal*1.5 - .45, fbm(e*4.)*.5 + re*.6);
    float ink = max(ei*skin, ry)*rv*eye*inner;
    vec2 cu = (uv - cart.xy)/(cart.zw - cart.xy);
    float cm = smoothstep(-.06, .04, cu.x)*smoothstep(1.06, .96, cu.x)*smoothstep(-.12, .06, cu.y)*smoothstep(1.12, .94, cu.y);
    ink *= 1. - cm*(1. - zoom);
    hole = hl*eye;
    // o olho é cheio de nigelo: a chapa escurece debaixo dele e o traço acende
    col *= 1. - .85*skin*inner*eye*rv;
    vec3 inkC = mix(vec3(.86, .85, .82), vec3(1., .8, .45), warm);
    // ἡλιοειδής: aberto de todo, a íris vira sol. O ouro acende da pupila para fora, e o fundo dela se aquece
    // ouro só no traço (o vão entre as fibras fica escuro, é gravura), mais quente junto da pupila, como coroa de eclipse
    float sI = IRIS*eye*smoothstep(.0, .25, sun - IR*.75)*rv;
    ink *= 1. - .3*sI;
    col = mix(col, vec3(.16, .1, .04), sI*.5);
    inkC = mix(inkC, mix(vec3(1.55, 1.22, .72), vec3(1.15, .98, .7), IR), sI);
    col = mix(col, inkC*.95, ink);
  }
  gl_FragColor = vec4(col*alpha, hole);
}`;

export class Emblem {
  constructor() {
    this.mat = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: FS,
      uniforms: {
        res: { value: new THREE.Vector2(1, 1) }, ES: { value: EYE_S }, fit: { value: 1 }, time: { value: 0 }, mat: { value: 6 }, eye: { value: 0 }, open: { value: 0 },
        zoom: { value: 0 }, reveal: { value: 0 }, gaze: { value: 1 }, warm: { value: 0 }, alpha: { value: 1 }, burin: { value: 1 }, eI: { value: 0 }, cell: { value: 0 }, pk: { value: 1 }, sweep: { value: 0 }, pulse: { value: 0 }, sun: { value: 0 },
        mouse: { value: new THREE.Vector2() }, tiltC: { value: new THREE.Vector2() }, lift: { value: 0 }, cart: { value: new THREE.Vector4(0.3, 0.04, 0.7, 0.2) },
        crop: { value: new THREE.Vector4(...SETTLE) }, hole0: { value: new THREE.Vector4(...HOLE) },
        E0: { value: null }, E1: { value: null }, sz0: { value: new THREE.Vector2(1, 1) }, sz1: { value: new THREE.Vector2(1, 1) },
      },
      depthTest: false, depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.mesh);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  async load() {
    const L = new THREE.TextureLoader(), base = import.meta.env.BASE_URL;
    const get = (f) => L.loadAsync(`${base}engr/${f}`).then((t) => {
      t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t;
    });
    const [a, b] = await Promise.all([get('chryso.png'), get('draco.jpg')]);
    const u = this.mat.uniforms;
    u.E0.value = a; u.sz0.value.set(a.image.width, a.image.height);
    u.E1.value = b; u.sz1.value.set(b.image.width / 4, b.image.height / 2);
  }
}

// Crisopeia de Cleópatra: o vão da serpente (centro e semi-eixos na chapa) e o enquadramento final
export const HOLE = [0.47, 0.45, 0.22, 0.33];
const EYE_S = 0.76, SC = 0.4;
export const SETTLE = [0.47, 0.45 - 0.03 * EYE_S * SC, SC, 0];
// montagem: cortes secos, de perto, como numa edição. Detalhes de gravuras de domínio público:
// células 0–3 e 4 e 7: Merian, Musaeum Hermeticum (Lambsprinck, Sexta figura, 1678); 5–6: Maier, Atalanta fugiens XIV (1617)
// [célula, centro x, centro y, escala (menor = mais perto), giro, duração em s]
export const CUTS = [
  [1, 0.5, 0.48, 0.185, 0, 0.62], [2, 0.45, 0.5, 0.19, 0.03, 0.48], [0, 0.52, 0.52, 0.18, -0.03, 0.56], [3, 0.5, 0.45, 0.185, 0.02, 0.44],
  [5, 0.5, 0.52, 0.185, -0.03, 0.66], [4, 0.48, 0.5, 0.19, 0.02, 0.46], [7, 0.45, 0.52, 0.18, 0, 0.52], [6, 0.52, 0.5, 0.185, -0.02, 0.46],
  [1, 0.44, 0.54, 0.16, 0.02, 0.8], [2, 0.54, 0.42, 0.165, -0.03, 0.42], [5, 0.44, 0.5, 0.165, 0.03, 0.56], [3, 0.45, 0.44, 0.17, -0.02, 0.5],
];
