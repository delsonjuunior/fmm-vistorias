// Gera o PDF do laudo direto no aparelho (pdfmake). O padrão é o layout do Modelo v0.8; as variações vêm de layout.js.
// Tipos: recebimento de imóvel, de obra e de áreas comuns. Fontes embutidas: Carlito (texto) e Montserrat (títulos).
// Gera em duas passadas: a primeira descobre o total de folhas e as páginas da ART; a segunda sai com os números certos.
import { paraWord } from './word.js';
import { TIPOS_IMOVEL, condDe, acharItem, gruposDoAmbiente, grupoDoItem, docsDe, pacote, ordenarEq, instrumento, temFissurometro, COM_MEDIDA } from './roteiro.js';
import { numerarNCs, porNum, ambientesOrdenados, nomeAmb, pavNome, plantas, plantaDoAmb, fotoLaudo, letrasAnexos, contarItens, situacaoAmb, motivoNA, docsRespondidos, listaClara, palavra, Palavra, fotosEntrega } from './laudo.js';
import { comVisita, proxRev, resolvida, resultado, fraseResultado, revisaoBase, dataRef } from './revisao.js';
import * as REV from './pdfrevisao.js';
import * as CAUT from './pdfcautelar.js';
import * as INSP from './pdfinspecao.js';
import * as INVE from './pdfinvestigacao.js';
import * as COMP from './pdfcompra.js';
import * as LOC from './pdflocacao.js';
import * as PAR from './pdfparecer.js';
import { ehPar, sincronizar, temVistoria, fotosCaps } from './parecer.js';
import { datasVist, cabe } from './pdftec.js';
import { listaNormas } from './normas.js';
import { textoNivel } from './cautelar.js';
import * as cfg from './config.js';
import * as LAY from './layout.js';
import * as CAPA from './pdfcapa.js';
import { notaIA } from './ia.js';
import { lerPos, semQuebra } from './numero.js';
import { diaFoto, quandoFoto, ondeFoto } from './fotodados.js';
import { fotosGerais } from './fotosgerais.js';
import * as IDA from './idas.js';
import { recebida, textoOrigem, resumoOrigem } from './origemfoto.js';
import { textoPar } from './parfoto.js';
import { ehAuto } from './roteiro-inspecao.js';
import { ehLoc, ehSaida } from './roteiro-locacao.js';
import { ciencias } from './locacao.js';

const MM = 72 / 25.4;
const W = 595.28, H = 841.89;
// medidas que mudam com o layout: margens, largura útil (174 mm no padrão), escala das letras e espaço entre linhas
let L, ML, MT, MB, LARG, ESC, ALT, WS3, WSD, WSL;
function aplicarLayout(l) {
  L = LAY.completo(l); [ML, MT, MB] = (LAY.MARGENS[L.margem] || LAY.MARGENS.m).map(x => x * MM);
  LARG = W - 2 * ML; ESC = LAY.LETRA[L.letra] || 1; ALT = LAY.LINHAS[L.linhas] || 1.12;
  WS3 = [(LARG - 34 * MM) / 2, 34 * MM, (LARG - 34 * MM) / 2]; WSD = [(LARG - 44 * MM) / 2, 22 * MM, 22 * MM, (LARG - 44 * MM) / 2]; WSL = [40 * MM, LARG - 40 * MM];
}
aplicarLayout();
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
const MOTIVO_TXT = { 'sem energia': 'ausência de energia elétrica', 'sem água': 'ausência de abastecimento de água', 'sem gás': 'fornecimento de gás não ligado', 'sem acesso': 'falta de acesso', 'exige ensaio específico': 'necessidade de ensaio específico', 'outro': 'outros motivos', 'sem resposta': 'falta de verificação em campo' };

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
// empresa cliente sem logo: no lugar do logo da FMM vai o nome dela, em até três linhas, e a folha sai sem marca no fundo
const soNome = nome => {
  const W1 = 1185, H1 = 642, ps = String(nome || '').trim().split(/\s+/).filter(Boolean), mede = (t, c) => { regua.font = `700 ${c}px MontPDF`; return regua.measureText(t).width; };
  const quebra = c => ps.reduce((l, p) => { const j = l.length ? `${l.at(-1)} ${p}` : p; if (l.length && mede(j, c) <= W1) l[l.length - 1] = j; else l.push(p); return l; }, []); let c = 210; while (c > 60 && (quebra(c).length > 3 || quebra(c).some(l => mede(l, c) > W1) || quebra(c).length * c * 1.15 > H1)) c -= 6;
  const l = quebra(c), y = (H1 - l.length * c * 1.15) / 2 + c * 0.86; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W1} ${H1}" width="${W1}" height="${H1}">${l.map((t, i) => `<text x="0" y="${Math.round(y + i * c * 1.15)}" font-family="Mont" font-weight="bold" font-size="${c}" fill="#B15C34">${t.replace(/[&<>"]/g, k => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[k]))}</text>`).join('')}</svg>`;
};
const SEM_MARCA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 788 530" width="788" height="530"><rect x="0" y="0" width="1" height="1" fill="none"/></svg>';
async function carregar() { const r = await recursos(); return cfg.ehCliente() ? { ...r, logo: soNome(cfg.ler().nome), simbolo: SEM_MARCA } : r; }
function recursos() {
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
    ff.push(new FontFace('MontPDF', bruto['Montserrat_400Regular.ttf'], { weight: '400' }), new FontFace('MontPDF', bruto['Montserrat_700Bold.ttf'], { weight: '700' }));   // títulos da capa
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
const medirMont = (t, size, peso) => { regua.font = `${peso} ${size}px MontPDF`; return regua.measureText(t).width; };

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
// prop: corta as bordas para chegar ao formato (foto em pé usa o formato em pé); cantos: arredondados; borda: contorno fino
const jpeg = async (blob, max = 1400, q = 0.8, acab = {}) => { const cv = await quadroFoto(blob, max, acab); return { url: cv.toDataURL('image/jpeg', q), w: cv.width, h: cv.height }; };
// foto normal e térmica do mesmo ponto numa imagem só, lado a lado e com a mesma altura. A altura é a da maior: a térmica tem poucos pontos
async function jpegPar(b1, b2, max, q, acab) {
  const c = [await quadroFoto(b1, max, acab), await quadroFoto(b2, max, acab)], h = Math.round(Math.min(max * 0.6, Math.max(...c.map(x => x.height)))), ws = c.map(x => Math.round(x.width * h / x.height)), vao = Math.round(h * 0.03), cv = document.createElement('canvas');
  cv.width = ws[0] + vao + ws[1]; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, h); g.imageSmoothingQuality = 'high'; g.drawImage(c[0], 0, 0, ws[0], h); g.drawImage(c[1], ws[0] + vao, 0, ws[1], h);
  return { url: cv.toDataURL('image/jpeg', q), w: cv.width, h, par: true };
}
async function quadroFoto(blob, max, { prop = null, cantos = false, borda = false } = {}) {
  const bmp = await createImageBitmap(blob); let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
  if (prop) { const r = sw < sh ? 1 / prop : prop; if (sw / sh > r) { sx = (sw - sh * r) / 2; sw = sh * r; } else { sy = (sh - sw / r) / 2; sh = sw / r; } }
  const k = Math.min(1, max / Math.max(sw, sh));
  const cv = document.createElement('canvas'); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
  const w = cv.width, h = cv.height, g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  const linha = borda ? Math.max(2, Math.max(w, h) * 0.0035) : 0, r = cantos ? Math.min(w, h) * 0.045 : 0;
  const contorno = d => { g.beginPath(); if (!r) g.rect(d, d, w - 2 * d, h - 2 * d); else { g.moveTo(d + r, d); g.arcTo(w - d, d, w - d, h - d, r); g.arcTo(w - d, h - d, d, h - d, r); g.arcTo(d, h - d, d, d, r); g.arcTo(d, d, w - d, d, r); g.closePath(); } };
  g.save(); if (r) { contorno(0); g.clip(); }
  g.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h); g.restore();
  if (linha) { contorno(linha / 2); g.lineWidth = linha; g.strokeStyle = '#b9aca0'; g.stroke(); }
  return cv;
}
// logo e marca d'água (alfa < 1): JPEG sobre fundo branco. Um PNG com transparência é refeito ponto a ponto a cada montagem do arquivo e, num logo grande, isso levava segundos.
async function sobreBranco(blob, max = 1000, alfa = 1) {
  const bmp = await createImageBitmap(blob), k = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.globalAlpha = alfa; g.drawImage(bmp, 0, 0, cv.width, cv.height);
  return { url: cv.toDataURL('image/jpeg', 0.94), w: cv.width, h: cv.height };
}
// PNG com transparência (assinatura, que passa por cima da linha)
async function png(blob, max = 900) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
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
    g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fillStyle = p.cor || C.terra; g.fill();
    g.lineWidth = Math.max(2, r * 0.18); g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.05)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(p.t, x, y + r * 0.05);
  }
  return { url: cv.toDataURL('image/jpeg', 0.88), w: cv.width, h: cv.height };
}

// ---------- blocos de layout ----------
const NH1 = t => (typeof t !== "string" || !/\w[-/]\w/.test(t) ? [t] : t.split(/((?:nº[ \u00a0])?\S*\w[-/]\w\S* ?)/).filter(Boolean).map(s => (/\w[-/]\w/.test(s) ? { text: s, noWrap: true } : s)));
const NH = t => (Array.isArray(t) ? t.flatMap(NH1) : typeof t === "string" && /\w[-/]\w/.test(t) ? NH1(t) : t);
const fid = fotoLaudo; // foto anotada, senão enquadrada, senão a original (que fica guardada em f.id)
const T = (text, o = {}) => ({ text, ...o });
const p = (text, o = {}) => ({ text: NH(text), style: 'p', ...o });
const h2 = (text, id) => ({ stack: L.titulo === 'faixa' ? [{ table: { widths: ['*'], body: [[{ text, style: 'h2', id, fontSize: 11.5, color: '#ffffff', fillColor: C.terra, lineHeight: 1 }]] }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 4.6, paddingBottom: () => 3.4 }, margin: [0, 0, 0, 8] }].map(t => { t.table.dontBreakRows = true; return t; })
  : L.titulo === 'limpo' ? [{ text, style: 'h2', id, margin: [0, 0, 0, 6] }]
  : [{ text, style: 'h2', id }, { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LARG, y2: 0, lineWidth: 0.6, lineColor: C.linha }], margin: [0, 2, 0, 8] }], headlineLevel: 1, margin: [0, 8, 0, 0] });
const h3 = (text, id, solto = true) => ({ text, style: 'h3', id, ...(solto ? { headlineLevel: 2 } : {}) }); // dentro de bloco inquebrável: solto = false
const ul = itens => ({ ul: itens.map(t => ({ text: NH(t), margin: [0, 0, 0, 2.6] })), markerColor: C.terra, margin: [5, 0, 0, 5], alignment: 'justify' });
const nota = text => ({ text, style: 'nota' });
const th = (t, o = {}) => ({ text: t.toUpperCase(), style: 'th', ...o });
// As duas últimas linhas de uma tabela ficam sempre juntas (não sobra uma linha sozinha na folha seguinte) e o título de grupo acompanha a primeira linha dele.
// Linhas unidas viram uma linha só, com uma tabela igual dentro: as margens negativas anulam o espaço da célula de fora.
const unir = (ls, widths, layout) => [{ colSpan: widths.length, unida: true, margin: [-7, -4.2, -7, -3.6], table: { widths, body: ls, dontBreakRows: true }, layout }, ...Array(widths.length - 1).fill('')];
function semViuva(body, widths, cab, layout) {
  if (widths.length < 2 || widths.includes('auto') || body.length - cab < 2) return body;
  const ls = body.slice(cab), out = [];
  for (let i = 0, j; i < ls.length; i = j) { j = i + 1; while (j < ls.length && ls[j - 1][0]?.colSpan === widths.length) j++; out.push(ls.slice(i, j)); }
  if (out.length > 1) { const u = out.pop(); out.at(-1).push(...u); }
  return [...body.slice(0, cab), ...out.map(b => (b.length > 1 ? unir(b, widths, layout) : b[0]))];
}
const tabela = (widths, body, o = {}) => ({ table: { headerRows: o.semCab ? 0 : 1, keepWithHeaderRows: o.semCab ? 0 : 1, widths, body: semViuva(body, widths, o.semCab ? 0 : 1, 'fmmi'), dontBreakRows: true }, layout: 'fmm', margin: [0, 1, 0, 7], ...o.extra });
const kv = linhas => { const w = [42 * MM, '*']; return { table: { widths: w, body: semViuva(linhas.map(([k, v]) => [{ text: k.toUpperCase(), style: 'kvk', margin: [0, 1.5, 0, 0] }, { text: v }]), w, 0, 'fmmkvi'), dontBreakRows: true }, layout: 'fmmkv', margin: [0, 1, 0, 7] }; };
// cartão com um número em destaque
const card = (val, rot, destaque) => ({ width: '*', table: { widths: ['*'], body: [[{ stack: [{ text: String(val), font: 'Mont', bold: true, fontSize: 18, color: destaque ? C.terra : C.graf, alignment: 'center', lineHeight: 1 }, { text: rot, fontSize: 8.3, color: C.nota, alignment: 'center', margin: [0, 2, 0, 0] }] }]] },
  layout: { hLineWidth: i => (i === 0 ? 3.7 : 0.6), vLineWidth: () => 0.6, hLineColor: i => (i === 0 ? (destaque ? C.terra : C.bege2) : C.linha), vLineColor: () => C.linha, paddingTop: () => 7, paddingBottom: () => 7, paddingLeft: () => 3, paddingRight: () => 3 } });

let ROT = null; // nomes dos status que mudam com o tipo de laudo (cautelar, inspeção predial e investigação)
let ROTR = null; // etiquetas com o resultado da revistoria
const ROT_CAUT = { c: 'SEM ANOMALIA', nc: 'COM ANOMALIA', na: 'NÃO VERIFICADO' };
const TAGS = () => ({ c: [ROT?.c || 'CONFORME', C.graf, null, C.bege2], nc: [ROT?.nc || 'NÃO CONFORME', '#fff', C.terra, C.terra], na: [ROT?.na || 'NÃO AVALIADO', C.graf, C.bege, C.bege], in: [ROT?.in || 'INEXISTENTE', C.cinza2, null, '#c8bdb5'],
  p1: ['PRIORIDADE 1', '#fff', '#A32A1E', '#A32A1E'], p2: ['PRIORIDADE 2', '#fff', C.terra, C.terra], p3: ['PRIORIDADE 3', '#fff', '#6E5F56', '#6E5F56'],
  at: ['ATENDE', C.graf, null, C.bege2], nat: ['NÃO ATENDE', '#fff', C.terra, C.terra], nap: ['NÃO SE APLICA', C.cinza2, null, '#c8bdb5'], reg: ['REGULAR', C.graf, null, C.bege2], irr: ['IRREGULAR', '#fff', C.terra, C.terra],
  q1: ['ANTES DE OCUPAR', '#fff', '#A32A1E', '#A32A1E'], q2: ['NO PRIMEIRO ANO', '#fff', C.terra, C.terra], q3: ['PODE SER PROGRAMADO', '#fff', '#6E5F56', '#6E5F56'],
  e1: ['TROCA OU REFAZIMENTO', '#fff', '#A32A1E', '#A32A1E'], e2: ['REFORMA DE UMA PARTE', '#fff', C.terra, C.terra], e3: ['REPARO PONTUAL', C.terra, null, C.terra], e4: ['INVESTIGAR ANTES', '#fff', C.graf, C.graf], e5: ['REGULARIZAR', C.graf, C.bege, C.bege],
  ac: ['CONCORDA', '#3f7a4a', null, '#3f7a4a'], ap: ['CONCORDA EM PARTE', C.graf, C.bege, C.bege], ad: ['DISCORDA', '#fff', C.terra, C.terra],
  vsim: ['VIÁVEL', '#fff', '#3f7a4a', '#3f7a4a'], vcond: ['VIÁVEL COM CONDIÇÕES', '#3f7a4a', null, '#3f7a4a'], vnao: ['NÃO RECOMENDADA', '#fff', C.terra, C.terra], vdep: ['DEPENDE DE VERIFICAÇÃO', C.graf, C.bege, C.bege],
  dr: ['RECEBIDO', C.graf, null, C.bege2], dv: ['VENCIDO', '#fff', C.terra, C.terra], dn: ['NÃO APRESENTADO', '#fff', C.terra, C.terra], dx: ['NÃO EXISTE', C.graf, C.bege, C.bege], si: ['INSPECIONADO', C.graf, null, C.bege2], sn: ['NÃO INSPECIONADO', C.graf, C.bege, C.bege], sx: ['INEXISTENTE', C.cinza2, null, '#c8bdb5'],
  hc: ['CONFIRMADA', '#fff', C.graf, C.graf], hp: ['PROVÁVEL', '#fff', C.terra, C.terra], ha: ['EM ABERTO', C.graf, C.bege, C.bege], hd: ['DESCARTADA', C.cinza2, null, '#c8bdb5'], seg: ['SEGURANÇA', '#fff', C.graf, C.graf], uso: ['USO', C.terra, null, C.terra],
  ...ROTR });
function tag(k) {
  const [t, cor, fundo, borda] = TAGS()[k];
  return { table: { body: [[{ text: t, font: 'Mont', bold: true, fontSize: 6.3, color: cor, fillColor: fundo, characterSpacing: 0.4, noWrap: true, lineHeight: 1 }]] },
    layout: { hLineWidth: () => 0.7, vLineWidth: () => 0.7, hLineColor: () => borda, vLineColor: () => borda, paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 2.2, paddingBottom: () => 1.2 } };
}
const centro = nos => ({ columns: [{ width: '*', text: '' }, ...nos.map(n => ({ width: 'auto', stack: [n] })), { width: '*', text: '' }], columnGap: 3 });
// Alinhamento vertical em células de tabela (o pdfmake não tem): estima as linhas de texto e empurra cada conteúdo para o meio da linha
const LHT = () => 10.5 * ESC * ALT, HTAG = 11.4;
const nLin = (t, larg, bold = false) => Math.max(1, Math.ceil(largura(String(t ?? ''), bold, 10.5 * ESC) / Math.max(10, larg) * 1.06));
const vc = (cel, hCel, hLinha) => (hLinha > hCel + 1 ? { stack: [cel], margin: [0, (hLinha - hCel) / 2, 0, 0] } : cel);
const hCel = (c, w) => (c && c.columns ? HTAG : typeof c === 'string' ? nLin(c, w - 14) * LHT() : c && typeof c.text === 'string' ? nLin(c.text, w - 14, c.bold) * LHT() : LHT());
const rowV = (ws, cells) => { const hs = cells.map((c, i) => hCel(c, ws[i])), H = Math.max(...hs); return cells.map((c, i) => vc(c, hs[i], H)); };

const corCab = () => (L.tabela === 'clara' ? C.bege2 : C.terra);   // contorno da linha de títulos das tabelas
const LAYOUTS = {
  fmm: {
    hLineWidth: () => 0.6, vLineWidth: () => 0.6,
    hLineColor: (i, node) => (node.table.headerRows && i <= 1 ? corCab() : C.linha),
    vLineColor: (i, node, row) => (node.table.headerRows && row === 0 ? corCab() : C.linha),
    fillColor: () => null,
    paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 4.2, paddingBottom: () => 3.6,
  },
  fmmkv: {
    hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha,
    fillColor: (row, node, col) => (col === 0 && !node.table.body[row][0].unida ? C.off : null),
    paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 4.2, paddingBottom: () => 3.6,
  },
};
// linhas unidas: o contorno de fora já é desenhado pela tabela principal
const dentroDe = o => ({ ...o, hLineWidth: (i, node) => (i > 0 && i < node.table.body.length ? 0.6 : 0), vLineWidth: (i, node) => (i > 0 && i < node.table.widths.length ? 0.6 : 0), hLineColor: () => C.linha, vLineColor: () => C.linha });
LAYOUTS.fmmi = dentroDe(LAYOUTS.fmm); LAYOUTS.fmmkvi = dentroDe(LAYOUTS.fmmkv);

// Foto numa caixa de tamanho fixo: a imagem fica centrada e a legenda sempre na mesma altura, centrada embaixo
// Na primeira passada, que só mede as folhas, entra um ponto no lugar de cada foto: fica bem mais rápido.
let RASC = false, PONTO = null;
const urlFig = im => { if (!RASC) return im.url; if (!PONTO) { const c = document.createElement('canvas'); c.width = c.height = 2; PONTO = c.toDataURL('image/jpeg', 0.5); } return PONTO; };
function figura(img, [bw, bh], legenda, fixa = false) {   // fixa: guarda a altura toda da caixa; sem isso, a legenda fica logo abaixo da foto
  const s = Math.min(bw / img.w, bh / img.h), rw = img.w * s, rh = img.h * s, sobra = fixa ? bh - rh : 0;
  return { stack: [{ image: urlFig(img), width: rw, height: rh, alignment: 'center', margin: [0, sobra / 2, 0, sobra / 2] }, legenda ? { text: legenda, style: 'leg', alignment: 'center' } : ''], unbreakable: true, margin: [0, 0, 0, 7], altFoto: rh + sobra };
}
// fotos da mesma linha com alturas diferentes: as legendas ficam na altura da mais alta
const nivelar = figs => { const m = Math.max(...figs.map(f => f.altFoto || 0)); figs.forEach(f => { const s = m - f.altFoto; if (s > 0.1) { const g = f.stack[0].margin; g[1] += s / 2; g[3] += s / 2; f.altFoto = m; } }); return figs; };
function grade(figs, porLinha, larg = LARG) {
  const linhas = [], G = 4 * MM, colW = (larg - (porLinha - 1) * G) / porLinha, vazio = { width: '*', text: '' };
  for (let i = 0; i < figs.length; i += porLinha) {
    const par = nivelar(figs.slice(i, i + porLinha));
    // última linha incompleta: as fotos ficam centralizadas na página
    const cols = par.length < porLinha ? [vazio, ...par.map(f => ({ width: colW, stack: [f] })), vazio] : par.map(f => ({ width: '*', stack: [f] }));
    linhas.push({ columns: cols, columnGap: G, unbreakable: true });
  }
  return linhas;
}
// Blocos de imagens na largura útil. fotos: [{ im, leg }]. lay: uma das grades de layout.js (as prontas ou as da empresa); destaque e termo (visível + térmica com a mesma altura) têm desenho próprio
// título junto da primeira linha do que vem depois: não sobra um título sozinho no fim da folha
// (dentro do bloco, o título não pode pedir quebra de página: o pdfmake perde o conteúdo e deixa a folha em branco)
const comTitulo = ({ headlineLevel, ...t }, blocos) => (blocos.length ? [{ stack: [t, { ...blocos[0], unbreakable: false }], unbreakable: true }, ...blocos.slice(1)] : [{ headlineLevel, ...t }]);
// par de foto normal e térmica: sozinho na linha e na largura toda, para cada imagem ter o tamanho de uma foto comum. alt: a altura em mm
const ehDuplo = f => !!f.im.par, linhaPar = (f, larg = LARG, alt = 62) => figura(f.im, [larg, alt * MM], f.leg);
function blocoFotos(fotos, lay, larg = LARG) {
  if (!fotos.length) return [];
  if (fotos.some(ehDuplo)) { const out = [], solta = l => { if (l.length) out.push(...blocoFotos(l, l.length === 1 ? [[1, 62, 0.72]] : lay, larg)); return []; }; let l = []; for (const f of fotos) if (ehDuplo(f)) { l = solta(l); out.push(linhaPar(f, larg)); } else l.push(f); solta(l); return out; }
  const G = 4 * MM, fig = (f, caixa, fixa) => figura(f.im, caixa, f.leg, fixa);
  if (lay === 'destaque') {
    const [a, b, c, ...resto] = fotos, wg = (larg - G) * 0.64, wp = larg - G - wg;
    const lado = [b, c].filter(Boolean).map(f => fig(f, [wp, 37 * MM], true));
    return [{ columns: [{ width: wg, stack: [fig(a, [wg, 82 * MM], true)] }, { width: '*', stack: lado }], columnGap: G, unbreakable: true }, ...(resto.length ? blocoFotos(resto, 'tres', larg) : [])];
  }
  if (lay === 'termo') {
    const out = [];
    for (let i = 0; i < fotos.length; i += 2) {
      const par = fotos.slice(i, i + 2);
      if (par.length < 2) { out.push(fig(par[0], [larg / 2, 70 * MM])); break; }
      const ra = par[0].im.w / par[0].im.h, rb = par[1].im.w / par[1].im.h;
      const h = Math.min(72 * MM, (larg - 3 * G) / (ra + rb));
      const cols = par.map((f, j) => ({ width: h * (j ? rb : ra), stack: [{ image: urlFig(f.im), width: h * (j ? rb : ra), height: h }, { text: f.leg || (j ? 'Imagem termográfica' : 'Imagem visível'), style: 'leg', alignment: 'center' }] }));
      out.push({ columns: [{ width: '*', text: '' }, ...cols, { width: '*', text: '' }], columnGap: G / 2, unbreakable: true, margin: [0, 0, 0, 7] });
    }
    return out;
  }
  // lin: linhas da grade, [quantas fotos, altura em mm, parte da largura]; com mais fotos, a grade se repete
  const lin = Array.isArray(lay) ? lay : LAY.acharGrade(lay).lin || LAY.gradeAuto(fotos), out = [];
  for (let i = 0, k = 0; i < fotos.length; k++) {
    const [n, h, parte = 1] = lin[k % lin.length], par = fotos.slice(i, i + n); i += n;
    if (n > 1) out.push(...grade(par.map(f => fig(f, [(larg - (n - 1) * G) / n, h * MM])), n, larg));
    else if (parte < 1) out.push({ columns: [{ width: '*', text: '' }, { width: larg * parte, stack: [fig(par[0], [larg * parte, h * MM])] }, { width: '*', text: '' }], unbreakable: true });
    else out.push(fig(par[0], [larg, h * MM]));
  }
  return out;
}

// letras do miolo na escala do layout (as muito pequenas não diminuem); a capa e o sumário ficam de fora
const escFonte = fs => (ESC < 1 ? Math.max(fs * ESC, Math.min(fs, 7)) : fs * ESC);
// Em texto justificado o pdfmake abre espaço entre dois trechos vizinhos mesmo quando não há espaço entre eles ("Nome , CPF"). A pontuação passa para o trecho anterior.
// Devolve listas novas: as listas do conteúdo podem ser as mesmas do catálogo ou da vistoria, que não podem mudar.
function colar(n) {
  if (typeof n === 'string') return semQuebra(n);
  if (Array.isArray(n)) return n.map(colar);
  if (!n || typeof n !== 'object') return n;
  if (typeof n.text === 'string') n.text = semQuebra(n.text);
  if (Array.isArray(n.text)) {
    const l = colar(n.text), ler = x => (typeof x === 'string' ? x : typeof x?.text === 'string' && !x.fontSize && !x.font ? x.text : ''), com = (x, t) => (typeof x === 'string' ? t : { ...x, text: t }); let mudou = false;
    for (let i = 1; i < l.length; i++) { const a = ler(l[i - 1]), b = ler(l[i]), m = /\S$/.test(a) && b.match(/^[,.;:!?)]+/); if (m) { l[i - 1] = com(l[i - 1], a + m[0]); l[i] = com(l[i], b.slice(m[0].length)); mudou = true; } }
    n.text = mudou ? l.filter(x => x !== '' && x?.text !== '') : l;
  }
  ['stack', 'columns', 'ul', 'ol'].forEach(k => { if (n[k]) n[k] = colar(n[k]); }); if (n.table?.body) n.table.body = colar(n.table.body);
  return n;
}
function escalar(no, vistos = new Set()) {
  if (!no || typeof no !== 'object' || vistos.has(no) || no.semEscala) return; vistos.add(no);
  if (Array.isArray(no)) { no.forEach(x => escalar(x, vistos)); return; }
  if (typeof no.fontSize === 'number' && no.fontSize > 1) no.fontSize = escFonte(no.fontSize);
  ['text', 'stack', 'columns', 'ul', 'ol'].forEach(k => { if (typeof no[k] === 'object') escalar(no[k], vistos); });
  if (no.table) escalar(no.table.body, vistos);
}
const ESTILOS = () => { const e = estilosBase(); if (ESC !== 1) Object.values(e).forEach(x => { if (x.fontSize && !(x === e.th && ESC > 1)) x.fontSize = escFonte(x.fontSize); }); if (L.tabela === 'clara') Object.assign(e.th, { color: C.terra, fillColor: C.terraClaro }); return e; };   // cabeçalho de tabela não aumenta: as colunas são estreitas e as palavras partiriam
const estilosBase = () => ({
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
// layout: modelo a usar no lugar do que está escolhido (tela de ajustes); saida: recebe o total de folhas, a folha de cada item e a da primeira ficha.
// Se etapa() lançar um erro, a montagem para ali (é assim que a tela de ajustes desiste de uma prévia que já ficou velha).
// Monta o arquivo. O getBlob do pdfmake não avisa quando dá erro no meio: a promessa ficaria aberta e travaria a fila.
const arquivo = doc => new Promise((ok, erro) => { const d = doc.getStream(), partes = []; d.on('data', x => partes.push(x)); d.on('end', () => ok(new Blob(partes, { type: 'application/pdf' }))); d.on('error', erro); d.end(); });
// Um PDF de cada vez: cores, medidas e modelo de layout valem para o arquivo inteiro. Quem pedir outro enquanto isso espera na fila.
let fila = Promise.resolve();
const naFila = f => (...a) => { const r = fila.then(() => f(...a)); fila = r.catch(() => {}); return r; };
export const gerarPDF = naFila(montarPDF), gerarFolhaCroqui = naFila(montarFolhaCroqui);
// peças do laudo usadas também na proposta, no recibo (pdfproposta.js) e no relatório da assessoria (pdfassessoria.js)
export const KIT = { colar, carregar, aplicarCores, aplicarLayout, jpeg, sobreBranco, png, arquivo, naFila, onda, card, tag, blocoFotos: (...a) => { RASC = false; return blocoFotos(...a); }, FONTES, C, MM, W, H, get LAYOUTS() { return LAYOUTS; }, estilos: () => ESTILOS(), h2: (...a) => h2(...a), ul: (...a) => ul(...a), kv: (...a) => kv(...a), tabela: (...a) => tabela(...a), th: (...a) => th(...a), medidas: () => ({ L, ML, MT, MB, LARG, ESC, ALT }) };
async function montarPDF(v, { lerFoto, etapa = () => {}, so = null, previa = false, layout = null, saida = null, word = false }) {
  v = { pacotes: [], pavs: [], historico: [], ...v }; // vistorias de versões anteriores
  const par = ehPar(v); if (par) { v.parecer = structuredClone(v.parecer); v.cit = structuredClone(v.cit || {}); sincronizar(v); }   // citações com o número atual de cada foto e ficha
  if (previa) { v.assinatura = null; if (v.artAss) v.artAss = { ...v.artAss, on: false }; }   // prévia: sem nenhuma assinatura de quem responde pelo laudo
  etapa('Carregando fontes e modelo…');
  const rec = await carregar();
  const E = cfg.ler();
  aplicarCores(E.cor, E.cor2); aplicarLayout(layout || LAY.doLaudo(v, E));
  const iaNota = [notaIA(v, E)].filter(Boolean);   // avisa, no item 3, que houve apoio de IA na redação
  const caut = v.tipoLaudo === 'cautelar', via = caut && v.cautelar?.objeto === 'viario';
  const TEC = { inspecao: INSP, patologia: INVE, compra: COMP, locacao: LOC, parecer: PAR }[v.tipoLaudo] || null, Doc = Palavra(v);   // tipos com capítulos próprios. Doc: "Laudo", "Parecer"…
  const loc = ehLoc(v), sai = ehSaida(v);   // vistoria de locação; sai: a de saída, comparada com a entrada feita no app
  const P = TEC ? TEC.perfil?.(v) || TEC.PERFIL : caut ? CAUT.PERFIS[via ? 'viario' : 'edificacao'] : (PERFIS[v.tipoLaudo] || PERFIS.recebimento);
  ROT = TEC ? P.rotulos : caut ? ROT_CAUT : null;
  const nums = numerarNCs(v);
  const ncsOrd = [...v.ncs].sort(porNum(nums));
  const ordem = ambientesOrdenados(v);
  const ambs = ordem.filter(a => a.tipo !== 'G');          // ambientes e pacotes, na ordem do percurso
  const ambsU = ambs.filter(a => a.tipo !== 'P');          // só os ambientes (sem os pacotes)
  const pacs = ambs.filter(a => a.tipo === 'P');
  const c = v.cliente, im = v.imovel, vi = v.vistoria, r = v.responsavel, op = v.opcionais || {};
  const ti = TIPOS_IMOVEL.find(t => t.id === im.tipo) || TIPOS_IMOVEL[0];
  const fem = /engenheira|arquiteta|tecnóloga|técnica/i.test(r.titulo || '');
  const com = (sep, ...l) => l.filter(t => String(t ?? '').trim()).join(sep), respTxt = com(' ', r.titulo, r.nome);   // o que não foi preenchido não deixa sinal sobrando
  // Responsável técnico da empresa (fixo, tela Empresa) × quem fez a vistoria e o laudo (r), que pode ser outro profissional da equipe
  const rt = E.resp, femRT = /engenheira|arquiteta|tecnóloga|técnica/i.test(rt.titulo || ''), rtTxt = com(' ', rt.titulo, rt.nome);
  const difRT = !!(r.nome && rt.nome && r.nome.trim() !== rt.nome.trim());
  const autorEng = cfg.pessoaDo(r, E);
  const soAut = difRT && !!autorEng?.assinaSozinho;   // assina sozinho(a): sai só a assinatura de quem elaborou
  const contato = [E.nome, E.site, E.telefone].filter(Boolean).join(' · ');
  const rev = comVisita(v), RV = v.revistoria || {};   // rev: há resultado de uma nova ida ao local (a revisão que só corrige o texto sai como o laudo anterior)
  ROTR = loc ? { ...REV.etiquetas(v, C), ...REV.etiquetasMud(C) } : REV.etiquetas(v, C);
  const nomeA = a => nomeAmb(v, a);
  const tituloAmb = a => (a?.tipo === 'P' ? `Pacote ${a.pac} · ${a.nome}` : a ? nomeA(a) : '');

  // identidade visual
  etapa('Preparando a identidade visual…');
  let logo, marca; const ALFA = L.marca === 'media' ? 0.11 : 0.06;
  const blobLogo = E.logoId ? await lerFoto(E.logoId) : null;
  if (blobLogo) { logo = await sobreBranco(blobLogo); marca = await sobreBranco(blobLogo, 1000, ALFA); }
  else {
    const svgL = rec.logo.replace(/#B15C34/gi, C.terra);
    logo = { svg: svgL, w: 1, h: 0.62 };
    marca = { svg: rec.simbolo.replace(/fill="#B15C34"/gi, `fill="${C.terra}" fill-opacity="${ALFA}"`), w: 1, h: 0.62 };
  }
  const logoNo = (larg, alt) => { if (logo.svg) return { svg: logo.svg, width: larg }; const k = Math.min(larg / logo.w, alt / logo.h); return { image: urlFig(logo), width: logo.w * k, height: logo.h * k }; };

  // fotos
  etapa('Preparando as fotos…');
  const img = {};
  const ncsFotos = so ? ncsOrd.filter(n => n.id === so) : ncsOrd;
  const usados = (v.equipamentos || []).map(id => cfg.equipamento(id)).filter(Boolean), eqs = so ? [] : ordenarEq([...usados]);
  const idsArt = so ? [] : [...(op.art ? v.artFotos || [] : []), ...(v.anexos || []).flatMap(a => a.pags)].map(f => f.id);   // páginas da ART e dos outros anexos
  const saem = [...ncsFotos.flatMap(n => [...n.fotos, ...(rev ? n.rev?.fotos || [] : [])]),
    ...(so ? [] : [...ambs.flatMap(fotosGerais), ...(op.fotosImovel ? v.fotosImovel || [] : []), ...(caut ? [...(v.fotosObra || []), v.cautelar.situacao?.img].filter(Boolean) : []), ...(TEC === INVE ? (v.invest?.ens || []).flatMap(e => e.fotos || []) : []), ...(loc ? [...ambs.flatMap(a => a.ent?.fotos || []), ...fotosEntrega(v)] : []), ...fotosCaps(v)])];
  const ids = saem.map(fid), termica = new Map(saem.filter(f => f.term).map(f => [fid(f), fid(f.term)]));
  const total = ids.length + idsArt.length + eqs.filter(e => e.fotoId).length;
  let k = 0;
  const [ladoFoto, qFoto] = LAY.FOTO[L.qualidade] || LAY.FOTO.m, acab = { prop: LAY.PROP[L.prop], cantos: L.cantos === 'redondos', borda: L.borda }, idSit = caut && v.cautelar.situacao?.img ? fid(v.cautelar.situacao.img) : null;
  const naGrade = new Set([...ambs.flatMap(a => { const l = fotosGerais(a); return l.length > 1 || sai ? [...l, ...(a.ent?.fotos || [])].map(fid) : []; }), ...(loc ? fotosEntrega(v).map(fid) : [])]);   // saem pequenas, em grade: menos pontos, e o PDF não fica pesado
  for (const id of ids) { etapa(`Preparando as fotos… ${++k} de ${total}`); const b = await lerFoto(id), t = b && termica.has(id) ? await lerFoto(termica.get(id)) : null; if (b) img[id] = await (t ? jpegPar(b, t, ladoFoto, qFoto, acab) : jpeg(b, naGrade.has(id) ? Math.min(ladoFoto, 1150) : ladoFoto, qFoto, id === idSit ? {} : acab)); }
  // foto da capa: a escolhida no laudo; senão a primeira do imóvel; senão a primeira foto geral de um ambiente
  let fotoCapa = null;
  const daCapa = [...(v.fotosImovel || []), ...(v.fotosObra || []), ...ambs.flatMap(fotosGerais), ...fotosCaps(v)].find(f => f.id === v.fotoCapa);
  if (CAPA.usaFoto(L) && !so) for (const id of [daCapa ? fid(daCapa) : v.fotoCapa, ...(op.fotosImovel !== false ? (v.fotosImovel || []).map(fid) : []), ...ambs.flatMap(a => fotosGerais(a).map(fid)), ...fotosCaps(v).map(fid)].filter(Boolean)) { const b = await lerFoto(id); if (b) { fotoCapa = await jpeg(b, 1900, 0.84); break; } }
  for (const id of idsArt) { etapa(`Preparando as fotos… ${++k} de ${total}`); const b = await lerFoto(id); if (b) img[id] = await jpeg(b, 2339, 0.86); }
  for (const e of eqs) if (e.fotoId) { etapa(`Preparando as fotos… ${++k} de ${total}`); const b = await lerFoto(e.fotoId); if (b) img[e.fotoId] = await jpeg(b, 500, 0.8); }
  // croquis: a planta geral e a de cada pavimento, cada uma com os pinos das NCs dos seus ambientes
  const croquis = [];
  if (op.croqui && !so) for (const pq of plantas(v)) {
    const b = await lerFoto(pq.planta.id); if (!b) continue;
    const daqui = ncsOrd.filter(n => { const a = v.ambientes.find(x => x.id === n.ambId); return a && plantaDoAmb(v, a) === pq.planta; });
    const bMed = pq.planta.idMed ? await lerFoto(pq.planta.idMed) : null;
    croquis.push({ ...pq, ncs: daqui, img: await croqui(b, daqui.filter(n => n.croqui).map(n => ({ ...n.croqui, t: nums[n.id].slice(3), cor: resolvida(v, n) ? '#3f7a4a' : '' })), !!pq.planta.desenho), imgMed: bMed ? await croqui(bMed, [], true) : null, imgsDet: [] });
    for (const id of pq.planta.idsDet || []) { const d = await lerFoto(id); if (d) croquis.at(-1).imgsDet.push(await jpeg(d, 2000, 0.9)); }
  }
  let assin = null, assOc = null, assRT = null;
  if (v.assinatura?.id && !so) { const b = await lerFoto(v.assinatura.id); if (b) assin = await png(b); }
  const engRT = E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0];
  if (difRT && !soAut && engRT?.assinaturaId && !so && !previa) { const b = await lerFoto(engRT.assinaturaId); if (b) assRT = await png(b); }
  const mAss = v.assinatura?.meta || null, mRT = engRT?.assinaturaMeta || null, mOc = v.cautelar?.assOcupante?.meta || null;
  let assArt = null, mArt = null;   // assinatura do RT na última página da ART (opcional, quando a ART enviada não está assinada)
  if (op.art && v.artAss?.on && !so) { const idA = engRT?.assinaturaId || v.assinatura?.id; mArt = engRT?.assinaturaId ? engRT.assinaturaMeta : v.assinatura?.meta; if (idA) { const b = await lerFoto(idA); if (b) assArt = await png(b); } }
  if (caut && v.cautelar?.assOcupante?.id && !so) { const b = await lerFoto(v.cautelar.assOcupante.id); if (b) assOc = await png(b); }
  let assCi = null; if (ehAuto(v) && v.inspecao.auto.ass?.id && !so) { const b = await lerFoto(v.inspecao.auto.ass.id); if (b) assCi = await png(b); }   // ciência do responsável legal, na autovistoria
  const assLoc = {}; if (loc && !so) for (const x of ciencias(v)) if (x.img) { const b = await lerFoto(x.img); if (b) assLoc[x.id] = await png(b); }   // ciência das partes, na locação

  const fotosImovel = op.fotosImovel ? (v.fotosImovel || []).filter(f => img[fid(f)]) : [];
  const fotosObra = caut ? (v.fotosObra || []).filter(f => img[fid(f)]) : [], imgSit = caut && v.cautelar.situacao?.img ? img[fid(v.cautelar.situacao.img)] || null : null;
  const fotosAmb = ambsU.flatMap(a => fotosGerais(a).filter(f => img[fid(f)]).map(f => ({ a, f })));   // fotos gerais, com o ambiente de cada uma
  const nr = s => lerPos(s);
  const medidos = op.areas && !caut && !TEC ? ambsU.filter(a => COM_MEDIDA.includes(a.tipo)).map(a => ({ a, ar: nr(a.med?.ar), l: nr(a.med?.l), c: nr(a.med?.c), pd: nr(a.med?.pd), lp: nr(a.med?.lp), cp: nr(a.med?.cp), ex: (a.med?.extra || []).map(p => ({ l: nr(p.l), c: nr(p.c) })).filter(p => p.l && p.c) })).filter(x => (x.l && x.c) || x.ar) : [];
  const areaDe = x => x.ar ?? ((x.l || 0) * (x.c || 0) + x.ex.reduce((t, p) => t + p.l * p.c, 0));
  const areaTot = medidos.reduce((s, x) => s + areaDe(x), 0);
  const artPags = op.art ? (v.artFotos || []).filter(f => img[f.id]) : [];
  const temOc = caut && !!((v.cautelar?.ocupante && !['nao', 'aus'].includes(v.cautelar.acesso)) || assOc);
  const naPlanta = n => !!n.croqui && croquis.some(cq => cq.ncs.includes(n));   // a ficha está marcada em alguma planta do laudo
  const temA = !!op.art, temCq = croquis.length > 0, temB = croquis.some(q => q.imgMed || q.imgsDet.length), temD = temOc || (loc && v.loc.cie !== 'nao');
  const outros = so ? [] : (v.anexos || []).map(a => ({ ...a, t: semPonto(a.t) || 'Documento', pags: a.pags.filter(p => img[p.id]) })).filter(a => a.pags.length);
  // [chave, nome no encerramento, título no sumário e na folha]
  const ANX = [temA && ['art', 'ART', 'Anotação de Responsabilidade Técnica (ART)'], temB && (croquis.some(q => q.imgMed) ? (croquis.some(q => q.imgsDet.length) ? ['croqui', 'Croqui de medidas e escadas', 'Croqui de medidas e detalhe das escadas'] : ['croqui', 'Croqui de medidas', 'Croqui de medidas e áreas']) : ['croqui', 'Detalhe das escadas', 'Detalhe das escadas']), temD && loc ? ['termo', 'Ciência das partes', 'Ciência das partes'] : temD && ['termo', `Termo de ${via ? 'acompanhamento' : 'autorização de acesso'}`, via ? 'Termo de acompanhamento da vistoria' : 'Termo de autorização de acesso e de acompanhamento'], ...outros.map(a => [a.id, a.t, a.t])].filter(Boolean);
  const LET = letrasAnexos(ANX.map(a => a[0])), anexos = ANX.map(a => `${LET.get(a[0])} – ${a[1]}`), titAnexo = k => `Anexo ${LET.get(k)} — ${ANX.find(a => a[0] === k)[2]}`;
  const nFotos = ids.filter(id => img[id]).length;

  // contagens: previstos (o que existe no local), verificados e não avaliados. nNCi: itens com ficha (um item pode ter mais de uma)
  const { ver: nVer, prev: nPrev, nao: nNA, c: nC, nc: nNCi, inex: nIN } = contarItens(v), naoVistos = ambsU.filter(a => situacaoAmb(a, v) === 'nao'), vistos = ambsU.filter(a => !naoVistos.includes(a));
  const verTxt = !nVer ? 'nenhum item foi verificado' : nVer < nPrev ? `${nVer === 1 ? 'foi verificado 1' : `foram verificados ${nVer}`} dos ${nPrev} itens previstos` : nPrev === 1 ? 'foi verificado o único item previsto' : `foram verificados todos os ${nPrev} itens previstos`;
  const naMotivos = new Set(), ensaio = [];
  for (const a of v.ambientes) for (const g of gruposDoAmbiente(a, v)) for (const i of g.itens) {
    const s = a.itens[i.id] || {}, mot = motivoNA(s);
    if (s.s === 'NA' || !s.s) { naMotivos.add(MOTIVO_TXT[mot] || mot); if (/ensaio/.test(mot)) ensaio.push(`${inicialMin(i.o.split(/[:(]/)[0].trim())} (${a.tipo === 'G' || a.tipo === 'P' ? a.nome.toLowerCase() : nomeA(a)})`); }
  }
  const nNC = v.ncs.length;
  const seg = ncsOrd.filter(n => n.destaque === 'seg').map(n => nums[n.id]);
  const uso = ncsOrd.filter(n => n.destaque === 'uso').map(n => nums[n.id]);
  const porSistema = {};
  for (const n of v.ncs) { const g = grupoDoItem(n.itemId); if (g) porSistema[g.nome] = (porSistema[g.nome] || 0) + 1; }
  const top = Object.entries(porSistema).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, q]) => `${s.toLowerCase()} (${q})`);
  const docs = docsDe(v);
  // o laudo só cita como base da conformidade o documento que foi recebido: sem o memorial, não há como dizer que o imóvel está de acordo com ele
  const BASE_DOC = { recebimento: [['memorial', 'o memorial descritivo']], obra: [['contrato', 'o contrato'], ['projetos', 'o projeto'], ['memorial', 'o memorial descritivo']], areas: [['memorial', 'o memorial descritivo'], ['projetos', 'os projetos']] }[v.tipoLaudo] || [];
  const bases = BASE_DOC.filter(([k]) => v.documentos[k]).map(x => x[1]), normasAp = 'as normas técnicas aplicáveis', areaDoc = !!v.documentos[v.tipoLaudo === 'obra' ? 'projetos' : 'memorial'];
  const conforme = lista([...bases, normasAp]), contra = bases.length ? `${bases.join(', ')} ou ${normasAp}` : normasAp;
  // situação de cada sistema da unidade, somando os ambientes: verificado, previsto sem verificação (com os motivos) ou inexistente
  const SIS = new Map();
  for (const a of v.ambientes) if (a.tipo !== 'P') for (const g of gruposDoAmbiente(a, v)) { if (g.id === 'geral') continue; const o = SIS.get(g.id) || { nome: g.nome.toLowerCase(), ver: 0, nao: 0, mot: new Set() }; SIS.set(g.id, o); for (const i of g.itens) { const s = a.itens[i.id] || {}; if (s.s === 'C' || s.s === 'NC') o.ver++; else if (s.s !== 'IN') { o.nao++; o.mot.add(motivoNA(s)); } } }
  const sisVer = [...SIS.values()].filter(o => o.ver), sisNao = [...SIS.values()].filter(o => !o.ver && o.nao);
  const pacNomes = v.pacotes.map(pacote).filter(Boolean);
  const ncsPorAmb = ordem.map(a => ({ a, ncs: ncsOrd.filter(n => n.ambId === a.id) })).filter(x => x.ncs.length);
  const cidade = (im.cidade || E.cidade || '').split('/')[0].trim();
  const execNome = semPonto(im.construtora);
  // revistoria: resultado de cada ficha do laudo anterior e o que continua em aberto
  const RES = resultado(v), aberta = n => !resolvida(v, n), pend = ncsOrd.filter(aberta), revAnt = rev ? revisaoBase(v) : null;

  // contratante: tratamento, gênero, documento. Sem tratamento escolhido, sai só o nome, sem adivinhar o gênero
  const trat = c.tratamento || '';
  const cFem = trat === 'Sra.' || trat === 'Empresa';
  const nomeC = (c.nome || '').trim();
  const quem = trat === 'Empresa' ? `A empresa ${nomeC || '__________'}` : trat === 'Condomínio' ? `O ${nomeC || 'condomínio __________'}` : trat ? `${cFem ? 'A' : 'O'} ${trat} ${nomeC || '__________'}` : nomeC || 'O contratante';
  const docC = formatarDoc(c.cpf), tipoDoc = docC.replace(/\D/g, '').length === 14 ? 'CNPJ' : 'CPF';
  const repr = ['Empresa', 'Condomínio'].includes(trat) && c.repr?.trim() ? `${cFem ? 'representada' : 'representado'} por ${semPonto(c.repr.trim())}, ` : '';   // "representado por Maria Souza, síndica, "
  const inscDoc = c.exibirCpf && docC ? (trat ? `${cFem ? 'inscrita' : 'inscrito'} no ${tipoDoc} sob o nº ${docC}` : `${tipoDoc} nº ${docC}`) : '';
  const condTxt = condDe(c.condicao, trat);
  const local = [im.endereco, im.unidade, im.cidade].map(s => String(s || '').trim()).filter(Boolean).join(', ');

  // "Foto 3 — porta da sala · 12/12/2026, 10h32 · -23.96083, -46.33361". A hora e o local entram se o laudo pedir; só a data, se o layout pedir.
  // Vale o dia em que a foto foi tirada. A data da vistoria só é usada em foto que não traz o dia, e só se o layout pede a data
  const maisIdas = IDA.varias(v);   // com mais de uma ida ao local, a foto de outro dia sempre mostra a data
  // Foto que não foi tirada pela equipe diz sempre de quem veio e de quando é. O par diz qual é a normal e qual é a térmica
  const quandoOnde = (f, d) => { const dia = diaFoto(f) || d, q = recebida(f) ? textoOrigem(f) : op.fotoHora && f?.em ? quandoFoto(f) : ((L.legData || sai) && dia) || (maisIdas && diaFoto(f) && dia !== d) ? dataBR(dia) : '', o = op.fotoLocal ? ondeFoto(f) : ''; return `${q ? `\u00a0· ${q}` : ''}${o ? `\u00a0· ${o}` : ''}`; };
  const doPar = f => (f.term && img[fid(f)]?.par ? textoPar(f) : ''), comPar = (t, f) => (doPar(f) ? `${t.replace(/[.\s]+$/, '')}. ${doPar(f)}` : t);
  const legFoto = (num, f, d = vi.data, rot = 'Foto') => (f.leg || recebida(f) || !doPar(f) ? comPar(`${rot} ${num}${f.leg ? ` — ${f.leg}` : ''}${quandoOnde(f, d)}`, f) : `${rot} ${num} — ${doPar(f)}${quandoOnde(f, d)}`);
  // foto geral do ambiente. Na revisão, a que foi tirada em outro dia leva a data, para não se confundir com as da primeira vistoria
  const legGeral = (f, t = f.leg || 'Foto geral') => { const q = quandoOnde(f, vi.data), dia = diaFoto(f); return comPar(`${t}${q || (rev && dia && dia !== vi.data ? `\u00a0· ${dataBR(dia)}` : '')}`, f); };

  // ===== monta o documento (chamado nas duas passadas) =====
  function montar(info) {
    const ct = []; RASC = !info.total && !so;
    const folhas = info.total ? String(info.total) : '00';
    // dados e peças de layout para os módulos da cautelar, da inspeção e da investigação (o resto entra mais abaixo)
    const X = { letraAnexo: k => LET.get(k), titAnexo, v, P, E, im, vi, ti, via, caut, quem, eqs, local, fotosImovel, fotosObra, imgSit, temCq, ncsPorAmb, nomeA, nomeC, trat, condTxt, dataBR, semPonto, inicialMin, inicialMai, porQuem, lista, pl, C, MM, LARG, T, p, ul, h3, th, tabela, kv, tag, centro, rowV, card, nums, ncsOrd, rev, hoje, nVer, nPrev, nNA, nNC, ordem, vistos, gruposDoAmbiente };

    // ===== CAPA ===== (o desenho de cada modelo está em pdfcapa.js)
    const mostra = k => L.capaMostra.includes(k), endC = [im.endereco, im.cidade].filter(Boolean).join(' – ');
    const alvoCapa = () => {
      const cli = { rot: 'CONTRATANTE', nome: nomeC || '—', corpo: 23, linhas: [] };
      if (!mostra('end')) return mostra('cli') ? cli : null;
      const k = TEC ? { ...TEC.capa(X), dir: true } : caut ? { rot: via ? 'VIA PÚBLICA VISTORIADA' : 'IMÓVEL VISTORIADO', nome: [im.endereco, !via && im.unidade].filter(Boolean).join(', ') || '—', corpo: 19, linhas: [im.cidade, nomeC && `Contratante: ${nomeC}`] }
        : mostra('cli') ? { ...cli, linhas: [im.empreendimento, im.unidade, endC] } : { rot: 'IMÓVEL VISTORIADO', nome: im.empreendimento || im.endereco || '—', corpo: 19, linhas: [im.unidade, im.empreendimento ? endC : im.cidade] };
      if (!k.nome || (!mostra('cli') && k.rot === 'CONTRATANTE')) return null;   // parecer sem local nem processo
      return { ...k, corpo: k.corpo || (k.nome.length > 44 ? 15 : 19), linhas: mostra('cli') ? k.linhas : k.linhas.filter(l => !/^Contratante: /.test(l || '')) };
    };
    const KC = { L, C, MM, W, H, doc: Doc, logoNo, onda: ondaCapa, medir: medirMont, sobre: P.sobre || 'LAUDO TÉCNICO DE VISTORIA DE', titulo: P.capa, sub: P.sub(ti, v), num: v.numero, rev: v.revisao, foto: fotoCapa, alvo: alvoCapa(), respLarg: cidade.length > 8 ? 99 : 111,
      resp: [[femRT ? 'RESPONSÁVEL TÉCNICA' : 'RESPONSÁVEL TÉCNICO', com('\n', rtTxt, rt.crea)], ...(difRT ? [['ELABORADO POR', com('\n', respTxt, r.crea)]] : [])],
      emissao: ['EMISSÃO', `${cidade || '________'}, ${extenso(hoje()).replace(/ de (\d{4})$/, '\u00a0de\u00a0$1')}`], site: E.site || '', contatos: [E.email, E.telefone].filter(Boolean).join(' · ') };
    ct.push(...CAPA.capa(KC), { text: '', pageBreak: 'after' });
    const iMiolo = ct.length, novaFolha = () => (L.partes === 'livre' ? [] : [{ text: '', pageBreak: 'after' }]), quebra = () => (L.partes === 'livre' ? [] : [{ text: '', pageBreak: 'before' }]);

    // ===== TEXTOS PRÓPRIOS =====
    const dadosTxt = { contratante: nomeC, 'imóvel': [im.empreendimento, im.unidade].filter(Boolean).join(', '), 'endereço': endC, 'número': v.numero, 'revisão': v.revisao, 'data da vistoria': vi.data ? dataBR(vi.data) : '', 'data de emissão': dataBR(hoje()), 'quem elaborou': respTxt, 'responsável técnico': rtTxt, ART: r.art, empresa: E.nome, cidade };
    const corpoSecao = s => LAY.blocosDe(LAY.preencher(s.txt, dadosTxt)).map(b => (b.ul ? ul(b.ul) : p(b.p)));
    const secIni = LAY.secoesDe(L, v.tipoLaudo, 'ini'), secFim = LAY.secoesDe(L, v.tipoLaudo, 'fim');

    // ===== APRESENTAÇÃO =====
    if (L.apresentacao) ct.push(
      { text: 'APRESENTAÇÃO', style: 'tocT', id: 'apres' },
      p(cfg.textoApresentacao(E, rt)), ...[REV.apresentacao(X)].filter(Boolean).map(t => p(t)),
      TEC ? { stack: [p(TEC.apresentacao(X)), ...TEC.resumo(X)] } : caut ? p(CAUT.apresentacao(X)) : p(`O presente laudo apresenta os resultados da vistoria de recebimento realizada em ${IDA.datasIdas(v)} no imóvel identificado no item 1. ${P.apres2} O laudo reúne as não conformidades constatadas, com a localização e o registro fotográfico de cada uma, para subsidiar o contratante no recebimento ${P.objDe}.`),
      ...(secIni.length ? [] : novaFolha()),
    );
    secIni.forEach((s, i) => ct.push({ ...h2(s.tit, `pi${i}`), ...(i || L.apresentacao ? { margin: [0, 14, 0, 0] } : {}) }, ...corpoSecao(s), ...(i === secIni.length - 1 ? novaFolha() : [])));

    // ===== SUMÁRIO =====
    const N = rev ? { an: 10, co: 11, en: 12 } : { an: 9, co: 10, en: 11 }; // com a revistoria, o item 9 é o resultado dela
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
    // textos próprios que saem antes do encerramento: ganham o número dele, e o encerramento vai para a frente
    const iEnc = sum.findIndex(x => /^\d+\. Encerramento/.test(x[0]));
    if (secFim.length && iEnc >= 0) { const n0 = parseInt(sum[iEnc][0], 10); sum[iEnc] = [`${n0 + secFim.length}. Encerramento`, ...sum[iEnc].slice(1)]; sum.splice(iEnc, 0, ...secFim.map((s, i) => [`${n0 + i}. ${s.tit.trim()}`, `px${i}`, 1])); }
    if (!L.legenda && sum[0][1] === 'controle') sum[0] = ['Folha de controle', ...sum[0].slice(1)];
    const idAnexo = k => (k === 'art' && artPags.length ? 'art0' : `anx-${k}`);
    if (ANX.length) sum.push(['Anexos', idAnexo(ANX[0][0]), 0], ...ANX.map(([k]) => [titAnexo(k), idAnexo(k), 2]));
    // pontilhado na linha de base, começando logo depois do texto
    const PGW = 10 * MM, ls = L.sumSub ? sum : sum.filter(x => !(x[2] === 2 && /^s\d/.test(x[1])));   // sem subitens: ficam os itens e os anexos
    // na inspeção e na investigação o sumário é maior: quando passaria de uma folha, as linhas ficam mais juntas
    const mSum = n => (n === 0 ? 12 : n === 2 ? 4.5 : 7), hLin = x => (x[2] === 2 ? 14.4 : 15.4) * ESC * ALT / 1.12, altFolha = Math.round(H - MT - MB - 10.6), junto = L.partes === 'livre' && ct.length > iMiolo, hSum = ls.reduce((t, x) => t + hLin(x), junto ? 52 + 5 * MM : 52), hMar = ls.reduce((t, x) => t + mSum(x[2]), 0), kSum = TEC || L.partes === 'livre' ? Math.min(1, Math.max(0.25, (altFolha - hSum) / hMar)) : 1;
    const guia = { pont: { lineWidth: 1, lineColor: C.cinza2, dash: { length: 0.8, space: 2.2 }, lineCap: 'round' }, trac: { lineWidth: 0.6, lineColor: C.cinza2, dash: { length: 3.4, space: 2.4 } }, linha: { lineWidth: 0.5, lineColor: C.bege2 } }[L.sumGuia];
    info.sum = (hSum + hMar + 14 * MM) / (H - MT - MB);
    if (L.sumario) ct.push({ text: 'SUMÁRIO', style: 'tocT', id: 'sumario', ...(junto ? { headlineLevel: 5, margin: [0, 9 * MM, 0, 6 * MM] } : {}) }, ...ls.map(([t, id, n]) => {
      const fs = (n === 2 ? 10.2 : 11) * ESC, bold = n !== 2, ind = n === 2 ? 7 * MM : 0;
      const tw = largura(t, bold, fs), colW = LARG - ind - PGW;
      const desce = fs * ALT - fs * 0.75 + 0.6; // do pé da linha até a linha de base
      return { semEscala: true, margin: [ind, mSum(n) * kSum, 0, 0], unbreakable: true, columns: [
        { width: colW, stack: [{ text: t, bold, fontSize: fs, linkToDestination: id }, ...(guia && tw + 10 < colW - 4 ? [{ canvas: [{ type: 'line', x1: tw + 5, y1: 0, x2: colW - 4, y2: 0, ...guia }], margin: [0, -desce, 0, desce] }] : [])] },
        { width: '*', text: '00', pageReference: id, noWrap: true, font: 'Mont', bold: true, fontSize: 10 * ESC, color: C.terra, alignment: 'right', margin: [0, fs - 10 * ESC + 0.6, 0, 0] }], columnGap: 0 };
    }), { text: '', pageBreak: 'after' });   // o corpo do laudo sempre começa em folha nova

    // ===== FOLHA DE CONTROLE E LEGENDA =====
    // histórico: as emissões anteriores (guardadas ao criar a revisão) e a atual
    const hist = [...(v.historico || []), REV.atual(v, hoje())].map(h => [h.rev, h.emitido || h.data, REV.textoHist(v, h)]);
    const prox = proxRev(v.revisao), quemRep = caut ? v.cautelar.ocupante && !['nao', 'aus'].includes(v.cautelar.acesso) && `${v.cautelar.ocupante} (${(v.cautelar.ocupanteCond || 'ocupante').toLowerCase()})` : (x => x && `${x} (${P.execRot.toLowerCase()})`)((rev && !sai ? RV : vi).representante);
    const dEles = resumoOrigem(saem.filter(f => img[fid(f)]));
    const semVist = par && !temVistoria(v), qIdas = semVist ? null : IDA.quadroIdas(v), temp = !qIdas && IDA.tempoFrase(vi);
    const acomp = semVist ? [] : [rev && !sai ? RV.acompanhantes : qIdas ? '' : vi.acompanhantes, quemRep], equipe = vi.equipe ? [['Equipe da vistoria', semPonto(vi.equipe)]] : [], [lVist, ...lRev] = REV.linhasVisita(v, `${TEC ? datasVist(X) : IDA.datasIdas(v)}${temp ? `, ${temp}` : ''}`);
    if (lRev.length && RV.acompanhantes && !quemRep) { lRev[0][1] += `, acompanhada ${porQuem(RV.acompanhantes)}`; acomp.length = 0; }
    ct.push(h2('Folha de controle', 'controle'),
      kv([[Doc, `nº ${v.numero}`], ['Tipo', P.tipoCtrl || 'Vistoria de entrega e recebimento de obra (ABNT NBR 13752:2024, item 7.3.3.6)'], ...(caut && textoNivel(v) ? [['Nível da vistoria', textoNivel(v).replace(/^Nível (\d): /, 'Nível $1 – ')]] : []),
        [femRT ? 'Responsável técnica' : 'Responsável técnico', com(' · ', rt.nome, rt.titulo, rt.crea)],
        ...(difRT ? [['Vistoria e elaboração', com(' · ', r.nome, r.titulo, r.crea)]] : []),
        ...(temA ? [['ART', `nº ${r.art || '—'} (anexo ${LET.get('art')})`]] : []), ...(semVist ? [] : [lVist, ...(sai ? [] : equipe)]), ...lRev, ...(sai ? equipe : []),
        ...(acomp.some(Boolean) ? [['Acompanhantes', acomp.filter(Boolean).join('; ').replace(/^./, c => c.toUpperCase())]] : []), ...(dEles ? [['Fotos recebidas', dEles]] : [])]),
      ...(qIdas ? [h3('Visitas ao local'), tabela(qIdas.col.map((c, i) => (i === qIdas.col.length - 1 ? '*' : [22, 36, 44][c] * MM)), [qIdas.cab.map(t => th(t)), ...qIdas.linhas.map(l => l.map(NH))])] : []),
      h3('Histórico de revisões'),
      tabela([20 * MM, 28 * MM, '*'], [[th('Revisão', { alignment: 'center' }), th('Data', { alignment: 'center' }), th('Descrição')],
        ...hist.map(([rv, d, t], i) => [T(rv, { alignment: 'center', bold: i === hist.length - 1 }), T(dataBR(d), { alignment: 'center' }), t]),
        ...(caut || TEC ? [] : [[T(prox, { alignment: 'center' }), T('—', { alignment: 'center' }), `Revistoria após os reparos ${P.execDe} (a realizar, se necessária)`]])]));
    if (L.legenda) ct.push({ ...h2('Legenda'), headlineLevel: 4 },
      tabela([40 * MM, '*'], [[th('Sigla / termo'), th('Significado')],
        ...(TEC ? TEC.legenda(X).map(([a, b]) => [T(a, { bold: true }), b]) : [caut ? [T('AN-01, AN-02…', { bold: true }), `Anomalia nº 01, nº 02…, numeradas na ordem do percurso da vistoria. O mesmo número aparece no quadro-resumo${temCq ? ', na ficha e no croqui (item 7.1)' : ' e na ficha'}.`]
          : [T('NC-01, NC-02…', { bold: true }), `Não conformidade nº 01, nº 02…, numeradas na ordem do percurso da vistoria. O mesmo número aparece no quadro-resumo${temCq ? ', na ficha e no croqui (item 7.1)' : ' e na ficha'}.`]]),
        [T('R00, R01…', { bold: true }), `Revisões do ${palavra(v)}. A R00 é a emissão inicial (ver o histórico acima).`],
        [T('ART, NBR', { bold: true }), 'Anotação de Responsabilidade Técnica (CREA); norma brasileira (ABNT).']]),
      ...(TEC && !TEC.status(X).length ? [] : [{ unbreakable: true, stack: [h3('Status dos itens verificados', undefined, false),
      tabela([40 * MM, '*'], [...(TEC ? TEC.status(X).map(([k, t]) => [centro(k.map(tag)), t]) : caut ? [
        [centro([tag('c')]), 'Elemento verificado, sem anomalia aparente na data da vistoria.'],
        [centro([tag('nc')]), 'Elemento com anomalia aparente, descrita em ficha com foto e medidas.'],
        [centro([tag('na')]), 'Elemento que não pôde ser verificado, com o motivo indicado.'],
        [centro([tag('in')]), 'Elemento que não existe no local.']] : [
        [centro([tag('c')]), 'Item verificado, sem não conformidade aparente na data da vistoria.'],
        [centro([tag('nc')]), 'Item em desacordo com o memorial, o projeto, a norma técnica, o manual ou a boa técnica; descrito em ficha.'],
        [centro([tag('na')]), 'Item que não pôde ser verificado ou testado, com o motivo indicado.'],
        [centro([tag('in')]), 'Item que não existe no ambiente.'],
        [centro([tag('seg'), tag('uso')]), 'Destaque: afeta a segurança dos usuários ou o uso normal do ambiente.'],
        ]), ...REV.legenda(v).map(([k, t]) => [centro(k.map(tag)), t])].map(r => rowV(WSL, r)), { semCab: true })] }]));
    ct.push(...novaFolha());

    // ===== FICHA (recebimento: não conformidade; cautelar: anomalia) =====
    const dt = t => ({ text: t.toUpperCase(), font: 'Mont', bold: true, fontSize: 6.8, color: C.terra, characterSpacing: 0.7, margin: [0, 5, 0, 1] });
    const espera = () => ({ table: { widths: ['*'], body: [[{ text: `Revistoria (${prox}): aguardando`, fontSize: 8.3, color: C.cinza }]] }, margin: [0, 6, 0, 0],
      layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.bege2, vLineColor: () => C.bege2, hLineStyle: () => ({ dash: { length: 2, space: 1.6 } }), vLineStyle: () => ({ dash: { length: 2, space: 1.6 } }), paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 3, paddingBottom: () => 2 } });
    const legR = sai ? 'Saída' : inicialMai(REV.visita(v));
    function ficha(n, a, cab) {
      const it = acharItem(n.itemId) || {};
      const deEnt = sai && !n.novaRev, num = nums[n.id], dF = n.novaRev ? n.rev?.em || dataRef(v) : deEnt ? v.loc.ent.data : vi.data;   // deEnt: ficha que veio da vistoria de entrada, com as fotos daquela data
      const fotos = n.fotos.filter(f => img[fid(f)]).map((f, i) => ({ im: img[fid(f)], leg: legFoto(`${num}.${i + 1}`, f, dF, deEnt ? 'Entrada' : 'Foto') }));
      const fotosR = rev ? (n.rev?.fotos || []).filter(f => img[fid(f)]).map((f, i) => ({ im: img[fid(f)], leg: legFoto(`${num}.${i + 1}`, f, n.rev.em || dataRef(v), legR) })) : [];
      const onde = TEC ? nomeA(a) : a.tipo === 'P' ? (it.grupo || a.nome) : `${nomeA(a)}${it.grupo && it.grupo !== a.nome ? ` · ${it.grupo}` : ''}`;
      const lugar = par ? inicialMai(PAR.onde(n)) : `${onde}${n.local ? ` · ${semPonto(n.local)}` : ''}`, noCq = naPlanta(n) ? `ponto ${num.slice(3)} do croqui, item ${par ? PAR.itemCroqui(X) : '7.1'}` : '';
      const loc = lugar || noCq ? [dt('Localização'), T(lugar ? `${lugar}${noCq ? ` (${noCq})` : ''}.` : `${inicialMai(noCq)}.`)] : [];
      const dados = [...loc, dt('Descrição'), T(NH(n.descricao || `Constatou-se ${inicialMin(n.titulo)}.`))];
      const DT = TEC?.dados(X, n);   // { a: sistema, b: descrição e medidas }
      if (TEC) dados.splice(loc.length, 2, ...DT.a, ...DT.b);
      else if (caut) {
        const an = CAUT.anomaliaDe(v, n);
        const cls = an?.fis ? CAUT.classe(n.abertura) : null;
        const lin = [an && ['Tipo', `${an.k} · ${an.t}`], cls && ['Classe pela abertura', `${cls.t} (${cls.d})`], nr(n.abertura) && ['Abertura', `${String(n.abertura).replace('.', ',')} mm${temFissurometro(usados) ? ' (fissurômetro)' : ''}`],
          n.medida2 && ['Extensão aproximada', `${String(n.medida2).replace('.', ',')} m`], n.medida && [it.mlabel || 'Medida', `${n.medida} ${n.unidade || ''}`.trim()]].filter(Boolean);
        if (lin.length) dados.push(dt('Caracterização'), { table: { widths: [30 * MM, '*'], body: lin.map(([k, x]) => [{ text: k, fontSize: 8.2, color: C.cinza }, { text: x, fontSize: 8.8 }]) }, layout: 'fmmkv', margin: [0, 0, 0, 2] });
      } else {
        if (n.medida2) dados.push(dt('Extensão'), T(`${it.extra ? it.extra.replace(/\s*\(.*\)/, '') : 'Extensão'}: ${n.medida2} m.`));
        if (n.medida) {
          const caixa = (rot, txt, md) => ({ width: '*', table: { widths: ['*'], body: [[{ stack: [{ text: rot.toUpperCase(), font: 'Mont', bold: true, fontSize: 6.6, characterSpacing: 0.6 }, { text: txt, fontSize: 8.7 }], fillColor: md ? C.terraClaro : null }]] },
            layout: { hLineWidth: () => 0.6, vLineWidth: i => (md && i === 0 ? 2.8 : 0.6), hLineColor: () => (md ? C.terraClaro : C.linha), vLineColor: i => (md ? (i === 0 ? C.terra : C.terraClaro) : C.linha), paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 3.5, paddingBottom: () => 3.5 } });
          const comQue = instrumento(it, usados); dados.push(dt(n.requisito ? 'Requisito de referência × medido' : 'Valor medido'), { columns: [...(n.requisito ? [caixa('Requisito', n.requisito)] : []), caixa('Medido', `${n.medida} ${n.unidade || ''}${comQue ? ` (${comQue})` : ''}`.trim(), true)], columnGap: 2 * MM });
        } else if (n.requisito) dados.push(dt('Requisito de referência'), T(n.requisito));
        if (!rev) dados.push(espera());
      }
      // fotos: o layout diz quantas ficam ao lado do texto e quantas entram na ficha; com um arranjo escolhido nesta ficha, todas saem embaixo
      const lay = n.lay && n.lay !== 'auto' && LAY.acharGrade(n.lay, E).k === n.lay ? n.lay : null, LI = LARG - 18, pares = lay ? [] : fotos.filter(ehDuplo), soltas = lay || !pares.length ? fotos : fotos.filter(f => !ehDuplo(f)), A = LAY.arranjoFicha(lay ? [] : soltas, L, LI / MM, !!TEC);   // os pares saem na largura da ficha, depois das outras fotos
      const lado = soltas.slice(0, A.lado), dentro = soltas.slice(0, A.dentro), baixo = [...soltas.slice(A.lado + A.dentro), ...pares.slice(2)], cx = A.cx.map(x => x * MM), wf = A.wf * MM; let corpo = dados;
      if (TEC && !lado.length) corpo = [...(DT.a.length ? [{ columns: [{ width: '*', stack: loc }, { width: '*', stack: DT.a }], columnGap: 5 * MM }] : loc), ...DT.b];
      if (dentro.length) {
        const w = (LI - (A.cols - 1) * 4 * MM) / A.cols, g = grade(dentro.map(f => figura(f.im, [w, A.h * MM], f.leg)), A.cols, LI);
        if (L.fiLado === 'cima') corpo.unshift({ stack: g, margin: [0, 0, 0, -2] }); else corpo.push({ stack: g, margin: [0, 6, 0, -3] });
      }
      const figs = lado.map(f => figura(f.im, cx, f.leg)), colFotos = A.juntas ? [{ columns: nivelar(figs).map(f => ({ width: cx[0], stack: [f] })), columnGap: 3 * MM }] : figs;
      const topo = { columns: [{ width: 'auto', text: num, font: 'Mont', bold: true, fontSize: 11, color: C.terra }, { width: '*', text: n.titulo, font: 'Mont', italics: true, fontSize: 8.6, margin: [0, 2, 0, 0] },
        ...(n.destaque ? [{ width: 'auto', stack: [tag(n.destaque)], margin: [0, 1, 0, 0] }] : []), ...(resolvida(v, n) ? ['rc'] : TEC ? TEC.tags(n, v) : ['nc']).map(k => ({ width: 'auto', stack: [tag(k)], margin: [0, 1, 0, 0] }))], columnGap: 7 };
      const bR = rev ? REV.bloco(X, n, fotosR) : null, antes = bR && baixo.length;   // resultado da revistoria: logo abaixo da ficha e das fotos dela
      const fotosB = baixo.length ? [...blocoFotos(baixo, lay || LAY.gradeSobra(baixo.filter(f => !ehDuplo(f)), L)), { text: '', margin: [0, 0, 0, antes ? 1 : 6] }] : [];
      const an = !resolvida(v, n) && TEC?.analise(X, n), temAn = !!an?.stack?.length, junto = temAn && cabe(X, an.alt);   // análise: bloco próprio, encostado na ficha
      const cols = [...(colFotos.length ? [{ width: wf, stack: colFotos }] : []), { width: '*', stack: corpo, fontSize: 9.1 }]; if (L.fiLado === 'dir') cols.reverse();
      const duplas = pares.slice(0, 2).map(f => linhaPar(f, LI, 58 * (LAY.TAM[L.fiTam] || 1)));
      const out = [{ stack: [...(cab || []), { table: { widths: ['*'], body: [[{ stack: [topo], fillColor: C.off }], [duplas.length ? { stack: [{ columns: cols, columnGap: 4 * MM }, { stack: duplas, margin: [0, 6, 0, -3] }] } : { columns: cols, columnGap: 4 * MM }]] },
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: i => (i === 0 ? 5 : 8), paddingBottom: i => (i === 0 ? 4 : 3) } }],
        unbreakable: true, margin: [0, 0, 0, antes ? 4 : bR || temAn ? 0 : baixo.length ? 4 : 10] }];
      if (antes) out.push(...fotosB);
      if (bR) out.push({ ...bR, margin: [0, 0, 0, temAn ? 0 : 10] });
      if (temAn) out.push({ table: { widths: ['*'], body: [[{ stack: [{ text: `${num} · análise e providências`, font: 'Mont', fontSize: 6.6, color: C.cinza, margin: [0, 0, 0, 1] }, ...an.stack], fontSize: 9.1 }]], dontBreakRows: junto }, unbreakable: junto, margin: [0, 0, 0, baixo.length && !antes ? 4 : 10],
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 4, paddingBottom: () => 5 } });
      return antes ? out : [...out, ...fotosB];
    }
    const umaFicha = (n, a, cab, nova, dest) => {
      const f = ficha(n, a, cab), q = info.juntos?.[n.id] || 0;
      f.forEach(b => { b.fichaDe = n.id; });
      // a ficha e as primeiras fotos dela na mesma folha (quantos blocos vão juntos vem da medida feita na primeira passada)
      let c = 0, fim = 0; f.forEach((b, i) => { if (b.text !== '') c++; if (c <= q) fim = i + 1; });
      dest.push(...(L.fiFolha === 'uma' && nova ? [{ text: '', pageBreak: 'before' }] : []), ...(q > 1 ? [{ stack: f.slice(0, fim), unbreakable: true }, ...f.slice(fim)] : f));
    };
    const fichas = (pre, titFn, dest = ct) => ncsPorAmb.forEach((x, ia) => x.ncs.forEach((n, iN) => {
      const tit = iN === 0 && titFn ? titFn(x.a) : null; umaFicha(n, x.a, !tit ? null : [typeof tit === 'object' ? tit : h3(`${pre}.${ia + 1} ${tit}`, `s8-${ia + 1}`, false)], ia || iN, dest);
    }));
    const fichasDe = (a, cab, dest) => ncsOrd.filter(n => n.ambId === a.id).forEach((n, i) => umaFicha(n, a, i ? null : cab, i, dest));   // só as de um local; cab: o que vem antes da primeira

    const cxGeral = [110, 74].map(x => x * MM * ({ p: 0.62, g: 1.12 }[L.fiTam] || 1));   // foto geral do ambiente, no quadro-resumo
    // uma foto fica centrada; duas ou mais, em grade, com as legendas. Em mais de uma linha, a legenda diz o ambiente: a segunda linha pode cair na folha seguinte
    const gradeGeral = a => {
      const g = fotosAmb.filter(x => x.a === a), l = g.map(({ f }) => ({ im: img[fid(f)], leg: legGeral(f, g.length > 3 ? `${nomeA(a)} — ${f.leg || 'foto geral'}` : undefined) })), k = LAY.TAM[L.fiTam] || 1; if (!l.length) return [];
      return l.length === 1 && !ehDuplo(l[0]) ? [{ ...centro([figura(l[0].im, cxGeral, l[0].leg)]), margin: [0, 4, 0, 6] }] : blocoFotos(l, l.length === 2 ? [[2, 58 * k]] : l.length === 4 ? [[2, 48 * k]] : LAY.gradeSobra(l, L));
    };
    // quadro do ambiente: nome, fotos gerais e tabela. Com uma foto, tudo na mesma folha; com mais, o nome fica com a primeira linha de fotos
    const quadroAmb = (a, cab, tab, n) => {
      const q = fotosAmb.filter(x => x.a === a).length, [f1, ...fs] = gradeGeral(a);
      if (q < 2 || (!fs.length && n <= 7)) return [{ stack: [...cab, ...(f1 ? [f1] : []), tab], unbreakable: n <= (f1 ? 7 : 14) }];
      return [{ stack: [...cab, { ...f1, unbreakable: false }], unbreakable: true }, ...fs, { stack: [tab], unbreakable: n <= 14 }];
    };
    Object.assign(X, { dt, nr, img, fid, figura, grade, tituloAmb, rev, L, quebra, legFoto, legGeral, quandoOnde, quadroAmb });
    // prévia de uma ficha só
    if (so) {
      const n = ncsOrd.find(x => x.id === so), a = n && v.ambientes.find(x => x.id === n.ambId);
      ct.length = 0;
      if (n && a) ct.push(...ficha(n, a, par ? null : [h3(nomeA(a), undefined, false)]));
      if (ESC !== 1) escalar(ct);
      return { pageSize: 'A4', pageMargins: [ML, 14 * MM, ML, 14 * MM], defaultStyle: { font: 'Carlito', fontSize: 10.5 * ESC, lineHeight: ALT, color: C.graf }, styles: ESTILOS(), content: ct };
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
      return { image: urlFig(img), width: w, height: h, alignment: 'center', margin: [0, ZASS - acima, 0, abaixo ? -abaixo : 1] };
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
    X.imgAss = imgAss; X.mOc = mOc; X.assCi = assCi; X.assLoc = assLoc; X.ZASS = ZASS; X.brancoAss = brancoAss;
    const semDocs = !docsRespondidos(v);   // ninguém informou o que foi recebido: o laudo não afirma que faltou
    X.celDoc = (d, nao) => (v.documentos[d.k] ? [T('Sim', { alignment: 'center' }), d.obs] : semDocs ? [T('Não informado', { alignment: 'center', color: C.cinza }), '—'] : [T('Não', { alignment: 'center', bold: true, color: C.terra }), nao]);
    Object.assign(X, { iaNota, encerramento: (...a) => encerramento(...a), card, eqBlocos, formatarDoc, ti, local, v, P, E, C, MM, LARG, caut, via, rev, RV, nums, ncsOrd, ncsPorAmb, ambs, ambsU, ordem, nomeA, img, fid, fotosImovel, fotosAmb, temCq, naPlanta, temB, temD, anexos, eqs, docs, nVer, nPrev, verTxt, vistos, naoVistos, motivoNA, nC, nNA, nIN, nNC, nNCi, naMotivos, cidade, nomeC, quem, repr, inscDoc, cFem, fem, respTxt, r, im, vi, c, folhas, assin, assOc,
      p, ul, nota, th, T, tabela, kv, tag, centro, rowV, h2, h3, figura, grade, blocoFotos, comTitulo, fichas, fichasDe, dataBR, extenso, hoje, lista, pl, semPonto, inicialMin, inicialMai, nr, gruposDoAmbiente, acharItem, MOTIVO_TXT });
    // croqui de localização: logo no começo do item 7, para ver de uma vez onde está cada não conformidade
    const T71 = `7.1 Croqui de localização das ${TEC ? P.termos : caut ? 'anomalias' : 'não conformidades'}`, T72 = `7.2 Situação por ${via ? 'trecho' : 'ambiente'}`;
    const croquiNoQuadro = ({ tit = T71, id = 's7-1', itF = 'do item 8' } = {}) => {
      if (!temCq) return []; const termo = TEC ? P.termo : caut ? 'anomalia' : 'não conformidade', out = [];
      croquis.forEach((cq, i) => {
        out.push({ unbreakable: true, stack: [...(i ? [] : [h3(tit, id, false), p(`Croqui esquemático, sem escala, sobre a planta ${P.objDe}${v.tipoLaudo === 'recebimento' ? ', com a mesma nomenclatura de ambientes da construtora' : ''}. Os números correspondem às fichas ${itF}.${croquis.length > 1 ? ' Há uma planta para cada pavimento com planta própria.' : ''}${ncsOrd.some(n => n.croqui && !aberta(n)) ? ` Em verde, o que já foi ${caut || loc ? 'reparado' : TEC ? 'resolvido' : 'corrigido'}.` : ''}`)]),
          ...(cq.nome ? [{ text: cq.nome, font: 'Mont', bold: true, fontSize: 9, color: C.terra, margin: [0, 4, 0, 2] }] : []),
          { image: cq.img.url, fit: [LARG, (cq.img.h > cq.img.w ? 132 : i ? 125 : 118) * MM * (L.fiTam === 'p' ? 0.8 : 1)], alignment: 'center', margin: [0, 2, 0, 8] }] });
        if (cq.ncs.length) out.push(tabela([18 * MM, (par ? 84 : 50) * MM, '*'], [[th('Nº', { alignment: 'center' }), th(via ? 'Trecho' : TEC ? 'Local' : 'Ambiente'), th(inicialMai(termo))],
          ...cq.ncs.map(n => [T(nums[n.id].slice(3), { alignment: 'center', bold: true, color: C.terra }), par ? inicialMai(PAR.onde(n)) || '—' : tituloAmb(v.ambientes.find(a => a.id === n.ambId)), `${n.titulo}${n.croqui ? '' : ' (sem marcação no croqui)'}`])]));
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
    const ondeC = [im.endereco, im.cidade].map(s => String(s || '').trim()).filter(Boolean).join(', '), ehCond = trat === 'Condomínio', na = (t, x) => (x ? `${t} na ${x}` : '');
    const condFrase = v.tipoLaudo === 'areas' ? (ehCond ? na('situado', ondeC) : [`${c.condicao === 'responsavel' ? 'responsável pelo' : `${condTxt} do`} ${im.empreendimento ? semPonto(im.empreendimento) : 'condomínio'}`, na('situado', ondeC)].filter(Boolean).join(', ')) : `${ehCond && c.condicao === 'sindico' ? 'responsável pelo' : c.condicao === 'responsavel' ? condTxt.replace(/ imóvel$/, '') : `${condTxt} do`} imóvel${local ? ` situado na ${local}` : ''}`;
    const quemPede = [inscDoc, condFrase, repr.replace(/, $/, '')].filter(Boolean).join(', ');
    ct.push(h2('1. Identificação', 's1'),
      p(`${quem}${quemPede ? `, ${quemPede},` : ''} solicitou a elaboração do presente ${P.nome}, ${P.fimIdent}.`),
      kv([['Contratante', nomeC || '—'], ...(v.tipoLaudo === 'areas' ? [] : [['Imóvel', im.unidade || '—']]),
        [v.tipoLaudo === 'obra' ? 'Local' : 'Empreendimento', [im.empreendimento, [im.endereco, im.cidade].filter(Boolean).join(' – ')].filter(Boolean).join(' · ') || '—'],
        [P.execRot, execNome || '—'], ...(im.areaMemorial ? [[v.tipoLaudo === 'recebimento' ? 'Área privativa' : 'Área', `${im.areaMemorial} m² (${!areaDoc ? 'informada' : v.tipoLaudo === 'obra' ? 'projeto' : 'memorial descritivo'})`]] : []),
        ['Situação', P.situacao]]));
    if (fotosImovel.length) ct.push(...comTitulo(h3('1.1 Fotos gerais do imóvel', 's1-1'),
      blocoFotos(fotosImovel.map((f, i) => ({ im: img[fid(f)], leg: legFoto(i + 1, f) })), v.layFotosImovel || 'auto')));

    // ===== 2. OBJETIVO =====
    ct.push(h2('2. Objetivo e finalidade', 's2'),
      p(`O presente laudo tem por objetivo constatar as condições de entrega ${v.tipoLaudo === 'areas' ? 'das áreas comuns da edificação identificada' : v.tipoLaudo === 'obra' ? 'da obra identificada' : 'do imóvel identificado'} no item 1 e ${P.objetivo}, identificando e caracterizando as não conformidades existentes na data da vistoria.`),
      p(`A finalidade é subsidiar o contratante na assinatura do ${P.termo} e na solicitação, ${P.execA}, da correção das não conformidades constatadas, bem como documentar tecnicamente as condições ${P.objDe} na data da entrega.`));

    // ===== 3. PRESSUPOSTOS =====
    // só o que foi respondido "não" conta como desligado; sem resposta, o laudo não afirma nem que sim nem que não
    const semSist = [vi.energia === false && 'nas instalações elétricas', vi.agua === false && 'nas instalações hidrossanitárias', vi.gas === false && SIS.get('gas') && (SIS.get('gas').ver || SIS.get('gas').nao) && 'na instalação de gás'].filter(Boolean);
    const vicio = semSist.length ? `Eventuais falhas ${lista(semSist)} que só se manifestem após a ligação ${semSist.length > 1 ? 'dos fornecimentos' : 'do fornecimento'} podem caracterizar vício oculto, cujo prazo de reclamação é contado a partir do momento em que se manifestam.` : '';
    const condicoes = [];
    if (vi.energia === false) condicoes.push(`Na data da vistoria, ${P.obj} não dispunha${v.tipoLaudo === 'areas' ? 'm' : ''} de energia elétrica. Por isso, os testes de funcionamento das instalações e dos equipamentos elétricos não foram realizados e ficam indicados como não avaliados, a verificar na revistoria.`);
    if (vi.agua === false) condicoes.push(`Na data da vistoria, ${P.obj} não dispunha${v.tipoLaudo === 'areas' ? 'm' : ''} de abastecimento de água. Por isso, os testes das instalações hidrossanitárias, do escoamento dos ralos e do caimento dos pisos com lâmina d'água não foram realizados e ficam indicados como não avaliados.`);
    if (vi.gas === false && SIS.get('gas')?.ver) condicoes.push('O fornecimento de gás não estava ligado; por isso, o ponto de gás foi verificado apenas visualmente, sem teste de funcionamento.');
    else if (vi.gas === false && SIS.get('gas')?.nao) condicoes.push('O fornecimento de gás não estava ligado; por isso, a instalação de gás não foi verificada.');
    if (vicio) condicoes.push(vicio);
    if (vi.naoAcessados) {
      const loc = inicialMin(semPonto(vi.naoAcessados)), varios = /,|;|\s+e\s+/.test(loc);
      condicoes.push(varios ? `Não houve acesso aos seguintes locais na data da vistoria: ${loc}. Esses locais não estão abrangidos pelas constatações deste laudo.` : `Não houve acesso ao seguinte local na data da vistoria: ${loc}. Esse local não está abrangido pelas constatações deste laudo.`);
    }
    // ambiente da lista em que nada foi verificado e que não está no texto dos locais sem acesso
    const semNome = naoVistos.map(a => inicialMin(nomeA(a))).filter(n => !String(vi.naoAcessados || '').toLowerCase().includes(n.toLowerCase()));
    if (semNome.length) condicoes.push(`${semNome.length > 1 ? 'Os seguintes ambientes não foram verificados' : 'O seguinte ambiente não foi verificado'} e não ${semNome.length > 1 ? 'estão abrangidos' : 'está abrangido'} pelas constatações deste laudo: ${listaClara(semNome)}.`);
    if (vi.representante) condicoes.push(`A vistoria foi acompanhada ${porQuem(vi.representante)}, representante ${P.execDe}.`);
    const tinha = [vi.energia && 'energia elétrica', vi.agua && 'água', vi.gas && 'gás'].filter(Boolean);
    if (!condicoes.length) condicoes.push([tinha.length && `Na data da vistoria, ${P.obj} dispunha${v.tipoLaudo === 'areas' ? 'm' : ''} de ${lista(tinha)}.`, ambsU.length && 'Todos os ambientes foram acessados.'].filter(Boolean).join(' ') || 'As condições de acesso e de fornecimento de energia, água e gás na data da vistoria não foram registradas.');
    const sit = (ok, s, n) => ok ? T(s, { alignment: 'center' }) : T(n, { alignment: 'center', bold: true, color: C.terra });
    // Energia, água e gás: ligado, não ligado ou não informado. O efeito depende do que foi mesmo verificado naquele sistema
    const efeito = (x, g, sim, nao) => (!g ? '—' : !(g.ver || g.nao) ? 'Não existe no local' : x === false ? (g.ver && nao.includes('Itens') ? 'Testes de funcionamento não realizados; verificar na revistoria' : nao) : !g.ver ? 'Itens não verificados' : x ? sim : 'Itens verificados, sem o registro do fornecimento');
    const linhaForn = (nome, x, fem, id, sim, nao) => rowV(WS3, [nome, typeof x === 'boolean' ? sit(x, fem ? 'Ligada' : 'Ligado', fem ? 'Não ligada' : 'Não ligado') : T('Não informado', { alignment: 'center', color: C.cinza }), efeito(x, SIS.get(id), sim, nao)]);
    ct.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'),
      ul([
        [`A vistoria foi realizada por meio de inspeção sensorial${eqs.length ? ' e com o auxílio de instrumentos não destrutivos' : ''}. Ela se limitou aos elementos, componentes e sistemas `, T('aparentes e acessíveis', { bold: true }), ' na data da vistoria.'],
        ['Foram realizados apenas ', T('testes de simples funcionamento', { bold: true }), ' das instalações e dos equipamentos, que não se confundem com ensaios de desempenho ou comissionamento (NBR 13752, 7.3.3.6.5).'],
        'Não foram realizados ensaios destrutivos, aberturas, desmontagens ou sondagens.',
        ['Conforme a NBR 13752 (7.3.3.6.4), este laudo ', T('não indica soluções técnicas de reparo', { bold: true }), `, que cabem ${P.execA}. As correções devem ser executadas conforme as normas técnicas e as especificações ${P.baseDe}.`],
        'As constatações refletem as condições verificadas na data da vistoria e a documentação disponibilizada até a emissão do laudo.',
        'Foram admitidos como corretos as informações e os documentos fornecidos pelo contratante e por terceiros, de boa-fé.',
        'Este laudo não constitui certificação da edificação, garantia de desempenho ou atestado de inexistência de vícios ocultos, que podem se manifestar com o uso.',
        'Não integram o objeto deste laudo análises de natureza jurídica, documental, fiscal ou registral, nem a definição de responsabilidades pelo custeio das correções.', ...iaNota]),
      { stack: [h3('Condições desta vistoria', undefined, false), p(condicoes.join(' '))], unbreakable: true },
      tabela(['*', 34 * MM, '*'], [[th('Condição'), th('Situação', { alignment: 'center' }), th('Efeito no laudo')],
        linhaForn('Energia elétrica', vi.energia, true, 'eletrica', 'Testes elétricos realizados', 'Itens elétricos não avaliados; verificar na revistoria'),
        linhaForn('Água', vi.agua, true, 'hidro', 'Testes hidráulicos realizados', 'Itens hidráulicos não avaliados; verificar na revistoria'),
        linhaForn('Gás', vi.gas, false, 'gas', 'Ponto de gás verificado', 'Funcionamento do ponto de gás não avaliado; verificar na revistoria'),
        rowV(WS3, ['Áreas não acessadas', sit(!vi.naoAcessados, 'Nenhuma', inicialMai(semPonto(vi.naoAcessados))), vi.naoAcessados ? 'Fora das constatações deste laudo' : '—']),
        ...(semNome.length ? [rowV(WS3, ['Ambientes não verificados', sit(false, '', inicialMai(lista(semNome))), 'Fora das constatações deste laudo'])] : [])]));

    // ===== 4. DESCRIÇÃO =====
    const parcial = id => SIS.get(id)?.ver;   // sistema visto, mas sem o teste de funcionamento
    const naoVist = [...sisNao.map(o => ({ ...o, nome: o.nome === 'gás' ? 'instalação de gás' : o.nome })).map(o => `${inicialMai(o.nome)} (${[...o.mot].join(', ')})`), vi.gas === false && parcial('gas') && 'Funcionamento da instalação de gás (não ligada)', vi.energia === false && parcial('eletrica') && 'Testes elétricos (sem energia)', vi.agua === false && parcial('hidro') && 'Testes hidráulicos (sem água)',
      vi.naoAcessados && `${inicialMai(semPonto(vi.naoAcessados))} (sem acesso)`, v.tipoLaudo === 'recebimento' && ['apartamento', 'comercial'].includes(ti.id) && 'Áreas comuns (fora do escopo contratado)'].filter(Boolean);
    const ambTxt = lista(ambsU.filter(a => !a.pavId || !v.pavs.length).map(a => inicialMin(a.nome))) || (v.pavs.length ? 'os pavimentos relacionados abaixo' : '');
    const sitNa = (x, f) => (x ? ` ${f ? 'situada' : 'situado'} na ${x}` : '');
    // pavimentos e amostragem (edifícios)
    const pavTxt = v.pavs.length ? (() => {
      const lin = v.pavs.map(pv => { const as = vistos.filter(a => a.pavId === pv.id); return [pavNome(pv), as.length ? lista(as.map(a => inicialMin(a.nome))) : naoVistos.some(a => a.pavId === pv.id) ? 'nenhum (não verificado)' : '—']; });
      return [p(`A vistoria foi organizada por pavimento, na ordem abaixo, com os ambientes vistoriados em cada um.`), tabela([52 * MM, '*'], [[th('Pavimento'), th('Ambientes vistoriados')], ...lin])];
    })() : [];
    const am = v.amostra;
    const pavUn = new Set(v.pavs.filter(pv => pv.tipo === 'unidade').map(pv => pv.id)), menosUn = pavUn.size < Number(am?.minimo), ncUn = v.ncs.some(n => pavUn.has(v.ambientes.find(a => a.id === n.ambId)?.pavId));
    const amTxt = am?.unidades?.length && pavUn.size ? p([`Nas unidades privativas, a vistoria foi feita por amostragem: de um total de ${am.total} unidades, ${pavUn.size === 1 ? 'foi vistoriada' : 'foram vistoriadas'} ${pl(pavUn.size, 'unidade, escolhida', 'unidades, escolhidas')} por sorteio em ${dataBR(am.data)}${menosUn ? '' : ', com a inclusão do primeiro andar, de um andar intermediário e do último andar'}.`,
      `O mínimo adotado, de ${am.minimo}, é o maior valor entre 3 unidades, 10% do total e uma unidade de cada tipo de planta.`, menosUn && 'A quantidade vistoriada ficou abaixo desse mínimo, e por isso o resultado não pode ser estendido às demais unidades.',
      ncUn ? 'As não conformidades constatadas nas unidades da amostra indicam a possibilidade de ocorrências semelhantes nas demais, que não foram vistoriadas.' : 'As demais unidades não foram vistoriadas.'].filter(Boolean).join(' ')) : null;
    let desc1, desc2;
    if (v.tipoLaudo === 'areas') {
      const cond = !im.empreendimento;   // sem o nome do empreendimento, a concordância é com "edificação"
      desc1 = `O objeto da presente vistoria são as áreas comuns ${cond ? 'da edificação' : `do empreendimento ${semPonto(im.empreendimento)}`}${ondeC ? `,${sitNa(ondeC, cond)}` : ''}${execNome ? `, ${cond ? 'construída' : 'construído'} por ${execNome}` : ''}.`;
      desc2 = ambTxt && `As áreas comuns vistoriadas compreendem ${ambTxt}.`;
    } else if (v.tipoLaudo === 'obra') {
      desc1 = `O objeto da presente vistoria é a obra executada em ${ti.tipologia}${sitNa(local, /^uma /.test(ti.tipologia))}${execNome ? `, a cargo da empresa executora ${execNome}` : ''}.`;
      desc2 = im.areaMemorial ? `${areaDoc ? 'Conforme o projeto, a área objeto da obra é' : 'A área informada da obra é'} de ${im.areaMemorial} m²${ambTxt ? ` e compreende ${ambTxt}` : ''}.` : ambTxt && `A obra compreende ${ambTxt}.`;
    } else {
      desc1 = `O imóvel objeto da presente vistoria é ${ti.tipologia}${sitNa(local, /^uma /.test(ti.tipologia))}${im.empreendimento ? `, integrante do empreendimento ${semPonto(im.empreendimento)}` : ''}${execNome ? `, construído por ${execNome}` : ''}.`;
      desc2 = im.areaMemorial ? `${areaDoc ? 'Conforme o memorial descritivo, a unidade possui área privativa' : 'A unidade possui área privativa informada'} de ${im.areaMemorial} m²${ambTxt ? ` e é composta por ${ambTxt}` : ''}.` : ambTxt && `A unidade é composta por ${ambTxt}.`;
    }
    const sisTxt = [sisVer.length && `${inicialMai(lista(sisVer.map(o => o.nome)))}.`, pacNomes.length && `Pacotes de itens aplicados: ${listaClara(pacNomes.map(x => `${x.id} (${inicialMin(x.nome)})`))}.`].filter(Boolean).join(' ') || 'Nenhum';
    ct.push(h2('4. Descrição do imóvel', 's4'), p(desc1), ...(desc2 ? [p(desc2)] : []), ...pavTxt,
      tabela(['*', '*'], [[th('Sistemas vistoriados'), th('Sistemas não vistoriados (motivo)')], [sisTxt, naoVist.join(' · ') || 'Nenhum']]));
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
      const mem = lerPos(im.areaMemorial, true);
      const faltam = ambsU.filter(a => COM_MEDIDA.includes(a.tipo) && !medidos.some(x => x.a === a)).map(a => inicialMin(a.nome));
      const difTxt = faltam.length ? ` Não ${faltam.length > 1 ? 'foram medidos os ambientes' : 'foi medido o ambiente'} ${lista(faltam)}; por isso, a soma das áreas não é comparada com a área ${v.tipoLaudo === 'recebimento' && areaDoc ? 'do memorial descritivo' : 'informada'}.` : mem ? (() => {
        const d = (areaTot - mem) / mem * 100;
        return ` A soma das áreas medidas é ${Math.abs(d) < 0.05 ? 'igual à' : `${Math.abs(d).toFixed(1).replace('.', ',')}% ${d < 0 ? 'menor que a' : 'maior que a'}`} área ${v.tipoLaudo === 'obra' ? `informada${areaDoc ? ' no projeto' : ''}` : v.tipoLaudo === 'areas' ? 'construída informada' : `privativa informada${areaDoc ? ' no memorial descritivo' : ''}`} (${f2(mem)} m²)${v.tipoLaudo === 'recebimento' ? '. A área privativa inclui as paredes e, por isso, a soma das áreas internas tende a ser menor' : ''}.`;
      })() : '';
      const projTxt = comProj ? ` As dimensões foram comparadas com as do projeto arquitetônico, com a tolerância adotada de ±${String(tol).replace('.', ',')}%; as diferenças acima dela aparecem em destaque e constam como não conformidade no ambiente.` : '';
      const porMed = m => (m.l && m.c ? m.l * m.c + m.ex.reduce((t, q) => t + q.l * q.c, 0) : 0), doCq = medidos.filter(m => m.ar && porMed(m) && Math.abs(m.ar - porMed(m)) > Math.max(0.05, porMed(m) * 0.02));   // a área do croqui não é largura × comprimento: explica, para a conta não parecer errada
      const cqTxt = doCq.length ? ` ${doCq.length > 1 ? 'Nos ambientes' : 'No ambiente'} ${lista(doCq.map(m => inicialMin(m.a.nome)))}, a área foi calculada pelo contorno das paredes no croqui e, por isso, não é o produto exato das dimensões.` : '';
      ct.push(h3('4.1 Medição de áreas', 's4-2'),
        p(`As dimensões internas dos ambientes foram medidas com trena laser, de face a face das paredes acabadas, na data da vistoria. As medidas servem à constatação e não constituem levantamento cadastral.${cqTxt}${projTxt}${difTxt}`),
        tabela(comProj ? ['*', 60, 60, 52, 42, 54] : ['*', 90, 70, 70], [[th('Ambiente'), th(comProj ? 'Medido (m)' : 'Dimensões (m)', { alignment: 'center' }), ...(comProj ? [th('Projeto (m)', { alignment: 'center' }), th('Diferença', { alignment: 'center' })] : []), th('Área (m²)', { alignment: 'center' }), th('Pé-direito (m)', { alignment: 'center' })],
          ...linhas, [{ text: 'Total medido', bold: true }, '', ...(comProj ? ['', ''] : []), { text: f2(areaTot), alignment: 'center', bold: true }, '']]));
    }

    // ===== 5. PROCEDIMENTOS =====
    const temTipo = t => ambs.some(a => t.includes(a.tipo)), recebido = d => !!v.documentos[d.k];
    const nomeDoc = d => d.frase || `${{ ms: 'o', fs: 'a', mp: 'os', fp: 'as' }[d.g]} ${inicialMin(d.t.replace(/ \(.*\)/, ''))}`;
    ct.push(h2('5. Diretrizes e procedimentos adotados', 's5'),
      h3('5.1 Fase inicial e documental', 's5-1'),
      ul([`Entrevista com o contratante para levantamento das informações sobre ${v.tipoLaudo === 'obra' ? 'a obra, o contrato de execução' : v.tipoLaudo === 'areas' ? 'a edificação, as áreas comuns' : 'a unidade, o empreendimento'} e o agendamento da entrega;`,
        docs.some(recebido) ? `Levantamento da documentação disponibilizada, como ${lista(docs.filter(recebido).slice(0, 3).map(nomeDoc))}, conforme o item 6.` : 'Pedido da documentação relacionada no item 6.']),
      h3('5.2 Vistoria', 's5-2'),
      p(`A vistoria foi realizada em ${IDA.datasIdas(v)}, com percurso ${naoVistos.length || vi.naoAcessados ? 'pelos ambientes acessados' : 'por todos os ambientes'} ${P.objDe}${vi.acompanhantes && !maisIdas ? `, acompanhada ${porQuem(vi.acompanhantes)}` : ''}. Em cada ambiente foram verificados os sistemas relacionados no item 7, por inspeção sensorial e testes de simples funcionamento, com o registro fotográfico das condições gerais e de cada não conformidade.`),
      p(`Cada não conformidade foi identificada por número sequencial (NC-01, NC-02…), na ordem do percurso da vistoria, e descrita em ficha própria (item 8), com a localização, a extensão, quando mensurável, e o requisito não atendido.${temCq ? ` A localização ${ncsOrd.every(naPlanta) ? 'de cada não conformidade' : 'das não conformidades dos ambientes com planta'} consta também do croqui do item 7.1.` : ''}`),
      ...(amTxt ? [amTxt] : []),
      h3('5.3 Equipamentos', 's5-3'),
      p(eqs.length ? `Foram utilizados durante a vistoria os seguintes equipamentos de auxílio à inspeção: ${eqs.map(e => `${e.nome.toLowerCase()} ${e.modelo}${e.uso ? `, para ${e.uso}` : ''}`).join('; ')}.` : 'A vistoria foi realizada por inspeção sensorial, com registro fotográfico.'),
      ...eqBlocos(),
      h3('5.4 Normas e referências', 's5-4'),
      ul((() => {
        // ano e título saem da lista central (normas.js); a mesma norma não se repete
        const nb = (...l) => l.map(k => `ABNT NBR ${k}`), out = listaNormas([...nb(13752, 15575, 13753, 13754, 13755, 13749), ...(temTipo('MCV') ? nb(9575) : []), ...(temTipo('V') ? nb(14718) : []), ...nb(5410, 14136, 5626, 8160),
          ...(v.tipoLaudo === 'areas' ? nb(9050, 5674) : []), ...pacNomes.flatMap(x => x.normas || []).map(t => t.replace(/[;.]\s*$/, '')), ...nb(14037, 17170)], []);
        return out.map((t, i) => `${t}${i === out.length - 1 ? '.' : ';'}`);
      })()));

    // ===== 6. DOCUMENTOS =====
    ct.push(h2('6. Documentos considerados', 's6'),
      p(`Para a elaboração deste laudo, foram solicitados ao contratante os documentos relacionados no quadro abaixo${semDocs ? '' : ', com a indicação dos que foram disponibilizados'}.`),
      tabela(['*', 22 * MM, 22 * MM, '*'], [[th('Documento'), th('Solicitado', { alignment: 'center' }), th('Recebido', { alignment: 'center' }), th('Observação')],
        ...docs.map(d => rowV(WSD, [d.t, T('Sim', { alignment: 'center' }), ...X.celDoc(d, 'Não disponibilizado até a emissão')]))]));
    const faltam = semDocs ? [] : docs.filter(d => !recebido(d));
    if (faltam.length) {
      const plural = faltam.length > 1 || faltam[0].g[1] === 'p', tudoFem = faltam.every(d => d.g[0] === 'f');
      ct.push(p(`Não ${plural ? 'foram' : 'foi'} disponibilizad${tudoFem ? 'a' : 'o'}${plural ? 's' : ''} ${lista(faltam.map(nomeDoc))}. Na ausência ${plural ? 'desses documentos' : 'desse documento'}, a verificação de conformidade dos itens correspondentes foi feita com base ${faltam.length < docs.length ? 'nos demais documentos e ' : ''}nas normas técnicas aplicáveis.`));
    }
    if (!semDocs && docs.some(d => d.k === 'manual') && !v.documentos.manual) ct.push(p(`O manual de uso, operação e manutenção (ABNT NBR 14037) não foi disponibilizado. Recomenda-se que o contratante o solicite ${P.execA}, por conter as orientações de uso e manutenção e os prazos de garantia dos sistemas.`));

    // ===== 7. QUADRO-RESUMO =====
    ct.push(...quebra(), h2('7. Quadro-resumo por ambiente', 's7'),
      p('Os quadros abaixo apresentam, para cada ambiente, a situação dos sistemas verificados. Os itens não conformes remetem às fichas do item 8.'),
      { columns: [card(vistos.length, vistos.length === 1 ? 'ambiente vistoriado' : 'ambientes vistoriados'), card(nVer, nVer < nPrev ? `de ${nPrev} itens verificados` : nVer === 1 ? 'item verificado' : 'itens verificados'), card(nNC, nNC === 1 ? 'não conformidade' : 'não conformidades', true),
        card(seg.length, seg.length === 1 ? 'afeta a segurança' : 'afetam a segurança'), card(nNA, nNA === 1 ? 'item não avaliado' : 'itens não avaliados')], columnGap: 3 * MM, margin: [0, 2, 0, 10] });
    ct.push(...croquiNoQuadro());
    for (const a of ordem) {
      const W7 = [40 * MM, 32 * MM, 24 * MM, LARG - 96 * MM];
      const grupos = gruposDoAmbiente(a, v);
      const nAmb = ncsOrd.filter(n => n.ambId === a.id);
      const linhas = [], conformes = [];
      let nConf = 0;
      for (const g of grupos) {
        const ncs = nAmb.filter(n => g.itens.some(i => i.id === n.itemId));
        const st = g.itens.map(i => a.itens[i.id] || {});
        const qtd = g.itens.filter(i => i.qtd && a.itens[i.id]?.qt).map(i => `${i.o.split(':')[0]} testadas: ${a.itens[i.id].qn || 0} de ${a.itens[i.id].qt}`);
        const na = st.filter(x => x.s === 'NA' || !x.s), ver = st.filter(x => x.s === 'C' || x.s === 'NC').length;
        const mot = arr => [...new Set(arr.map(motivoNA))].join(', ');
        if (ncs.length) linhas.push(rowV(W7, [g.nome, centro([tag(ncs.some(aberta) ? 'nc' : 'rc')]), T(ncs.map(n => nums[n.id]).join(' · '), { alignment: 'center' }), ncs.map(n => n.titulo).join('; ')]));
        else if (st.every(x => x.s === 'IN')) linhas.push(rowV(W7, [g.nome, centro([tag('in')]), T('—', { alignment: 'center' }), '']));
        else if (!ver) linhas.push(rowV(W7, [g.nome, centro([tag('na')]), T('—', { alignment: 'center' }), `${inicialMai(mot(na))}; verificar ${rev ? 'em nova revistoria' : 'na revistoria'}`]));
        else if (na.length || qtd.length) linhas.push(rowV(W7, [g.nome, centro([tag('c')]), T('—', { alignment: 'center' }), [na.length && `${pl(na.length, 'item não avaliado', 'itens não avaliados')} (${mot(na)})`, ...qtd].filter(Boolean).join('; ')]));
        else { conformes.push(g.nome); nConf += ver; }
      }
      if (conformes.length) linhas.push(rowV(W7, [conformes.length > 1 ? lista(conformes.map((x, i) => (i ? x.toLowerCase() : x))) : conformes[0], centro([tag('c')]), T('—', { alignment: 'center' }), conformes.length > 1 ? `${pl(nConf, 'item', 'itens')} sem não conformidade` : '']));
      const stA = grupos.flatMap(g => g.itens.map(i => a.itens[i.id]?.s || '')), verA = stA.filter(s => s === 'C' || s === 'NC').length, prevA = stA.filter(s => s !== 'IN').length;
      const itA = !verA ? '' : ` · ${verA < prevA ? `${verA} de ${prevA} itens verificados` : pl(verA, 'item', 'itens')}`;
      const TABAMB = () => tabela([W7[0], W7[1], W7[2], '*'], [[th('Sistema'), th('Status', { alignment: 'center' }), th('Fichas', { alignment: 'center' }), th('Observação')], ...linhas]);
      ct.push(...quadroAmb(a, [...titulo72(),
        { columns: [{ width: '*', text: tituloAmb(a), font: 'Mont', bold: true, fontSize: 9, color: C.terra }, { width: 'auto', text: `${nAmb.length ? pl(nAmb.length, 'não conformidade', 'não conformidades') : verA ? 'sem não conformidades' : prevA ? 'não verificado' : 'não se aplica'}${(q => (q ? `, ${pl(q, 'corrigida', 'corrigidas')}` : ''))(nAmb.filter(n => !aberta(n)).length)}${itA}`, font: 'Mont', fontSize: 7.6, color: C.cinza, margin: [0, 1.2, 0, 0] }], margin: [0, 6, 0, 4] },
      ], TABAMB(), linhas.length));
    }

    // ===== 8. FICHAS =====
    ct.push(...quebra(), h2('8. Constatações — fichas de não conformidade', 's8'));
    if (!ncsOrd.length) ct.push(p(!nVer ? 'Nenhum item foi verificado. Por isso, não há constatações a apresentar.' : nNA ? `Não foram constatadas não conformidades ${nVer === 1 ? 'no item verificado' : `nos ${nVer} itens verificados`}. ${pl(nNA, 'item não foi avaliado', 'itens não foram avaliados')} (item 7).` : 'Não foram constatadas não conformidades na vistoria.'));
    else ct.push(p(`As não conformidades constatadas são apresentadas a seguir, agrupadas por ambiente, na ordem do percurso da vistoria. Cada ficha contém a localização, a descrição, o requisito não atendido e o registro fotográfico correspondente. A correção deve ser executada ${P.execPor}, conforme as normas técnicas aplicáveis e ${P.base}.${rev ? ' O resultado da revistoria está logo abaixo de cada ficha.' : ''}`));
    fichas('8', tituloAmb);

    // ===== 9. RESULTADO DA REVISTORIA (só nas revisões R01, R02…) =====
    if (rev) ct.push(...quebra(), h2('9. Resultado da revistoria', 's9r'), ...REV.capitulo(X, 'Ambiente'));

    // ===== ANÁLISE =====
    const destaques = pend.filter(n => n.destaque), d1 = destaques.length === 1;
    const onde = [vistos.length && pl(vistos.length, 'ambiente', 'ambientes'), pacs.length && `${pl(pacs.length, 'pacote de itens', 'pacotes de itens')} da edificação`].filter(Boolean);
    const fichasTxt = `em ${pl(nNC, 'ficha', 'fichas')}`, resTxt = !nNCi ? (nVer === 1 ? 'Ele foi considerado conforme.' : 'Todos foram considerados conformes.') : !nC ? (nVer === 1 ? `Ele apresentou não conformidade, descrita ${fichasTxt}.` : `Todos apresentaram não conformidades, descritas ${fichasTxt}.`)
      : `Desses, ${pl(nC, 'foi considerado conforme', 'foram considerados conformes')} e ${pl(nNCi, 'apresentou não conformidade, descrita', 'apresentaram não conformidades, descritas')} ${fichasTxt}.`;
    ct.push(h2(`${N.an}. Análise das observações`, 's9'),
      p([!nVer ? `Nenhum dos ${nPrev} itens previstos foi verificado. Por isso, não há constatações a analisar.` : `${rev ? 'Na vistoria e na revistoria' : 'Na vistoria'}, ${verTxt}${onde.length ? `, em ${lista(onde)}` : ''}. ${resTxt}`,
        nVer && nNA && `${pl(nNA, 'item não foi avaliado', 'itens não foram avaliados')}.`, nIN && `Além dos previstos, ${pl(nIN, 'item da lista não se aplica', 'itens da lista não se aplicam')} ${P.obj.replace(/^a /, 'à ').replace(/^as /, 'às ')}.`].filter(Boolean).join(' ')));
    const sis1 = top.length === 1 ? Object.entries(porSistema)[0] : null;
    if (top.length) ct.push(p(`${sis1 ? `${sis1[1] === 1 ? 'A não conformidade está no sistema' : 'Todas as não conformidades estão no mesmo sistema'}: ${sis1[0].toLowerCase()}` : `Os sistemas com maior número de não conformidades foram ${lista(top)}`}.${destaques.length ? ` ${d1 ? 'Destaca-se, por afetar' : 'Destacam-se, por afetarem'} a segurança dos usuários ou o uso normal ${P.objDe}, ${d1 ? 'a não conformidade abaixo' : 'as não conformidades abaixo'}, cuja correção deve ser priorizada antes da ocupação:` : ''}`));
    if (destaques.length) ct.push(tabela([20 * MM, 40 * MM, '*', 28 * MM], [[th('Ficha', { alignment: 'center' }), th('Ambiente'), th('Não conformidade'), th('Destaque', { alignment: 'center' })],
      ...[...destaques].sort((a, b) => (a.destaque === 'seg' ? 0 : 1) - (b.destaque === 'seg' ? 0 : 1) || porNum(nums)(a, b))
        .map(n => rowV([20 * MM, 40 * MM, LARG - 88 * MM, 28 * MM], [T(nums[n.id], { alignment: 'center', bold: true }), tituloAmb(v.ambientes.find(a => a.id === n.ambId)), n.titulo, centro([tag(n.destaque)])]))]));
    if (nNA) ct.push(p(`${nNA === 1 ? 'O item não avaliado decorre' : `Os ${nNA} itens não avaliados decorrem`} de ${lista([...naMotivos])} e ${nNA === 1 ? 'deve ser verificado' : 'devem ser verificados'} ${rev ? 'em nova revistoria' : 'na revistoria'}.`));
    if (ensaio.length) ct.push(p(`Alguns itens dependem de ensaio específico, que não integra a vistoria por inspeção sensorial e testes de simples funcionamento: ${listaClara(ensaio)}. Recomenda-se que o contratante solicite ${P.execA} os laudos ou relatórios desses ensaios ou que contrate a sua realização por profissional habilitado.`));

    // ===== CONCLUSÃO =====
    const B = t => T(t, { bold: true });
    const naTxt = nNA ? `${pl(nNA, 'item não foi avaliado', 'itens não foram avaliados')}, por ${lista([...naMotivos])}, e ${nNA === 1 ? 'deve ser verificado' : 'devem ser verificados'}` : '';
    const nosVer = nVer === 1 ? 'no item verificado' : `nos ${nVer} itens verificados`;   // a conclusão nunca passa do que foi verificado
    const sujeito = v.tipoLaudo === 'areas' ? 'as áreas comuns apresentam' : v.tipoLaudo === 'obra' ? 'a obra apresenta' : 'o imóvel apresenta';
    if (!nVer) ct.push(h2(`${N.co}. Conclusão`, 's10'), p('Nenhum item foi verificado até agora. A conclusão depende do que for verificado na vistoria e só sai depois disso.'));
    else if (rev) {
      const novas = RES.novas, qAnt = RES.ant.length;
      ct.push(h2(`${N.co}. Conclusão`, 's10'), p(`Com base na revistoria realizada em ${dataBR(RV.data)} e no laudo anterior (revisão ${revAnt.rev}), conclui-se que:`));
      ct.push(
        p([B('a) Correções: '), qAnt > 1 ? `das ${qAnt} não conformidades constatadas antes, ${fraseResultado(v)};` : qAnt ? `a não conformidade constatada antes ${fraseResultado(v).replace(/^1 /, '')};` : 'não havia não conformidade pendente;']),
        p([B('b) Novas constatações: '), novas.length ? `${pl(novas.length, 'não conformidade foi constatada', 'não conformidades foram constatadas')} pela primeira vez na revistoria (${lista(novas.map(n => nums[n.id]))});` : 'não foram constatadas novas não conformidades;']),
        p([B('c) Recebimento: '), ...(pend.length ? [pend.length > 1 ? 'permanecem pendentes ' : 'permanece pendente a ', B(lista(pend.map(n => nums[n.id]))), `; recomenda-se que o contratante registre ${pend.length > 1 ? 'essas pendências' : 'essa pendência'} no ${P.termo} e solicite ${P.execA} ${pend.length > 1 ? 'a correção de todas' : 'a correção dela'}, com nova revistoria ao final${nNA ? `. ${naTxt} nessa nova revistoria` : ''};`]
          : [`${v.ncs.length > 1 ? 'todas as não conformidades foram corrigidas' : v.ncs.length ? 'a não conformidade foi corrigida' : 'não há não conformidade registrada'} e, do ponto de vista técnico, não foram identificados impedimentos ao recebimento ${P.objDe}${nNA ? ` ${nosVer}. ${naTxt} em nova visita ou registrad${nNA === 1 ? 'o' : 'os'} como ressalva no ${P.termo}` : ''};`])]),
        p([B('d) Uso e manutenção: '), 'recomenda-se seguir o manual de uso, operação e manutenção (ABNT NBR 14037) e realizar as manutenções previstas (ABNT NBR 5674), observando os prazos de garantia (ABNT NBR 17170).']));
    } else {
      ct.push(h2(`${N.co}. Conclusão`, 's10'), p(`Com base ${lista([`na vistoria realizada em ${IDA.datasIdas(v)}`, 'nos testes de simples funcionamento', docs.some(recebido) && 'na documentação disponibilizada'].filter(Boolean))}, conclui-se, em resposta ao objetivo deste laudo (item 2), que:`));
      const semBase = !semDocs && bases.length < BASE_DOC.length ? ' e a falta dos documentos indicados no item 6' : '';
      if (nNC) {
        const su = [[seg, 'a segurança dos usuários'], [uso, `o uso normal ${P.objDe}`]].filter(([l]) => l.length).map(([l, o]) => `${l.length === 1 ? 'a não conformidade' : 'as não conformidades'} ${lista(l)} ${l.length === 1 ? 'afeta' : 'afetam'} ${o}`);
        ct.push(
          p([B('a) Condição geral: '), `${sujeito} ${pl(nNC, 'não conformidade, descrita', 'não conformidades, descritas')} no item 8${!temCq || !ncsOrd.some(naPlanta) ? '' : ncsOrd.every(naPlanta) ? ` e ${nNC === 1 ? 'localizada' : 'localizadas'} no croqui do item 7.1` : ', com a localização de parte delas no croqui do item 7.1'}, em desacordo com ${contra};`]),
          p([B('b) Segurança e uso: '), su.length ? `${su.join('; ')}; ${seg.length + uso.length === 1 ? 'ela deve ser corrigida' : 'elas devem ser corrigidas'} antes da ocupação;` : `não foram constatadas, ${nNA ? nosVer : 'na vistoria'}, não conformidades que afetem a segurança dos usuários ou o uso normal ${P.objDe};`]),
          p([B('c) Itens não avaliados: '), nNA ? `${naTxt} na revistoria;` : 'todos os itens previstos foram avaliados;']),
          p([B('d) Recebimento: '), 'recomenda-se que o contratante ', B(`não assine o ${P.termo} sem ressalvas`), `, que registre nesse termo ${nNC === 1 ? 'a não conformidade constatada' : 'as não conformidades constatadas'} e que anexe a ele este laudo, solicitando ${P.execA} a correção ${nNC === 1 ? 'dela' : 'de todas elas'};`]),
          p([B('e) Revistoria: '), `recomenda-se a revistoria ${P.objDe} após ${nNC === 1 ? 'a correção, para verificar a não conformidade' : 'a conclusão das correções, para verificar cada não conformidade'}${nNA ? ` e ${nNA === 1 ? 'o item não avaliado' : 'os itens não avaliados'}` : ''}, com a emissão da revisão ${prox} deste laudo.`]));
      } else {
        ct.push(
          p([B('a) Condição geral: '), nNA ? `não foram constatadas não conformidades ${nosVer}, de ${nPrev} previstos. ${nVer === 1 ? 'Ele estava' : 'Eles estavam'}, na data da vistoria, em conformidade com ${conforme}, observadas as condições limitantes do item 3${semBase};`
            : `não foram constatadas não conformidades nos elementos e sistemas vistoriados, que se apresentaram, na data da vistoria, em conformidade com ${conforme}, observadas as condições limitantes do item 3${semBase};`]),
          p([B('b) Itens não avaliados: '), nNA ? `${naTxt} antes da ocupação. Esta conclusão não se estende a ${nNA === 1 ? 'ele' : 'eles'}${vicio ? `. ${vicio.replace(/\.$/, '')}` : ''};` : 'todos os itens previstos foram avaliados;']),
          p([B('c) Recebimento: '), nNA ? `quanto ao que foi verificado, não foram identificados impedimentos técnicos ao recebimento ${P.objDe}. Recomenda-se verificar ${nNA === 1 ? 'o item não avaliado' : `os ${nNA} itens não avaliados`} antes da assinatura do ${P.termo} ou, se isso não for possível, ${nNA === 1 ? 'registrá-lo' : 'registrá-los'} nesse termo como ressalva;`
            : `do ponto de vista técnico, não foram identificados impedimentos ao recebimento ${P.objDe};`]),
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
      const n0 = secFim.length ? parseInt(titulo, 10) : 0;   // com textos próprios antes, o encerramento muda de número
      if (n0) titulo = titulo.replace(/^\d+/, n0 + secFim.length);
      const bl = { stack: [{ ...h2(titulo, id), headlineLevel: undefined }, // dentro de bloco inquebrável: sem a regra de "não deixar título no pé"
        p(frase), ...(extra ? [p(extra)] : []),
        p(`${cidade || '__________'}, ${extenso(hoje())}.`, { margin: [0, 4, 0, 0] }),
        difRT && !soAut
          ? { columns: [bloco(assin, mAss, r.nome, com(' · ', r.titulo, r.crea), 'ELABORADO POR', LA2), bloco(assRT, mRT, rt.nome, com(' · ', rt.titulo, rt.crea), femRT ? 'RESPONSÁVEL TÉCNICA' : 'RESPONSÁVEL TÉCNICO', LA2)], columnGap: (LARG - 2 * LA2) , margin: [0, assin || assRT ? 7 * MM : 6 * MM, 0, 0] }
          : { stack: [
          assin ? imgAss(assin, mAss, LA) : brancoAss(),
          { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LA, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 5] },
          { text: r.nome, font: 'Mont', bold: true, fontSize: 10, alignment: 'center' },
          { text: com(' · ', r.titulo, r.crea), alignment: 'center', fontSize: 10, margin: [0, 2, 0, 0] },
          { text: E.nome, alignment: 'center', fontSize: 10, color: C.cinza, margin: [0, 1, 0, 0] }], margin: [(LARG - LA) / 2, assin ? 7 * MM : 6 * MM, (LARG - LA) / 2, 0] },
      ], unbreakable: true };
      return n0 ? { stack: [...secFim.flatMap((s, i) => [h2(`${n0 + i}. ${s.tit.trim()}`, `px${i}`), ...corpoSecao(s)]), bl] } : bl;
    }

    // ===== ANEXOS =====
    if (temA) {
      if (artPags.length) artPags.forEach((f, i) => ct.push({ text: '', pageBreak: 'before' }, { text: '.', color: '#ffffff', id: `art${i}`, headlineLevel: `art${i}`, fontSize: 1, lineHeight: 1 }));
      else ct.push({ text: '', pageBreak: 'before' }, h2(titAnexo('art'), 'anx-art'),
        { table: { widths: ['*'], heights: [150 * MM], body: [[{ text: [{ text: `ART nº ${r.art || '—'}\n`, font: 'Mont', bold: true, color: C.terra, fontSize: 12 }, 'Página da ART a anexar.'], alignment: 'center', color: C.cinza2, margin: [0, 65 * MM, 0, 0] }]] },
          layout: { hLineWidth: () => 1, vLineWidth: () => 1, hLineColor: () => C.bege2, vLineColor: () => C.bege2, hLineStyle: () => ({ dash: { length: 3, space: 2 } }), vLineStyle: () => ({ dash: { length: 3, space: 2 } }) } });
    }
    if (temB) {   // só os croquis de medidas (o de localização fica no item 7)
      croquis.filter(q => q.imgMed).forEach((cq, i) => ct.push({ text: '', pageBreak: 'before' }, ...(i === 0 ? [h2(titAnexo('croqui'), 'anx-croqui')] : []), ...(cq.nome ? [h3(cq.nome, undefined, false)] : []),
        ...(i === 0 ? [p('Croqui esquemático com as cotas das paredes e as áreas dos ambientes, calculadas sobre o desenho (face a face das paredes), inclusive nos cômodos fora de esquadro. As medidas servem à constatação e não constituem levantamento cadastral.')] : []),
        { image: cq.imgMed.url, fit: [LARG, (cq.nome ? 185 : 192) * MM], alignment: 'center', margin: [0, 2, 0, 8] }));
      let prim = !croquis.some(q => q.imgMed);   // a planta e o corte de cada escada marcada no croqui
      croquis.forEach(cq => cq.imgsDet.forEach(im => { ct.push({ text: '', pageBreak: 'before' }, ...(prim ? [h2(titAnexo('croqui'), 'anx-croqui')] : []), ...(cq.nome ? [h3(cq.nome, undefined, false)] : []), { image: im.url, fit: [LARG, (prim ? 200 : 212) * MM], alignment: 'center', margin: [0, 2, 0, 0] }); prim = false; }));
    }
    if (temD) ct.push({ text: '', pageBreak: 'before' }, ...(TEC?.termo || CAUT.termo)(X));
    // outros anexos: cada página do documento numa folha, com o cabeçalho do laudo ou ocupando a folha inteira
    for (const a of outros) a.pags.forEach((g, i) => {
      const im = img[g.id], n = a.pags.length, um = i === 0, tit = titAnexo(a.id);
      if (a.cheia) return ct.push({ text: '', pageBreak: 'before' }, { text: '.', color: '#ffffff', ...(um ? { id: idAnexo(a.id) } : {}), headlineLevel: `fl-${g.id}`, fontSize: 1, lineHeight: 1 });
      const alt = H - MT - MB - (um ? 46 + (tit.length > 62 ? 18 : 0) : 6) * ESC - (n > 1 ? 14 : 0), s = Math.min(LARG / im.w, alt / im.h), w = im.w * s;
      ct.push({ text: '', pageBreak: 'before' }, ...(um ? [h2(tit, idAnexo(a.id))] : []),
        { margin: [(LARG - w) / 2, 2, 0, 0], unbreakable: true, table: { widths: [w], body: [[{ image: urlFig(im), width: w, height: im.h * s }]] }, layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => C.bege2, vLineColor: () => C.bege2, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 } },
        ...(n > 1 ? [{ text: `${a.t} · página ${i + 1} de ${n}`, font: 'Mont', fontSize: 7.2, color: C.cinza, alignment: 'center', margin: [0, 3, 0, 0] }] : []));
    });

    // páginas da ART (vindas da primeira passada): sem cabeçalho, rodapé ou marca d'água; a imagem ocupa a folha
    const artNaPag = {};
    artPags.forEach((f, i) => { if (info.pag[`art${i}`]) artNaPag[info.pag[`art${i}`]] = img[f.id]; });
    const folhaDoc = {}; outros.filter(a => a.cheia).forEach(a => a.pags.forEach(g => { if (info.pag[`fl-${g.id}`]) folhaDoc[info.pag[`fl-${g.id}`]] = img[g.id]; }));
    const ehArt = pg => !!(artNaPag[pg] || folhaDoc[pg]);
    if (ESC !== 1) escalar(ct.slice(iMiolo));
    // parágrafo curto não se parte entre duas folhas (logo depois de um título só os bem curtos, para o título não ficar sozinho no pé da folha)
    const letras = t => (typeof t === 'string' ? t.length : Array.isArray(t) ? t.reduce((s, x) => s + letras(x), 0) : t?.text ? letras(t.text) : 0);
    const temTit = x => !!x && (!!x.headlineLevel || (x.stack || []).some(temTit));
    ct.forEach((n, i) => {
      if (i > iMiolo && n.text && !n.id && !n.headlineLevel && !n.pageBreak && !n.absolutePosition && letras(n.text) < (temTit(ct[i - 1]) ? 430 : 700)) n.unbreakable = true;
      if (n.ul && !n.unbreakable) n.ul.forEach(x => { if (x?.text && letras(x.text) < 430) x.unbreakable = true; });
    });

    // cabeçalho e rodapé: posição do logo, dos textos e do número da página conforme o layout
    const cab = { p: [7.5, 23], m: [9, 27.7], g: [10, 27.7] }[L.margem], altLogo = cab[1] * 15 / 27.7, linha1 = `${Doc} nº ${v.numero} · ${v.revisao}`, linha2 = `${P.curto}${TEC ? (TEC.cabecalho(X) ? ` · ${TEC.cabecalho(X)}` : '') : caut ? (im.endereco ? ` · ${im.endereco}` : '') : im.unidade ? ` · ${im.unidade}` : ''}`;
    const cabTxt = L.cabTexto === 'nao' ? { width: '*', text: '' } : { width: '*', margin: [0, altLogo * MM - 19, 0, 0], ...(L.cabLogo === 'esq' ? { alignment: 'right' } : {}), stack: [{ text: L.cabTexto === 'empresa' ? E.nome : linha1, font: 'Mont', italics: true, fontSize: 7.5, color: C.terra }, { text: L.cabTexto === 'empresa' ? `${linha1} · ${P.curto}` : linha2, font: 'Mont', fontSize: 7.5 }] };
    const cabLogo = () => (L.cabLogo === 'nao' ? [] : [{ width: cab[1] * MM, stack: [{ ...logoNo(cab[1] * MM, altLogo * MM), ...(logo.svg || L.cabLogo === 'esq' ? {} : { alignment: 'right' }) }] }]);
    const numPag = (pg, n) => ({ width: 'auto', table: { widths: [(L.numForma === 'total' ? 19 : 11) * MM], body: [[{ text: L.numForma === 'total' ? `${pg} de ${n}` : String(pg), font: 'Mont', bold: true, fontSize: 8, color: '#fff', fillColor: C.terra, alignment: 'center' }]] }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 3, paddingBottom: () => 2 } });
    const rodTxt = (alignment = 'left', texto = contato) => ({ width: '*', text: L.rodape ? texto : '', font: 'Mont', italics: true, fontSize: 7.3, color: C.terra, margin: [0, 3.5, 0, 0], ...(alignment === 'left' ? {} : { alignment }) });

    return {
      pageSize: 'A4', pageMargins: [ML, MT, ML, MB],
      ...(previa ? { watermark: { text: 'PRÉVIA', font: 'Mont', bold: true, color: C.terra, opacity: 0.16, fontSize: 130, angle: -52 } } : {}),
      info: { title: `${Doc} ${v.numero} ${v.revisao} – ${P.curto.replace('Vistoria de ', '')}`, author: E.nome, subject: P.nome, creator: 'FMM Engenharia' },
      defaultStyle: { font: 'Carlito', fontSize: 10.5 * ESC, lineHeight: ALT, color: C.graf },
      styles: ESTILOS(),
      header: pg => (pg === 1 || ehArt(pg) ? null : { margin: [ML, cab[0] * MM, ML, 0], columns: L.cabLogo === 'esq' ? [...cabLogo(), cabTxt] : [cabTxt, ...cabLogo()] }),
      footer: (pg, n) => { info.contou = n; return pg === 1 || ehArt(pg) ? null : { margin: [ML, MB - 5.5 * MM - 15, ML, 0], columns: L.numPos === 'esq' ? [numPag(pg, n), rodTxt('right')] : L.numPos === 'centro' ? [rodTxt('left', [E.nome, E.site].filter(Boolean).join(' · ')), numPag(pg, n), rodTxt('right', [E.telefone, !E.site && E.email].filter(Boolean).join(' · '))] : [rodTxt(), numPag(pg, n)] }; },
      background: pg => {
        if (pg === 1) return CAPA.fundoCapa(KC);
        const d = folhaDoc[pg], a = artNaPag[pg];
        if (d) { const s = Math.min(W / d.w, H / d.h), w = d.w * s, h = d.h * s; return [{ image: d.url, width: w, height: h, absolutePosition: { x: (W - w) / 2, y: (H - h) / 2 } }]; }
        if (a) {
          const s = Math.min(W / a.w, H / a.h), w = a.w * s, h = a.h * s, out = [{ image: a.url, width: w, height: h, absolutePosition: { x: (W - w) / 2, y: (H - h) / 2 } }];
          if (v.artAss?.on && pg === Math.max(...Object.keys(artNaPag).map(Number))) {
            const LAa = 62 * MM, rt = engRT, dt = v.artAss.data ? dataBR(v.artAss.data) : '';
            out.push({ absolutePosition: { x: (W - LAa) / 2, y: H * Math.min(0.95, Math.max(0.4, (v.artAss.y || 85) / 100)) - ZASS - 30 }, columns: [{ width: LAa, stack: [
              { text: [v.artAss.local, dt].filter(Boolean).join(', '), alignment: 'center', fontSize: 10, margin: [0, 0, 0, 4] },
              assArt ? imgAss(assArt, mArt, LAa) : brancoAss(),
              { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LAa, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 3] },
              { text: rt?.nome || r.nome, alignment: 'center', font: 'Mont', bold: true, fontSize: 9 }, { text: [rt?.titulo, rt?.crea].filter(Boolean).join(' · '), alignment: 'center', fontSize: 8.5 }] }] });
          }
          return out;
        }
        const mw = 125 * MM, mh = marca.svg ? null : mw * marca.h / marca.w;
        const ret = (x, y, w, h, color) => ({ canvas: [{ type: 'rect', x: 0, y: 0, w, h, color }], absolutePosition: { x, y } });
        return [...(L.marca !== 'nao' ? [marca.svg ? { svg: marca.svg, width: mw, absolutePosition: { x: (W - mw) / 2, y: 92 * MM } } : { image: urlFig(marca), width: mw, height: mh, absolutePosition: { x: (W - mw) / 2, y: (H - mh) / 2 - 10 * MM } }] : []),
          ...(L.fundo === 'onda' ? [{ svg: onda(), width: W, absolutePosition: { x: 0, y: H - 24 * MM } }] : L.fundo === 'faixa' ? [ret(0, H - 4.6 * MM, W, 1.2 * MM, C.bege), ret(0, H - 3.4 * MM, W, 3.4 * MM, C.terra)] : L.fundo === 'linha' ? [ret(ML, H - 14 * MM, LARG, 0.7, C.bege2)] : []),
          ...(L.cabLinha ? [ret(ML, MT - 4.4 * MM, LARG, 0.7, C.bege2)] : [])];
      },
      pageBreakBefore: no => {
        if (typeof no.headlineLevel === 'string' && no.startPosition) info.pag[no.headlineLevel] = no.startPosition.pageNumber;
        const vr = no.startPosition?.verticalRatio ?? 0, n1 = no.headlineLevel === 1 || no.headlineLevel === 3;
        // 3: seção que começa com ficha ou tabela grande; 4: legenda, que acompanha a folha de controle; 5: sumário na mesma folha da apresentação, se couber; "todos": cada item em folha nova
        return (n1 && L.partes === 'todos' && vr > 0.02) || ((no.headlineLevel === 1 || no.headlineLevel === 4) && vr > 0.78) || (no.headlineLevel === 2 && vr > 0.86) || (no.headlineLevel === 3 && vr > 0.5) || (no.headlineLevel === 5 && vr > 0.1 && vr + info.sum > 1);
      },
      content: ct,
    };
  }

  // Quantos blocos de cada ficha vão juntos (texto, fotos, revistoria). A posição de um bloco é a de onde ele começaria; a altura é a distância até o
  // começo do próximo ou, quando ele foi para a folha seguinte, até o alto dessa folha. A ficha que se partiria entre duas folhas vai inteira para a
  // seguinte se não deixar mais de meia folha em branco, ou se o que ficaria para trás for pouco (até um terço da folha).
  function medirFichas(ct) {
    const ns = ct.filter(n => n.positions?.length), util = H - MT - MB, out = {}; let y = null;   // y: altura simulada, só depois que alguma ficha mudou de folha
    const pos = n => n.positions[n.unbreakable ? n.positions.length - 1 : 0];   // a primeira linha não serve quando é um título com id: o pdfmake troca a folha dela pela folha final
    for (let i = 0; i < ns.length; i++) {
      const id = ns[i].fichaDe; if (!id) { y = null; continue; } if (out[id] !== undefined) continue;
      const hs = []; let folha = 0, parte = false, ficou = 0;   // folha em que cada bloco caiu na medição
      for (let k = i; ns[k]?.fichaDe === id; k++) {
        const a = pos(ns[k]), b = ns[k + 1] && pos(ns[k + 1]), mesma = b && b.pageNumber === a.pageNumber, alto = b ? b.top - MT : 0, h = mesma ? b.top - a.top : alto > 6 ? alto : util - (a.top - MT);
        const pg = a.pageNumber + (!mesma && alto > 6 && a.top - MT > 2 ? 1 : 0); if (!folha) folha = pg; if (pg > folha) parte = true; else ficou += h;
        hs.push([!!ns[k].unbreakable, h]);
      }
      let y0 = y;
      if (y === null) { const a = pos(ns[i]); y0 = folha > a.pageNumber ? 0 : a.top - MT; }
      else { let t = y; parte = false; ficou = 0; hs.forEach(([, h], k) => { if (t + h > util) { if (k) parte = true; else y0 = 0; t = h; } else t += h; if (!parte) ficou += h; }); }
      let q = 0, soma = 0; for (const [inteiro, h] of hs) { if (!inteiro || soma + h > util * 0.98) break; soma += h; q++; }
      const mover = parte && q > 1 && y0 > 2 && (util - y0 <= util * 0.5 || ficou <= util * 0.34);
      out[id] = mover ? q : 1;
      if (mover || y !== null) { let t = mover ? soma : y0; hs.slice(mover ? q : 0).forEach(([, h]) => { t = t + h > util ? h : t + h; }); y = t; }
    }
    return out;
  }
  const novo = dd => { dd.content = colar(dd.content); return window.pdfMake.createPdf(dd, LAYOUTS, FONTES, rec.vfs); };
  const gerar = dd => arquivo(novo(dd));
  const medir = async dd => { novo(dd).getStream(); await new Promise(r => setTimeout(r)); return dd; };   // só distribui o conteúdo pelas folhas, sem montar o arquivo
  // Cada quebra que o pdfmake acrescenta antes de um título faz ele distribuir tudo de novo. As que já apareceram na medição entram prontas na passada seguinte.
  const titulos = (n, l = [], dentro = false) => { if (Array.isArray(n)) n.forEach(x => titulos(x, l, dentro)); else if (n && typeof n === 'object') { const f = dentro || !!n.fichaDe; if (n.headlineLevel) l.push([n, f]); if (n.fichaDe) l.push([null, true]); titulos(n.stack || n.columns || n.ul || n.ol || n.table?.body, l, f); } return l; };
  // O sumário que ficou em folha própria volta à margem normal do título (a maior só serve quando ele vem logo abaixo da apresentação).
  const repetir = (dd, de, ateFicha) => { const a = titulos(de.content), b = titulos(dd.content); for (let i = 0; i < a.length && i < b.length; i++) { if (ateFicha && b[i][1]) break; if (b[i][0] && a[i][0]?.pageBreak === 'before') { b[i][0].pageBreak = 'before'; if (b[i][0].headlineLevel === 5) delete b[i][0].margin; } } return dd; };
  const paginas = (n, pag) => { if (Array.isArray(n)) n.forEach(x => paginas(x, pag)); else if (n && typeof n === 'object') { if (typeof n.id === 'string' && n.positions?.length) pag[n.id] ??= n.positions[0].pageNumber; paginas(n.stack || n.columns || n.table?.body, pag); } return pag; };
  etapa('Montando as páginas…');
  let info = { total: 0, pag: {} }, dd = montar(info);
  if (word) {   // o sumário leva as folhas da medição do PDF (no Word, F9 atualiza). A medição mexe na descrição: o Word usa outra, limpa
    etapa('Gerando o Word…'); const i0 = { total: 0, pag: {} }, m = await medir(montar(i0)), d = montar({ total: '{FOLHAS}', pag: {} });   // com total, as fotos vão de verdade: sem ele, a montagem é só de medida
    d.content = colar(d.content); return paraWord(d, LAYOUTS, { ...paginas(m.content, {}), total: i0.contou });
  }
  if (so) return gerar(dd);
  await medir(dd);
  const juntos = medirFichas(dd.content);
  // manter a ficha junto das fotos pode mudar o número de folhas: mede de novo, ainda sem as fotos (antes da primeira ficha nada muda)
  if (Object.values(juntos).some(q => q > 1)) { info = { total: 0, pag: {}, juntos }; dd = await medir(repetir(montar(info), dd, true)); }
  etapa('Gerando o PDF…');
  for (let i = 0; ; i++) {   // o total de folhas e as folhas da ART têm de ser os mesmos da medição; se mudarem, gera de novo
    const m = info; info = { total: m.contou, pag: { ...m.pag }, juntos };
    dd = repetir(montar(info), dd);
    const blob = await gerar(dd);
    if (i > 1 || (info.contou === m.contou && Object.keys(m.pag).every(k => m.pag[k] === info.pag[k]))) { if (saida) Object.assign(saida, { total: info.contou, pag: paginas(dd.content, {}), ficha: dd.content.find(n => n.fichaDe && n.positions?.length)?.positions.at(-1).pageNumber || 0 }); return blob; }
  }
}

// ---------- folha do croqui avulso (sem laudo), com a identidade visual da empresa ----------
// folhas: [{ nome, blob, recorte: {w, h}, upm, escala }]; d: { titulo, cliente, endereco, assunto, data, autor, obs, papel: 'A4'|'A3', orient: 'auto'|'h'|'v', modo: 'tec'|'fit' }
const ESCALAS = [10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 1000];
async function montarFolhaCroqui(folhas, d, { lerFoto }) {
  const rec = await carregar(), E = cfg.ler(); aplicarCores(E.cor, E.cor2); aplicarLayout(LAY.padraoDaEmpresa(E));
  let logo; const bl = E.logoId ? await lerFoto(E.logoId) : null;
  if (bl) { const l = await sobreBranco(bl), s = Math.min(34 * MM / l.w, 16 * MM / l.h); logo = { image: l.url, width: l.w * s }; }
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
    if (L.fundo === 'onda') ct.push(em(0, h - hr, { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hr}" viewBox="0 0 ${w} ${hr}"><path fill="${C.bege}" d="M0,${hr * 0.4} C${w * 0.27},${hr * 0.2} ${w * 0.57},${hr * 0.57} ${w},${hr * 0.17} L${w},${hr} L0,${hr} Z"/></svg>`, width: w }));
    ct.push(em(M, 10 * MM, { table: { widths: [u - 40 * MM], body: [[{ text: d.titulo || 'Croqui da edificação', font: 'Mont', bold: true, fontSize: 17, color: C.terra, lineHeight: 1 }], ...(f.nome ? [[{ text: f.nome, font: 'Mont', italics: true, fontSize: 10.5, color: C.graf }]] : [])] }, layout: 'noBorders' }));
    ct.push(em(w - M - logo.width, 7.5 * MM, logo));
    ct.push(em(M, topo, { canvas: [{ type: 'rect', x: 0, y: 0, w: u, h: fh, color: '#ffffff', lineWidth: 0.7, lineColor: C.bege2 }] }));
    ct.push(em(M + (u - iw) / 2, topo + (fh - ih) / 2, { image: im.url, width: iw, height: ih }));
    ct.push(em(M, yCar - 4.6 * MM, { text: 'Croqui esquemático, com medidas tomadas no local. Não substitui projeto nem levantamento cadastral.', fontSize: 7.5, color: C.cinza, italics: true }));
    const bordas = { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.bege2, vLineColor: () => C.bege2, paddingLeft: () => 6, paddingRight: () => 5, paddingTop: () => 3, paddingBottom: () => 0 };
    let y = yCar; const cel = ([t, v]) => ({ stack: [{ text: t.toUpperCase(), font: 'Mont', bold: true, fontSize: 5.8, color: C.terra, characterSpacing: 0.4 }, { text: String(v), fontSize: 9.5, color: C.graf, lineHeight: 1 }], fillColor: '#ffffff' });
    p.lins.forEach((l, q) => { const alt = p.hl[q] ?? 28; ct.push(em(M, y, { table: { widths: l.map(() => u / l.length - 11.6), heights: [alt - 3.6], body: [l.map(cel)] }, layout: bordas })); y += alt; });
    if (d.obs) ct.push(em(M, y, { table: { widths: [u - 11.6], heights: [p.hObs - 3.6], body: [[cel(['Observações', d.obs])]] }, layout: bordas }));
    if (L.rodape) ct.push(em(M, h - 7.5 * MM, { text: contato, font: 'Mont', italics: true, fontSize: 7.3, color: C.terra }));
  }
  const dd = { pageSize: d.papel === 'A3' ? 'A3' : 'A4', pageOrientation: orient1, pageMargins: [M, 5, M, 5], info: { title: d.titulo || 'Croqui', author: E.nome, creator: 'FMM Engenharia' }, defaultStyle: { font: 'Carlito', fontSize: 10, color: C.graf }, content: ct };
  return arquivo(window.pdfMake.createPdf(dd, LAYOUTS, FONTES, rec.vfs));
}
