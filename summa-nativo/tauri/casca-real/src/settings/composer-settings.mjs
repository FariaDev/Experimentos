// @ts-check
import {$,S,save} from '../state.mjs';
import {t,LANGUAGE_EVENT} from '../ui-text.mjs';

/* A linha "Vai junto" embaixo da caixa de mensagem: a pessoa escolhe se ela
   aparece. É estado de interface (`desk.json`) e vale ao Salvar. As ações fixas
   saíram com o redesenho; o `composerPins` já gravado continua no arquivo. */

const GROUP_ID='composer-group';
const along=()=>/** @type {HTMLInputElement|null} */ ($('#cfg-composer-along'));

/** @param {string} tag @param {Record<string,string>} attrs @param {(Node|string)[]} [kids] */
function el(tag,attrs,kids=[]){
 const node=document.createElement(tag);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
 node.append(...kids);
 return node;
}

function paintTexts(){
 for(const node of document.querySelectorAll(`#${GROUP_ID} [data-text-key]`))node.textContent=t(/** @type {HTMLElement} */ (node).dataset.textKey||'');
}

/**
 * Monta o grupo uma vez, no fim de Recursos da mesa.
 * @returns {void}
 * @example mountComposerSettings();
 */
export function mountComposerSettings(){
 const section=document.getElementById('settings-sec-mesa');
 if(!section||document.getElementById(GROUP_ID))return;
 /* Sem rótulo de grupo visível: Recursos da mesa não tem nenhum (o
    settings-fullscreen cobra). Cada linha diz o que faz sozinha. */
 const group=el('div',{id:GROUP_ID,class:'set-group'},[
  el('label',{class:'set-check'},[el('input',{type:'checkbox',id:'cfg-composer-along','aria-describedby':'cfg-composer-along-note'}),el('span',{'data-text-key':'settings.composer.along'})]),
  el('p',{id:'cfg-composer-along-note',class:'fine','data-text-key':'settings.composer.alongNote'}),
 ]);
 section.append(group);
 paintTexts();
 window.addEventListener(LANGUAGE_EVENT,paintTexts);
}

/**
 * Põe no campo o que está valendo.
 * @returns {void}
 * @example fillComposerSettings();
 */
export function fillComposerSettings(){
 mountComposerSettings();
 const box=along();
 if(box)box.checked=S.composerAlong!==false;
 paintTexts();
}

/** @example if (composerSettingsDirty()) save(); */
export function composerSettingsDirty(){
 const box=along();
 if(!box)return false;
 return box.checked!==(S.composerAlong!==false);
}

/** Esconde ou mostra a linha "Vai junto" pelo que está no estado. @returns {void} */
function paintAlong(){document.body.classList.toggle('no-goes-line',S.composerAlong===false);}

/**
 * Aplica e grava as escolhas, se mudaram.
 * @returns {void}
 * @example applyComposerSettings();
 */
export function applyComposerSettings(){
 if(!composerSettingsDirty())return;
 S.composerAlong=!!along()?.checked;
 window.dispatchEvent(new Event('desk-composer-along'));
 save(true);
}

/* A carga do estado avisa com este evento. */
window.addEventListener('desk-composer-along',paintAlong);
