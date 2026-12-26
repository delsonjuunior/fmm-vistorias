// Autovistoria: a inspeção predial que a lei do município, ou uma notificação da Prefeitura, exige. Usa os mesmos locais, fichas e plano de ação.
// Muda o nome do documento, os dados da lei e da notificação, a declaração sobre segurança e estabilidade e a ciência do responsável legal. Textos próprios.
// Por quanto tempo a segurança e a estabilidade ficam garantidas é decisão do responsável técnico: o app nunca preenche nem sugere.
import { ehAuto, leiLocal, textoMeses } from './roteiro-inspecao.js';
import { planoDeAcao, contado, listaTxt, plural } from './analise.js';
import { dataRef } from './revisao.js';
import { maisDias, maisUteis, dataBR, hojeISO, diaDe } from './gestao.js';

const cheio = s => String(s ?? '').trim() !== '', semPonto = s => String(s ?? '').trim().replace(/[.\s]+$/, ''), maiu = s => s.replace(/^./, x => x.toUpperCase());
const inteiro = s => { const n = Number(String(s ?? '').replace(/\D/g, '')); return n > 0 && n < 1000 ? n : 0; }, dataBoa = d => /^20\d\d-\d\d-\d\d$/.test(d || '');

// ---------- a lei ----------
// a que a pessoa escreveu vale no lugar da que o app conhece pela cidade. Dela o app só sabe o nome: o laudo não afirma o que ela pede, e a lista de pendências só manda conferir
export function leiDe(v) { const l = leiLocal(v.imovel?.cidade), t = semPonto(v.inspecao?.auto?.lei); return t ? { cad: l?.cad, gar: l?.gar, cert: l?.cert, nome: t, dig: true } : l; }
export const nomeLei = l => (l.alt ? `${l.nome}, ${l.alt}` : l.nome);
// "pela Lei 1/2020", "pelo Decreto 2/2021". prep: a, à, da, pela
const MASC = { a: 'o', à: 'ao', da: 'do', pela: 'pelo' };
export const comLei = (prep, l) => `${/^(decreto|c[óo]digo|auto|ato)\b/i.test(l.nome) ? MASC[prep] : prep} ${l.nome}`;
// cadastro do responsável técnico (rt: o código dele na equipe) na Prefeitura: um número por cidade, guardado para o próximo laudo
export const chaveCad = (v, rt) => { const c = leiLocal(v.imovel?.cidade)?.id || String(v.imovel?.cidade || '').split('/')[0].trim().toLowerCase(); return c ? `${c}|${rt || ''}` : ''; };

// ---------- a notificação ----------
// último dia para entregar o laudo, contado de quando a notificação chegou. O próprio dia não conta
export function entregarAte(v) {
  const a = v.inspecao?.auto, n = inteiro(a?.dias);
  return !ehAuto(v) || a.not !== 'sim' || !dataBoa(a.rec) || !n ? '' : a.conta === 'u' ? maisUteis(a.rec, n) : maisDias(a.rec, n);
}
export function textoNot(v) {
  const a = v.inspecao.auto, n = inteiro(a.dias), ate = entregarAte(v), l = leiDe(v);
  if (a.not === 'nao') return `Não houve.${l ? ' O laudo atende à vistoria periódica que a lei pede.' : ''}`;
  if (a.not !== 'sim') return '';
  const t = [cheio(a.num) && `nº ${semPonto(a.num).replace(/^n[.ºo°]{0,2}\s*(?=\d)/i, '')}`, dataBoa(a.rec) && `recebida em ${dataBR(a.rec)}`, n && `com prazo de ${plural(n, 'dia', 'dias')}${a.conta === 'u' ? (n > 1 ? ' úteis' : ' útil') : ''}${ate ? ` (até ${dataBR(ate)})` : ''}`].filter(Boolean).join(', ');
  return t ? `${maiu(t)}.` : 'Recebida. O número e a data não foram informados.';
}

// ---------- segurança e estabilidade ----------
const mesAno = (d, m) => { const x = new Date(`${d.slice(0, 7)}-15T12:00`); x.setMonth(x.getMonth() + m); return `${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`; };
const prio1 = v => planoDeAcao(v).filter(x => x.p === 1);
export const disseGar = v => { const a = v.inspecao?.auto; return ehAuto(v) && (a.gar === 'nao' || (a.gar === 'sim' && Number(a.garM) > 0)); };
export function textoGar(v) {
  if (!disseGar(v)) return '';
  const a = v.inspecao.auto, m = Number(a.garM), pl = planoDeAcao(v), p1 = prio1(v), d = dataRef(v), mais = cheio(a.garTxt) ? ` ${maiu(semPonto(a.garTxt))}.` : '';
  if (a.gar === 'sim') return `Pelo que foi verificado na vistoria, as condições de segurança e estabilidade da edificação estão garantidas por ${textoMeses(m)}, ${contado(m)} da vistoria${dataBoa(d) ? ` (até ${mesAno(d, m)})` : ''}, desde que ${pl.length ? 'os serviços do plano de ação sejam concluídos nos prazos do item 9 e ' : ''}a manutenção seja mantida em dia.${mais}`;
  return `No estado atual, as condições de segurança e estabilidade da edificação não podem ser garantidas. Para restituí-las, é preciso ${p1.length ? `concluir ${p1.length > 1 ? 'os serviços' : 'o serviço'} de prioridade 1 (${listaTxt(p1.map(x => x.num))})` : pl.length ? 'concluir os serviços do plano de ação (item 9)' : 'seguir as providências indicadas neste laudo'}. Depois disso, uma nova vistoria define por quanto tempo elas ficam garantidas.${mais}`;
}
// na folha da apresentação, em uma linha
export const resumoGar = v => (!disseGar(v) ? '' : v.inspecao.auto.gar === 'sim' ? `Garantidas por ${textoMeses(v.inspecao.auto.garM)}, nas condições do item 11.` : `Não podem ser garantidas antes ${prio1(v).length ? 'dos serviços de prioridade 1' : 'das providências indicadas'} (item 11).`);

// ---------- o que cabe ao responsável legal ----------
export function deveres(v) {
  const l = leiDe(v), a = v.inspecao.auto, pl = planoDeAcao(v), ate = entregarAte(v);
  return [a.not === 'sim' ? `Entregar este laudo à Prefeitura, com a ART ou o RRT, ${ate ? `até ${dataBR(ate)}` : 'no prazo da notificação'}.` : 'Guardar este laudo, com a ART ou o RRT, e apresentá-lo quando a Prefeitura pedir.',
    ...(pl.length ? ['Contratar profissional habilitado e concluir os serviços do plano de ação nos prazos do item 9.', ...(l?.serv || [])] : []), ...(l?.sempre || [])];
}

export const assinadoEm = v => { const a = v.inspecao?.auto?.ass; return a?.em ? diaDe(a.em) : ''; };

// ---------- o que falta ----------
// cada um: [seção, r ou a, título, endereço, detalhe]
export function faltasAuto(v, h = hojeISO()) {
  if (!ehAuto(v)) return [];
  const a = v.inspecao.auto, l = leiDe(v), out = [], por = (...x) => out.push(x), ate = entregarAte(v), pl = planoDeAcao(v), px = Number(v.inspecao.prox?.meses), m = Number(a.garM), GAR = 'Segurança e estabilidade';
  if (!l) por('dados', 'a', 'Lei da autovistoria', 'dados/inspecao.auto.lei', cheio(v.imovel?.cidade) ? 'a cidade não está na lista do app: escreva o número e o ano' : 'preencha a cidade ou escreva o número e o ano da lei');
  if (!a.not) por('dados', 'a', 'Notificação da Prefeitura', 'dados/auto-not', 'diga se houve');
  else if (a.not === 'sim') {
    const f = [!cheio(a.num) && ['num', 'o número'], !dataBoa(a.rec) && ['rec', 'a data em que chegou'], !inteiro(a.dias) && ['dias', 'o prazo']].filter(Boolean);
    if (f.length) por('dados', 'a', 'Notificação da Prefeitura', `dados/inspecao.auto.${f[0][0]}`, `falta ${listaTxt(f.map(x => x[1]))}`);
    else if (ate < h && !v.emitidoEm) por('dados', 'a', 'Prazo da notificação', 'dados/inspecao.auto.rec', `terminou em ${dataBR(ate)}: veja com a Prefeitura se dá para prorrogar`);
  }
  if (l?.cad && !cheio(a.cad)) por('dados', 'a', 'Cadastro na Prefeitura', 'dados/inspecao.auto.cad', l.dig ? 'confira se a Prefeitura pede' : `${comLei('a', l)} pede`);
  if (!disseGar(v)) { if (l?.gar || a.gar) por('tec', l?.gar && !l.dig ? 'r' : 'a', GAR, 'conc/auto-gar', a.gar === 'sim' ? 'diga por quanto tempo estão garantidas' : l.dig ? 'confira se a lei pede que o laudo diga por quanto tempo estão garantidas' : `${comLei('a', l)} pede que o laudo diga por quanto tempo estão garantidas`); }
  else if (a.gar === 'sim') {
    const p1 = prio1(v).length;
    if (px && m > px) por('tec', 'a', GAR, 'conc/auto-gar', `o prazo garantido (${textoMeses(m)}) passa da próxima inspeção (${textoMeses(px)})`);
    else if (p1) por('tec', 'a', GAR, 'conc/auto-gar', `há ${plural(p1, 'item', 'itens')} de prioridade 1 em aberto: confira se a garantia se mantém`);
  } else if (!pl.length) por('tec', 'a', GAR, 'conc/auto-gar', 'o laudo diz que não podem ser garantidas, mas não indica nenhum serviço');
  if (l?.rep) { const n = pl.filter(x => x.prazo !== '' && x.prazo > l.rep).length; if (n) por('tec', 'a', 'Prazo dos serviços', 'plano', `${plural(n, 'passa', 'passam')} de ${l.rep} dias, o limite ${comLei('da', l)} para os reparos`); }
  return out;
}
