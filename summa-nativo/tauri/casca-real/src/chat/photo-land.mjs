// @ts-check
/* A foto do celular pousando na bandeja: a própria miniatura chega de cima, num
   movimento só. Numa sequência só a primeira pousa; as outras entram com o fade
   que todo anexo já tem. */
import {reducedMotion} from '../settings/accessibility-preferences.mjs';

export const LAND_MS = 260;
/** Fotos com menos que isto entre uma e outra são a mesma sequência. */
export const SERIES_MS = 10000;
let last = -Infinity;

/**
 * @param {{tray: string, src?: string, now?: number, doc?: Document}} options
 * @returns {boolean} se a foto está à vista na bandeja (o aviso por escrito fica a mais)
 * @example if(!landPhoto({tray:'#attachments',src:S.attachments.at(-1)?.dataUrl}))toast(t('phone.attached'));
 */
export function landPhoto({tray, src, now = Date.now(), doc = document}) {
  const first = now - last > SERIES_MS;
  last = now;
  const images = /** @type {HTMLImageElement[]} */ ([...(doc.querySelector(tray)?.querySelectorAll('img') || [])]);
  const image = images.findLast((one) => one.src === src);
  const slot = /** @type {HTMLElement|undefined} */ (image?.closest('.attachment') || image);
  const box = slot?.getBoundingClientRect();
  const view = doc.defaultView;
  if (!slot || !box?.width || !view || box.bottom <= 0 || box.top >= view.innerHeight || box.right <= 0 || box.left >= view.innerWidth) return false;
  if (!first || reducedMotion(doc)) return true;
  /* Grande e por cima do texto, ela não pode segurar um clique. */
  slot.style.pointerEvents = 'none';
  const motion = slot.animate([{transform: 'translate(10px,-64px) scale(2.1) rotate(-4deg)', opacity: 0}, {opacity: 1, offset: 0.3}, {transform: 'none', opacity: 1}], {duration: LAND_MS, easing: 'cubic-bezier(.2,0,.1,1)'});
  motion.onfinish = motion.oncancel = () => { slot.style.pointerEvents = ''; };
  return true;
}
