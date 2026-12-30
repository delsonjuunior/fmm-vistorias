// As funções do app, uma a uma. É com esta lista que a gestão diz o que cada usuário, e cada empresa cliente, pode abrir (telausuarios.js e telaempresas.js).
// O banco usa a mesma lista para nem entregar o que não foi liberado (sqlonline.js). Gerar o PDF, a inteligência artificial, a cópia e os tipos de laudo são travas do próprio app.
import { OPCOES_LAUDO } from './roteiro.js';

export const GRUPOS_F = [['laudo', 'Laudos e vistorias'], ['atende', 'Clientes e trabalho'], ['dinheiro', 'Dinheiro'], ['empresa', 'Empresa e aparelho']];
// pede: funções que precisam estar ligadas para esta servir. Ligar esta liga as outras, e desligar uma delas desliga esta
export const FUNCOES = [
  { k: 'laudos', g: 'laudo', t: 'Vistorias e laudos', s: 'criar, preencher e fotografar' },
  { k: 'emitir', g: 'laudo', t: 'Gerar o PDF do laudo', s: 'desligada: a pessoa preenche e vê a prévia', pede: ['laudos'] },
  { k: 'ia', g: 'laudo', t: 'Inteligência artificial', s: 'rascunho e conferência de textos', pede: ['laudos'] },
  { k: 'word', g: 'laudo', t: 'Arquivos em Word', s: 'gerar laudo e proposta editáveis, para ajustar fora do app' },
  { k: 'clientes', g: 'atende', t: 'Clientes', s: 'cadastro, contatos e imóveis' },
  { k: 'servicos', g: 'atende', t: 'Serviços', s: 'pedidos, etapas e entregas', pede: ['clientes'] },
  { k: 'agenda', g: 'atende', t: 'Agenda e tarefas', s: 'compromissos, Google Agenda e reuniões pelo Meet' },
  { k: 'assessoria', g: 'atende', t: 'Assessoria condominial', s: 'prédios, demandas e visitas', pede: ['clientes', 'servicos'] },
  { k: 'precos', g: 'dinheiro', t: 'Preços e propostas', s: 'valor dos serviços, calculadora e propostas', pede: ['clientes', 'servicos'] },
  { k: 'financeiro', g: 'dinheiro', t: 'Financeiro', s: 'o que entra, o que sai e as cobranças', pede: ['clientes', 'servicos'] },
  { k: 'caixa', g: 'dinheiro', t: 'Caixa e decisões', s: 'saldo, metas, impostos e contas fixas', pede: ['clientes', 'servicos', 'financeiro'] },
  { k: 'painel', g: 'empresa', t: 'Painel da empresa', s: 'resumo do que a pessoa pode ver' },
  { k: 'empresa', g: 'empresa', t: 'Modelos e equipamentos', s: 'mudar equipamentos, layouts, normas e modelos de ficha' },
  { k: 'copia', g: 'empresa', t: 'Cópia de segurança', s: 'baixar em arquivo o que está no aparelho' },
];
export const funcao = k => FUNCOES.find(f => f.k === k);
// os tipos de laudo que a pessoa pode começar. 't-todos' vale também para os tipos que o app ganhar depois
export const TIPOS_F = OPCOES_LAUDO.map(t => ({ k: `t-${t.o || t.id}`, t: t.nome }));
export const TODOS_TIPOS = 't-todos';
export const TODAS = [...FUNCOES.map(f => f.k), TODOS_TIPOS];

// ---------- o que o banco usa ----------
// que funções dão acesso a cada gaveta de dados. As tarefas também servem a quem trabalha nos serviços e na assessoria
export const GAVETA_F = { clientes: ['clientes'], servicos: ['servicos'], atividades: ['agenda', 'servicos', 'assessoria'], demandas: ['assessoria'], visitas: ['assessoria'], laudos: ['laudos', 'servicos'], lancamentos: ['precos', 'financeiro', 'caixa'] };
export const DINHEIRO = ['precos', 'financeiro', 'caixa'];   // qualquer uma delas: vê o valor dos serviços e o que se recebe por eles. As despesas pedem Financeiro; o saldo, as metas e as contas fixas, Caixa

// ---------- pontos de partida, para não ligar uma por uma ----------
export const MODELOS_F = [
  { k: 'campo', t: 'Vistoria em campo', s: 'Preenche e fotografa. Não gera o PDF e não vê valores.', f: ['laudos', 'agenda', 'copia', TODOS_TIPOS], tudo: false },
  { k: 'laudos', t: 'Laudos completos', s: 'Faz a vistoria e entrega o laudo. Não vê valores.', f: ['laudos', 'emitir', 'ia', 'clientes', 'servicos', 'agenda', 'copia', TODOS_TIPOS], tudo: false },
  { k: 'atende', t: 'Atendimento', s: 'Clientes, serviços e agenda de todos. Não vê valores.', f: ['clientes', 'servicos', 'agenda', 'assessoria', 'painel', 'copia'], tudo: true },
  { k: 'comercial', t: 'Propostas', s: 'Atendimento, com preços e propostas. Não vê o caixa.', f: ['clientes', 'servicos', 'agenda', 'assessoria', 'precos', 'painel', 'copia'], tudo: true },
  { k: 'dinheiro', t: 'Financeiro', s: 'Serviços, cobranças, despesas e caixa.', f: ['clientes', 'servicos', 'precos', 'financeiro', 'caixa', 'painel', 'copia'], tudo: true },
  { k: 'todas', t: 'Tudo', s: 'Todas as funções, sem cuidar dos usuários.', f: TODAS, tudo: true },
];

// ---------- ligar e desligar ----------
const unica = l => [...new Set(l)];
export function ligar(l, k) { const n = [...l, ...(funcao(k)?.pede || []), k]; return unica([...n, ...(n.includes('laudos') && !l.includes('laudos') && !n.some(x => x.startsWith('t-')) ? [TODOS_TIPOS] : [])]); }   // os laudos começam com todos os tipos, também quando vêm puxados por outra função
export function desligar(l, k) { const sai = new Set([k, ...FUNCOES.filter(f => f.pede?.includes(k)).map(f => f.k)]); return l.filter(x => !sai.has(x) && !(k === 'laudos' && x.startsWith('t-'))); }
export const mesmas = (a, b) => [...a].sort().join() === [...b].sort().join();
export const modeloDe = (l, tudo) => MODELOS_F.find(m => m.tudo === !!tudo && mesmas(m.f, l)) || null;
export const cabe = (l, limite) => (limite ? l.filter(k => limite.includes(k) || (k.startsWith('t-') && limite.includes(TODOS_TIPOS))) : l);   // limite: o que o plano da empresa tem. Vazio: tudo
// o que está liberado e o que não está, em palavras. limite: o que o plano da empresa tem
export function resumoF(l, limite = null) { const tem = cabe(l, limite), nos = FUNCOES.filter(f => !limite || limite.includes(f.k)); return { pode: GRUPOS_F.map(([g, t]) => [t, nos.filter(f => f.g === g && tem.includes(f.k)).map(f => f.t)]).filter(x => x[1].length), nao: nos.filter(f => !tem.includes(f.k)).map(f => f.t) }; }
export const nomesF = l => l.join(' · ');   // quase todo nome de função tem "e" no meio ("Caixa e decisões"): juntar os dois últimos com outro "e" confunde
// os tipos em palavras: "todos os tipos", "3 tipos: …"
export function tiposTxt(l) { if (!l.includes('laudos')) return ''; if (l.includes(TODOS_TIPOS)) return 'todos os tipos de laudo'; const t = TIPOS_F.filter(x => l.includes(x.k)).map(x => x.t); return t.length ? t.join(', ') : 'nenhum tipo de laudo'; }
