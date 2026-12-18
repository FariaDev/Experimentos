// @ts-check
/* Fake nomeado do teste de sintaxe do dist: uma amostra válida (parseável)
   por recurso pós-Safari 16.0 do catálogo de scripts/verificar-sintaxe-dist.mjs.
   Cada amostra é gravada como chunk falso de `assets/` e o verificador tem de
   reprovar cada uma nomeando o recurso. */

/** @type {Record<string, string[]>} */
export const AMOSTRAS_POR_RECURSO = {
  'bloco-estatico-classe': [
    'class Exemplo {\n  static {\n    globalThis.exemplo = 1;\n  }\n}\n',
  ],
  'regex-lookbehind': [
    'const positivo = /(?<=a)b/;\n',
    'const negativo = new RegExp("(?<!a)b");\n',
    'const montado = String.raw`(?<=a)b`;\n',
    'const concatenado = new RegExp("(?<=a)" + "b");\n',
  ],
  'regex-grupo-nomeado-duplicado': [
    'const duplicado = /(?<nome>a)|(?<nome>b)/;\n',
  ],
  'regex-flag-v': [
    'const unicodeSets = /[a&&b]/v;\n',
  ],
  'import-attributes': [
    'import dados from "./dados.json" with { type: "json" };\n',
    'const dados = import("./dados.json", { with: { type: "json" } });\n',
  ],
  'regex-modifiers': [
    'const soI = /(?i:a)b/;\n',
    'const desligaI = /(?-i:a)b/;\n',
  ],
  using: [
    'using recurso = abrir();\n',
    'async function usar() {\n  await using recurso = abrir();\n}\n',
  ],
  'import-defer': [
    'import defer * as ns from "./modulo.js";\n',
  ],
  decorators: [
    '@decorador\nclass Exemplo {}\n',
  ],
};

/** JS antigo (até Safari 16.0) para o dist falso limpo. */
export const AMOSTRA_LIMPA = [
  'class Exemplo {',
  '  campo = 1;',
  '  static estatico = 2;',
  '  #privado = 3;',
  '  async executar(valor) {',
  '    const outro = valor?.campo ?? 4;',
  '    const resultado = /(?=a)b/y.test("ab");',
  '    const nomeado = /(?<nome>a)/.exec("a");',
  '    return [outro, resultado, nomeado?.groups?.nome, this.#privado];',
  '  }',
  '}',
  'export const pronto = new Exemplo();',
  '',
].join('\n');
