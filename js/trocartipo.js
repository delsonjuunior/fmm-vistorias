// Trocar o tipo do laudo enquanto o checklist está vazio: continua o que serve para o outro tipo, e o aviso traz "Desfazer".
import * as db from './db.js';
import { TIPOS_LAUDO, OPCOES_LAUDO, docsDe } from './roteiro.js';
import { DOCS_INSP, inspecaoVazia, ehAuto } from './roteiro-inspecao.js';
import { investVazia } from './roteiro-investigacao.js';
import { compraVazia } from './roteiro-compra.js';
import { ESPECIE, ehPar, capVazio } from './parecer.js';
import { escolherEspecie } from './telaparecer.js';
import { plural, listaTxt } from './analise.js';
import { todasFotos, palavra } from './laudo.js';
import { paraLaudo, condicaoNo } from './clientes.js';
import { ehSaida } from './roteiro-locacao.js';
import { ambVazio, sairam, voltaram, TEMPO } from './desfazer.js';
import { noTrabalho } from './guarda.js';
import { iso } from './gestao.js';
import { refazerEquip } from './caso.js';
import { podeTipo } from './acesso.js';

const cheio = s => !!String(s ?? '').trim(), REC = ['recebimento', 'obra', 'areas'], ehLocal = a => a.tipo !== 'G' && a.tipo !== 'P';
const nome = (t, o) => (t === 'parecer' && ESPECIE[o]?.t) || OPCOES_LAUDO.find(x => x.id === t && x.o === (o || undefined))?.nome || `${TIPOS_LAUDO.find(x => x.id === t).nome}${t === 'cautelar' ? `: ${o === 'viario' ? 'via pública' : 'edificação'}` : ''}`;
const mesmaLista = (v, t) => REC.includes(v.tipoLaudo) && REC.includes(t);   // os três recebimentos usam os mesmos ambientes e pacotes
export const podeTrocar = v => v.tipoLaudo !== 'croqui' && v.revisao === 'R00' && !v.emitidoEm;
const CONTINUA = ['id', 'criadoEm', 'vez', 'por', 'numero', 'clienteId', 'edId', 'servicoId', 'relato', 'layoutId', 'cliente', 'imovel', 'vistoria', 'responsavel', 'equipamentos', 'eqOk', 'fotosImovel', 'layFotosImovel', 'fotoCapa', 'artFotos', 'artAss', 'anexos', 'planta', 'historico'];

export function trocarTipo(C, refazer) {
  const v = C.v(), par = ehPar(v), resp = par ? 0 : v.ambientes.reduce((n, a) => n + Object.keys(a.itens || {}).length, 0), { esc } = C;
  const caps = par ? v.parecer.caps.filter(c => c.k === 'txt' && !capVazio(v, c)).length : 0, qs = par ? v.parecer.ques.length : 0, conc = par && cheio(v.parecer.conc);
  if (v.ncs.length || caps || qs || conc || !v.ambientes.every(ambVazio)) return C.modal(`<h2>O tipo não troca mais</h2><p>Dá para trocar só enquanto ${par ? 'os capítulos estão vazios' : 'o checklist está vazio'}. Este ${palavra(v)} já tem ${listaTxt([resp && plural(resp, 'resposta', 'respostas'), caps && plural(caps, 'capítulo escrito', 'capítulos escritos'), qs && plural(qs, 'quesito', 'quesitos'), v.ncs.length && plural(v.ncs.length, 'ficha', 'fichas'), conc && 'a conclusão', !par && !resp && !v.ncs.length && 'fotos ou medidas'].filter(Boolean))}.</p><p>Para outro tipo, comece um trabalho novo. No alto da tela Dados dele, o botão de copiar traz o cliente e o imóvel deste.</p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Começar outro', prim: true, f: () => { location.hash = '#/nova'; } }]);
  if (ehSaida(v)) return C.modal('<h2>Esta é a saída de uma locação</h2><p>Ela nasceu da vistoria de entrada e só serve para comparar com ela. Para outro tipo de documento, comece um trabalho novo.</p>', [{ t: 'Entendi', prim: true, f: () => {} }]);
  // entre a inspeção predial e a autovistoria, a troca é em Dados, sem perder nada
  const obj = v.tipoLaudo === 'cautelar' ? v.cautelar.objeto : ehAuto(v) ? 'auto' : '', op = TIPOS_LAUDO.filter(t => t.ativo && t.id !== 'croqui').flatMap(t => (t.id === 'cautelar' ? [[t.id, 'edificacao'], [t.id, 'viario']] : [[t.id, ''], ...(t.id === v.tipoLaudo ? [] : (t.mais || []).map(x => [t.id, x.o]))])).filter(([t, o]) => (t !== v.tipoLaudo || (t === 'cautelar' && o !== obj)) && podeTipo(t, o));
  if (!op.length) return C.modal('<h2>Não há outro tipo liberado</h2><p>O seu usuário só começa este tipo de laudo. Quem é da gestão libera os outros em Usuários.</p>', [{ t: 'Entendi', prim: true, f: () => {} }]);
  const m = C.modal(`<h2>Qual é o tipo certo?</h2><p class="mini">Agora: ${esc(nome(v.tipoLaudo, obj))}. O cliente, o imóvel, a data, as fotos gerais e a ART continuam.</p><div class="opcoes esq">${op.map(([t, o], i) => `<button class="btn sec" data-tt="${i}">${esc(nome(t, o))}</button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  const vai = (t, o) => { const sai = perde(C, v, t, o), f = () => trocar(C, t, o, refazer); if (!sai.length) return f();
    C.modal(`<h2>Trocar para "${esc(nome(t, o))}"?</h2><p>O que só existe no tipo de agora sai do ${palavra(v)}:</p><ul class="lista-s">${sai.map(x => `<li>${x}</li>`).join('')}</ul>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Trocar', prim: true, f }]); };
  m.querySelectorAll('[data-tt]').forEach(b => { b.onclick = () => { m.remove(); const [t, o] = op[+b.dataset.tt]; if (t === 'parecer') escolherEspecie(d => vai(t, d)); else vai(t, o); }; });
}
// o que já foi preenchido e não serve no outro tipo
function perde(C, v, t, o) {
  const n = v.ambientes.filter(ehLocal).length, igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), K = v.cautelar, zero = K && C.novaVistoria('cautelar', K.objeto).cautelar, fica = mesmaLista(v, t), P = v.parecer;
  return [!fica && n && `a lista de locais, com ${plural(n, 'nome', 'nomes')}`, !fica && v.ambientes.some(a => a.extras?.length) && 'os itens que você incluiu no checklist',
    v.pavs.length && (t === 'cautelar' || (t === 'parecer' && v.pavs.some(p => !p.planta))) && 'os pavimentos e a amostra de unidades',
    v.compra && t !== 'compra' && !igual(v.compra, compraVazia()) && 'o que você anotou sobre a compra: documentos comparados, áreas, mudanças e conclusão',
    v.loc && t !== 'locacao' && !igual(v.loc, C.novaVistoria('locacao', v.loc.fase).loc) && 'as partes, o contrato, as chaves e os medidores da locação',
    P && t !== 'parecer' && [P.assunto, P.obj, P.docs, P.refs, P.lim, ...Object.values(P.proc)].some(cheio) && 'o assunto, os dados do processo, as normas e os limites',
    v.inspecao && !igual({ ...v.inspecao, auto: { ...v.inspecao.auto, s: '' } }, inspecaoVazia()) && 'os dados da edificação, a manutenção e o histórico da inspeção predial', v.invest && !igual(v.invest, investVazia()) && 'o relato, a triagem e os ensaios da investigação',
    K && t !== 'cautelar' && !igual(K, zero) && 'os dados da obra vizinha, da descrição e do ocupante', K && t === 'cautelar' && ['uso', 'pavimentos', 'idade', 'estrutura', 'cobertura', 'padrao', 'conservacao', 'extensao', 'largura', 'pavimento', 'calcadas', 'drenagem', 'trafego'].some(k => K[k] !== zero[k]) && `a descrição d${K.objeto === 'viario' ? 'a via' : 'o imóvel'}`,
    K?.assOcupante && t !== 'cautelar' && 'a assinatura do ocupante', t !== 'cautelar' && v.fotosObra?.length && plural(v.fotosObra.length, 'foto da obra vizinha', 'fotos da obra vizinha'), v.assinatura && `a assinatura do ${palavra(v)}`].filter(Boolean);
}
async function trocar(C, t, o, refazer) {
  const v = C.v(), era = v.tipoLaudo, antes = JSON.stringify(v), fotos = todasFotos(v), p0 = C.novaVistoria(era, v.cautelar?.objeto || v.parecer?.doc), rec = REC.includes(t), fica = mesmaLista(v, t);
  // o que ninguém escolheu (tipo de imóvel e condição do contratante) passa a ser o do tipo novo
  const mudaIm = !v.edId && v.imovel.tipo === p0.imovel.tipo, n = C.novaVistoria(t, o || undefined, mudaIm ? '' : v.imovel.tipo), im = n.imovel.tipo, condicao = n.cliente.condicao, forn = { energia: n.vistoria.energia, agua: n.vistoria.agua, gas: n.vistoria.gas }, dia = n.vistoria.data;
  CONTINUA.forEach(k => { if (v[k] !== undefined) n[k] = v[k]; });
  n.imovel = { ...n.imovel, tipo: im }; if (!v.clienteId && v.cliente.condicao === p0.cliente.condicao) n.cliente = { ...n.cliente, condicao };
  // quem avalia uma compra é "interessado"; na locação, é locador, locatário ou administradora; nos outros tipos, nenhum desses
  n.cliente = { ...n.cliente, condicao: condicaoNo({ tipoLaudo: t, cliente: { condicao } }, n.cliente) };
  for (const k in v.opcionais) if (v.opcionais[k] !== p0.opcionais[k] && !(k === 'art' && t === 'inspecao')) n.opcionais[k] = v.opcionais[k];   // só o que a pessoa mudou
  if (!rec || !REC.includes(era)) n.vistoria = { ...n.vistoria, ...forn };
  if (t !== 'parecer' && !cheio(n.vistoria.data)) n.vistoria = { ...n.vistoria, data: dia };   // o parecer aceita ficar sem data; os outros, não
  // a data que o app pôs sozinho no dia em que o trabalho começou não vira data de vistoria no parecer: lá, ela é escolhida
  const naAgenda = v.servicoId ? (await db.ler('servicos', v.servicoId))?.vistoria : ''; if (C.v() !== v) return;
  if (t === 'parecer' && !dia && v.vistoria.data === iso(new Date(v.criadoEm)) && v.vistoria.data !== naAgenda) n.vistoria = { ...n.vistoria, data: '' };
  if (t === 'parecer' && n.fotosImovel.length) n.opcionais.fotosImovel = true;
  if (fica) { const g = n.ambientes.find(a => a.tipo === 'G'); if (!mudaIm || im === v.imovel.tipo) n.pacotes = v.pacotes; n.ambientes = [...v.ambientes.filter(a => ehLocal(a) || (a.tipo === 'P' && n.pacotes.includes(a.pac))), ...(v.ambientes.some(a => a.tipo === 'G') ? [{ ...v.ambientes.find(a => a.tipo === 'G'), nome: g.nome }] : [g])]; n.docsNenhum = v.docsNenhum; }
  if (t === 'parecer') n.pavs = v.pavs.filter(p => p.planta); else if (t !== 'cautelar') { n.pavs = v.pavs; if (v.amostra) n.amostra = v.amostra; }
  if (v.cautelar && n.cautelar) { for (const k of ['obra', 'ocupante', 'ocupanteTel', 'assOcupante', 'nivel', ...(o === 'viario' ? [] : ['ocupanteCond', 'acesso'])]) n.cautelar[k] = v.cautelar[k]; n.fotosObra = v.fotosObra; }
  const tinha = k => v.documentos?.[k] || v.inspecao?.docs?.[k]?.s === 'r';
  if (n.inspecao) DOCS_INSP.forEach(d => { if (tinha(d.k)) n.inspecao.docs[d.k] = { s: 'r' }; }); else docsDe(n).forEach(d => { n.documentos[d.k] = !!tinha(d.k); });
  if (v.clienteId) { const c = await db.ler('clientes', v.clienteId), ed = c?.edifs?.find(e => e.id === v.edId); if (c) paraLaudo(n, c, ed || null); if (C.v() !== v) return; }   // o que o cadastro sabe e só o tipo novo usa
  Object.keys(v).forEach(k => { delete v[k]; }); Object.assign(v, n); C.sincronizarPacotes(v); C.normalizar(v); refazerEquip(v);
  const ficam = new Set(todasFotos(v)), k = sairam(v.id, fotos.filter(id => !ficam.has(id)));
  C.salvar(); refazer();
  C.toast(`Agora é: ${nome(t, o)}. Confira os dados.`, TEMPO, { t: 'Desfazer', f: async () => {
    voltaram(k); const { vez, por, ...a } = JSON.parse(antes);
    await noTrabalho(v.id, w => { Object.keys(w).forEach(x => { if (x !== 'vez' && x !== 'por') delete w[x]; }); Object.assign(w, a); }); C.rota();
  } });
}
