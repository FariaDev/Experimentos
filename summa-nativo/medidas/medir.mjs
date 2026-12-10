// @ts-check
/* Ferramenta comum de medição da fase 0 — entrada CLI (ver METODO.md).
   Núcleo (estatística, ps/footprint, coletor): medir-nucleo.mjs.
   Rodada no contrato GPUI/Tauri: rodada-generica.mjs.
   Adaptador da Summa publicada (CDP + marcas summa:*): medir-summa.mjs.
   Sessão/CLI: medir-sessao.mjs.

   Uso (sempre pela trava, uma sessão por vez):
     summa-nativo/comum/pesado.sh node summa-nativo/medidas/medir.mjs \
       --alvo gpui|tauri|summa --exe <binário ou .app> --runs 7 --saida <json> */
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {principal} from './medir-sessao.mjs';

export {
  amostrarTabela, amostrasViva, arvoreDeProcessos, checkpointMemoria,
  criarColetorAmostras, deltaCpuNaJanela, dormir, ehProcessoWebKit,
  encerrarArvore, esperarAte, footprintDePid, footprintSomado,
  interpretarFootprintKB, montarAmostra, montarResumoRodadas,
  novaRodadaBase, parsearLinhasEventos, parsearTabelaProcessos,
  pidsWebKitExistentes, resumoEstatistico, somarProcessos,
  tempoPsParaSegundos, topCpuForaDoAlvo,
} from './medir-nucleo.mjs';
export {rodarRodadaGenerica} from './rodada-generica.mjs';
export {
  calcularTamanhos, estadoDaSessao, executarSessaoMedicao, executavelDoApp, lerArgumentosMedicao,
} from './medir-sessao.mjs';

const ehProgramaPrincipal = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1] ?? '')).href;
if (ehProgramaPrincipal) {
  principal().then(
    () => process.exit(0),
    erro => {
      console.error(`medir: ${erro instanceof Error ? erro.message : String(erro)}`);
      process.exit(2);
    },
  );
}
