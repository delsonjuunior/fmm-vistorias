// Abre um PDF no próprio aparelho (PDF.js, Mozilla): páginas da ART viram imagem, e as prévias do laudo aparecem na tela.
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

// { n, pagina(i, larg) → canvas com a página i (a partir de 1) na largura pedida em pixels, fechar() }
export async function abrirPdf(arquivo) {
  const pdfjs = await carregar();
  let doc;
  try { doc = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise; }
  catch (e) { throw new Error(e?.name === 'PasswordException' ? 'o PDF tem senha; salve uma cópia sem senha' : 'o arquivo não é um PDF válido'); }
  return {
    n: doc.numPages, fechar: () => doc.destroy(),
    async texto(i) { return (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(' ').replace(/\s+/g, ' ').trim(); },
    async proporcao(i) { const v = (await doc.getPage(i)).getViewport({ scale: 1 }); return v.width / v.height; },
    async pagina(i, larg) {
      const pg = await doc.getPage(i), v1 = pg.getViewport({ scale: 1 }), alt = larg * 2339 / 1654;   // cabe numa folha A4, em pé ou deitada
      const vp = pg.getViewport({ scale: Math.min(larg / Math.min(v1.width, v1.height), alt / Math.max(v1.width, v1.height)) });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      await pg.render({ canvasContext: g, viewport: vp }).promise;
      pg.cleanup();
      return cv;
    },
  };
}

// Devolve uma imagem JPEG por página, com 1654 px de largura (≈200 dpi numa folha A4)
export async function paginasDoPdf(arquivo, progresso = () => {}) {
  const pdf = await abrirPdf(arquivo), out = [];
  for (let i = 1; i <= pdf.n; i++) {
    progresso(i, pdf.n);
    const cv = await pdf.pagina(i, 1654);
    out.push(await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9)));
    cv.width = cv.height = 0;   // devolve a memória (o Safari do iPhone tem limite)
  }
  pdf.fechar();
  return out;
}

// Mostra o PDF em coluna. Cada folha é desenhada só quando chega perto da tela e apagada quando fica longe: um laudo de 40 folhas não enche a memória do celular.
export async function folhasNaTela(arquivo, box) {
  // a proporção de cada folha vem do próprio arquivo: plantas e certificados costumam ser deitados
  const pdf = await abrirPdf(arquivo), prop = await Promise.all(Array.from({ length: pdf.n }, (_, i) => pdf.proporcao(i + 1).catch(() => 210 / 297))), larg = () => Math.min(1654, Math.round((box.clientWidth || 360) * Math.min(2.5, devicePixelRatio || 1)));
  const olho = new IntersectionObserver(l => l.forEach(async x => {
    const el = x.target; el.dataset.perto = x.isIntersecting ? 1 : '';
    if (!x.isIntersecting) { const c = el.firstChild; if (c) { c.width = c.height = 0; el.replaceChildren(); } return; }
    if (el.firstChild || el.dataset.vez) return; el.dataset.vez = 1;
    const cv = await pdf.pagina(+el.dataset.p, larg()).catch(() => null); el.dataset.vez = '';
    if (cv && el.dataset.perto) el.replaceChildren(cv);
  }), { root: box.closest('.tc-corpo'), rootMargin: '120% 0px' });   // na tela cheia, quem rola é o corpo dela: a margem só vale para ele
  box.replaceChildren(...Array.from({ length: pdf.n }, (_, i) => { const d = document.createElement('div'); d.className = 'folha-v'; d.style.aspectRatio = String(prop[i]); d.dataset.p = i + 1; d.setAttribute('role', 'img'); d.setAttribute('aria-label', `Folha ${i + 1} de ${pdf.n}`); return d; }));
  [...box.children].forEach(d => olho.observe(d));
  addEventListener('hashchange', () => { olho.disconnect(); pdf.fechar(); }, { once: true });
  return pdf;
}
