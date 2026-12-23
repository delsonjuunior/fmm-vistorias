// Lê e cria planilhas .xlsx no próprio aparelho.
// lerPlanilha devolve Map nome da aba → linhas, cada linha um vetor de textos e números (valor já calculado das fórmulas).
import { lerZip, criarZip } from './zip.js';

const todos = (e, t) => [...e.getElementsByTagNameNS('*', t)], texto = e => todos(e, 't').map(t => t.textContent).join('');
const coluna = ref => [...ref.replace(/\d+/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
export async function lerPlanilha(arq) {
  const z = await lerZip(arq), doc = async n => new DOMParser().parseFromString(await z.get(n).texto(), 'application/xml');
  if (!z.has('xl/workbook.xml')) throw new Error('O arquivo não é uma planilha do Excel (.xlsx).');
  const ss = z.has('xl/sharedStrings.xml') ? todos(await doc('xl/sharedStrings.xml'), 'si').map(texto) : [], rel = new Map(todos(await doc('xl/_rels/workbook.xml.rels'), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/')])), abas = new Map();
  for (const s of todos(await doc('xl/workbook.xml'), 'sheet')) {
    const cam = rel.get(s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')); if (!z.has(cam)) continue;
    const linhas = [];
    for (const l of todos(await doc(cam), 'row')) { const cs = [];
      for (const c of todos(l, 'c')) { const v = todos(c, 'v')[0]?.textContent, t = c.getAttribute('t'), x = t === 's' ? ss[+v] : t === 'inlineStr' ? texto(c) : t === 'str' ? v : t === 'b' ? v === '1' : t === 'e' ? '' : v === undefined || v === '' ? '' : Number(v); if (x !== '' && x !== undefined) cs[coluna(c.getAttribute('r'))] = x; }
      linhas[+l.getAttribute('r') - 1] = cs; }
    abas.set(s.getAttribute('name'), Array.from(linhas, l => l || []));
  }
  return abas;
}
export const dataDeExcel = n => (typeof n === 'number' && n > 20000 && n < 80000 ? new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 864e5).toISOString().slice(0, 10) : /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(String(n || '').trim()) ? String(n).trim().split('/').reverse().map(x => x.padStart(2, '0')).join('-') : '');

// Cria uma planilha com título, cabeçalho, filtro e totais. cols: [nome, largura, tipo: 'data' (aaaa-mm-dd), 'valor' ou texto]; total: colunas somadas
const xml = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const letra = i => (i > 25 ? letra(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
const dataExcel = iso => { const [a, m, d] = iso.slice(0, 10).split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / 864e5) + 25569; };
export function criarPlanilha({ aba, titulo, sub = [], cor = '#B15C34', cols, linhas, total = [] }) {
  const cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK = 'http://schemas.openxmlformats.org/package/2006', L0 = sub.length + 3, Lf = L0 + linhas.length, ult = letra(cols.length - 1), nome = aba.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31), nomeR = `'${nome.replace(/'/g, "''")}'`;
  const txt = (r, t, s) => (t === '' || t == null ? `<c r="${r}" s="${s}"/>` : `<c r="${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(t)}</t></is></c>`), n = (r, v, s) => `<c r="${r}" s="${s}"><v>${v}</v></c>`;
  const cel = (v, c, r) => (c[2] === 'data' ? (/^\d{4}-\d{2}-\d{2}/.test(v || '') ? n(r, dataExcel(v), 5) : txt(r, '', 5)) : c[2] === 'valor' ? (typeof v === 'number' ? n(r, v, 6) : txt(r, '', 6)) : typeof v === 'number' ? n(r, v, 4) : txt(r, v, 4));
  const ls = [`<row r="1" ht="26" customHeight="1">${txt('A1', titulo, 1)}</row>`, ...sub.map((s, i) => `<row r="${i + 2}">${txt(`A${i + 2}`, s, 2)}</row>`), `<row r="${L0}" ht="30" customHeight="1">${cols.map((c, i) => txt(`${letra(i)}${L0}`, c[0], 3)).join('')}</row>`,
    ...linhas.map((l, k) => `<row r="${L0 + 1 + k}">${cols.map((c, i) => cel(l[i], c, `${letra(i)}${L0 + 1 + k}`)).join('')}</row>`),
    ...(total.length && linhas.length ? [`<row r="${Lf + 1}">${cols.map((c, i) => (total.includes(i) ? `<c r="${letra(i)}${Lf + 1}" s="7"><f>SUBTOTAL(109,${letra(i)}${L0 + 1}:${letra(i)}${Lf})</f><v>${Math.round(linhas.reduce((s, l) => s + (Number(l[i]) || 0), 0) * 100) / 100}</v></c>` : txt(`${letra(i)}${Lf + 1}`, i === Math.min(...total) - 1 ? 'Total' : '', 8))).join('')}</row>`] : [])];
  const folha = `${cab}<worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="${L0}" topLeftCell="A${L0 + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData>${ls.join('')}</sheetData><autoFilter ref="A${L0}:${ult}${Math.max(Lf, L0)}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  const c0 = `FF${String(cor).replace('#', '').toUpperCase()}`, f = (x, sz, c, b) => `<font>${b ? '<b/>' : ''}<sz val="${sz}"/><color rgb="${c}"/><name val="Calibri"/></font>`, lado = l => `<${l} style="thin"><color rgb="FFE6DCCF"/></${l}>`, xf = (fo, fi, b, fmt, h, w) => `<xf numFmtId="${fmt}" fontId="${fo}" fillId="${fi}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="${w === 2 ? 'center' : 'top'}"${w ? ' wrapText="1"' : ''}/></xf>`;
  const estilos = `${cab}<styleSheet xmlns="${NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00;[Red]-#,##0.00"/></numFmts><fonts count="5">${f(0, 10, 'FF3A2E29')}${f(1, 16, c0, 1)}${f(2, 10, 'FF6B5E57')}${f(3, 10, 'FFFFFFFF', 1)}${f(4, 10, 'FF3A2E29', 1)}</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="${c0}"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF8F4EE"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${['left', 'right', 'top', 'bottom'].map(lado).join('')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9">${[xf(0, 0, 0, 0, 'left'), xf(1, 0, 0, 0, 'left'), xf(2, 0, 0, 0, 'left'), xf(3, 2, 1, 0, 'center', 2), xf(0, 0, 1, 0, 'left', 1), xf(0, 0, 1, 14, 'center'), xf(0, 0, 1, 164, 'right'), xf(4, 3, 1, 164, 'right'), xf(4, 3, 1, 0, 'right')].join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const tp = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return criarZip([
    { nome: '[Content_Types].xml', dados: `${cab}<Types xmlns="${PK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${tp}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${tp}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${tp}.styles+xml"/></Types>` },
    { nome: '_rels/.rels', dados: `${cab}<Relationships xmlns="${PK}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { nome: 'xl/workbook.xml', dados: `${cab}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets><sheet name="${xml(nome)}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">${xml(nomeR)}!$A$${L0}:$${ult}$${Math.max(Lf, L0)}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">${xml(nomeR)}!$${L0}:$${L0}</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
    { nome: 'xl/_rels/workbook.xml.rels', dados: `${cab}<Relationships xmlns="${PK}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>` },
    { nome: 'xl/worksheets/sheet1.xml', dados: folha }, { nome: 'xl/styles.xml', dados: estilos }], `${tp}.sheet`);
}
