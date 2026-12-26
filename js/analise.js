// Cálculos e textos comuns da inspeção predial e da investigação: medidas, origem, prioridade, prazo, plano de ação e conclusão automática.
// Usado nas telas, nas pendências, na planilha e no PDF. Não depende da tela.
import { manif, constatou, minuscula, tituloDe, SISTEMAS } from './catalogo.js';
import { terapia } from './terapias.js';
import { ensaio } from './ensaios.js';
import { numerarNCs, ambientesOrdenados, contarItens, listaClara, palavra } from './laudo.js';
import { comVisita, resolvida, resultado, resultados, fraseResultado, dataRef, revisaoBase, emissaoPrazo, modo } from './revisao.js';
import { gruposDoAmbiente, grupoDoItem, acharItem } from './roteiro.js';
import { ORIGENS, patamar, produtoGUT, prazoSugerido, textoPrazo, TETO, DOCS_INSP, situacaoDoc, MANUT, sistemasDoLaudo, leiLocal, textoMeses, ehAuto } from './roteiro-inspecao.js';
import { ORIGENS_INV, NATUREZAS, SITUACAO_HIP } from './roteiro-investigacao.js';
import { conclusaoCompra } from './compra.js';
import { conclusaoLoc } from './locacao.js';
import { ehLoc } from './roteiro-locacao.js';
import { lerNum } from './numero.js';
import { idas, varias } from './idas.js';

export const ehInsp = v => v?.tipoLaudo === 'inspecao';
export const ehInv = v => v?.tipoLaudo === 'patologia';
export const ehCompra = v => v?.tipoLaudo === 'compra';
export const ehTec = v => ehInsp(v) || ehInv(v) || ehCompra(v);   // laudos com análise técnica em cada ficha (n.tec)
export const comPlano = v => ehInsp(v) || ehCompra(v);            // causa, origem e tratamento ficam na ficha; na investigação, ficam no laudo
// na investigação, a prioridade é da ficha, mas não é obrigatória: os laudos feitos até a 4.3 saem como antes
export const comPrioridade = v => comPlano(v) || (ehInv(v) && (v.ncs || []).some(n => patamar(n)));

const cheio = s => String(s ?? '').trim() !== '';
const dataBR = d => (d ? String(d).split('-').reverse().join('/') : '');
export const listaTxt = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
export const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const ponto = s => { s = String(s || '').trim(); return !s || /[.!?]$/.test(s) ? s : `${s}.`; };
const semPonto = s => String(s || '').trim().replace(/\.$/, '');
// todas as datas da vistoria: "10/12/2026 e 11/12/2026"
export const datasVistoria = v => { const velhas = String(v.vistoria?.outrasDatas || '').split(/\s*[;,]\s*|\s+e\s+/).map(semPonto); return listaTxt((varias(v) ? [...new Set([...idas(v).map(x => dataBR(x.data)), ...velhas])] : [dataBR(v.vistoria?.data), ...velhas]).filter(Boolean)); };
// "o Edifício X", "a Torre X"; quando o nome não diz o que é, "a edificação X"
const MASC = /^(edif[ií]cio|condom[ií]nio|residencial|conjunto|centro|shopping|hotel|galp[aã]o|pr[eé]dio|hospital|col[eé]gio|clube|mercado|im[oó]vel|bloco|sobrado|instituto|terminal|armaz[eé]m)\s/i, FEM = /^(casa|torre|igreja|escola|loja|vila|cl[ií]nica|resid[eê]ncia|f[aá]brica|creche|galeria|fazenda|ch[aá]cara|universidade|faculdade|oficina|pousada)\s/i;
export const artNome = (nome, alvo = 'edificação') => { nome = semPonto(nome); return MASC.test(`${nome} `) ? `o ${nome}` : FEM.test(`${nome} `) ? `a ${nome}` : `a ${alvo} ${nome}`.trim(); };
export const contado = m => (Number(m) === 12 ? 'contado' : 'contados');   // "em até 1 ano, contado…"

// ---------- ficha técnica de cada registro (n.tec) ----------
export const tecVazio = () => ({ man: '', vs: [], causas: [], causaTxt: '', origem: '', pc: '', gut: [0, 0, 0], prazo: '', conseq: '', imed: '', trs: [], ens: [], rec: '', ok: false });
export const tecDe = n => (n.tec = { ...tecVazio(), ...(n.tec || {}) });
export const sisDe = n => manif(n.tec?.man)?.s || grupoDoItem(n.itemId)?.sis || '';
export const nomeSis = n => SISTEMAS[sisDe(n)] || grupoDoItem(n.itemId)?.nome || '';

// Na investigação a ficha descreve só o que foi visto: a origem é tratada na análise das causas.
const ORIGEM_NO_TITULO = /, com (origem a confirmar|suspeita de recalque)$/;
export const tituloFicha = (id, vs, v) => (ehInv(v) ? tituloDe(id, vs).replace(ORIGEM_NO_TITULO, '') : tituloDe(id, vs));

// Escolher a manifestação preenche a ficha. Só troca o que ainda está como a sugestão anterior: o que a pessoa escreveu fica.
export function aplicarManif(n, id, v) {
  const t = tecDe(n), a = manif(t.man), m = manif(id), igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  if (!m) { t.man = ''; return; }
  const troca = (o, k, novo, velho, vazio) => { if (igual(o[k], vazio) || !cheio(o[k]) || igual(o[k], velho)) o[k] = novo; };
  if (t.man !== id) { t.vs = []; t.causas = []; t.ok = false; }
  if (!n.titManual) n.titulo = tituloFicha(id, t.vs, v);
  troca(t, 'conseq', m.q || '', a?.q || '', ''); troca(t, 'imed', m.i || '', a?.i || '', '');
  if (comPlano(v) || ehInv(v)) { troca(t, 'pc', m.p || '', a?.p || '', ''); if (!ehCompra(v)) troca(t, 'gut', [...(m.g || [0, 0, 0])], a?.g || [0, 0, 0], [0, 0, 0]); }
  if (comPlano(v)) {
    troca(t, 'trs', [...(m.tr || [])], a?.tr || [], []); troca(t, 'ens', [...(m.en || [])], a?.en || [], []);
    troca(n, 'requisito', m.n || '', a?.n || '', '');
  }
  t.man = id;
}
export const causasDe = n => { const cs = manif(n.tec?.man)?.c || []; return (n.tec?.causas || []).map(x => { const c = cs.find(y => y[0] === x); return { t: x, m: c?.[1] || '', o: c?.[4] || '' }; }); };
// a origem sugerida vem da causa marcada: sem causa marcada não há sugestão
export const origensSugeridas = n => [...new Set(causasDe(n).map(c => c.o).filter(Boolean))];
export const nomeOrigem = k => (ORIGENS_INV[k] || ORIGENS[k] || [''])[0];
export const nomeNatureza = k => (NATUREZAS[k] || [''])[0];

// ---------- medidas ----------
const num = s => lerNum(s);
const br = s => String(s ?? '').trim().replace('.', ',');
export function medidas(n) {
  const it = acharItem(n.itemId) || {}, out = [];
  if (cheio(n.abertura)) out.push(['Abertura', `${br(n.abertura)} mm`, `abertura de ${br(n.abertura)} mm`]);
  if (cheio(n.medida2)) out.push(['Extensão', `${br(n.medida2)} m`, `extensão aproximada de ${br(n.medida2)} m`]);
  if (cheio(n.area)) out.push(['Área', `${br(n.area)} m²`, `área aproximada de ${br(n.area)} m²`]);
  if (cheio(n.medida)) { const r = String(it.mlabel || n.medNome || '').trim() || 'Valor medido', x = `${br(n.medida)}${n.unidade ? ` ${n.unidade}` : ''}`; out.push([r, x, `${r.charAt(0).toLowerCase()}${r.slice(1)}: ${x}`]); }
  return out;
}
// quais medidas pedir: as da manifestação e, se o item tiver medida própria, o valor dela
export function pedeMedidas(n) { const m = manif(n.tec?.man), it = acharItem(n.itemId) || {}; return new Set([...(m?.md || ''), ...(it.medida || cheio(n.medida) ? ['m'] : []), ...(cheio(n.abertura) ? ['a'] : []), ...(cheio(n.medida2) ? ['e'] : []), ...(cheio(n.area) ? ['r'] : [])]); }
export const areaDe = (l, c) => { const a = num(l), b = num(c); return a && b ? (a * b).toFixed(2).replace('.', ',') : ''; };
// Fissura larga ou com desnível pede avaliação específica: referência usada pela empresa, a confirmar pelo responsável técnico
// referência prática: até 1 mm costuma ser resolvido com a pintura; acima de 5 mm o dano vai além do acabamento (faixas usadas pelo BRE, do Reino Unido)
export const avisoFissura = n => { const a = num(n.abertura); return a === null ? '' : a > 5 ? 'Abertura acima de 5 mm: o dano vai além do acabamento. Recomende avaliação estrutural e verifique portas, janelas e tubulações próximas.' : a > 1 ? 'Abertura acima de 1 mm: recomende avaliação específica e registre se há desnível entre as bordas.' : ''; };

export function descricaoTec(n, a) {
  const onde = [a && a.tipo !== 'G' ? a.nome : '', String(n.local || '').trim()].filter(Boolean).join(', '), med = medidas(n).map(m => m[2]);
  return `${ponto(constatou(n.titulo || 'manifestação a descrever'))}${onde ? ` Local: ${ponto(onde)}` : ''}${med.length ? ` Medidas: ${ponto(med.join('; '))}` : ''}`;
}

// ---------- prioridade, prazo e plano de ação ----------
export const prazoDe = n => { const t = n.tec || {}; return t.prazo === '' || t.prazo == null ? prazoSugerido(patamar(n), t.gut) : Number(t.prazo); };
export const acimaDoTeto = n => { const p = patamar(n), z = prazoDe(n); return !!p && z !== '' && z > TETO[p]; };
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const somaDias = (iso, q) => { const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number); return new Date(Date.UTC(a, m - 1, d + Number(q))).toISOString().slice(0, 10); };
// Data limite para começar o serviço. Na revistoria, o que já constava do laudo anterior continua contando da emissão dele; prazo mudado ou ficha nova conta desta emissão.
export function limiteDe(v, n, emissao = v.emitidoEm || hojeISO()) {
  const z = prazoDe(n); if (z === '') return null;
  const i = n.tec?.ini, velho = comVisita(v) && !!i && i.d === z, d = somaDias(velho ? i.em : emissaoPrazo(v, emissao).data || hojeISO(), z);
  return { d, velho, venc: velho && d < dataRef(v) };
}
// "Até 90 dias"; na revistoria, a data: "Até 10/03/2027" ou "Vencido em 10/03/2027"
export function textoPrazoDe(v, n, emissao) {
  const z = prazoDe(n); if (z === '') return 'A definir'; if (!comVisita(v) || z === 0) return textoPrazo(z);
  const l = limiteDe(v, n, emissao); return `${l.venc ? 'Vencido em' : 'Até'} ${dataBR(l.d)}`;
}
// O plano traz só o que falta resolver. todas: inclui, no fim, o que já foi resolvido (planilha)
export function planoDeAcao(v, todas = false) {
  const nums = numerarNCs(v), or = x => parseInt(x.num.slice(3), 10);
  return v.ncs.map(n => ({ n, num: nums[n.id], fim: resolvida(v, n), p: patamar(n), gut: produtoGUT(n.tec?.gut), prazo: prazoDe(n), sis: nomeSis(n), amb: v.ambientes.find(a => a.id === n.ambId) })).filter(x => todas || !x.fim)
    .sort((a, b) => a.fim - b.fim || (a.p || 9) - (b.p || 9) || (a.prazo === '' ? 1e9 : a.prazo) - (b.prazo === '' ? 1e9 : b.prazo) || b.gut - a.gut || or(a) - or(b));
}
// Tratamentos citados no laudo, numerados uma vez (T-01…): na inspeção pela ordem do plano de ação; na investigação pela sequência de reparo
export function tratamentos(v) {
  const m = new Map(), por = (id, num) => { const t = terapia(id); if (!t) return; if (!m.has(id)) m.set(id, { id, t, ncs: [] }); if (num && !m.get(id).ncs.includes(num)) m.get(id).ncs.push(num); };
  if (ehInv(v)) (v.invest?.trs || []).forEach(id => por(id)); else for (const x of planoDeAcao(v)) (x.n.tec?.trs || []).forEach(id => por(id, x.num));
  return [...m.values()].map((x, i) => ({ ...x, cod: `T-${String(i + 1).padStart(2, '0')}` }));
}
export const codTratamentos = (v, ids) => { const l = tratamentos(v); return (ids || []).map(id => l.find(x => x.id === id)).filter(Boolean); };

// ---------- inspeção predial: documentos, manutenção, uso e sistemas ----------
export function resumoDocs(v) {
  const l = DOCS_INSP.map(d => { const r = v.inspecao?.docs?.[d.k] || {}; return { d, r, s: situacaoDoc(d, r, dataRef(v)) }; });
  return { todos: l, resp: l.filter(x => x.r.s), sem: l.filter(x => !x.r.s), ok: l.filter(x => x.s.c === 'ok'), venc: l.filter(x => x.s.t === 'Vencido'), falta: l.filter(x => ['n', 'x'].includes(x.r.s)), pend: l.filter(x => x.s.c === 'al') };
}
export function resumoManut(v) {
  const M = v.inspecao?.manut || {}, l = MANUT.map(m => ({ m, r: M[m.k] || {} }));
  return { todos: l, sem: l.filter(x => !x.r.s), A: l.filter(x => x.r.s === 'A'), N: l.filter(x => x.r.s === 'N'), X: l.filter(x => x.r.s === 'X') };
}
// o que estava pendente na vistoria anterior e foi regularizado: documentos entregues e aspectos da manutenção que passaram a atender
export function regularizados(v) {
  const a = comVisita(v) && v.inspecao?.antes; if (!a) return { docs: [], manut: [] };
  return { docs: DOCS_INSP.filter(d => situacaoDoc(d, a.docs?.[d.k], a.data).c === 'al' && situacaoDoc(d, v.inspecao.docs?.[d.k], dataRef(v)).c === 'ok'),
    manut: MANUT.filter(m => a.manut?.[m.k]?.s === 'N' && v.inspecao.manut?.[m.k]?.s === 'A') };
}
export const sistemas = v => sistemasDoLaudo(v, gruposDoAmbiente);
export const naoInspecionados = v => sistemas(v).filter(s => s.st === 'nao');

// ---------- conclusões automáticas (a pessoa pode reescrever; aqui sai um parágrafo por assunto) ----------
const cita = l => listaTxt(l.map(x => `${x.num} (${minuscula(semPonto(x.n.titulo))})`));
// o que a última volta ao local verificou, em uma frase: "8 foram resolvidas e 2 não foram resolvidas" ou "ela foi resolvida"
export function fraseAgora(v) {
  const R = resultado(v), so = { ...R }; ['c', 'p', 'n', 'a', 'x'].forEach(k => { so[k] = R[k].filter(n => R.agora.includes(n)); });
  return R.agora.length === 1 ? `ela ${resultados(v)[Object.keys(resultados(v)).find(k => so[k].length)][3]}` : fraseResultado(v, so);
}
// "as 10 anomalias e falhas" ou, da segunda revistoria em diante, "as 3 anomalias e falhas que continuavam pendentes"
export function oQueVerificou(v, um, varias) {
  const R = resultado(v), q = R.agora.length, t = modo(v) === 'cmp' ? 'em acompanhamento' : q > 1 ? 'pendentes' : 'pendente';
  return q === R.ant.length ? (q > 1 ? `as ${q} ${varias}` : `a ${um}`) : q > 1 ? `as ${q} ${varias} que continuavam ${t}` : `a única ${um} que continuava ${t}`;
}
// primeiro parágrafo das revisões: o resultado da volta ao local
export function paragrafoRev(v, um, varias) {
  const R = resultado(v), nums = numerarNCs(v), b = revisaoBase(v), q = R.agora.length, ja = R.ant.length - q, com = l => l.map(n => ({ n, num: nums[n.id] })), ens = v.revistoria?.tipo === 'ens', d = dataBR(dataRef(v)), vis = ens ? 'a nova medição' : 'a revistoria';
  const t = modo(v) === 'cmp' ? 'em acompanhamento' : q > 1 ? 'pendentes' : 'pendente', laudo = `${ja ? ` que continuava${q > 1 ? 'm' : ''} ${t} no` : ' do'} ${palavra(v)} ${b.rev}`;
  return [!q ? `A${vis.slice(1)} foi feita em ${d}.` : `N${vis} de ${d}, ${q > 1 ? `das ${q} ${varias}${laudo}, ${fraseAgora(v)}` : `a ${ja ? 'única ' : ''}${um}${laudo} ${fraseAgora(v).replace(/^ela /, '')}`}.`,
    ja && `${ja > 1 ? `Outras ${ja} já estavam resolvidas` : 'Outra já estava resolvida'} na revisão anterior.`,
    R.a.length && modo(v) === 'tec' && `${R.a.length > 1 ? 'Agravaram-se' : 'Agravou-se'}: ${cita(com(R.a))}.`,
    R.novas.length ? `${R.novas.length > 1 ? `Foram constatadas ${R.novas.length} novas` : 'Foi constatada uma nova'}: ${cita(com(R.novas))}.` : modo(v) === 'cmp' ? '' : 'Não foi constatado nada novo.'].filter(Boolean).join(' ');
}
export function conclusaoInsp(v) {
  const I = v.inspecao, au = ehAuto(v), pl = planoDeAcao(v), por = p => pl.filter(x => x.p === p), sis = sistemas(v), insp = sis.filter(s => s.st === 'insp').length, out = [];
  const nome = `d${artNome(v.imovel.empreendimento)}${v.imovel.endereco ? ` (${semPonto(v.imovel.endereco)})` : ''}`;
  const rv = comVisita(v), tot = v.ncs.length, cont = q => { const l = [1, 2, 3].map(p => [p, por(p).length]).filter(x => x[1]); return !l.length ? '' : l.length === 1 && l[0][1] === q ? `, ${q > 1 ? 'todas ' : ''}de prioridade ${l[0][0]}` : `: ${listaTxt(l.map(([p, n]) => `${n} de prioridade ${p}`))}`; };
  if (!insp) out.push('Nenhum sistema foi inspecionado até agora. A conclusão depende do que for verificado na vistoria.');
  else out.push(`A ${au ? 'autovistoria' : 'inspeção predial'} ${nome}, com vistoria em ${datasVistoria(v)}, abrangeu ${plural(insp, 'sistema', 'sistemas')}${tot && !rv ? ` e registrou ${plural(tot, 'anomalia ou falha', 'anomalias e falhas')}${cont(tot)}` : rv ? '' : ' e não registrou anomalias nem falhas nos itens inspecionados'}.`);
  if (rv && tot) {
    const vc = pl.filter(x => prazoDe(x.n) !== 0 && limiteDe(v, x.n)?.venc), jaT = pl.filter(x => prazoDe(x.n) === 0 && limiteDe(v, x.n)?.velho);
    const semVer = x => (x.n.rev?.s || 'x') === 'x', jaI = jaT.filter(x => !semVer(x)), jaX = jaT.filter(semVer), tb = jaI.length ? 'também ' : '';   // jaX: não puderam ser vistas de novo, e não se sabe se foram corrigidas
    out.push(paragrafoRev(v, 'anomalia ou falha', 'anomalias e falhas'), pl.length ? `${pl.length > 1 ? `Há ${pl.length} anomalias e falhas pendentes` : 'Há uma anomalia ou falha pendente'}${cont(pl.length)}.${jaI.length ? ` ${jaI.length > 1 ? 'Continuam pendentes as que pediam ação imediata' : 'Continua pendente a que pedia ação imediata'}: ${listaTxt(jaI.map(x => x.num))}.` : ''}${jaX.length ? ` Não foi possível verificar se ${jaX.length > 1 ? `foram corrigidas as que ${tb}pediam` : `foi corrigida a que ${tb}pedia`} ação imediata: ${listaTxt(jaX.map(x => x.num))}.` : ''}${vc.length ? ` O prazo já venceu para ${listaTxt(vc.map(x => x.num))}.` : ''}` : 'Não resta anomalia nem falha a corrigir entre as registradas.');
  }
  const p1 = por(1), im = pl.filter(x => cheio(x.n.tec?.imed)).sort((a, b) => a.num.localeCompare(b.num, 'pt-BR', { numeric: true }));
  if (p1.length) out.push(`${p1.length > 1 ? 'Devem ser tratadas primeiro as' : 'Deve ser tratada primeiro a'} de prioridade 1: ${cita(p1)}.${im.length ? ` Há medida imediata, a adotar antes do reparo, ${im.length > 1 ? 'nas fichas' : 'na ficha'} ${listaTxt(im.map(x => x.num))}.` : ''}`);
  else if (im.length) out.push(`Há medida imediata, a adotar antes do reparo, ${im.length > 1 ? 'nas fichas' : 'na ficha'} ${listaTxt(im.map(x => x.num))}.`);
  const M = resumoManut(v), av = M.A.length + M.N.length, G = regularizados(v);
  if (av) out.push(`A manutenção ${fraseManut(M.A.length, av)}.${M.N.length ? ` ${M.N.length > 1 ? 'Precisam' : 'Precisa'} de correção: ${listaClara(M.N.map(x => x.m.c))}.` : ''}${G.manut.length ? ` ${G.manut.length > 1 ? 'Passaram' : 'Passou'} a atender desde a vistoria anterior: ${listaClara(G.manut.map(m => m.c))}.` : ''}`);
  if (I.usoEd?.s) out.push(I.usoEd.s === 'R' ? 'O uso da edificação é regular, compatível com o previsto.' : `O uso da edificação é irregular${(I.usoEd.tp || []).length ? ` nos seguintes pontos: ${listaClara(I.usoEd.tp.map(minuscula))}` : ''}.`);
  const D = resumoDocs(v), ped = D.resp.filter(x => x.r.s !== 'a').length;
  if (ped) out.push(`${ped > 1 ? `Dos ${ped} documentos solicitados` : 'Do documento solicitado'}, ${plural(D.ok.length + D.venc.length, 'foi apresentado', 'foram apresentados')}${D.venc.length ? `, sendo ${plural(D.venc.length, 'vencido', 'vencidos')}` : ''}${D.falta.length ? `; ${plural(D.falta.length, 'não foi apresentado ou não existe', 'não foram apresentados ou não existem')}` : ''}.${G.docs.length ? ` ${G.docs.length > 1 ? 'Foram regularizados' : 'Foi regularizado'} desde a vistoria anterior: ${listaClara(G.docs.map(d => minuscula(d.t)))}.` : ''}`);
  const nao = sis.filter(s => s.st === 'nao'), solto = sis.filter(s => s.st === 'insp').reduce((t, s) => t + s.NA + s.vazio, 0);   // solto: itens sem verificação dentro dos sistemas inspecionados
  if (insp && nao.length) out.push(`${nao.length > 1 ? 'Sistemas não inspecionados' : 'Sistema não inspecionado'}: ${listaClara(nao.map(s => minuscula(s.nome)))}. A situação ${nao.length > 1 ? 'deles' : 'dele'} é desconhecida até nova verificação.`);
  if (solto) out.push(`${nao.length ? 'Nos demais sistemas' : 'Nos sistemas inspecionados'}, ${plural(solto, 'item não foi verificado', 'itens não foram verificados')}, e a situação ${solto > 1 ? 'deles' : 'dele'}${nao.length ? ' também' : ''} é desconhecida (item 7).`);
  const lei = leiLocal(v.imovel.cidade);
  if (lei?.cert && I.cert) out.push(`Nos termos da ${lei.nome}, a condição da edificação é: ${I.cert.toLowerCase()}.`);
  if (I.prox?.meses) out.push(`Recomenda-se nova ${au ? 'autovistoria' : 'inspeção predial'} em até ${textoMeses(I.prox.meses)}, ${contado(I.prox.meses)} da ${rv ? `vistoria de ${dataBR(v.vistoria?.data)}` : 'data da vistoria'}.`);
  return out;
}
export const situHip = (v, s) => (v.invest?.hip || []).filter(h => h.st === s);
export const evidencias = (h, k = 'fav') => [...(h[`${k}s`] || []), ...(cheio(h[k]) ? [semPonto(h[k])] : [])];
export function conclusaoInv(v) {
  const I = v.invest, n = v.ncs.length, locais = new Set(v.ncs.map(x => x.ambId)).size, out = [], eh = I.ens.length;
  const conf = situHip(v, 'conf'), prov = situHip(v, 'prov'), ab = situHip(v, 'aberta'), desc = situHip(v, 'desc');
  const rv = comVisita(v), M = rv ? mudancasInv(v) : null, falta = v.ncs.some(x => !resolvida(v, x));
  if (rv && n) out.push(paragrafoRev(v, 'manifestação', 'manifestações'));
  const Q = contarItens(v); if (!Q.ver && !n) return ['Nenhum item foi verificado até agora. A conclusão depende do que for verificado na vistoria.'];
  out.push(`${n ? `${rv ? 'Ao todo, a investigação' : 'A vistoria'} registrou ${plural(n, 'manifestação patológica', 'manifestações patológicas')} em ${plural(locais, 'local', 'locais')}` : `A vistoria não registrou manifestações patológicas ${Q.nao ? `nos ${plural(Q.ver, 'item verificado', 'itens verificados')}`.replace('nos 1 item', 'no único item') : 'nos locais verificados'}`}${eh ? `, com ${plural(eh, 'ensaio ou medição', 'ensaios e medições')}` : ''}.${M?.ens.length ? ` ${M.ens.length > 1 ? `Destes, ${M.ens.length} são novos` : 'Um deles é novo'} (${listaTxt(M.ens.map(x => x.cod))}).` : ''}`);
  if (M?.hip.length) out.push(`${M.hip.length > 1 ? 'Mudou a situação destas causas' : 'Mudou a situação de uma causa'} desde a revisão ${revisaoBase(v).rev}: ${listaClara(M.hip.map(h => `${minuscula(semPonto(h.t))} (${h.antes ? `de ${SITUACAO_HIP[h.antes][0].toLowerCase()} para ` : 'nova, '}${SITUACAO_HIP[h.st || 'aberta'][0].toLowerCase()})`))}.`);
  const classe = h => { const c = [nomeOrigem(h.o) && `Origem: ${minuscula(nomeOrigem(h.o))}.`, nomeNatureza(h.nt) && `Natureza: ${minuscula(nomeNatureza(h.nt))}.`].filter(Boolean); return c.length ? ` ${c.join(' ')}` : ''; };
  const apoio = h => { const e = evidencias(h); return e.length ? ` Evidências: ${ponto(e.map(minuscula).join('; '))}` : ''; };
  for (const h of conf) out.push(`Causa confirmada: ${ponto(minuscula(semPonto(h.t)))} ${ponto(h.m)}${apoio(h)}${classe(h)}`);
  for (const h of prov) out.push(`Causa provável: ${ponto(minuscula(semPonto(h.t)))} ${ponto(h.m)}${apoio(h)}${classe(h)} A confirmação depende ${compl(v)}.`);
  if (!n && Q.nao) out.push(`${plural(Q.nao, 'item não foi verificado', 'itens não foram verificados')}, e a situação ${Q.nao > 1 ? 'deles' : 'dele'} é desconhecida (item 7).`);
  if (!n && !conf.length && !prov.length && !ab.length) out.push('Sem manifestação registrada, não há causa a definir.');
  else if (!conf.length && !prov.length) out.push(`Com os dados disponíveis, não foi possível definir a causa.${ab.length ? ` ${ab.length > 1 ? 'Permanecem' : 'Permanece'} em aberto: ${listaClara(ab.map(h => minuscula(semPonto(h.t))))}.` : ''} A definição depende ${compl(v)}.`);
  else if (ab.length) out.push(`${ab.length > 1 ? 'Permanecem' : 'Permanece'} em aberto: ${listaClara(ab.map(h => minuscula(semPonto(h.t))))}.`);
  if (desc.length) out.push(`${desc.length > 1 ? 'Foram descartadas as hipóteses de' : 'Foi descartada a hipótese de'} ${listaTxt(desc.map(h => minuscula(semPonto(h.t))))}.`);
  if (cheio(I.imed)) out.push(`Medida imediata: ${ponto(I.imed)}`);
  const T = tratamentos(v);
  if (T.length && falta) out.push(`A recuperação deve seguir a sequência indicada neste laudo: ${listaTxt(T.map(x => `${x.cod} (${minuscula(semPonto(x.t.t))})`))}.`);
  if (comPrioridade(v) && falta) { const pl = planoDeAcao(v), p1 = pl.filter(x => x.p === 1); out.push(`${p1.length ? `${p1.length > 1 ? 'Devem ser tratadas primeiro as manifestações' : 'Deve ser tratada primeiro a manifestação'} de prioridade 1: ${cita(p1)}. ` : ''}${pl.length > 1 ? 'A prioridade e o prazo de cada uma estão' : 'O prazo está'} no item 11.`); }
  return out;
}
// na investigação revisada: ensaios incluídos agora e causas que mudaram de situação (ou são novas)
export function mudancasInv(v) {
  const J = v.invest, ens = (J.ens || []).map((e, i) => ({ e, cod: codEnsaio(i) })).filter(x => !x.e.antes), hip = (J.hip || []).filter(h => h.antes !== (h.st || 'aberta'));
  return { ens, hip };
}
// quantos aspectos da manutenção atendem, sem "1 dos 1" nem "0 dos 4"
export const fraseManut = (ok, tot) => (tot === 1 ? `${ok ? 'atende' : 'não atende'} ao único aspecto avaliado` : !ok ? `não atende a nenhum dos ${tot} aspectos avaliados` : ok === tot ? `atende a todos os ${tot} aspectos avaliados` : `atende a ${ok} dos ${tot} aspectos avaliados`);
// a conclusão só manda ler a investigação complementar quando ela está no laudo (item 11)
export const temCompl = v => !!v.invest?.inv?.length || cheio(v.invest?.invExtra);
const compl = v => (temCompl(v) ? 'da investigação complementar indicada neste laudo' : 'de investigação complementar');
export const conclusaoAuto = v => (ehInsp(v) ? conclusaoInsp(v) : ehCompra(v) ? conclusaoCompra(v) : ehLoc(v) ? conclusaoLoc(v) : conclusaoInv(v));
export const conclusaoDe = v => { const t = (ehInsp(v) ? v.inspecao?.conc : ehCompra(v) ? v.compra?.conc : ehLoc(v) ? v.loc?.conc : v.invest?.conc) || ''; return cheio(t) ? t.split(/\n+/).map(s => s.trim()).filter(Boolean) : conclusaoAuto(v); };

// Nome curto do ensaio e fichas ligadas, na ordem do laudo
export const nomeEnsaio = e => e.nome || ensaio(e.tp)?.t || 'Ensaio';
export const codEnsaio = i => `E-${String(i + 1).padStart(2, '0')}`;
export const ncsOrdenadas = v => { const nums = numerarNCs(v); return [...v.ncs].sort((a, b) => parseInt(nums[a.id].slice(3), 10) - parseInt(nums[b.id].slice(3), 10)).map(n => ({ n, num: nums[n.id] })); };
export const locaisReais = v => ambientesOrdenados(v).filter(a => a.tipo !== 'P');
export const pctVisitado = v => { const t = num(v.invest?.unTot), c = num(v.invest?.unVis); return t && c !== null ? Math.round((1000 * c) / t) / 10 : null; };
