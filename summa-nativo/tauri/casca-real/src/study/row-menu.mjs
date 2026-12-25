// @ts-check
import {icon} from '../../icons.mjs';

/* O menu de um botão ⋯ do Plano e das Estatísticas: abre embaixo do botão, some
   com Esc ou clique fora (`popover`), e anda com as setas. No WebKitGTK sem
   `popover` o mesmo menu fecha à mão. */

/** @typedef {{label: string, run: () => void, checked?: boolean, danger?: boolean} | null} RowMenuItem `null` é a linha que separa */

/**
 * @param {HTMLElement} anchor o botão que abriu; recebe o foco de volta
 * @param {RowMenuItem[]} items
 * @returns {HTMLElement}
 * @example openRowMenu(button, [{label: 'Apagar', run: remove, danger: true}])
 */
export function openRowMenu(anchor, items) {
  const menu = document.createElement('div');
  menu.className = 'row-menu';
  menu.setAttribute('role', 'menu');
  const native = typeof menu.showPopover === 'function';
  if (native) menu.setAttribute('popover', 'auto');
  const closed = () => {
    anchor.setAttribute('aria-expanded', 'false');
    if (menu.contains(document.activeElement) || document.activeElement === document.body) anchor.focus();
    menu.remove();
  };
  /** @param {Event} event */
  const outside = (event) => { if (!menu.contains(/** @type {Node} */ (event.target))) close(); };
  const close = () => {
    if (native) { menu.hidePopover(); return; }
    document.removeEventListener('pointerdown', outside, true);
    closed();
  };
  for (const item of items) {
    if (!item) { menu.append(document.createElement('hr')); continue; }
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.label;
    if (item.danger) button.className = 'danger';
    button.setAttribute('role', item.checked === undefined ? 'menuitem' : 'menuitemradio');
    if (item.checked !== undefined) {
      button.setAttribute('aria-checked', String(item.checked));
      if (item.checked) button.insertAdjacentHTML('beforeend', icon('check'));
    }
    button.addEventListener('click', () => { close(); item.run(); });
    menu.append(button);
  }
  menu.addEventListener('keydown', (event) => {
    if (!native && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
    const buttons = /** @type {HTMLElement[]} */ ([...menu.querySelectorAll('button')]);
    const at = buttons.indexOf(/** @type {HTMLElement} */ (document.activeElement));
    const to = event.key === 'ArrowDown' ? at + 1 : event.key === 'ArrowUp' ? at - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? -1 : null;
    if (to === null) return;
    event.preventDefault();
    buttons.at(to % buttons.length)?.focus();
  });
  menu.addEventListener('toggle', (event) => {
    if (/** @type {ToggleEvent} */ (event).newState === 'closed') closed();
  });
  document.body.append(menu);
  anchor.setAttribute('aria-expanded', 'true');
  if (native) menu.showPopover();
  else document.addEventListener('pointerdown', outside, true);
  const at = anchor.getBoundingClientRect(), box = menu.getBoundingClientRect(), gap = 4, edge = 8;
  const below = at.bottom + gap + box.height <= innerHeight - edge;
  if (!native) menu.style.zIndex = '1000';
  menu.style.left = `${Math.max(edge, Math.min(at.right - box.width, innerWidth - box.width - edge))}px`;
  menu.style.top = `${Math.max(edge, below ? at.bottom + gap : at.top - gap - box.height)}px`;
  menu.querySelector('button')?.focus();
  return menu;
}
