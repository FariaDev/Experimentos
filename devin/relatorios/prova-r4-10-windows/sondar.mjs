import {ClienteCdp} from '../../../summa-nativo/tauri/scripts/captura-cdp.mjs';

const [lado, acao = 'medir', alvo] = process.argv.slice(2);
const porta = {fiel: 9373, porte: 9374}[lado];
if (!porta) throw new Error('Uso: node sondar.mjs <fiel|porte> [medir|clicar|texto|tecla] [seletor|texto|tecla]');
const r = await fetch(`http://127.0.0.1:${porta}/json/list`);
const pagina = (await r.json()).find(({type, title}) => type === 'page' && /^Summa/.test(title));
if (!pagina) throw new Error('Janela Summa ausente no CDP local.');
const cdp = new ClienteCdp(pagina.webSocketDebuggerUrl);
await cdp.conectar();
try {
  await cdp.esperar('matéria sintética', `document.title.includes('Curso sintético R4-10') || document.title === 'Summa — Livre'`);
  if (acao === 'clicar') {
    const {x, y} = await cdp.avaliar(`(() => {
      const el = document.querySelector(${JSON.stringify(alvo)});
      if (!el || !el.checkVisibility() || el.disabled) throw Error('Controle indisponível: ' + ${JSON.stringify(alvo)});
      const r = el.getBoundingClientRect();
      return {x: r.x + r.width / 2, y: r.y + r.height / 2};
    })()`);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await cdp.enviar('Input.dispatchMouseEvent', {type, x, y, button: 'left', clickCount: 1});
    }
  } else if (acao === 'texto') {
    await cdp.enviar('Input.insertText', {text: alvo});
  } else if (acao === 'tecla') {
    const codes = {Enter: 13, Escape: 27};
    if (!codes[alvo]) throw new Error('Tecla não suportada.');
    for (const type of ['keyDown', 'keyUp']) {
      await cdp.enviar('Input.dispatchKeyEvent', {type, key: alvo, code: alvo, windowsVirtualKeyCode: codes[alvo]});
    }
  } else if (acao === 'medir') {
    console.log(JSON.stringify(await cdp.avaliar(`(() => {
      const ler = el => {
        if (!el) return null;
        const {x,y,width,height} = el.getBoundingClientRect();
        const {color, backgroundColor, colorScheme} = getComputedStyle(el);
        return {caixa:[x,y,width,height], color, backgroundColor, colorScheme, texto:el.innerText?.trim().slice(0,220),
          title:el.title, disabled:el.disabled, foco:el===document.activeElement, valor:el.value};
      };
      const seletores = ['html','body','#chat','#composer','#prompt','#send','#check','#tutor-state','#theme-mode',
        '[id*=support]', '[id*=titlebar]', '[class*=titlebar]', 'textarea', 'button'];
      return {titulo:document.title, visibilidade:document.visibilityState, viewport:[innerWidth,innerHeight,devicePixelRatio],
        regioes:Object.fromEntries(seletores.map(s=>[s,[...document.querySelectorAll(s)].filter(el=>el.checkVisibility()).map(ler)
          .filter(e=>s!=='button'||e.title||e.texto).slice(0,80)]))};
    })()`), null, 2));
  } else throw new Error(`Ação desconhecida: ${acao}`);
} finally {
  cdp.ws.close();
}
