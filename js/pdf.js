// Gera o PDF do laudo de recebimento direto no aparelho (pdfmake), no layout do Modelo v0.8.
// Textos: Textos_Padrao_Recebimento.md v0.3. Fontes embutidas: Carlito (texto) e Montserrat (títulos).
import { GRUPOS, itensDoTipo, TIPOS_IMOVEL, EQUIPAMENTOS, acharItem } from './roteiro.js';
import { numerarNCs } from './laudo.js';

const MM = 72 / 25.4;
const W = 595.28, H = 841.89;
const ML = 18 * MM, MT = 31 * MM, MB = 28 * MM;
const LARG = W - 2 * ML; // largura útil (174 mm)
const C = { terra: '#B15C34', bege: '#E3D5C1', bege2: '#D6C4AD', off: '#F8F4EE', graf: '#3A2E29', linha: '#E6DCCF', terraClaro: '#F5E6DC', cinza: '#7d716a', cinza2: '#9a8f88', texto2: '#5a504b', titulo: '#2b2522', nota: '#6b5f59' };
const CONTATO = 'FMM Engenharia · fmmengenharia.com.br · (13) 99620-1996';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const extenso = d => { const x = new Date(d + 'T12:00'); return `${x.getDate()} de ${MESES[x.getMonth()]} de ${x.getFullYear()}`; };
const dataBR = d => d ? d.split('-').reverse().join('/') : '___/___/____';
const lista = arr => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} e ${arr.at(-1)}`;
const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const semPonto = s => String(s ?? '').replace(/\.+$/, '');
const MOTIVO_TXT = { 'sem energia': 'ausência de energia elétrica', 'sem água': 'ausência de abastecimento de água', 'sem gás': 'fornecimento de gás não ligado', 'sem acesso': 'falta de acesso', 'exige ensaio específico': 'necessidade de ensaio específico', 'outro': 'outros motivos', 'sem resposta': 'não terem sido verificados em campo' };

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
    const vfs = {};
    await Promise.all(arqs.map(async a => {
      const r = await fetch(`assets/${a}`); if (!r.ok) throw new Error(`fonte ${a} não encontrada`);
      vfs[a] = b64(await r.arrayBuffer());
    }));
    const svg = async n => (await (await fetch(`assets/${n}.svg`)).text()).replace(/<metadata>[\s\S]*?<\/metadata>/, '').replace(/\s+xmlns:c2pa="[^"]*"/, '');
    const logo = await svg('fmm-logo-completo-terracota');
    const simbolo = await svg('fmm-logo-simbolo-terracota');
    return { vfs, logo, marca: simbolo.replace(/fill="#B15C34"/g, 'fill="#B15C34" fill-opacity="0.06"') };
  })();
  base.catch(() => { base = null; });
  return base;
}
function b64(buf) {
  const b = new Uint8Array(buf); let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
const FONTES = {
  Carlito: { normal: 'Carlito-Regular.ttf', bold: 'Carlito-Bold.ttf', italics: 'Carlito-Italic.ttf', bolditalics: 'Carlito-BoldItalic.ttf' },
  Mont: { normal: 'Montserrat_400Regular.ttf', bold: 'Montserrat_700Bold.ttf', italics: 'Montserrat_600SemiBold.ttf', bolditalics: 'Montserrat_700Bold.ttf' },
};
const ONDA_CAPA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 31"><path fill="#E3D5C1" d="M0,15.5 C55,12.6 120,16.8 210,9.6 L210,31 L0,31 Z"/><path fill="#B15C34" d="M0,9.6 C55,6.4 120,10.8 210,3.4 L210,7.4 C120,14.6 55,10.2 0,13.6 Z"/></svg>`;
const ONDA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 595.28 68.03"><path fill="#E3D5C1" d="M0,27.21 C158.74,13.61 337.32,38.55 595.28,11.34 L595.28,68.03 L0,68.03 Z"/></svg>`;

// ---------- imagens ----------
async function bitmap(blob) { return createImageBitmap(blob); }
async function jpeg(blob, max = 1400, q = 0.8) {
  const bmp = await bitmap(blob);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return { url: cv.toDataURL('image/jpeg', q), w: cv.width, h: cv.height };
}
async function croqui(blob, pinos) {
  const bmp = await bitmap(blob);
  const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(bmp, 0, 0, cv.width, cv.height);
  const r = Math.max(13, Math.round(Math.max(cv.width, cv.height) * 0.021));
  for (const p of pinos) {
    const x = p.x * cv.width, y = p.y * cv.height;
    g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fillStyle = C.terra; g.fill();
    g.lineWidth = Math.max(2, r * 0.18); g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.05)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(p.t, x, y + r * 0.05);
  }
  return { url: cv.toDataURL('image/jpeg', 0.88), w: cv.width, h: cv.height };
}

// ---------- blocos de layout ----------
const NH1 = t => (typeof t !== 'string' || !/\w-\w/.test(t) ? [t] : t.split(/(\S*\w-\w\S*)/).filter(Boolean).map(s => (/\w-\w/.test(s) ? { text: s, noWrap: true } : s)));
const NH = t => (Array.isArray(t) ? t.flatMap(NH1) : typeof t === 'string' && /\w-\w/.test(t) ? NH1(t) : t);
const T = (text, o = {}) => ({ text, ...o });
const p = (text, o = {}) => ({ text: NH(text), style: 'p', ...o });
const h2 = (text, id) => ({ stack: [{ text, style: 'h2', id }, { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LARG, y2: 0, lineWidth: 0.6, lineColor: C.linha }], margin: [0, 2, 0, 8] }], headlineLevel: 1, margin: [0, 8, 0, 0] });
const h3 = (text, id) => ({ text, style: 'h3', id, headlineLevel: 2 });
const ul = itens => ({ ul: itens.map(t => ({ text: NH(t), margin: [0, 0, 0, 2.6] })), markerColor: C.terra, margin: [5, 0, 0, 5], alignment: 'justify' });
const nota = text => ({ text, style: 'nota' });
const th = (t, o = {}) => ({ text: t.toUpperCase(), style: 'th', ...o });
const tabela = (widths, body, o = {}) => ({ table: { headerRows: o.semCab ? 0 : 1, widths, body, dontBreakRows: true }, layout: 'fmm', margin: [0, 1, 0, 7], ...o.extra });
const kv = linhas => ({ table: { widths: [42 * MM, '*'], body: linhas.map(([k, v]) => [{ text: k.toUpperCase(), style: 'kvk', margin: [0, 1.5, 0, 0] }, { text: v }]), dontBreakRows: true }, layout: 'fmmkv', margin: [0, 1, 0, 7] });

const TAGS = { c: ['CONFORME', C.graf, null, C.bege2], nc: ['NÃO CONFORME', '#fff', C.terra, C.terra], na: ['NÃO AVALIADO', C.graf, C.bege, C.bege], in: ['INEXISTENTE', C.cinza2, null, '#c8bdb5'], seg: ['SEGURANÇA', '#fff', C.graf, C.graf], uso: ['USO', C.terra, null, C.terra] };
function tag(k) {
  const [t, cor, fundo, borda] = TAGS[k];
  return { table: { body: [[{ text: t, font: 'Mont', bold: true, fontSize: 6.3, color: cor, fillColor: fundo, characterSpacing: 0.4, noWrap: true, lineHeight: 1 }]] },
    layout: { hLineWidth: () => 0.7, vLineWidth: () => 0.7, hLineColor: () => borda, vLineColor: () => borda, paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 2.2, paddingBottom: () => 1.2 } };
}
const centro = nos => ({ columns: [{ width: '*', text: '' }, ...nos.map(n => ({ width: 'auto', stack: [n] })), { width: '*', text: '' }], columnGap: 3 });

const LAYOUTS = {
  fmm: {
    hLineWidth: () => 0.6, vLineWidth: () => 0.6,
    hLineColor: (i, node) => (node.table.headerRows && i <= 1 ? C.terra : C.linha),
    vLineColor: (i, node, row) => (node.table.headerRows && row === 0 ? C.terra : C.linha),
    fillColor: row => null,
    paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 4.2, paddingBottom: () => 3.6,
  },
  fmmkv: {
    hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha,
    fillColor: (row, node, col) => (col === 0 ? C.off : null),
    paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 4.2, paddingBottom: () => 3.6,
  },
};

// Figura com foto e legenda
function figura(img, caixa, legenda) {
  return { stack: [{ image: img.url, fit: caixa, alignment: 'center' }, legenda ? { text: legenda, style: 'leg' } : ''], unbreakable: true, margin: [0, 0, 0, 6] };
}
function grade(figs, porLinha) {
  const linhas = [];
  for (let i = 0; i < figs.length; i += porLinha) {
    const cols = figs.slice(i, i + porLinha).map(f => ({ width: '*', stack: [f] }));
    while (cols.length < porLinha) cols.push({ width: '*', text: '' });
    linhas.push({ columns: cols, columnGap: 4 * MM });
  }
  return linhas;
}

// ---------- o laudo ----------
export async function gerarPDF(v, { lerFoto, etapa = () => {} }) {
  etapa('Carregando fontes e modelo…');
  const rec = await carregar();
  const nums = numerarNCs(v);
  const ncsOrd = [...v.ncs].sort((a, b) => nums[a.id].localeCompare(nums[b.id]));
  const ambs = v.ambientes.filter(a => a.tipo !== 'G');
  const c = v.cliente, im = v.imovel, vi = v.vistoria, r = v.responsavel, op = v.opcionais || {};
  const ti = TIPOS_IMOVEL.find(t => t.id === im.tipo) || TIPOS_IMOVEL[0];
  const fem = /engenheira|arquiteta/i.test(r.titulo || '');
  const respTxt = `${r.titulo} ${r.nome}`;

  // fotos
  etapa('Preparando as fotos…');
  const img = {};
  const ids = [...ncsOrd.flatMap(n => n.fotos.map(f => f.id)), ...ambs.map(a => a.fotoGeral).filter(Boolean),
    ...(op.fotosImovel ? (v.fotosImovel || []).map(f => f.id) : []), ...(op.art ? (v.artFotos || []).map(f => f.id) : [])];
  let k = 0;
  for (const id of ids) {
    etapa(`Preparando as fotos… ${++k} de ${ids.length}`);
    const b = await lerFoto(id); if (b) img[id] = await jpeg(b);
  }
  let imgCroqui = null;
  if (op.croqui && v.planta) {
    const b = await lerFoto(v.planta.id);
    if (b) imgCroqui = await croqui(b, ncsOrd.filter(n => n.croqui).map(n => ({ ...n.croqui, t: nums[n.id].slice(3) })));
  }
  const fotosImovel = op.fotosImovel ? (v.fotosImovel || []).filter(f => img[f.id]) : [];
  const fotosAmb = ambs.filter(a => img[a.fotoGeral]);
  const artFotos = op.art ? (v.artFotos || []).filter(f => img[f.id]) : [];
  const temA = !!op.art, temB = !!imgCroqui, temC = fotosAmb.length > 0;
  const anexos = [temA && 'A – ART', temB && 'B – Croqui', temC && 'C – Fotos gerais'].filter(Boolean);

  // contagens
  let nItens = 0, nC = 0, nNA = 0, nIN = 0;
  const naMotivos = new Set();
  for (const a of v.ambientes) for (const g of itensDoTipo(a.tipo)) for (const i of g.itens) {
    nItens++; const s = a.itens[i.id] || {};
    if (s.s === 'C') nC++; else if (s.s === 'IN') nIN++;
    else if (s.s === 'NA' || !s.s) { nNA++; naMotivos.add(MOTIVO_TXT[(s.motivo || 'sem resposta').toLowerCase()] || s.motivo); }
  }
  const nNC = v.ncs.length;
  const seg = ncsOrd.filter(n => n.destaque === 'seg').map(n => nums[n.id]);
  const uso = ncsOrd.filter(n => n.destaque === 'uso').map(n => nums[n.id]);
  const porSistema = {};
  for (const n of v.ncs) { const g = GRUPOS.find(g => g.itens.some(i => i.id === n.itemId)); if (g) porSistema[g.nome] = (porSistema[g.nome] || 0) + 1; }
  const top = Object.entries(porSistema).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, q]) => `${s.toLowerCase()} (${q})`);
  const docs = [['Memorial descritivo', 'memorial', 'Base da análise de conformidade'], ['Planta da unidade', 'planta', 'Base do croqui e da nomenclatura dos ambientes'],
    ['Manual do proprietário (NBR 14037)', 'manual', 'Prazos de garantia e orientações de uso'], ['Projetos executivos', 'projetos', 'Consulta de especificações']];
  const faltaDoc = docs.filter(d => !v.documentos[d[1]]).map(d => d[0].replace(/ \(.*\)/, '').toLowerCase());
  const sistemas = [...new Set(v.ambientes.flatMap(a => itensDoTipo(a.tipo).filter(g => g.id !== 'geral' && (vi.gas || g.id !== 'gas')).map(g => g.nome.toLowerCase())))];
  const ncsPorAmb = ambs.concat(v.ambientes.filter(a => a.tipo === 'G')).map(a => ({ a, ncs: ncsOrd.filter(n => n.ambId === a.id) })).filter(x => x.ncs.length);
  const cidade = (im.cidade || '').split('/')[0].trim();

  etapa('Montando as páginas…');
  const ct = [];

  // ===== CAPA =====
  ct.push(
    { svg: rec.logo, width: 40 * MM, absolutePosition: { x: 19 * MM, y: 9 * MM } },
    { absolutePosition: { x: 19 * MM, y: 16.5 * MM }, columns: [{ width: '*', text: '' }, { width: 'auto', margin: [0, 0, 1 * MM, 0], stack: [
      { text: `LAUDO Nº ${v.numero}`, font: 'Mont', bold: true, fontSize: 8.6, color: C.terra, characterSpacing: 0.3, alignment: 'right' },
      { text: `REVISÃO ${v.revisao}`, font: 'Mont', italics: true, fontSize: 6.8, color: C.cinza2, characterSpacing: 1, alignment: 'right', margin: [0, 3, 0, 0] }] }] },
    { absolutePosition: { x: 19 * MM, y: 52 * MM }, stack: [
      { text: 'LAUDO TÉCNICO DE VISTORIA DE', font: 'Mont', bold: true, fontSize: 10.5, color: C.terra, characterSpacing: 0.2 },
      { text: 'Recebimento\nde Imóvel', font: 'Mont', bold: true, fontSize: 48, lineHeight: 0.98, color: C.titulo, margin: [0, 4, 0, 0] },
      { canvas: [{ type: 'rect', x: 0, y: 0, w: 15 * MM, h: 1.1 * MM, color: C.terra }], margin: [-2.5 * MM, 4 * MM, 0, 4 * MM] },
      { text: `Constatação das condições de entrega ${ti.sub} e da conformidade com o memorial descritivo`, font: 'Mont', fontSize: 13, color: C.texto2, lineHeight: 1.2, margin: [0, 0, 40 * MM, 0] }] },
    { absolutePosition: { x: 19 * MM, y: 197 * MM }, stack: [
      { text: 'CONTRATANTE', style: 'lbl' },
      { text: c.nome || '—', font: 'Mont', bold: true, fontSize: 23, color: C.titulo, margin: [0, 1, 0, 0] },
      { text: [im.empreendimento, im.unidade, [im.endereco, im.cidade].filter(Boolean).join(' – ')].filter(Boolean).join(' · '), font: 'Mont', fontSize: 10, color: C.texto2, margin: [0, 3, 0, 0] }] },
    { absolutePosition: { x: 19 * MM, y: 234 * MM }, columns: [
      { width: 111 * MM, stack: [{ text: fem ? 'RESPONSÁVEL TÉCNICA' : 'RESPONSÁVEL TÉCNICO', style: 'lbl', fontSize: 7, margin: [0, 0, 0, 3] }, { text: `${respTxt}\n${r.crea}`, font: 'Mont', fontSize: 9.6, lineHeight: 1.3 }] },
      { width: '*', stack: [{ text: 'EMISSÃO', style: 'lbl', fontSize: 7, margin: [0, 0, 0, 3] }, { text: `${cidade || '________'}, ${extenso(hoje())}`, font: 'Mont', fontSize: 9.6 }] }] },
    { absolutePosition: { x: 19 * MM, y: H - 7.5 * MM - 11 }, columns: [
      { width: '*', text: 'fmmengenharia.com.br', font: 'Mont', bold: true, fontSize: 9, color: C.terra },
      { width: 'auto', text: 'contato@fmmengenharia.com.br · (13) 99620-1996', font: 'Mont', bold: true, fontSize: 9, color: C.terra, margin: [0, 0, 1 * MM, 0] }] },
    { text: '', pageBreak: 'after' },
  );

  // ===== APRESENTAÇÃO =====
  ct.push(
    { text: 'APRESENTAÇÃO', style: 'tocT' },
    p(`A FMM Engenharia atua em inspeção predial, vistorias e laudos técnicos de engenharia, sob a responsabilidade técnica ${fem ? 'da' : 'do'} ${respTxt} (${r.crea}).`),
    p(`O presente laudo apresenta os resultados da vistoria de recebimento realizada em ${dataBR(vi.data)} no imóvel identificado no item 1. A vistoria foi feita para constatar as condições de entrega da unidade e verificar o atendimento ao memorial descritivo, às normas técnicas aplicáveis e ao manual do proprietário, com base na ABNT NBR 13752:2024. O laudo reúne as não conformidades constatadas, com a localização e o registro fotográfico de cada uma, para subsidiar o contratante no recebimento do imóvel.`),
    { text: '', pageBreak: 'after' },
  );

  // ===== SUMÁRIO =====
  const sum = [['Folha de controle e legenda', 'controle', 1], ['1. Identificação', 's1', 1], ['2. Objetivo e finalidade', 's2', 1],
    ['3. Pressupostos, ressalvas e condições limitantes', 's3', 1], ['4. Descrição do imóvel', 's4', 1]];
  if (fotosImovel.length) sum.push(['4.1 Fotos gerais do imóvel', 's4-1', 2]);
  sum.push(['5. Diretrizes e procedimentos adotados', 's5', 1], ['5.1 Fase inicial e documental', 's5-1', 2], ['5.2 Vistoria', 's5-2', 2], ['5.3 Equipamentos', 's5-3', 2], ['5.4 Normas e referências', 's5-4', 2],
    ['6. Documentos considerados', 's6', 1], ['7. Quadro-resumo por ambiente', 's7', 1], ['8. Constatações — fichas de não conformidade', 's8', 1]);
  ncsPorAmb.forEach((x, i) => sum.push([`8.${i + 1} ${x.a.nome}`, `s8-${i + 1}`, 2]));
  sum.push(['9. Análise das observações', 's9', 1], ['10. Conclusão', 's10', 1], ['11. Encerramento', 's11', 1]);
  if (anexos.length) {
    sum.push(['Anexos', 'anexos', 0]);
    if (temA) sum.push(['Anexo A — Anotação de Responsabilidade Técnica (ART)', 'aA', 2]);
    if (temB) sum.push(['Anexo B — Croqui de localização das não conformidades', 'aB', 2]);
    if (temC) sum.push(['Anexo C — Fotos gerais dos ambientes', 'aC', 2]);
  }
  // cada linha: título, pontilhado logo após o texto e o número da página
  const lider = { hLineWidth: () => 1, vLineWidth: () => 0, hLineColor: () => C.cinza2, hLineStyle: () => ({ dash: { length: 0.8, space: 2.2 } }), paddingLeft: i => (i === 1 ? 5 : 0), paddingRight: i => (i === 1 ? 5 : 0), paddingTop: () => 0, paddingBottom: () => 2.2 };
  ct.push({ text: 'SUMÁRIO', style: 'tocT' }, ...sum.map(([t, id, n]) => ({
    margin: [n === 2 ? 7 * MM : 0, n === 0 ? 12 : n === 2 ? 3.5 : 6, 0, 0],
    table: { widths: ['auto', '*', 'auto'], body: [[
      { text: t, bold: n !== 2, fontSize: n === 2 ? 10.2 : 11, border: [false, false, false, false] },
      { text: '', border: [false, false, false, true] },
      { text: '00', pageReference: id === 'anexos' ? (temA ? 'aA' : temB ? 'aB' : 'aC') : id, font: 'Mont', bold: true, fontSize: 10, color: C.terra, alignment: 'right', border: [false, false, false, false], margin: [0, 1, 0, 0] }]] },
    layout: lider,
  })), { text: '', pageBreak: 'after' });

  // ===== FOLHA DE CONTROLE E LEGENDA =====
  ct.push(h2('Folha de controle', 'controle'),
    kv([['Laudo', `nº ${v.numero}`], ['Tipo', 'Vistoria de entrega e recebimento de obra (ABNT NBR 13752:2024, item 7.3.3.6)'],
      [fem ? 'Responsável técnica' : 'Responsável técnico', `${r.nome} · ${r.titulo} · ${r.crea}`],
      ...(temA ? [['ART', `nº ${r.art || '—'} (anexo A)`]] : []), ['Vistoria', dataBR(vi.data)],
      ...(vi.acompanhantes || vi.representante ? [['Acompanhantes', [vi.acompanhantes, vi.representante && `${vi.representante} (construtora)`].filter(Boolean).join('; ')]] : [])]),
    h3('Histórico de revisões'),
    tabela([20 * MM, 28 * MM, '*'], [[th('Revisão', { alignment: 'center' }), th('Data', { alignment: 'center' }), th('Descrição')],
      [T(v.revisao, { alignment: 'center', bold: true }), T(dataBR(hoje()), { alignment: 'center' }), `Emissão inicial, após a vistoria de ${dataBR(vi.data)}`],
      [T('R01', { alignment: 'center' }), T('—', { alignment: 'center' }), 'Revistoria após os reparos da construtora (a realizar)']]),
    h2('Legenda'),
    tabela([40 * MM, '*'], [[th('Sigla / termo'), th('Significado')],
      [T('NC-01, NC-02…', { bold: true }), `Não conformidade nº 01, nº 02…, numeradas na ordem do percurso da vistoria. O mesmo número aparece no quadro-resumo, na ficha${temB ? ' e no croqui (anexo B)' : ''}.`],
      [T('R00, R01…', { bold: true }), 'Revisão do laudo: R00 é a emissão inicial; R01 é a atualização após a revistoria.'],
      [T('ART', { bold: true }), 'Anotação de Responsabilidade Técnica, registrada no CREA.'],
      [T('NBR', { bold: true }), 'Norma técnica brasileira publicada pela ABNT.']]),
    h3('Status dos itens verificados'),
    tabela([40 * MM, '*'], [
      [centro([tag('c')]), 'Item verificado, sem não conformidade aparente na data da vistoria.'],
      [centro([tag('nc')]), 'Item em desacordo com o memorial, a norma técnica, o manual ou a boa técnica; descrito em ficha.'],
      [centro([tag('na')]), 'Item que não pôde ser verificado ou testado (ex.: sem energia, sem gás, sem acesso), com o motivo indicado; a verificar na revistoria.'],
      [centro([tag('in')]), 'Item que não existe no ambiente.'],
      [centro([tag('seg'), tag('uso')]), 'Destaque: a não conformidade afeta a segurança dos usuários ou o uso normal do ambiente.']], { semCab: true }),
    { text: '', pageBreak: 'after' });

  // ===== 1. IDENTIFICAÇÃO =====
  const art = c.tratamento === 'Sra.' ? 'A' : 'O';
  const local = [im.endereco, im.unidade, im.cidade].filter(Boolean).join(', ');
  ct.push(h2('1. Identificação', 's1'),
    p(`${art} ${c.tratamento} ${c.nome || '__________'}, ${c.exibirCpf && c.cpf ? `${c.tratamento === 'Sra.' ? 'inscrita' : 'inscrito'} no CPF sob o nº ${c.cpf}, ` : ''}${c.condicao} do imóvel situado na ${local}, solicitou a elaboração do presente Laudo Técnico de Vistoria de Recebimento de Imóvel, para constatar e documentar as condições de entrega da unidade antes do seu recebimento definitivo.`),
    kv([['Contratante', c.nome || '—'], ['Imóvel', im.unidade || '—'], ['Empreendimento', [im.empreendimento, [im.endereco, im.cidade].filter(Boolean).join(' – ')].filter(Boolean).join(' · ') || '—'],
      ['Construtora', im.construtora || '—'], ...(im.areaMemorial ? [['Área privativa', `${im.areaMemorial} m² (memorial descritivo)`]] : []),
      ['Situação', 'Unidade nova, em fase de entrega pela construtora, ainda não ocupada']]));

  // ===== 2. OBJETIVO =====
  ct.push(h2('2. Objetivo e finalidade', 's2'),
    p('O presente laudo tem por objetivo constatar as condições de entrega do imóvel identificado no item 1 e verificar o atendimento aos requisitos e padrões estabelecidos no memorial descritivo, no manual do proprietário, nas normas técnicas aplicáveis e nos projetos do empreendimento, identificando e caracterizando as não conformidades existentes na data da vistoria.'),
    p('A finalidade é subsidiar o contratante na assinatura do termo de recebimento do imóvel e na solicitação, à construtora, da correção das não conformidades constatadas, bem como documentar tecnicamente as condições da unidade na data da entrega.'));

  // ===== 3. PRESSUPOSTOS =====
  const vicio = 'Eventuais falhas nesses sistemas que só se manifestem após a ligação do fornecimento poderão caracterizar vício oculto, com prazo de reclamação contado a partir da sua manifestação.';
  const cond = [];
  if (!vi.energia) cond.push('Na data da vistoria, a unidade não dispunha de energia elétrica. Os testes de funcionamento das instalações elétricas e dos equipamentos elétricos não foram realizados e ficam indicados como "não avaliado", a verificar na revistoria.');
  if (!vi.agua) cond.push('Na data da vistoria, a unidade não dispunha de abastecimento de água. Os testes das instalações hidrossanitárias, do escoamento dos ralos e do caimento dos pisos com lâmina d\'água não foram realizados e ficam indicados como "não avaliado".');
  if (!vi.gas) cond.push('O fornecimento de gás não estava ligado, e o ponto de gás foi verificado apenas visualmente.');
  if (!vi.energia || !vi.agua || !vi.gas) cond.push(vicio);
  if (vi.naoAcessados) cond.push(`Não foram acessados: ${semPonto(vi.naoAcessados)}. Esses locais ficam excluídos das constatações.`);
  if (vi.representante) cond.push(`A vistoria foi acompanhada por ${vi.representante}, representante da construtora.`);
  if (!cond.length) cond.push('Na data da vistoria, a unidade dispunha de energia elétrica, água e gás, e todos os ambientes foram acessados.');
  const sit = (ok, s, n) => ok ? T(s, { alignment: 'center' }) : T(n, { alignment: 'center', bold: true, color: C.terra });
  ct.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'),
    ul([
      ['A vistoria foi realizada por meio de inspeção sensorial e com o auxílio de instrumentos não destrutivos. Ela se limitou aos elementos, componentes e sistemas ', T('aparentes e acessíveis', { bold: true }), ' na data da vistoria.'],
      ['Foram realizados apenas ', T('testes de simples funcionamento', { bold: true }), ' das instalações e dos equipamentos, que não se confundem com ensaios de desempenho ou comissionamento (NBR 13752, 7.3.3.6.5).'],
      'Não foram realizados ensaios destrutivos, aberturas, desmontagens ou sondagens.',
      ['Conforme a NBR 13752 (7.3.3.6.4), este laudo ', T('não indica soluções técnicas de reparo', { bold: true }), ', que cabem à construtora. As correções devem ser executadas conforme as normas técnicas e as especificações do memorial descritivo.'],
      'As constatações refletem as condições verificadas na data da vistoria e a documentação disponibilizada até a emissão do laudo.',
      'Foram admitidas como corretas as informações e os documentos fornecidos pelo contratante e por terceiros, de boa-fé.',
      'Este laudo não constitui certificação da edificação, garantia de desempenho ou atestado de inexistência de vícios ocultos, que podem se manifestar com o uso.',
      'Não integram o objeto deste laudo análises de natureza jurídica, documental, fiscal ou registral, nem a definição de responsabilidades pelo custeio das correções.']),
    h3('Condições desta vistoria'),
    p(cond.join(' ')),
    tabela(['*', 34 * MM, '*'], [[th('Condição'), th('Situação', { alignment: 'center' }), th('Efeito no laudo')],
      ['Energia elétrica', sit(vi.energia, 'Ligada', 'Não ligada'), vi.energia ? 'Testes elétricos realizados' : 'Itens elétricos "não avaliados"; verificar na revistoria'],
      ['Água', sit(vi.agua, 'Ligada', 'Não ligada'), vi.agua ? 'Testes hidráulicos realizados' : 'Itens hidráulicos "não avaliados"; verificar na revistoria'],
      ['Gás', sit(vi.gas, 'Ligado', 'Não ligado'), vi.gas ? 'Ponto de gás verificado' : 'Ponto de gás "não avaliado"; verificar na revistoria'],
      ['Áreas não acessadas', sit(!vi.naoAcessados, 'Nenhuma', semPonto(vi.naoAcessados)), vi.naoAcessados ? 'Excluídas das constatações' : '—']]));

  // ===== 4. DESCRIÇÃO =====
  const naoVist = [!vi.gas && 'Instalação de gás (não ligada)', !vi.energia && 'Testes elétricos (sem energia)', !vi.agua && 'Testes hidráulicos (sem água)',
    vi.naoAcessados && `${semPonto(vi.naoAcessados)} (sem acesso)`, ['apartamento', 'comercial'].includes(ti.id) && 'Áreas comuns (fora do escopo contratado)'].filter(Boolean);
  ct.push(h2('4. Descrição do imóvel', 's4'),
    p(`O imóvel objeto da presente vistoria é ${ti.tipologia} situado na ${local}${im.empreendimento ? `, integrante do empreendimento ${im.empreendimento}` : ''}${im.construtora ? `, construído por ${semPonto(im.construtora)}` : ''}.`),
    p(`${im.areaMemorial ? `Conforme o memorial descritivo, a unidade possui área privativa de ${im.areaMemorial} m² e é composta por` : 'A unidade é composta por'} ${lista(ambs.map(a => a.nome.toLowerCase())) || '—'}.`),
    tabela(['*', '*'], [[th('Sistemas vistoriados'), th('Sistemas não vistoriados (motivo)')],
      [`${lista(sistemas).replace(/^./, s => s.toUpperCase())}.`, naoVist.join(' · ') || 'Nenhum']]));
  if (fotosImovel.length) ct.push(h3('4.1 Fotos gerais do imóvel', 's4-1'),
    ...grade(fotosImovel.map((f, i) => figura(img[f.id], [84 * MM, 63 * MM], `Foto ${i + 1}${f.leg ? ` — ${f.leg}` : ''}`)), 2));

  // ===== 5. PROCEDIMENTOS =====
  const eqs = EQUIPAMENTOS.filter(e => (v.equipamentos || []).includes(e.id));
  const eqCard = e => ({ table: { widths: ['*'], body: [[{ stack: [{ text: e.nome, font: 'Mont', bold: true, fontSize: 8.2, color: C.terra }, { text: e.modelo, fontSize: 9 }, { text: e.uso.replace(/^./, s => s.toUpperCase()), fontSize: 8.4, color: C.cinza }] }]] },
    layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 5, paddingBottom: () => 5 } });
  const eqLinhas = [];
  for (let i = 0; i < eqs.length; i += 2) eqLinhas.push({ columns: [{ width: '*', stack: [eqCard(eqs[i])] }, eqs[i + 1] ? { width: '*', stack: [eqCard(eqs[i + 1])] } : { width: '*', text: '' }], columnGap: 3 * MM, margin: [0, 0, 0, 3 * MM], unbreakable: true });
  const temTipo = t => ambs.some(a => t.includes(a.tipo));
  ct.push(h2('5. Diretrizes e procedimentos adotados', 's5'),
    h3('5.1 Fase inicial e documental', 's5-1'),
    ul(['Entrevista com o contratante para levantamento das informações sobre a unidade, o empreendimento e o agendamento da entrega;',
      'Levantamento da documentação disponibilizada, como memorial descritivo, plantas e manual do proprietário, conforme o item 6.']),
    h3('5.2 Vistoria', 's5-2'),
    p(`A vistoria foi realizada em ${dataBR(vi.data)}, com percurso por todos os ambientes da unidade${vi.acompanhantes ? `, acompanhada por ${vi.acompanhantes}` : ''}. Em cada ambiente foram verificados os sistemas relacionados no item 7, por inspeção sensorial e testes de simples funcionamento, com o registro fotográfico das condições gerais e de cada não conformidade.`),
    p(`Cada não conformidade foi identificada por número sequencial (NC-01, NC-02…), na ordem do percurso da vistoria, e descrita em ficha própria (item 8), com a localização, a extensão, quando mensurável, e o requisito não atendido.${temB ? ' A localização de cada não conformidade consta também do croqui do Anexo B.' : ''}`),
    h3('5.3 Equipamentos', 's5-3'),
    p(eqs.length ? `Foram utilizados durante a vistoria os seguintes equipamentos de auxílio à inspeção: ${eqs.map(e => `${e.nome.toLowerCase()} ${e.modelo}, para ${e.uso}`).join('; ')}.` : 'A vistoria foi realizada por inspeção sensorial, com registro fotográfico.'),
    ...eqLinhas,
    h3('5.4 Normas e referências', 's5-4'),
    ul(['ABNT NBR 13752:2024 – Perícias de engenharia na construção civil;', 'ABNT NBR 15575:2021 e emendas – Edificações habitacionais – Desempenho;',
      'ABNT NBR 13753:1996, NBR 13754:1996 e NBR 13755:2017 – Revestimentos cerâmicos;', 'ABNT NBR 13749:2013 – Revestimento de paredes e tetos de argamassas inorgânicas;',
      ...(temTipo('MCV') ? ['ABNT NBR 9575:2010 – Impermeabilização – Seleção e projeto;'] : []),
      ...(temTipo('V') ? ['ABNT NBR 14718:2019 – Esquadrias – Guarda-corpos para edificação;'] : []),
      'ABNT NBR 5410:2004 – Instalações elétricas de baixa tensão;', 'ABNT NBR 14136 – Plugues e tomadas para uso doméstico;',
      'ABNT NBR 5626:2020 – Sistemas prediais de água fria e água quente;', 'ABNT NBR 8160:1999 – Sistemas prediais de esgoto sanitário;',
      'ABNT NBR 14037:2024 – Manual de uso, operação e manutenção das edificações;', 'ABNT NBR 17170:2022 – Edificações – Garantias.']));

  // ===== 6. DOCUMENTOS =====
  ct.push(h2('6. Documentos considerados', 's6'),
    p('Para a elaboração deste laudo, foram solicitados ao contratante os documentos relacionados no quadro abaixo, com a indicação dos que foram disponibilizados.'),
    tabela(['*', 22 * MM, 22 * MM, '*'], [[th('Documento'), th('Solicitado', { alignment: 'center' }), th('Recebido', { alignment: 'center' }), th('Observação')],
      ...docs.map(([t, kk, obs]) => [t, T('Sim', { alignment: 'center' }), v.documentos[kk] ? T('Sim', { alignment: 'center' }) : T('Não', { alignment: 'center', bold: true, color: C.terra }), v.documentos[kk] ? obs : 'Não disponibilizado até a emissão'])]));
  if (faltaDoc.length) ct.push(p(`Não ${faltaDoc.length === 1 ? 'foi disponibilizado o' : 'foram disponibilizados'} ${lista(faltaDoc)}. Na sua ausência, a verificação de conformidade dos itens correspondentes foi feita com base nos demais documentos e nas normas técnicas aplicáveis.`));
  if (!v.documentos.manual) ct.push(p('O manual de uso, operação e manutenção da unidade (ABNT NBR 14037) não foi disponibilizado. Recomenda-se que o contratante o solicite à construtora, por conter as orientações de uso e manutenção e os prazos de garantia dos sistemas.'));

  // ===== 7. QUADRO-RESUMO =====
  const card = (val, rot, destaque) => ({ width: '*', table: { widths: ['*'], body: [[{ stack: [{ text: String(val), font: 'Mont', bold: true, fontSize: 18, color: destaque ? C.terra : C.graf, alignment: 'center', lineHeight: 1 }, { text: rot, fontSize: 8.3, color: C.nota, alignment: 'center', margin: [0, 2, 0, 0] }] }]] },
    layout: { hLineWidth: i => (i === 0 ? 3.7 : 0.6), vLineWidth: () => 0.6, hLineColor: i => (i === 0 ? (destaque ? C.terra : C.bege2) : C.linha), vLineColor: () => C.linha, paddingTop: () => 7, paddingBottom: () => 7, paddingLeft: () => 3, paddingRight: () => 3 } });
  ct.push({ text: '', pageBreak: 'before' }, h2('7. Quadro-resumo por ambiente', 's7'),
    p('Os quadros abaixo apresentam, para cada ambiente, a situação dos sistemas verificados. Os itens não conformes remetem às fichas do item 8.'),
    { columns: [card(v.ambientes.length, 'ambientes vistoriados'), card(nItens, 'itens verificados'), card(nNC, pl(nNC, 'não conformidade', 'não conformidades').replace(/^\d+ /, ''), true),
      card(seg.length, seg.length === 1 ? 'afeta a segurança' : 'afetam a segurança'), card(nNA, nNA === 1 ? 'item não avaliado' : 'itens não avaliados')], columnGap: 3 * MM, margin: [0, 2, 0, 10] });
  for (const a of v.ambientes) {
    const grupos = itensDoTipo(a.tipo);
    const nAmb = ncsOrd.filter(n => n.ambId === a.id);
    const linhas = [], conformes = [];
    let nConf = 0;
    for (const g of grupos) {
      const ncs = nAmb.filter(n => g.itens.some(i => i.id === n.itemId));
      const st = g.itens.map(i => a.itens[i.id] || {});
      const qtd = g.itens.filter(i => i.qtd && a.itens[i.id]?.qt).map(i => `${i.o.split(':')[0]} testadas: ${a.itens[i.id].qn || 0} de ${a.itens[i.id].qt}`);
      const na = st.filter(x => x.s === 'NA' || !x.s);
      const mot = arr => [...new Set(arr.map(x => (x.motivo || 'sem resposta').toLowerCase()))].join(', ');
      if (ncs.length) linhas.push([g.nome, centro([tag('nc')]), T(ncs.map(n => nums[n.id]).join(' · '), { alignment: 'center' }), ncs.map(n => n.titulo).join('; ')]);
      else if (st.every(x => x.s === 'IN')) linhas.push([g.nome, centro([tag('in')]), T('—', { alignment: 'center' }), '']);
      else if (na.length === st.length) linhas.push([g.nome, centro([tag('na')]), T('—', { alignment: 'center' }), `${mot(na).replace(/^./, s => s.toUpperCase())}; verificar na revistoria`]);
      else if (na.length || qtd.length) linhas.push([g.nome, centro([tag('c')]), T('—', { alignment: 'center' }), [na.length && `${pl(na.length, 'item não avaliado', 'itens não avaliados')} (${mot(na)})`, ...qtd].filter(Boolean).join('; ')]);
      else { conformes.push(g.nome); nConf += g.itens.length; }
    }
    if (conformes.length) linhas.push([conformes.length > 1 ? lista(conformes.map((x, i) => (i ? x.toLowerCase() : x))) : conformes[0], centro([tag('c')]), T('—', { alignment: 'center' }), conformes.length > 1 ? `${nConf} itens sem não conformidade` : '']);
    const nIt = grupos.reduce((s, g) => s + g.itens.length, 0);
    ct.push({ stack: [
      { columns: [{ width: '*', text: a.nome, font: 'Mont', bold: true, fontSize: 9, color: C.terra }, { width: 'auto', text: `${nAmb.length ? pl(nAmb.length, 'não conformidade', 'não conformidades') : 'sem não conformidades'} · ${nIt} itens`, font: 'Mont', fontSize: 7.6, color: C.cinza, margin: [0, 1.2, 0, 0] }], margin: [0, 6, 0, 4] },
      tabela([40 * MM, 32 * MM, 24 * MM, '*'], [[th('Sistema'), th('Status', { alignment: 'center' }), th('Fichas', { alignment: 'center' }), th('Observação')], ...linhas]),
    ], unbreakable: linhas.length <= 14 });
  }

  // ===== 8. FICHAS =====
  ct.push({ text: '', pageBreak: 'before' }, h2('8. Constatações — fichas de não conformidade', 's8'));
  if (!ncsOrd.length) ct.push(p('Não foram constatadas não conformidades na vistoria.'));
  else ct.push(p('As não conformidades constatadas são apresentadas a seguir, agrupadas por ambiente, na ordem do percurso da vistoria. Cada ficha contém a localização, a descrição, o requisito não atendido e o registro fotográfico correspondente. A correção deve ser executada pela construtora, conforme as normas técnicas aplicáveis e o memorial descritivo.'));
  const dt = t => ({ text: t.toUpperCase(), font: 'Mont', bold: true, fontSize: 6.8, color: C.terra, characterSpacing: 0.7, margin: [0, 5, 0, 1] });
  ncsPorAmb.forEach((x, ia) => {
    x.ncs.forEach((n, iN) => {
      const it = acharItem(n.itemId) || {};
      const num = nums[n.id];
      const fotos = n.fotos.filter(f => img[f.id]);
      const legF = (f, i) => `Foto ${num}.${i + 1}${f.leg ? ` — ${f.leg}` : ''}`;
      const dados = [
        dt('Localização'), T(`${x.a.nome}${it.grupo && it.grupo !== x.a.nome ? ` · ${it.grupo}` : ''}${n.local ? ` · ${n.local}` : ''}${n.croqui && temB ? ` (ponto ${num.slice(3)} do croqui, anexo B)` : ''}.`),
        dt('Descrição'), T(NH(n.descricao || `Constatou-se ${n.titulo.charAt(0).toLowerCase()}${n.titulo.slice(1)}.`)),
      ];
      if (n.medida2) dados.push(dt('Extensão'), T(`${it.extra ? it.extra.replace(/\s*\(.*\)/, '') : 'Extensão'}: ${n.medida2} m.`));
      if (n.medida) {
        const caixa = (rot, txt, md) => ({ width: '*', table: { widths: ['*'], body: [[{ stack: [{ text: rot.toUpperCase(), font: 'Mont', bold: true, fontSize: 6.6, characterSpacing: 0.6 }, { text: txt, fontSize: 8.7 }], fillColor: md ? C.terraClaro : null }]] },
          layout: { hLineWidth: () => 0.6, vLineWidth: i => (md && i === 0 ? 2.8 : 0.6), hLineColor: () => (md ? C.terraClaro : C.linha), vLineColor: i => (md ? (i === 0 ? C.terra : C.terraClaro) : C.linha), paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 3.5, paddingBottom: () => 3.5 } });
        dados.push(dt(n.requisito ? 'Requisito de referência × medido' : 'Valor medido'), { columns: [...(n.requisito ? [caixa('Requisito', n.requisito)] : []), caixa('Medido', `${n.medida} ${n.unidade || ''}${it.instr ? ` (${it.instr})` : ''}`.trim(), true)], columnGap: 2 * MM });
      } else if (n.requisito) dados.push(dt('Requisito de referência'), T(n.requisito));
      dados.push({ table: { widths: ['*'], body: [[{ text: 'Revistoria (R01): aguardando', fontSize: 8.3, color: C.cinza }]] }, margin: [0, 6, 0, 0],
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.bege2, vLineColor: () => C.bege2, hLineStyle: () => ({ dash: { length: 2, space: 1.6 } }), vLineStyle: () => ({ dash: { length: 2, space: 1.6 } }), paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 3, paddingBottom: () => 2 } });
      const colFotos = fotos.slice(0, 2).map((f, i) => ({ stack: [{ image: img[f.id].url, fit: [60 * MM, 42 * MM], alignment: 'center' }, { text: legF(f, i), style: 'leg' }], margin: [0, 0, 0, 5] }));
      const topo = { columns: [{ width: 'auto', text: num, font: 'Mont', bold: true, fontSize: 11, color: C.terra }, { width: '*', text: n.titulo, font: 'Mont', italics: true, fontSize: 8.6, margin: [0, 2, 0, 0] },
        ...(n.destaque ? [{ width: 'auto', stack: [tag(n.destaque)], margin: [0, 1, 0, 0] }] : []), { width: 'auto', stack: [tag('nc')], margin: [0, 1, 0, 0] }], columnGap: 7 };
      ct.push({ stack: [...(iN === 0 ? [h3(`8.${ia + 1} ${x.a.nome}`, `s8-${ia + 1}`)] : []), { table: { widths: ['*'], body: [[{ stack: [topo], fillColor: C.off }], [{ columns: [
          ...(colFotos.length ? [{ width: 60 * MM, stack: colFotos }] : []),
          { width: '*', stack: dados, fontSize: 9.1 }], columnGap: 4 * MM }]] },
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: i => (i === 0 ? 5 : 8), paddingBottom: i => (i === 0 ? 4 : 6) } }],
        unbreakable: true, margin: [0, 0, 0, fotos.length > 2 ? 4 : 10] });
      if (fotos.length > 2) ct.push(...grade(fotos.slice(2).map((f, i) => figura(img[f.id], [55 * MM, 42 * MM], legF(f, i + 2))), 3), { text: '', margin: [0, 0, 0, 6] });
    });
  });

  // ===== 9. ANÁLISE =====
  const destaques = ncsOrd.filter(n => n.destaque);
  ct.push(h2('9. Análise das observações', 's9'),
    p(`Na vistoria, foram verificados ${nItens} itens em ${v.ambientes.length} ambientes. Desses, ${nC} foram considerados conformes e ${pl(nNC, 'apresentou não conformidade, descrita', 'apresentaram não conformidades, descritas')} em ${pl(nNC, 'ficha', 'fichas')}.${nNA ? ` ${pl(nNA, 'item não foi avaliado', 'itens não foram avaliados')}${nIN ? ' e' : '.'}` : ''}${nIN ? ` ${pl(nIN, 'item não se aplica', 'itens não se aplicam')} à unidade.` : ''}`));
  if (top.length) ct.push(p(`Os sistemas com maior número de não conformidades foram ${lista(top)}.${destaques.length ? ' Destacam-se, por afetarem a segurança dos usuários ou o uso normal da unidade, as não conformidades abaixo, cuja correção deve ser priorizada antes da ocupação:' : ''}`));
  if (destaques.length) ct.push(tabela([20 * MM, 40 * MM, '*', 28 * MM], [[th('Ficha', { alignment: 'center' }), th('Ambiente'), th('Não conformidade'), th('Destaque', { alignment: 'center' })],
    ...[...destaques].sort((a, b) => (a.destaque === 'seg' ? 0 : 1) - (b.destaque === 'seg' ? 0 : 1) || nums[a.id].localeCompare(nums[b.id]))
      .map(n => [T(nums[n.id], { alignment: 'center', bold: true }), v.ambientes.find(a => a.id === n.ambId)?.nome || '', n.titulo, centro([tag(n.destaque)])])]));
  if (nNA) ct.push(p(`${nNA === 1 ? 'O item não avaliado decorre' : `Os ${nNA} itens não avaliados decorrem`} de ${lista([...naMotivos])} e ${nNA === 1 ? 'deve ser verificado' : 'devem ser verificados'} na revistoria.`));

  // ===== 10. CONCLUSÃO =====
  const B = t => T(t, { bold: true });
  const intro = p(`Com base na vistoria realizada em ${dataBR(vi.data)}, nos testes de simples funcionamento e na documentação disponibilizada, conclui-se, em resposta ao objetivo deste laudo (item 2), que:`);
  const naTxt = nNA ? `${pl(nNA, 'item não pôde ser avaliado', 'itens não puderam ser avaliados')}, por ${lista([...naMotivos])}, e ${nNA === 1 ? 'deve ser verificado' : 'devem ser verificados'}` : '';
  ct.push(h2('10. Conclusão', 's10'), intro);
  if (nNC) {
    const su = [seg.length && `${seg.length === 1 ? 'a não conformidade' : 'as não conformidades'} ${lista(seg)} ${seg.length === 1 ? 'afeta' : 'afetam'} a segurança dos usuários`, uso.length && `${seg.length ? '' : (uso.length === 1 ? 'a não conformidade ' : 'as não conformidades ')}${lista(uso)}, o uso normal da unidade`].filter(Boolean);
    ct.push(
      p([B('a) Condição geral: '), `o imóvel apresenta ${pl(nNC, 'não conformidade, descrita', 'não conformidades, descritas')} no item 8${temB ? ' e localizadas no Anexo B' : ''}, em desacordo com o memorial descritivo e as normas técnicas aplicáveis;`]),
      p([B('b) Segurança e uso: '), su.length ? `${su.join('; ')}; ${seg.length + uso.length === 1 ? 'ela deve ser corrigida' : 'elas devem ser corrigidas'} antes da ocupação;` : 'não foram constatadas não conformidades que afetem a segurança dos usuários ou o uso normal da unidade;']),
      p([B('c) Itens não avaliados: '), nNA ? `${naTxt} na revistoria;` : 'todos os itens previstos foram avaliados;']),
      p([B('d) Recebimento: '), 'recomenda-se que o contratante ', B('não assine o termo de recebimento sem ressalvas'), ', que registre nesse termo as não conformidades constatadas e que anexe a ele este laudo, solicitando à construtora a correção de todas elas;']),
      p([B('e) Revistoria: '), 'recomenda-se a revistoria do imóvel após a conclusão das correções, para a verificação de cada não conformidade, com a emissão da revisão R01 deste laudo.']));
  } else {
    ct.push(
      p([B('a) Condição geral: '), 'não foram constatadas não conformidades nos elementos e sistemas vistoriados, que se apresentaram, na data da vistoria, em conformidade com o memorial descritivo, os projetos e as normas técnicas aplicáveis, observadas as condições limitantes do item 3;']),
      p([B('b) Itens não avaliados: '), nNA ? `${naTxt} antes da ocupação.${!vi.energia || !vi.agua || !vi.gas ? ` ${vicio}` : ''};` : 'todos os itens previstos foram avaliados;']),
      p([B('c) Recebimento: '), `do ponto de vista técnico, não foram identificados impedimentos ao recebimento do imóvel.${nNA ? ' Recomenda-se registrar no termo de recebimento a ressalva quanto aos itens não avaliados;' : ';'}`]),
      p([B('d) Uso e manutenção: '), 'recomenda-se seguir o manual de uso, operação e manutenção do imóvel (ABNT NBR 14037) e realizar as manutenções previstas (ABNT NBR 5674), observando os prazos de garantia (ABNT NBR 17170).']));
  }

  // ===== NOTA E 11. ENCERRAMENTO =====
  ct.push({ table: { widths: ['*'], body: [[{ text: [B('Nota. '), 'O Código de Defesa do Consumidor (Lei nº 8.078/1990, arts. 18 e 26) e a ABNT NBR 17170:2022 tratam dos prazos para a reclamação de vícios e das garantias dos sistemas da edificação. Para as não conformidades aparentes, recomenda-se que a reclamação à construtora seja formalizada por escrito, com protocolo, o quanto antes após a entrega. Esta nota tem caráter apenas orientativo e não constitui parecer jurídico. Para a defesa de direitos, recomenda-se a consulta a advogado.'], style: 'nota', fillColor: C.off, alignment: 'justify' }]] },
    layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 3.1 : 0), vLineColor: () => C.terra, paddingLeft: () => 10, paddingRight: () => 10, paddingTop: () => 7, paddingBottom: () => 6 }, margin: [0, 6, 0, 6], unbreakable: true });
  ct.push({ stack: [h2('11. Encerramento', 's11'),
    p([`Este Laudo Técnico de Vistoria de Recebimento de Imóvel é composto por `, { text: '00', pageReference: 'fim' }, ` folhas numeradas${anexos.length ? `, incluído${anexos.length > 1 ? 's os anexos' : ' o anexo'} ${lista(anexos)}` : ''}, e foi elaborado ${fem ? 'pela' : 'pelo'} ${respTxt}${r.art ? `, conforme a ART nº ${r.art}` : ''}. ${fem ? 'A responsável técnica permanece' : 'O responsável técnico permanece'} à disposição para quaisquer esclarecimentos.`], { alignment: 'left' }),
    p(`${cidade || '__________'}, ${extenso(hoje())}.`, { margin: [0, 2, 0, 0] }),
    { stack: [{ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 85 * MM, y2: 0, lineWidth: 0.8, lineColor: C.graf }], alignment: 'center', margin: [0, 0, 0, 4] },
      { text: r.nome, font: 'Mont', bold: true, fontSize: 10, alignment: 'center' },
      { text: `${r.titulo} · ${r.crea}\nFMM Engenharia`, alignment: 'center', fontSize: 10 }], margin: [(LARG - 85 * MM) / 2, 13 * MM, (LARG - 85 * MM) / 2, 0] },
  ], unbreakable: true });

  // ===== ANEXOS =====
  if (temA) {
    ct.push({ text: '', pageBreak: 'before' }, h2('Anexo A — Anotação de Responsabilidade Técnica (ART)', 'aA'));
    if (artFotos.length) artFotos.forEach((f, i) => ct.push({ image: img[f.id].url, fit: [LARG, i === 0 ? 205 * MM : 225 * MM], alignment: 'center', pageBreak: i ? 'before' : undefined }));
    else ct.push({ table: { widths: ['*'], heights: [150 * MM], body: [[{ text: [{ text: `ART nº ${r.art || '—'}\n`, font: 'Mont', bold: true, color: C.terra, fontSize: 12 }, 'Página da ART a anexar.'], alignment: 'center', color: C.cinza2, margin: [0, 65 * MM, 0, 0] }]] },
      layout: { hLineWidth: () => 1, vLineWidth: () => 1, hLineColor: () => C.bege2, vLineColor: () => C.bege2, hLineStyle: () => ({ dash: { length: 3, space: 2 } }), vLineStyle: () => ({ dash: { length: 3, space: 2 } }) } });
  }
  if (temB) {
    const marc = ncsOrd.filter(n => n.croqui);
    ct.push({ text: '', pageBreak: 'before' }, h2('Anexo B — Croqui de localização das não conformidades', 'aB'),
      p('Croqui esquemático, sem escala, sobre a planta da unidade, com a mesma nomenclatura de ambientes da construtora. Os números correspondem às fichas do item 8.'),
      { image: imgCroqui.url, fit: [LARG, 135 * MM], alignment: 'center', margin: [0, 2, 0, 8] },
      tabela([18 * MM, 50 * MM, '*'], [[th('Nº', { alignment: 'center' }), th('Ambiente'), th('Não conformidade')],
        ...ncsOrd.map(n => [T(nums[n.id].slice(3), { alignment: 'center', bold: true, color: C.terra }), v.ambientes.find(a => a.id === n.ambId)?.nome || '', `${n.titulo}${n.croqui ? '' : ' (sem marcação no croqui)'}`])]));
    if (!marc.length) ct.push(nota('Nenhuma não conformidade foi marcada na planta.'));
  }
  if (temC) {
    ct.push({ text: '', pageBreak: 'before' }, h2('Anexo C — Fotos gerais dos ambientes', 'aC'),
      p('Registro fotográfico geral de cada ambiente, na data da vistoria, para documentar as condições de entrega da unidade.'),
      ...grade(fotosAmb.map(a => figura(img[a.fotoGeral], [84 * MM, 63 * MM], `${a.sigla} · ${a.nome}`)), 2));
  }

  // marcador da última folha (para "composto por N folhas")
  const ult = ct[ct.length - 1];
  const marcador = { text: ' ', id: 'fim', fontSize: 1, lineHeight: 1 };
  if (ult.stack) ult.stack.push(marcador); else ct[ct.length - 1] = { stack: [ult, marcador] };

  // ===== documento =====
  const dd = {
    pageSize: 'A4', pageMargins: [ML, MT, ML, MB],
    info: { title: `Laudo ${v.numero} ${v.revisao} – Recebimento de Imóvel`, author: 'FMM Engenharia', subject: 'Laudo técnico de vistoria de recebimento de imóvel', creator: 'FMM Vistorias' },
    defaultStyle: { font: 'Carlito', fontSize: 10.5, lineHeight: 1.12, color: C.graf },
    styles: {
      p: { alignment: 'justify', margin: [0, 0, 0, 5.5] },
      h2: { font: 'Mont', bold: true, fontSize: 13, color: C.terra },
      h3: { font: 'Mont', italics: true, fontSize: 9.8, color: C.terra, margin: [0, 7, 0, 4] },
      th: { font: 'Mont', bold: true, fontSize: 7.2, color: '#fff', fillColor: C.terra, characterSpacing: 0.9 },
      kvk: { font: 'Mont', italics: true, fontSize: 7.2, color: C.cinza, characterSpacing: 0.8 },
      lbl: { font: 'Mont', bold: true, fontSize: 7.6, color: C.terra, characterSpacing: 0.6 },
      leg: { fontSize: 7.8, color: C.nota, margin: [0, 2, 0, 0], lineHeight: 1.05 },
      nota: { fontSize: 8.8, color: C.nota },
      tocT: { font: 'Mont', bold: true, fontSize: 15, color: C.terra, alignment: 'center', characterSpacing: 2, margin: [0, 6 * MM, 0, 9 * MM] },
    },
    header: pg => (pg === 1 ? null : { margin: [ML, 9 * MM, ML, 0], columns: [
      { width: '*', margin: [0, 15 * MM - 19, 0, 0], stack: [{ text: `Laudo nº ${v.numero} · ${v.revisao}`, font: 'Mont', italics: true, fontSize: 7.5, color: C.terra }, { text: `Vistoria de Recebimento de Imóvel${im.unidade ? ` · ${im.unidade}` : ''}`, font: 'Mont', fontSize: 7.5 }] },
      { width: 27.7 * MM, svg: rec.logo }] }),
    footer: pg => (pg === 1 ? null : { margin: [ML, MB - 5.5 * MM - 15, ML, 0], columns: [
      { width: '*', text: CONTATO, font: 'Mont', italics: true, fontSize: 7.3, color: C.terra, margin: [0, 3.5, 0, 0] },
      { width: 'auto', table: { widths: [11 * MM], body: [[{ text: String(pg), font: 'Mont', bold: true, fontSize: 8, color: '#fff', fillColor: C.terra, alignment: 'center' }]] }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 3, paddingBottom: () => 2 } }] }),
    background: pg => (pg === 1
      ? [{ svg: ONDA_CAPA, width: W, absolutePosition: { x: 0, y: H - 31 * MM } }]
      : [{ svg: rec.marca, width: 125 * MM, absolutePosition: { x: (W - 125 * MM) / 2, y: 92 * MM } }, { svg: ONDA, width: W, absolutePosition: { x: 0, y: H - 24 * MM } }]),
    pageBreakBefore: (no) => {
      const vr = no.startPosition?.verticalRatio ?? 0;
      return (no.headlineLevel === 1 && vr > 0.78) || (no.headlineLevel === 2 && vr > 0.86);
    },
    content: ct,
  };

  etapa('Gerando o PDF…');
  return new Promise((ok, erro) => {
    try { window.pdfMake.createPdf(dd, LAYOUTS, FONTES, rec.vfs).getBlob(ok); }
    catch (e) { erro(e); }
  });
}
