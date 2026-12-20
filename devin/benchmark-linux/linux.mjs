import {execFileSync} from 'node:child_process';
import {readdirSync, readFileSync, readlinkSync} from 'node:fs';

export function cache(artefato, expulsar) {
  if (expulsar) execFileSync('vmtouch', ['-e', '-q', artefato]);
  const info = execFileSync('vmtouch', ['-i', '.DirIcon', artefato], {encoding: 'utf8'});
  const [, residentes, total] = info.match(/Resident Pages:\s+(\d+)\/(\d+)/) ?? [];
  if (!Number(total)) throw new Error('vmtouch não encontrou páginas no artefato');
  if (expulsar && Number(residentes)) throw new Error('Páginas do artefato continuam residentes após expulsão');
  return {residentes: Number(residentes), total: Number(total)};
}

export function processos() {
  const lista = [];
  for (const id of readdirSync('/proc').filter((nome) => /^\d+$/.test(nome))) {
    try {
      const stat = readFileSync(`/proc/${id}/stat`, 'utf8');
      const [estado, pai, , sessao] = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
      if (estado !== 'Z') lista.push({pid: Number(id), pai: Number(pai), sessao: Number(sessao)});
    } catch (erro) {
      if (erro.code !== 'ENOENT' && erro.code !== 'ESRCH') throw erro;
    }
  }
  return lista;
}

function parentes(lista, raiz, base) {
  const pids = new Set([raiz]);
  for (const {pid} of lista) {
    try {
      const cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0');
      if (cmd[0]?.endsWith('/chrome_crashpad_handler') && cmd.some((arg) => arg.startsWith(`--database=${base}/`))) {
        pids.add(pid);
      }
    } catch (erro) {
      if (erro.code !== 'ENOENT' && erro.code !== 'ESRCH') throw erro;
    }
  }
  let anterior;
  do {
    anterior = pids.size;
    for (const {pid, pai} of lista) if (pids.has(pai)) pids.add(pid);
  } while (anterior !== pids.size);
  return [...pids];
}

export function raizDoApp(sessao, binario) {
  return processos().filter((p) => p.sessao === sessao).find(({pid}) => {
    try { return readlinkSync(`/proc/${pid}/exe`) === binario; } catch { return false; }
  })?.pid;
}

export function memoria(raiz, base) {
  const pids = parentes(processos(), raiz, base);
  const porProcesso = pids.map((pid) => {
    const smaps = readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8');
    const comm = readFileSync(`/proc/${pid}/comm`, 'utf8').trim();
    const cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0');
    const nome = cmd.find((arg) => arg.startsWith('--type='))?.slice(7) ?? comm;
    const kib = (grandeza) => Number(smaps.match(new RegExp(`^${grandeza}:\\s+(\\d+) kB`, 'm'))?.[1]);
    const rssKiB = kib('Rss'), pssKiB = kib('Pss');
    if (!rssKiB || !pssKiB) throw new Error('RSS/PSS indisponível');
    return {nome, rssKiB, pssKiB};
  });
  return {
    rssKiB: porProcesso.reduce((soma, p) => soma + p.rssKiB, 0),
    pssKiB: porProcesso.reduce((soma, p) => soma + p.pssKiB, 0),
    porProcesso,
  };
}

export function fecharJanela(pid) {
  const lista = execFileSync('wmctrl', ['-lp'], {encoding: 'utf8'});
  const janelas = lista.split('\n').map((linha) => linha.trim().split(/\s+/))
    .filter((colunas) => Number(colunas[2]) === pid);
  if (janelas.length !== 1) throw new Error(`Esperava uma janela do app, encontrei ${janelas.length}`);
  execFileSync('wmctrl', ['-ic', janelas[0][0]]);
}
