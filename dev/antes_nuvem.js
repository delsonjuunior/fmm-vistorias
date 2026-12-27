// Entra antes do app nas provas da tela de entrada (js/app.js, em comecar): o servidor de mentira no lugar da internet, com o estado guardado no navegador para continuar depois de cada recarga.
// Liga com sessionStorage['prova-antes'] = '/dev/antes_nuvem.js'. Só no computador de testes.
import { servidor, URLF } from './nuvem_falsa.js';

const X = window.X = servidor({ guarda: 'prova-nuvem', vazio: true }), fora = window.fetch.bind(window), pega = k => sessionStorage.getItem(k);
window.fetch = (u, op) => (String(u?.url || u).startsWith(URLF) ? X.fetch(u, op) : fora(u, op)); X.falhar = () => (pega('prova-rede') ? 'rede' : null);   // prova-rede: o aparelho fica sem internet
// nada sai do navegador: o que seria copiado, aberto ou baixado fica só anotado em window.saiu
const saiu = window.saiu = [], clica = HTMLAnchorElement.prototype.click;
window.open = (...x) => { saiu.push(['abrir', ...x]); return null; }; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { saiu.push(['copiar', t]); }, readText: async () => saiu.findLast(x => x[0] === 'copiar')?.[1] || '' } });
HTMLAnchorElement.prototype.click = function () { if (this.download || /^blob:/.test(this.href)) saiu.push(['baixar', this.download, this.href]); else clica.call(this); }; navigator.canShare = () => false;
import('../js/tour.js').then(t => { if (!pega('prova-tour')) t.pausar(); });   // o tutorial da primeira vez não abre no meio das provas
if (pega('prova-roteiro') && window === top) import('./teste_entrada.js').then(m => m.seguir());   // no quadro que faz de outra janela, só o app
