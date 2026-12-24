// PIX da empresa: confere a chave e monta o código "copia e cola" com o valor (padrão BR Code, do Banco Central).
// A chave é digitada pela empresa e fica só neste aparelho. O app não consulta banco nem movimenta dinheiro.
const dv = (d, pesos) => { const r = pesos.reduce((t, p, i) => t + (d.charCodeAt(i) - 48) * p, 0) % 11; return r < 2 ? '0' : String(11 - r); };
const C9 = [10, 9, 8, 7, 6, 5, 4, 3, 2], J12 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const ehCpf = d => /^\d{11}$/.test(d) && !/^(\d)\1+$/.test(d) && dv(d, C9) === d[9] && dv(d, [11, ...C9]) === d[10];
const ehCnpj = d => /^[0-9A-Z]{12}\d{2}$/.test(d) && !/^(.)\1+$/.test(d) && dv(d, J12) === d[12] && dv(d, [6, ...J12]) === d[13];   // vale também para o CNPJ com letras

const CEL = /^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])9\d{8}$/;   // só os DDDs que existem

// lê o que a pessoa digitou: { tipo, k (como vai no código), v (como aparece na mensagem) }, ou { erro }
export function lerChave(s) {
  const t = String(s ?? '').trim(); if (!t) return null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return { tipo: 'e-mail', k: t.toLowerCase(), v: t.toLowerCase() };
  const hex = t.replace(/-/g, '').toLowerCase(); if (/^[0-9a-f]{32}$/.test(hex)) { const k = hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'); return { tipo: 'aleatória', k, v: k }; }
  const d = t.replace(/\D/g, ''), a = t.replace(/[^0-9a-z]/gi, '').toUpperCase(), n = d.length > 11 ? d.replace(/^55/, '') : d, cel = CEL.test(n) && !/[a-z]|^\d{3}\.\d{3}\.\d{3}/i.test(t) && { tipo: 'celular', k: `+55${n}`, v: `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}` };
  if (cel && /^\+|\(/.test(t)) return cel;
  if (ehCnpj(a)) return { tipo: 'CNPJ', k: a, v: a.replace(/^(..)(...)(...)(....)(..)$/, '$1.$2.$3/$4-$5') };
  if (ehCpf(d) && d === a) return { tipo: 'CPF', k: d, v: d.replace(/^(...)(...)(...)(..)$/, '$1.$2.$3-$4'), duvida: !!cel };
  return cel || { erro: 'Confira a chave: não parece CNPJ, CPF, celular com DDD, e-mail nem chave aleatória.' };
}

// CRC-16 do padrão: polinômio 1021 e valor inicial FFFF (hexadecimais)
export function crc16(s) { let c = 0xFFFF; for (const x of new TextEncoder().encode(s)) { c ^= x << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
const campo = (id, v) => `${id}${String(v.length).padStart(2, '0')}${v}`;
const simples = (s, n) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim();   // sem acento: há banco que recusa
export function copiaECola({ chave, nome, cidade, valor }) {
  const c = lerChave(chave); if (!c?.k) return '';
  const p = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', c.k)) + campo('52', '0000') + campo('53', '986') + (valor > 0 ? campo('54', valor.toFixed(2)) : '') + campo('58', 'BR') + campo('59', simples(nome, 25) || 'RECEBEDOR') + campo('60', simples(String(cidade || '').split('/')[0], 15) || 'BRASIL') + campo('62', campo('05', '***')) + '6304';
  return p + crc16(p);
}
