// Gera o PDF do laudo direto no aparelho (pdfmake), no layout do Modelo v0.8.
// Tipos: recebimento de imóvel, de obra e de áreas comuns. Fontes embutidas: Carlito (texto) e Montserrat (títulos).
// Gera em duas passadas: a primeira descobre o total de folhas e as páginas da ART; a segunda sai com os números certos.
import { TIPOS_IMOVEL, CONDICOES, acharItem, gruposDoAmbiente, grupoDoItem, docsDe, pacote, ordenarEq } from './roteiro.js';
import { numerarNCs, ambientesOrdenados, nomeAmb, pavNome, plantas, plantaDoAmb, fotoLaudo } from './laudo.js';
import * as CAUT from './pdfcautelar.js';
import * as INSP from './pdfinspecao.js';
import * as INVE from './pdfinvestigacao.js';
import { datasVist, cabe } from './pdftec.js';
import * as cfg from './config.js';

const MM = 72 / 25.4;
const W = 595.28, H = 841.89;
const ML = 18 * MM, MT = 31 * MM, MB = 28 * MM;
const LARG = W - 2 * ML; // largura útil (174 mm)
const BASE = { terra: '#B15C34', bege: '#E3D5C1', bege2: '#D6C4AD', off: '#F8F4EE', graf: '#3A2E29', linha: '#E6DCCF', terraClaro: '#F5E6DC', cinza: '#7d716a', cinza2: '#9a8f88', texto2: '#5a504b', titulo: '#2b2522', nota: '#6b5f59' };
const C = { ...BASE };

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const extenso = d => { const x = new Date(d + 'T12:00'); return `${x.getDate()} de ${MESES[x.getMonth()]} de ${x.getFullYear()}`; };
const dataBR = d => d ? d.split('-').reverse().join('/') : '___/___/____';
const lista = arr => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} e ${arr.at(-1)}`;
const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const semPonto = s => String(s ?? '').trim().replace(/\.+$/, '');
const inicialMin = s => (/^[A-ZÀ-Ú][a-zà-ú]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const inicialMai = s => s.charAt(0).toUpperCase() + s.slice(1);
// "o zelador" vira "pelo zelador"; nome próprio fica "por Fulano"
const porQuem = s => { s = semPonto(s); const m = s.match(/^(o|a|os|as)\s+(.+)$/i); return m ? `pel${m[1].toLowerCase()} ${m[2]}` : `por ${s}`; };
const MOTIVO_TXT = { 'sem energia': 'ausência de energia elétrica', 'sem água': 'ausência de abastecimento de água', 'sem gás': 'fornecimento de gás não ligado', 'sem acesso': 'falta de acesso', 'exige ensaio específico': 'necessidade de ensaio específico', 'outro': 'outros motivos', 'sem resposta': 'não terem sido verificados em campo' };

// CPF 000.000.000-00 · CNPJ 00.000.000/0000-00
export function formatarDoc(s) {
  const d = String(s || '').replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return String(s || '').trim();
}

// ---------- textos que mudam com o tipo de laudo ----------
const PERFIS = {
  recebimento: {
    capa: 'Recebimento\nde Imóvel', nome: 'Laudo Técnico de Vistoria de Recebimento de Imóvel', curto: 'Vistoria de Recebimento de Imóvel',
    obj: 'a unidade', objDe: 'da unidade', execRot: 'Construtora', exec: 'a construtora', execA: 'à construtora', execPor: 'pela construtora', execDe: 'da construtora',
    base: 'o memorial descritivo', baseDe: 'do memorial descritivo', termo: 'termo de recebimento do imóvel',
    sub: ti => `Constatação das condições de entrega ${ti.sub} e da conformidade com o memorial descritivo`,
    situacao: 'Unidade nova, em fase de entrega pela construtora, ainda não ocupada',
    fimIdent: 'para constatar e documentar as condições de entrega da unidade antes do seu recebimento definitivo',
    apres2: 'A vistoria foi feita para constatar as condições de entrega da unidade e verificar o atendimento ao memorial descritivo, às normas técnicas aplicáveis e ao manual do proprietário, com base na ABNT NBR 13752:2024.',
    objetivo: 'verificar o atendimento aos requisitos e padrões estabelecidos no memorial descritivo, no manual do proprietário, nas normas técnicas aplicáveis e nos projetos do empreendimento',
  },
  obra: {
    capa: 'Recebimento\nde Obra', nome: 'Laudo Técnico de Vistoria de Recebimento de Obra', curto: 'Vistoria de Recebimento de Obra',
    obj: 'a obra', objDe: 'da obra', execRot: 'Empresa executora', exec: 'a empresa executora', execA: 'à empresa executora', execPor: 'pela empresa executora', execDe: 'da empresa executora',
    base: 'o contrato, o projeto e o memorial descritivo', baseDe: 'do contrato, do projeto e do memorial descritivo', termo: 'termo de recebimento da obra',
    sub: () => 'Constatação das condições de entrega da obra e da conformidade com o contrato e o projeto',
    situacao: 'Obra concluída, em fase de entrega pela empresa executora',
    fimIdent: 'para constatar e documentar as condições da obra executada antes do seu recebimento definitivo',
    apres2: 'A vistoria foi feita para constatar as condições de entrega da obra e verificar o atendimento ao contrato, ao projeto, ao memorial descritivo e às normas técnicas aplicáveis, com base na ABNT NBR 13752:2024.',
    objetivo: 'verificar o atendimento ao contrato de execução, ao projeto, ao memorial descritivo e às normas técnicas aplicáveis',
  },
  areas: {
    capa: 'Recebimento de\nÁreas Comuns', nome: 'Laudo Técnico de Vistoria de Recebimento de Áreas Comuns', curto: 'Vistoria de Recebimento de Áreas Comuns',
    obj: 'as áreas comuns', objDe: 'das áreas comuns', execRot: 'Construtora', exec: 'a construtora', execA: 'à construtora', execPor: 'pela construtora', execDe: 'da construtora',
    base: 'o memorial descritivo e os projetos', baseDe: 'do memorial descritivo e dos projetos', termo: 'termo de recebimento das áreas comuns',
    sub: () => 'Constatação das condições de entrega das áreas comuns e da conformidade com o memorial descritivo',
    situacao: 'Edificação nova, com as áreas comuns em fase de entrega ao condomínio',
    fimIdent: 'para constatar e documentar as condições de entrega das áreas comuns antes do seu recebimento pelo condomínio',
    apres2: 'A vistoria foi feita para constatar as condições de entrega das áreas comuns e verificar o atendimento ao memorial descritivo, aos projetos, às normas técnicas aplicáveis e ao manual das áreas comuns, com base na ABNT NBR 13752:2024.',
    objetivo: 'verificar o atendimento aos requisitos e padrões estabelecidos no memorial descritivo, nos projetos, no manual das áreas comuns e nas normas técnicas aplicáveis',
  },
};

// ---------- carregamento (uma vez por sessão) ----------
let base = null;
function carregar() {
  if (base) return base;
  base = (async () => {
    if (!window.pdfMake) await new Promise((ok, erro) => {
      const s = document.createElement('script'); s.src = 'vendor/pdfmake.min.js';
      s.onload = ok; s.onerror = () => erro(new Error('não foi possível carregar o gerador de PDF'));
      document.head.appendChild(s);
    });
    const arqs = ['Carlito-Regular.ttf', 'Carlito-Bold.ttf', 'Carlito-Italic.ttf', 'Carlito-BoldItalic.ttf', 'Montserrat_400Regular.ttf', 'Montserrat_600SemiBold.ttf', 'Montserrat_700Bold.ttf'];
    const vfs = {}, bruto = {};
    await Promise.all(arqs.map(async a => {
      const r = await fetch(`assets/${a}`); if (!r.ok) throw new Error(`fonte ${a} não encontrada`);
      bruto[a] = await r.arrayBuffer(); vfs[a] = b64(bruto[a]);
    }));
    // a mesma fonte no navegador, para medir o texto (pontilhado do sumário)
    const ff = [new FontFace('CarlitoPDF', bruto['Carlito-Regular.ttf'], { weight: '400' }), new FontFace('CarlitoPDF', bruto['Carlito-Bold.ttf'], { weight: '700' })];
    await Promise.all(ff.map(f => f.load())); ff.forEach(f => document.fonts.add(f));
    const svg = async n => (await (await fetch(`assets/${n}.svg`)).text()).replace(/<metadata>[\s\S]*?<\/metadata>/, '').replace(/\s+xmlns:c2pa="[^"]*"/, '');
    return { vfs, logo: await svg('fmm-logo-completo-terracota'), simbolo: await svg('fmm-logo-simbolo-terracota') };
  })();
  base.catch(() => { base = null; });
  return base;
}
function b64(buf) {
  const b = new Uint8Array(buf); let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
const regua = document.createElement('canvas').getContext('2d');
const largura = (t, bold, size) => { regua.font = `${bold ? 700 : 400} ${size}px CarlitoPDF`; return regua.measureText(t).width; };

const FONTES = {
  Carlito: { normal: 'Carlito-Regular.ttf', bold: 'Carlito-Bold.ttf', italics: 'Carlito-Italic.ttf', bolditalics: 'Carlito-BoldItalic.ttf' },
  Mont: { normal: 'Montserrat_400Regular.ttf', bold: 'Montserrat_700Bold.ttf', italics: 'Montserrat_600SemiBold.ttf', bolditalics: 'Montserrat_700Bold.ttf' },
};
const ondaCapa = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 31"><path fill="${C.bege}" d="M0,15.5 C55,12.6 120,16.8 210,9.6 L210,31 L0,31 Z"/><path fill="${C.terra}" d="M0,9.6 C55,6.4 120,10.8 210,3.4 L210,7.4 C120,14.6 55,10.2 0,13.6 Z"/></svg>`;
const onda = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 595.28 68.03"><path fill="${C.bege}" d="M0,27.21 C158.74,13.61 337.32,38.55 595.28,11.34 L595.28,68.03 L0,68.03 Z"/></svg>`;

function hexRgb(h) { const x = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)); }
function misturar(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function aplicarCores(cor, cor2) {
  Object.assign(C, BASE);
  if (/^#[0-9a-f]{6}$/i.test(cor || '')) Object.assign(C, { terra: cor, terraClaro: misturar(cor, '#ffffff', 0.86) });
  if (/^#[0-9a-f]{6}$/i.test(cor2 || '')) Object.assign(C, { bege: cor2, bege2: misturar(cor2, '#000000', 0.06) });
}

// ---------- imagens ----------
async function jpeg(blob, max = 1400, q = 0.8) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(bmp, 0, 0, cv.width, cv.height);
  return { url: cv.toDataURL('image/jpeg', q), w: cv.width, h: cv.height };
}
// PNG com transparência (logo, assinatura); alfa < 1 gera a marca d'água
async function png(blob, max = 1200, alfa = 1) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const g = cv.getContext('2d'); g.globalAlpha = alfa; g.drawImage(bmp, 0, 0, cv.width, cv.height);
  return { url: cv.toDataURL('image/png'), w: cv.width, h: cv.height };
}
// parte desenhada da imagem do croqui, em pixels: o que não é branco (a imagem salva não leva o quadriculado)
function areaDesenhada(bmp) {
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
  const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height);
  const { data, width: w, height: h } = g.getImageData(0, 0, cv.width, cv.height); let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (data[i] < 244 || data[i + 1] < 244 || data[i + 2] < 244) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [(x0 - 1) / k, (y0 - 1) / k, (x1 + 2) / k, (y1 + 2) / k];
}
// recorta = tira os vazios em volta do desenho (e das marcações), para ele ocupar a folha
async function croqui(blob, pinos, recorta = false) {
  const bmp = await createImageBitmap(blob), W0 = bmp.width, H0 = bmp.height, a = recorta && areaDesenhada(bmp); let rx = 0, ry = 0, rw = W0, rh = H0;
  if (a) {
    pinos.forEach(p => { a[0] = Math.min(a[0], p.x * W0); a[1] = Math.min(a[1], p.y * H0); a[2] = Math.max(a[2], p.x * W0); a[3] = Math.max(a[3], p.y * H0); });
    const mg = Math.max(a[2] - a[0], a[3] - a[1]) * 0.03 + 4; rx = Math.max(0, Math.floor(a[0] - mg)); ry = Math.max(0, Math.floor(a[1] - mg)); rw = Math.min(W0, Math.ceil(a[2] + mg)) - rx; rh = Math.min(H0, Math.ceil(a[3] + mg)) - ry;
  }
  const k = Math.min(1, 2200 / Math.max(rw, rh));
  const cv = document.createElement('canvas'); cv.width = Math.round(rw * k); cv.height = Math.round(rh * k);
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(bmp, rx, ry, rw, rh, 0, 0, cv.width, cv.height);
  const r = Math.max(13, Math.round(Math.max(cv.width, cv.height) * 0.021));
  for (const p of pinos) {
    const m = r * 1.2, x = Math.min(cv.width - m, Math.max(m, (p.x * W0 - rx) * k)), y = Math.min(cv.height - m, Math.max(m, (p.y * H0 - ry) * k));
    g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fillStyle = C.terra; g.fill();
    g.lineWidth = Math.max(2, r * 0.18); g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.05)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(p.t, x, y + r * 0.05);
  }
  return { url: cv.toDataURL('image/jpeg', 0.88), w: cv.width, h: cv.height };
}

// ---------- blocos de layout ----------
const NH1 = t => (typeof t !== "string" || !/\w[-/]\w/.test(t) ? [t] : t.split(/(\S*\w[-/]\w\S* ?)/).filter(Boolean).map(s => (/\w[-/]\w/.test(s) ? { text: s, noWrap: true } : s)));
const NH = t => (Array.isArray(t) ? t.flatMap(NH1) : typeof t === "string" && /\w[-/]\w/.test(t) ? NH1(t) : t);
const fid = fotoLaudo; // foto anotada, senão enquadrada, senão a original (que fica guardada em f.id)
const T = (text, o = {}) => ({ text, ...o });
const p = (text, o = {}) => ({ text: NH(text), style: 'p', ...o });
const h2 = (text, id) => ({ stack: [{ text, style: 'h2', id }, { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LARG, y2: 0, lineWidth: 0.6, lineColor: C.linha }], margin: [0, 2, 0, 8] }], headlineLevel: 1, margin: [0, 8, 0, 0] });
const h3 = (text, id, solto = true) => ({ text, style: 'h3', id, ...(solto ? { headlineLevel: 2 } : {}) }); // dentro de bloco inquebrável: solto = false
const ul = itens => ({ ul: itens.map(t => ({ text: NH(t), margin: [0, 0, 0, 2.6] })), markerColor: C.terra, margin: [5, 0, 0, 5], alignment: 'justify' });
const nota = text => ({ text, style: 'nota' });
const th = (t, o = {}) => ({ text: t.toUpperCase(), style: 'th', ...o });
const tabela = (widths, body, o = {}) => ({ table: { headerRows: o.semCab ? 0 : 1, widths, body, dontBreakRows: true }, layout: 'fmm', margin: [0, 1, 0, 7], ...o.extra });
const kv = linhas => ({ table: { widths: [42 * MM, '*'], body: linhas.map(([k, v]) => [{ text: k.toUpperCase(), style: 'kvk', margin: [0, 1.5, 0, 0] }, { text: v }]), dontBreakRows: true }, layout: 'fmmkv', margin: [0, 1, 0, 7] });
// cartão com um número em destaque
const card = (val, rot, destaque) => ({ width: '*', table: { widths: ['*'], body: [[{ stack: [{ text: String(val), font: 'Mont', bold: true, fontSize: 18, color: destaque ? C.terra : C.graf, alignment: 'center', lineHeight: 1 }, { text: rot, fontSize: 8.3, color: C.nota, alignment: 'center', margin: [0, 2, 0, 0] }] }]] },
  layout: { hLineWidth: i => (i === 0 ? 3.7 : 0.6), vLineWidth: () => 0.6, hLineColor: i => (i === 0 ? (destaque ? C.terra : C.bege2) : C.linha), vLineColor: () => C.linha, paddingTop: () => 7, paddingBottom: () => 7, paddingLeft: () => 3, paddingRight: () => 3 } });

let ROT = null; // nomes dos status que mudam com o tipo de laudo (cautelar, inspeção predial e investigação)
const ROT_CAUT = { c: 'SEM ANOMALIA', nc: 'COM ANOMALIA', na: 'NÃO VERIFICADO' };
const TAGS = () => ({ c: [ROT?.c || 'CONFORME', C.graf, null, C.bege2], nc: [ROT?.nc || 'NÃO CONFORME', '#fff', C.terra, C.terra], na: [ROT?.na || 'NÃO AVALIADO', C.graf, C.bege, C.bege], in: [ROT?.in || 'INEXISTENTE', C.cinza2, null, '#c8bdb5'],
  p1: ['PRIORIDADE 1', '#fff', '#A32A1E', '#A32A1E'], p2: ['PRIORIDADE 2', '#fff', C.terra, C.terra], p3: ['PRIORIDADE 3', '#fff', '#6E5F56', '#6E5F56'], p1c: ['P1', '#fff', '#A32A1E', '#A32A1E'], p2c: ['P2', '#fff', C.terra, C.terra], p3c: ['P3', '#fff', '#6E5F56', '#6E5F56'],
  at: ['ATENDE', C.graf, null, C.bege2], nat: ['NÃO ATENDE', '#fff', C.terra, C.terra], nap: ['NÃO SE APLICA', C.cinza2, null, '#c8bdb5'], reg: ['REGULAR', C.graf, null, C.bege2], irr: ['IRREGULAR', '#fff', C.terra, C.terra],
  dr: ['RECEBIDO', C.graf, null, C.bege2], dv: ['VENCIDO', '#fff', C.terra, C.terra], dn: ['NÃO APRESENTADO', '#fff', C.terra, C.terra], dx: ['NÃO EXISTE', C.graf, C.bege, C.bege], si: ['INSPECIONADO', C.graf, null, C.bege2], sn: ['NÃO INSPECIONADO', C.graf, C.bege, C.bege], sx: ['INEXISTENTE', C.cinza2, null, '#c8bdb5'],
  hc: ['CONFIRMADA', '#fff', C.graf, C.graf], hp: ['PROVÁVEL', '#fff', C.terra, C.terra], ha: ['EM ABERTO', C.graf, C.bege, C.bege], hd: ['DESCARTADA', C.cinza2, null, '#c8bdb5'], seg: ['SEGURANÇA', '#fff', C.graf, C.graf], uso: ['USO', C.terra, null, C.terra],
  rc: ['CORRIGIDA', '#fff', '#3f7a4a', '#3f7a4a'], rp: ['PARCIAL', C.graf, '#F2D08A', '#E2B85A'], rn: ['NÃO CORRIGIDA', '#fff', C.terra, C.terra], rx: ['A VERIFICAR', C.graf, C.bege, C.bege], nova: ['NOVA', '#fff', C.graf, C.graf] });
function tag(k) {
  const [t, cor, fundo, borda] = TAGS()[k];
  return { table: { body: [[{ text: t, font: 'Mont', bold: true, fontSize: 6.3, color: cor, fillColor: fundo, characterSpacing: 0.4, noWrap: true, lineHeight: 1 }]] },
    layout: { hLineWidth: () => 0.7, vLineWidth: () => 0.7, hLineColor: () => borda, vLineColor: () => borda, paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 2.2, paddingBottom: () => 1.2 } };
}
const centro = nos => ({ columns: [{ width: '*', text: '' }, ...nos.map(n => ({ width: 'auto', stack: [n] })), { width: '*', text: '' }], columnGap: 3 });
// Alinhamento vertical em células de tabela (o pdfmake não tem): estima as linhas de texto e empurra cada conteúdo para o meio da linha
const LHT = 10.5 * 1.12, HTAG = 11.4;
const nLin = (t, larg, bold = false) => Math.max(1, Math.ceil(largura(String(t ?? ''), bold, 10.5) / Math.max(10, larg) * 1.06));
const vc = (cel, hCel, hLinha) => (hLinha > hCel + 1 ? { stack: [cel], margin: [0, (hLinha - hCel) / 2, 0, 0] } : cel);
const hCel = (c, w) => (c && c.columns ? HTAG : typeof c === 'string' ? nLin(c, w - 14) * LHT : c && typeof c.text === 'string' ? nLin(c.text, w - 14, c.bold) * LHT : LHT);
const rowV = (ws, cells) => { const hs = cells.map((c, i) => hCel(c, ws[i])), H = Math.max(...hs); return cells.map((c, i) => vc(c, hs[i], H)); };
const WS3 = [(LARG - 34 * MM) / 2, 34 * MM, (LARG - 34 * MM) / 2], WSD = [(LARG - 44 * MM) / 2, 22 * MM, 22 * MM, (LARG - 44 * MM) / 2], WSL = [40 * MM, LARG - 40 * MM];

const LAYOUTS = {
  fmm: {
    hLineWidth: () => 0.6, vLineWidth: () => 0.6,
    hLineColor: (i, node) => (node.table.headerRows && i <= 1 ? C.terra : C.linha),
    vLineColor: (i, node, row) => (node.table.headerRows && row === 0 ? C.terra : C.linha),
    fillColor: () => null,
    paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 4.2, paddingBottom: () => 3.6,
  },
  fmmkv: {
    hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha,
    fillColor: (row, node, col) => (col === 0 ? C.off : null),
    paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 4.2, paddingBottom: () => 3.6,
  },
};

// Foto numa caixa de tamanho fixo: a imagem fica centrada e a legenda sempre na mesma altura, centrada embaixo
function figura(img, [bw, bh], legenda) {
  const s = Math.min(bw / img.w, bh / img.h), rw = img.w * s, rh = img.h * s, sobra = bh - rh;
  return { stack: [{ image: img.url, width: rw, height: rh, alignment: 'center', margin: [0, sobra / 2, 0, sobra / 2] }, legenda ? { text: legenda, style: 'leg', alignment: 'center' } : ''], unbreakable: true, margin: [0, 0, 0, 7] };
}
function grade(figs, porLinha, larg = LARG) {
  const linhas = [], G = 4 * MM, colW = (larg - (porLinha - 1) * G) / porLinha, vazio = { width: '*', text: '' };
  for (let i = 0; i < figs.length; i += porLinha) {
    const par = figs.slice(i, i + porLinha);
    // última linha incompleta: as fotos ficam centralizadas na página
    const cols = par.length < porLinha ? [vazio, ...par.map(f => ({ width: colW, stack: [f] })), vazio] : par.map(f => ({ width: '*', stack: [f] }));
    linhas.push({ columns: cols, columnGap: G, unbreakable: true });
  }
  return linhas;
}
// Blocos de imagens na largura útil. fotos: [{ im, leg }]. lay: par, tres, grade, destaque, termo (pares visível + térmica com a mesma altura), faixa (panorâmica)
function blocoFotos(fotos, lay, larg = LARG) {
  if (!fotos.length) return [];
  const G = 4 * MM, fig = (f, caixa) => figura(f.im, caixa, f.leg);
  if (lay === 'auto') lay = fotos.length === 1 ? 'uma' : fotos.length === 2 ? 'par' : fotos.length === 3 ? 'tres' : 'grade';
  if (lay === 'uma') return [{ columns: [{ width: '*', text: '' }, { width: larg * 0.72, stack: [fig(fotos[0], [larg * 0.72, 92 * MM])] }, { width: '*', text: '' }], unbreakable: true }];
  if (lay === 'tres') return grade(fotos.map(f => fig(f, [(larg - 2 * G) / 3, 41 * MM])), 3, larg);
  if (lay === 'grade') return grade(fotos.map(f => fig(f, [(larg - G) / 2, 56 * MM])), 2, larg);
  if (lay === 'faixa') return fotos.map(f => fig(f, [larg, 52 * MM]));
  if (lay === 'destaque') {
    const [a, b, c, ...resto] = fotos, wg = (larg - G) * 0.64, wp = larg - G - wg;
    const lado = [b, c].filter(Boolean).map(f => fig(f, [wp, 37 * MM]));
    return [{ columns: [{ width: wg, stack: [fig(a, [wg, 82 * MM])] }, { width: '*', stack: lado }], columnGap: G, unbreakable: true }, ...(resto.length ? blocoFotos(resto, 'tres', larg) : [])];
  }
  if (lay === 'termo') {
    const out = [];
    for (let i = 0; i < fotos.length; i += 2) {
      const par = fotos.slice(i, i + 2);
      if (par.length < 2) { out.push(fig(par[0], [larg / 2, 70 * MM])); break; }
      const ra = par[0].im.w / par[0].im.h, rb = par[1].im.w / par[1].im.h;
      const h = Math.min(72 * MM, (larg - 3 * G) / (ra + rb));
      const cols = par.map((f, j) => ({ width: h * (j ? rb : ra), stack: [{ image: f.im.url, width: h * (j ? rb : ra), height: h }, { text: f.leg || (j ? 'Imagem termográfica' : 'Imagem visível'), style: 'leg', alignment: 'center' }] }));
      out.push({ columns: [{ width: '*', text: '' }, ...cols, { width: '*', text: '' }], columnGap: G / 2, unbreakable: true, margin: [0, 0, 0, 7] });
    }
    return out;
  }
  return grade(fotos.map(f => fig(f, [(larg - G) / 2, 60 * MM])), 2, larg); // par (e padrão)
}

const ESTILOS = () => ({
  p: { alignment: 'justify', margin: [0, 0, 0, 5.5] },
  h2: { font: 'Mont', bold: true, fontSize: 13, color: C.terra },
  h3: { font: 'Mont', italics: true, fontSize: 9.8, color: C.terra, margin: [0, 7, 0, 4] },
  th: { font: 'Mont', bold: true, fontSize: 7.2, color: '#fff', fillColor: C.terra, characterSpacing: 0.9 },
  kvk: { font: 'Mont', italics: true, fontSize: 7.2, color: C.cinza, characterSpacing: 0.8 },
  lbl: { font: 'Mont', bold: true, fontSize: 7.6, color: C.terra, characterSpacing: 0.6 },
  leg: { fontSize: 7.8, color: C.nota, margin: [0, 2, 0, 0], lineHeight: 1.05 },
  nota: { fontSize: 8.8, color: C.nota },
  tocT: { font: 'Mont', bold: true, fontSize: 15, color: C.terra, alignment: 'center', characterSpacing: 2, margin: [0, 2 * MM, 0, 8 * MM] },
});
// ---------- o laudo ----------
// so: id de uma NC para gerar só a ficha dela (prévia na tela)
export async function gerarPDF(v, { lerFoto, etapa = () => {}, so = null, previa = false }) {
  v = { pacotes: [], pavs: [], historico: [], ...v }; // vistorias de versões anteriores
  if (previa) { v.assinatura = null; if (v.artAss) v.artAss = { ...v.artAss, on: false }; }   // prévia: sem nenhuma assinatura de quem responde pelo laudo
  etapa('Carregando fontes e modelo…');
  const rec = await carregar();
  const E = cfg.ler();
  aplicarCores(E.cor, E.cor2);
  const caut = v.tipoLaudo === 'cautelar', via = caut && v.cautelar?.objeto === 'viario';
  const TEC = v.tipoLaudo === 'inspecao' ? INSP : v.tipoLaudo === 'patologia' ? INVE : null;   // inspeção predial ou investigação: capítulos próprios
  const P = TEC ? TEC.PERFIL : caut ? CAUT.PERFIS[via ? 'viario' : 'edificacao'] : (PERFIS[v.tipoLaudo] || PERFIS.recebimento);
  ROT = TEC ? P.rotulos : caut ? ROT_CAUT : null;
  const nums = numerarNCs(v);
  const ncsOrd = [...v.ncs].sort((a, b) => nums[a.id].localeCompare(nums[b.id]));
  const ordem = ambientesOrdenados(v);
  const ambs = ordem.filter(a => a.tipo !== 'G');          // ambientes e pacotes, na ordem do percurso
  const ambsU = ambs.filter(a => a.tipo !== 'P');          // só os ambientes (sem os pacotes)
  const pacs = ambs.filter(a => a.tipo === 'P');
  const c = v.cliente, im = v.imovel, vi = v.vistoria, r = v.responsavel, op = v.opcionais || {};
  const ti = TIPOS_IMOVEL.find(t => t.id === im.tipo) || TIPOS_IMOVEL[0];
  const fem = /engenheira|arquiteta|tecnóloga|técnica/i.test(r.titulo || '');
  const respTxt = `${r.titulo} ${r.nome}`;
  // Responsável técnico da empresa (fixo, tela Empresa) × quem fez a vistoria e o laudo (r), que pode ser outro profissional da equipe
  const rt = E.resp, femRT = /engenheira|arquiteta|tecnóloga|técnica/i.test(rt.titulo || ''), rtTxt = `${rt.titulo} ${rt.nome}`;
  const difRT = !!(r.nome && rt.nome && r.nome.trim() !== rt.nome.trim());
  const autorEng = E.engenheiros.find(e => e.id === r.engId) || E.engenheiros.find(e => e.nome === r.nome);
  const soAut = difRT && !!autorEng?.assinaSozinho;   // assina sozinho(a): sai só a assinatura de quem elaborou
  const contato = [E.nome, E.site, E.telefone].filter(Boolean).join(' · ');
  const rev = v.revisao !== 'R00', RV = v.revistoria || {};
  const nomeA = a => nomeAmb(v, a);
  const tituloAmb = a => (a?.tipo === 'P' ? `Pacote ${a.pac} · ${a.nome}` : a ? nomeA(a) : '');

  // identidade visual
  etapa('Preparando a identidade visual…');
  let logo, marca;
  const blobLogo = E.logoId ? await lerFoto(E.logoId) : null;
  if (blobLogo) { const l = await png(blobLogo, 900); logo = { image: l.url, w: l.w, h: l.h }; const mk = await png(blobLogo, 900, 0.06); marca = { image: mk.url, w: mk.w, h: mk.h }; }
  else {
    const svgL = rec.logo.replace(/#B15C34/gi, C.terra);
    logo = { svg: svgL, w: 1, h: 0.62 };
    marca = { svg: rec.simbolo.replace(/fill="#B15C34"/gi, `fill="${C.terra}" fill-opacity="0.06"`), w: 1, h: 0.62 };
  }
  const logoNo = (larg, alt) => (logo.svg ? { svg: logo.svg, width: larg } : { image: logo.image, fit: [larg, alt] });

  // fotos
  etapa('Preparando as fotos…');
  const img = {};
  const ncsFotos = so ? ncsOrd.filter(n => n.id === so) : ncsOrd;
  const eqs = so ? [] : ordenarEq((v.equipamentos || []).map(id => cfg.equipamento(id)).filter(Boolean));
  const idsArt = op.art && !so ? (v.artFotos || []).map(f => f.id) : [];
  const ids = [...ncsFotos.flatMap(n => [...n.fotos.map(fid), ...(rev ? (n.rev?.fotos || []).map(fid) : [])]),
    ...(so ? [] : [...ambs.map(a => a.fotoGeral).filter(Boolean), ...(op.fotosImovel ? (v.fotosImovel || []).map(fid) : []), ...(TEC === INVE ? (v.invest?.ens || []).flatMap(e => (e.fotos || []).map(fid)) : [])])];
  const total = ids.length + idsArt.length + eqs.filter(e => e.fotoId).length;
  let k = 0;
  for (const id of ids) { etapa(`Preparando as fotos… ${++k} de ${total}`); const b = await lerFoto(id); if (b) img[id] = await jpeg(b); }
  for (const id of idsArt) { etapa(`Preparando as fotos… ${++k} de ${total}`); const b = await lerFoto(id); if (b) img[id] = await jpeg(b, 2339, 0.86); }
  for (const e of eqs) if (e.fotoId) { etapa(`Preparando as fotos… ${++k} de ${total}`); const b = await lerFoto(e.fotoId); if (b) img[e.fotoId] = await jpeg(b, 500, 0.8); }
  // croquis: a planta geral e a de cada pavimento, cada uma com os pinos das NCs dos seus ambientes
  const croquis = [];
  if (op.croqui && !so) for (const pq of plantas(v)) {
    const b = await lerFoto(pq.planta.id); if (!b) continue;
    const daqui = ncsOrd.filter(n => { const a = v.ambientes.find(x => x.id === n.ambId); return a && plantaDoAmb(v, a) === pq.planta; });
    const bMed = pq.planta.idMed ? await lerFoto(pq.planta.idMed) : null;
    croquis.push({ ...pq, ncs: daqui, img: await croqui(b, daqui.filter(n => n.croqui).map(n => ({ ...n.croqui, t: nums[n.id].slice(3) })), !!pq.planta.desenho), imgMed: bMed ? await croqui(bMed, [], true) : null });
  }
  let assin = null, assOc = null, assRT = null;
  if (v.assinatura?.id && !so) { const b = await lerFoto(v.assinatura.id); if (b) assin = await png(b, 1400); }
  const engRT = E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0];
  if (difRT && !soAut && engRT?.assinaturaId && !so && !previa) { const b = await lerFoto(engRT.assinaturaId); if (b) assRT = await png(b, 1400); }
  const mAss = v.assinatura?.meta || null, mRT = engRT?.assinaturaMeta || null, mOc = v.cautelar?.assOcupante?.meta || null;
  let assArt = null, mArt = null;   // assinatura do RT na última página da ART (opcional, quando a ART enviada não está assinada)
  if (op.art && v.artAss?.on && !so) { const idA = engRT?.assinaturaId || v.assinatura?.id; mArt = engRT?.assinaturaId ? engRT.assinaturaMeta : v.assinatura?.meta; if (idA) { const b = await lerFoto(idA); if (b) assArt = await png(b, 1400); } }
  if (caut && v.cautelar?.assOcupante?.id && !so) { const b = await lerFoto(v.cautelar.assOcupante.id); if (b) assOc = await png(b, 1400); }

  const fotosImovel = op.fotosImovel ? (v.fotosImovel || []).filter(f => img[fid(f)]) : [];
  const fotosAmb = ambsU.filter(a => img[a.fotoGeral]);
  const nr = s => { const x = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(x) && x > 0 ? x : null; };
  const medidos = op.areas && !caut && !TEC ? ambsU.filter(a => 'SMCV'.includes(a.tipo)).map(a => ({ a, ar: nr(a.med?.ar), l: nr(a.med?.l), c: nr(a.med?.c), pd: nr(a.med?.pd), lp: nr(a.med?.lp), cp: nr(a.med?.cp), ex: (a.med?.extra || []).map(p => ({ l: nr(p.l), c: nr(p.c) })).filter(p => p.l && p.c) })).filter(x => (x.l && x.c) || x.ar) : [];
  const areaDe = x => x.ar ?? ((x.l || 0) * (x.c || 0) + x.ex.reduce((t, p) => t + p.l * p.c, 0));
  const areaTot = medidos.reduce((s, x) => s + areaDe(x), 0);
  const artPags = op.art ? (v.artFotos || []).filter(f => img[f.id]) : [];
  const temOc = caut && !!(v.cautelar?.ocupante || assOc);
  const temA = !!op.art, temCq = croquis.length > 0, temB = croquis.some(q => q.imgMed), temC = false, temD = temOc;
  const anexos = [temA && 'A – ART', temB && 'B – Croqui de medidas', temC && 'C – Fotos gerais', temD && 'D – Termo de acompanhamento'].filter(Boolean);
  const nFotos = ids.filter(id => img[id]).length;

  // contagens
  let nItens = 0, nC = 0, nNA = 0, nIN = 0;
  const naMotivos = new Set(), ensaio = [];
  for (const a of v.ambientes) for (const g of gruposDoAmbiente(a, v)) for (const i of g.itens) {
    nItens++; const s = a.itens[i.id] || {};
    if (s.s === 'C') nC++; else if (s.s === 'IN') nIN++;
    else if (s.s === 'NA' || !s.s) { nNA++; naMotivos.add(MOTIVO_TXT[(s.motivo || 'sem resposta').toLowerCase()] || s.motivo?.toLowerCase()); if (/ensaio/i.test(s.motivo || '')) ensaio.push(`${inicialMin(i.o.split(/[:(]/)[0].trim())} (${a.tipo === 'G' || a.tipo === 'P' ? a.nome.toLowerCase() : nomeA(a)})`); }
  }
  const nNC = v.ncs.length;
  const seg = ncsOrd.filter(n => n.destaque === 'seg').map(n => nums[n.id]);
  const uso = ncsOrd.filter(n => n.destaque === 'uso').map(n => nums[n.id]);
  const porSistema = {};
  for (const n of v.ncs) { const g = grupoDoItem(n.itemId); if (g) porSistema[g.nome] = (porSistema[g.nome] || 0) + 1; }
  const top = Object.entries(porSistema).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, q]) => `${s.toLowerCase()} (${q})`);
  const docs = docsDe(v);
  const sistemas = [...new Set(v.ambientes.filter(a => a.tipo !== 'P').flatMap(a => gruposDoAmbiente(a, v).filter(g => g.id !== 'geral' && (vi.gas || g.id !== 'gas')).map(g => g.nome.toLowerCase())))];
  const pacNomes = v.pacotes.map(pacote).filter(Boolean);
  const ncsPorAmb = ordem.map(a => ({ a, ncs: ncsOrd.filter(n => n.ambId === a.id) })).filter(x => x.ncs.length);
  const cidade = (im.cidade || E.cidade || '').split('/')[0].trim();
  const execNome = semPonto(im.construtora);
  // revistoria: resultado de cada NC do laudo anterior
  const ncsAnt = ncsOrd.filter(n => !n.novaRev), ncsNovas = ncsOrd.filter(n => n.novaRev);
  const RS = { c: 'Corrigida', p: 'Parcialmente corrigida', n: 'Não corrigida' };
  const rc = ncsAnt.filter(n => n.rev?.s === 'c'), rp = ncsAnt.filter(n => n.rev?.s === 'p'), rn = ncsAnt.filter(n => n.rev?.s === 'n'), rx = ncsAnt.filter(n => !n.rev?.s);
  const pend = [...rp, ...rn, ...rx, ...ncsNovas];
  const revAnt = v.historico?.at(-1);

  // contratante: tratamento, gênero, documento
  const trat = c.tratamento || 'Sr.';
  const cFem = trat === 'Sra.' || trat === 'Empresa';
  const nomeC = (c.nome || '').trim();
  const quem = trat === 'Empresa' ? `A empresa ${nomeC || '__________'}` : trat === 'Condomínio' ? `O ${nomeC || 'condomínio __________'}` : `${cFem ? 'A' : 'O'} ${trat} ${nomeC || '__________'}`;
  const docC = formatarDoc(c.cpf), tipoDoc = docC.replace(/\D/g, '').length === 14 ? 'CNPJ' : 'CPF';
  const cond = CONDICOES.find(x => x.id === c.condicao) || CONDICOES[0];
  const condTxt = cFem ? cond.f : cond.m;
  const local = [im.endereco, im.unidade, im.cidade].filter(Boolean).map(s => s.trim()).join(', ');

  // ===== monta o documento (chamado nas duas passadas) =====
  function montar(info) {
    const ct = [];
    const folhas = info.total ? String(info.total) : '00';
    // dados e peças de layout para os módulos da cautelar, da inspeção e da investigação (o resto entra mais abaixo)
    const X = { v, P, im, vi, ti, via, caut, local, fotosImovel, temCq, ncsPorAmb, nomeA, nomeC, trat, condTxt, dataBR, semPonto, inicialMin, inicialMai, porQuem, lista, pl, C, MM, LARG, T, p, ul, h3, th, tabela, kv, tag, centro, rowV, card, nums, ncsOrd };

    // ===== CAPA =====
    ct.push(
      { ...logoNo(40 * MM, 24 * MM), absolutePosition: { x: 19 * MM, y: 9 * MM } },
      { absolutePosition: { x: 19 * MM, y: 16.5 * MM }, columns: [{ width: '*', text: '' }, { width: 'auto', margin: [0, 0, 1 * MM, 0], stack: [
        { text: `LAUDO Nº ${v.numero}`, font: 'Mont', bold: true, fontSize: 8.6, color: C.terra, characterSpacing: 0.3, alignment: 'right' },
        { text: `REVISÃO ${v.revisao}`, font: 'Mont', italics: true, fontSize: 6.8, color: C.cinza2, characterSpacing: 1, alignment: 'right', margin: [0, 3, 0, 0] }] }] },
      { absolutePosition: { x: 19 * MM, y: 52 * MM }, stack: [
        { text: P.sobre || 'LAUDO TÉCNICO DE VISTORIA DE', font: 'Mont', bold: true, fontSize: 10.5, color: C.terra, characterSpacing: 0.2 },
        { text: P.capa, font: 'Mont', bold: true, fontSize: 46, lineHeight: 0.98, color: C.titulo, margin: [0, 4, 0, 0] },
        { canvas: [{ type: 'rect', x: 0, y: 0, w: 15 * MM, h: 1.1 * MM, color: C.terra }], margin: [-2.5 * MM, 4 * MM, 0, 4 * MM] },
        { text: P.sub(ti), font: 'Mont', fontSize: 13, color: C.texto2, lineHeight: 1.2, margin: [0, 0, 40 * MM, 0] }] },
      { absolutePosition: { x: 19 * MM, y: 197 * MM }, stack: TEC ? (k => [
        { text: k.rot, style: 'lbl' }, { text: k.nome, font: 'Mont', bold: true, fontSize: k.nome.length > 44 ? 15 : 19, color: C.titulo, margin: [0, 1, 20 * MM, 0] },
        { text: k.linhas.filter(Boolean).join(' · '), font: 'Mont', fontSize: 10, color: C.texto2, margin: [0, 3, 20 * MM, 0] }])(TEC.capa(X)) : caut ? [
        { text: via ? 'VIA PÚBLICA VISTORIADA' : 'IMÓVEL VISTORIADO', style: 'lbl' },
        { text: [im.endereco, !via && im.unidade].filter(Boolean).join(', ') || '—', font: 'Mont', bold: true, fontSize: 19, color: C.titulo, margin: [0, 1, 0, 0] },
        { text: [im.cidade, nomeC && `Contratante: ${nomeC}`].filter(Boolean).join(' · '), font: 'Mont', fontSize: 10, color: C.texto2, margin: [0, 3, 0, 0] }] : [
        { text: 'CONTRATANTE', style: 'lbl' },
        { text: nomeC || '—', font: 'Mont', bold: true, fontSize: 23, color: C.titulo, margin: [0, 1, 0, 0] },
        { text: [im.empreendimento, im.unidade, [im.endereco, im.cidade].filter(Boolean).join(' – ')].filter(Boolean).join(' · '), font: 'Mont', fontSize: 10, color: C.texto2, margin: [0, 3, 0, 0] }] },
      { absolutePosition: { x: 19 * MM, y: 234 * MM }, columns: [
        { width: (cidade.length > 8 ? 99 : 111) * MM, stack: [{ text: femRT ? 'RESPONSÁVEL TÉCNICA' : 'RESPONSÁVEL TÉCNICO', style: 'lbl', fontSize: 7, margin: [0, 0, 0, 3] }, { text: `${rtTxt}\n${rt.crea}`, font: 'Mont', fontSize: 9.6, lineHeight: 1.3 },
          ...(difRT ? [{ text: 'ELABORADO POR', style: 'lbl', fontSize: 7, margin: [0, 5, 0, 3] }, { text: `${respTxt}\n${r.crea}`, font: 'Mont', fontSize: 9.6, lineHeight: 1.3 }] : [])] },
        { width: '*', stack: [{ text: 'EMISSÃO', style: 'lbl', fontSize: 7, margin: [0, 0, 0, 3] }, { text: `${cidade || '________'}, ${extenso(hoje()).replace(/ de (\d{4})$/, '\u00a0de\u00a0$1')}`, font: 'Mont', fontSize: 9.6 }] }] },
      { text: '', pageBreak: 'after' },
    );

    // ===== APRESENTAÇÃO =====
    ct.push(
      { text: 'APRESENTAÇÃO', style: 'tocT' },
      p(cfg.textoApresentacao(E, rt)),
      TEC ? { stack: [p(TEC.apresentacao(X)), ...TEC.resumo(X)] } : caut ? p(CAUT.apresentacao(X)) : p(`O presente laudo apresenta os resultados da vistoria de recebimento realizada em ${dataBR(vi.data)} no imóvel identificado no item 1. ${P.apres2} O laudo reúne as não conformidades constatadas, com a localização e o registro fotográfico de cada uma, para subsidiar o contratante no recebimento ${P.objDe}.`),
      ...(rev && !caut ? [p(`Esta revisão ${v.revisao} atualiza o laudo após a revistoria de ${dataBR(RV.data)}, feita para verificar a correção das não conformidades constatadas na vistoria de ${dataBR(revAnt?.vistoria || vi.data)}.`)] : []),
      { text: '', pageBreak: 'after' },
    );

    // ===== SUMÁRIO =====
    const N = rev && !caut ? { an: 10, co: 11, en: 12 } : { an: 9, co: 10, en: 11 }; // com a revistoria, o item 9 é o resultado dela
    const sum = TEC ? TEC.sumario(X) : caut ? CAUT.sumario(X) : [['Folha de controle e legenda', 'controle', 1], ['1. Identificação', 's1', 1], ['2. Objetivo e finalidade', 's2', 1],
      ['3. Pressupostos, ressalvas e condições limitantes', 's3', 1], ['4. Descrição do imóvel', 's4', 1]];
    if (!caut && !TEC) {
      if (fotosImovel.length) sum.splice(2, 0, ['1.1 Fotos gerais do imóvel', 's1-1', 2]);
      if (medidos.length) sum.push(['4.1 Medição de áreas', 's4-2', 2]);
      sum.push(['5. Diretrizes e procedimentos adotados', 's5', 1], ['5.1 Fase inicial e documental', 's5-1', 2], ['5.2 Vistoria', 's5-2', 2], ['5.3 Equipamentos', 's5-3', 2], ['5.4 Normas e referências', 's5-4', 2],
        ['6. Documentos considerados', 's6', 1], ['7. Quadro-resumo por ambiente', 's7', 1], ...(temCq ? [['7.1 Croqui de localização das não conformidades', 's7-1', 2], ['7.2 Situação por ambiente', 's7-2', 2]] : []), ['8. Constatações — fichas de não conformidade', 's8', 1]);
      ncsPorAmb.forEach((x, i) => sum.push([`8.${i + 1} ${tituloAmb(x.a)}`, `s8-${i + 1}`, 2]));
      if (rev) sum.push(['9. Resultado da revistoria', 's9r', 1]);
      sum.push([`${N.an}. Análise das observações`, 's9', 1], [`${N.co}. Conclusão`, 's10', 1], [`${N.en}. Encerramento`, 's11', 1]);
    }
    const idA = artPags.length ? 'art0' : 'aA';
    if (anexos.length) {
      sum.push(['Anexos', temA ? idA : temB ? 'aB' : temC ? 'aC' : 'aD', 0]);
      if (temA) sum.push(['Anexo A — Anotação de Responsabilidade Técnica (ART)', idA, 2]);
      if (temB) sum.push(['Anexo B — Croqui de medidas e áreas', 'aB', 2]);
      if (temC) sum.push([`Anexo C — Fotos gerais ${via ? 'dos trechos' : 'dos ambientes'}`, 'aC', 2]);
      if (temD) sum.push(['Anexo D — Termo de acompanhamento da vistoria', 'aD', 2]);
    }
    // pontilhado na linha de base, começando logo depois do texto
    const PGW = 10 * MM;
    // na inspeção e na investigação o sumário é maior: quando passaria de uma folha, as linhas ficam mais juntas
    const mSum = n => (n === 0 ? 12 : n === 2 ? 4.5 : 7), hSum = sum.reduce((t, x) => t + (x[2] === 2 ? 14.4 : 15.4), 52), kSum = TEC ? Math.min(1, Math.max(0.25, (664 - hSum) / sum.reduce((t, x) => t + mSum(x[2]), 0))) : 1;
    ct.push({ text: 'SUMÁRIO', style: 'tocT' }, ...sum.map(([t, id, n]) => {
      const fs = n === 2 ? 10.2 : 11, bold = n !== 2, ind = n === 2 ? 7 * MM : 0;
      const tw = largura(t, bold, fs), colW = LARG - ind - PGW;
      const desce = fs * 1.12 - fs * 0.75 + 0.6; // do pé da linha até a linha de base
      return { margin: [ind, mSum(n) * kSum, 0, 0], unbreakable: true, columns: [
        { width: colW, stack: [{ text: t, bold, fontSize: fs, linkToDestination: id }, ...(tw + 10 < colW - 4 ? [{ canvas: [{ type: 'line', x1: tw + 5, y1: 0, x2: colW - 4, y2: 0, lineWidth: 1, lineColor: C.cinza2, dash: { length: 0.8, space: 2.2 }, lineCap: 'round' }], margin: [0, -desce, 0, desce] }] : [])] },
        { width: '*', text: '00', pageReference: id, noWrap: true, font: 'Mont', bold: true, fontSize: 10, color: C.terra, alignment: 'right', margin: [0, fs - 10 + 0.6, 0, 0] }], columnGap: 0 };
    }), { text: '', pageBreak: 'after' });

    // ===== FOLHA DE CONTROLE E LEGENDA =====
    // histórico: as emissões anteriores (guardadas na revistoria) e a atual
    const hist = [...(v.historico || []).map(h => [h.rev, h.emitido || h.data, h.rev === 'R00' ? `Emissão inicial, após a vistoria de ${dataBR(h.vistoria)}` : `Revisão após a revistoria de ${dataBR(h.vistoria)}`]),
      [v.revisao, hoje(), rev ? `Revisão após a revistoria de ${dataBR(RV.data)}: verificação das correções` : `Emissão inicial, após a vistoria de ${dataBR(vi.data)}`]];
    const prox = `R${String(+v.revisao.slice(1) + 1).padStart(2, '0')}`;
    const acomp = rev ? [RV.acompanhantes, RV.representante && `${RV.representante} (${P.execRot.toLowerCase()})`] : [vi.acompanhantes, caut ? (v.cautelar.ocupante && `${v.cautelar.ocupante} (${(v.cautelar.ocupanteCond || 'ocupante').toLowerCase()})`) : vi.representante && `${vi.representante} (${P.execRot.toLowerCase()})`];
    ct.push(h2('Folha de controle', 'controle'),
      kv([['Laudo', `nº ${v.numero}`], ['Tipo', P.tipoCtrl || 'Vistoria de entrega e recebimento de obra (ABNT NBR 13752:2024, item 7.3.3.6)'],
        [femRT ? 'Responsável técnica' : 'Responsável técnico', `${rt.nome} · ${rt.titulo} · ${rt.crea}`],
        ...(difRT ? [['Vistoria e elaboração', `${r.nome} · ${r.titulo} · ${r.crea}`]] : []),
        ...(temA ? [['ART', `nº ${r.art || '—'} (anexo A)`]] : []), ['Vistoria', TEC ? datasVist(X) : dataBR(rev ? revAnt?.vistoria || vi.data : vi.data)], ...(TEC && vi.equipe ? [['Equipe da vistoria', semPonto(vi.equipe)]] : []), ...(rev ? [['Revistoria', dataBR(RV.data)]] : []),
        ...(acomp.some(Boolean) ? [['Acompanhantes', acomp.filter(Boolean).join('; ').replace(/^./, c => c.toUpperCase())]] : [])]),
      h3('Histórico de revisões'),
      tabela([20 * MM, 28 * MM, '*'], [[th('Revisão', { alignment: 'center' }), th('Data', { alignment: 'center' }), th('Descrição')],
        ...hist.map(([rv, d, t], i) => [T(rv, { alignment: 'center', bold: i === hist.length - 1 }), T(dataBR(d), { alignment: 'center' }), t]),
        ...(caut || TEC ? [] : [[T(prox, { alignment: 'center' }), T('—', { alignment: 'center' }), `Revistoria após os reparos ${P.execDe} (a realizar, se necessária)`]])]),
      h2('Legenda'),
      tabela([40 * MM, '*'], [[th('Sigla / termo'), th('Significado')],
        ...(TEC ? TEC.legenda(X).map(([a, b]) => [T(a, { bold: true }), b]) : [caut ? [T('AN-01, AN-02…', { bold: true }), `Anomalia nº 01, nº 02…, numeradas na ordem do percurso da vistoria. O mesmo número aparece no quadro-resumo, na ficha${temCq ? ' e no croqui (item 7.1)' : ''}.`]
          : [T('NC-01, NC-02…', { bold: true }), `Não conformidade nº 01, nº 02…, numeradas na ordem do percurso da vistoria. O mesmo número aparece no quadro-resumo, na ficha${temCq ? ' e no croqui (item 7.1)' : ''}.`]]),
        [T('R00, R01…', { bold: true }), caut || TEC ? 'Revisão do laudo: R00 é a emissão inicial.' : 'Revisão do laudo: R00 é a emissão inicial; R01 é a atualização após a revistoria.'],
        [T('ART', { bold: true }), 'Anotação de Responsabilidade Técnica, registrada no CREA.'],
        [T('NBR', { bold: true }), 'Norma técnica brasileira publicada pela ABNT.']]),
      h3('Status dos itens verificados'),
      tabela([40 * MM, '*'], (TEC ? TEC.status(X).map(([k, t]) => [centro(k.map(tag)), t]) : caut ? [
        [centro([tag('c')]), 'Elemento verificado, sem anomalia aparente na data da vistoria.'],
        [centro([tag('nc')]), 'Elemento com anomalia aparente (fissura, mancha, desplacamento etc.), descrita em ficha com foto e, quando mensurável, abertura e extensão.'],
        [centro([tag('na')]), 'Elemento que não pôde ser verificado (ex.: sem acesso, mobiliário, não autorizado), com o motivo indicado.'],
        [centro([tag('in')]), 'Elemento que não existe no local.']] : [
        [centro([tag('c')]), 'Item verificado, sem não conformidade aparente na data da vistoria.'],
        [centro([tag('nc')]), 'Item em desacordo com o memorial, o projeto, a norma técnica, o manual ou a boa técnica; descrito em ficha.'],
        [centro([tag('na')]), 'Item que não pôde ser verificado ou testado (ex.: sem energia, sem gás, sem acesso), com o motivo indicado; a verificar na revistoria.'],
        [centro([tag('in')]), 'Item que não existe no ambiente.'],
        [centro([tag('seg'), tag('uso')]), 'Destaque: a não conformidade afeta a segurança dos usuários ou o uso normal do ambiente.'],
        ...(rev ? [[centro([tag('rc'), tag('rp')]), 'Resultado da revistoria: a não conformidade foi corrigida ou corrigida só em parte.'], [centro([tag('rn'), tag('nova')]), 'Não corrigida na revistoria, ou constatada pela primeira vez na revistoria.']] : [])]).map(r => rowV(WSL, r)), { semCab: true }),
      { text: '', pageBreak: 'after' });

    // ===== FICHA (recebimento: não conformidade; cautelar: anomalia) =====
    const dt = t => ({ text: t.toUpperCase(), font: 'Mont', bold: true, fontSize: 6.8, color: C.terra, characterSpacing: 0.7, margin: [0, 5, 0, 1] });
    const caixaRev = n => {
      if (!rev || caut) return { table: { widths: ['*'], body: [[{ text: caut ? ' ' : `Revistoria (${prox}): aguardando`, fontSize: 8.3, color: C.cinza }]] }, margin: [0, 6, 0, 0],
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.bege2, vLineColor: () => C.bege2, hLineStyle: () => ({ dash: { length: 2, space: 1.6 } }), vLineStyle: () => ({ dash: { length: 2, space: 1.6 } }), paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 3, paddingBottom: () => 2 } };
      const s = n.novaRev ? 'nova' : n.rev?.s ? `r${n.rev.s}` : 'rx';
      const cor = { rc: '#3f7a4a', rp: '#E2B85A', rn: C.terra, rx: C.bege2, nova: C.graf }[s];
      const txt = n.novaRev ? `Constatada na revistoria de ${dataBR(RV.data)}.` : n.rev?.s ? `${RS[n.rev.s]} na revistoria de ${dataBR(RV.data)}.` : `Não verificada na revistoria de ${dataBR(RV.data)}.`;
      return { table: { widths: ['*'], body: [[{ stack: [{ columns: [{ width: 'auto', stack: [tag(s)] }, { width: '*', text: txt, fontSize: 8.6, margin: [0, 1, 0, 0] }], columnGap: 5 },
        ...(n.rev?.obs ? [{ text: n.rev.obs, fontSize: 8.6, margin: [0, 3, 0, 0] }] : [])] }]] }, margin: [0, 6, 0, 0],
        layout: { hLineWidth: () => 0.7, vLineWidth: i => (i === 0 ? 2.8 : 0.7), hLineColor: () => C.linha, vLineColor: i => (i === 0 ? cor : C.linha), paddingLeft: () => 6, paddingRight: () => 5, paddingTop: () => 4, paddingBottom: () => 3 } };
    };
    function ficha(n, a, cab) {
      const it = acharItem(n.itemId) || {};
      const num = nums[n.id];
      const fotos = n.fotos.filter(f => img[fid(f)]).map((f, i) => ({ im: img[fid(f)], leg: `Foto ${num}.${i + 1}${f.leg ? ` — ${f.leg}` : ''}` }));
      const fotosR = rev ? (n.rev?.fotos || []).filter(f => img[fid(f)]).map((f, i) => ({ im: img[fid(f)], leg: `Revistoria ${num}.${i + 1}${f.leg ? ` — ${f.leg}` : ''}` })) : [];
      const onde = TEC ? nomeA(a) : a.tipo === 'P' ? (it.grupo || a.nome) : `${nomeA(a)}${it.grupo && it.grupo !== a.nome ? ` · ${it.grupo}` : ''}`;
      const dados = [
        dt('Localização'), T(`${onde}${n.local ? ` · ${semPonto(n.local)}` : ''}${n.croqui && temCq ? ` (ponto ${num.slice(3)} do croqui, item 7.1)` : ''}.`),
        dt('Descrição'), T(NH(n.descricao || `Constatou-se ${inicialMin(n.titulo)}.`)),
      ];
      const DT = TEC?.dados(X, n);   // { a: sistema, b: descrição e medidas }
      if (TEC) dados.splice(2, 2, ...DT.a, ...DT.b);
      else if (caut) {
        const an = CAUT.anomaliaDe(v, n);
        const cls = an?.fis ? CAUT.classe(n.abertura) : null;
        const lin = [an && ['Tipo', `${an.k} · ${an.t}`], cls && ['Classe pela abertura', `${cls.t} (${cls.d})`], nr(n.abertura) && ['Abertura', `${String(n.abertura).replace('.', ',')} mm (fissurômetro)`],
          n.medida2 && ['Extensão aproximada', `${String(n.medida2).replace('.', ',')} m`], n.medida && [it.mlabel || 'Medida', `${n.medida} ${n.unidade || ''}`.trim()]].filter(Boolean);
        if (lin.length) dados.push(dt('Caracterização'), { table: { widths: [30 * MM, '*'], body: lin.map(([k, x]) => [{ text: k, fontSize: 8.2, color: C.cinza }, { text: x, fontSize: 8.8 }]) }, layout: 'fmmkv', margin: [0, 0, 0, 2] });
      } else {
        if (n.medida2) dados.push(dt('Extensão'), T(`${it.extra ? it.extra.replace(/\s*\(.*\)/, '') : 'Extensão'}: ${n.medida2} m.`));
        if (n.medida) {
          const caixa = (rot, txt, md) => ({ width: '*', table: { widths: ['*'], body: [[{ stack: [{ text: rot.toUpperCase(), font: 'Mont', bold: true, fontSize: 6.6, characterSpacing: 0.6 }, { text: txt, fontSize: 8.7 }], fillColor: md ? C.terraClaro : null }]] },
            layout: { hLineWidth: () => 0.6, vLineWidth: i => (md && i === 0 ? 2.8 : 0.6), hLineColor: () => (md ? C.terraClaro : C.linha), vLineColor: i => (md ? (i === 0 ? C.terra : C.terraClaro) : C.linha), paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 3.5, paddingBottom: () => 3.5 } });
          dados.push(dt(n.requisito ? 'Requisito de referência × medido' : 'Valor medido'), { columns: [...(n.requisito ? [caixa('Requisito', n.requisito)] : []), caixa('Medido', `${n.medida} ${n.unidade || ''}${it.instr ? ` (${it.instr})` : ''}`.trim(), true)], columnGap: 2 * MM });
        } else if (n.requisito) dados.push(dt('Requisito de referência'), T(n.requisito));
        dados.push(caixaRev(n));
      }
      // fotos: até 2 ao lado do texto (arranjo automático); com outro arranjo escolhido, todas embaixo
      const lay = n.lay && n.lay !== 'auto' ? n.lay : null;
      let lado = lay ? [] : fotos.slice(0, 2), baixo = lay ? fotos : fotos.slice(2), cx = [60 * MM, 42 * MM], wf = 60 * MM, dentro = [], corpo = dados;
      if (TEC && !lay) {   // inspeção e investigação: 1 foto ao lado do texto, 2 lado a lado, de 3 a 6 em linhas de três dentro da ficha
        const pe = lado.length && lado.every(f => f.im.h > f.im.w);   // foto em pé ganha altura
        if (fotos.length > 2) { lado = []; dentro = fotos.slice(0, 6); baixo = fotos.slice(6); }
        else if (fotos.length === 2) { cx = pe ? [42 * MM, 56 * MM] : [50 * MM, 38 * MM]; wf = 2 * cx[0] + 3 * MM; }
        else if (pe) { cx = [46 * MM, 61 * MM]; wf = cx[0]; }
      }
      if (TEC && !lado.length) corpo = [...(DT.a.length ? [{ columns: [{ width: '*', stack: dados.slice(0, 2) }, { width: '*', stack: DT.a }], columnGap: 5 * MM }] : dados.slice(0, 2)), ...DT.b];
      if (dentro.length) { const LI = LARG - 18, w3 = (LI - 8 * MM) / 3; corpo.push({ stack: grade(dentro.map(f => figura(f.im, [w3, 39 * MM], f.leg)), 3, LI), margin: [0, 6, 0, -3] }); }
      const colFotos = TEC && lado.length === 2 ? [{ columns: lado.map(f => ({ width: cx[0], stack: [figura(f.im, cx, f.leg)] })), columnGap: 3 * MM }] : lado.map(f => figura(f.im, cx, f.leg));
      const topo = { columns: [{ width: 'auto', text: num, font: 'Mont', bold: true, fontSize: 11, color: C.terra }, { width: '*', text: n.titulo, font: 'Mont', italics: true, fontSize: 8.6, margin: [0, 2, 0, 0] },
        ...(n.destaque ? [{ width: 'auto', stack: [tag(n.destaque)], margin: [0, 1, 0, 0] }] : []), ...(TEC ? TEC.tags(n) : ['nc']).map(k => ({ width: 'auto', stack: [tag(k)], margin: [0, 1, 0, 0] }))], columnGap: 7 };
      const an = TEC?.analise(X, n), temAn = !!an?.stack.length, junto = temAn && cabe(X, an.alt);   // análise: bloco próprio, encostado na ficha
      const out = [{ stack: [...(cab || []), { table: { widths: ['*'], body: [[{ stack: [topo], fillColor: C.off }], [{ columns: [
          ...(colFotos.length ? [{ width: wf, stack: colFotos }] : []),
          { width: '*', stack: corpo, fontSize: 9.1 }], columnGap: 4 * MM }]] },
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: i => (i === 0 ? 5 : 8), paddingBottom: i => (i === 0 ? 4 : 3) } }],
        unbreakable: true, margin: [0, 0, 0, temAn ? 0 : baixo.length || fotosR.length ? 4 : 10] }];
      if (temAn) out.push({ table: { widths: ['*'], body: [[{ stack: [{ text: `${num} · análise e providências`, font: 'Mont', fontSize: 6.6, color: C.cinza, margin: [0, 0, 0, 1] }, ...an.stack], fontSize: 9.1 }]], dontBreakRows: junto }, unbreakable: junto, margin: [0, 0, 0, baixo.length ? 4 : 10],
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 4, paddingBottom: () => 5 } });
      if (baixo.length) out.push(...blocoFotos(baixo, lay || 'tres'), { text: '', margin: [0, 0, 0, 6] });
      if (fotosR.length) out.push({ text: `REGISTRO DA REVISTORIA (${dataBR(RV.data)})`, font: 'Mont', bold: true, fontSize: 6.8, color: C.terra, characterSpacing: 0.7, margin: [0, 2, 0, 3] }, ...blocoFotos(fotosR, fotosR.length > 2 ? 'tres' : 'par'), { text: '', margin: [0, 0, 0, 6] });
      return out;
    }
    const fichas = (pre, titFn, dest = ct) => ncsPorAmb.forEach((x, ia) => x.ncs.forEach((n, iN) => dest.push(...ficha(n, x.a, iN === 0 ? [h3(`${pre}.${ia + 1} ${titFn(x.a)}`, `s8-${ia + 1}`, false)] : null))));

    Object.assign(X, { dt, nr, img, fid });
    // prévia de uma ficha só
    if (so) {
      const n = ncsOrd.find(x => x.id === so), a = n && v.ambientes.find(x => x.id === n.ambId);
      ct.length = 0;
      if (n && a) ct.push(...ficha(n, a, [h3(nomeA(a), undefined, false)]));
      return { pageSize: 'A4', pageMargins: [ML, 14 * MM, ML, 14 * MM], defaultStyle: { font: 'Carlito', fontSize: 10.5, lineHeight: 1.12, color: C.graf }, styles: ESTILOS(), content: ct };
    }

    // assinatura na mesma posição em que foi feita: a base da imagem fica na linha (se o traço passou da linha, desce junto)
    const ZASS = 24 * MM;   // altura fixa acima da linha de assinatura (assim as linhas de todos os blocos ficam alinhadas)
    const brancoAss = () => ({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 0, y2: ZASS, lineWidth: 0.01, lineColor: '#ffffff' }] });   // espaço vazio com a mesma altura de uma assinatura
    const imgAss = (img, meta, LA) => {
      let w, h, acima, abaixo;
      if (meta?.lw && meta?.w) {
        w = Math.min(meta.w / meta.lw * LA, LA - 4); h = w * img.h / img.w; if (h > 30 * MM) { w *= 30 * MM / h; h = 30 * MM; }
        const b = meta.base ?? 1; acima = b * h; abaixo = (1 - b) * h;
      } else { const k = Math.min(Math.min(62 * MM, LA - 6) / img.w, 22 * MM / img.h); w = img.w * k; h = img.h * k; acima = h; abaixo = 0; }
      if (acima > ZASS) { const k = ZASS / acima; w *= k; h *= k; acima *= k; abaixo *= k; }
      return { image: img.url, width: w, height: h, alignment: 'center', margin: [0, ZASS - acima, 0, abaixo ? -abaixo : 1] };
    };
    // cartões de equipamento (com foto) e de números, usados em mais de um tipo de laudo
    const eqCard = e => {
      const foto = e.fotoId && img[e.fotoId];
      const wTxt = (LARG - 3 * MM) / 2 - 14 - (foto ? 19 * MM : 0);   // largura útil do texto dentro do cartão
      const tl = [[e.nome, 8.2, true], [e.modelo, 9, false], [inicialMai(e.uso || ''), 8.4, false], ...(e.calibracao ? [[`Calibração: ${e.calibracao}`, 7.8, false]] : [])];
      const hTxt = tl.reduce((s, [t, fs, b]) => s + Math.max(1, Math.ceil(largura(t || ' ', b, fs) / wTxt * 1.06)) * fs * 1.12, 0);
      const txt = { stack: [{ text: e.nome, font: 'Mont', bold: true, fontSize: 8.2, color: C.terra }, { text: e.modelo, fontSize: 9 }, { text: inicialMai(e.uso || ''), fontSize: 8.4, color: C.cinza },
        ...(e.calibracao ? [{ text: `Calibração: ${e.calibracao}`, fontSize: 7.8, color: C.cinza }] : [])] };
      let corpo = txt;
      if (foto) {
        const s = Math.min(16 * MM / foto.w, 13 * MM / foto.h), hImg = foto.h * s, H = Math.max(hTxt, hImg, 13 * MM);
        corpo = { columns: [{ width: 16 * MM, image: foto.url, fit: [16 * MM, 13 * MM], alignment: 'center', margin: [0, (H - hImg) / 2, 0, 0] }, { width: '*', stack: [txt], margin: [0, (H - hTxt) / 2, 0, 0] }], columnGap: 3 * MM };
      }
      return { table: { widths: ['*'], body: [[corpo]] },
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 5, paddingBottom: () => 5 } };
    };
    const eqBlocos = () => eqs.flatMap((_, i) => (i % 2 ? [] : [{ columns: [{ width: '*', stack: [eqCard(eqs[i])] }, eqs[i + 1] ? { width: '*', stack: [eqCard(eqs[i + 1])] } : { width: '*', text: '' }], columnGap: 3 * MM, margin: [0, 0, 0, 3 * MM], unbreakable: true }]));
    X.imgAss = imgAss; X.mOc = mOc; X.ZASS = ZASS; X.brancoAss = brancoAss;
    Object.assign(X, { encerramento: (...a) => encerramento(...a), card, eqBlocos, formatarDoc, ti, local, v, P, E, C, MM, LARG, caut, via, rev, RV, nums, ncsOrd, ncsPorAmb, ambs, ambsU, ordem, nomeA, img, fid, fotosImovel, fotosAmb, temCq, temB, temC, temD, anexos, eqs, docs, nItens, nC, nNA, nIN, nNC, naMotivos, cidade, nomeC, quem, docC, tipoDoc, cFem, fem, respTxt, r, im, vi, c, folhas, assin, assOc,
      p, ul, nota, th, T, tabela, kv, tag, centro, rowV, h2, h3, figura, grade, blocoFotos, fichas, dataBR, extenso, hoje, lista, pl, semPonto, inicialMin, inicialMai, nr, gruposDoAmbiente, acharItem, MOTIVO_TXT });
    // croqui de localização: logo no começo do item 7, para ver de uma vez onde está cada não conformidade
    const T71 = `7.1 Croqui de localização das ${TEC ? P.termos : caut ? 'anomalias' : 'não conformidades'}`, T72 = `7.2 Situação por ${via ? 'trecho' : 'ambiente'}`;
    const croquiNoQuadro = () => {
      if (!temCq) return []; const termo = TEC ? P.termo : caut ? 'anomalia' : 'não conformidade', out = [];
      croquis.forEach((cq, i) => {
        out.push({ unbreakable: true, stack: [...(i ? [] : [h3(T71, 's7-1', false), p(`Croqui esquemático, sem escala, sobre a planta ${P.objDe}${v.tipoLaudo === 'recebimento' ? ', com a mesma nomenclatura de ambientes da construtora' : ''}. Os números correspondem às fichas do item 8.${croquis.length > 1 ? ' Há uma planta para cada pavimento com planta própria.' : ''}`)]),
          ...(cq.nome ? [{ text: cq.nome, font: 'Mont', bold: true, fontSize: 9, color: C.terra, margin: [0, 4, 0, 2] }] : []),
          { image: cq.img.url, fit: [LARG, (cq.img.h > cq.img.w ? 132 : i ? 125 : 118) * MM], alignment: 'center', margin: [0, 2, 0, 8] }] });
        if (cq.ncs.length) out.push(tabela([18 * MM, 50 * MM, '*'], [[th('Nº', { alignment: 'center' }), th(via ? 'Trecho' : TEC ? 'Local' : 'Ambiente'), th(inicialMai(termo))],
          ...cq.ncs.map(n => [T(nums[n.id].slice(3), { alignment: 'center', bold: true, color: C.terra }), tituloAmb(v.ambientes.find(a => a.id === n.ambId)), `${n.titulo}${n.croqui ? '' : ' (sem marcação no croqui)'}`])]));
        else out.push(nota(`Nenhuma ${termo} nos ${TEC ? 'locais' : 'ambientes'} desta planta.`));
      });
      const semPlanta = ncsOrd.filter(n => !croquis.some(cq => cq.ncs.includes(n)));
      if (semPlanta.length) out.push(nota(`Sem planta: ${lista(semPlanta.map(n => nums[n.id]))}.`));
      return out;
    };
    let deu72 = !temCq; const titulo72 = () => (deu72 ? [] : (deu72 = true, [{ ...h3(T72, 's7-2', false), margin: [0, 6, 0, 6] }]));   // fica no bloco do primeiro ambiente, para não sobrar sozinho no fim da página
    Object.assign(X, { croquiNoQuadro, titulo72 });
    if (TEC) ct.push(...TEC.corpo(X));
    else if (caut) ct.push(...CAUT.corpo(X));
    else {

    // ===== 1. IDENTIFICAÇÃO =====
    const insc = c.exibirCpf && docC ? `${cFem ? 'inscrita' : 'inscrito'} no ${tipoDoc} sob o nº ${docC}, ` : '';
    const condFrase = v.tipoLaudo === 'areas' && trat !== 'Condomínio' ? `${condTxt} do ${im.empreendimento ? semPonto(im.empreendimento) : 'condomínio'}, situado na ${[im.endereco, im.cidade].filter(Boolean).join(', ')}` : `${condTxt} do imóvel situado na ${local}`;
    ct.push(h2('1. Identificação', 's1'),
      p(`${quem}, ${insc}${condFrase}, solicitou a elaboração do presente ${P.nome}, ${P.fimIdent}.`),
      kv([['Contratante', nomeC || '—'], ...(v.tipoLaudo === 'areas' ? [] : [['Imóvel', im.unidade || '—']]),
        [v.tipoLaudo === 'obra' ? 'Local' : 'Empreendimento', [im.empreendimento, [im.endereco, im.cidade].filter(Boolean).join(' – ')].filter(Boolean).join(' · ') || '—'],
        [P.execRot, execNome || '—'], ...(im.areaMemorial ? [[v.tipoLaudo === 'recebimento' ? 'Área privativa' : 'Área', `${im.areaMemorial} m² (${v.tipoLaudo === 'obra' ? 'projeto' : 'memorial descritivo'})`]] : []),
        ['Situação', P.situacao]]));
    if (fotosImovel.length) ct.push(h3('1.1 Fotos gerais do imóvel', 's1-1'),
      ...blocoFotos(fotosImovel.map((f, i) => ({ im: img[fid(f)], leg: `Foto ${i + 1}${f.leg ? ` — ${f.leg}` : ''}` })), v.layFotosImovel || 'auto'));

    // ===== 2. OBJETIVO =====
    ct.push(h2('2. Objetivo e finalidade', 's2'),
      p(`O presente laudo tem por objetivo constatar as condições de entrega ${v.tipoLaudo === 'areas' ? 'das áreas comuns da edificação identificada' : v.tipoLaudo === 'obra' ? 'da obra identificada' : 'do imóvel identificado'} no item 1 e ${P.objetivo}, identificando e caracterizando as não conformidades existentes na data da vistoria.`),
      p(`A finalidade é subsidiar o contratante na assinatura do ${P.termo} e na solicitação, ${P.execA}, da correção das não conformidades constatadas, bem como documentar tecnicamente as condições ${P.objDe} na data da entrega.`));

    // ===== 3. PRESSUPOSTOS =====
    const semSist = [!vi.energia && 'energia', !vi.agua && 'água', !vi.gas && 'gás'].filter(Boolean);
    const vicio = semSist.length ? `Eventuais falhas ${semSist.length > 1 ? 'nesses sistemas' : 'nesse sistema'} que só se manifestem após a ligação ${semSist.length > 1 ? 'dos fornecimentos' : 'do fornecimento'} podem caracterizar vício oculto, cujo prazo de reclamação é contado a partir do momento em que se manifestam.` : '';
    const condicoes = [];
    if (!vi.energia) condicoes.push(`Na data da vistoria, ${P.obj} não dispunha${v.tipoLaudo === 'areas' ? 'm' : ''} de energia elétrica. Por isso, os testes de funcionamento das instalações e dos equipamentos elétricos não foram realizados e ficam indicados como não avaliados, a verificar na revistoria.`);
    if (!vi.agua) condicoes.push(`Na data da vistoria, ${P.obj} não dispunha${v.tipoLaudo === 'areas' ? 'm' : ''} de abastecimento de água. Por isso, os testes das instalações hidrossanitárias, do escoamento dos ralos e do caimento dos pisos com lâmina d'água não foram realizados e ficam indicados como não avaliados.`);
    if (!vi.gas) condicoes.push('O fornecimento de gás não estava ligado; por isso, o ponto de gás foi verificado apenas visualmente, sem teste de funcionamento.');
    if (vicio) condicoes.push(vicio);
    if (vi.naoAcessados) {
      const loc = inicialMin(semPonto(vi.naoAcessados)), varios = /,|;|\s+e\s+/.test(loc);
      condicoes.push(varios ? `Não houve acesso aos seguintes locais na data da vistoria: ${loc}. Esses locais não estão abrangidos pelas constatações deste laudo.` : `Não houve acesso ao seguinte local na data da vistoria: ${loc}. Esse local não está abrangido pelas constatações deste laudo.`);
    }
    if (vi.representante) condicoes.push(`A vistoria foi acompanhada ${porQuem(vi.representante)}, representante ${P.execDe}.`);
    if (!condicoes.length) condicoes.push(`Na data da vistoria, ${P.obj} dispunha${v.tipoLaudo === 'areas' ? 'm' : ''} de energia elétrica, água e gás, e todos os ambientes foram acessados.`);
    const sit = (ok, s, n) => ok ? T(s, { alignment: 'center' }) : T(n, { alignment: 'center', bold: true, color: C.terra });
    ct.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'),
      ul([
        ['A vistoria foi realizada por meio de inspeção sensorial e com o auxílio de instrumentos não destrutivos. Ela se limitou aos elementos, componentes e sistemas ', T('aparentes e acessíveis', { bold: true }), ' na data da vistoria.'],
        ['Foram realizados apenas ', T('testes de simples funcionamento', { bold: true }), ' das instalações e dos equipamentos, que não se confundem com ensaios de desempenho ou comissionamento (NBR 13752, 7.3.3.6.5).'],
        'Não foram realizados ensaios destrutivos, aberturas, desmontagens ou sondagens.',
        ['Conforme a NBR 13752 (7.3.3.6.4), este laudo ', T('não indica soluções técnicas de reparo', { bold: true }), `, que cabem ${P.execA}. As correções devem ser executadas conforme as normas técnicas e as especificações ${P.baseDe}.`],
        'As constatações refletem as condições verificadas na data da vistoria e a documentação disponibilizada até a emissão do laudo.',
        'Foram admitidos como corretos as informações e os documentos fornecidos pelo contratante e por terceiros, de boa-fé.',
        'Este laudo não constitui certificação da edificação, garantia de desempenho ou atestado de inexistência de vícios ocultos, que podem se manifestar com o uso.',
        'Não integram o objeto deste laudo análises de natureza jurídica, documental, fiscal ou registral, nem a definição de responsabilidades pelo custeio das correções.']),
      { stack: [h3('Condições desta vistoria', undefined, false), p(condicoes.join(' '))], unbreakable: true },
      tabela(['*', 34 * MM, '*'], [[th('Condição'), th('Situação', { alignment: 'center' }), th('Efeito no laudo')],
        rowV(WS3, ['Energia elétrica', sit(vi.energia, 'Ligada', 'Não ligada'), vi.energia ? 'Testes elétricos realizados' : 'Itens elétricos não avaliados; verificar na revistoria']),
        rowV(WS3, ['Água', sit(vi.agua, 'Ligada', 'Não ligada'), vi.agua ? 'Testes hidráulicos realizados' : 'Itens hidráulicos não avaliados; verificar na revistoria']),
        rowV(WS3, ['Gás', sit(vi.gas, 'Ligado', 'Não ligado'), vi.gas ? 'Ponto de gás verificado' : 'Funcionamento do ponto de gás não avaliado; verificar na revistoria']),
        rowV(WS3, ['Áreas não acessadas', sit(!vi.naoAcessados, 'Nenhuma', inicialMai(semPonto(vi.naoAcessados))), vi.naoAcessados ? 'Fora das constatações deste laudo' : '—'])]));

    // ===== 4. DESCRIÇÃO =====
    const naoVist = [!vi.gas && 'Instalação de gás (não ligada)', !vi.energia && 'Testes elétricos (sem energia)', !vi.agua && 'Testes hidráulicos (sem água)',
      vi.naoAcessados && `${inicialMai(semPonto(vi.naoAcessados))} (sem acesso)`, v.tipoLaudo === 'recebimento' && ['apartamento', 'comercial'].includes(ti.id) && 'Áreas comuns (fora do escopo contratado)'].filter(Boolean);
    const ambTxt = lista(ambsU.filter(a => !a.pavId || !v.pavs.length).map(a => inicialMin(a.nome))) || (v.pavs.length ? 'os pavimentos relacionados abaixo' : '—');
    // pavimentos e amostragem (edifícios)
    const pavTxt = v.pavs.length ? (() => {
      const lin = v.pavs.map(pv => { const as = ambsU.filter(a => a.pavId === pv.id); return [pavNome(pv), as.length ? lista(as.map(a => inicialMin(a.nome))) : '—']; });
      return [p(`A vistoria foi organizada por pavimento, na ordem abaixo, com os ambientes vistoriados em cada um.`), tabela([52 * MM, '*'], [[th('Pavimento'), th('Ambientes vistoriados')], ...lin])];
    })() : [];
    const am = v.amostra;
    const amTxt = am?.unidades?.length && v.pavs.some(pv => pv.tipo === 'unidade') ? p(`Nas unidades privativas, a vistoria foi feita por amostragem: de um total de ${am.total} unidades, foram vistoriadas ${pl(v.pavs.filter(pv => pv.tipo === 'unidade').length, 'unidade', 'unidades')} (mínimo adotado de ${am.minimo}, correspondente ao maior valor entre 3 unidades, 10% do total e uma unidade de cada tipo de planta), escolhidas por sorteio em ${dataBR(am.data)}, com a inclusão do primeiro andar, de um andar intermediário e do último andar. As não conformidades constatadas nas unidades da amostra indicam a possibilidade de ocorrências semelhantes nas demais, que não foram vistoriadas.`) : null;
    let desc1, desc2;
    if (v.tipoLaudo === 'areas') {
      desc1 = `O objeto da presente vistoria são as áreas comuns ${im.empreendimento ? `do empreendimento ${semPonto(im.empreendimento)}` : 'da edificação'}, situado na ${[im.endereco, im.cidade].filter(Boolean).join(', ')}${execNome ? `, construído por ${execNome}` : ''}.`;
      desc2 = `As áreas comuns vistoriadas compreendem ${ambTxt}.`;
    } else if (v.tipoLaudo === 'obra') {
      desc1 = `O objeto da presente vistoria é a obra executada em ${ti.tipologia} situad${/^uma /.test(ti.tipologia) ? 'a' : 'o'} na ${local}${execNome ? `, a cargo da empresa executora ${execNome}` : ''}.`;
      desc2 = `${im.areaMemorial ? `Conforme o projeto, a área objeto da obra é de ${im.areaMemorial} m² e compreende` : 'A obra compreende'} ${ambTxt}.`;
    } else {
      desc1 = `O imóvel objeto da presente vistoria é ${ti.tipologia} situad${/^uma /.test(ti.tipologia) ? 'a' : 'o'} na ${local}${im.empreendimento ? `, integrante do empreendimento ${semPonto(im.empreendimento)}` : ''}${execNome ? `, construído por ${execNome}` : ''}.`;
      desc2 = `${im.areaMemorial ? `Conforme o memorial descritivo, a unidade possui área privativa de ${im.areaMemorial} m² e é composta por` : 'A unidade é composta por'} ${ambTxt}.`;
    }
    ct.push(h2('4. Descrição do imóvel', 's4'), p(desc1), p(desc2), ...pavTxt,
      tabela(['*', '*'], [[th('Sistemas vistoriados'), th('Sistemas não vistoriados (motivo)')],
        [`${inicialMai(lista(sistemas))}.${pacNomes.length ? ` Pacotes de itens aplicados: ${lista(pacNomes.map(x => `${x.id} (${inicialMin(x.nome)})`))}.` : ''}`, naoVist.join(' · ') || 'Nenhum']]));
    if (medidos.length) {
      const f2 = x => x.toFixed(2).replace('.', ',');
      const comProj = medidos.some(x => x.lp || x.cp), tol = nr(op.tolDim) ?? 1;
      const dif = (x, pj) => (x && pj ? (x - pj) / pj * 100 : null);
      const linhas = medidos.map(m => { const { a, l, c, pd, lp, cp, ex } = m;
        const d = [dif(l, lp), dif(c, cp)].filter(x => x !== null), fora = d.some(x => Math.abs(x) > tol + 1e-9);
        return [nomeA(a), { text: l && c ? `${f2(l)} × ${f2(c)}${ex.map(p => ` + ${f2(p.l)} × ${f2(p.c)}`).join('')}` : 'pelo croqui', alignment: 'center' }, ...(comProj ? [{ text: lp || cp ? `${lp ? f2(lp) : '—'} × ${cp ? f2(cp) : '—'}` : '—', alignment: 'center' },
          d.length ? T(d.map(x => `${x > 0 ? '+' : ''}${x.toFixed(1).replace('.', ',')}%`).join(' / '), { alignment: 'center', bold: fora, color: fora ? C.terra : undefined }) : T('—', { alignment: 'center' })] : []),
          { text: f2(areaDe(m)), alignment: 'center' }, { text: pd ? f2(pd) : '—', alignment: 'center' }];
      });
      const mem = nr(im.areaMemorial);
      const faltam = ambsU.filter(a => 'SMCV'.includes(a.tipo) && !medidos.some(x => x.a === a)).map(a => a.nome.toLowerCase());
      const difTxt = faltam.length ? ` Não ${faltam.length > 1 ? 'foram medidos os ambientes' : 'foi medido o ambiente'} ${lista(faltam)}; por isso, a soma das áreas não é comparada com a área ${v.tipoLaudo === 'recebimento' ? 'do memorial descritivo' : 'informada'}.` : mem ? (() => {
        const d = (areaTot - mem) / mem * 100;
        return ` A soma das áreas medidas é ${Math.abs(d) < 0.05 ? 'igual à' : `${Math.abs(d).toFixed(1).replace('.', ',')}% ${d < 0 ? 'menor que a' : 'maior que a'}`} área ${v.tipoLaudo === 'obra' ? 'informada no projeto' : v.tipoLaudo === 'areas' ? 'construída informada' : 'privativa informada no memorial descritivo'} (${f2(mem)} m²)${v.tipoLaudo === 'recebimento' ? '. A área privativa inclui as paredes e, por isso, a soma das áreas internas tende a ser menor' : ''}.`;
      })() : '';
      const projTxt = comProj ? ` As dimensões foram comparadas com as do projeto arquitetônico, com a tolerância adotada de ±${String(tol).replace('.', ',')}%; as diferenças acima dela aparecem em destaque e constam como não conformidade no ambiente.` : '';
      ct.push(h3('4.1 Medição de áreas', 's4-2'),
        p(`As dimensões internas dos ambientes foram medidas com trena laser, de face a face das paredes acabadas, na data da vistoria. As medidas servem à constatação e não constituem levantamento cadastral.${projTxt}${difTxt}`),
        tabela(comProj ? ['*', 60, 60, 52, 42, 54] : ['*', 90, 70, 70], [[th('Ambiente'), th(comProj ? 'Medido (m)' : 'Dimensões (m)', { alignment: 'center' }), ...(comProj ? [th('Projeto (m)', { alignment: 'center' }), th('Diferença', { alignment: 'center' })] : []), th('Área (m²)', { alignment: 'center' }), th('Pé-direito (m)', { alignment: 'center' })],
          ...linhas, [{ text: 'Total medido', bold: true }, '', ...(comProj ? ['', ''] : []), { text: f2(areaTot), alignment: 'center', bold: true }, '']]));
    }

    // ===== 5. PROCEDIMENTOS =====
    const temTipo = t => ambs.some(a => t.includes(a.tipo));
    ct.push(h2('5. Diretrizes e procedimentos adotados', 's5'),
      h3('5.1 Fase inicial e documental', 's5-1'),
      ul([`Entrevista com o contratante para levantamento das informações sobre ${v.tipoLaudo === 'obra' ? 'a obra, o contrato de execução' : v.tipoLaudo === 'areas' ? 'a edificação, as áreas comuns' : 'a unidade, o empreendimento'} e o agendamento da entrega;`,
        `Levantamento da documentação disponibilizada, como ${lista(docs.slice(0, 3).map(d => d.frase || `${{ ms: 'o', fs: 'a', mp: 'os', fp: 'as' }[d.g]} ${inicialMin(d.t.replace(/ \(.*\)/, ''))}`))}, conforme o item 6.`]),
      h3('5.2 Vistoria', 's5-2'),
      p(`A vistoria foi realizada em ${dataBR(vi.data)}, com percurso por todos os ambientes ${P.objDe}${vi.acompanhantes ? `, acompanhada ${porQuem(vi.acompanhantes)}` : ''}. Em cada ambiente foram verificados os sistemas relacionados no item 7, por inspeção sensorial e testes de simples funcionamento, com o registro fotográfico das condições gerais e de cada não conformidade.`),
      p(`Cada não conformidade foi identificada por número sequencial (NC-01, NC-02…), na ordem do percurso da vistoria, e descrita em ficha própria (item 8), com a localização, a extensão, quando mensurável, e o requisito não atendido.${temCq ? ' A localização de cada não conformidade consta também do croqui do item 7.1.' : ''}`),
      ...(amTxt ? [amTxt] : []),
      h3('5.3 Equipamentos', 's5-3'),
      p(eqs.length ? `Foram utilizados durante a vistoria os seguintes equipamentos de auxílio à inspeção: ${eqs.map(e => `${e.nome.toLowerCase()} ${e.modelo}${e.uso ? `, para ${e.uso}` : ''}`).join('; ')}.` : 'A vistoria foi realizada por inspeção sensorial, com registro fotográfico.'),
      ...eqBlocos(),
      h3('5.4 Normas e referências', 's5-4'),
      ul((() => {
        const base = ['ABNT NBR 13752:2024 – Perícias de engenharia na construção civil', 'ABNT NBR 15575:2021 e emendas – Edificações habitacionais – Desempenho',
          'ABNT NBR 13753:1996, NBR 13754:1996 e NBR 13755:2017 – Revestimentos cerâmicos', 'ABNT NBR 13749:2013 – Revestimento de paredes e tetos de argamassas inorgânicas',
          ...(temTipo('MCV') ? ['ABNT NBR 9575:2010 – Impermeabilização – Seleção e projeto'] : []),
          ...(temTipo('V') ? ['ABNT NBR 14718:2019 – Esquadrias – Guarda-corpos para edificação'] : []),
          'ABNT NBR 5410:2004 – Instalações elétricas de baixa tensão', 'ABNT NBR 14136 – Plugues e tomadas para uso doméstico',
          'ABNT NBR 5626:2020 – Sistemas prediais de água fria e água quente', 'ABNT NBR 8160:1999 – Sistemas prediais de esgoto sanitário',
          ...(v.tipoLaudo === 'areas' ? ['ABNT NBR 9050:2020 – Acessibilidade a edificações, mobiliário, espaços e equipamentos urbanos', 'ABNT NBR 5674:2024 – Manutenção de edificações'] : []),
          ...pacNomes.flatMap(x => x.normas || []),
          'ABNT NBR 14037:2024 – Manual de uso, operação e manutenção das edificações', 'ABNT NBR 17170:2022 – Edificações – Garantias'];
        // sem repetir a mesma norma (a dos pacotes pode coincidir com a da base)
        const vistos = new Set(), out = [];
        for (const t of base) { const k = (t.match(/NBR \d+/) || [t])[0]; const nt = t.replace(/[;.]\s*$/, ''); if (vistos.has(k) && /NBR \d+/.test(k)) continue; vistos.add(k); out.push(nt); }
        return out.map((t, i) => `${t}${i === out.length - 1 ? '.' : ';'}`);
      })()));

    // ===== 6. DOCUMENTOS =====
    const recebido = d => !!v.documentos[d.k];
    ct.push(h2('6. Documentos considerados', 's6'),
      p('Para a elaboração deste laudo, foram solicitados ao contratante os documentos relacionados no quadro abaixo, com a indicação dos que foram disponibilizados.'),
      tabela(['*', 22 * MM, 22 * MM, '*'], [[th('Documento'), th('Solicitado', { alignment: 'center' }), th('Recebido', { alignment: 'center' }), th('Observação')],
        ...docs.map(d => rowV(WSD, [d.t, T('Sim', { alignment: 'center' }), recebido(d) ? T('Sim', { alignment: 'center' }) : T('Não', { alignment: 'center', bold: true, color: C.terra }), recebido(d) ? d.obs : 'Não disponibilizado até a emissão']))]));
    const faltam = docs.filter(d => !recebido(d));
    if (faltam.length) {
      const ART = { ms: 'o', fs: 'a', mp: 'os', fp: 'as' };
      const plural = faltam.length > 1 || faltam[0].g[1] === 'p';
      const tudoFem = faltam.every(d => d.g[0] === 'f');
      const nomes = faltam.map(d => d.frase || `${ART[d.g]} ${inicialMin(d.t.replace(/ \(.*\)/, ''))}`);
      ct.push(p(`Não ${plural ? 'foram' : 'foi'} disponibilizad${tudoFem ? 'a' : 'o'}${plural ? 's' : ''} ${lista(nomes)}. Na ausência ${plural ? 'desses documentos' : 'desse documento'}, a verificação de conformidade dos itens correspondentes foi feita com base nos demais documentos e nas normas técnicas aplicáveis.`));
    }
    if (docs.some(d => d.k === 'manual') && !v.documentos.manual) ct.push(p(`O manual de uso, operação e manutenção (ABNT NBR 14037) não foi disponibilizado. Recomenda-se que o contratante o solicite ${P.execA}, por conter as orientações de uso e manutenção e os prazos de garantia dos sistemas.`));

    // ===== 7. QUADRO-RESUMO =====
    ct.push({ text: '', pageBreak: 'before' }, h2('7. Quadro-resumo por ambiente', 's7'),
      p('Os quadros abaixo apresentam, para cada ambiente, a situação dos sistemas verificados. Os itens não conformes remetem às fichas do item 8.'),
      { columns: [card(v.ambientes.filter(a => a.tipo !== 'P').length, 'ambientes vistoriados'), card(nItens, 'itens verificados'), card(nNC, nNC === 1 ? 'não conformidade' : 'não conformidades', true),
        card(seg.length, seg.length === 1 ? 'afeta a segurança' : 'afetam a segurança'), card(nNA, nNA === 1 ? 'item não avaliado' : 'itens não avaliados')], columnGap: 3 * MM, margin: [0, 2, 0, 10] });
    ct.push(...croquiNoQuadro());
    for (const a of ordem) {
      const fg = img[a.fotoGeral];   // foto geral do ambiente: fica ao lado da tabela dele
      const W7 = [40 * MM, 32 * MM, 24 * MM, LARG - 96 * MM];
      const grupos = gruposDoAmbiente(a, v);
      const nAmb = ncsOrd.filter(n => n.ambId === a.id);
      const linhas = [], conformes = [];
      let nConf = 0;
      for (const g of grupos) {
        const ncs = nAmb.filter(n => g.itens.some(i => i.id === n.itemId));
        const st = g.itens.map(i => a.itens[i.id] || {});
        const qtd = g.itens.filter(i => i.qtd && a.itens[i.id]?.qt).map(i => `${i.o.split(':')[0]} testadas: ${a.itens[i.id].qn || 0} de ${a.itens[i.id].qt}`);
        const na = st.filter(x => x.s === 'NA' || !x.s);
        const mot = arr => [...new Set(arr.map(x => (x.motivo || 'sem resposta').toLowerCase()))].join(', ');
        if (ncs.length) linhas.push(rowV(W7, [g.nome, centro([tag('nc')]), T(ncs.map(n => nums[n.id]).join(' · '), { alignment: 'center' }), ncs.map(n => n.titulo).join('; ')]));
        else if (st.every(x => x.s === 'IN')) linhas.push(rowV(W7, [g.nome, centro([tag('in')]), T('—', { alignment: 'center' }), '']));
        else if (na.length === st.length) linhas.push(rowV(W7, [g.nome, centro([tag('na')]), T('—', { alignment: 'center' }), `${inicialMai(mot(na))}; verificar na revistoria`]));
        else if (na.length || qtd.length) linhas.push(rowV(W7, [g.nome, centro([tag('c')]), T('—', { alignment: 'center' }), [na.length && `${pl(na.length, 'item não avaliado', 'itens não avaliados')} (${mot(na)})`, ...qtd].filter(Boolean).join('; ')]));
        else { conformes.push(g.nome); nConf += g.itens.length; }
      }
      if (conformes.length) linhas.push(rowV(W7, [conformes.length > 1 ? lista(conformes.map((x, i) => (i ? x.toLowerCase() : x))) : conformes[0], centro([tag('c')]), T('—', { alignment: 'center' }), conformes.length > 1 ? `${nConf} itens sem não conformidade` : '']));
      const nIt = grupos.reduce((s, g) => s + g.itens.length, 0);
      const TABAMB = () => tabela([W7[0], W7[1], W7[2], '*'], [[th('Sistema'), th('Status', { alignment: 'center' }), th('Fichas', { alignment: 'center' }), th('Observação')], ...linhas]);
      ct.push({ stack: [...titulo72(),
        { columns: [{ width: '*', text: tituloAmb(a), font: 'Mont', bold: true, fontSize: 9, color: C.terra }, { width: 'auto', text: `${nAmb.length ? pl(nAmb.length, 'não conformidade', 'não conformidades') : 'sem não conformidades'} · ${nIt} itens`, font: 'Mont', fontSize: 7.6, color: C.cinza, margin: [0, 1.2, 0, 0] }], margin: [0, 6, 0, 4] },
        ...(fg ? [{ ...centro([figura(fg, [110 * MM, 74 * MM], 'Foto geral')]), margin: [0, 4, 0, 6] }] : []), TABAMB(),
      ], unbreakable: linhas.length <= (fg ? 7 : 14) });
    }

    // ===== 8. FICHAS =====
    ct.push({ text: '', pageBreak: 'before' }, h2('8. Constatações — fichas de não conformidade', 's8'));
    if (!ncsOrd.length) ct.push(p('Não foram constatadas não conformidades na vistoria.'));
    else ct.push(p(`As não conformidades constatadas são apresentadas a seguir, agrupadas por ambiente, na ordem do percurso da vistoria. Cada ficha contém a localização, a descrição, o requisito não atendido e o registro fotográfico correspondente. A correção deve ser executada ${P.execPor}, conforme as normas técnicas aplicáveis e ${P.base}.`));
    fichas('8', tituloAmb);

    // ===== 9. RESULTADO DA REVISTORIA (só nas revisões R01, R02…) =====
    if (rev) {
      const WR = [20 * MM, 44 * MM, LARG - 96 * MM, 32 * MM];
      const linhaR = n => rowV(WR, [T(nums[n.id], { alignment: 'center', bold: true }), tituloAmb(v.ambientes.find(a => a.id === n.ambId)), n.titulo, centro([tag(n.novaRev ? 'nova' : n.rev?.s ? `r${n.rev.s}` : 'rx')])]);
      ct.push({ text: '', pageBreak: 'before' }, h2('9. Resultado da revistoria', 's9r'),
        p(`A revistoria foi realizada em ${dataBR(RV.data)}${RV.acompanhantes ? `, acompanhada ${porQuem(RV.acompanhantes)}` : ''}${RV.representante ? `${RV.acompanhantes ? ' e' : ', com a presença de'} ${semPonto(RV.representante)}, representante ${P.execDe}` : ''}, para verificar a correção das ${pl(ncsAnt.length, 'não conformidade constatada', 'não conformidades constatadas')} na vistoria de ${dataBR(revAnt?.vistoria || vi.data)}${revAnt ? ` (revisão ${revAnt.rev})` : ''}. Cada não conformidade foi verificada no local, com novo registro fotográfico quando necessário.`),
        { columns: [card(rc.length, rc.length === 1 ? 'corrigida' : 'corrigidas'), card(rp.length, rp.length === 1 ? 'corrigida em parte' : 'corrigidas em parte'), card(rn.length, rn.length === 1 ? 'não corrigida' : 'não corrigidas', true), card(ncsNovas.length, ncsNovas.length === 1 ? 'nova' : 'novas'), ...(rx.length ? [card(rx.length, 'não verificadas')] : [])], columnGap: 3 * MM, margin: [0, 2, 0, 10] },
        tabela([20 * MM, 44 * MM, '*', 32 * MM], [[th('Ficha', { alignment: 'center' }), th('Ambiente'), th('Não conformidade'), th('Revistoria', { alignment: 'center' })], ...ncsOrd.map(linhaR)]));
      if (ncsNovas.length) ct.push(p(`${ncsNovas.length === 1 ? 'A não conformidade' : 'As não conformidades'} ${lista(ncsNovas.map(n => nums[n.id]))} ${ncsNovas.length === 1 ? 'foi constatada' : 'foram constatadas'} pela primeira vez na revistoria${ncsNovas.length === 1 ? '' : ''}, por não estar${ncsNovas.length === 1 ? '' : 'em'} aparente${ncsNovas.length === 1 ? '' : 's'} ou acessíve${ncsNovas.length === 1 ? 'l' : 'is'} na vistoria anterior ou por ter${ncsNovas.length === 1 ? '' : 'em'} surgido depois dela.`));
    }

    // ===== ANÁLISE =====
    const destaques = ncsOrd.filter(n => n.destaque);
    const nAmbs = v.ambientes.filter(a => a.tipo !== 'P').length;
    ct.push(h2(`${N.an}. Análise das observações`, 's9'),
      p(`Na vistoria, foram verificados ${nItens} itens em ${nAmbs} ambientes${pacs.length ? ` e ${pl(pacs.length, 'pacote de itens', 'pacotes de itens')} da edificação` : ''}. Desses, ${nC} foram considerados conformes e ${pl(nNC, 'apresentou não conformidade, descrita', 'apresentaram não conformidades, descritas')} em ${pl(nNC, 'ficha', 'fichas')}.${nNA ? ` ${pl(nNA, 'item não foi avaliado', 'itens não foram avaliados')}${nIN ? ' e' : '.'}` : ''}${nIN ? ` ${pl(nIN, 'item não se aplica', 'itens não se aplicam')} ${P.obj.replace(/^a /, 'à ').replace(/^as /, 'às ')}.` : ''}`));
    if (top.length) ct.push(p(`Os sistemas com maior número de não conformidades foram ${lista(top)}.${destaques.length ? ` Destacam-se, por afetarem a segurança dos usuários ou o uso normal ${P.objDe}, as não conformidades abaixo, cuja correção deve ser priorizada antes da ocupação:` : ''}`));
    if (destaques.length) ct.push(tabela([20 * MM, 40 * MM, '*', 28 * MM], [[th('Ficha', { alignment: 'center' }), th('Ambiente'), th('Não conformidade'), th('Destaque', { alignment: 'center' })],
      ...[...destaques].sort((a, b) => (a.destaque === 'seg' ? 0 : 1) - (b.destaque === 'seg' ? 0 : 1) || nums[a.id].localeCompare(nums[b.id]))
        .map(n => rowV([20 * MM, 40 * MM, LARG - 88 * MM, 28 * MM], [T(nums[n.id], { alignment: 'center', bold: true }), tituloAmb(v.ambientes.find(a => a.id === n.ambId)), n.titulo, centro([tag(n.destaque)])]))]));
    if (nNA) ct.push(p(`${nNA === 1 ? 'O item não avaliado decorre' : `Os ${nNA} itens não avaliados decorrem`} de ${lista([...naMotivos])} e ${nNA === 1 ? 'deve ser verificado' : 'devem ser verificados'} na revistoria.`));
    if (ensaio.length) ct.push(p(`Alguns itens dependem de ensaio específico, que não integra a vistoria por inspeção sensorial e testes de simples funcionamento: ${lista(ensaio)}. Recomenda-se que o contratante solicite ${P.execA} os laudos ou relatórios desses ensaios ou que contrate a sua realização por profissional habilitado.`));

    // ===== CONCLUSÃO =====
    const B = t => T(t, { bold: true });
    const naTxt = nNA ? `${pl(nNA, 'item não pôde ser avaliado', 'itens não puderam ser avaliados')}, por ${lista([...naMotivos])}, e ${nNA === 1 ? 'deve ser verificado' : 'devem ser verificados'}` : '';
    const sujeito = v.tipoLaudo === 'areas' ? 'as áreas comuns apresentam' : v.tipoLaudo === 'obra' ? 'a obra apresenta' : 'o imóvel apresenta';
    if (rev) {
      ct.push(h2(`${N.co}. Conclusão`, 's10'), p(`Com base na revistoria realizada em ${dataBR(RV.data)} e no laudo anterior${revAnt ? ` (revisão ${revAnt.rev})` : ''}, conclui-se que:`));
      ct.push(
        p([B('a) Correções: '), `das ${pl(ncsAnt.length, 'não conformidade constatada', 'não conformidades constatadas')} na vistoria anterior, ${pl(rc.length, 'foi corrigida', 'foram corrigidas')}${rp.length ? `, ${pl(rp.length, 'foi corrigida', 'foram corrigidas')} só em parte` : ''}${rn.length ? ` e ${pl(rn.length, 'não foi corrigida', 'não foram corrigidas')}` : ''}${rx.length ? `; ${pl(rx.length, 'não pôde ser verificada', 'não puderam ser verificadas')}` : ''};`]),
        p([B('b) Novas constatações: '), ncsNovas.length ? `${pl(ncsNovas.length, 'não conformidade foi constatada', 'não conformidades foram constatadas')} pela primeira vez na revistoria (${lista(ncsNovas.map(n => nums[n.id]))});` : 'não foram constatadas novas não conformidades;']),
        p([B('c) Recebimento: '), ...(pend.length ? ['permanecem pendentes ', B(lista(pend.map(n => nums[n.id]))), `; recomenda-se que o contratante registre essas pendências no ${P.termo} e solicite ${P.execA} a sua correção, com nova revistoria ao final;`]
          : [`todas as não conformidades foram corrigidas e, do ponto de vista técnico, não foram identificados impedimentos ao recebimento ${P.objDe};`])]),
        p([B('d) Uso e manutenção: '), 'recomenda-se seguir o manual de uso, operação e manutenção (ABNT NBR 14037) e realizar as manutenções previstas (ABNT NBR 5674), observando os prazos de garantia (ABNT NBR 17170).']));
    } else {
      ct.push(h2(`${N.co}. Conclusão`, 's10'), p(`Com base na vistoria realizada em ${dataBR(vi.data)}, nos testes de simples funcionamento e na documentação disponibilizada, conclui-se, em resposta ao objetivo deste laudo (item 2), que:`));
      if (nNC) {
        const su = [seg.length && `${seg.length === 1 ? 'a não conformidade' : 'as não conformidades'} ${lista(seg)} ${seg.length === 1 ? 'afeta' : 'afetam'} a segurança dos usuários`, uso.length && `${seg.length ? '' : (uso.length === 1 ? 'a não conformidade ' : 'as não conformidades ')}${lista(uso)}, o uso normal ${P.objDe}`].filter(Boolean);
        ct.push(
          p([B('a) Condição geral: '), `${sujeito} ${pl(nNC, 'não conformidade, descrita', 'não conformidades, descritas')} no item 8${temCq ? ` e ${nNC === 1 ? 'localizada' : 'localizadas'} no croqui do item 7.1` : ''}, em desacordo com ${P.base} e as normas técnicas aplicáveis;`]),
          p([B('b) Segurança e uso: '), su.length ? `${su.join('; ')}; ${seg.length + uso.length === 1 ? 'ela deve ser corrigida' : 'elas devem ser corrigidas'} antes da ocupação;` : `não foram constatadas não conformidades que afetem a segurança dos usuários ou o uso normal ${P.objDe};`]),
          p([B('c) Itens não avaliados: '), nNA ? `${naTxt} na revistoria;` : 'todos os itens previstos foram avaliados;']),
          p([B('d) Recebimento: '), 'recomenda-se que o contratante ', B(`não assine o ${P.termo} sem ressalvas`), `, que registre nesse termo as não conformidades constatadas e que anexe a ele este laudo, solicitando ${P.execA} a correção ${nNC === 1 ? 'dela' : 'de todas elas'};`]),
          p([B('e) Revistoria: '), `recomenda-se a revistoria ${P.objDe} após a conclusão das correções, para a verificação de cada não conformidade, com a emissão da revisão ${prox} deste laudo.`]));
      } else {
        ct.push(
          p([B('a) Condição geral: '), `não foram constatadas não conformidades nos elementos e sistemas vistoriados, que se apresentaram, na data da vistoria, em conformidade com ${P.base} e as normas técnicas aplicáveis, observadas as condições limitantes do item 3;`]),
          p([B('b) Itens não avaliados: '), nNA ? `${naTxt} antes da ocupação.${vicio ? ` ${vicio.replace(/\.$/, '')}` : ''};` : 'todos os itens previstos foram avaliados;']),
          p([B('c) Recebimento: '), `do ponto de vista técnico, não foram identificados impedimentos ao recebimento ${P.objDe}.${nNA ? ` Recomenda-se registrar no ${P.termo} a ressalva quanto aos itens não avaliados;` : ';'}`]),
          p([B('d) Uso e manutenção: '), 'recomenda-se seguir o manual de uso, operação e manutenção (ABNT NBR 14037) e realizar as manutenções previstas (ABNT NBR 5674), observando os prazos de garantia (ABNT NBR 17170).']));
      }
    }

    // ===== NOTA E ENCERRAMENTO =====
    const notaTxt = v.tipoLaudo === 'obra'
      ? 'O contrato de execução, o Código Civil (art. 618) e, quando houver relação de consumo, o Código de Defesa do Consumidor (Lei nº 8.078/1990) tratam dos prazos para a reclamação de vícios e da responsabilidade pela solidez e segurança da obra. Para as não conformidades aparentes, recomenda-se que a reclamação à empresa executora seja formalizada por escrito, com protocolo, o quanto antes após a entrega. Esta nota tem caráter apenas orientativo e não constitui parecer jurídico. Para a defesa de direitos, recomenda-se a consulta a advogado.'
      : `O Código de Defesa do Consumidor (Lei nº 8.078/1990, arts. 18 e 26) e a ABNT NBR 17170:2022 tratam dos prazos para a reclamação de vícios e das garantias dos sistemas da edificação. Para as não conformidades aparentes, recomenda-se que a reclamação ${P.execA} seja formalizada por escrito, com protocolo, o quanto antes após a entrega. Esta nota tem caráter apenas orientativo e não constitui parecer jurídico. Para a defesa de direitos, recomenda-se a consulta a advogado.`;
    ct.push({ table: { widths: ['*'], body: [[{ text: [B('Nota. '), notaTxt], style: 'nota', fillColor: C.off, alignment: 'justify' }]] },
      layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 3.1 : 0), vLineColor: () => C.terra, paddingLeft: () => 10, paddingRight: () => 10, paddingTop: () => 7, paddingBottom: () => 6 }, margin: [0, 6, 0, 6], unbreakable: true });
    ct.push(encerramento(`${N.en}. Encerramento`));
    } // fim do laudo de recebimento

    // Encerramento com a assinatura (usado por todos os laudos). extra: frase exigida pela norma daquele laudo
    function encerramento(titulo, id = 's11', extra = '') {
      const LA = 80 * MM, LA2 = 72 * MM;
      const bloco = (img, meta, nome, linha2, rotulo, larg) => ({ width: larg, stack: [
        rotulo ? { text: rotulo, style: 'lbl', fontSize: 7, alignment: 'center', margin: [0, 0, 0, 3] } : '',
        img ? imgAss(img, meta, larg) : brancoAss(),
        { canvas: [{ type: 'line', x1: 0, y1: 0, x2: larg, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 5] },
        { text: nome, font: 'Mont', bold: true, fontSize: 10, alignment: 'center' },
        { text: linha2, alignment: 'center', fontSize: 10, margin: [0, 2, 0, 0] }] });
      const frase = soAut
        ? `Este ${P.nome} é composto por ${folhas} folhas numeradas${anexos.length ? `, ${anexos.length > 1 ? 'incluídos os anexos' : 'incluído o anexo'} ${lista(anexos)}` : ''}, e foi elaborado e é assinado ${fem ? 'pela' : 'pelo'} ${respTxt}, da equipe técnica da ${E.nome}${r.art ? `, conforme a ART nº ${r.art}` : ''}. A empresa permanece à disposição para quaisquer esclarecimentos.`
        : difRT
        ? `Este ${P.nome} é composto por ${folhas} folhas numeradas${anexos.length ? `, ${anexos.length > 1 ? 'incluídos os anexos' : 'incluído o anexo'} ${lista(anexos)}` : ''}, e foi elaborado ${fem ? 'pela' : 'pelo'} ${respTxt}, sob a responsabilidade técnica ${femRT ? 'da' : 'do'} ${rtTxt}${r.art ? `, conforme a ART nº ${r.art}` : ''}. ${femRT ? 'A responsável técnica permanece' : 'O responsável técnico permanece'} à disposição para quaisquer esclarecimentos.`
        : `Este ${P.nome} é composto por ${folhas} folhas numeradas${anexos.length ? `, ${anexos.length > 1 ? 'incluídos os anexos' : 'incluído o anexo'} ${lista(anexos)}` : ''}, e foi elaborado ${fem ? 'pela' : 'pelo'} ${respTxt}${r.art ? `, conforme a ART nº ${r.art}` : ''}. ${fem ? 'A responsável técnica permanece' : 'O responsável técnico permanece'} à disposição para quaisquer esclarecimentos.`;
      return { stack: [{ ...h2(titulo, id), headlineLevel: undefined }, // dentro de bloco inquebrável: sem a regra de "não deixar título no pé"
        p(frase), ...(extra ? [p(extra)] : []),
        p(`${cidade || '__________'}, ${extenso(hoje())}.`, { margin: [0, 4, 0, 0] }),
        difRT && !soAut
          ? { columns: [bloco(assin, mAss, r.nome, `${r.titulo} · ${r.crea}`, 'ELABORADO POR', LA2), bloco(assRT, mRT, rt.nome, `${rt.titulo} · ${rt.crea}`, femRT ? 'RESPONSÁVEL TÉCNICA' : 'RESPONSÁVEL TÉCNICO', LA2)], columnGap: (LARG - 2 * LA2) , margin: [0, assin || assRT ? 7 * MM : 6 * MM, 0, 0] }
          : { stack: [
          assin ? imgAss(assin, mAss, LA) : brancoAss(),
          { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LA, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 5] },
          { text: r.nome, font: 'Mont', bold: true, fontSize: 10, alignment: 'center' },
          { text: `${r.titulo} · ${r.crea}`, alignment: 'center', fontSize: 10, margin: [0, 2, 0, 0] },
          { text: E.nome, alignment: 'center', fontSize: 10, color: C.cinza, margin: [0, 1, 0, 0] }], margin: [(LARG - LA) / 2, assin ? 7 * MM : 6 * MM, (LARG - LA) / 2, 0] },
      ], unbreakable: true };
    }

    // ===== ANEXOS =====
    if (temA) {
      if (artPags.length) artPags.forEach((f, i) => ct.push({ text: '', pageBreak: 'before' }, { text: '.', color: '#ffffff', id: `art${i}`, headlineLevel: `art${i}`, fontSize: 1, lineHeight: 1 }));
      else ct.push({ text: '', pageBreak: 'before' }, h2('Anexo A — Anotação de Responsabilidade Técnica (ART)', 'aA'),
        { table: { widths: ['*'], heights: [150 * MM], body: [[{ text: [{ text: `ART nº ${r.art || '—'}\n`, font: 'Mont', bold: true, color: C.terra, fontSize: 12 }, 'Página da ART a anexar.'], alignment: 'center', color: C.cinza2, margin: [0, 65 * MM, 0, 0] }]] },
          layout: { hLineWidth: () => 1, vLineWidth: () => 1, hLineColor: () => C.bege2, vLineColor: () => C.bege2, hLineStyle: () => ({ dash: { length: 3, space: 2 } }), vLineStyle: () => ({ dash: { length: 3, space: 2 } }) } });
    }
    if (temB) {   // Anexo B: só os croquis de medidas (o de localização fica no item 7)
      croquis.filter(q => q.imgMed).forEach((cq, i) => ct.push({ text: '', pageBreak: 'before' }, ...(i === 0 ? [h2('Anexo B — Croqui de medidas e áreas', 'aB')] : []), ...(cq.nome ? [h3(cq.nome, undefined, false)] : []),
        ...(i === 0 ? [p('Croqui esquemático com as cotas das paredes e as áreas dos ambientes, calculadas sobre o desenho (face a face das paredes), inclusive nos cômodos fora de esquadro. As medidas servem à constatação e não constituem levantamento cadastral.')] : []),
        { image: cq.imgMed.url, fit: [LARG, (cq.nome ? 185 : 192) * MM], alignment: 'center', margin: [0, 2, 0, 8] }));
    }
    if (temC) {
      ct.push({ text: '', pageBreak: 'before' }, h2(`Anexo C — Fotos gerais ${via ? 'dos trechos' : 'dos ambientes'}`, 'aC'),
        p(caut ? `Registro fotográfico geral de cada ${via ? 'trecho' : 'ambiente'}, na data da vistoria, para documentar o estado de conservação ${P.objDe} antes do início da obra vizinha.` : `Registro fotográfico geral de cada ambiente, na data da vistoria, para documentar as condições de entrega ${P.objDe}.`),
        ...grade(fotosAmb.map(a => figura(img[a.fotoGeral], [84 * MM, 60 * MM], `${a.sigla} · ${nomeA(a)}`)), 2));
    }
    if (temD) ct.push({ text: '', pageBreak: 'before' }, ...CAUT.termo(X));

    // páginas da ART (vindas da primeira passada): sem cabeçalho, rodapé ou marca d'água; a imagem ocupa a folha
    const artNaPag = {};
    artPags.forEach((f, i) => { if (info.pag[`art${i}`]) artNaPag[info.pag[`art${i}`]] = img[f.id]; });
    const ehArt = pg => !!artNaPag[pg];

    return {
      pageSize: 'A4', pageMargins: [ML, MT, ML, MB],
      ...(previa ? { watermark: { text: 'PRÉVIA', font: 'Mont', bold: true, color: C.terra, opacity: 0.16, fontSize: 130, angle: -52 } } : {}),
      info: { title: `Laudo ${v.numero} ${v.revisao} – ${P.curto.replace('Vistoria de ', '')}`, author: E.nome, subject: P.nome, creator: 'FMM Vistorias' },
      defaultStyle: { font: 'Carlito', fontSize: 10.5, lineHeight: 1.12, color: C.graf },
      styles: ESTILOS(),
      header: pg => (pg === 1 || ehArt(pg) ? null : { margin: [ML, 9 * MM, ML, 0], columns: [
        { width: '*', margin: [0, 15 * MM - 19, 0, 0], stack: [{ text: `Laudo nº ${v.numero} · ${v.revisao}`, font: 'Mont', italics: true, fontSize: 7.5, color: C.terra }, { text: `${P.curto}${TEC ? (TEC.cabecalho(X) ? ` · ${TEC.cabecalho(X)}` : '') : caut ? (im.endereco ? ` · ${im.endereco}` : '') : im.unidade ? ` · ${im.unidade}` : ''}`, font: 'Mont', fontSize: 7.5 }] },
        { width: 27.7 * MM, ...logoNo(27.7 * MM, 15 * MM) }] }),
      footer: (pg, n) => { info.contou = n; return pg === 1 || ehArt(pg) ? null : { margin: [ML, MB - 5.5 * MM - 15, ML, 0], columns: [
        { width: '*', text: E.rodape !== false ? contato : '', font: 'Mont', italics: true, fontSize: 7.3, color: C.terra, margin: [0, 3.5, 0, 0] },
        { width: 'auto', table: { widths: [11 * MM], body: [[{ text: String(pg), font: 'Mont', bold: true, fontSize: 8, color: '#fff', fillColor: C.terra, alignment: 'center' }]] }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 3, paddingBottom: () => 2 } }] }; },
      background: pg => {
        if (pg === 1) return [...(E.onda !== false ? [{ svg: ondaCapa(), width: W, absolutePosition: { x: 0, y: H - 31 * MM } }] : []),
          { absolutePosition: { x: 19 * MM, y: H - 7.5 * MM - 11 }, text: E.site || '', font: 'Mont', bold: true, fontSize: 9, color: C.terra },
          { absolutePosition: { x: W - 20 * MM - 130 * MM, y: H - 7.5 * MM - 11 }, columns: [{ width: 130 * MM, text: [E.email, E.telefone].filter(Boolean).join(' · '), font: 'Mont', bold: true, fontSize: 9, color: C.terra, alignment: 'right' }] }];
        const a = artNaPag[pg];
        if (a) {
          const s = Math.min(W / a.w, H / a.h), w = a.w * s, h = a.h * s, out = [{ image: a.url, width: w, height: h, absolutePosition: { x: (W - w) / 2, y: (H - h) / 2 } }];
          if (v.artAss?.on && pg === Math.max(...Object.keys(artNaPag).map(Number))) {
            const LAa = 62 * MM, rt = engRT, dt = v.artAss.data ? dataBR(v.artAss.data) : '';
            out.push({ absolutePosition: { x: (W - LAa) / 2, y: H * Math.min(0.95, Math.max(0.4, (v.artAss.y || 85) / 100)) - ZASS - 30 }, width: LAa, stack: [
              { text: [v.artAss.local, dt].filter(Boolean).join(', '), alignment: 'center', fontSize: 10, margin: [0, 0, 0, 4] },
              assArt ? imgAss(assArt, mArt, LAa) : brancoAss(),
              { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LAa, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 3] },
              { text: rt?.nome || r.nome, alignment: 'center', font: 'Mont', bold: true, fontSize: 9 }, { text: [rt?.titulo, rt?.crea].filter(Boolean).join(' · '), alignment: 'center', fontSize: 8.5 }] });
          }
          return out;
        }
        const mw = 125 * MM, mh = marca.svg ? null : mw * marca.h / marca.w;
        return [...(E.marcaDagua !== false ? [marca.svg ? { svg: marca.svg, width: mw, absolutePosition: { x: (W - mw) / 2, y: 92 * MM } } : { image: marca.image, width: mw, height: mh, absolutePosition: { x: (W - mw) / 2, y: (H - mh) / 2 - 10 * MM } }] : []),
          ...(E.onda !== false ? [{ svg: onda(), width: W, absolutePosition: { x: 0, y: H - 24 * MM } }] : [])];
      },
      pageBreakBefore: no => {
        if (typeof no.headlineLevel === 'string' && no.startPosition) info.pag[no.headlineLevel] = no.startPosition.pageNumber;
        const vr = no.startPosition?.verticalRatio ?? 0;
        return (no.headlineLevel === 1 && vr > 0.78) || (no.headlineLevel === 2 && vr > 0.86) || (no.headlineLevel === 3 && vr > 0.5);   // 3: seção que começa com ficha ou tabela grande
      },
      content: ct,
    };
  }

  const gerar = dd => new Promise((ok, erro) => { try { window.pdfMake.createPdf(dd, LAYOUTS, FONTES, rec.vfs).getBlob(ok); } catch (e) { erro(e); } });
  etapa('Montando as páginas…');
  const info1 = { total: 0, pag: {} };
  if (so) return gerar(montar(info1));
  await gerar(montar(info1));
  etapa('Gerando o PDF…');
  const info2 = { total: info1.contou, pag: { ...info1.pag } };
  return gerar(montar(info2));
}

// ---------- folha do croqui avulso (sem laudo), com a identidade visual da empresa ----------
// folhas: [{ nome, blob, recorte: {w, h}, upm, escala }]; d: { titulo, cliente, endereco, assunto, data, autor, obs, papel: 'A4'|'A3', orient: 'auto'|'h'|'v', modo: 'tec'|'fit' }
const ESCALAS = [10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 1000];
export async function gerarFolhaCroqui(folhas, d, { lerFoto }) {
  const rec = await carregar(), E = cfg.ler(); aplicarCores(E.cor, E.cor2);
  let logo; const bl = E.logoId ? await lerFoto(E.logoId) : null;
  if (bl) { const l = await png(bl, 900), s = Math.min(34 * MM / l.w, 16 * MM / l.h); logo = { image: l.url, width: l.w * s }; }
  else logo = { svg: rec.logo.replace(/#B15C34/gi, C.terra), width: 27.7 * MM };
  const contato = [E.nome, E.site, E.telefone].filter(Boolean).join(' · '), M = 12 * MM, RODAPE = 15 * MM;
  const curto = d.papel === 'A3' ? 841.89 : 595.28, longo = d.papel === 'A3' ? 1190.55 : 841.89;
  const linhasDe = (t, w, tam = 9.5) => String(t).split('\n').reduce((s, l) => s + Math.max(1, Math.ceil(largura(l, false, tam) / w * 1.08)), 0);

  // monta a folha numa orientação e diz que tamanho o desenho alcança nela
  const estudar = (f, deitada, i) => {
    const w = deitada ? longo : curto, h = deitada ? curto : longo, u = w - 2 * M, porLinha = deitada ? 4 : 2;
    const campos = esc => {   // quem e onde em cima; data, escala e folha numa linha só
      const a = [['Contratante', d.cliente], ['Local', d.endereco], ['Assunto', d.assunto], ['Elaborado por', d.autor]].filter(c => c[1]), r = []; for (let k = 0; k < a.length; k += porLinha) r.push(a.slice(k, k + porLinha));
      return [...r, [['Data', d.data ? dataBR(d.data) : ''], ['Revisão', d.revisao], ['Escala', esc], ['Folha', folhas.length > 1 ? `${i + 1} de ${folhas.length}` : '']].filter(c => c[1])];
    };
    const lins = campos('1:100');
    const hl = lins.map(l => Math.max(...l.map(c => linhasDe(c[1], u / l.length - 12))) * 11.6 + 17), hObs = d.obs ? linhasDe(d.obs, u - 14) * 11.6 + 17 : 0;
    const hCar = hl.reduce((a, b) => a + b, 0) + hObs, topo = 28 * MM, yCar = h - RODAPE - 2 * MM - hCar, aw = u - 5 * MM, ah = yCar - 6 * MM - topo - 5 * MM;
    const ptm = 1000 * MM, mw = f.recorte.w / f.upm, mh = f.recorte.h / f.upm;   // tamanho real do desenho, em metros
    const N = d.modo === 'tec' && f.escala ? ESCALAS.find(e => mw * ptm / e <= aw && mh * ptm / e <= ah) : null;
    const k = N ? ptm / N / f.upm : Math.min(aw / f.recorte.w, ah / f.recorte.h);
    return { w, h, u, topo, yCar, hCar, k, N, lins: campos(N ? `1:${N}` : 'Sem escala'), hl, hObs, deitada };
  };
  const ct = [];
  let orient1 = 'landscape';
  for (let i = 0; i < folhas.length; i++) {
    const f = folhas[i], im = await jpeg(f.blob, 3600, 0.92);
    const op = d.orient === 'h' ? [estudar(f, true, i)] : d.orient === 'v' ? [estudar(f, false, i)] : [estudar(f, true, i), estudar(f, false, i)].sort((a, b) => b.k - a.k || (f.recorte.w >= f.recorte.h ? 0 : 1));
    const p = op[0], or = p.deitada ? 'landscape' : 'portrait', { w, h, u, topo, yCar } = p; if (!i) orient1 = or;
    const em = (x, y, o) => ({ ...o, absolutePosition: { x, y } }), iw = f.recorte.w * p.k, ih = f.recorte.h * p.k, fh = yCar - 6 * MM - topo;
    ct.push({ text: ' ', fontSize: 1, ...(i ? { pageBreak: 'before', pageOrientation: or } : {}) });
    const hr = RODAPE + 5 * MM;
    if (E.onda !== false) ct.push(em(0, h - hr, { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hr}" viewBox="0 0 ${w} ${hr}"><path fill="${C.bege}" d="M0,${hr * 0.4} C${w * 0.27},${hr * 0.2} ${w * 0.57},${hr * 0.57} ${w},${hr * 0.17} L${w},${hr} L0,${hr} Z"/></svg>`, width: w }));
    ct.push(em(M, 10 * MM, { table: { widths: [u - 40 * MM], body: [[{ text: d.titulo || 'Croqui da edificação', font: 'Mont', bold: true, fontSize: 17, color: C.terra, lineHeight: 1 }], ...(f.nome ? [[{ text: f.nome, font: 'Mont', italics: true, fontSize: 10.5, color: C.graf }]] : [])] }, layout: 'noBorders' }));
    ct.push(em(w - M - logo.width, 7.5 * MM, logo));
    ct.push(em(M, topo, { canvas: [{ type: 'rect', x: 0, y: 0, w: u, h: fh, color: '#ffffff', lineWidth: 0.7, lineColor: C.bege2 }] }));
    ct.push(em(M + (u - iw) / 2, topo + (fh - ih) / 2, { image: im.url, width: iw, height: ih }));
    ct.push(em(M, yCar - 4.6 * MM, { text: 'Croqui esquemático, com medidas tomadas no local. Não substitui projeto nem levantamento cadastral.', fontSize: 7.5, color: C.cinza, italics: true }));
    const bordas = { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.bege2, vLineColor: () => C.bege2, paddingLeft: () => 6, paddingRight: () => 5, paddingTop: () => 3, paddingBottom: () => 0 };
    let y = yCar; const cel = ([t, v]) => ({ stack: [{ text: t.toUpperCase(), font: 'Mont', bold: true, fontSize: 5.8, color: C.terra, characterSpacing: 0.4 }, { text: String(v), fontSize: 9.5, color: C.graf, lineHeight: 1 }], fillColor: '#ffffff' });
    p.lins.forEach((l, q) => { const alt = p.hl[q] ?? 28; ct.push(em(M, y, { table: { widths: l.map(() => u / l.length - 11.6), heights: [alt - 3.6], body: [l.map(cel)] }, layout: bordas })); y += alt; });
    if (d.obs) ct.push(em(M, y, { table: { widths: [u - 11.6], heights: [p.hObs - 3.6], body: [[cel(['Observações', d.obs])]] }, layout: bordas }));
    if (E.rodape !== false) ct.push(em(M, h - 7.5 * MM, { text: contato, font: 'Mont', italics: true, fontSize: 7.3, color: C.terra }));
  }
  const dd = { pageSize: d.papel === 'A3' ? 'A3' : 'A4', pageOrientation: orient1, pageMargins: [M, 5, M, 5], info: { title: d.titulo || 'Croqui', author: E.nome, creator: 'FMM Vistorias' }, defaultStyle: { font: 'Carlito', fontSize: 10, color: C.graf }, content: ct };
  return new Promise((ok, erro) => { try { window.pdfMake.createPdf(dd, LAYOUTS, FONTES, rec.vfs).getBlob(ok); } catch (e) { erro(e); } });
}
