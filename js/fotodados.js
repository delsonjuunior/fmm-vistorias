// Dia, hora e local da foto. O arquivo da câmera traz esses dados, que se perdem quando o app reduz a imagem: por isso são lidos antes.
// O local só é lido ou pedido ao aparelho com a opção "Local nas fotos" ligada no laudo. Nada disso sai do aparelho sem a pessoa enviar o laudo.
const COMECO = 262144, LONGE = 200;   // os dados ficam no começo do arquivo. Local com erro maior que 200 m não serve para o laudo

const dd = (n, c = 2) => String(n).padStart(c, '0');
const carimbo = d => `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}T${dd(d.getHours())}:${dd(d.getMinutes())}`;

// lê do JPEG o momento em que a foto foi tirada e as coordenadas, se a câmera gravou
export async function lerExif(arq) {
  try {
    const d = new DataView(await arq.slice(0, COMECO).arrayBuffer()); if (d.byteLength < 12 || d.getUint16(0) !== 0xFFD8) return {};
    for (let p = 2; p + 10 < d.byteLength;) {
      const m = d.getUint16(p); if ((m >> 8) !== 0xFF || m === 0xFFDA) break;
      if (m === 0xFFE1 && d.getUint32(p + 4) === 0x45786966) return tiff(d, p + 10);   // bloco "Exif"
      p += 2 + d.getUint16(p + 2);
    }
  } catch { /* arquivo fora do padrão: a foto entra sem esses dados */ }
  return {};
}
function tiff(d, b) {
  const le = d.getUint16(b) === 0x4949, u16 = o => d.getUint16(o, le), u32 = o => d.getUint32(o, le);
  const quadro = pos => { const q = {}, o = b + pos, n = u16(o); for (let i = 0; i < n; i++) { const e = o + 2 + i * 12; q[u16(e)] = { n: u32(e + 4), v: e + 8 }; } return q; };
  const texto = c => { if (!c) return ''; const o = c.n > 4 ? b + u32(c.v) : c.v; let s = ''; for (let i = 0; i < Math.min(c.n, 40); i++) { const k = d.getUint8(o + i); if (!k) break; s += String.fromCharCode(k); } return s; };
  const fracao = (c, i = 0) => { const o = b + u32(c.v) + i * 8, q = u32(o + 4); return q ? u32(o) / q : NaN; };
  const q0 = quadro(u32(b + 4)), ex = q0[0x8769] ? quadro(u32(q0[0x8769].v)) : {}, gp = q0[0x8825] ? quadro(u32(q0[0x8825].v)) : {}, r = {};
  // só o momento da foto: a data de alteração do arquivo mudaria com qualquer edição
  const t = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)(?::(\d\d))?/.exec(texto(ex[0x9003]) || texto(ex[0x9004]));
  if (t && +t[1] > 1999 && +t[2] > 0 && +t[2] < 13 && +t[3] > 0 && +t[3] < 32 && +t[4] < 24 && +t[5] < 60) { r.em = `${t[1]}-${t[2]}-${t[3]}T${t[4]}:${t[5]}`; if (t[6]) r.s = +t[6]; }
  if (gp[2] && gp[4]) {
    const g = (c, ref, neg) => (fracao(c) + fracao(c, 1) / 60 + (fracao(c, 2) || 0) / 3600) * (texto(ref).toUpperCase() === neg ? -1 : 1), la = g(gp[2], gp[1], 'S'), lo = g(gp[4], gp[3], 'W'), pr = gp[31] ? Math.round(fracao(gp[31])) : 0;
    if (Math.abs(la) <= 90 && Math.abs(lo) <= 180 && (la || lo) && !(pr > LONGE)) r.gps = [+la.toFixed(5), +lo.toFixed(5), pr || 0];
  }
  return r;
}

// dados para guardar com a foto. cam: veio da câmera agora. local: a opção está ligada no laudo.
// Foto da galeria sem a data dentro do arquivo fica sem data: a do arquivo pode ser a do envio ou a da cópia
export async function dadosDaFoto(arq, cam = false, local = false) {
  const x = await lerExif(arq), agora = cam && Math.abs(Date.now() - (arq.lastModified || Date.now())) < 6e5, em = x.em || (agora ? carimbo(new Date()) : ''), s = x.em ? x.s : agora ? new Date().getSeconds() : undefined;
  return { ...(em ? { em } : {}), ...(local && x.gps ? { gps: x.gps } : {}), orig: { ...(!cam && arq.name ? { n: arq.name.slice(-60) } : {}), ...(em && s !== undefined ? { s } : {}) } };   // orig: o nome na câmera e os segundos, para achar os pares (parfoto.js)
}

// pede o local ao aparelho. Devolve [latitude, longitude, erro em metros], ou { erro } se não deu: 1 = não autorizado
export const pedirLocal = (espera = 20000) => new Promise(ok => {
  if (!navigator.geolocation) return ok({ erro: 0 });
  navigator.geolocation.getCurrentPosition(p => { const c = p.coords, e = Math.round(c.accuracy); ok(e > LONGE ? { erro: 2, longe: e } : [+c.latitude.toFixed(5), +c.longitude.toFixed(5), e]); }, x => ok({ erro: x.code }), { enableHighAccuracy: true, timeout: espera, maximumAge: 60000 });
});

export const diaFoto = f => (f?.em ? f.em.slice(0, 10) : '');
export const quandoFoto = f => (f?.em ? `${diaFoto(f).split('-').reverse().join('/')},\u00a0${f.em.slice(11, 16).replace(':', 'h')}` : '');   // espaço que não quebra: o dia e a hora ficam na mesma linha
export const ondeFoto = f => (f?.gps ? `${f.gps[0].toFixed(5)},\u00a0${f.gps[1].toFixed(5)}${f.gps[2] ? ` (±${f.gps[2]}\u00a0m)` : ''}` : '');
