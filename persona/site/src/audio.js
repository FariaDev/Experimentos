// Som. A faixa (lá menor) é a base; por cima, sintetizados afinados com ela.
// Tudo passa por um reverb de convolução gerado aqui (cauda de ~7 s, estéreo descorrelacionado),
// e, nos grandes momentos, por um segundo, de 16 s, mais escuro.

// "slowed": a faixa toca a 2^(-4/12) ≈ 0,794 da velocidade, com a altura caindo junto (lá menor vira fá menor).
// Todos os sintetizados são transpostos pelo mesmo intervalo.
export const TR = -4, RATE = Math.pow(2, TR / 12);
const A = 55 * RATE;
const hz = (semi) => 440 * Math.pow(2, (semi + TR) / 12);
// laço da faixa, em segundos da faixa: sai antes do fade final, volta num trecho de mesmo corpo
const LOOP_OUT = 262, LOOP_IN = 34, XF = 9;

export class Sound {
  constructor() { this.on = false; this.ctx = null; this.stir = 0; this.wind = 0; }

  init(musicUrl) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
    // limitador no fim da cadeia: o clímax dourado (corredor → larva) passava um pouco de 0 dBFS e estalava
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    master.connect(comp).connect(lim).connect(ctx.destination);
    if (import.meta.env.DEV) { this.an = ctx.createAnalyser(); this.an.fftSize = 8192; lim.connect(this.an); }
    this.master = master;
    // reverb
    // os primeiros 2,2 s da sala de 9,5 s, convolvidos; a cauda vem de uma rede de atraso (ver fdn)
    const rev = ctx.createConvolver(); rev.buffer = this.ir(9.5, 2.4, 0.92, 2.2);
    const revIn = ctx.createGain(); revIn.gain.value = 1; const revOut = ctx.createGain(); revOut.gain.value = 0.55;
    const revC = ctx.createGain(); revC.gain.value = rev.buffer.comp;
    revIn.connect(rev).connect(revC).connect(revOut).connect(master);
    this.fdn(revC, revOut, 11, 1.1, 3500, 1.2); // calibrado: a energia segundo a segundo segue a sala de 9,5 s até ~8 s
    this.rev = revIn; this.revOut = revOut;
    // abismo: segundo reverb, cauda de ~16 s, escuro, com pré-atraso; abre nos grandes momentos.
    // Convolver uma cauda de 16 s custava quase um núcleo de CPU inteiro (e, num notebook, essa
    // energia sai da GPU integrada: o corredor caía para 45 fps). Agora: um trecho curto convolvido
    // dá a densidade, e uma rede de oito linhas de atraso realimentadas, com um polo de amortecimento
    // em cada uma, carrega a cauda, que escurece a cada volta como a antiga
    const deepIn = ctx.createGain(); deepIn.gain.value = 1; const pre = ctx.createDelay(0.5); pre.delayTime.value = 0.09;
    const deep = ctx.createConvolver(); deep.buffer = this.ir(0.8, 1.1, 0.97);
    const deepOut = ctx.createGain(); deepOut.gain.value = 0;
    deepIn.connect(pre).connect(deep);
    const early = ctx.createGain(); early.gain.value = 0.5; deep.connect(early).connect(deepOut);
    this.fdn(deep, deepOut, 34, 5.2); // calibrado contra a cauda antiga: mesma energia nos primeiros 10 s
    deepOut.connect(master);
    this.deepOut = deepOut;
    // música: dois tocadores que se revezam. A faixa (5:51) termina num fade de quase um minuto;
    // antes dele, o outro tocador entra do meio da faixa em crossfade longo, e o laço não se ouve
    const src = ctx.createGain();
    this.els = [0, 1].map(() => {
      const el = new Audio(musicUrl); el.crossOrigin = 'anonymous'; el.preload = 'auto';
      el.preservesPitch = false; el.mozPreservesPitch = false; el.webkitPreservesPitch = false; el.playbackRate = RATE; el.defaultPlaybackRate = RATE;
      const g = ctx.createGain(); g.gain.value = 0; ctx.createMediaElementSource(el).connect(g).connect(src);
      el.addEventListener('ended', () => this.cross(LOOP_IN));
      return { el, g };
    });
    this.cur = 0; this.el = this.els[0].el; this.xf = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = 0.3;
    const mg = ctx.createGain(); mg.gain.value = 0.85;
    const msend = ctx.createGain(); msend.gain.value = 0.35;
    // sala ao lado: a faixa toca numa sala pequena e chega através da parede. A parede come
    // o agudo, deixa o grave e um corpo em torno de 160 Hz; o que vaza ainda pega o nosso eco
    const near = ctx.createGain(); near.gain.value = 1;
    const small = ctx.createConvolver(); small.buffer = this.ir(1.3, 3.2, 0.55);
    const smallMix = ctx.createGain(); smallMix.gain.value = 0.7;
    const wall = ctx.createBiquadFilter(); wall.type = 'lowpass'; wall.frequency.value = 700; wall.Q.value = 0.6;
    const wall2 = ctx.createBiquadFilter(); wall2.type = 'lowpass'; wall2.frequency.value = 1600; wall2.Q.value = 0.4;
    const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 160; body.Q.value = 0.9; body.gain.value = 5;
    const far = ctx.createGain(); far.gain.value = 0;
    const mix = ctx.createGain();
    src.connect(lp); lp.connect(near).connect(mix);
    lp.connect(wall); lp.connect(small).connect(smallMix).connect(wall);
    wall.connect(wall2).connect(body).connect(far).connect(mix);
    mix.connect(mg).connect(master); mix.connect(msend).connect(revIn);
    const dsend = ctx.createGain(); dsend.gain.value = 0; mix.connect(dsend).connect(deepIn);
    this.musicLP = lp; this.musicG = mg; this.musicSend = msend; this.deepSend = dsend; this.near = near; this.far = far;
    // fx bus
    const fx = ctx.createGain(); fx.gain.value = 0.9; fx.connect(master);
    const fxs = ctx.createGain(); fxs.gain.value = 1; fx.connect(fxs).connect(revIn);
    const fxd = ctx.createGain(); fxd.gain.value = 0.7; fx.connect(fxd).connect(deepIn);
    this.fx = fx;
    // vento: ruído rosa filtrado, sobe com a velocidade do scroll
    const nb = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = nb.getChannelData(c); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2) * 0.6; } }
    this.noiseBuf = nb;
    const wn = ctx.createBufferSource(); wn.buffer = nb; wn.loop = true;
    const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = 0.8;
    const wg = ctx.createGain(); wg.gain.value = 0;
    wn.connect(wf).connect(wg).connect(master); wg.connect(revIn); wn.start();
    this.windF = wf; this.windG = wg;
    // drone grave em lá, muito baixo: dá corpo ao escuro
    const dg = ctx.createGain(); dg.gain.value = 0; const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 220;
    [[A, 0.5], [A * 1.5, 0.18], [A * 2, 0.12]].forEach(([f, v], i) => { const o = ctx.createOscillator(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = i * 2 - 1; const g = ctx.createGain(); g.gain.value = v; o.connect(g).connect(dlp); o.start(); });
    dlp.connect(dg).connect(master); dg.connect(revIn);
    this.drone = dg;
  }

  // rede de atraso realimentada (FDN, matriz de Householder): oito linhas de comprimentos primos entre si,
  // cada uma com ganho para o tempo de queda rt (−60 dB) e um polo que come o agudo a cada volta
  fdn(input, out, rt, level, damp = 2400, lag = 0) {
    const ctx = this.ctx;
    if (lag) { const l = ctx.createDelay(lag + 0.1); l.delayTime.value = lag; input.connect(l); input = l; }
    const SR = ctx.sampleRate, D = [0.0531, 0.0677, 0.0791, 0.0937, 0.1049, 0.1181, 0.1327, 0.1453];
    const N = D.length, sum = ctx.createGain(); sum.gain.value = -2 / N;
    const merge = ctx.createChannelMerger(2), og = ctx.createGain(); og.gain.value = level;
    const a = Math.exp(-2 * Math.PI * damp / SR); // um polo: o agudo morre primeiro
    D.forEach((d, i) => {
      const inj = ctx.createGain(); inj.gain.value = (i % 3 ? 1 : -1) / Math.sqrt(N);
      const fb = ctx.createGain(); fb.gain.value = Math.pow(10, (-3 * d) / rt);
      const dl = ctx.createDelay(0.2); dl.delayTime.value = Math.round(d * SR) / SR;
      const lp1 = ctx.createIIRFilter([1 - a], [1, -a]);
      input.connect(inj).connect(fb); fb.connect(dl).connect(lp1);
      lp1.connect(fb); lp1.connect(sum); sum.connect(fb);
      const sg = ctx.createGain(); sg.gain.value = i & 2 ? -1 : 1; lp1.connect(sg).connect(merge, 0, i & 1);
    });
    merge.connect(og).connect(out);
  }

  // resposta de sala: ruído que escurece com o tempo. stop corta a cauda (com um fade curto); como o
  // ConvolverNode normaliza pela potência média, cortar a cauda baixaria o som: b.comp devolve o nível
  ir(sec, decay, dark = 0.92, stop = sec) {
    const ctx = this.ctx, SR = ctx.sampleRate, n = Math.floor(SR * sec), m = Math.min(n, Math.floor(SR * stop)), fo = SR * 0.4;
    const b = ctx.createBuffer(2, m, SR); let ef = 0, et = 0;
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n, k = 0.35 + 0.6 * t; // a cauda escurece com o tempo
        lp = lp + (Math.random() * 2 - 1 - lp) * (1 - k * dark);
        let v = lp * Math.pow(1 - t, decay) * (i < SR * 0.012 ? i / (SR * 0.012) : 1); ef += v * v;
        if (i >= m) continue;
        if (m < n) v *= Math.min(1, (m - i) / fo);
        d[i] = v; et += v * v;
      }
    }
    b.comp = Math.sqrt((et / m) / (ef / n));
    return b;
  }

  async start() {
    if (!this.ctx) return;
    await this.ctx.resume();
    const [a, b] = this.els;
    a.g.gain.value = 1;
    try { a.el.playbackRate = RATE; await a.el.play(); a.el.playbackRate = RATE; } catch (e) { /* sem música, os sintetizados seguem */ }
    // o segundo tocador precisa ser liberado ainda dentro do gesto
    b.el.play().then(() => b.el.pause()).catch(() => {});
    this.master.gain.setTargetAtTime(0.9, this.ctx.currentTime, 1.5);
    this.on = true;
  }
  mute(m) {
    if (!this.ctx) return;
    this.on = !m;
    this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.4);
    const e = this.els[this.cur].el;
    if (m) setTimeout(() => { if (!this.on) this.els.forEach((x) => x.el.pause()); }, 1200); else e.play().catch(() => {});
  }

  // troca de tocador: o outro entra em 'at' e os dois se cruzam em XF segundos (potência constante)
  cross(at, dur = XF) {
    if (!this.ctx || this.xf) return;
    const A = this.els[this.cur], B = this.els[1 - this.cur], t = this.ctx.currentTime;
    this.xf = 1; this.cur = 1 - this.cur; this.el = B.el;
    try { B.el.currentTime = at; } catch (e) { /* ainda sem metadados */ }
    B.el.playbackRate = RATE; B.el.play().catch(() => {});
    const n = 24, up = new Float32Array(n), dn = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1); up[i] = Math.sin(x * Math.PI / 2); dn[i] = Math.cos(x * Math.PI / 2); }
    B.g.gain.cancelScheduledValues(t); A.g.gain.cancelScheduledValues(t);
    B.g.gain.setValueCurveAtTime(up.map((v) => v * 1), t + 0.05, dur); A.g.gain.setValueCurveAtTime(dn.map((v) => v * Math.max(0.001, A.g.gain.value)), t + 0.05, dur);
    setTimeout(() => { A.el.pause(); this.xf = 0; }, (dur + 0.4) * 1000);
  }
  // chamado a cada quadro: vigia o fim da faixa
  tick() {
    if (!this.on || this.xf) return;
    const e = this.els[this.cur].el;
    if (!e.paused && e.currentTime > LOOP_OUT) this.cross(LOOP_IN);
  }
  // a peça recomeçou: a música também, do começo, sem corte
  restart() { if (this.on) this.cross(0, 6); }

  // nota de piano grave (martelo + parciais levemente inarmônicas)
  strike(semi, vel = 1, when = 0) {
    if (!this.on) return; const ctx = this.ctx, t = ctx.currentTime + when, f = hz(semi);
    const out = ctx.createGain(); out.gain.value = 0.22 * vel; out.connect(this.fx);
    for (let h = 1; h <= 7; h++) {
      const fh = f * h * Math.sqrt(1 + 0.0004 * h * h), o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = fh; o.type = 'sine';
      const a = 1 / (h * h * 0.7 + 0.3), dec = 7 / Math.pow(h, 0.7);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(a * 0.35, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(g).connect(out); o.start(t); o.stop(t + dec + 0.1);
    }
    const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = f * 4; nf.Q.value = 1.5;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.25, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    n.connect(nf).connect(ng).connect(out); n.start(t, Math.random() * 2); n.stop(t + 0.1);
  }

  // sino (parciais de sino de igreja: hum, prime, terça menor, quinta, nominal...)
  bell(semi, vel = 1, when = 0, len = 9) {
    if (!this.on) return; const ctx = this.ctx, t = ctx.currentTime + when, f = hz(semi);
    const out = ctx.createGain(); out.gain.value = 0.11 * vel; out.connect(this.fx);
    [[0.5, 0.6, 1.4], [1, 0.9, 1], [1.19, 0.55, 0.8], [1.5, 0.35, 0.6], [2, 0.6, 0.55], [2.51, 0.25, 0.35], [2.66, 0.2, 0.3], [3.01, 0.15, 0.25], [4.1, 0.1, 0.15]].forEach(([r, a, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * r;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + len * d);
      o.connect(g).connect(out); o.start(t); o.stop(t + len * d + 0.1);
    });
  }

  // tambor de procissão: pele grande e frouxa, afinada no fá grave da faixa. O corpo cai de altura
  // no ataque (a pele estica e solta), um segundo modo da membrana, e o tapa da baqueta abafada
  drum(when = 0, vel = 1, hi = 0) {
    if (!this.on) return; const ctx = this.ctx, t = Math.max(ctx.currentTime, when);
    const f = hz(-36 + (hi ? 7 : 0)), out = ctx.createGain(); out.gain.value = 0.55 * vel; out.connect(this.fx);
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f * 2.1, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + (hi ? 0.6 : 1.3));
    o.connect(g).connect(out); o.start(t); o.stop(t + 1.4);
    const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.frequency.setValueAtTime(f * 1.59 * 1.6, t); o2.frequency.exponentialRampToValueAtTime(f * 1.59, t + 0.05);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(0.28, t + 0.004); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o2.connect(g2).connect(out); o2.start(t); o2.stop(t + 0.4);
    const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = hi ? 1800 : 900;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.7, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    n.connect(lp).connect(ng).connect(out); n.start(t, Math.random() * 2); n.stop(t + 0.1);
  }

  // corte da montagem: sem altura definida, para não brigar com a melodia. O buril morde o cobre
  // (um raspar curto e brilhante) sobre um baque grave na tônica
  cut(vel = 1) {
    if (!this.on) return; const ctx = this.ctx, t = ctx.currentTime;
    this.drum(t, 0.45 * vel);
    const out = ctx.createGain(); out.gain.value = 0.11 * vel; out.connect(this.fx);
    const n = ctx.createBufferSource(); n.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(5200 + Math.random() * 1800, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    n.connect(bp).connect(g).connect(out); n.start(t, Math.random() * 3); n.stop(t + 0.2);
  }

  // inspiração longa (ruído subindo) — usado antes de uma revelação
  swell(dur = 3, to = 3000) {
    if (!this.on) return; const ctx = this.ctx, t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    n.connect(f).connect(g).connect(this.fx); n.start(t); n.stop(t + dur + 0.8);
  }

  // acorde de chegada na luz
  chord(semis, vel = 1) { semis.forEach((s, i) => this.bell(s, vel * (i ? 0.6 : 1), i * 0.05, 12)); }

  // parâmetros contínuos por capítulo
  set({ cutoff = 18000, music = 0.85, drone = 0, wet = 0.55, wind = 0, send = 0.35, deep = 0, room = 0 }) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    // room: 0 aqui, 1 do outro lado da parede (a parede tira volume: compensa um pouco)
    this.near.gain.setTargetAtTime(Math.pow(1 - room, 1.5), t, 0.5);
    this.far.gain.setTargetAtTime(room * 1.5, t, 0.5);
    this.musicLP.frequency.setTargetAtTime(cutoff, t, 0.25);
    this.drone.gain.setTargetAtTime(drone, t, 0.6);
    this.revOut.gain.setTargetAtTime(wet, t, 0.6);
    this.musicSend.gain.setTargetAtTime(send + wind * 0.25, t, 0.8);
    this.musicG.gain.setTargetAtTime(music * (1 - Math.min(0.45, (send - 0.35) * 0.6)) * (1 - deep * 0.3), t, 0.8);
    this.deepSend.gain.setTargetAtTime(deep * 0.9, t, 1.2);
    this.deepOut.gain.setTargetAtTime(deep * 0.75, t, 1.2);
    this.windG.gain.setTargetAtTime(wind * 0.35, t, 0.15);
    this.windF.frequency.setTargetAtTime(300 + wind * 1400, t, 0.2);
  }
}
