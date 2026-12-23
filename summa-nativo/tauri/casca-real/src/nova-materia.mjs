// @ts-check
/* "Nova matéria" da lateral: nome, pasta e figura num diálogo só. Quem grava é
   o `createCourse` que o main entrega (o mesmo `save-config` das Configurações
   e da primeira abertura); aqui só se lê o formulário e se diz o que falta. */
import {S} from './state.mjs';
import {applyStaticText, t} from './ui-text.mjs';
import {newCourseFacts} from './nova-materia-fatos.mjs';
import {FIGURE_IDS, subjectFigure, suggestFigure} from './subject.mjs';

const MARKUP = `<dialog id="new-course-dialog" aria-labelledby="new-course-title"><form method="dialog">
<h2 id="new-course-title" data-i18n="nav.newCourse"></h2>
<label><span data-i18n="settings.course.nameColumn"></span><input id="new-course-name" type="text" maxlength="160" autocomplete="off" data-i18n-attr="placeholder=newCourse.placeholder"></label>
<div class="field"><span id="new-course-folder-label" data-i18n="settings.course.folderColumn"></span><button type="button" id="new-course-folder" class="field-button" aria-describedby="new-course-folder-label"></button></div>
<div class="field"><span id="new-course-figure-label" data-i18n="newCourse.figure"></span><div id="new-course-figures" class="figure-choices" role="radiogroup" aria-labelledby="new-course-figure-label"></div></div>
<p id="new-course-error" class="free-error" role="alert" hidden></p>
<div class="dialog-actions"><button type="submit" value="ok" class="primary" data-i18n="free.promote"></button><button type="button" id="new-course-cancel" data-i18n="common.cancel"></button></div>
</form></dialog>`;

const FOLDER = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7A1.5 1.5 0 0 1 5 5.5H9.5L11.5 8H19A1.5 1.5 0 0 1 20.5 9.5V17A1.5 1.5 0 0 1 19 18.5H5A1.5 1.5 0 0 1 3.5 17Z"/></svg>';

let folder = '';
/** A figura escolhida à mão; vazia, vale a sugerida pelo nome. */
let chosen = '';
let saving = false;

/** @template {HTMLElement} T @param {string} id @returns {T} */
const node = (id) => /** @type {T} */ (document.getElementById(id));

function paint() {
  const button = node('new-course-folder');
  button.innerHTML = FOLDER;
  const name = document.createElement('span');
  name.textContent = folder ? folder.split(/[/\\]/).filter(Boolean).at(-1) || folder : t('settings.course.choose');
  button.append(name);
  button.title = folder;
  const current = chosen || suggestFigure(/** @type {HTMLInputElement} */ (node('new-course-name')).value);
  const buttons = /** @type {HTMLButtonElement[]} */ ([...node('new-course-figures').children]);
  buttons.forEach((option, index) => {
    const on = option.dataset.figure === current;
    option.setAttribute('aria-checked', String(on));
    option.tabIndex = on || (!current && !index) ? 0 : -1;
  });
}

/** @param {string} message */
function fail(message) {
  const box = node('new-course-error');
  box.textContent = message;
  box.hidden = !message;
}

function buildFigures() {
  node('new-course-figures').replaceChildren(...FIGURE_IDS.map((figure) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.dataset.figure = figure;
    option.setAttribute('role', 'radio');
    option.setAttribute('aria-label', t(`newCourse.figure.${figure}`));
    option.title = t(`newCourse.figure.${figure}`);
    const drawing = subjectFigure({figure});
    if (drawing) option.append(drawing);
    return option;
  }));
}

/** @param {(course: {id: string, name: string, folder: string, figure: string}) => Promise<unknown>} createCourse */
function mount(createCourse) {
  document.body.insertAdjacentHTML('beforeend', MARKUP);
  const dialog = /** @type {HTMLDialogElement} */ (node('new-course-dialog'));
  const input = /** @type {HTMLInputElement} */ (node('new-course-name'));
  input.addEventListener('input', () => { fail(''); paint(); });
  node('new-course-folder').addEventListener('click', async () => {
    const picked = await /** @type {any} */ (window).desk.pickFolder();
    if (!picked) return;
    folder = picked;
    if (!input.value.trim()) input.value = picked.split(/[/\\]/).filter(Boolean).at(-1) || '';
    fail('');
    paint();
  });
  const figures = node('new-course-figures');
  figures.addEventListener('click', (event) => {
    const option = /** @type {HTMLElement|null} */ (/** @type {HTMLElement} */ (event.target).closest('[data-figure]'));
    if (!option) return;
    chosen = option.dataset.figure || '';
    paint();
  });
  figures.addEventListener('keydown', (event) => {
    const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
    if (!step) return;
    event.preventDefault();
    const at = FIGURE_IDS.indexOf(/** @type {HTMLElement} */ (event.target).dataset.figure || '');
    chosen = FIGURE_IDS[(at + step + FIGURE_IDS.length) % FIGURE_IDS.length];
    paint();
    /** @type {HTMLElement|null} */ (figures.querySelector('[aria-checked=true]'))?.focus();
  });
  node('new-course-cancel').addEventListener('click', () => dialog.close('cancel'));
  dialog.querySelector('form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saving) return;
    const facts = newCourseFacts({name: input.value, folder, courses: S.appConfig?.courses || []});
    if ('error' in facts) {
      fail(t(facts.error));
      (facts.error === 'newCourse.needFolder' ? node('new-course-folder') : input).focus();
      return;
    }
    saving = true;
    try {
      await createCourse({...facts, folder, figure: chosen});
      dialog.close('ok');
    } catch (error) {
      fail(String(/** @type {Error} */ (error)?.message || error));
    } finally { saving = false; }
  });
}

/**
 * Abre o diálogo vazio.
 * @param {(course: {id: string, name: string, folder: string, figure: string}) => Promise<unknown>} createCourse
 * @returns {void}
 * @example openNewCourse(createFirstCourse);
 */
export function openNewCourse(createCourse) {
  if (!document.getElementById('new-course-dialog')) mount(createCourse);
  const dialog = /** @type {HTMLDialogElement} */ (node('new-course-dialog'));
  applyStaticText(dialog);
  folder = '';
  chosen = '';
  /** @type {HTMLInputElement} */ (node('new-course-name')).value = '';
  buildFigures();
  fail('');
  paint();
  dialog.showModal();
}
