// Dados da empresa, identidade visual e equipamentos (tela "Empresa"). Fica neste aparelho.
// Imagens (logo, fotos dos equipamentos, assinatura padrão) ficam no banco de fotos; aqui só os ids.
import { EQUIPAMENTOS, ordenarEq } from './roteiro.js';

const CHAVE = 'fmm-empresa';

export const APRESENTACAO_PADRAO = 'A {empresa} atua em inspeção predial, vistorias e laudos técnicos de engenharia, sob a responsabilidade técnica {do(a)} {responsável} ({registro}).';

export function padrao() {
  return {
    nome: 'FMM Engenharia', razao: '', cnpj: '', site: 'fmmengenharia.com.br', email: 'contato@fmmengenharia.com.br', telefone: '(13) 99620-1996',
    endereco: '', cidade: 'Santos/SP',
    pix: '', pixNome: '', nota: false,   // para cobrar (cobrar.js): chave, titular da conta e se todo recebimento leva nota fiscal
    banco: '', agencia: '', conta: '',   // saem na proposta completa, junto da chave
    linkTag: '',   // nome da empresa no link de pagamento do cartão (link.js)
    simples: '', meta: 0,   // 'sim' ou 'nao' para o Simples Nacional, e quanto a empresa quer receber por mês (caixa.js)
    horasDia: 4,   // horas de laudo por dia útil, para calcular a data possível de entrega (prazo.js)
    linkAval: '', posApr: true, posArt: true, posAval: true, posVolta: true,   // depois da entrega (depois.js): endereço para o cliente avaliar a empresa e o que o app lembra
    apresentacao: APRESENTACAO_PADRAO,
    resp: { nome: 'Fabíola Monteiro Martins', titulo: 'Engenheira Civil', crea: 'CREA-SP nº 5070445655' },
    cadPref: {},   // número do cadastro do profissional em cada Prefeitura, pedido na autovistoria (autovistoria.js)
    cor: '#B15C34', cor2: '#E3D5C1',
    logoId: null,       // logo completo enviado (imagem). Sem ele, usa o logo FMM em vetor.
    assinaturaId: null, // assinatura padrão (PNG transparente)
    layouts: [], layoutPadrao: 'fmm', grades: [], // modelos de layout e grades de fotos da empresa (layout.js); o padrão vale para todo laudo que não tiver outro escolhido
    engenheiros: [],    // equipe: { id, nome, titulo (cargo), crea (registro), assinaturaId }. O primeiro é o padrão de quem vistoria.
    rtId: null,         // id do responsável técnico da empresa (fixo nos laudos)
    equipamentos: EQUIPAMENTOS.map(e => ({ id: e.id, nome: e.nome, modelo: e.modelo, uso: e.uso, marcado: e.marcado, fotoId: null, serie: '', calibracao: '' })),
  };
}

let cache = null;
export function ler() {
  if (cache) return cache;
  let s = null;
  try { s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch { s = null; }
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
  return cache;
}
export function salvar(c) { sincronizar(c); c.atualizadoEm = new Date().toISOString(); cache = c; localStorage.setItem(CHAVE, JSON.stringify(c)); localStorage.setItem('fmm-mudou', '1'); }
// cópia de segurança: o texto guardado e a troca dos dados da empresa pelos da cópia
export const bruto = () => JSON.parse(localStorage.getItem(CHAVE) || 'null');
export function trocar(c) { cache = null; localStorage.setItem(CHAVE, JSON.stringify(c)); return ler(); }
// imagens da empresa: logo, assinaturas, fotos dos equipamentos e dos recursos da proposta
export const imagens = (c = ler()) => [c.logoId, c.assinaturaId, ...(c.engenheiros || []).map(e => e.assinaturaId), ...(c.equipamentos || []).map(e => e.fotoId), ...(c.eqFora || []).map(e => e.fotoId), ...(c.recursos || []).flatMap(r => r.fotos || [])].filter(Boolean);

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
    .replace(/\{registro\}/g, r.crea || '');
}

// A empresa tem UM responsável técnico (rtId): ele aparece na apresentação, na capa, na folha de controle e na assinatura.
// A lista de engenheiros é a equipe: o primeiro é o padrão de quem faz a vistoria (pode ser outro que não o responsável técnico).
export function sincronizar(c) {
  const rt = c.engenheiros.find(e => e.id === c.rtId) || c.engenheiros[0];
  if (rt) { c.rtId = rt.id; c.resp = { nome: rt.nome, titulo: rt.titulo, crea: rt.crea }; c.assinaturaId = rt.assinaturaId || null; }
  if (c.equipamentos) c.equipamentos = ordenarEq(c.equipamentos);   // lista na ordem de função (imagens, medidas, infiltração, elétrica, nível)
}
export const engenheiro = id => ler().engenheiros.find(e => e.id === id) || ler().engenheiros[0];
