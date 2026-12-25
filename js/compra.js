// Vistoria para compra: tamanho do serviço, faixa de custo, situação de cada sistema, áreas, documentos, o que ficou sem verificar, passos e conclusão.
// Usado nas telas, nas pendências, na planilha e no PDF. Não depende da tela.
import { SISTEMAS, minuscula } from './catalogo.js';
import { terapia } from './terapias.js';
import { lerNum } from './numero.js';
import { gruposDoAmbiente, grupoDoItem, docsDe } from './roteiro.js';
import { contarItens, ambientesOrdenados, situacaoAmb, nomeAmb, motivoNA, listaClara, palavra } from './laudo.js';
import { comVisita } from './revisao.js';
import { planoDeAcao, sistemas, sisDe, datasVistoria, paragrafoRev, listaTxt, plural } from './analise.js';
import { PORTES, SIT_SIS, COMO_VER, VIAVEL, emCond } from './roteiro-compra.js';

const cheio = s => String(s ?? '').trim() !== '';
const semPonto = s => String(s || '').trim().replace(/\.$/, '');
const F0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }), F1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }), F2 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
export const reais = n => `R$\u00A0${F0.format(n)}`;

// ---------- tamanho do serviço ----------
// tamanho que cada tratamento costuma ter; o que não está aqui segue o tipo do tratamento. POR_MANIF vale antes dos dois
const POR_TRAT = { 'imp-laje': 'sist', amianto: 'sist', recalque: 'sist', arrimo: 'sist', 'ele-fia': 'sist', 'hid-prum': 'sist', vidro: 'pont', anco: 'pont', 'gas-est': 'pont', 'gas-vent': 'pont', 'ele-quadro': 'pont', 'ele-prot': 'pont', 'ele-circ': 'pont', 'ele-ve': 'pont', 'inc-sela': 'pont', 'pisc-seg': 'pont' };
const POR_MANIF = { 'ele-fio': 'parc', 'gas-doc': 'inv', 'ext-talude': 'inv' };
const POR_TIPO = { man: 'pont', rep: 'pont', pro: 'pont', reg: 'doc', rec: 'parc', mel: 'parc', sub: 'parc', ref: 'parc', inv: 'inv' };
// sugestão pelo primeiro tratamento da ficha que não seja só uma medida de segurança. Documento que depende de avaliação técnica: investigar antes
export function porteSugerido(n) {
  const l = (n.tec?.trs || []).filter(terapia), id = l.find(k => POR_TRAT[k] || terapia(k).tp !== 'seg'); if (!id) return '';
  if (POR_MANIF[n.tec.man]) return POR_MANIF[n.tec.man];
  return terapia(id).tp === 'reg' && l.some(k => terapia(k).tp === 'inv') ? 'inv' : POR_TRAT[id] || POR_TIPO[terapia(id).tp] || '';
}
export const porteDe = n => n.tec?.porte || porteSugerido(n);
export const nomePorte = n => PORTES[porteDe(n)]?.[0] || '';

// ---------- faixa de custo (digitada por quem vistoria, opcional) ----------
export function custoDe(n) {
  const c = n.tec?.custo || {}, a = lerNum(c.de, true), b = lerNum(c.ate, true); if (!(a > 0) && !(b > 0)) return null;
  const de = a > 0 ? a : null, ate = b > 0 ? b : null; return de && ate && de > ate ? { de: ate, ate: de } : { de, ate };
}
export const textoCusto = c => (!c ? '' : c.de && c.ate ? (c.de === c.ate ? reais(c.de) : `${reais(c.de)} a ${reais(c.ate)}`) : c.de ? `a partir de ${reais(c.de)}` : `até ${reais(c.ate)}`);
// soma das faixas informadas: { de, ate, com: fichas com valor, tot: fichas a resolver }
export function somaCusto(lista) {
  const l = lista.map(x => custoDe(x.n || x)).filter(Boolean);
  return { com: l.length, tot: lista.length, de: l.reduce((s, c) => s + (c.de ?? c.ate), 0), ate: l.reduce((s, c) => s + (c.ate ?? c.de), 0) };
}

// ---------- situação de cada sistema ----------
// 'inv' vem antes do reparo pontual: enquanto a causa não é conhecida, o serviço pode ser maior
const PIOR = ['sist', 'parc', 'inv', 'pont', 'doc', 'reg'];
// a ficha conta para o sistema em que o item está e para o da manifestação escolhida
export function estadoSistemas(v) {
  const pl = planoDeAcao(v), m = new Map(Object.keys(SISTEMAS).map(k => [k, []]));
  pl.forEach(x => new Set([sisDe(x.n), grupoDoItem(x.n.itemId)?.sis].filter(Boolean)).forEach(s => m.get(s)?.push(x)));
  const visto = new Map(sistemas(v).map(s => [s.sis, s]));
  return Object.keys(SISTEMAS).map(k => { const l = m.get(k), s = visto.get(k); return { sis: k, nome: SISTEMAS[k], fichas: l, st: l.length ? PIOR[Math.min(...l.map(x => PIOR.indexOf(porteDe(x.n) || 'reg')))] : !s || s.st === 'inex' ? '' : s.st === 'nao' ? 'nao' : 'ok', nao: s ? s.NA + s.vazio : 0 }; }).filter(x => x.st);
}
export const nomeEstado = st => SIT_SIS[st] || '';

// ---------- áreas e documentos ----------
export const lerArea = s => lerNum(s, true);
const m2 = n => `${F2.format(n)} m²`, NA_FONTE = { mat: 'da matrícula', iptu: 'do IPTU', proj: 'da planta' };
// comparações com sentido: a área medida com cada documento; sem medida, os documentos entre si
export function compararAreas(v) {
  const A = v.compra?.areas || {}, x = Object.fromEntries(['mat', 'iptu', 'proj', 'med'].map(k => [k, lerArea(A[k])])), pares = x.med > 0 ? ['mat', 'iptu', 'proj'].map(k => ['med', k]) : [['iptu', 'mat'], ['proj', 'mat'], ...(x.mat > 0 ? [] : [['proj', 'iptu']])];
  return pares.filter(([a, b]) => x[a] > 0 && x[b] > 0).map(([a, b]) => { const d = x[a] - x[b], p = 100 * d / x[b]; return { a, b, d, p, muito: Math.abs(p) > 5,
    t: `A área ${a === 'med' ? 'medida na vistoria' : NA_FONTE[a]} (${m2(x[a])}) ${Math.abs(d) < 0.005 ? `é igual à ${NA_FONTE[b]}` : `é ${m2(Math.abs(d))} ${d > 0 ? 'maior' : 'menor'} que a ${NA_FONTE[b]} (${m2(x[b])}), diferença de ${F1.format(Math.abs(p))}%`}.` }; });
}
// o mesmo em uma frase, só com o que passa de 5%
export function resumoAreas(v) {
  const l = compararAreas(v).filter(x => x.muito), um = x => `${F1.format(Math.abs(x.p))}% ${x.d > 0 ? 'maior' : 'menor'} que a ${NA_FONTE[x.b]}`; if (!l.length) return '';
  return l[0].a === 'med' ? `A área medida na vistoria é ${listaTxt(l.map(um))}.` : `A área ${listaTxt(l.map(x => `${NA_FONTE[x.a]} é ${um(x)}`))}.`;
}
export const docsCompra = v => { const l = docsDe(v); return { todos: l, rec: l.filter(d => v.documentos?.[d.k]), falta: l.filter(d => !v.documentos?.[d.k]) }; };

// ---------- o que não foi possível verificar ----------
// uma linha por local em que nada foi visto e uma por item, com os locais em que ele ficou de fora
export function naoVerificados(v) {
  const out = [], por = new Map();
  for (const a of ambientesOrdenados(v)) {
    const gs = gruposDoAmbiente(a, v), nome = nomeAmb(v, a), nada = situacaoAmb(a, v) === 'nao';
    if (nada) { out.push({ o: 'Todo o local', locais: [nome], mot: [...new Set(gs.flatMap(g => g.itens).map(i => motivoNA(a.itens[i.id])))], como: 'nova visita, com acesso ao local' }); continue; }
    for (const g of gs) for (const i of g.itens) { const r = a.itens[i.id]; if (r?.s && r.s !== 'NA') continue; const mt = motivoNA(r), k = `${i.id}|${mt}`; if (!por.has(k)) por.set(k, { o: i.o, locais: [], mot: [mt], como: COMO_VER[g.sis] || '' }); por.get(k).locais.push(nome); }
  }
  return [...out, ...por.values(), ...(v.compra?.nver || []).filter(x => cheio(x.t)).map(x => ({ o: semPonto(x.t), locais: [], mot: cheio(x.m) ? [minuscula(semPonto(x.m))] : [], como: minuscula(semPonto(x.c)), meu: true }))];
}

// ocorrência nas áreas comuns: quem resolve é o condomínio, com rateio
export const doCond = (v, x) => x.amb?.tipo === 'a' && emCond(v);

// ---------- passos antes de assinar ----------
const cod = l => listaTxt(l.map(x => x.num));
export const tituloPassos = v => (v.compra?.fase === 'assinado' ? 'Próximos passos' : 'Antes de assinar');
export function passosAuto(v) {
  const C = v.compra || {}, D = docsCompra(v), pl = planoDeAcao(v), out = [], doc = palavra(v), ass = C.fase === 'assinado', fr = l => listaTxt(l.map(d => d.frase || minuscula(d.t)));
  const dv = D.falta.filter(d => !d.cond), dc = D.falta.filter(d => d.cond), com = pl.filter(x => doCond(v, x)), meus = pl.filter(x => !com.includes(x)), escl = meus.filter(x => x.n.tec?.antes), inv = meus.filter(x => porteDe(x.n) === 'inv'), gr = meus.filter(x => porteDe(x.n) === 'sist' || (x.p === 1 && !['inv', 'doc'].includes(porteDe(x.n))));
  if (dv.length) out.push(`Pedir ao vendedor ${fr(dv)}.`);
  if (dc.length) out.push(`Pedir ao condomínio ${fr(dc)}.`);
  if (escl.length) out.push(`Esclarecer com o vendedor o que está ${escl.length > 1 ? 'nas fichas' : 'na ficha'} ${cod(escl)}.`);
  if (com.length) out.push(`Perguntar ao condomínio como e quando vai resolver ${cod(com)}, nas áreas comuns, e se haverá rateio.`);
  if ((C.conf || []).some(x => cheio(x.o))) out.push('Definir quem vai regularizar as diferenças entre o imóvel e os documentos, e em que prazo.');
  if (inv.length) out.push(`Fazer a investigação indicada ${inv.length > 1 ? 'nas fichas' : 'na ficha'} ${cod(inv)}: sem ela, o tamanho do serviço não é conhecido.`);
  if (gr.length) out.push(`Pedir orçamento a empresas habilitadas para ${cod(gr)}, os serviços que mais pesam na decisão.`);
  const dep = (C.mud || []).filter(x => x.r === 'dep' && cheio(x.t)); if (dep.length) out.push(`Confirmar com projeto ou avaliação específica: ${listaClara(dep.map(x => minuscula(semPonto(x.t))))}.`);
  const nv = naoVerificados(v).length; if (nv) out.push(`Completar a verificação do que ficou de fora${C.ocup && C.ocup !== 'vazio' ? ', de preferência com o imóvel vazio' : ''}.`);
  if (ass) out.push(`O contrato já está assinado: levar este ${doc} a um advogado antes de pedir reparo ou abatimento. O Código Civil (arts. 441 a 446) trata dos defeitos ocultos e tem prazos contados, em regra, da entrega do imóvel.`);
  else out.push(`Combinar por escrito, no contrato, o que o vendedor vai reparar, o que será descontado do preço e os prazos. O que está descrito neste ${doc} já é conhecido do comprador e precisa ser tratado na negociação.`, 'Consultar um advogado sobre a parte jurídica, como a matrícula, as dívidas e as cláusulas do contrato.');
  return out;
}
export const passosDe = v => [...passosAuto(v), ...String(v.compra?.passos || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map(s => (/[.!?]$/.test(s) ? s : `${s}.`))];

// ---------- conclusão automática ----------
const cita = l => listaTxt(l.map(x => `${x.num} (${minuscula(semPonto(x.n.titulo))})`));
const CONTA = { 1: ['a resolver antes de ocupar o imóvel', 'a resolver antes de ocupar o imóvel'], 2: ['a resolver no primeiro ano', 'a resolver no primeiro ano'], 3: ['que pode ser programada', 'que podem ser programadas'], 0: ['com prioridade a definir', 'com prioridade a definir'] };
export const contaPrior = l => listaTxt([1, 2, 3, 0].map(p => [p, l.filter(x => x.p === p).length]).filter(x => x[1]).map(([p, n]) => `${n} ${CONTA[p][n > 1 ? 1 : 0]}`));
// o que vem depois de "3 ocorrências": quando a prioridade é a mesma, não repete a conta
export function qualPrior(l) {
  const ps = [...new Set(l.map(x => (CONTA[x.p] ? x.p : 0)))]; if (!ps.length) return ''; if (ps.length > 1) return `: ${contaPrior(l)}`;
  return l.length === 1 ? `, ${CONTA[ps[0]][0]}` : ps[0] === 3 ? ', e todas podem ser programadas' : `, todas ${CONTA[ps[0]][1]}`;
}
export function conclusaoCompra(v) {
  const Q = contarItens(v), C = v.compra || {}, doc = palavra(v); if (!Q.ver) return ['Nenhum item foi verificado até agora. A conclusão depende do que for verificado na vistoria.'];
  const pl = planoDeAcao(v), out = [], rv = comVisita(v), tot = v.ncs.length, locais = v.ambientes.filter(a => a.tipo !== 'G' && situacaoAmb(a, v) === 'visto').length, p1 = pl.filter(x => x.p === 1);
  out.push(`A vistoria do imóvel, feita em ${datasVistoria(v)}, verificou ${plural(Q.ver, 'item', 'itens')}${locais ? ` em ${plural(locais, 'local', 'locais')}` : ''}${rv ? '' : tot ? ` e registrou ${plural(tot, 'ocorrência', 'ocorrências')}${qualPrior(pl)}` : ' e não registrou problema aparente nos itens verificados'}.`);
  if (rv && tot) out.push(paragrafoRev(v, 'ocorrência', 'ocorrências'), pl.length ? `${pl.length > 1 ? `Há ${pl.length} ocorrências pendentes` : 'Há uma ocorrência pendente'}${qualPrior(pl)}.` : 'Não resta ocorrência a resolver entre as registradas.');
  if (p1.length) out.push(`${p1.length > 1 ? 'Devem ser resolvidas primeiro' : 'Deve ser resolvida primeiro'}: ${cita(p1)}.`);
  const E = estadoSistemas(v), g = k => E.filter(x => x.st === k).map(x => minuscula(x.nome)), fr = [['sist', 'Troca do sistema'], ['parc', 'Reforma de uma parte'], ['inv', 'Investigar antes de definir o serviço'], ['pont', 'Reparo pontual'], ['doc', 'Regularizar documentos'], ['reg', 'Com ocorrência, serviço a definir'], ['ok', 'Sem problema aparente nos itens verificados'], ['nao', 'Não verificado']].map(([k, t]) => [t, g(k)]).filter(x => x[1].length);
  if (tot && fr.length) out.push(`Situação por sistema. ${fr.map(([t, l]) => `${t}: ${listaClara(l)}`).join('. ')}.`);
  const S = somaCusto(pl); if (S.com) out.push(`A ordem de grandeza informada para ${S.com === S.tot ? (S.tot > 1 ? `as ${S.tot} ocorrências` : 'a ocorrência') : `${S.com} das ${S.tot} ocorrências`} é de ${S.de === S.ate ? reais(S.de) : `${reais(S.de)} a ${reais(S.ate)}`}. Serve de referência para a negociação e não substitui o orçamento das empresas.`);
  const D = docsCompra(v), dif = (C.conf || []).filter(x => cheio(x.o)), ar = resumoAreas(v);
  if (dif.length || ar) out.push(`${dif.length ? `Há diferença entre o imóvel e os documentos: ${listaClara(dif.map(x => minuscula(semPonto(x.o))))}. ` : ''}${ar}`.trim());
  if (D.falta.length && (D.rec.length || v.docsNenhum)) out.push(`${D.rec.length ? `Dos ${D.todos.length} documentos pedidos, ${plural(D.rec.length, 'foi apresentado', 'foram apresentados')}. A falta dos demais` : 'Nenhum dos documentos pedidos foi apresentado. A falta deles'} limita a comparação com o imóvel.`);
  const mud = (C.mud || []).filter(x => cheio(x.t) && x.r); if (mud.length) out.push(`Mudanças pretendidas pelo comprador: ${listaClara(mud.map(x => `${minuscula(semPonto(x.t))} (${VIAVEL[x.r].toLowerCase()})`))}.`);
  if (Q.nao) out.push(`${plural(Q.nao, 'item não pôde ser verificado', 'itens não puderam ser verificados')}, e a situação ${Q.nao > 1 ? 'deles' : 'dele'} é desconhecida.`);
  out.push(`Este ${doc} descreve o estado técnico do imóvel na data da vistoria. Não avalia o preço nem a situação jurídica, e a decisão de comprar cabe ao contratante.`);
  return out;
}

