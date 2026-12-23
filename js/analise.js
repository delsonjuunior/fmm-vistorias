// Cálculos e textos comuns da inspeção predial e da investigação: medidas, origem, prioridade, prazo, plano de ação e conclusão automática.
// Usado nas telas, nas pendências, na planilha e no PDF. Não depende da tela.
import { manif, constatou, minuscula, tituloDe, SISTEMAS } from './catalogo.js';
import { terapia } from './terapias.js';
import { ensaio } from './ensaios.js';
import { numerarNCs, ambientesOrdenados } from './laudo.js';
import { gruposDoAmbiente, grupoDoItem, acharItem } from './roteiro.js';
import { ORIGENS, patamar, produtoGUT, prazoSugerido, TETO, DOCS_INSP, situacaoDoc, MANUT, sistemasDoLaudo, leiLocal, textoMeses } from './roteiro-inspecao.js';
import { ORIGENS_INV, NATUREZAS } from './roteiro-investigacao.js';

export const ehInsp = v => v?.tipoLaudo === 'inspecao';
export const ehInv = v => v?.tipoLaudo === 'patologia';
export const ehTec = v => ehInsp(v) || ehInv(v);

const cheio = s => String(s ?? '').trim() !== '';
const dataBR = d => (d ? String(d).split('-').reverse().join('/') : '');
export const listaTxt = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
export const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const ponto = s => { s = String(s || '').trim(); return !s || /[.!?]$/.test(s) ? s : `${s}.`; };
const semPonto = s => String(s || '').trim().replace(/\.$/, '');
// todas as datas da vistoria: "10/12/2026 e 11/12/2026"
export const datasVistoria = v => listaTxt([dataBR(v.vistoria?.data), ...String(v.vistoria?.outrasDatas || '').split(/\s*[;,]\s*|\s+e\s+/).map(semPonto)].filter(Boolean));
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
  if (ehInsp(v)) {
    troca(t, 'pc', m.p || '', a?.p || '', ''); troca(t, 'gut', [...(m.g || [0, 0, 0])], a?.g || [0, 0, 0], [0, 0, 0]);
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
const num = s => { const x = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(x) ? x : null; };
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
export function planoDeAcao(v) {
  const nums = numerarNCs(v), or = x => parseInt(x.num.slice(3), 10);
  return v.ncs.map(n => ({ n, num: nums[n.id], p: patamar(n), gut: produtoGUT(n.tec?.gut), prazo: prazoDe(n), sis: nomeSis(n), amb: v.ambientes.find(a => a.id === n.ambId) }))
    .sort((a, b) => (a.p || 9) - (b.p || 9) || (a.prazo === '' ? 1e9 : a.prazo) - (b.prazo === '' ? 1e9 : b.prazo) || b.gut - a.gut || or(a) - or(b));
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
  const l = DOCS_INSP.map(d => { const r = v.inspecao?.docs?.[d.k] || {}; return { d, r, s: situacaoDoc(d, r, v.vistoria?.data) }; });
  return { todos: l, resp: l.filter(x => x.r.s), sem: l.filter(x => !x.r.s), ok: l.filter(x => x.s.c === 'ok'), venc: l.filter(x => x.s.t === 'Vencido'), falta: l.filter(x => ['n', 'x'].includes(x.r.s)), pend: l.filter(x => x.s.c === 'al') };
}
export function resumoManut(v) {
  const M = v.inspecao?.manut || {}, l = MANUT.map(m => ({ m, r: M[m.k] || {} }));
  return { todos: l, sem: l.filter(x => !x.r.s), A: l.filter(x => x.r.s === 'A'), N: l.filter(x => x.r.s === 'N'), X: l.filter(x => x.r.s === 'X') };
}
export const sistemas = v => sistemasDoLaudo(v, gruposDoAmbiente);
export const naoInspecionados = v => sistemas(v).filter(s => s.st === 'nao');

// ---------- conclusões automáticas (a pessoa pode reescrever; aqui sai um parágrafo por assunto) ----------
const cita = l => listaTxt(l.map(x => `${x.num} (${minuscula(semPonto(x.n.titulo))})`));
export function conclusaoInsp(v) {
  const I = v.inspecao, pl = planoDeAcao(v), por = p => pl.filter(x => x.p === p), sis = sistemas(v), insp = sis.filter(s => s.st === 'insp').length, out = [];
  const nome = `d${artNome(v.imovel.empreendimento)}${v.imovel.endereco ? ` (${semPonto(v.imovel.endereco)})` : ''}`;
  const cont = [1, 2, 3].map(p => [p, por(p).length]).filter(x => x[1]).map(([p, q]) => `${q} de prioridade ${p}`);
  out.push(`A inspeção predial ${nome}, com vistoria em ${datasVistoria(v)}, abrangeu ${plural(insp, 'sistema', 'sistemas')}${pl.length ? ` e registrou ${plural(pl.length, 'anomalia ou falha', 'anomalias e falhas')}${cont.length ? `: ${listaTxt(cont)}` : ''}` : ' e não registrou anomalias nem falhas nos itens inspecionados'}.`);
  const p1 = por(1), im = pl.filter(x => cheio(x.n.tec?.imed)).sort((a, b) => a.num.localeCompare(b.num, 'pt-BR', { numeric: true }));
  if (p1.length) out.push(`Devem ser tratadas primeiro as de prioridade 1: ${cita(p1)}.${im.length ? ` Há medida imediata, a adotar antes do reparo, ${im.length > 1 ? 'nas fichas' : 'na ficha'} ${listaTxt(im.map(x => x.num))}.` : ''}`);
  else if (im.length) out.push(`Há medida imediata, a adotar antes do reparo, ${im.length > 1 ? 'nas fichas' : 'na ficha'} ${listaTxt(im.map(x => x.num))}.`);
  const M = resumoManut(v), av = M.A.length + M.N.length;
  if (av) out.push(`A manutenção atende a ${M.A.length} dos ${av} aspectos avaliados.${M.N.length ? ` ${M.N.length > 1 ? 'Precisam' : 'Precisa'} de correção: ${listaTxt(M.N.map(x => x.m.c))}.` : ''}`);
  if (I.usoEd?.s) out.push(I.usoEd.s === 'R' ? 'O uso da edificação é regular, compatível com o previsto.' : `O uso da edificação é irregular${(I.usoEd.tp || []).length ? ` nos seguintes pontos: ${listaTxt(I.usoEd.tp.map(minuscula))}` : ''}.`);
  const D = resumoDocs(v), ped = D.resp.filter(x => x.r.s !== 'a').length;
  if (ped) out.push(`${ped > 1 ? `Dos ${ped} documentos solicitados` : 'Do documento solicitado'}, ${plural(D.ok.length + D.venc.length, 'foi apresentado', 'foram apresentados')}${D.venc.length ? `, sendo ${plural(D.venc.length, 'vencido', 'vencidos')}` : ''}${D.falta.length ? `; ${plural(D.falta.length, 'não foi apresentado ou não existe', 'não foram apresentados ou não existem')}` : ''}.`);
  const nao = sis.filter(s => s.st === 'nao');
  if (nao.length) out.push(`${nao.length > 1 ? 'Sistemas não inspecionados' : 'Sistema não inspecionado'}: ${listaTxt(nao.map(s => minuscula(s.nome)))}. A situação ${nao.length > 1 ? 'deles' : 'dele'} é desconhecida até nova verificação.`);
  const lei = leiLocal(v.imovel.cidade);
  if (lei?.cert && I.cert) out.push(`Nos termos da ${lei.nome}, a condição da edificação é: ${I.cert.toLowerCase()}.`);
  if (I.prox?.meses) out.push(`Recomenda-se nova inspeção predial em até ${textoMeses(I.prox.meses)}, ${contado(I.prox.meses)} da data da vistoria.`);
  return out;
}
export const situHip = (v, s) => (v.invest?.hip || []).filter(h => h.st === s);
export const evidencias = (h, k = 'fav') => [...(h[`${k}s`] || []), ...(cheio(h[k]) ? [semPonto(h[k])] : [])];
export function conclusaoInv(v) {
  const I = v.invest, n = v.ncs.length, locais = new Set(v.ncs.map(x => x.ambId)).size, out = [], eh = I.ens.length;
  const conf = situHip(v, 'conf'), prov = situHip(v, 'prov'), ab = situHip(v, 'aberta'), desc = situHip(v, 'desc');
  out.push(`${n ? `A vistoria registrou ${plural(n, 'manifestação patológica', 'manifestações patológicas')} em ${plural(locais, 'local', 'locais')}` : 'A vistoria não registrou manifestações patológicas nos locais verificados'}${eh ? `, com ${plural(eh, 'ensaio ou medição', 'ensaios e medições')}` : ''}.`);
  const classe = h => { const c = [nomeOrigem(h.o) && `Origem: ${minuscula(nomeOrigem(h.o))}.`, nomeNatureza(h.nt) && `Natureza: ${minuscula(nomeNatureza(h.nt))}.`].filter(Boolean); return c.length ? ` ${c.join(' ')}` : ''; };
  const apoio = h => { const e = evidencias(h); return e.length ? ` Evidências: ${ponto(e.map(minuscula).join('; '))}` : ''; };
  for (const h of conf) out.push(`Causa confirmada: ${ponto(minuscula(semPonto(h.t)))} ${ponto(h.m)}${apoio(h)}${classe(h)}`);
  for (const h of prov) out.push(`Causa provável: ${ponto(minuscula(semPonto(h.t)))} ${ponto(h.m)}${apoio(h)}${classe(h)} A confirmação depende da investigação complementar indicada neste laudo.`);
  if (!conf.length && !prov.length) out.push(`Com os dados disponíveis, não foi possível definir a causa.${ab.length ? ` Permanecem em aberto: ${listaTxt(ab.map(h => minuscula(semPonto(h.t))))}.` : ''} A definição depende da investigação complementar indicada neste laudo.`);
  else if (ab.length) out.push(`Permanecem em aberto: ${listaTxt(ab.map(h => minuscula(semPonto(h.t))))}.`);
  if (desc.length) out.push(`${desc.length > 1 ? 'Foram descartadas as hipóteses de' : 'Foi descartada a hipótese de'} ${listaTxt(desc.map(h => minuscula(semPonto(h.t))))}.`);
  if (cheio(I.imed)) out.push(`Medida imediata: ${ponto(I.imed)}`);
  const T = tratamentos(v);
  if (T.length) out.push(`A recuperação deve seguir a sequência indicada neste laudo: ${listaTxt(T.map(x => `${x.cod} (${minuscula(semPonto(x.t.t))})`))}.`);
  return out;
}
export const conclusaoAuto = v => (ehInsp(v) ? conclusaoInsp(v) : conclusaoInv(v));
export const conclusaoDe = v => { const t = (ehInsp(v) ? v.inspecao?.conc : v.invest?.conc) || ''; return cheio(t) ? t.split(/\n+/).map(s => s.trim()).filter(Boolean) : conclusaoAuto(v); };

// Nome curto do ensaio e fichas ligadas, na ordem do laudo
export const nomeEnsaio = e => e.nome || ensaio(e.tp)?.t || 'Ensaio';
export const codEnsaio = i => `E-${String(i + 1).padStart(2, '0')}`;
export const ncsOrdenadas = v => { const nums = numerarNCs(v); return [...v.ncs].sort((a, b) => parseInt(nums[a.id].slice(3), 10) - parseInt(nums[b.id].slice(3), 10)).map(n => ({ n, num: nums[n.id] })); };
export const locaisReais = v => ambientesOrdenados(v).filter(a => a.tipo !== 'P');
export const pctVisitado = v => { const t = num(v.invest?.unTot), c = num(v.invest?.unVis); return t && c !== null ? Math.round((1000 * c) / t) / 10 : null; };
