// Ouroboros gravado a buril, em SVG: contorno, escamas do ventre em hachura transversal,
// sombra do lado de dentro em hachura curta, cabeça com mandíbula aberta mordendo a cauda.
// A gravação avança com o carregamento: cada traço tem seu t ao longo do corpo.
const NS = 'http://www.w3.org/2000/svg';
const R = 39, W0 = 6.6, TH0 = -Math.PI / 2, HEAD = 0.52; // HEAD: arco da cabeça em radianos
const f = (n) => n.toFixed(2);

export function buildMark(svg) {
  svg.setAttribute('viewBox', '-56 -56 112 112');
  const g = document.createElementNS(NS, 'g'); svg.appendChild(g);
  const items = [];
  const line = (pts, t, cls, w = 0.42) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', 'M' + pts.map((q) => f(q[0]) + ' ' + f(q[1])).join('L'));
    p.setAttribute('stroke-width', w); p.setAttribute('class', cls || ''); p.setAttribute('pathLength', '1');
    g.appendChild(p); items.push({ el: p, t }); return p;
  };
  const P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];

  // o corpo vai da nuca (t=0, no alto) até a ponta da cauda, que entra na boca
  const span = Math.PI * 2 - HEAD * 0.55;
  const ang = (t) => TH0 + t * span;
  const wid = (t) => W0 * (1 - 0.9 * Math.pow(t, 1.7)) + 0.35;
  const wob = (t) => 0.9 * Math.sin(t * Math.PI * 7) * (1 - t); // o corpo ondula, não é um anel de compasso
  const N = 220;
  const edge = (s) => { const pts = []; for (let i = 0; i <= N; i++) { const t = i / N; pts.push(P(ang(t), R + wob(t) + s * wid(t))); } return pts; };
  // contornos: o de fora mais grosso, como a linha de sombra do buril
  line(edge(1), 0, 'c', 0.75); line(edge(-1), 0, 'c', 0.5);

  // escamas do ventre: traços transversais, levemente curvos, espaçamento que acompanha a largura
  let t = 0.012, k = 0;
  while (t < 0.985) {
    const a = ang(t), w = wid(t), r0 = R + wob(t), bend = 0.018 * (1 - t);
    const pts = []; for (let i = 0; i <= 6; i++) { const s = -1 + i / 3; pts.push(P(a + bend * (1 - s * s), r0 + s * w * 0.96)); }
    // ritmo de buril: escama inteira, meia escama do lado de fora
    if (k % 2 === 0) line(pts, t, 'h', 0.34 + 0.16 * (1 - t)); else line(pts.slice(3), t, 'h', 0.3 + 0.12 * (1 - t));
    // sombra do lado de dentro: meia-hachura entre duas escamas
    if (k % 1 === 0) { const a2 = a + (0.9 + 1.6 * wid(t) / W0) * 0.012, w2 = wid(t); line([P(a2, r0 - w2 * 0.95), P(a2, r0 - w2 * 0.2)], t, 'h s', 0.3); }
    t += (0.9 + 1.6 * wid(t) / W0) * 0.0042; k++;
  }
  // dois fios longitudinais: a faixa escura do dorso
  for (const sd of [0.3, -0.5]) { const pts = []; for (let i = 0; i <= N; i++) { const tt = i / N * 0.97; pts.push(P(ang(tt), R + wob(tt) + sd * wid(tt))); } line(pts, 0, 'c s', 0.3); }
  // espinha dorsal pontilhada
  for (let i = 0; i < 24; i++) { const tt = 0.03 + i / 24 * 0.8; const a = ang(tt), r0 = R + wob(tt) + wid(tt) * 0.5; line([P(a, r0), P(a + 0.004, r0)], tt, 'd', 0.9); }

  // cabeça: da nuca para trás (ângulo decrescente), crânio largo, focinho, boca aberta
  const hp = (s, side) => {
    // s: 0 nuca → 1 ponta do focinho; side: +1 maxila (fora), -1 mandíbula (dentro)
    const a = TH0 - s * HEAD;
    const skull = W0 * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, s * 1.15))) * (1 - Math.pow(s, 3.2) * 0.8);
    const gap = s > 0.5 ? (s - 0.5) / 0.5 : 0, jaw = side > 0 ? 1 : 0.86;
    return P(a, R + side * (skull * jaw) + side * gap * 0.4);
  };
  const lip = (s, side) => { const a = TH0 - s * HEAD, gap = Math.max(0, (s - 0.5) / 0.5); return P(a, R + side * (0.3 + gap * 2.6 * Math.sqrt(gap))); };
  const M = 40, up = [], lo = [], ul = [], ll = [];
  for (let i = 0; i <= M; i++) { const s = i / M; up.push(hp(s, 1)); lo.push(hp(s, -1)); if (s >= 0.5) { ul.push(lip(s, 1)); ll.push(lip(s, -1)); } }
  line(up.concat([lip(1, 1)]), 0, 'c', 0.8); line(lo.concat([lip(1, -1)]), 0, 'c', 0.6);
  line(ul, 0, 'c', 0.5); line(ll, 0, 'c', 0.5);
  // hachura da cabeça: transversal no crânio, cruzada na maxila
  for (let i = 1; i < 34; i++) {
    const s = i / 34; if (s > 0.94) break;
    const a = TH0 - s * HEAD, o = hp(s, 1), n = hp(s, -1);
    const ro = Math.hypot(o[0], o[1]), rn = Math.hypot(n[0], n[1]);
    if (s < 0.5) line([P(a, rn + 0.4), P(a, ro - 0.4)], 0, 'h', 0.3);
    else { const ru = Math.hypot(...lip(s, 1)), rl = Math.hypot(...lip(s, -1)); line([P(a, ru + 0.3), P(a, ro - 0.3)], 0, 'h', 0.3); line([P(a, rn + 0.3), P(a, rl - 0.3)], 0, 'h s', 0.28); }
  }
  // arcada do olho e o olho, com um ponto de luz
  const ea = TH0 - 0.36 * HEAD, er = R + W0 * 0.72;
  const ring = (cx, cy, r, n = 18) => { const pts = []; for (let i = 0; i <= n; i++) pts.push([cx + Math.cos(i / n * 6.2832) * r, cy + Math.sin(i / n * 6.2832) * r]); return pts; };
  const [ex, ey] = P(ea, er);
  line(ring(ex, ey, 2.1), 0, 'c', 0.55);
  const pu = document.createElementNS(NS, 'circle'); pu.setAttribute('cx', f(ex)); pu.setAttribute('cy', f(ey)); pu.setAttribute('r', '1.15'); pu.setAttribute('class', 'pu'); g.appendChild(pu);
  const brow = []; for (let i = 0; i <= 10; i++) { const s = 0.2 + i / 10 * 0.3; brow.push(P(TH0 - s * HEAD, R + W0 * (1.08 + 0.3 * Math.sin(Math.PI * i / 10)))); }
  line(brow, 0, 'c', 0.45);

  // dentes: três pequenos ganchos na maxila, sobre a cauda
  for (const s of [0.66, 0.78, 0.9]) { const a = TH0 - s * HEAD, r = Math.hypot(...lip(s, 1)); line([P(a, r), P(a + 0.012, r - 0.9)], 0.99, 'c', 0.4); }

  // estado de gravação
  let last = -1;
  const set = (p) => {
    if (Math.abs(p - last) < 0.002) return; last = p;
    for (const it of items) {
      const c = it.el.getAttribute('class');
      if (c.startsWith('c')) it.el.style.strokeDashoffset = String(1 - Math.min(1, p * 1.15));
      else it.el.style.opacity = it.t < p ? '' : '0';
    }
    svg.classList.toggle('closed', p >= 1);
  };
  set(0);
  return { set };
}
