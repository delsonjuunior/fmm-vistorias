// Testes da versão 3.5, com o app aberto no endereço local: const T = await import('/dev/teste_v35.js'); await T.semear(); await T.percorrer('recebimento'); await T.limpar()
// Tudo é fictício e fica só no navegador de teste, com o código começando por "t35-".
import * as db from '../js/db.js';
import { TIPOS, montar, revisar } from './laudos_teste.js';
import { pendencias, noLocal } from '../js/pendencias.js';
import { fotoTeste } from './ajuda.js';

export { TIPOS, montar, revisar };
const CASOS = { vazio: t => montar(t, 'zero', false), parte: t => montar(t, 'parte1', false), cheio: t => montar(t, 'tudo3', true), rev: t => revisar(t, 'x-c') };
export const idDe = (t, c) => `t35-${t}-${c}`;
// c: vazio (nada preenchido), parte (metade), cheio (tudo respondido, com fichas sem foto), rev (revistoria). As opções que pedem algo no local entram ligadas
export function caso(t, c) {
  const v = CASOS[c](t); v.id = idDe(t, c); v.opcionais = { ...v.opcionais, croqui: true, areas: true, fotosImovel: true, art: true };
  if (c === 'parte') { v.ncs.forEach(n => { n.local = ''; n.titulo = ''; }); v.vistoria.energia = v.vistoria.agua = v.vistoria.gas = null; if (v.cautelar) { v.cautelar.acesso = 'nao'; v.cautelar.obra.situacao = ''; } }
  if (c === 'cheio' && t === 'cautelar') { v.cautelar.assOcupante = null; v.ncs.forEach(n => { n.anom = 2; }); }
  return v;
}
export async function semear(ts = TIPOS) { for (const t of ts) for (const c of Object.keys(CASOS)) { await db.excluirVistoria(idDe(t, c)); const v = caso(t, c); await db.salvarVistoria(v, false, true); } return (await db.listarVistorias()).filter(v => v.id.startsWith('t35-')).length; }
export async function limpar() { const l = (await db.listarVistorias()).filter(v => v.id.startsWith('t35-')); for (const v of l) await db.excluirVistoria(v.id); return l.length; }

const espera = async (f, ms) => { for (const fim = Date.now() + ms; Date.now() < fim;) { const x = f(); if (x) return x; await pausa(25); } return null; };
// abre cada ponto da lista e confere se a tela chega ao campo certo: em destaque, dentro da janela e fora de parte recolhida
export async function percorrer(t, cs = Object.keys(CASOS), qual = 'sair') {
  const er = [], vistos = new Set(); let q = 0;
  for (const c of cs) {
    const v = await db.lerVistoria(idDe(t, c)), l = (qual === 'sair' ? noLocal(v) : pendencias(v)).filter(p => p.link);
    for (const p of l) {
      const k = p.link.replace(/\/(a|nc|causas|ensaios)\/[^/]+/g, '/$1/x').replace(v.id, ''); if (vistos.has(k) && c !== 'vazio') continue; vistos.add(k); q++;
      const partes = p.link.split('/'), alvo = partes[3] === 'a' || partes[3] === 'nc' ? partes[5] : partes[4];
      location.hash = `#/v/${v.id}`; await espera(() => document.querySelector('#fin'), 1500); await pausa(30);
      location.hash = p.link; await pausa(60); await espera(() => document.querySelector('main') && !document.querySelector('#fin'), 1500);
      if (!alvo) { if (!document.querySelector('main')?.innerText.trim() || /não abriu/.test(document.querySelector('h1')?.innerText)) er.push(`${c} ${k}: tela vazia`); continue; }
      const e = await espera(() => document.querySelector('.aqui'), 1200); if (!e) { er.push(`${c} ${k} (${p.t}): não chegou ao campo`); continue; }
      const r = e.getBoundingClientRect(); if (!r.height || e.closest('details:not([open])')) er.push(`${c} ${k} (${p.t}): campo escondido`); else if (r.top > innerHeight - 40 || r.bottom < 60) er.push(`${c} ${k} (${p.t}): fora da tela ${Math.round(r.top)}`);
    }
  }
  return { tipo: t, abertos: q, erros: er, js: window.erros };
}
// telas de um laudo de teste, para a varredura de dev/auditoria.js
export function telasDe(v) {
  const b = `#/v/${v.id}`, n = v.ncs.at(-1);
  return [b, ...['dados', 'sair', 'pend', 'laudo', 'rev', 'ia', 'anexos', 'art', 'planta', 'fotos', 'pavs'].map(x => `${b}/${x}`), ...v.ambientes.map(a => `${b}/a/${a.id}`), ...(n ? [`${b}/nc/${n.id}`] : []), ...(v.tipoLaudo === 'cautelar' ? [`${b}/fotosobra`] : [])];
}
export const GERAIS = ['#/', '#/nova', '#/empresa', '#/empresa/layout', '#/empresa/normas', '#/clientes', '#/gestao', '#/gestao/servicos', '#/gestao/agenda', '#/gestao/financeiro', '#/gestao/precos', '#/copia', '#/excluidos', '#/aparelho'];
export async function telas(cs = ['cheio', 'rev'], ts = TIPOS) { const l = [...GERAIS]; for (const t of ts) for (const c of cs) l.push(...telasDe(await db.lerVistoria(idDe(t, c)))); return l; }
// ---------- legendas das fotos no PDF ----------
// laudo com fotos fictícias: na ficha (com dia, hora e local, e outra sem nada), foto geral do ambiente, fachada, ensaio e revistoria
const GPS = [-23.96083, -46.33361, 6], fts = {};
const fotoFic = async (k, cor) => { if (!fts[k]) { fts[k] = db.uid(); await db.salvarFoto(fts[k], await fotoTeste({ t: k, cor, w: 1200, h: 900 })); } return fts[k]; };
export async function comFotos(t, op = {}, rev = false) {
  const v = rev ? revisar(t, 'x-c') : montar(t, 'tudo3', true); Object.assign(v.opcionais, op); v.ncs.forEach(n => { n.fotos = []; });
  v.ncs[0].fotos = [{ id: await fotoFic('NC1', '#b08968'), leg: 'canto da janela', em: '2026-12-10T10:32', gps: GPS }, { id: await fotoFic('NC2', '#88aaaa'), leg: '' }]; v.ncs[1].fotos = [{ id: await fotoFic('NC3', '#aa8888'), leg: 'vista geral', em: '2026-12-11T08:05' }];
  v.ambientes[0].fotoGeral = await fotoFic('GERAL 1', '#77aa99'); v.ambientes[0].fotoDados = { em: '2026-12-10T09:15', gps: GPS }; v.ambientes[1].fotoGeral = await fotoFic('GERAL 2', '#9977aa');
  v.fotosImovel = [{ id: await fotoFic('FACHADA', '#667799'), leg: 'fachada', em: '2026-12-10T09:01', gps: GPS }];
  if (v.invest) v.invest.ens = [{ id: 'e1', tp: '', nome: 'Termografia do teto', ambId: v.ambientes[0].id, ncs: [v.ncs[0].id], data: '2026-12-10', instr: '', quem: '', pts: [], res: 'mancha mais fria no canto', lim: '', fotos: [{ id: await fotoFic('ENSAIO', '#cc3333'), leg: 'canto do teto', em: '2026-12-10T11:40', gps: GPS }] }];
  if (rev) v.ncs[0].rev = { ...v.ncs[0].rev, fotos: [{ id: await fotoFic('DEPOIS', '#cc9966'), leg: 'depois', em: '2026-12-18T14:20', gps: GPS }] };
  return v;
}
export async function legendas(v, x = {}) { const L = await import('./ler_pdf.js'), { gerarPDF } = await import('../js/pdf.js'); window.pdfBlob = await gerarPDF(v, { lerFoto: db.lerFoto, ...x }); return (await L.linhas(window.pdfBlob)).filter(l => /Foto|\d{2}h\d{2}|-23\.9|\d\d\/12\/2026$/.test(l.t) && l.p > 3).map(l => `p${l.p} ${l.t}`); }
export async function apagarFotos() { for (const k of Object.keys(fts)) { await db.excluirFoto(fts[k]); delete fts[k]; } }
