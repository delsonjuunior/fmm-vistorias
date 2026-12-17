// Converte cada página de um PDF (ex.: a ART baixada do CREA) em imagem, no próprio aparelho (PDF.js, Mozilla).
let lib = null;
function carregar() {
  if (lib) return lib;
  lib = new Promise((ok, erro) => {
    if (window.pdfjsLib) return ok(window.pdfjsLib);
    const s = document.createElement('script'); s.src = 'vendor/pdf.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; ok(window.pdfjsLib); };
    s.onerror = () => { lib = null; erro(new Error('não foi possível carregar o leitor de PDF')); };
    document.head.appendChild(s);
  });
  return lib;
}

// Devolve uma imagem JPEG por página, com 1654 px de largura (≈200 dpi numa folha A4)
export async function paginasDoPdf(arquivo, progresso = () => {}) {
  const pdfjs = await carregar();
  let doc;
  try { doc = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise; }
  catch (e) { throw new Error(e?.name === 'PasswordException' ? 'o PDF tem senha; salve uma cópia sem senha' : 'o arquivo não é um PDF válido'); }
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    progresso(i, doc.numPages);
    const pg = await doc.getPage(i);
    const v1 = pg.getViewport({ scale: 1 });
    const vp = pg.getViewport({ scale: Math.min(1654 / Math.min(v1.width, v1.height), 2339 / Math.max(v1.width, v1.height)) });
    const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: g, viewport: vp }).promise;
    out.push(await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9)));
    pg.cleanup();
  }
  doc.destroy();
  return out;
}
