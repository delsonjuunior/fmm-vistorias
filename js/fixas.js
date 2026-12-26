// Contas fixas: o que a empresa paga todo mês, sem data para acabar (contador, internet, pró-labore, anuidade). Regras sem tela; a tela está em telafixas.js.
// Cada conta é um registro da gaveta "lancamentos", com o tipo 'fixa'. A despesa de cada mês é montada na leitura e só vira registro quando alguém mexe nela.
import * as db from './db.js';
import { r2, hojeISO, mesMais, soma } from './gestao.js';
import { simples } from './clientes.js';

export const CADA = [[1, 'Todo mês'], [2, 'A cada 2 meses'], [3, 'A cada 3 meses'], [6, 'A cada 6 meses'], [12, 'Uma vez por ano']];
export const nomeCada = n => (CADA.find(c => c[0] === Number(n)) || CADA[0])[1];
const FRENTE = 13;   // até quantos meses à frente as despesas aparecem
const ultimoDia = m => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), nMes = m => +m.slice(0, 4) * 12 + +m.slice(5, 7);

// regras: [{ de: 'aaaa-mm', valor, dia, auto }]. Cada uma vale do seu mês em diante: mudar o valor hoje não muda o que já passou.
// ate: último mês, quando a conta foi encerrada. pagoAte: até este dia, os vencimentos anteriores ao cadastro já estavam pagos
export const fixaNova = (x = {}) => ({ id: `fixa-${db.uid()}`, tipo: 'fixa', desc: '', cat: '', cada: 1, de: hojeISO().slice(0, 7), ate: '', pagoAte: '', regras: [], obs: '', ...x });
export const regra = (f, m) => f.regras.filter(r => r.de <= m).at(-1) || f.regras[0] || { valor: 0, dia: 1 };
export const vence = (f, m) => `${m}-${String(Math.max(1, Math.min(regra(f, m).dia || 1, ultimoDia(m)))).padStart(2, '0')}`;   // dia 31 cai no último dia dos meses menores
export function meses(f, ate) { const l = []; if (!/^20\d{2}-\d{2}$/.test(f.de || '')) return l; for (let m = f.de; m <= ate && (!f.ate || m <= f.ate); m = mesMais(m, Math.max(1, f.cada || 1))) l.push(m); return l; }
const idDoMes = (f, m) => `${f.id}-${m}`;
export const mesDe = l => l.id.slice(-7);   // o mês da conta, mesmo que o vencimento tenha sido mudado
// auto: o banco debita sozinho, e o app dá como paga no dia
const doMes = (f, m, h) => { const r = regra(f, m), venc = vence(f, m), foi = (r.auto && venc <= h) || (!!f.pagoAte && venc <= f.pagoAte); return { id: idDoMes(f, m), tipo: 'desp', fixa: f.id, virt: true, ...(r.auto ? { auto: true } : {}), servicoId: '', clienteId: '', desc: f.desc, cat: f.cat, valor: r2(r.valor), venc, pago: foi ? venc : '', forma: foi && r.auto ? 'Débito automático' : '', obs: '' }; };

// separa a gaveta de lançamentos: o que é dinheiro, as contas fixas, o saldo informado e os meses fechados.
// virt: despesa de conta fixa em que ninguém mexeu ainda. 'pulo': o mês em que a pessoa excluiu a despesa de uma conta fixa
export function montar(brutos, h = hojeISO()) {
  const o = { lancamentos: [], fixas: [], saldo: null, meses: [], pulos: [] }, tem = new Set();
  for (const l of brutos) {
    if (l.tipo === 'fixa') o.fixas.push(l); else if (l.tipo === 'saldo') o.saldo = l; else if (l.tipo === 'mes') o.meses.push(l);
    else { if (l.fixa) tem.add(l.id); if (l.tipo === 'pulo') { o.pulos.push(l); continue; } if (l.auto && !l.pago && l.venc && l.venc <= h) { l.pago = l.venc; l.forma ||= 'Débito automático'; } else if (l.pago && !l.pgEm) l.pgEm = l.atualizadoEm || ''; o.lancamentos.push(l); }
  }
  for (const f of o.fixas) for (const m of meses(f, mesMais(h.slice(0, 7), FRENTE))) if (!tem.has(idDoMes(f, m))) o.lancamentos.push(doMes(f, m, h));
  return o;
}

// ---------- quanto pesam ----------
export const ativa = (f, m = hojeISO().slice(0, 7)) => f.de <= m && (!f.ate || f.ate >= m);
export const porMes = (f, m) => regra(f, m).valor / Math.max(1, f.cada || 1);   // a anuidade conta um doze avos por mês
export const totalMes = (fixas, m = hojeISO().slice(0, 7)) => soma(fixas.filter(f => ativa(f, m)), f => porMes(f, m));
export const proxima = (f, h = hojeISO()) => meses(f, mesMais(h.slice(0, 7), FRENTE)).map(m => vence(f, m)).find(d => d >= h) || '';

// a próxima cobrança ainda em aberto: a que foi excluída ou paga antes da hora não conta
export const aberta = (f, lancs, h = hojeISO()) => lancs.filter(l => l.fixa === f.id && !l.pago && l.venc >= h).sort((a, b) => a.venc.localeCompare(b.venc))[0];

// ---------- mudar, encerrar e excluir ----------
const dela = (lancs, f, m) => lancs.filter(l => l.fixa === f.id && !l.virt && !l.pago && mesDe(l) >= m);   // as que já viraram registro e continuam em aberto
// a despesa sai com o boleto que estava anexado nela
const tira = async l => { await db.excluir('lancamentos', l.id); if (l.prova) await db.excluirFoto(l.prova.id); };
// x: { valor, dia, auto }, de um mês em diante
export async function mudarDe(f, m, x, lancs) {
  const ant = regra(f, m), nova = { ...ant, ...x, de: m }; f.regras = [...f.regras.filter(r => r.de < m), nova]; await db.gravar('lancamentos', f);
  for (const l of dela(lancs, f, m)) { l.valor = r2(nova.valor); if (nova.dia !== ant.dia) l.venc = vence(f, mesDe(l)); if (nova.auto) l.auto = true; else delete l.auto; l.desc = f.desc; l.cat = f.cat; await db.gravar('lancamentos', l); }
}
// só o nome, a categoria ou a observação: os valores, os dias e a mudança já marcada para um mês à frente ficam como estão
export async function renomear(f, lancs) { await db.gravar('lancamentos', f); for (const l of dela(lancs, f, '')) { l.desc = f.desc; l.cat = f.cat; await db.gravar('lancamentos', l); } }
// m: o último mês em que ela ainda vale
export async function encerrar(f, m, lancs) { f.ate = m; await db.gravar('lancamentos', f); for (const l of dela(lancs, f, mesMais(m, 1))) await tira(l); }
// o que já foi pago e virou registro continua no financeiro
export async function excluirFixa(f, D) { await db.excluir('lancamentos', f.id); for (const l of [...dela(D.lancamentos, f, ''), ...D.pulos.filter(p => p.fixa === f.id)]) await tira(l); }
export const pular = l => db.gravar('lancamentos', { id: l.id, tipo: 'pulo', fixa: l.fixa });

// ---------- despesas que já se repetem ----------
// a mesma descrição em 3 meses ou mais dos últimos 6: podia ser uma conta fixa. Compra parcelada fica de fora, porque tem fim
const TEM_FIM = /parcel|presta[cç]|\d+\s*(de|\/)\s*\d+/i, MES = /\b(jan(eiro)?|fev(ereiro)?|mar([cç]o)?|abr(il)?|mai(o)?|jun(ho)?|jul(ho)?|ago(sto)?|set(embro)?|out(ubro)?|nov(embro)?|dez(embro)?)\b|\d+/gi;
const chaveDesc = d => simples(String(d || '').replace(MES, ' ')).trim();
export function parecidas(D, h = hojeISO()) {
  const de = mesMais(h.slice(0, 7), -6), g = new Map(), ja = new Set(D.fixas.map(f => chaveDesc(f.desc)));
  for (const l of D.lancamentos) { const d = l.pago || l.venc, k = chaveDesc(l.desc); if (l.tipo !== 'desp' || l.fixa || l.doRec || l.servicoId || l.semData || !d || d.slice(0, 7) < de || TEM_FIM.test(l.desc || '') || !k || ja.has(k)) continue; g.set(k, [...(g.get(k) || []), l]); }
  return [...g.values()].map(l => { l.sort((a, b) => (a.pago || a.venc).localeCompare(b.pago || b.venc)); const feitas = l.filter(x => x.pago || x.venc <= h), u = feitas.at(-1) || l[0]; return { desc: u.desc, cat: u.cat, valor: u.valor, dia: +(u.venc || u.pago).slice(8), ult: (u.venc || u.pago).slice(0, 7), n: new Set(feitas.map(x => (x.pago || x.venc).slice(0, 7))).size, abertas: l.filter(x => !x.pago && x.venc > h) }; }).filter(x => x.n > 2);
}
// despesas lançadas à mão com o mesmo nome, do mês do primeiro vencimento em diante: com a conta fixa, contariam duas vezes
export function iguais(D, desc, pri) {
  const k = chaveDesc(desc), l = !k || !pri ? [] : D.lancamentos.filter(x => x.tipo === 'desp' && !x.fixa && !x.doRec && !x.servicoId && !x.semData && (x.venc || x.pago) && chaveDesc(x.desc) === k && (x.venc || x.pago).slice(0, 7) >= pri.slice(0, 7));
  return { abertas: l.filter(x => !x.pago), pagas: l.filter(x => x.pago) };
}
