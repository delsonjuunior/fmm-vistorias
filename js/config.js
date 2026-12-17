// Dados da empresa, identidade visual e equipamentos (tela "Empresa"). Fica neste aparelho.
// Imagens (logo, fotos dos equipamentos, assinatura padrão) ficam no banco de fotos; aqui só os ids.
import { EQUIPAMENTOS } from './roteiro.js';

const CHAVE = 'fmm-empresa';

export const APRESENTACAO_PADRAO = 'A {empresa} atua em inspeção predial, vistorias e laudos técnicos de engenharia, sob a responsabilidade técnica {do(a)} {responsável} ({registro}).';

export function padrao() {
  return {
    nome: 'FMM Engenharia', razao: '', cnpj: '', site: 'fmmengenharia.com.br', email: 'contato@fmmengenharia.com.br', telefone: '(13) 99620-1996',
    endereco: '', cidade: 'Santos/SP',
    apresentacao: APRESENTACAO_PADRAO,
    resp: { nome: 'Fabíola Monteiro Martins', titulo: 'Engenheira Civil', crea: 'CREA-SP nº 5070445655' },
    cor: '#B15C34', cor2: '#E3D5C1',
    logoId: null,       // logo completo enviado (imagem). Sem ele, usa o logo FMM em vetor.
    assinaturaId: null, // assinatura padrão (PNG transparente)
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
  return cache;
}
export function salvar(c) { cache = c; localStorage.setItem(CHAVE, JSON.stringify(c)); }

// Equipamento pelo id: primeiro o cadastro da empresa, depois a lista original
export function equipamento(id) {
  return ler().equipamentos.find(e => e.id === id) || EQUIPAMENTOS.find(e => e.id === id) || null;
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
