// Dados da empresa, identidade visual e equipamentos (tela "Empresa"). Fica neste aparelho.
// Imagens (logo, fotos dos equipamentos, assinatura padrão) ficam no banco de fotos; aqui só os ids.
import { LS } from './espaco.js';
import { EQUIPAMENTOS, ordenarEq } from './roteiro.js';
import { acesso } from './acesso.js';

const CHAVE = 'fmm-empresa', MINHA = 'fmm-minha-agenda', EU = 'fmm-eu';

export const APRESENTACAO_PADRAO = 'A {empresa} atua em inspeção predial, vistorias e laudos técnicos de engenharia, sob a responsabilidade técnica {do(a)} {responsável} ({registro}).';

// Quem usa o app pela conta de uma empresa cliente começa com os dados dela, sem o nome, o logo e as cores da FMM. O documento só vem quando é um CNPJ: do CPF, a conta guarda só o pedaço do meio
const cliente = () => { const a = acesso(), x = a?.empresa; return x && !x.casa ? { ...x, quem: a.gestao ? a.nome : '' } : null; };
export const ehCliente = () => !!cliente();
export function padrao() {
  const x = cliente();
  return {
    ...(x ? { nome: x.nome, razao: '', cnpj: /^[\dA-Z.]{10}\/[\dA-Z]{4}-\d\d$/.test(x.docv) ? x.docv : '', site: '', email: x.email, telefone: x.telefone, endereco: '', cidade: '' }
      : { nome: 'FMM Engenharia', razao: '', cnpj: '', site: 'fmmengenharia.com.br', email: 'contato@fmmengenharia.com.br', telefone: '(13) 99620-1996', endereco: '', cidade: 'Santos/SP' }),
    pix: '', pixNome: '', nota: false,   // para cobrar (cobrar.js): chave, titular da conta e se todo recebimento leva nota fiscal
    banco: '', agencia: '', conta: '',   // saem na proposta completa, junto da chave
    linkTag: '',   // nome da empresa no link de pagamento do cartão (link.js)
    simples: '', meta: 0,   // 'sim' ou 'nao' para o Simples Nacional, e quanto a empresa quer receber por mês (caixa.js)
    horasDia: 4,   // horas de laudo por dia útil, para calcular a data possível de entrega (prazo.js)
    linkAval: '', posApr: true, posArt: true, posAval: true, posVolta: true,   // depois da entrega (depois.js): endereço para o cliente avaliar a empresa e o que o app lembra
    apresentacao: APRESENTACAO_PADRAO,
    resp: x ? { nome: x.quem, titulo: '', crea: '' } : { nome: 'Fabíola Monteiro Martins', titulo: 'Engenheira Civil', crea: 'CREA-SP nº 5070445655' },
    cadPref: {},   // número do cadastro do profissional em cada Prefeitura, pedido na autovistoria (autovistoria.js)
    ...(x ? { cor: '#3F5364', cor2: '#D9E0E6' } : { cor: '#B15C34', cor2: '#E3D5C1' }),
    logoId: null,       // logo completo enviado (imagem). Sem ele, usa o logo FMM em vetor; na empresa cliente, o nome dela escrito (pdf.js)
    assinaturaId: null, // assinatura padrão (PNG transparente)
    layouts: [], layoutPadrao: 'fmm', grades: [], // modelos de layout e grades de fotos da empresa (layout.js); o padrão vale para todo laudo que não tiver outro escolhido
    engenheiros: [],    // equipe: { id, nome, titulo (cargo), crea (registro), email, assinaturaId }. O primeiro é o padrão de quem vistoria, se o aparelho não tiver dono (eu).
    rtId: null,         // id do responsável técnico da empresa (fixo nos laudos)
    equipamentos: EQUIPAMENTOS.map(e => ({ id: e.id, nome: e.nome, modelo: e.modelo, uso: e.uso, marcado: e.marcado, fotoId: null, serie: '', calibracao: '' })),
  };
}

// A ligação com o Google Agenda é de quem usa este aparelho, não da empresa. Fica guardada à parte: não entra na cópia de segurança nem no que vai para os outros aparelhos.
// Por isso E.google é uma propriedade que não aparece ao copiar ou gravar os dados da empresa. Para mudar, salvarGoogle()
const minha = () => { try { return JSON.parse(LS.getItem(MINHA)) || undefined; } catch { return undefined; } };
const comGoogle = c => { delete c.google; return Object.defineProperty(c, 'google', { value: minha(), writable: true, configurable: true, enumerable: false }); };
export function salvarGoogle(o) { if (o) LS.setItem(MINHA, JSON.stringify(o)); else LS.removeItem(MINHA); comGoogle(ler()); }
// quem usa este aparelho: uma pessoa da equipe. Sem escolha, vale a primeira da lista
export const eu = (c = ler()) => { let id = ''; try { id = LS.getItem(EU) || ''; } catch { /* sem acesso */ } return c.engenheiros.find(e => e.id === id) || null; };
export const sou = id => { if (id) LS.setItem(EU, id); else LS.removeItem(EU); };
export const quemUsa = (c = ler()) => eu(c) || c.engenheiros[0];

let cache = null;
export function ler() {
  if (cache) return cache;
  let s = null;
  try { s = JSON.parse(LS.getItem(CHAVE) || 'null'); } catch { s = null; }
  const p = padrao();
  cache = s ? { ...p, ...s, resp: { ...p.resp, ...(s.resp || {}) }, equipamentos: s.equipamentos?.length ? s.equipamentos : p.equipamentos } : p;
  // até a versão 2.6, a onda, a marca d'água e o rodapé eram três chaves soltas: o que estava desligado vira um modelo de layout da empresa
  if (s && !s.layouts && (s.onda === false || s.marcaDagua === false || s.rodape === false)) {
    cache.layouts = [{ id: 'lay-meu', nome: 'Meu layout', ...(s.onda === false ? { fundo: 'nada' } : {}), ...(s.marcaDagua === false ? { marca: 'nao' } : {}), ...(s.rodape === false ? { rodape: false } : {}) }];
    cache.layoutPadrao = 'lay-meu';
  }
  ['onda', 'marcaDagua', 'rodape'].forEach(k => delete cache[k]);
  if (!cache.engenheiros?.length) cache.engenheiros = [{ id: "eng1", ...cache.resp, assinaturaId: cache.assinaturaId || null }];
  sincronizar(cache);
  return comGoogle(cache);
}
export function salvar(c) { sincronizar(c); c.atualizadoEm = new Date().toISOString(); cache = comGoogle(c); LS.setItem(CHAVE, JSON.stringify(c)); LS.setItem('fmm-mudou', '1'); curiosos.forEach(f => f()); }
const curiosos = new Set(); export const aoSalvar = f => { curiosos.add(f); return () => curiosos.delete(f); };   // quem leva os dados da empresa para os outros aparelhos (sinc.js)
export const reler = () => { cache = null; return ler(); };   // outra janela gravou
// cópia de segurança: o texto guardado e a troca dos dados da empresa pelos da cópia
export const bruto = () => JSON.parse(LS.getItem(CHAVE) || 'null');
export function trocar(c) { cache = null; LS.setItem(CHAVE, JSON.stringify(c && { ...c, google: undefined })); return ler(); }   // sem nada: volta ao de fábrica
// imagens da empresa: logo, assinaturas, fotos dos equipamentos e dos recursos da proposta
export const imagens = (c = ler()) => [c.logoId, c.assinaturaId, ...(c.engenheiros || []).map(e => e.assinaturaId), ...(c.equipamentos || []).map(e => e.fotoId), ...(c.equipamentos || []).flatMap(e => (e.cert?.pags || []).map(p => p.id)), ...(c.eqFora || []).map(e => e.fotoId), ...(c.recursos || []).flatMap(r => r.fotos || [])].filter(Boolean);

// quem elaborou o laudo. O código pode mudar quando a conta online junta os cadastros de dois aparelhos: vale o nome escrito no laudo e, sem ele na lista, o código
export function pessoaDo(r, c = ler()) { const l = c.engenheiros, n = String(r?.nome || '').trim(), igual = e => !!n && String(e.nome || '').trim() === n; return l.find(e => e.id === r?.engId && igual(e)) || l.find(igual) || l.find(e => e.id === r?.engId); }

// Equipamento pelo id: primeiro o cadastro da empresa, depois a lista original
export function equipamento(id) {
  const c = ler(); return c.equipamentos.find(e => e.id === id) || c.eqFora?.find(e => e.id === id) || EQUIPAMENTOS.find(e => e.id === id) || null;   // o removido da lista continua nos laudos que já o usam
}

// "A {empresa} atua…" com os campos preenchidos
export function textoApresentacao(c = ler(), r = c.resp) {
  const fem = /engenheira|arquiteta|tecnóloga|técnica/i.test(r.titulo || '');
  return (c.apresentacao || APRESENTACAO_PADRAO)
    .replace(/\{empresa\}/g, c.nome || '')
    .replace(/\{do\(a\)\}/g, fem ? 'da' : 'do')
    .replace(/\{responsável\}/g, `${r.titulo} ${r.nome}`.trim())
    .replace(/ ?\(\{registro\}\)/g, r.crea ? ` (${r.crea})` : '').replace(/\{registro\}/g, r.crea || '');
}

// A empresa tem UM responsável técnico (rtId): ele aparece na apresentação, na capa, na folha de controle e na assinatura.
// A lista de engenheiros é a equipe: o primeiro é o padrão de quem faz a vistoria (pode ser outro que não o responsável técnico).
export function sincronizar(c) {
  const rt = c.engenheiros.find(e => e.id === c.rtId) || c.engenheiros[0];
  if (rt) { c.rtId = rt.id; c.resp = { nome: rt.nome, titulo: rt.titulo, crea: rt.crea }; c.assinaturaId = rt.assinaturaId || null; }
  if (c.equipamentos) c.equipamentos = ordenarEq(c.equipamentos);   // lista na ordem de função (imagens, medidas, infiltração, elétrica, nível)
}
export const engenheiro = id => ler().engenheiros.find(e => e.id === id) || ler().engenheiros[0];
