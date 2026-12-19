// @ts-check
/* Registro das definições de tela do roteiro `capturar-par-tela.mjs`. Cada
   definição declara estado travado, semente/opções existentes do módulo,
   escopo no despejo, fluxo fiel (CDP) e porte (um único lançamento de gestos). */
import backup from './backup.mjs';
import backupPrevia from './backup-previa.mjs';
import backupRestaurar from './backup-restaurar.mjs';
import busca from './busca.mjs';
import leitores from './leitores.mjs';
import marcas from './marcas.mjs';
import marcasForm from './marcas-form.mjs';
import notas from './notas.mjs';
import planoEstudo from './plano-estudo.mjs';
import planoVazio from './plano-vazio.mjs';
import revisoes from './revisoes.mjs';
import tutorState from './tutor-state.mjs';

export const TELAS = Object.freeze({
  backup,
  'backup-previa': backupPrevia,
  'backup-restaurar': backupRestaurar,
  busca,
  leitores,
  marcas,
  'marcas-form': marcasForm,
  notas,
  'plano-estudo': planoEstudo,
  'plano-vazio': planoVazio,
  revisoes,
  'tutor-state': tutorState,
});

export const NOMES_TELAS = Object.freeze(Object.keys(TELAS));
