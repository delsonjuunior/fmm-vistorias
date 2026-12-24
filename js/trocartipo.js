// Trocar o tipo do laudo enquanto o checklist está vazio: continua o que serve para o outro tipo, e o aviso traz "Desfazer".
import * as db from './db.js';
import { TIPOS_LAUDO, docsDe } from './roteiro.js';
import { DOCS_INSP, inspecaoVazia } from './roteiro-inspecao.js';
import { investVazia } from './roteiro-investigacao.js';
import { plural, listaTxt } from './analise.js';
import { todasFotos } from './laudo.js';
import { paraLaudo } from './clientes.js';
import { ambVazio, sairam, voltaram, TEMPO } from './desfazer.js';
import { noTrabalho } from './guarda.js';

const cheio = s => !!String(s ?? '').trim(), REC = ['recebimento', 'obra', 'areas'], ehLocal = a => a.tipo !== 'G' && a.tipo !== 'P';
const nome = (t, o) => `${TIPOS_LAUDO.find(x => x.id === t).nome}${t === 'cautelar' ? `: ${o === 'viario' ? 'via pública' : 'edificação'}` : ''}`;
const mesmaLista = (v, t) => REC.includes(v.tipoLaudo) && REC.includes(t);   // os três recebimentos usam os mesmos ambientes e pacotes
export const podeTrocar = v => v.tipoLaudo !== 'croqui' && v.revisao === 'R00' && !v.emitidoEm;
const CONTINUA = ['id', 'criadoEm', 'vez', 'por', 'numero', 'clienteId', 'edId', 'servicoId', 'layoutId', 'cliente', 'imovel', 'vistoria', 'responsavel', 'equipamentos', 'eqOk', 'fotosImovel', 'layFotosImovel', 'fotoCapa', 'artFotos', 'artAss', 'anexos', 'planta', 'historico'];

export function trocarTipo(C, refazer) {
  const v = C.v(), resp = v.ambientes.reduce((n, a) => n + Object.keys(a.itens || {}).length, 0), { esc } = C;
  if (v.ncs.length || !v.ambientes.every(ambVazio)) return C.modal(`<h2>O tipo não troca mais</h2><p>Dá para trocar só enquanto o checklist está vazio. Este laudo já tem ${listaTxt([resp && plural(resp, 'resposta', 'respostas'), v.ncs.length && plural(v.ncs.length, 'ficha', 'fichas'), !resp && !v.ncs.length && 'fotos ou medidas'].filter(Boolean))}.</p><p>Para outro tipo, comece um laudo novo. No alto da tela Dados dele, o botão de copiar traz o cliente e o imóvel deste.</p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Começar outro laudo', prim: true, f: () => { location.hash = '#/nova'; } }]);
  const obj = v.tipoLaudo === 'cautelar' ? v.cautelar.objeto : '', op = TIPOS_LAUDO.filter(t => t.ativo && t.id !== 'croqui').flatMap(t => (t.id === 'cautelar' ? [[t.id, 'edificacao'], [t.id, 'viario']] : [[t.id, '']])).filter(([t, o]) => t !== v.tipoLaudo || o !== obj);
  const m = C.modal(`<h2>Qual é o tipo certo?</h2><p class="mini">Agora: ${esc(nome(v.tipoLaudo, obj))}. O cliente, o imóvel, a data, as fotos gerais e a ART continuam.</p><div class="opcoes esq">${op.map(([t, o], i) => `<button class="btn sec" data-tt="${i}">${esc(nome(t, o))}</button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-tt]').forEach(b => { b.onclick = () => { m.remove(); const [t, o] = op[+b.dataset.tt], sai = perde(C, v, t, o), f = () => trocar(C, t, o, refazer); if (!sai.length) return f();
    C.modal(`<h2>Trocar para "${esc(nome(t, o))}"?</h2><p>O que só existe no tipo de agora sai do laudo:</p><ul class="lista-s">${sai.map(x => `<li>${x}</li>`).join('')}</ul>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Trocar', prim: true, f }]); }; });
}
// o que já foi preenchido e não serve no outro tipo
function perde(C, v, t, o) {
  const n = v.ambientes.filter(ehLocal).length, igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), K = v.cautelar, zero = K && C.novaVistoria('cautelar', K.objeto).cautelar, fica = mesmaLista(v, t);
  return [!fica && n && `a lista de locais, com ${plural(n, 'nome', 'nomes')}`, !fica && v.ambientes.some(a => a.extras?.length) && 'os itens que você incluiu no checklist',
    t === 'cautelar' && v.pavs.length && 'os pavimentos e a amostra de unidades',
    v.inspecao && !igual(v.inspecao, inspecaoVazia()) && 'os dados da edificação, a manutenção e o histórico da inspeção predial', v.invest && !igual(v.invest, investVazia()) && 'o relato, a triagem e os ensaios da investigação',
    K && t !== 'cautelar' && !igual(K, zero) && 'os dados da obra vizinha, da descrição e do ocupante', K && t === 'cautelar' && ['uso', 'pavimentos', 'idade', 'estrutura', 'cobertura', 'padrao', 'conservacao', 'extensao', 'largura', 'pavimento', 'calcadas', 'drenagem', 'trafego'].some(k => K[k] !== zero[k]) && `a descrição d${K.objeto === 'viario' ? 'a via' : 'o imóvel'}`,
    K?.assOcupante && t !== 'cautelar' && 'a assinatura do ocupante', t !== 'cautelar' && v.fotosObra?.length && plural(v.fotosObra.length, 'foto da obra vizinha', 'fotos da obra vizinha'), v.assinatura && 'a assinatura do laudo'].filter(Boolean);
}
async function trocar(C, t, o, refazer) {
  const v = C.v(), era = v.tipoLaudo, antes = JSON.stringify(v), fotos = todasFotos(v), p0 = C.novaVistoria(era, v.cautelar?.objeto), rec = REC.includes(t), fica = mesmaLista(v, t);
  // o que ninguém escolheu (tipo de imóvel e condição do contratante) passa a ser o do tipo novo
  const mudaIm = !v.edId && v.imovel.tipo === p0.imovel.tipo, n = C.novaVistoria(t, o || undefined, mudaIm ? '' : v.imovel.tipo), im = n.imovel.tipo, condicao = n.cliente.condicao, forn = { energia: n.vistoria.energia, agua: n.vistoria.agua, gas: n.vistoria.gas };
  CONTINUA.forEach(k => { if (v[k] !== undefined) n[k] = v[k]; });
  n.imovel = { ...n.imovel, tipo: im }; if (!v.clienteId && v.cliente.condicao === p0.cliente.condicao) n.cliente = { ...n.cliente, condicao };
  for (const k in v.opcionais) if (v.opcionais[k] !== p0.opcionais[k] && !(k === 'art' && t === 'inspecao')) n.opcionais[k] = v.opcionais[k];   // só o que a pessoa mudou
  if (!rec || !REC.includes(era)) n.vistoria = { ...n.vistoria, ...forn };
  if (fica) { const g = n.ambientes.find(a => a.tipo === 'G'); if (!mudaIm || im === v.imovel.tipo) n.pacotes = v.pacotes; n.ambientes = [...v.ambientes.filter(a => ehLocal(a) || (a.tipo === 'P' && n.pacotes.includes(a.pac))), ...(v.ambientes.some(a => a.tipo === 'G') ? [{ ...v.ambientes.find(a => a.tipo === 'G'), nome: g.nome }] : [g])]; n.docsNenhum = v.docsNenhum; }
  if (t !== 'cautelar') { n.pavs = v.pavs; if (v.amostra) n.amostra = v.amostra; }
  if (v.cautelar && n.cautelar) { for (const k of ['obra', 'ocupante', 'ocupanteTel', 'assOcupante', 'nivel', ...(o === 'viario' ? [] : ['ocupanteCond', 'acesso'])]) n.cautelar[k] = v.cautelar[k]; n.fotosObra = v.fotosObra; }
  const tinha = k => v.documentos?.[k] || v.inspecao?.docs?.[k]?.s === 'r';
  if (n.inspecao) DOCS_INSP.forEach(d => { if (tinha(d.k)) n.inspecao.docs[d.k] = { s: 'r' }; }); else docsDe(n).forEach(d => { n.documentos[d.k] = !!tinha(d.k); });
  if (v.clienteId) { const c = await db.ler('clientes', v.clienteId), ed = c?.edifs?.find(e => e.id === v.edId); if (c) paraLaudo(n, c, ed || null); if (C.v() !== v) return; }   // o que o cadastro sabe e só o tipo novo usa
  Object.keys(v).forEach(k => { delete v[k]; }); Object.assign(v, n); C.sincronizarPacotes(v); C.normalizar(v);
  const ficam = new Set(todasFotos(v)), k = sairam(v.id, fotos.filter(id => !ficam.has(id)));
  C.salvar(); refazer();
  C.toast(`Agora é: ${nome(t, o)}. Confira os dados.`, TEMPO, { t: 'Desfazer', f: async () => {
    voltaram(k); const { vez, por, ...a } = JSON.parse(antes);
    await noTrabalho(v.id, w => { Object.keys(w).forEach(x => { if (x !== 'vez' && x !== 'por') delete w[x]; }); Object.assign(w, a); }); C.rota();
  } });
}
