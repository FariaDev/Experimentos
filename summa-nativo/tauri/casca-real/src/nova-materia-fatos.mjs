// @ts-check
/* O que o formulário de "Nova matéria" vale, sem DOM. */

/**
 * O id e o nome da matéria, ou o que falta para criá-la.
 * @param {{name: string, folder: string, courses: Array<{id?: unknown, name?: unknown}>}} facts
 * @returns {{id: string, name: string} | {error: 'newCourse.needName' | 'newCourse.needFolder' | 'settings.error.duplicate'}}
 * @example newCourseFacts({name: ' Química ', folder: '/q', courses: []}) // {id: 'Química', name: 'Química'}
 */
export function newCourseFacts({name, folder, courses}) {
  const clean = name.trim();
  if (!clean) return {error: 'newCourse.needName'};
  if (!folder) return {error: 'newCourse.needFolder'};
  const same = (/** @type {unknown} */ value) => String(value ?? '').trim().toLocaleLowerCase() === clean.toLocaleLowerCase();
  if (courses.some((course) => same(course.id) || same(course.name))) return {error: 'settings.error.duplicate'};
  return {id: clean, name: clean};
}
