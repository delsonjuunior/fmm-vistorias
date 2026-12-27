// O que sai do laudo (ambiente, ficha, pavimento ou pacote) pode voltar por alguns segundos: o aviso traz "Desfazer".
// As fotos só são apagadas depois desse tempo. Se o app fechar antes, elas são apagadas na próxima abertura.
import { LS } from './espaco.js';
import * as db from './db.js';
import { todasFotos, idsPlanta, idsFoto } from './laudo.js';
import { noTrabalho } from './guarda.js';
import { fotosGerais } from './fotosgerais.js';

export const TEMPO = 10000;
const CH = 'fmm-saiu', FOLGA = 3000;
let C = null;
const lista = () => { try { return JSON.parse(LS.getItem(CH)) || []; } catch { return []; } };
const guardar = l => { try { if (l.length) LS.setItem(CH, JSON.stringify(l)); else LS.removeItem(CH); } catch { /* sem espaço: as fotos continuam guardadas */ } };
export const ligarDesfazer = ctx => { C = ctx; setTimeout(limpar, FOLGA); };

// fotos que saíram do trabalho "trab". Devolve o código para desistir de apagar
export function sairam(trab, ids) {
  const l = [...new Set(ids.filter(Boolean))], k = db.uid(); if (!l.length) return k;
  guardar([...lista(), { k, v: trab, ids: l, em: Date.now() }]); setTimeout(limpar, TEMPO + FOLGA + 500); return k;
}
export const voltaram = k => guardar(lista().filter(x => x.k !== k));
// apaga o que já passou do tempo. Foto que o trabalho gravado ainda usa não é apagada: fica para a próxima vez, por até um dia
export async function limpar() {
  for (const x of lista()) {
    const idade = Date.now() - x.em; if (idade < TEMPO + FOLGA) continue;
    const v = await db.lerVistoria(x.v), usadas = new Set(v ? todasFotos(v) : []), ficam = x.ids.filter(id => usadas.has(id));
    for (const id of x.ids) if (!usadas.has(id)) await db.excluirFoto(id);
    guardar(lista().flatMap(y => (y.k !== x.k ? [y] : ficam.length && idade < 864e5 ? [{ ...y, ids: ficam }] : [])));
  }
}

export const fotosDaFicha = n => [...n.fotos, ...(n.rev?.fotos || [])].flatMap(idsFoto);
// ficha em que ninguém escreveu nem fotografou: sai sem pergunta
export const fichaVazia = n => !n.fotos.length && !n.croqui && !n.descManual && !n.titManual && !['local', 'medida', 'medida2', 'abertura', 'area'].some(k => String(n[k] || '').trim());
export const ambVazio = a => !fotosGerais(a).length && !Object.keys(a.itens || {}).length && !a.antes && !a.bens?.length && !Object.values(a.acab || {}).some(x => x.m || x.e) && !['l', 'c', 'pd', 'ar', 'lp', 'cp'].some(k => a.med?.[k]);

// Tira do trabalho aberto e mostra o aviso com "Desfazer". x: { ambs, ncs, pav, pac: código do pacote, resp: [[ambiente, item]] que perdem a resposta }
export function retirar(x, msg) {
  const v = C.v(), id0 = v.id, J = v.invest, ambs = x.ambs || [], ncs = x.ncs || [], ia = new Set(ambs.map(a => a.id)), ic = new Set(ncs.map(n => n.id));
  const pos = (l, s) => l.flatMap((o, i) => (s.has(o.id) ? [[o, i]] : [])), liga = J ? [...J.hip, ...J.ens] : [];
  const g = { a: pos(v.ambientes, ia), n: pos(v.ncs, ic), p: x.pav ? [[x.pav, v.pavs.indexOf(x.pav)]] : [], pac: v.pacotes.includes(x.pac) ? x.pac : '', ger: v.amostra?.gerado,
    lig: liga.filter(o => o.ncs?.some(k => ic.has(k))).map(o => [o.id, o.ncs.filter(k => ic.has(k))]), ens: J ? J.ens.filter(e => ia.has(e.ambId)).map(e => [e.id, e.ambId]) : [],
    resp: (x.resp || []).map(([a, k]) => [a.id, k, a.itens[k]]) };
  v.ambientes = v.ambientes.filter(a => !ia.has(a.id)); v.ncs = v.ncs.filter(n => !ic.has(n.id));
  if (x.pav) { v.pavs = v.pavs.filter(p => p !== x.pav); if (v.amostra?.unidades?.length) v.amostra.gerado = false; }
  if (g.pac) v.pacotes = v.pacotes.filter(k => k !== g.pac);
  liga.forEach(o => { o.ncs = (o.ncs || []).filter(k => !ic.has(k)); }); if (J) J.ens.forEach(e => { if (ia.has(e.ambId)) e.ambId = ''; });
  (x.resp || []).forEach(([a, k]) => { delete a.itens[k]; });
  const k = sairam(id0, [...ambs.flatMap(a => [...fotosGerais(a), ...(a.ent?.fotos || [])].flatMap(idsFoto)), ...ncs.flatMap(fotosDaFicha), ...idsPlanta(x.pav?.planta)]);
  C.salvar();
  C.toast(msg, TEMPO, { t: 'Desfazer', f: async () => {
    voltaram(k);
    await noTrabalho(id0, w => {
      const por = (l, gs) => gs.forEach(([o, i]) => { if (!l.some(y => y.id === o.id)) l.splice(Math.min(i, l.length), 0, o); });
      por(w.pavs, g.p); por(w.ambientes, g.a); por(w.ncs, g.n); if (g.p.length && w.amostra) w.amostra.gerado = g.ger;
      if (g.pac && !w.pacotes.includes(g.pac)) w.pacotes.push(g.pac);
      g.resp.forEach(([a, i, r]) => { const y = w.ambientes.find(z => z.id === a); if (y) y.itens[i] = r; });
      if (w.invest) { g.lig.forEach(([o, l]) => { const y = [...w.invest.hip, ...w.invest.ens].find(z => z.id === o); if (y) y.ncs = [...new Set([...(y.ncs || []), ...l])]; }); g.ens.forEach(([o, a]) => { const y = w.invest.ens.find(z => z.id === o); if (y && !y.ambId) y.ambId = a; }); }
    });
    C.rota();
  } });
}
