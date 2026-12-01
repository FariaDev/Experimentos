import * as THREE from 'three';
import { PLATES } from './content.js';
import { loadImage } from './particles.js';

export const GAP = 14, HP = 6, DA = 2.3;

const VS = /* glsl */`
uniform sampler2D tD; uniform float da; uniform vec2 texel;
varying vec2 vUv; varying float vZ; varying float vEdge; varying vec3 vW; varying vec3 vN;
void main(){
  vUv = uv;
  float d = texture2D(tD, uv).r;
  float dx = texture2D(tD, uv + vec2(texel.x, 0.)).r - texture2D(tD, uv - vec2(texel.x, 0.)).r;
  float dy = texture2D(tD, uv + vec2(0., texel.y)).r - texture2D(tD, uv - vec2(0., texel.y)).r;
  vEdge = length(vec2(dx, dy));
  vec3 p = position; p.z += (d - .35)*da;
  vN = normalize(vec3(-dx*da*18., -dy*da*18., 1.));
  vec4 w = modelMatrix*vec4(p, 1.); vW = w.xyz;
  vec4 mv = viewMatrix*w; vZ = -mv.z;
  gl_Position = projectionMatrix*mv;
}`;
const FS = /* glsl */`
uniform sampler2D tC, tB; uniform float focus, aper, fade, glint, time, bright;
uniform vec3 light, camP;
varying vec2 vUv; varying float vZ; varying float vEdge; varying vec3 vW; varying vec3 vN;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); }
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  float a = fade*smoothstep(.22, 1.05, vZ);
  if(a < ign(gl_FragCoord.xy + time*60.)) discard;
  float coc = clamp(abs(vZ - focus)*aper, 0., 1.);
  vec3 c = mix(texture2D(tC, vUv).rgb, texture2D(tB, vUv).rgb, coc);
  // folha de ouro: amarelo saturado e claro
  vec3 cs = pow(max(c, 0.), vec3(1./2.2));
  float mx = max(cs.r, max(cs.g, cs.b)), mn = min(cs.r, min(cs.g, cs.b));
  float sat = (mx - mn)/(mx + 1e-3);
  float hue = (cs.g - cs.b)/(mx - mn + 1e-3);
  float gold = smoothstep(.3, .5, sat)*smoothstep(.42, .62, mx)*smoothstep(.25, .55, hue)*step(cs.b, cs.g)*step(cs.g, cs.r + .02);
  vec3 n = normalize(vN + (vec3(hs(floor(vUv*900.)), hs(floor(vUv*900.) + 7.), 0.) - .5)*.55);
  vec3 v = normalize(camP - vW), l = normalize(light - vW);
  float sp = pow(max(dot(reflect(-l, n), v), 0.), 26.);
  c += vec3(1., .82, .45)*sp*gold*glint*1.6 + c*gold*glint*.18;
  c *= bright;
  gl_FragColor = vec4(c, 1.);
}`;

function blurred(img, w, px) {
  const k = document.createElement('canvas'); k.width = w; k.height = Math.round(w * img.height / img.width);
  const x = k.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(img, -px * 2, -px * 2, k.width + px * 4, k.height + px * 4);
  x.filter = 'none';
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Painting {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0704);
    this.cam = new THREE.PerspectiveCamera(46, 1, 0.05, 200);
    this.plates = [];
  }

  async load(onEach) {
    const base = import.meta.env.BASE_URL;
    const tl = new THREE.TextureLoader();
    await Promise.all(PLATES.map(async (p, i) => {
      const [img, dimg] = await Promise.all([loadImage(`${base}plates/${p.k}.jpg`), loadImage(`${base}plates/${p.k}.depth.png`)]);
      const tC = new THREE.Texture(img); tC.colorSpace = THREE.SRGBColorSpace; tC.anisotropy = 8; tC.needsUpdate = true;
      const dsm = softDepth(dimg, 5);
      const tD = new THREE.CanvasTexture(dsm);
      const tB = blurred(img, 360, 3);
      const asp = img.width / img.height, W = HP * asp;
      const geo = new THREE.PlaneGeometry(W, HP, 300, Math.round(300 / asp));
      const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS,
        uniforms: { tC: { value: tC }, tB: { value: tB }, tD: { value: tD }, da: { value: DA }, texel: { value: new THREE.Vector2(1.5 / dsm.width, 1.5 / dsm.height) },
          focus: { value: 3 }, aper: { value: 0.35 }, fade: { value: 1 }, glint: { value: 1 }, time: { value: 0 }, bright: { value: 1 },
          light: { value: new THREE.Vector3() }, camP: { value: new THREE.Vector3() } } });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0, -i * GAP);
      // fundo: a mesma prancha, desfocada e ampliada, para as bordas nunca virarem vazio
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(W * 3.2, HP * 3.2), new THREE.MeshBasicMaterial({ map: blurred(img, 160, 6), color: 0x5a4a3a, transparent: true, depthWrite: false }));
      bg.position.set(0, 0, -i * GAP - 3.2);
      this.scene.add(bg, mesh);
      this.plates[i] = { p, mesh, bg, W, H: HP, img, dimg, depth: pixelsOf(dsm) };
      onEach && onEach();
    }));
    this.dust();
  }

  // ponto da prancha em coordenadas do mundo, uv com y para baixo
  at(i, u, v) {
    const P = this.plates[i];
    const d = P.depth.get(u, v);
    return new THREE.Vector3((u - 0.5) * P.W, (0.5 - v) * P.H, -i * GAP + (d - 0.35) * DA);
  }

  dust() {
    const N = 2600, pos = new Float32Array(N * 3), rnd = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const k = Math.floor(Math.random() * PLATES.length);
      pos.set([(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 7, -k * GAP + 0.4 + Math.random() * 3.4], i * 3); rnd[i] = Math.random();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
    this.dustMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, px: { value: 1 }, focus: { value: 3 }, amt: { value: 1 } },
      vertexShader: `attribute float rnd; uniform float time, px, focus; varying float vA; varying float vS;
        void main(){ vec3 p = position; float t = time*.06 + rnd*40.;
          p += vec3(sin(t*1.3 + rnd*9.)*.35, sin(t*.9)*.5 + mod(time*.05*(.5 + rnd), 2.) - 1., cos(t*1.1)*.3);
          vec4 mv = modelViewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*mv;
          float d = -mv.z; float coc = abs(d - focus)*7.*px;
          gl_PointSize = clamp((1.2 + rnd*1.8)*px*2./max(d, .1) + coc, 1., 26.*px);
          vS = clamp(coc/(10.*px), 0., 1.);
          vA = (.35 + .65*rnd)*smoothstep(.2, .8, d)*smoothstep(9., 4., d)*(.6 + .4*sin(time*2. + rnd*30.)) / (1. + vS*6.); }`,
      fragmentShader: `uniform float amt; varying float vA; varying float vS; void main(){ float r = length(gl_PointCoord - .5)*2.; if(r > 1.) discard;
          float k = mix(1. - r*r, 1. - smoothstep(.7, 1., r), vS); gl_FragColor = vec4(vec3(1., .78, .42)*k*vA*amt, 1.); }`,
    });
    this.dustPts = new THREE.Points(g, this.dustMat); this.dustPts.frustumCulled = false;
    this.scene.add(this.dustPts);
  }

  update(time, focusDist, light, fadeFn) {
    this.plates.forEach((P, i) => {
      const u = P.mesh.material.uniforms;
      u.time.value = time; u.focus.value = focusDist; u.light.value.copy(light); u.camP.value.copy(this.cam.position);
      u.fade.value = fadeFn(i);
      P.mesh.visible = u.fade.value > 0.001;
      P.bg.visible = P.mesh.visible; P.bg.material.opacity = u.fade.value;
    });
    this.dustMat.uniforms.time.value = time; this.dustMat.uniforms.focus.value = focusDist;
  }
}

// relevo suavizado: sem degraus, o papel dobra em vez de rasgar
function softDepth(img, px) {
  const k = document.createElement('canvas'); k.width = img.width; k.height = img.height;
  const x = k.getContext('2d'); x.drawImage(img, 0, 0); x.filter = `blur(${px}px)`; x.drawImage(img, 0, 0); x.filter = 'none';
  return k;
}

function pixelsOf(img) {
  const w = img.width, h = img.height, k = document.createElement('canvas'); k.width = w; k.height = h;
  const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, w, h).data;
  return { get: (u, v) => d[(Math.min(h - 1, Math.max(0, Math.round(v * (h - 1)))) * w + Math.min(w - 1, Math.max(0, Math.round(u * (w - 1))))) * 4] / 255 };
}
