// @ts-check
import {$,S,save,toast,updateContextSummary} from './state.mjs';
import {loadSidechat,mountSidechat,setSidechatVisible,sidechatElement} from './sidechat/sidechat-loader.mjs';
import {isDetachedSidechat,focusDetachedSidechat,attachSidechat,paintDetachButton,setDetachedWindowState,reopenDetachedSidechat} from './sidechat/sidechat-detach.mjs';

/* ---------------------------------------------------------------------------
   O segundo lugar da folha: o PDF aberto ao lado (`tabs.mjs`) e a conversa à
   parte dividem o espaço à direita do primeiro leitor. "Lado a lado" na tira
   abre e fecha o PDF (`toggleReferencePanel`); a conversa abre e fecha pelo
   cabeçalho do tutor e pelo dela (`toggleSidechat`).

   - O painel 2 NÃO é recriado: ele é movido uma vez para dentro do
     `#support-slot` (o `loadCourse` recria os painéis a cada matéria) e depois
     só recebe `hidden` — documento, página, zoom e rolagem sobrevivem.
   - Quem estava aberto (PDF ao lado ou conversa) fica por matéria em
     `localStorage` (`mesa.support`); o PDF ao lado também vai no estado salvo,
     em `tabs.beside`, que tem a última palavra sobre ele.
   - Em janela com menos de 900 px só cabe uma folha: o segundo sai de vista
     sem gravar nada, e volta quando a janela alarga.
   --------------------------------------------------------------------------- */

const KEY='mesa.support';
export const supportState={courseId:'',formLabel:'Formulário',tab:'form',open:true,ready:false,detachedPref:false};
let slot=null,body=null,sidechatRequested=false;
/** @type {Element|null} */
let sidechatFocusFrom=null;
/* Onde a área de apoio estava antes de o chat abrir (para fechar devolver). */
/** @type {{tab:string,open:boolean}|null} */
let chatBefore=null;

const janelaEstreita=typeof window!=='undefined'&&window.matchMedia?window.matchMedia('(max-width:899px)'):null;
const estreita=()=>!!janelaEstreita?.matches;
janelaEstreita?.addEventListener?.('change',()=>apply());

function readStore(){
 try{const raw=JSON.parse(localStorage.getItem(KEY));return raw&&typeof raw==='object'?raw:{};}catch{return {};}
}
function persist(){
 if(!supportState.ready)return;
 try{
  const all=readStore();
  all[supportState.courseId]={tab:supportState.tab,open:supportState.open};
  localStorage.setItem(KEY,JSON.stringify(all));
 }catch{}
}
/** O que ficou aberto nesta matéria; `null` quando ela nunca foi mexida.
 * @param {string} courseId @returns {{tab: string, open: boolean}|null}
 * @example savedSupport('fis') // {tab: 'form', open: true} */
export function savedSupport(courseId){
 const saved=readStore()[courseId||''];
 return saved&&typeof saved==='object'&&(saved.tab==='form'||saved.tab==='chat')?{tab:saved.tab,open:!!saved.open}:null;
}

/* A matéria entra: a conversa à parte que ficou aberta volta; sem ela, vale o
   lado a lado das abas. */
/** @param {{courseId?: any, formLabel?: any, beside?: boolean, sidechatDetached?: any, sidechatAlwaysOnTop?: any}} [options] */
export function beginCourse({courseId,formLabel,beside,sidechatDetached,sidechatAlwaysOnTop}={}){
 sidechatFocusFrom=null;
 /* O chatBefore é da matéria anterior (#613). */
 chatBefore=null;
 supportState.courseId=courseId||'';
 supportState.formLabel=String(formLabel||'Formulário');
 /* Solto ao abrir a Mesa (#157, fatia 2): o desk.json manda; o chat abre e o
    attachPanels solta de novo na posição lembrada, com o por cima lembrado. */
 supportState.detachedPref=sidechatDetached===true;
 setDetachedWindowState({detached:supportState.detachedPref,alwaysOnTop:sidechatAlwaysOnTop===true});
 const saved=savedSupport(supportState.courseId);
 const chat=supportState.detachedPref||(saved?.tab==='chat'&&saved.open);
 supportState.tab=chat?'chat':'form';
 supportState.open=chat||beside===true;
 supportState.ready=true;
 apply();
}

/* O `loadCourse` chamou `#pdf-grid.replaceChildren()` e recriou os painéis: o
   slot volta ao fim da grade, o painel 2 entra no corpo e o chat lateral é
   montado uma vez (o mesmo nó sobrevive às trocas). */
export function attachPanels(panels,divider){
 const grid=$('#pdf-grid');
 if(!grid)return;
 ensureSlot(grid);
 const panel1=Array.isArray(panels)?panels[1]:null;
 if(panel1&&body)body.append(panel1.el);
 void divider;
 grid.append(slot);
 if(sidechatElement()&&!isDetachedSidechat()&&!document.body.classList.contains('sidechat-panel')&&sidechatElement().parentElement!==body)body.append(sidechatElement());
 apply();
 if(supportState.detachedPref)reopenDetachedSidechat();
}

function ensureSlot(grid){
 if(slot&&slot.isConnected)return;
 slot=document.createElement('div');
 slot.id='support-slot';
 slot.hidden=true;
 body=document.createElement('div');
 body.id='support-body';
 slot.append(body);
 grid.append(slot);
 if(sidechatElement()&&!isDetachedSidechat()&&!document.body.classList.contains('sidechat-panel'))body.append(sidechatElement());
}

/* Painel 2 escondido sem perder rolagem: desconecta o ResizeObserver antes de
   esconder (um observer vendo largura 0 sobrescreveria a posição) e no retorno
   re-observa e re-renderiza — o `render()` do próprio painel repõe
   `scrollX/scrollY` salvos. */
function setPanelVisible(panel,visible){
 if(!panel?.el)return;
 if(visible===!panel.el.hidden)return;
 if(!visible){
  if(panel.rememberScroll)panel.rememberScroll();
  panel._supportScroll={path:panel.path,x:panel.scrollX||0,y:panel.scrollY||0};
  try{panel.resize?.disconnect();}catch{}
  panel.el.hidden=true;
  return;
 }
 /* A aba pode ter trocado enquanto o leitor estava escondido. */
 const {path}=panel;
 const saved=panel._supportScroll?.path===path?panel._supportScroll:{x:panel.scrollX||0,y:panel.scrollY||0};
 panel.el.hidden=false;
 panel.scrollX=saved.x;panel.scrollY=saved.y;
 const restore=()=>{
  if(panel.el.hidden||panel.path!==path)return;
  panel.scrollX=saved.x;panel.scrollY=saved.y;
  const box=panel.q?.('.pdf-viewport');
  if(box){box.scrollLeft=saved.x;box.scrollTop=saved.y;}
 };
 try{panel.resize?.observe?.(panel.q('.pdf-viewport'));}catch{}
 requestAnimationFrame(restore);
 /* O ResizeObserver do painel mede a saída de `display:none` (0) e pode
    sobrescrever a posição depois; o render repõe, mas re-aplicamos a posição
    salva por alguns instantes até o layout estabilizar. */
 setTimeout(restore,250);
 setTimeout(()=>{restore();panel.updateCurrentPage?.();},700);
 /* O render agora mede largura 0 (o slot ainda está recolhido neste ponto do
    `apply`): quem redesenha na largura nova é o próximo frame. Sem isto, o
    ResizeObserver do painel — que gravou a largura nova ao esconder (#578) —
    acha que nada mudou ao reabrir e a página fica na largura antiga. */
 requestAnimationFrame(()=>{
  if(panel.el.hidden)return;
  if(panel.doc&&panel.render)panel.render();
  else restore();
 });
}

/**
 * Monta o chat lateral quando o import chega: no `body` ATUAL (o `attachPanels`
 * troca o corpo a cada matéria) e só se a área de apoio ainda está no modo
 * chat (#desempenho). O import lento é injetado para o teste.
 * @param {{load: () => Promise<unknown>, mount: (container: HTMLElement) => unknown,
 *   body: () => HTMLElement|null, isChatOpen: () => boolean}} deps
 * @returns {Promise<boolean>} true quando montou
 * @example await mountSidechatWhenLoaded({load: loadSidechat, mount: mountSidechat, body: () => body, isChatOpen: sidechatOpen});
 */
export async function mountSidechatWhenLoaded({load, mount, body, isChatOpen}){
 await load();
 const container = body();
 if(!container || !isChatOpen()) return false;
 await mount(container);
 return true;
}

/* O chat lateral entra no primeiro uso (#desempenho): até lá o `#sidechat` não
   existe. A aba Chat pede a carga; quando o import chega, o nó é montado no
   corpo da matéria que está na tela e o `apply` de novo mostra o painel. */
function syncSidechat(show){
 if(!show){setSidechatVisible(false);return;}
 if(sidechatElement()){setSidechatVisible(true);return;}
 if(!body||sidechatRequested)return;
 sidechatRequested=true;
 mountSidechatWhenLoaded({load:loadSidechat,mount:mountSidechat,body:()=>body,isChatOpen:sidechatOpen})
  .then(()=>{sidechatRequested=false;apply();if(supportState.detachedPref)reopenDetachedSidechat();})
  .catch(error=>{sidechatRequested=false;sidechatFocusFrom=null;toast(error?.message||String(error));});
}

function focusOpenedSidechat(show){
 if(!show||isDetachedSidechat()){sidechatFocusFrom=null;return;}
 if(!sidechatFocusFrom)return;
 const panel=sidechatElement();
 const entry=panel?.querySelector('#sidechat-composer:not([hidden]) #sidechat-prompt:not(:disabled)')
  ??panel?.querySelector('#sidechat-new:not([hidden]), #sidechat-more');
 if(!(entry instanceof HTMLElement))return;
 const focusFrom=sidechatFocusFrom;
 sidechatFocusFrom=null;
 if(document.activeElement===focusFrom)entry.focus({preventScroll:true});
}

/* O chat lateral na tela inteira (#193) é o MESMO nó, não um segundo chat: com
   o modo ligado e o lateral aberto, ele vira um painel fixo de 17.5rem na borda
   direita (a forma mora em `readers.css`, junto das regras da #192) e o corpo
   ganha `sidechat-panel`. `sidechat-docked` diz que a janela comporta coluna +
   painel: a coluna do tutor termina onde o painel começa. Sem espaço, o painel
   cobre a coluna em vez de espremê-la. Ao sair do modo, o nó volta ao corpo da
   área de apoio com o estado, as sessões e o DOM intactos. */
function placeFullSidechat(showChat){
 if(!supportState.ready)return;
 const panel=document.body.classList.contains('chat-full')&&showChat&&!isDetachedSidechat();
 document.body.classList.toggle('sidechat-panel',panel);
 if(!panel){
  document.body.classList.remove('sidechat-docked');
  const el=sidechatElement();
  if(el&&!isDetachedSidechat()&&body&&el.parentElement!==body)body.append(el);
  return;
 }
 const el=sidechatElement();
 if(!el)return;
 if(el.parentElement!==document.body)document.body.append(el);
 fitFullSidechat(el);
}

/* A decisão de encaixe usa a coluna da #192 (texto + recuo dos dois lados) e a
   calha da barra de rolagem; a largura vem do próprio painel, para não repetir
   o 17.5rem do CSS. */
function fitFullSidechat(el=sidechatElement()){
 if(!el||!document.body.classList.contains('sidechat-panel'))return;
 const root=getComputedStyle(document.documentElement);
 const reading=Number.parseFloat(root.getPropertyValue('--reading-column'))||0;
 const pad=Number.parseFloat(getComputedStyle(document.body).getPropertyValue('--space-5'))||0;
 const messages=$('#messages');
 const scrollbar=messages?Math.max(0,messages.getBoundingClientRect().width-messages.clientWidth):0;
 const room=window.innerWidth-el.getBoundingClientRect().width;
 document.body.classList.toggle('sidechat-docked',room>=reading+2*pad+scrollbar);
}

export function apply(){
 if(!supportState.ready)return;
 const grid=$('#pdf-grid');
 if(!grid)return;
 const showForm=supportState.open&&supportState.tab==='form'&&!estreita();
 const showChat=supportState.open&&supportState.tab==='chat';
 $('#references')?.classList.toggle('support-chat',showChat);
 /* O painel 2 é escondido/mostrado ANTES da classe `chat` entrar no corpo: o
    `display:none` do CSS zeraria a leitura da rolagem no momento de salvar. */
 const panel1=S.panels?.[1];
 if(panel1)setPanelVisible(panel1,showForm);
 if(slot)slot.hidden=!(showForm||(showChat&&!isDetachedSidechat()));
 if(body)body.classList.toggle('chat',showChat);
 if(S.pdfDivider)S.pdfDivider.hidden=!slot||slot.hidden;
 grid.classList.toggle('single',!slot||slot.hidden);
 /* A semântica antiga do `referenceVisible` continua: painel 2 do PDF visível.
    A tira de abas e o contexto enviado seguem esse fato. */
 S.refVisible=showForm;
 syncSidechat(showChat);
 placeFullSidechat(showChat);
 focusOpenedSidechat(showChat);
 paintDetachButton();
 updateContextSummary();
 /* O botão do chat lateral do cabeçalho do tutor reflete o mesmo estado. */
 window.dispatchEvent(new Event('desk-support-changed'));
}

export function selectTab(tab){
 if(tab!=='form'&&tab!=='chat')return;
 if(tab==='form'&&isDetachedSidechat())attachSidechat();
 const changed=supportState.tab!==tab||!supportState.open;
 supportState.tab=tab;
 supportState.open=true;
 apply();
 if(changed){persist();save();}
}

export function setOpen(open){
 const next=!!open;
 if(next===supportState.open)return;
 supportState.open=next;
 apply();
 persist();save();
}

/* "Lado a lado" na tira: abre e fecha o segundo PDF; se a conversa à parte está
   no lugar dele, o clique traz o PDF. */
export function toggleReferencePanel(){
 if(supportState.tab!=='form'&&isDetachedSidechat())attachSidechat();
 if(supportState.tab!=='form'){supportState.tab='form';supportState.open=true;}
 else supportState.open=!supportState.open;
 apply();
 persist();save();
}

export function sidechatOpen(){return !!supportState.open&&supportState.tab==='chat';}

/* Abre e fecha a conversa à parte: sem estado próprio além de lembrar se havia
   um PDF ao lado, para fechar devolver. */
export function toggleSidechat(){
 if(!supportState.ready)return;
 if(isDetachedSidechat()){focusDetachedSidechat();return;}
 if(!sidechatOpen()){
  chatBefore={tab:supportState.tab,open:supportState.open};
  sidechatFocusFrom=document.activeElement;
  selectTab('chat');
  return;
 }
 const restoreFocus=sidechatElement()?.contains(document.activeElement);
 closeSidechatPanel();
 if(restoreFocus)$('#sidechat-toggle')?.focus({preventScroll:true});
}

function closeSidechatPanel(){
 const before=chatBefore;chatBefore=null;
 selectTab('form');
 if(!(before?.tab==='form'&&before.open))setOpen(false);
}

/* O botão Fechar do cabeçalho do chat lateral avisa por evento (o módulo do
   chat não importa este). Só fecha se ele estiver aberto. */
window.addEventListener('desk-sidechat-close',()=>{
 if(isDetachedSidechat()){attachSidechat();if(sidechatOpen())closeSidechatPanel();return;}
 if(sidechatOpen())toggleSidechat();
});
window.addEventListener('desk-sidechat-detached',()=>{if(supportState.ready)apply();});
/* Entrar ou sair da tela inteira reposiciona o mesmo lateral (#193). */
window.addEventListener('desk-chat-full-changed',()=>{if(supportState.ready)apply();});
/* Redimensionar decide entre painel encaixado e painel por cima. */
window.addEventListener('resize',()=>fitFullSidechat());

export function supportTab(){return supportState.tab;}
export function supportOpen(){return supportState.open;}

/* O segundo PDF aberto no estado guardado, sem contar a janela estreita: é o
   que o snapshot grava, para o transitório não virar escolha.
 * @example formOpen() // true com dois PDFs lado a lado, mesmo em janela estreita */
export function formOpen(){return supportState.open&&supportState.tab==='form';}
