// Word editável: lê a mesma descrição que gera o PDF (textos, tabelas, fotos) e escreve um .docx.
// O conteúdo é o mesmo; a paginação e os enfeites da folha mudam, porque é o Word que distribui o texto.
import { criarZip } from './zip.js';

const tw = pt => Math.round(pt * 20), emu = pt => Math.round(pt * 12700);
const X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cor = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.slice(1).toUpperCase() : /^#[0-9a-f]{3}$/i.test(c || '') ? [...c.slice(1)].map(x => x + x).join('').toUpperCase() : '');
const FONTE = { Mont: 'Montserrat', Carlito: 'Calibri' };
const margens = m => (m == null ? [0, 0, 0, 0] : typeof m === 'number' ? [m, m, m, m] : m.length === 2 ? [m[0], m[1], m[0], m[1]] : m);
const HERDA = ['font', 'fontSize', 'bold', 'italics', 'color', 'alignment', 'lineHeight', 'decoration', 'characterSpacing'];

const carregarImg = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error('imagem')); i.src = src; });
const bytesDe64 = u => Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), c => c.charCodeAt(0));

export async function paraWord(dd, layouts = {}, folhas = {}) {
  const [W, H] = dd.pageSize && typeof dd.pageSize === 'object' ? [dd.pageSize.width, dd.pageSize.height] : [595.28, 841.89];
  const [ML, MT, MR, MB] = margens(dd.pageMargins ?? 40), LARG = W - ML - MR;
  const midias = [], feitas = new Map(); let nDes = 0, quebrar = false;
  const estilos = dd.styles || {};
  const herdar = (pai, n) => {
    const s = { ...pai };
    [].concat(n.style || []).forEach(k => Object.assign(s, estilos[k] || {}));
    HERDA.forEach(k => { if (n[k] !== undefined) s[k] = n[k]; });
    return s;
  };

  // ---------- imagens ----------
  async function desenho(src, n, max, rels) {
    let dados, tipo, nw, nh;
    try {
      if (n.svg) {
        const vb = /viewBox="([\d.\s-]+)"/.exec(n.svg)?.[1].trim().split(/\s+/).map(Number), [vw, vh] = vb ? [vb[2], vb[3]] : [200, 100];
        const larg = Math.min(n.width || vw, max), alt = larg * vh / vw, k = 4;
        const svg = n.svg.replace(/<svg[^>]*>/, t => t.replace(/\s(width|height)="[^"]*"/g, '')).replace('<svg', `<svg width="${larg * k}" height="${alt * k}"`);
        const im = await carregarImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`), c = document.createElement('canvas'); c.width = larg * k; c.height = alt * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        dados = bytesDe64(c.toDataURL('image/png')); tipo = 'png'; nw = larg; nh = alt;
      } else {
        const url = dd.images?.[src] || src; if (!/^data:image\/(png|jpe?g)/.test(url)) return '';
        const im = await carregarImg(url); dados = bytesDe64(url); tipo = /^data:image\/png/.test(url) ? 'png' : 'jpeg'; nw = im.naturalWidth; nh = im.naturalHeight;
      }
    } catch { return ''; }
    let w, h;
    if (n.fit) { const k = Math.min(n.fit[0] / nw, n.fit[1] / nh); w = nw * k; h = nh * k; }
    else if (n.width && n.height) { w = n.width; h = n.height; }
    else if (n.width) { w = n.width; h = nh * w / nw; }
    else if (n.height) { h = n.height; w = nw * h / nh; }
    else { w = nw; h = nh; }
    if (w > max && max > 10) { h *= max / w; w = max; }
    const teto = H - MT - MB - 36; if (h > teto) { w *= teto / h; h = teto; }   // maior que a folha, o Word jogaria a figura para a seguinte
    const chave = `${tipo}|${dados.length}|${dados[dados.length >> 1]}|${dados[dados.length >> 2]}|${dados[100]}`;
    let nome = feitas.get(chave); if (!nome) { nome = `img${midias.length + 1}.${tipo}`; midias.push({ nome, dados }); feitas.set(chave, nome); }
    const rid = `r${nome.replace('.', '')}`; rels.set(rid, `media/${nome}`); const id = ++nDes;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:docPr id="${id}" name="Figura ${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="${nome}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  }

  // ---------- textos ----------
  const corridas = (t, s) => {
    if (t == null) return '';
    if (Array.isArray(t)) return t.map(x => corridas(x, s)).join('');
    if (typeof t === 'object') return corridas(t.text, herdar(s, t));
    const f = FONTE[s.font] || s.font || 'Calibri';
    const rpr = `<w:rPr><w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="${f}"/>${s.bold ? '<w:b/>' : ''}${s.italics ? '<w:i/>' : ''}${s.decoration === 'underline' ? '<w:u w:val="single"/>' : ''}${cor(s.color) ? `<w:color w:val="${cor(s.color)}"/>` : ''}<w:sz w:val="${Math.round((s.fontSize || 10) * 2)}"/></w:rPr>`;
    const campo = t => `<w:r>${rpr}<w:fldChar w:fldCharType="${t}"/></w:r>`;   // {FOLHAS}: o número de folhas, que o Word atualiza
    return String(t).split('{FOLHAS}').map(q => q.split('\n').map((p, i) => `<w:r>${rpr}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${X(p)}</w:t></w:r>`).join('')).join(`${campo('begin')}<w:r>${rpr}<w:instrText xml:space="preserve"> NUMPAGES </w:instrText></w:r>${campo('separate')}<w:r>${rpr}<w:t>${folhas.total || ''}</w:t></w:r>${campo('end')}`);
  };
  const paragrafo = (miolo, s = {}, m = [0, 0, 0, 0], extra = '') => {
    const al = { center: 'center', right: 'right', justify: 'both' }[s.alignment], q = quebrar; quebrar = false;
    return `<w:p><w:pPr>${q ? '<w:pageBreakBefore/>' : ''}${extra}<w:spacing w:before="${tw(Math.max(0, Math.min(m[1], 220)))}" w:after="${tw(Math.max(0, Math.min(m[3], 220)))}" w:line="${Math.round(240 * Math.min(1.5, s.lineHeight || 1))}" w:lineRule="auto"/>${m[0] || m[2] ? `<w:ind w:left="${tw(m[0])}" w:right="${tw(m[2])}"/>` : ''}${al ? `<w:jc w:val="${al}"/>` : ''}${miolo ? '' : `<w:rPr><w:sz w:val="${Math.round((s.fontSize || 4) * 2)}"/></w:rPr>`}</w:pPr>${miolo}</w:p>`;
  };
  // margem de um grupo: vai para o primeiro e o último parágrafo dele. Quando o grupo começa por uma tabela, entra um espaço antes
  const soma = (x, k, v) => x.replace(new RegExp(`w:${k}="(\\d+)"`), (t, a) => `w:${k}="${+a + v}"`);
  const comMargem = (x, antes, depois) => {
    if (!x) return x; if (antes > 0) { const f = x.indexOf('</w:pPr>'); x = x.startsWith('<w:p>') && x.startsWith('<w:pPr>', 5) && f > 0 ? soma(x.slice(0, f), 'before', tw(antes)) + x.slice(f) : paragrafo('', { fontSize: 1 }, [0, antes, 0, 0]) + x; }
    if (depois > 0) { const i = x.lastIndexOf('<w:pPr>'); if (i >= 0 && !x.endsWith('</w:tbl>')) x = x.slice(0, i) + soma(x.slice(i), 'after', tw(depois)); } return x;
  };

  // não deixa um trecho separado do que vem depois (título no pé da folha, foto longe da legenda). ultimo: o último parágrafo também prende
  const prender = (x, ultimo) => { const fim = x.lastIndexOf('<w:pPr>'); return x.replace(/<w:pPr>(?!<w:keepNext\/>)/g, (t, i) => (i === fim && !ultimo ? t : '<w:pPr><w:keepNext/>')); };
  // destino das referências de folha do sumário
  const marcas = new Map(), marca = id => { if (!marcas.has(id)) marcas.set(id, `_m${marcas.size + 1}`); return marcas.get(id); };
  const referencia = (id, s) => { const rpr = `<w:rPr>${s.bold ? '<w:b/>' : ''}${cor(s.color) ? `<w:color w:val="${cor(s.color)}"/>` : ''}<w:sz w:val="${Math.round((s.fontSize || 10) * 2)}"/></w:rPr>`, c = t => `<w:r>${rpr}<w:fldChar w:fldCharType="${t}"/></w:r>`; return `${c('begin')}<w:r>${rpr}<w:instrText xml:space="preserve"> PAGEREF ${marca(id)} \\h </w:instrText></w:r>${c('separate')}<w:r>${rpr}<w:t>${folhas[id] || ''}</w:t></w:r>${c('end')}`; };

  // ---------- tabelas ----------
  const larguras = (ws, total) => {
    const fixa = ws.map(w => (typeof w === 'number' ? w : typeof w === 'string' && w.endsWith('%') ? total * parseFloat(w) / 100 : null));
    const resto = Math.max(0, total - fixa.reduce((a, b) => a + (b || 0), 0)), livres = fixa.filter(x => x === null).length;
    const l = fixa.map(x => x ?? resto / (livres || 1)), soma = l.reduce((a, b) => a + b, 0);
    return soma > total ? l.map(x => x * total / soma) : l;
  };
  const borda = (lados, b) => lados.map(l => (b[l] ? `<w:${l} w:val="single" w:sz="${Math.max(2, Math.round(b[l][0] * 8))}" w:color="${b[l][1]}"/>` : `<w:${l} w:val="nil"/>`)).join('');
  function bordas(nome, node) {
    const lay = typeof nome === 'string' ? (nome === 'noBorders' ? { hLineWidth: () => 0, vLineWidth: () => 0 } : nome === 'lightHorizontalLines' ? { hLineWidth: () => 0.5, vLineWidth: () => 0, hLineColor: () => '#cccccc' } : layouts[nome] || {}) : nome || {};
    const um = (w, c, i) => { let x = 0.5, k = '#999999'; try { if (lay[w]) x = lay[w](i, node); if (lay[c]) k = typeof lay[c] === 'function' ? lay[c](i, node) : lay[c]; } catch { /* segue com o padrão */ } return x > 0 ? [x, cor(k) || '999999'] : null; };
    const h = um('hLineWidth', 'hLineColor', 1), v = um('vLineWidth', 'vLineColor', 1);
    return { top: um('hLineWidth', 'hLineColor', 0), bottom: um('hLineWidth', 'hLineColor', node.table.body.length), left: um('vLineWidth', 'vLineColor', 0), right: um('vLineWidth', 'vLineColor', node.table.widths.length), insideH: h, insideV: v };
  }
  async function tabela(node, s, larg, rels, lay) {
    const corpo = node.table.body, n = Math.max(...corpo.map(l => l.length));
    // etiqueta (uma célula só, sem largura definida): vira texto com fundo, para não sair espremida
    if (!node.table.widths && corpo.length === 1 && n === 1) { const c = corpo[0][0], cs = herdar(s, c), f = cor(c.fillColor); return paragrafo(corridas(c.text, cs), { alignment: 'center' }, [0, 0, 0, 0], f ? `<w:shd w:val="clear" w:color="auto" w:fill="${f}"/>` : ''); }
    const ls = larguras(node.table.widths || Array(n).fill('*'), larg);
    while (ls.length < n) ls.push(larg / n);
    const no = { table: { ...node.table, body: corpo, widths: ls } }, L = (typeof lay === 'string' ? layouts[lay] : lay) || {}, b = bordas(lay, no), vivas = [];
    const folga = k => { try { return Math.round(tw(L[k] ? L[k](1, no) : lay === 'noBorders' ? 0 : 2)); } catch { return 40; } }, fundoDe = (i, j) => { try { return typeof L.fillColor === 'function' ? L.fillColor(i, no, j) : L.fillColor; } catch { return null; } };   // vivas: células que descem por mais de uma linha
    let linhas = '';
    for (let i = 0; i < corpo.length; i++) {
      let tr = '';
      for (let j = 0; j < n; j++) {
        const c = corpo[i][j] ?? {}, v = vivas[j];
        if (v && v.r > 0) { v.r--; tr += `<w:tc><w:tcPr><w:tcW w:w="${tw(v.w)}" w:type="dxa"/>${v.span > 1 ? `<w:gridSpan w:val="${v.span}"/>` : ''}<w:vMerge/></w:tcPr><w:p/></w:tc>`; j += v.span - 1; continue; }
        const span = c.colSpan || 1, w = ls.slice(j, j + span).reduce((a, x) => a + x, 0);
        if (c.rowSpan > 1) vivas[j] = { r: c.rowSpan - 1, span, w }; else vivas[j] = null;
        const fundo = cor(c.fillColor ?? [].concat(c.style || []).map(k => estilos[k]?.fillColor).find(Boolean) ?? fundoDe(i, j));
        const dentro = await bloco(c, s, c.table ? w : Math.max(20, w - 8), rels);
        tr += `<w:tc><w:tcPr><w:tcW w:w="${tw(w)}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${c.rowSpan > 1 ? '<w:vMerge w:val="restart"/>' : ''}${fundo ? `<w:shd w:val="clear" w:color="auto" w:fill="${fundo}"/>` : ''}${c.table ? '<w:tcMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar>' : ''}<w:vAlign w:val="top"/></w:tcPr>${/<\/w:p>$|<w:p\/>$/.test(dentro) ? dentro : `${dentro}<w:p/>`}</w:tc>`;
        j += span - 1;
      }
      const topo = i < (node.table.headerRows || 0); linhas += `<w:tr><w:trPr><w:cantSplit/>${topo ? '<w:tblHeader/>' : ''}</w:trPr>${topo ? prender(tr, true) : tr}</w:tr>`;
    }
    return `<w:tbl><w:tblPr><w:tblW w:w="${tw(larg)}" w:type="dxa"/><w:tblBorders>${borda(['top', 'left', 'bottom', 'right', 'insideH', 'insideV'], b)}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="${folga('paddingTop')}" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="${folga('paddingBottom')}" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ls.map(x => `<w:gridCol w:w="${tw(x)}"/>`).join('')}</w:tblGrid>${linhas}</w:tbl>`;
  }

  // ---------- qualquer nó ----------
  async function bloco(n, pai, larg, rels) {
    if (n == null || n === false) return '';
    if (typeof n === 'string' || typeof n === 'number') return paragrafo(corridas(String(n), pai), pai);
    if (Array.isArray(n)) { let x = ''; for (const i of n) x += await bloco(i, pai, larg, rels); return x; }
    const s = herdar(pai, n), m = margens(n.margin);
    if (n.absolutePosition && n.canvas) return '';   // enfeite da folha
    if (n.pageBreak === 'before') quebrar = true;
    if (n.text === '' && n.pageBreak) { quebrar = true; return ''; }   // só muda de folha: quem quebra é o que vem depois, uma vez só
    let x = '';
    if (n.stack) x = comMargem(await bloco(n.stack, s, larg - m[0] - m[2], rels), m[1], m[3]);
    else if (n.columns?.at(-1)?.pageReference) {   // linha do sumário: título, pontos e a folha
      const c = n.columns.map(q => (q.pageReference ? null : q.text != null ? q : (q.stack || []).find(y => y.text != null))).find(Boolean), r = n.columns.at(-1); x = paragrafo(`${corridas(c.text, herdar(s, c))}<w:r><w:tab/></w:r>${referencia(r.pageReference, herdar(s, r))}`, {}, [m[0], m[1], m[2], m[3]], `<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${tw(larg)}"/></w:tabs>`);
    } else if (n.columns) {
      // as colunas vazias só servem para centralizar no PDF
      const cols = n.columns.map(c => (typeof c === 'string' ? { text: c } : c)).filter(c => !(c.text === '' && Object.keys(c).every(k => k === 'text' || k === 'width')));
      if (cols.length === 1) { const k = n.columns.indexOf(cols[0]), al = k < 0 || n.columns.length === 1 ? null : k === n.columns.length - 1 ? 'right' : k ? 'center' : null, r = await bloco(cols[0], al ? { ...s, alignment: al } : s, larg, rels); x = comMargem(r, m[1], m[3]); }
      else x = await tabela({ table: { widths: cols.map(c => c.width ?? '*').map(w => (w === 'auto' ? '*' : w)), body: [cols.map(c => { const { width, ...r } = c; return r; })] } }, s, larg, rels, 'noBorders') + '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/></w:pPr></w:p>';
    } else if (n.table) x = await tabela(n, s, larg - m[0] - m[2], rels, n.layout) + paragrafo('', { fontSize: 4 }, [0, 0, 0, m[3]]);
    else if (n.ul || n.ol) {
      let i = 0;
      for (const it of n.ul || n.ol) { i++; const t = typeof it === 'string' ? { text: it } : it, mm = margens(t.margin); x += t.text != null ? paragrafo(corridas(`${n.ol ? `${i}.` : '•'}\t`, herdar(s, t)) + corridas(t.text, herdar(s, t)), herdar(s, t), [mm[0] + 16, mm[1], mm[2], mm[3]], '<w:tabs><w:tab w:val="left" w:pos="' + tw(mm[0] + 16) + '"/></w:tabs>').replace(/<w:ind w:left="(\d+)"/, '<w:ind w:left="$1" w:hanging="260"') : await bloco(t, s, larg - 16, rels); }
    } else if (n.image || n.svg) x = paragrafo(await desenho(n.image, n, larg, rels), { alignment: s.alignment }, m);
    else if (n.pageReference) x = paragrafo(referencia(n.pageReference, s), s, m);
    else if (n.text != null) x = paragrafo(corridas(n.text, s), s, m);
    if (typeof n.id === 'string') { const nome = marca(n.id), id = [...marcas.keys()].indexOf(n.id); x = x.replace(/(<\/w:pPr>|<w:p>(?!<w:pPr>))/, `$1<w:bookmarkStart w:id="${id}" w:name="${nome}"/><w:bookmarkEnd w:id="${id}"/>`); }
    if (!x && n.canvas) x = n.canvas.some(c => c.type === 'line' && c.y1 === c.y2 && c.x2 - c.x1 > 30 && c.lineColor !== '#ffffff') ? paragrafo('', { fontSize: 2 }, m, `<w:pBdr><w:bottom w:val="single" w:sz="6" w:color="${cor(n.canvas[0].lineColor) || 'CCCCCC'}"/></w:pBdr>`) : '';
    if (n.pageBreak === 'after') quebrar = true;
    if (n.absolutePosition) x = comMargem(x, 26, 0);   // na capa do PDF o lugar é fixo; aqui, só um respiro entre os blocos
    if (typeof n.headlineLevel === 'number') { x = prender(x, true); if (n.headlineLevel < 3) x = x.replace(/<\/w:pPr>/, `<w:outlineLvl w:val="${n.headlineLevel - 1}"/></w:pPr>`); } else if (n.unbreakable) x = prender(x, false);   // com o nível, o título aparece no painel de navegação do Word
    return x;
  }

  const base = { font: 'Calibri', fontSize: 10, ...(dd.defaultStyle || {}) };
  const relsDoc = new Map(), relsCab = new Map(), relsRod = new Map();
  const corpo = await bloco(dd.content, base, LARG, relsDoc);
  quebrar = false;
  const cabDef = typeof dd.header === 'function' ? dd.header(2, 2) : dd.header;
  const cab = cabDef ? await bloco({ ...cabDef, margin: 0 }, base, LARG, relsCab) : '';
  // rodapé: o texto da empresa como no PDF, e o número da folha
  const rodDef = typeof dd.footer === 'function' ? dd.footer(2, 2) : dd.footer, textos = n => (n == null ? [] : Array.isArray(n) ? n.flatMap(textos) : typeof n === 'string' ? [] : n.text != null && typeof n.text !== 'object' ? [n] : [...textos(n.stack), ...textos(n.columns), ...textos(n.table?.body)]), frase = textos(rodDef).find(n => /[a-zà-ú]{3}/i.test(n.text) && !/^\s*\d+ de \d+/.test(n.text));
  const pe1 = typeof dd.footer === 'function' ? dd.footer(1, 2) : null, rod1 = pe1 ? await bloco({ ...pe1, margin: 0 }, base, LARG, relsRod) : '';
  const rod = `<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="${tw(LARG)}"/></w:tabs></w:pPr>${frase ? corridas(frase.text, herdar(base, frase)) : ''}<w:r><w:tab/></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p>`;

  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const rels = (m, mais = '') => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${[...m].map(([id, alvo]) => `<Relationship Id="${id}" Type="${R}/image" Target="${alvo}"/>`).join('')}${mais}</Relationships>`;
  const enc = s => new TextEncoder().encode(s);
  const arqs = [
    { nome: '[Content_Types].xml', dados: enc(`${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`) },
    { nome: '_rels/.rels', dados: enc(`${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`) },
    { nome: 'word/document.xml', dados: enc(`${XML}<w:document ${NS}><w:body>${corpo}<w:sectPr><w:headerReference w:type="default" r:id="cab"/><w:footerReference w:type="default" r:id="rod"/><w:footerReference w:type="first" r:id="rod1"/><w:pgSz w:w="${tw(W)}" w:h="${tw(H)}"/><w:pgMar w:top="${tw(MT)}" w:right="${tw(MR)}" w:bottom="${tw(MB)}" w:left="${tw(ML)}" w:header="340" w:footer="340" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`) },
    { nome: 'word/_rels/document.xml.rels', dados: enc(rels(relsDoc, `<Relationship Id="cab" Type="${R}/header" Target="header1.xml"/><Relationship Id="rod" Type="${R}/footer" Target="footer1.xml"/><Relationship Id="rod1" Type="${R}/footer" Target="footer2.xml"/>`)) },
    { nome: 'word/header1.xml', dados: enc(`${XML}<w:hdr ${NS}>${cab || '<w:p/>'}${cab.endsWith('</w:tbl>') ? '<w:p/>' : ''}</w:hdr>`) },
    { nome: 'word/_rels/header1.xml.rels', dados: enc(rels(relsCab)) },
    { nome: 'word/footer1.xml', dados: enc(`${XML}<w:ftr ${NS}>${rod}</w:ftr>`) },
    { nome: 'word/footer2.xml', dados: enc(`${XML}<w:ftr ${NS}>${rod1 || '<w:p/>'}${rod1.endsWith('</w:tbl>') ? '<w:p/>' : ''}</w:ftr>`) },
    { nome: 'word/_rels/footer2.xml.rels', dados: enc(rels(relsRod)) },
    ...midias.map(x => ({ nome: `word/media/${x.nome}`, dados: x.dados })),
  ];
  return criarZip(arqs, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}
