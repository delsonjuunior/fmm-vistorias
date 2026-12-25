// Lixeira: o trabalho excluído fica 30 dias guardado e pode voltar. Depois disso, o app apaga o trabalho e as fotos dele.
import * as db from './db.js';
import { rotuloNum, todasFotos, palavra } from './laudo.js';
import { esc } from './campos.js';
import { plural } from './analise.js';
import { nesta, refazer } from './guarda.js';

export const DIAS = 30;
const DIA = 864e5;
export const faltam = v => Math.max(0, Math.ceil((new Date(v.lixo).getTime() + DIAS * DIA - Date.now()) / DIA));
export async function apagar(v) { for (const id of todasFotos(v)) await db.excluirFoto(id); await db.excluirVistoria(v.id); }
export async function jogarFora(C, v) {
  const lixo = new Date().toISOString(); v.lixo = lixo;
  try { await db.salvarVistoria(v, true); } catch (e) { if (!db.ehConflito(e)) throw e; if (e.atual) await db.salvarVistoria({ ...e.atual, lixo }, true, true); }   // mudou noutra janela: vai para os excluídos a versão que está gravada
  location.hash = '#/';
  C.toast('Trabalho excluído.', 9000, { t: 'Desfazer', f: async () => { await voltar(v.id); C.toast('O trabalho voltou para a lista.'); if (/^#?\/?$/.test(location.hash)) C.irInicio(); else if (location.hash === '#/excluidos') telaLixo(C); } });
}
export async function voltar(id) { const v = await db.lerVistoria(id); if (!v?.lixo) return false; delete v.lixo; await db.salvarVistoria(v, true); return true; }
// ao abrir o app: apaga de vez o que passou do prazo e diz quantos ainda dá para recuperar
export async function conferirLixo(C) { let n = 0; for (const v of await db.listarLixo()) { if (faltam(v)) n++; else await apagar(C.normalizar(v)); } return n; }

export async function telaLixo(C) {
  const vale = nesta(), l = (await db.listarLixo()).map(C.normalizar).sort((a, b) => b.lixo.localeCompare(a.lixo)); if (!vale()) return; const re = refazer(() => telaLixo(C));
  C.app.innerHTML = `${C.topo('Excluídos', '#/')}<main class="pad">
    <p class="mini">O trabalho excluído fica aqui por ${DIAS} dias, com as fotos. Depois o app apaga tudo de vez. Ele não entra na cópia de segurança.</p>
    <div class="lista grade">${l.map(v => `<div class="cartao"><b>${esc(C.nomeTrab(v) || 'Sem nome')}</b><span>${esc([v.tipoLaudo !== 'croqui' && `${palavra(v)} ${rotuloNum(v)}`, v.tipoLaudo !== 'croqui' && v.revisao, v.cliente?.nome].filter(Boolean).join(' · '))}</span><span>Excluído em ${new Date(v.lixo).toLocaleDateString('pt-BR')} · apaga em ${plural(faltam(v), 'dia', 'dias')}</span>
      <div class="linha2 bts"><button class="btn sec" data-volta="${v.id}">Recuperar</button><button class="btn sec perigo" data-fim="${v.id}">Excluir de vez</button></div></div>`).join('') || '<p class="vazio">Nada aqui.</p>'}</div></main>`;
  C.app.querySelectorAll('[data-volta]').forEach(b => { b.onclick = async () => { await voltar(b.dataset.volta); C.toast('O trabalho voltou para a lista.'); re(); }; });
  C.app.querySelectorAll('[data-fim]').forEach(b => { b.onclick = () => { const v = l.find(x => x.id === b.dataset.fim); C.confirmar(`Excluir "${C.nomeTrab(v) || 'este trabalho'}" de vez, com as fotos? Não dá para desfazer.`, 'Excluir de vez', async () => { await apagar(v); re(); }); }; });
}
