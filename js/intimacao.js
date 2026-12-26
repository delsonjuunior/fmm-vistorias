// Prazos que vêm de fora: os de um processo e o da notificação da Prefeitura. Regras sem tela; as janelas ficam em telaintimacao.js.
// A pessoa anota o dia da intimação. O app conta o prazo, mostra na agenda e lembra antes. Quem confirma a data é o advogado: só ele vê a intimação no processo.
// Base: Código de Processo Civil (Lei 13.105/2015), arts. 157, 219, 220, 224, 465, 466 e 477. Textos próprios.
import { uid } from './db.js';
import * as G from './gestao.js';
import { nomeCli } from './clientes.js';
import { plural, listaTxt } from './analise.js';
import { entregarAte } from './autovistoria.js';

const dataBoa = d => /^20\d\d-\d\d-\d\d$/.test(d || ''), inteiro = (s, max = 999) => { const n = Number(String(s ?? '').replace(/\D/g, '')); return n > 0 && n <= max ? n : 0; };
export const minusc = t => String(t || '').replace(/^./, x => x.toLowerCase());

// ---------- o que a lei fixa ----------
// n: dias (vazio: vem na decisão); art: artigo do Código de Processo Civil; de: o que dá início à contagem; doc: o documento do app que atende ao prazo
export const MODELOS = {
  que: { t: 'Indicar o assistente técnico e enviar os quesitos', n: 15, art: '465, § 1º', de: 'da intimação da nomeação do perito', doc: 'que' },
  lau: { t: 'Entregar o parecer sobre o laudo do perito', n: 15, art: '477, § 1º', de: 'da intimação do laudo', doc: 'ass' },
  hon: { t: 'Responder à proposta de honorários do perito', n: 5, art: '465, § 3º', de: 'da intimação da proposta' },
  pro: { t: 'Enviar a proposta de honorários, o currículo e os contatos', n: 5, art: '465, § 2º', de: 'da ciência da nomeação' },
  esc: { t: 'Recusar a nomeação, se houver motivo', n: 15, art: '157, § 1º', de: 'da intimação' },
  per: { t: 'Entregar o laudo pericial', n: '', art: '465', de: 'como o juiz fixou na decisão', doc: 'per' },
  res: { t: 'Responder aos pedidos de esclarecimento', n: 15, art: '477, § 2º', de: 'da intimação', doc: 'rel' },
  pre: { t: 'Entregar o laudo pedido pela Prefeitura', n: '' },
  outro: { t: 'Outro prazo', n: '' },
};
const DE_TIPO = { assist: ['que', 'lau', 'hon', 'outro'], pericia: ['pro', 'esc', 'per', 'res', 'outro'], parecer: ['que', 'lau', 'outro'], const: ['outro'], auto: ['pre'], insp: ['pre'] };
export const modelosDe = tipo => DE_TIPO[tipo] || [];
export const FORTE = ['assist', 'pericia', 'auto'];   // nestes serviços a ficha convida a anotar o prazo; nos outros, só um botão discreto
export const daPrefeitura = tipo => modelosDe(tipo)[0] === 'pre';
export const nome = p => (p.k === 'outro' ? String(p.t || '').trim() || 'Prazo do processo' : MODELOS[p.k]?.t || 'Prazo');

export function prazoNovo(s) {
  const l = modelosDe(s.tipo), usados = new Set((s.prazos || []).map(p => p.k)), k = l.find(x => !usados.has(x)) || l.at(-1) || 'outro', pre = k === 'pre';
  return { id: uid(), k, t: '', num: '', rec: '', disp: '', n: MODELOS[k].n, conta: pre ? 'c' : 'u', data: '', local: '', folga: s.tipo === 'pericia' ? 1 : 3, ok: '' };
}

// ---------- a contagem ----------
// o prazo do processo para de 20 de dezembro a 20 de janeiro e só conta dia útil. Feriado da cidade, do estado ou do tribunal a pessoa soma à mão: sem ele, a data sai antes da real, nunca depois
export const recesso = d => d.slice(5) >= '12-20' || d.slice(5) <= '01-20';
const util = d => new Date(`${d}T12:00`).getDay() % 6 !== 0 && !G.feriado(d), forense = d => util(d) && !recesso(d);
const anda = (d, n, vale, passo = 1) => { let x = d; for (let i = 0; i < n;) { x = G.maisDias(x, passo); if (vale(x)) i++; } return x; };
const primeiro = (d, vale) => { let x = d; while (!vale(x)) x = G.maisDias(x, 1); return x; };
// disponibilizada no Diário em um dia, a decisão vale como publicada no dia útil seguinte. Só depois começa a contagem
const publicada = p => (p.disp ? anda(p.rec, 1, util) : p.rec);
export function vence(p) {
  if (p.conta === 'd') return dataBoa(p.data) ? p.data : ''; const n = inteiro(p.n); if (!dataBoa(p.rec) || !n) return '';
  if (p.k === 'pre') return p.conta === 'u' ? G.maisUteis(p.rec, n) : G.maisDias(p.rec, n);
  return p.conta === 'c' ? primeiro(G.maisDias(publicada(p), n), forense) : anda(publicada(p), n + inteiro(p.local, 60), forense);
}
// a data de trabalho: alguns dias úteis antes do vencimento, para o advogado conferir e protocolar com folga
export const fazerAte = p => { const v = vence(p), n = inteiro(p.folga, 60); return v && n ? anda(v, n, util, -1) : v; };
// de onde saiu a data, em uma ou duas frases
export function explica(p) {
  const v = vence(p), n = inteiro(p.n); if (!v || p.conta === 'd') return '';
  if (p.k === 'pre' || p.conta === 'c') return `${n > 1 ? 'São' : 'É'} ${plural(n, 'dia', 'dias')} ${p.conta === 'u' ? (n > 1 ? 'úteis' : 'útil') : n > 1 ? 'corridos' : 'corrido'}, sem contar o dia em que chegou.`;
  const de = publicada(p), ini = anda(de, 1, forense), dias = []; for (let d = G.maisDias(de, 1); d <= v; d = G.maisDias(d, 1)) dias.push(d);
  const loc = inteiro(p.local, 60), fer = dias.filter(d => new Date(`${d}T12:00`).getDay() % 6 && G.feriado(d) && !recesso(d)).length, fora = [dias.some(recesso) && 'o recesso de 20/12 a 20/01', fer && plural(fer, 'feriado nacional', 'feriados nacionais'), loc && plural(loc, 'dia sem expediente', 'dias sem expediente')].filter(Boolean);
  return `${n > 1 ? 'São' : 'É'} ${plural(n, 'dia útil', 'dias úteis')}, a partir de ${G.dataBR(ini)}.${fora.length ? ` Fica${fora.length > 1 || fer > 1 || loc > 1 ? 'm' : ''} de fora ${listaTxt(fora)}.` : ''}`;
}

// ---------- os prazos de um serviço ----------
// cada linha: { id, tipo ('proc' do processo, 'pre' da Prefeitura, 'dil' aviso da vistoria do perito), t, v vence, f fazer até, ok feito em, h link, p o registro, vid laudo, sid serviço }
const ATIVO = ['contato', 'proposta', 'fechado', 'execucao'];
export function prazos(D, s) {
  const lk = `#/s/${s.id}/prazos`, laudos = (D.vistorias || []).filter(v => v.servicoId === s.id && entregarAte(v)), out = [];
  for (const p of s.prazos || []) { if (p.k === 'pre' && laudos.length) continue; const v = vence(p); if (v) out.push({ id: p.id, tipo: p.k === 'pre' ? 'pre' : 'proc', t: nome(p), v, f: fazerAte(p), ok: p.ok || '', h: lk, p, sid: s.id }); }   // com o laudo aberto, quem vale é a notificação anotada nele
  for (const v of laudos) out.push(doLaudo(v, s));
  // o perito avisa os assistentes técnicos pelo menos cinco dias antes, com a prova no processo. Se a data da vistoria muda, o aviso precisa ser refeito
  if (s.tipo === 'pericia' && ATIVO.includes(s.etapa) && dataBoa(s.vistoria)) { const d = anda(s.vistoria, 5, forense, -1); out.push({ id: `dil-${s.id}`, tipo: 'dil', t: 'Avisar os assistentes técnicos do dia da vistoria', v: d, f: d, ok: s.dil?.para === s.vistoria ? s.dil.em : '', h: lk, sid: s.id }); }
  return out.sort((a, b) => !!a.ok - !!b.ok || a.v.localeCompare(b.v));
}
// a notificação anotada no laudo de autovistoria. Resolvida quando o serviço é entregue ou, sem serviço, quando o laudo é emitido
function doLaudo(v, s = null) {
  const d = entregarAte(v), ok = s ? (['entregue', 'fim'].includes(s.etapa) ? s.entregueEm || s.fimEm || d : '') : G.diaDe(v.emitidoEm || '');
  return { id: `n-${v.id}`, tipo: 'pre', t: MODELOS.pre.t, v: d, f: anda(d, 3, util, -1), ok, h: `#/v/${v.id}/dados/auto-not`, vid: v.id, sid: s?.id || '' };
}
// de todos os serviços, menos os que não fecharam, e dos laudos sem serviço
export function todos(D) {
  const sv = new Set(D.servicos.map(s => s.id));
  return [...D.servicos.filter(s => s.etapa !== 'perdido').flatMap(s => prazos(D, s)), ...(D.vistorias || []).filter(v => !sv.has(v.servicoId) && entregarAte(v)).map(v => doLaudo(v))];
}
export const abertos = D => todos(D).filter(x => !x.ok);
const deQuem = (D, x) => { const s = D.servicos.find(y => y.id === x.sid), c = D.clientes.find(y => y.id === s?.clienteId), v = !s && D.vistorias.find(y => y.id === x.vid); return { s, n: c ? nomeCli(c) : v?.cliente?.nome?.trim() || '' }; };
// o que fazer na data de trabalho: o laudo do perito quem protocola é ele mesmo; o resto passa pelo advogado
const antes = (x, s) => (x.tipo === 'pre' ? 'Terminar' : s?.tipo === 'pericia' ? 'Protocolar' : 'Enviar ao advogado');

// ---------- agenda e avisos ----------
// dois compromissos por prazo: o dia de terminar e o dia em que vence. feitos: na semana, o que já foi resolvido continua à vista
export function eventosPrazo(D, h = G.hojeISO(), feitos = false) {
  return todos(D).filter(x => feitos || !x.ok).flatMap(x => { const { s, n } = deQuem(D, x), o = { sid: x.sid, k: 'prazo', s: [n, s ? G.tipoServ(s.tipo).c : 'Autovistoria'].filter(Boolean).join(' · '), n, h: x.h, quem: s?.resp || '', ok: !!x.ok };
    if (x.tipo === 'dil') return [{ ...o, id: `p-${x.id}`, t: x.t, data: x.v }];
    return [...(x.f < x.v && !x.ok && (feitos || x.f >= h) ? [{ ...o, id: `q-${x.id}`, t: `${antes(x, s)}: ${minusc(x.t)}`, data: x.f }] : []), { ...o, id: `p-${x.id}`, t: `Vence o prazo: ${minusc(x.t)}`, data: x.v }]; });
}
// a data de trabalho já passou, mas o prazo ainda não venceu: a contagem mostrada passa a ser a do vencimento
export const apertado = (x, h = G.hojeISO()) => !x.ok && x.f < h && x.v >= h;
export const LEMBRA = 10;   // dias antes da data de trabalho em que o prazo entra em "Próximos dias"
export function avisosPrazo(D, h = G.hojeISO()) {
  return abertos(D).filter(x => G.entre(h, x.f) <= LEMBRA).map(x => { const { s, n } = deQuem(D, x), ap = apertado(x, h), d = x.f < h ? x.v : x.f, dm = G.dataBR(x.v).slice(0, 5);
    return { k: 'prazo', g: 'prazo', u: x.f <= h ? 2 : 5, t: x.t, s: [n, x.v < h ? `venceu em ${dm}` : `vence em ${dm}`, ap && 'a data de terminar já passou'].filter(Boolean).join(' · '), h: x.h, d, n: G.entre(h, d), al: ap, sid: x.sid, cid: s?.clienteId || '', vid: x.vid || '', id: x.id, a: 'proc' }; });
}

// ---------- gravar ----------
export const achar = (D, id) => todos(D).find(x => x.id === id);
// marca como feito, ou desmarca. Mexe no serviço que a pessoa passa e devolve se mudou
export function marcar(s, x, em) {
  if (x.tipo === 'dil') { if (em) s.dil = { para: s.vistoria, em }; else delete s.dil; return true; }
  const p = (s.prazos || []).find(y => y.id === x.id); if (!p) return false; p.ok = em; return true;
}
// a notificação anotada no serviço, antes de existir o laudo, passa para ele
export function levarNotificacao(v, s) {
  const p = (s?.prazos || []).find(y => y.k === 'pre' && dataBoa(y.rec) && inteiro(y.n)), a = v.inspecao?.auto; if (!p || !a || p.conta === 'd' || a.s !== 'sim') return false;
  Object.assign(a, { not: 'sim', num: p.num || '', rec: p.rec, dias: String(inteiro(p.n)), conta: p.conta === 'u' ? 'u' : '' }); return true;
}
