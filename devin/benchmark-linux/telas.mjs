export const passos = [
  ['Mesa', 'Caderno', '#course-tabs [data-id="review"]'],
  ['Caderno', 'Livros', '#livros-tab'],
  ['Livros', 'Livre', '#course-tabs [data-id="mesa-free"]'],
  ['Livre', 'Mesa', '#course-tabs [data-id="curso-notas"], #course-pop [data-id="curso-notas"]'],
  ['Mesa', 'Plano', '.study-plan-trigger'],
  ['Plano', 'Mesa', '.study-plan-trigger'],
  ['Mesa', 'Ajustes', '#settings-pop [role="menuitem"]'],
  ['Ajustes', 'Mesa', '#settings-dialog button[value="cancel"], #settings-dialog button[value="close"]'],
  ['Mesa', 'GeoGebra', '#course-tabs [data-id="geogebra"]'],
  ['GeoGebra', 'Mesa', '#course-tabs [data-id="curso-notas"], #course-pop [data-id="curso-notas"]'],
];

export async function medirPasso(origem, destino, seletor) {
  const $ = (s) => document.querySelector(s);
  const visivel = (el) => el?.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
  const ativo = (id) => !!$(`#course-tabs [data-id="${id}"].active:not(:disabled)`);
  const naTela = {
    Mesa: () => ativo('curso-notas') && !visivel($('#review-view')) && !visivel($('#livros-shelf'))
      && !visivel($('#ggb-bar')) && !$('#study-plan-menu.open') && !$('#settings-dialog').open,
    Caderno: () => visivel($('#review-view')) && $('#review-view').childElementCount > 0,
    Livros: () => visivel($('#livros-shelf')) && $('#livros-grid').childElementCount > 0,
    Livre: () => ativo('mesa-free') && (visivel($('#free-empty')) || visivel($('#free-bar'))),
    Plano: () => !!$('#study-plan-menu.open') && $('#study-plan-pop').childElementCount > 0,
    Ajustes: () => $('#settings-dialog').open && $('#settings-tabs').childElementCount > 0,
    GeoGebra: () => visivel($('#ggb-bar')) && $('#references').classList.contains('ggb'),
  };
  if (!naTela[origem]() || naTela[destino]()) throw new Error(`Origem inválida: ${origem} → ${destino}`);
  const quadro = () => new Promise((resolve) => requestAnimationFrame(resolve));
  if (destino === 'Ajustes') {
    $('#settings-trigger').click();
    await quadro();
  } else if (seletor.includes('#course-pop') && !visivel($('#course-tabs [data-id="curso-notas"]'))) {
    $('#course-menu .nav-trigger').click();
    await quadro();
  }
  const buscarAlvo = () => {
    const alvos = [...document.querySelectorAll(seletor)].filter((el) => visivel(el) && !el.disabled);
    return destino === 'Ajustes' ? alvos.find((el) => /configura/i.test(el.textContent)) : alvos[0];
  };
  const limite = performance.now() + 8000;
  let alvo = buscarAlvo();
  while (!alvo && performance.now() < limite) {
    await quadro();
    alvo = buscarAlvo();
  }
  if (!alvo) throw new Error(`Alvo indisponível: ${origem} → ${destino} (${seletor})`);
  const inicio = performance.now();
  alvo.click();
  do {
    await quadro();
    if (performance.now() - inicio > 8000) throw new Error(`Destino não apareceu: ${origem} → ${destino}`);
  } while (!naTela[destino]());
  await quadro();
  return Math.round((performance.now() - inicio) * 10) / 10;
}

export function lerBoot() {
  const marca = (nome) => {
    const item = performance.getEntriesByName(nome, 'mark')[0];
    return item ? performance.timeOrigin + item.startTime : null;
  };
  const curso = document.querySelector('#course-tabs [data-id="curso-notas"].active');
  return {
    interativo: marca('summa:interactive'),
    pintura: marca('summa:first-paint'),
    curso: curso?.textContent.trim(),
    largura: innerWidth,
    altura: innerHeight,
    escala: devicePixelRatio,
    compositor: !!document.querySelector('#composer-field')?.getClientRects().length,
  };
}
