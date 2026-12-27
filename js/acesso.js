// O que a pessoa deste aparelho pode ver e abrir, conforme a gestão definiu na conta online (porteiro.js e sinc.js gravam, as telas leem).
// Sem conta online, tudo fica aberto: o aparelho é de quem o usa.
import { LS } from './espaco.js';
import { SO_GESTAO } from './sqlonline.js';
import { DINHEIRO, FUNCOES, GAVETA_F, TIPOS_F, TODOS_TIPOS, funcao } from './funcoes.js';

const CH = 'fmm-acesso';
let cache;
export const acesso = () => { if (cache === undefined) try { cache = JSON.parse(LS.getItem(CH)) || null; } catch { cache = null; } return cache; };
export function guardarAcesso(o) { cache = o || null; try { if (o) LS.setItem(CH, JSON.stringify(o)); else LS.removeItem(CH); } catch { /* sem espaço: vale até fechar */ } }
export const relerAcesso = () => { cache = undefined; };   // outra janela entrou ou saiu
// a resposta do banco vira o que fica guardado. r: a de fmm_eu, completa, ou a de fmm_novidades, que traz só a pessoa e a hora
export function lerAcesso(r, antes = null) {
  const e = r.eu, agora = Date.parse(r.agora) || Date.now(), x = r.empresa;
  return { ...(antes || {}), id: e.id, nome: e.nome || '', email: e.email || '', docv: e.docv || '', geral: !!e.geral, gestao: !!e.gestao, tudo: !!e.tudo, funcoes: e.funcoes || [], ate: e.ate || '', eng: e.eng || '',
    ...(x ? { empresa: { id: x.id, nome: x.nome || '', docv: x.docv || '', email: x.email || '', telefone: x.telefone || '', casa: !!x.casa, ate: x.ate || '', plano: x.plano || '', funcoes: x.funcoes || null, agenda: x.agenda || '', chaves: !!x.chaves }, fala: r.fala ? { ...r.fala, nome: e.gestao ? r.fala.nome : String(r.fala.nome || '').replace(/, ([^,]+)$/, ' ou $1') } : null } : {}), visto: agora, dif: agora - Date.now(), motivo: r.ok ? '' : r.motivo || 'entrar' };
}
export const online = () => !!acesso();   // o aparelho está ligado à conta da empresa
export const ondeFica = () => (online() ? 'na conta da empresa e neste aparelho' : 'só neste aparelho e na sua cópia de segurança');   // onde os dados estão guardados, para os textos das telas

// ---------- o que está liberado ----------
// quem é da gestão tem tudo o que a empresa tem. Sem limite no plano, vale também para as funções que o app ganhar depois
export const pode = k => { const a = acesso(); return !a || (a.gestao && !a.empresa?.funcoes) || a.funcoes.includes(k); };
// o: a variação do tipo. A autovistoria tem a sua chave; via pública e edificação são, as duas, a cautelar. O que o plano da empresa não tem ninguém começa
export function podeTipo(tl, o = '') {
  const a = acesso(); if (!a) return true;
  const k = o && TIPOS_F.some(t => t.k === `t-${o}`) ? `t-${o}` : `t-${tl}`, tem = l => !l || l.includes(TODOS_TIPOS) || l.includes(k);
  return pode('laudos') && tem(a.empresa?.funcoes) && (a.gestao || tem(a.funcoes));
}
export const podeTarefa = () => GAVETA_F.atividades.some(pode);   // sem agenda, serviços nem assessoria, a conta não guarda tarefa da pessoa
export const veValores = () => DINHEIRO.some(pode);
export const veTudo = () => !acesso() || !!(acesso().gestao || acesso().tudo);
export const daGestao = () => !acesso() || !!acesso().gestao;
export const ehGeral = () => !!acesso()?.geral;   // só existe com a conta
// a função que abre cada tela. Lista vazia: sempre aberta. Mais de uma: basta uma delas. p: o endereço da tela, em pedaços
const DA_GESTAO = { '': 'painel', servicos: 'servicos', novo: 'servicos', assessoria: 'assessoria', agenda: 'agenda', financeiro: 'financeiro', situacao: 'caixa', precos: 'precos' };
export function precisa([a = '', b = '', c = '']) {
  if (['', 'nova', 'excluidos'].includes(a)) return ['laudos']; if (a === 'v') return [c === 'ia' ? 'ia' : 'laudos'];
  if (a === 'clientes') return ['clientes']; if (a === 'c') return [c === 'servicos' ? 'servicos' : 'clientes'];
  if (a === 's') return c === 'valores' ? DINHEIRO : [c === 'proposta' || c === 'ia' ? 'precos' : 'servicos']; if (a === 'a') return ['assessoria'];
  if (a === 'gestao') return [b === 'financeiro' && c === 'fixas' ? 'caixa' : DA_GESTAO[b] || 'painel'];
  if (a === 'empresa') return b === 'equipe' ? ['empresa', 'laudos'] : b === 'ia' ? ['empresa', 'ia'] : ['empresa'];   // equipe: é onde cada um cria a própria assinatura
  return a === 'copia' || a === 'mudar' ? ['copia'] : [];
}
export const pedacos = h => String(h || '').replace(/^#\/?/, '').split('/');
export function abreTela(p) { const l = typeof p === 'string' ? pedacos(p) : p; if (l[0] === 'usuarios') return online() && daGestao(); if (l[0] === 'empresas') return ehGeral(); const x = precisa(l); return !x.length || x.some(pode); }
export const inicioDe = () => (pode('laudos') ? '#/' : '#/dia');   // a primeira tela de cada um
const tudoAberto = () => daGestao() && FUNCOES.every(f => pode(f.k));

// o endereço de uma tela que não foi liberada, aberto por um link guardado. k: a função que falta
export function telaFechada(C, p, k = precisa(p)[0]) {
  const f = acesso()?.fala?.nome, id = encodeURIComponent(p[1] || ''), pdf = k === 'emitir';
  C.app.innerHTML = `${C.topo('Sem acesso', p[0] === 's' && pode('servicos') ? `#/s/${id}` : pdf ? `#/v/${id}` : inicioDe())}<main class="pad form"><section class="cx"><h2>${C.esc(funcao(k)?.t || (p[0] === 'empresas' ? 'Empresas clientes' : 'Usuários'))}</h2><p>Esta parte não foi liberada para o seu usuário.${pdf ? ' O que você preencheu continua guardado, e a prévia mostra como o documento está ficando.' : ''}${f ? ` Se você precisa dela, fale com ${C.esc(f)}.` : ''}</p>${pdf ? `<a class="btn prim" href="#/v/${id}/previa">Ver a prévia</a>` : ''}<a class="btn sec" href="#/conta">Ver o que foi liberado</a></section></main>`;
}
// para quem tem telas fechadas, os links que levam a elas saem das outras telas. No meio de uma frase, fica a palavra, sem o link
let vigia = null;
const fechar = a => { if (abreTela(a.getAttribute('href'))) return; const p = a.parentElement; if (p && /^(P|LI|SMALL|SPAN|DD|LABEL)$/.test(p.tagName) && p.textContent.trim() !== a.textContent.trim()) { a.removeAttribute('href'); a.classList.add('so-texto'); } else a.classList.add('fechada'); };
export function vigiarLinks() {
  vigia?.disconnect(); vigia = null; if (!acesso() || tudoAberto()) return; const olha = n => { if (n.nodeType !== 1) return; if (n.matches('a[href^="#/"]')) fechar(n); n.querySelectorAll('a[href^="#/"]').forEach(fechar); };
  vigia = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(olha))); vigia.observe(document.body, { childList: true, subtree: true }); olha(document.body);
}

// ---------- os dados da empresa ----------
// a gestão muda tudo; quem tem a função "Modelos e equipamentos" muda o que não está em SO_GESTAO; os demais só leem. É a mesma regra do servidor. k: a parte dos dados (config.js)
export const mudaEmpresa = k => daGestao() || (pode('empresa') && !SO_GESTAO.includes(k));
const quemMuda = k => (SO_GESTAO.includes(k) ? 'Só quem é da gestão muda' : 'Só quem tem a função "Modelos e equipamentos" muda');
// uma ação: quem não pode recebe a explicação no lugar dela
export const seMuda = (C, k, f) => (...a) => (mudaEmpresa(k) ? f(...a) : void C.toast(`${quemMuda(k)} isto.`, 4000));
// uma página inteira: quem não pode só lê, com os campos desligados. menos: o que continua ligado. t: o que dizer no alto
export function soLer(cx, k, menos = '', t = '') {
  if (mudaEmpresa(k) || !cx) return; const fica = `[data-ajuda],[role="tab"]${menos && `,${menos}`}`; cx.classList.add('lendo');
  cx.querySelectorAll('input,textarea,select,button').forEach(e => { if (!e.matches(fica)) e.disabled = true; }); cx.querySelectorAll('label.btn').forEach(e => { if (!e.matches(fica)) e.hidden = true; });
  cx.insertAdjacentHTML('afterbegin', `<p class="aviso neutro">${t || `${quemMuda(k)} esta página.`}</p>`);
}
