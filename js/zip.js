// Gera arquivos .zip no próprio aparelho, sem biblioteca externa. Serve para o pacote de fotos e para a planilha (.xlsx é um zip com XML dentro).
// Os arquivos entram sem compressão: as fotos JPEG já são comprimidas.
const TAB = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

const bytesDe = async d => (d instanceof Uint8Array ? d : d instanceof Blob ? new Uint8Array(await d.arrayBuffer()) : new TextEncoder().encode(String(d)));

// arquivos: [{ nome, dados }], com dados em texto, Uint8Array ou Blob. Devolve um Blob.
export async function criarZip(arquivos, tipo = 'application/zip', quando = new Date()) {
  const hora = (quando.getHours() << 11) | (quando.getMinutes() << 5) | (quando.getSeconds() >> 1);
  const dia = ((quando.getFullYear() - 1980) << 9) | ((quando.getMonth() + 1) << 5) | quando.getDate();
  const partes = [], indice = [];
  let pos = 0, tamIndice = 0;
  for (const a of arquivos) {
    const nome = new TextEncoder().encode(a.nome), dados = await bytesDe(a.dados), crc = crc32(dados);
    const comum = d => { d.setUint16(0, 20, true); d.setUint16(2, 0x0800, true); d.setUint16(4, 0, true); d.setUint16(6, hora, true); d.setUint16(8, dia, true); d.setUint32(10, crc, true); d.setUint32(14, dados.length, true); d.setUint32(18, dados.length, true); d.setUint16(22, nome.length, true); };
    const loc = new Uint8Array(30), vl = new DataView(loc.buffer); vl.setUint32(0, 0x04034b50, true); comum(new DataView(loc.buffer, 4));
    const cen = new Uint8Array(46), vc = new DataView(cen.buffer); vc.setUint32(0, 0x02014b50, true); vc.setUint16(4, 20, true); comum(new DataView(cen.buffer, 6)); vc.setUint32(42, pos, true);
    partes.push(loc, nome, dados); indice.push(cen, nome);
    pos += 30 + nome.length + dados.length; tamIndice += 46 + nome.length;
  }
  const fim = new Uint8Array(22), vf = new DataView(fim.buffer);
  vf.setUint32(0, 0x06054b50, true); vf.setUint16(8, arquivos.length, true); vf.setUint16(10, arquivos.length, true); vf.setUint32(12, tamIndice, true); vf.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, fim], { type: tipo });
}
