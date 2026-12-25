// Link de pagamento da InfinitePay, criado direto do aparelho: sem servidor e sem chave secreta.
// Só saem daqui a InfiniteTag da empresa, o valor e a descrição do serviço. Nome, telefone e e-mail do cliente não vão.
// O link criado assim não vence, não pode ser cancelado e aceita mais de um pagamento. Quem confirma o recebimento é a pessoa.
const API = 'https://api.checkout.infinitepay.io/links';

// InfiniteTag digitada: aceita com ou sem o cifrão, e o endereço da página de cobrança
export function lerTag(s) {
  const t = String(s ?? '').trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^[$@]+/, '').replace(/[/?#].*$/, '').trim(); if (!t) return null;
  return /^[a-z0-9._-]{2,60}$/i.test(t) ? { tag: t } : { erro: 'Confira a InfiniteTag: ela tem só letras, números, ponto, hífen e sublinhado.' };
}
// a página da InfinitePay não diz o nome do campo que traz o endereço: vale o primeiro endereço seguro da resposta
const acharUrl = o => { if (typeof o === 'string') return /^https:\/\/\S+$/i.test(o) ? o : ''; if (!o || typeof o !== 'object') return ''; for (const k of ['url', 'link', 'checkout_url', 'payment_url']) if (acharUrl(o[k])) return o[k]; for (const v of Object.values(o)) { const u = acharUrl(v); if (u) return u; } return ''; };
const ERROS = [[/not_enabled|not enabled/i, 'Falta ligar "Habilitar checkout integrado" na sua conta da InfinitePay, em Configurações do Checkout.'], [/handle|not_?found|merchant/i, 'A InfinitePay não reconheceu a InfiniteTag. Confira no cadastro da empresa.']];
export async function criarLink({ tag, valor, desc, ref = '' }) {
  const t = lerTag(tag); if (!t?.tag) throw new Error(t?.erro || 'Cadastre a InfiniteTag da empresa.'); if (!(valor >= 1)) throw new Error('O valor mínimo de um link é R$ 1,00.'); if (navigator.onLine === false) throw new Error('Sem internet. O link precisa de conexão para ser criado.');
  let r, txt = ''; const c = new AbortController(), fim = setTimeout(() => c.abort(), 20000);
  try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ handle: t.tag, items: [{ quantity: 1, price: Math.round(valor * 100), description: String(desc || 'Serviço de engenharia').slice(0, 120) }], ...(ref ? { order_nsu: ref } : {}) }), signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); txt = await r.text(); }
  catch (e) { throw new Error(e.name === 'AbortError' ? 'A InfinitePay demorou para responder. Antes de tentar de novo, veja no aplicativo dela se o link foi criado.' : 'Não foi possível falar com a InfinitePay. Confira a internet.'); } finally { clearTimeout(fim); }
  let j = null; try { j = JSON.parse(txt); } catch { j = txt; }
  if (!r.ok) throw new Error(ERROS.find(([x]) => x.test(txt))?.[1] || `A InfinitePay recusou o pedido (código ${r.status}).`);
  const url = acharUrl(j); if (!url) throw new Error('A InfinitePay respondeu, mas sem o endereço do link. Veja no aplicativo dela se ele foi criado.'); return url;
}
