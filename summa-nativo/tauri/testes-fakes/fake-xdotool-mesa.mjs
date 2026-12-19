// @ts-check
/* Fake nomeado do xdotool da mesa Linux (pedido tutor-linux-escuro-r3):
   entrega geometrias em sequência (a última repete) e registra os pedidos
   de tamanho feitos pelo harness. O relógio só anda quando `esperar` é
   chamado, então os testes do prazo de 10 s não dependem de relógio real. */

export class FakeXdotoolMesa {
  /**
   * @param {{leituras: Array<{x?: number, y?: number, width: number, height: number}>,
   *          janela?: string, inicioMs?: number}} opcoes
   */
  constructor({leituras, janela = '4194561', inicioMs = 0}) {
    if (!Array.isArray(leituras) || leituras.length === 0) {
      throw new Error('FakeXdotoolMesa: recebido leituras vazio; esperado ao menos uma geometria.');
    }
    this.leituras = leituras;
    this.janela = janela;
    this.relogio = inicioMs;
    this.leiturasFeitas = 0;
    /** @type {Array<{janela: string, width: number, height: number}>} */
    this.pedidos = [];
    /** @type {number[]} */
    this.esperas = [];
  }

  /** @returns {{x: number, y: number, width: number, height: number}} */
  lerGeometria() {
    const indice = Math.min(this.leiturasFeitas, this.leituras.length - 1);
    this.leiturasFeitas += 1;
    const leitura = this.leituras[indice];
    return {x: leitura.x ?? 80, y: leitura.y ?? 100, width: leitura.width, height: leitura.height};
  }

  /** @param {number} width @param {number} height */
  pedirTamanho(width, height) {
    this.pedidos.push({janela: this.janela, width, height});
  }

  /** @param {number} ms @returns {Promise<void>} */
  esperar(ms) {
    this.esperas.push(ms);
    this.relogio += ms;
    return Promise.resolve();
  }

  agora() {
    return this.relogio;
  }
}
