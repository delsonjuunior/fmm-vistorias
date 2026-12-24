// Laudos fictícios para os testes, um por tipo, com nada, um item, parte ou tudo respondido. montar() e revisar() não gravam nada no aparelho.
import { gruposDoAmbiente, docsDe, AMBIENTES_AREAS } from '../js/roteiro.js';
import { AMBIENTES_CAUTELAR } from '../js/roteiro-cautelar.js';
import { AMBIENTES_INSP, DOCS_INSP, inspecaoVazia } from '../js/roteiro-inspecao.js';
import { AMBIENTES_INV, investVazia } from '../js/roteiro-investigacao.js';
import { cautelarNova } from '../js/cautelar.js';
import { novaRevisao } from '../js/revisao.js';
import * as A from '../js/analise.js';

export const TIPOS = ['recebimento', 'obra', 'areas', 'cautelar', 'via', 'inspecao', 'patologia'], NIVEIS = ['zero', 'um', 'parte', 'parte1', 'tudo', 'tudo1', 'tudo3', 'na'];
const G = (nome, sigla = 'GERAL') => ({ nome, sigla, tipo: 'G' });
const LOCAIS = { recebimento: [{ nome: 'Sala', sigla: 'SALA', tipo: 'S' }, { nome: 'Banheiro social', sigla: 'WC', tipo: 'M' }, G('Geral do imóvel')], obra: [{ nome: 'Sala', sigla: 'SALA', tipo: 'S' }, G('Geral do imóvel')], areas: [...AMBIENTES_AREAS.slice(0, 2), G('Geral da edificação')],
  cautelar: [AMBIENTES_CAUTELAR.edificacao[0], AMBIENTES_CAUTELAR.edificacao.find(a => a.nome === "Sala"), G('Geral da edificação')], via: [AMBIENTES_CAUTELAR.viario[0], AMBIENTES_CAUTELAR.viario[1], G('Geral do logradouro')], inspecao: [...AMBIENTES_INSP.edificio.slice(0, 3), G('Geral da edificação')], patologia: AMBIENTES_INV.umi.slice(0, 3) };
function base(t, cheio) {
  const insp = t === 'inspecao', inv = t === 'patologia', via = t === 'via', caut = t === 'cautelar' || via, pr = t === 'areas' || insp, q = caut || insp || inv;
  const v = { id: `t34-${t}`, criadoEm: '2026-12-10T10:00:00Z', versao: '3.4', lista: 2, tipoLaudo: via ? 'cautelar' : t, numero: '034/2026', revisao: 'R00', pacotes: [], pavs: [], historico: [], ncs: [], fotosImovel: [], fotosObra: [], artFotos: [], anexos: [], emitidos: [], planta: null, assinatura: null, equipamentos: [],
    cliente: { tratamento: '', nome: '', cpf: '', exibirCpf: false, condicao: pr ? 'sindico' : caut ? 'representante' : 'proprietario', telefone: '', email: '', repr: '' },
    imovel: { tipo: pr ? 'edificio' : t === 'obra' || caut ? 'casa' : 'apartamento', unidade: '', empreendimento: '', construtora: '', endereco: '', cidade: '', areaMemorial: '' },
    vistoria: { data: '2026-12-10', acompanhantes: '', representante: '', energia: q ? true : null, agua: q ? true : null, gas: q ? true : null, naoAcessados: '' }, documentos: {},
    responsavel: { nome: 'Fabíola Monteiro Martins', titulo: 'Engenheira Civil', crea: 'CREA-SP nº 5070445655', art: '' }, opcionais: { art: false, croqui: false, fotosImovel: true, tolDim: '1', passos: true } };
  if (caut) v.cautelar = { objeto: via ? 'viario' : 'edificacao', ocupante: '', ocupanteCond: 'Proprietário(a)', ocupanteTel: '', uso: 'Residencial', pavimentos: '', idade: '', estrutura: '', cobertura: '', padrao: '', conservacao: '', extensao: '', largura: '', pavimento: '', calcadas: '', drenagem: '', trafego: '', assOcupante: null, ...cautelarNova(), obra: { desc: '', executora: '', endereco: '', distancia: '', inicio: '', situacao: '', area: '' } };
  if (insp) v.inspecao = inspecaoVazia(); if (inv) v.invest = investVazia();
  v.documentos = Object.fromEntries(docsDe(v).map(d => [d.k, false]));
  if (cheio) {
    v.cliente = { ...v.cliente, tratamento: pr ? 'Condomínio' : caut ? 'Empresa' : 'Sra.', nome: pr ? 'Condomínio Edifício Exemplo' : caut ? 'Construtora Fictícia Ltda.' : 'Cliente Fictícia', repr: pr ? 'Marta Exemplo, síndica' : '' };
    Object.assign(v.imovel, { unidade: pr || caut || t === 'obra' ? '' : 'Apto 52', empreendimento: caut || t === 'obra' ? '' : 'Edifício Exemplo', construtora: q ? '' : 'Construtora Exemplo Ltda.', endereco: via ? 'Rua Exemplo, do nº 100 ao nº 300' : 'Rua Exemplo, 100', cidade: 'Santos/SP', areaMemorial: '68,40' });
    Object.assign(v.vistoria, { acompanhantes: 'o zelador', energia: true, agua: true, gas: q });
    const d = docsDe(v)[0]; if (d) v.documentos[d.k] = true;
    if (caut) { Object.assign(v.cautelar, via ? { extensao: '200', largura: '7,5', pavimento: 'Asfalto', conservacao: 'Regular' } : { pavimentos: '2', idade: '25', estrutura: 'Concreto armado', acesso: 'ok', nivel: '2', conservacao: 'Regular' }); Object.assign(v.cautelar.obra, { desc: 'Construção de edifício de 12 pavimentos', executora: 'Construtora Fictícia Ltda.', endereco: 'Rua Exemplo, 150', distancia: via ? '' : '1,5', inicio: '2027-01-15', situacao: 'Não começou' }); }
    if (insp) { Object.assign(v.inspecao, { resp: { nome: 'Marta Exemplo', cargo: 'Síndico(a)', doc: '' }, ocup: '08/1988', uso: 'Residencial', nEd: '1', nPav: '13', nUn: '44' }); DOCS_INSP.forEach((x, i) => { v.inspecao.docs[x.k] = { s: i % 3 ? 'r' : 'n', val: '', em: '', obs: '' }; }); }
    if (inv) Object.assign(v.invest, { temas: ['umi'], motivo: 'descobrir a origem da mancha no teto', idade: '32' });
  }
  v.ambientes = LOCAIS[t].map((a, i) => ({ ...a, id: `t34-a${i}`, itens: {}, extras: [] })); return v;
}
let k = 0;
export function ficha(v, a) {
  const its = gruposDoAmbiente(a, v).flatMap(g => g.itens).filter(i => a.itens[i.id]?.s !== 'NC'), tec = ['inspecao', 'patologia'].includes(v.tipoLaudo), it = its.find(i => (tec ? i.mf?.length : i.nc || i.o)) || its[0], tl = it.nc || it.o || 'Peça solta';
  const n = { id: `t34-n${++k}`, ambId: a.id, itemId: it.id, titulo: tl, destaque: '', descricao: `Constatou-se ${tl.toLowerCase()} no ambiente ${a.nome}.`, requisito: '', medida: '', medida2: '', unidade: '', abertura: '', area: '', local: 'parede da janela', fotos: [], croqui: null, criadoEm: `2026-12-10T10:00:${String(k % 60).padStart(2, '0')}.000Z`, ...(tec ? { tec: A.tecVazio() } : {}) };
  if (tec) { A.aplicarManif(n, it.mf[0], v); const t = A.tecDe(n); if (A.ehInsp(v)) { t.origem = A.origensSugeridas(n)[0] || 'inv'; t.ok = true; } n.descricao = A.descricaoTec(n, a); }
  if (v.tipoLaudo === 'cautelar') n.anom = v.cautelar.objeto === 'viario' ? 'V3' : 2;
  a.itens[it.id] = { s: 'NC' }; v.ncs.push(n);
}
export const encher = (v, ambs, s = { s: 'C' }) => ambs.forEach(a => gruposDoAmbiente(a, v).forEach(g => g.itens.forEach(i => { a.itens[i.id] ??= { ...s }; })));
export function montar(t, nivel, cheio = true) {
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
// revistoria: res = um resultado por ficha antiga ('c' corrigida, 'p' em parte, 'n' não, 'a' aumentou, 'x' não deu para ver, '-' sem resposta)
export function revisar(t, res, cheio = true, tipo = 'rep', nivel = 'tudo3') {
  const v = montar(t, nivel, cheio); v.emitidoEm = '2026-12-12'; const n = novaRevisao(v, tipo, { id: `t34-${t}-R01`, hoje: '2026-12-18' }); n.ncs.forEach((c, i) => { const s = res[i % res.length]; c.rev = { s: s === '-' ? '' : s, obs: '', fotos: [] }; }); return n;
}
