// O endereço em partes: rua, número, complemento e bairro, cada um no seu campo. No cadastro continua um texto só ("Rua X, 120, Bloco B - Boqueirão"), que é o que vai para o laudo, a proposta e a rota.
const NUM = /^(?:n[º°.o]*\s*)?(?:\d[\d.]*(?:\s?[-/]?\s?[a-z])?|\d+\s*(?:a|e|ao|-|\/)\s*\d+|s\/?n[º°]?)$/i;
const COMP = /^(?:(?:apto?|apartamento|ap|unidade|un|bloco|bl|casa|sala|conjunto|conj|cj|loja|lote|lt|quadra|qd|torre|andar|box|galp[aã]o|km)\.?\s*(?:n[º°.]?\s*)?(?:\d[\w.-]*|[a-z])(?:$|[\s,])|(?:fundos|frente|t[eé]rreo|cobertura|sobreloja|subsolo|\d+[ºª°o]\s*andar)(?:$|[\s,]))/i;
const limpo = s => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/^[,\s]+|[,\s]+$/g, '');

export function lerEnd(t) {
  t = limpo(t); const p = { rua: '', num: '', compl: '', bairro: '' }; if (!t) return p;
  const s = t.split(/\s+[-–]\s+/), u = s.at(-1); let resto = t;
  if (s.length > 1 && !COMP.test(u) && !NUM.test(u) && !/,\s*\d/.test(u)) { p.bairro = u; resto = t.slice(0, t.length - u.length).replace(/\s+[-–]\s*$/, ''); }
  resto = resto.replace(/\s+[-–]\s+/g, (m, i, x) => (COMP.test(x.slice(i + m.length)) ? ', ' : m));   // "120 - Apto 5"
  const l = resto.split(/\s*,\s*/).filter(Boolean); let i = l.findIndex((x, k) => k && NUM.test(x)); const num = i > 0; if (!num) i = l.findIndex((x, k) => k && COMP.test(x));
  if (i < 1) { p.rua = l.join(', '); return p; }
  p.rua = l.slice(0, i).join(', '); if (num) p.num = l[i]; p.compl = l.slice(num ? i + 1 : i).join(', '); return p;
}
export function juntarEnd(p) {
  const semTraco = s => limpo(s).replace(/\s+[-–]\s+/g, ', ');
  return [[limpo(p.rua), limpo(p.num).replace(/,/g, ''), semTraco(p.compl)].filter(Boolean).join(', '), semTraco(p.bairro)].filter(Boolean).join(' - ');
}
