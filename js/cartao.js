// Cartão de crédito: quem paga a taxa, quanto fica cada parcela e quanto a empresa recebe.
// As taxas são digitadas pela empresa em Preços e ficam só neste aparelho. O app não consulta operadora nem movimenta dinheiro.
const r2 = n => Math.round((Number(n) || 0) * 100 + 1e-7) / 100;
export const MAX = 12;
export const MEIOS = [['maq', 'Maquininha'], ['link', 'Link de pagamento']];
export const BANDS = [['vm', 'Visa e Mastercard'], ['eh', 'Elo e outras']];
// taxas (frações) de 1 a 12 vezes: maquininha com Visa e Mastercard, maquininha com as outras bandeiras e link de pagamento
export const TABELAS = [['maq', 'Maquininha: Visa e Mastercard'], ['elo', 'Maquininha: Elo e outras'], ['link', 'Link de pagamento']];
export const taxasVazias = () => ({ maq: [], elo: [], link: [] });
const lim = n => Math.max(1, Math.min(MAX, Math.round(Number(n)) || 1));
export const tabela = (P, meio = 'maq', band = 'vm') => P.taxas?.[meio === 'link' ? 'link' : band === 'eh' ? 'elo' : 'maq'] || [];
export const taxa = (P, n, meio, band) => Number(tabela(P, meio, band)[lim(n) - 1]) || 0;
export const temTaxas = P => TABELAS.some(([k]) => (P.taxas?.[k] || []).some(x => x > 0));
export const semJuros = P => lim(P.parcelas);   // até quantas vezes a empresa paga a taxa

// taxa que já vai dentro do preço quando a empresa oferece o cartão sem juros: a do maior número de parcelas oferecido
export function taxaBase(P) { const t = k => Number(P.taxas?.[k]?.[semJuros(P) - 1]) || 0; return P.taxaDe === 'maior' ? Math.max(...TABELAS.map(([k]) => t(k))) : t(P.taxaDe || 'maq'); }
export const embutida = P => (P.taxaNoPreco ? taxaBase(P) : 0);
// As doze opções para um valor de proposta. Até "sem juros", o cliente paga o valor da proposta e a empresa paga a taxa.
// Acima disso, quem paga é o cliente. 'cheia': a taxa inteira entra por cima do valor. 'dif': só a parte que passa da taxa já embutida no preço
export function opcoes(P, valor, { meio = 'maq', band = 'vm', ate = semJuros(P), ja = embutida(P) } = {}) {
  return Array.from({ length: MAX }, (_, i) => {
    const n = i + 1, t = taxa(P, n, meio, band), nosso = n <= ate, total = nosso ? r2(valor) : r2(valor * (P.acima === 'dif' ? 1 - ja : 1) / (1 - t));
    return { n, t, nosso, sem: !t, total, parcela: r2(total / n), liq: r2(total * (1 - t)), mais: r2(total - valor) };
  });
}
// um recebimento no cartão: taxa em reais e o que cai na conta
export function receber(P, valor, { n = 1, meio = 'maq', band = 'vm', t = null } = {}) { const tx = t === null ? taxa(P, n, meio, band) : t, txv = r2(valor * tx); return { t: tx, txv, liq: r2(valor - txv) }; }
export const descricao = l => [l.parc > 1 ? `${l.parc} vezes` : l.parc ? 'à vista' : '', { maq: 'maquininha', link: 'link de pagamento' }[l.meio]].filter(Boolean).join(', ');
// taxas copiadas do aplicativo da maquininha, de uma tabela ou digitadas em sequência: devolve as doze frações, ou null se não reconhecer.
// Aceita "6x 8,28%", "6 vezes: 8.28", "à vista 3,15%" e doze números em ordem
export function lerTaxas(txt) {
  const out = Array(MAX).fill(0), por = (n, p) => { const v = Number(String(p).replace(',', '.')); if (n >= 1 && n <= MAX && v > 0 && v < 40 && !out[n - 1]) out[n - 1] = Math.round(v * 100) / 10000; }, t = String(txt || '').replace(/\u00A0/g, ' ');
  const av = t.match(/(?:à|a) vista[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)\s*%/i); if (av) por(1, av[1]);
  for (const m of t.matchAll(/(?:^|[^\d.,])(\d{1,2})\s*(?:x|×|vez(?:es)?|parcelas?)(?![a-zà-ú])[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)(?!\d*[.,]?\d*\s*(?:x|×))/gi)) por(+m[1], m[2]);
  if (out.filter(Boolean).length > 1) return out;
  const l = [...t.matchAll(/\d{1,2}[.,]\d{1,2}/g)].map(m => m[0]); if (l.length !== MAX) return out.some(Boolean) && l.length < 2 ? out : null; l.forEach((p, i) => { out[i] = 0; por(i + 1, p); }); return out;
}
