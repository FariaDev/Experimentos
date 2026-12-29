// @ts-check
/* Ordem da abertura: formatar uma conversa longa segura a tela por uns 400 ms,
   então a primeira página do PDF passa na frente. PDF lento, com erro ou fora
   da tela não segura a conversa. */
export const PDF_FIRST_MS=1000;

/**
 * Desenha a conversa guardada depois da primeira página do PDF.
 * @param {{loads: Promise<any>[], pageDrawn: () => boolean, readerVisible: () => boolean, isCurrent: () => boolean, listEmpty: () => boolean, draw: () => void, limitMs?: number}} facts
 *   `isCurrent`: ninguém trocou de matéria; `listEmpty`: o connect ou uma mensagem nova não chegou antes (valem mais que a cópia do disco)
 * @returns {Promise<boolean>} se desenhou
 * @example await drawAfterPdf({loads: [], pageDrawn: () => false, readerVisible: () => false, isCurrent: () => true, listEmpty: () => true, draw}) // true
 */
export async function drawAfterPdf({loads,pageDrawn,readerVisible,isCurrent,listEmpty,draw,limitMs=PDF_FIRST_MS}){
 if(loads.length){
  let late=false,timer;
  const limit=new Promise(resolve=>{timer=setTimeout(()=>{late=true;resolve(null);},limitMs);});
  const page=async()=>{while(!late&&readerVisible()&&!pageDrawn())await new Promise(resolve=>setTimeout(resolve,16));};
  await Promise.race([Promise.allSettled(loads).then(page),limit]);
  clearTimeout(timer);
 }
 if(!isCurrent()||!listEmpty())return false;
 draw();
 return true;
}
