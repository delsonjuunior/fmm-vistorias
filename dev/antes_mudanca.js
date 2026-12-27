// Entra antes do app nas provas da mudança de endereço (js/app.js, em comecar): nada sai do navegador, e a internet do endereço novo é a que a prova escolher.
// Liga com sessionStorage['prova-antes'] = '/dev/antes_mudanca.js'. Só no computador de testes.
//   prova-rede: 'fora' (o endereço novo não responde) ou 'outro' (responde outra página) · prova-aparelho: 'iphone', 'iphone-app' ou 'android-app' · prova-tour: deixa o tutorial abrir
const pega = k => sessionStorage.getItem(k), fora = window.fetch.bind(window), saiu = window.saiu = [], pediu = window.pediu = [], falhou = window.falhou = [], clica = HTMLAnchorElement.prototype.click;
addEventListener('error', e => falhou.push(`${location.hash} ${e.message} ${e.filename}:${e.lineno}`)); addEventListener('unhandledrejection', e => falhou.push(`${location.hash} ${String(e.reason?.stack || e.reason).slice(0, 300)}`));
const novo = JSON.parse(pega('prova-endereco') || '{}').novo;
window.fetch = (u, op) => {
  const e = String(u?.url || u); if (!novo || !e.startsWith(novo) || e.startsWith(location.origin)) return fora(u, op); pediu.push([e, op]);
  const r = pega('prova-rede'); return r === 'fora' ? Promise.reject(new TypeError('Failed to fetch')) : r === 'outro' ? Promise.resolve(new Response('<!doctype html><title>Outra página</title>', { headers: { 'Content-Type': 'text/html' } })) : fora(u, op);
};
window.open = (...x) => { saiu.push(['abrir', ...x]); return null; }; navigator.canShare = () => false;
Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { saiu.push(['copiar', t]); } } });
HTMLAnchorElement.prototype.click = function () { if (this.download || /^blob:/.test(this.href)) saiu.push(['baixar', this.download, fora(this.href).then(r => r.blob())]); else clica.call(this); };
Object.defineProperty(document, 'hidden', { configurable: true, get: () => !!window.escondida });   // com o painel do navegador escondido, a página vale como aberta
const UA = { iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', android: 'Mozilla/5.0 (Linux; Android 15; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' }, ap = pega('prova-aparelho') || '';
if (ap) { Object.defineProperty(navigator, 'userAgent', { configurable: true, value: UA[ap.split('-')[0]] }); Object.defineProperty(navigator, 'standalone', { configurable: true, value: ap.endsWith('-app') }); }
if (!pega('prova-tour')) import('../js/tour.js').then(t => t.pausar());
