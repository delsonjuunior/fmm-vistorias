// O que a pessoa deste aparelho pode ver, conforme a gestora definiu na conta online (sinc.js grava, as telas leem).
// Sem conta online, ou antes de entrar, vê tudo: o aparelho é de quem o usa.
import { SO_GESTAO } from './sqlonline.js';

const CH = 'fmm-acesso';
let cache;
export const acesso = () => { if (cache === undefined) try { cache = JSON.parse(localStorage.getItem(CH)) || null; } catch { cache = null; } return cache; };
export function guardarAcesso(o) { cache = o || null; try { if (o) localStorage.setItem(CH, JSON.stringify(o)); else localStorage.removeItem(CH); } catch { /* sem espaço: vale até fechar */ } }
export const relerAcesso = () => { cache = undefined; };   // outra janela entrou ou saiu
export const online = () => !!acesso();   // o aparelho está ligado à conta da empresa
export const ondeFica = () => (online() ? 'na conta da empresa e neste aparelho' : 'só neste aparelho e na sua cópia de segurança');   // onde os dados estão guardados, para os textos das telas
export const veValores = () => !acesso() || !!(acesso().gestao || acesso().valores);
export const veTudo = () => !acesso() || !!(acesso().gestao || acesso().tudo);
export const daGestao = () => !acesso() || !!acesso().gestao;
// telas que só abrem para quem vê a parte financeira
export const dePreco = p => (p[0] === 'gestao' && ['financeiro', 'situacao', 'precos'].includes(p[1])) || (p[0] === 's' && ['proposta', 'valores', 'ia'].includes(p[2]));

// o endereço de uma dessas telas, aberto por um link guardado
export function telaFechada(C, p) {
  C.app.innerHTML = `${C.topo('Sem acesso', p[0] === 's' ? `#/s/${encodeURIComponent(p[1] || '')}` : '#/gestao')}<main class="pad form"><section class="cx"><h2>Parte financeira</h2><p>A gestão não liberou valores, propostas e preços para o seu usuário. Se você precisa desta tela, fale com quem cuida da conta da empresa.</p><a class="btn sec" href="#/conta">Ver o que foi liberado</a></section></main>`;
}

// ---------- os dados da empresa ----------
// a gestão muda tudo; quem vê o trabalho de todos muda o que não está em SO_GESTAO; os demais só leem. É a mesma regra do servidor. k: a parte dos dados (config.js)
export const mudaEmpresa = k => daGestao() || (veTudo() && !SO_GESTAO.includes(k));
const quemMuda = k => (SO_GESTAO.includes(k) ? 'Só quem é da gestão muda' : 'Só quem vê o trabalho de todos muda');
// uma ação: quem não pode recebe a explicação no lugar dela
export const seMuda = (C, k, f) => (...a) => (mudaEmpresa(k) ? f(...a) : void C.toast(`${quemMuda(k)} isto.`, 4000));
// uma página inteira: quem não pode só lê, com os campos desligados. menos: o que continua ligado. t: o que dizer no alto
export function soLer(cx, k, menos = '', t = '') {
  if (mudaEmpresa(k) || !cx) return; const fica = `[data-ajuda],[role="tab"]${menos && `,${menos}`}`; cx.classList.add('lendo');
  cx.querySelectorAll('input,textarea,select,button').forEach(e => { if (!e.matches(fica)) e.disabled = true; }); cx.querySelectorAll('label.btn').forEach(e => { if (!e.matches(fica)) e.hidden = true; });
  cx.insertAdjacentHTML('afterbegin', `<p class="aviso neutro">${t || `${quemMuda(k)} esta página.`}</p>`);
}
