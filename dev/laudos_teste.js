// Laudos fictícios para os testes, um por tipo, com nada, um item, parte ou tudo respondido. montar() e revisar() não gravam nada no aparelho.
import { gruposDoAmbiente, docsDe, AMBIENTES_AREAS } from '../js/roteiro.js';
import { AMBIENTES_CAUTELAR } from '../js/roteiro-cautelar.js';
import { AMBIENTES_INSP, DOCS_INSP, inspecaoVazia } from '../js/roteiro-inspecao.js';
import { AMBIENTES_INV, investVazia } from '../js/roteiro-investigacao.js';
import { AMBIENTES_COMPRA, compraVazia } from '../js/roteiro-compra.js';
import { AMBIENTES_LOC, completarLoc } from '../js/roteiro-locacao.js';
import { descricaoLoc, saidaDe } from '../js/locacao.js';
import { parecerVazio, novoCap, novoQuesito } from '../js/parecer.js';
import { cautelarNova } from '../js/cautelar.js';
import { novaRevisao } from '../js/revisao.js';
import * as A from '../js/analise.js';

// TIPOS: os que já existiam até a 4.0 (alguns testes contam por eles). CHECK: todos os que têm checklist. PARECERES: o documento livre, um por tipo
export const TIPOS = ['recebimento', 'obra', 'areas', 'cautelar', 'via', 'inspecao', 'patologia'], CHECK = [...TIPOS, 'compra', 'locacao'], PARECERES = ['par', 'ass', 'per', 'con', 'rel', 'que'], TODOS = [...CHECK, ...PARECERES], NIVEIS = ['zero', 'um', 'parte', 'parte1', 'tudo', 'tudo1', 'tudo3', 'na'];
const G = (nome, sigla = 'GERAL') => ({ nome, sigla, tipo: 'G' });
const LOCAIS = { recebimento: [{ nome: 'Sala', sigla: 'SALA', tipo: 'S' }, { nome: 'Banheiro social', sigla: 'WC', tipo: 'M' }, G('Geral do imóvel')], obra: [{ nome: 'Sala', sigla: 'SALA', tipo: 'S' }, G('Geral do imóvel')], areas: [...AMBIENTES_AREAS.slice(0, 2), G('Geral da edificação')],
  cautelar: [AMBIENTES_CAUTELAR.edificacao[0], AMBIENTES_CAUTELAR.edificacao.find(a => a.nome === "Sala"), G('Geral da edificação')], via: [AMBIENTES_CAUTELAR.viario[0], AMBIENTES_CAUTELAR.viario[1], G('Geral do logradouro')], inspecao: [...AMBIENTES_INSP.edificio.slice(0, 3), G('Geral da edificação')], patologia: AMBIENTES_INV.umi.slice(0, 3), compra: [...AMBIENTES_COMPRA.apartamento.slice(0, 2), G('Geral do imóvel')], locacao: [AMBIENTES_LOC.apartamento[0], AMBIENTES_LOC.apartamento.find(a => a.nome === 'Banheiro social'), G('Geral do imóvel')], parecer: [G('Geral')] };
function base(t, cheio) {
  const insp = t === 'inspecao', inv = t === 'patologia', via = t === 'via', caut = t === 'cautelar' || via, pr = t === 'areas' || insp, cp = t === 'compra', lc = t === 'locacao', q = caut || insp || inv || cp || lc || t === 'parecer';
  const v = { id: `t34-${t}`, criadoEm: '2026-12-10T10:00:00Z', versao: '3.4', lista: 2, tipoLaudo: via ? 'cautelar' : t, numero: '034/2026', revisao: 'R00', pacotes: [], pavs: [], historico: [], ncs: [], fotosImovel: [], fotosObra: [], artFotos: [], anexos: [], emitidos: [], planta: null, assinatura: null, equipamentos: [],
    cliente: { tratamento: '', nome: '', cpf: '', exibirCpf: false, condicao: pr ? 'sindico' : caut ? 'representante' : cp ? 'interessado' : lc ? 'locador' : 'proprietario', telefone: '', email: '', repr: '' },
    imovel: { tipo: pr ? 'edificio' : t === 'obra' || caut ? 'casa' : 'apartamento', unidade: '', empreendimento: '', construtora: '', endereco: '', cidade: '', areaMemorial: '' },
    vistoria: { data: '2026-12-10', acompanhantes: '', representante: '', energia: q ? true : null, agua: q ? true : null, gas: q ? true : null, naoAcessados: '' }, documentos: {},
    responsavel: { nome: 'Fabíola Monteiro Martins', titulo: 'Engenheira Civil', crea: 'CREA-SP nº 5070445655', art: '' }, opcionais: { art: false, croqui: false, fotosImovel: true, tolDim: '1', passos: true } };
  if (caut) v.cautelar = { objeto: via ? 'viario' : 'edificacao', ocupante: '', ocupanteCond: 'Proprietário(a)', ocupanteTel: '', uso: 'Residencial', pavimentos: '', idade: '', estrutura: '', cobertura: '', padrao: '', conservacao: '', extensao: '', largura: '', pavimento: '', calcadas: '', drenagem: '', trafego: '', assOcupante: null, ...cautelarNova(), obra: { desc: '', executora: '', endereco: '', distancia: '', inicio: '', situacao: '', area: '' } };
  if (insp) v.inspecao = inspecaoVazia(); if (inv) v.invest = investVazia(); if (cp) v.compra = compraVazia(); if (lc) v.loc = completarLoc({ fase: 'ent' });
  v.documentos = Object.fromEntries(docsDe(v).map(d => [d.k, false]));
  if (cheio) {
    v.cliente = { ...v.cliente, tratamento: pr ? 'Condomínio' : caut ? 'Empresa' : 'Sra.', nome: pr ? 'Condomínio Edifício Exemplo' : caut ? 'Construtora Fictícia Ltda.' : 'Cliente Fictícia', repr: pr ? 'Marta Exemplo, síndica' : '' };
    Object.assign(v.imovel, { unidade: pr || caut || t === 'obra' ? '' : 'Apto 52', empreendimento: caut || t === 'obra' ? '' : 'Edifício Exemplo', construtora: q ? '' : 'Construtora Exemplo Ltda.', endereco: via ? 'Rua Exemplo, do nº 100 ao nº 300' : 'Rua Exemplo, 100', cidade: 'Santos/SP', areaMemorial: '68,40' });
    Object.assign(v.vistoria, { acompanhantes: 'o zelador', energia: true, agua: true, gas: q });
    const d = docsDe(v)[0]; if (d) v.documentos[d.k] = true;
    if (caut) { Object.assign(v.cautelar, via ? { extensao: '200', largura: '7,5', pavimento: 'Asfalto', conservacao: 'Regular' } : { pavimentos: '2', idade: '25', estrutura: 'Concreto armado', acesso: 'ok', nivel: '2', conservacao: 'Regular' }); Object.assign(v.cautelar.obra, { desc: 'Construção de edifício de 12 pavimentos', executora: 'Construtora Fictícia Ltda.', endereco: 'Rua Exemplo, 150', distancia: via ? '' : '1,5', inicio: '2027-01-15', situacao: 'Não começou' }); }
    if (insp) { Object.assign(v.inspecao, { resp: { nome: 'Marta Exemplo', cargo: 'Síndico(a)', doc: '' }, ocup: '08/1988', uso: 'Residencial', nEd: '1', nPav: '13', nUn: '44' }); DOCS_INSP.forEach((x, i) => { v.inspecao.docs[x.k] = { s: i % 3 ? 'r' : 'n', val: '', em: '', obs: '' }; }); }
    if (inv) Object.assign(v.invest, { temas: ['umi'], motivo: 'descobrir a origem da mancha no teto', idade: '32' });
    if (cp) Object.assign(v.compra, { fase: 'proposta', ocup: 'vazio', ano: '1994', inf: 'o corretor', anam: { tempo: 'desde 1999' }, areas: { mat: '78,40', iptu: '92', proj: '', med: '' }, mud: [{ id: 'm1', t: 'Trocar o piso da sala', r: 'cond', j: 'Conferir a altura das portas.' }] });
  }
  v.ambientes = LOCAIS[t].map((a, i) => ({ ...a, id: `t34-a${i}`, itens: {}, extras: [] }));
  if (cheio && lc) {
    v.loc = completarLoc({ ...v.loc, locatario: 'Locatária Fictícia', imob: 'Imobiliária Exemplo', uso: 'res', mob: 'parte', contrato: { n: '12/2026', ini: '2026-12-15', fim: '2029-06-14', dias: '10' }, chaves: [{ id: 'k1', t: 'Porta de entrada', q: '3', dev: '' }, { id: 'k2', t: 'Controle do portão', q: '2', dev: '' }], med: { luz: { n: '123456', ent: '15230' }, agua: { n: '7788', ent: '412,5' } }, cap: { lig: 'bifásica, 220 V', disj: '63 A' } });
    v.ambientes[0].acab = { piso: { m: 'Porcelanato', e: 'bom' }, parede: { m: 'Pintura', e: 'novo' }, forro: { m: 'Gesso', e: 'bom' }, esq: { m: 'Madeira', e: 'reg' } }; v.ambientes[1].acab = { piso: { m: 'Cerâmica', e: 'bom' }, parede: { m: 'Azulejo ou cerâmica', e: 'bom' } };
    v.ambientes[0].bens = [{ id: 'b1', t: 'Sofá', q: '1', e: 'bom', obs: 'tecido cinza' }, { id: 'b2', t: 'Cadeira', q: '4', e: 'reg', obs: '' }];
  }
  return v;
}
let k = 0;
export function ficha(v, a) {
  const its = gruposDoAmbiente(a, v).flatMap(g => g.itens).filter(i => a.itens[i.id]?.s !== 'NC'), tec = ['inspecao', 'patologia', 'compra'].includes(v.tipoLaudo), it = its.find(i => (tec ? i.mf?.length : i.nc || i.o)) || its[0], tl = it.nc || it.o || 'Peça solta';
  const n = { id: `t34-n${++k}`, ambId: a.id, itemId: it.id, titulo: tl, destaque: '', descricao: `Constatou-se ${tl.toLowerCase()} no ambiente ${a.nome}.`, requisito: '', medida: '', medida2: '', unidade: '', abertura: '', area: '', local: 'parede da janela', fotos: [], croqui: null, criadoEm: `2026-12-10T10:00:${String(k % 60).padStart(2, '0')}.000Z`, ...(tec ? { tec: A.tecVazio() } : {}) };
  if (tec) { A.aplicarManif(n, it.mf[0], v); const t = A.tecDe(n); if (A.ehCompra(v)) t.ok = true; if (A.ehInsp(v)) { t.origem = A.origensSugeridas(n)[0] || 'inv'; t.ok = true; } n.descricao = A.descricaoTec(n, a); }
  if (v.tipoLaudo === 'cautelar') n.anom = v.cautelar.objeto === 'viario' ? 'V3' : 2;
  if (v.tipoLaudo === 'locacao') n.descricao = descricaoLoc(n, a);
  a.itens[it.id] = { s: 'NC' }; v.ncs.push(n);
}
export const encher = (v, ambs, s = { s: 'C' }) => ambs.forEach(a => gruposDoAmbiente(a, v).forEach(g => g.itens.forEach(i => { a.itens[i.id] ??= { ...s }; })));
// parecer: nivel conta capítulos escritos. Todo documento que não é de quesitos ganha um capítulo de fichas quando o nível pede fichas
function montarPar(doc, nivel, cheio) {
  const v = base('parecer', cheio), P = v.parecer = parecerVazio(doc), nF = nivel === 'tudo3' ? 3 : /1$/.test(nivel) ? 1 : 0, tudo = nivel.startsWith('tudo'); v.id = `t34-${doc}`; k = 0;
  if (cheio) { P.assunto = 'Mancha de umidade no teto do banheiro'; P.vist ||= 'sim'; if (P.proc && ['ass', 'per', 'que'].includes(doc)) Object.assign(P.proc, { num: '0000000-92.2026.8.26.0000', vara: '1ª Vara Cível de Santos', autor: 'Autora Fictícia', reu: 'Condomínio Fictício', perito: 'Perito Fictício', parte: 'autor', laudo: 'de 10/12/2026, fls. 100 a 130' }); }
  const cs = P.caps.filter(c => c.k === 'txt'), n = tudo ? cs.length : nivel === 'um' ? 1 : nivel.startsWith('parte') ? Math.ceil(cs.length / 2) : 0; cs.slice(0, n).forEach((c, i) => { c.txt = `A mancha foi vista em três pontos do teto, no trecho ${i + 1}.\n- ponto mais escuro junto ao ralo;\n- borda seca perto da janela.`; });
  if (P.caps.some(c => c.k === 'ques')) for (let i = 0; i < (tudo ? 3 : nivel === 'um' ? 1 : nivel.startsWith('parte') ? 2 : 0); i++) P.ques.push({ ...novoQuesito(v, `Qual é a causa da mancha ${i + 1}?`, doc === 'per' ? 'autor' : doc === 'que' ? 'reu' : 'autor'), r: doc === 'que' || (nivel.startsWith('parte') && i) ? '' : 'A água vem do ralo do pavimento de cima.' });
  if (nF && doc !== 'que') { if (!P.caps.some(c => c.k === 'fichas')) P.caps.push(novoCap('fic')); for (let i = 0; i < nF; i++) v.ncs.push({ id: `t34-n${++k}`, ambId: 't34-a0', itemId: 'par-ficha', titulo: `Mancha ${i + 1} no teto`, destaque: '', descricao: 'Mancha de contorno irregular, úmida ao toque.', descManual: true, requisito: '', medida: '', medida2: '', unidade: '', abertura: '', area: '', local: i ? `banheiro ${i}` : 'banheiro', fotos: [], croqui: null, criadoEm: `2026-12-10T10:00:0${k}.000Z` }); v.ambientes[0].itens['par-ficha'] = { s: 'NC' }; }
  if (tudo && doc !== 'que') P.conc = 'A mancha tem origem no ralo do pavimento de cima.'; return v;
}
export function montar(t, nivel, cheio = true) {
  if (PARECERES.includes(t)) return montarPar(t, nivel, cheio);
  const v = base(t, cheio), a = v.ambientes; k = 0;
  if (nivel === 'um') a[0].itens[gruposDoAmbiente(a[0], v)[0].itens[0].id] = { s: 'C' };
  if (nivel === 'parte1' || nivel === 'tudo1' || nivel === 'tudo3') ficha(v, a[0]);
  if (nivel === 'tudo3') { ficha(v, a[0]); ficha(v, a[1]); }
  if (cheio && ['recebimento', 'obra', 'areas'].includes(t)) v.ncs.forEach((n, i, l) => { n.destaque = l.length === 1 ? (nivel === 'tudo1' ? 'uso' : 'seg') : ['seg', 'uso', 'uso'][i]; });   // só uso, só segurança e os dois juntos
  if (nivel.startsWith('parte')) { encher(v, a.slice(0, 1)); const i = gruposDoAmbiente(a[1], v)[0].itens[0]; a[1].itens[i.id] = { s: 'NA', motivo: 'Sem acesso' }; }
  if (nivel.startsWith('tudo')) encher(v, a);
  if (nivel === 'na') encher(v, a, { s: 'NA', motivo: 'Sem acesso' });
  return v;
}
// saída de locação a partir da entrada de teste: res como em revisar() ('n' igual, 'a' piorou, 'c' reparada, 'x' não verificada). Os itens sem ficha ficam iguais à entrada
export function saida(res = ['n'], cheio = true, nivel = 'tudo3') {
  const v = montar('locacao', nivel, cheio); v.emitidoEm = '2026-12-12'; const s = saidaDe(v, { id: 't34-saida', hoje: '2027-06-18' });
  s.ncs.forEach((c, i) => { const k = res[i % res.length]; c.rev = { s: k === '-' ? '' : k, obs: '', fotos: [] }; if (k === 'a') c.mud = { k: 'dano', aut: '', doc: '' }; });
  s.ambientes.forEach(a => gruposDoAmbiente(a, s).forEach(g => g.itens.forEach(i => { const f = s.ncs.find(n => n.ambId === a.id && n.itemId === i.id), r = f?.rev.s; if (r === '') return; a.itens[i.id] = f ? { s: { n: 'C', a: 'NC', c: 'NC', x: 'NA' }[r], ...(r === 'x' ? { motivo: 'Sem acesso' } : {}) } : { s: a.antes[i.id] === 'IN' ? 'IN' : a.antes[i.id] ? 'C' : 'NA', ...(a.antes[i.id] ? {} : { motivo: 'Sem acesso' }) }; })));
  return s;
}
// revistoria: res = um resultado por ficha antiga ('c' corrigida, 'p' em parte, 'n' não, 'a' aumentou, 'x' não deu para ver, '-' sem resposta)
export function revisar(t, res, cheio = true, tipo = 'rep', nivel = 'tudo3') {
  const v = montar(t, nivel, cheio); v.emitidoEm = '2026-12-12'; if (PARECERES.includes(t)) tipo = 'comp'; const n = novaRevisao(v, tipo, { id: `t34-${t}-R01`, hoje: '2026-12-18' }); n.ncs.forEach((c, i) => { const s = res[i % res.length]; c.rev = { s: s === '-' ? '' : s, obs: '', fotos: [] }; }); return n;
}
