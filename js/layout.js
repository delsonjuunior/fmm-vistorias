// Layout do laudo: modelos prontos, modelos da empresa, grades de fotos e textos próprios.
// Aqui ficam só os dados e as regras. A tela está em telalayout.js e o desenho das folhas em pdf.js e pdfcapa.js.
import * as cfg from './config.js';

// ---------- opções e valor de fábrica ----------
export const PADRAO = {
  // capa
  capa: 'fmm', capaTit: 'm', capaLogo: 'm', capaMostra: ['num', 'cli', 'end', 'resp', 'data', 'cont'],
  // folhas
  letra: 'm', linhas: 'm', margem: 'm', titulo: 'linha', tabela: 'cheia', partes: 'partes',
  // cabeçalho, rodapé e fundo
  cabLogo: 'dir', cabTexto: 'laudo', cabLinha: false, rodape: true, numPos: 'dir', numForma: 'n', fundo: 'onda', marca: 'clara',
  // partes do laudo
  apresentacao: true, sumario: true, sumGuia: 'pont', sumSub: true, legenda: true, secoes: [],
  // fichas e fotos
  fiLado: 'esq', fiTam: 'm', fiFolha: 'junto', prop: 'orig', cantos: 'retos', borda: false, legData: false, qualidade: 'm',
};

export const PRONTOS = [
  { id: 'fmm', get nome() { return cfg.ehCliente() ? 'Padrão do app' : 'Padrão FMM'; }, d: 'Capa com título grande, onda no pé e símbolo claro no fundo' },
  { id: 'compacto', nome: 'Compacto', d: 'Menos folhas: letra, margens e fotos menores', letra: 'p', linhas: 'p', margem: 'p', partes: 'livre', fiTam: 'p', fundo: 'linha', marca: 'nao', capaTit: 'p' },
  { id: 'fotos', nome: 'Fotos em destaque', d: 'Foto na capa e fotos grandes nas fichas', capa: 'foto', fiLado: 'baixo', fiTam: 'g' },
  { id: 'classico', nome: 'Clássico', d: 'Capa centralizada, folhas brancas e tabelas claras', capa: 'centro', fundo: 'linha', marca: 'nao', tabela: 'clara', cabLinha: true, numForma: 'total' },
];
export const ehPronto = id => PRONTOS.some(m => m.id === id);
export const modelos = (E = cfg.ler()) => [...PRONTOS, ...(E.layouts || [])];
export const acharModelo = (id, E = cfg.ler()) => modelos(E).find(m => m.id === id) || null;
export const padraoDaEmpresa = (E = cfg.ler()) => acharModelo(E.layoutPadrao, E) || PRONTOS[0];
// layout de um laudo: o escolhido nele; se foi excluído ou nunca escolhido, o padrão da empresa
// O documento de quesitos tem poucas folhas: sem layout escolhido nele, sai sem apresentação, sumário e legenda, com os itens um depois do outro
export const ehCurto = v => v?.tipoLaudo === 'parecer' && v.parecer?.doc === 'que';
export function doLaudo(v, E = cfg.ler()) { const m = v?.layoutId && acharModelo(v.layoutId, E), l = completo(m || padraoDaEmpresa(E)); return !m && ehCurto(v) ? { ...l, apresentacao: false, sumario: false, legenda: false, partes: 'livre' } : l; }
export const completo = m => ({ ...PADRAO, ...(m || {}) });

export function copiar(m, nome, E = cfg.ler()) {
  const { id, d, ...resto } = structuredClone(m), n = { ...resto, id: `lay-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, nome };
  E.layouts = [...(E.layouts || []), n]; cfg.salvar(E); return n;
}
// "Meu layout", "Meu layout 2"… sem repetir nome
export function nomeLivre(base, E = cfg.ler()) { const usados = new Set(modelos(E).map(m => m.nome.trim().toLowerCase())); let n = base, i = 2; while (usados.has(n.toLowerCase())) n = `${base} ${i++}`; return n; }

const P3 = [['p', 'Menor'], ['m', 'Normal'], ['g', 'Maior']];
// grupos da tela de ajustes. ops: [valor, rótulo]; chave: liga e desliga; varios: marca mais de um; se: quando aparece
export const GRUPOS = [
  { k: 'capa', t: 'Capa', d: 'Modelo, título, logo e o que aparece', folha: 'capa', campos: [
    { k: 'capa', t: 'Modelo da capa', icone: 'capa', ops: [['fmm', 'Título grande'], ['foto', 'Título e foto'], ['cheia', 'Foto no alto'], ['faixa', 'Faixa lateral'], ['centro', 'Centralizada']], aj: 'Nas capas com foto, entra a primeira foto do imóvel. Para escolher outra, use "Foto da capa" na tela Para emitir do laudo.' },
    { k: 'capaTit', t: 'Tamanho do título', ops: P3 }, { k: 'capaLogo', t: 'Tamanho do logo', ops: P3 },
    { k: 'capaMostra', t: 'O que aparece na capa', varios: true, ops: [['num', 'Número e revisão'], ['cli', 'Contratante'], ['end', 'Imóvel e endereço'], ['resp', 'Responsável técnico'], ['data', 'Cidade e data'], ['cont', 'Contatos da empresa']] }] },
  { k: 'folhas', t: 'Folhas', d: 'Letra, margens, títulos e tabelas', folha: 's1', campos: [
    { k: 'letra', t: 'Tamanho da letra', ops: P3 }, { k: 'linhas', t: 'Espaço entre as linhas', ops: P3 }, { k: 'margem', t: 'Margens', ops: P3 },
    { k: 'titulo', t: 'Títulos dos itens', ops: [['linha', 'Com linha'], ['faixa', 'Em faixa'], ['limpo', 'Só o texto']] },
    { k: 'tabela', t: 'Cabeçalho das tabelas', ops: [['cheia', 'Cor cheia'], ['clara', 'Cor clara']] },
    { k: 'partes', t: 'Quando começar folha nova', ops: [['livre', 'Só no início'], ['partes', 'Nas partes principais'], ['todos', 'Em todo item']], aj: 'Começar folha nova com menos frequência deixa o laudo com menos folhas.' }] },
  { k: 'pecas', t: 'Cabeçalho, rodapé e fundo', d: 'Logo, número da página, contatos e desenho', folha: 's1', campos: [
    { k: 'cabTexto', t: 'Texto do cabeçalho', ops: [['laudo', 'Número e tipo do laudo'], ['empresa', 'Nome da empresa'], ['nao', 'Sem texto']] },
    { k: 'cabLogo', t: 'Logo no cabeçalho', ops: [['esq', 'À esquerda'], ['dir', 'À direita'], ['nao', 'Sem logo']] },
    { k: 'cabLinha', t: 'Linha abaixo do cabeçalho', chave: true },
    { k: 'numPos', t: 'Número da página', ops: [['esq', 'À esquerda'], ['centro', 'No centro'], ['dir', 'À direita']] },
    { k: 'numForma', t: 'Como mostrar o número', ops: [['n', '5'], ['total', '5 de 24']] },
    { k: 'rodape', t: 'Contatos no rodapé', d: 'Nome da empresa, site e telefone', chave: true },
    { k: 'fundo', t: 'Desenho no pé da folha', ops: [['onda', 'Onda'], ['faixa', 'Faixa reta'], ['linha', 'Linha fina'], ['nada', 'Nenhum']] },
    { k: 'marca', t: "Marca d'água com o símbolo", ops: [['nao', 'Sem'], ['clara', 'Clara'], ['media', 'Mais visível']] }] },
  { k: 'partes', t: 'Partes do laudo', d: 'Apresentação, sumário, legenda e textos próprios', folha: 'sumario', campos: [
    { k: 'apresentacao', t: 'Página de apresentação', d: 'Texto da empresa e resumo do laudo', chave: true },
    { k: 'sumario', t: 'Sumário', chave: true },
    { k: 'sumSub', t: 'Subitens no sumário', chave: true, se: L => L.sumario },
    { k: 'sumGuia', t: 'Linha até o número', ops: [['pont', 'Pontos'], ['trac', 'Traços'], ['linha', 'Linha'], ['nada', 'Nenhuma']], se: L => L.sumario },
    { k: 'legenda', t: 'Legenda depois da folha de controle', d: 'Explica as siglas e as etiquetas usadas no laudo', chave: true },
    { k: 'secoes', t: 'Textos próprios', secoes: true }] },
  { k: 'fichas', t: 'Fichas e fotos', d: 'Posição, tamanho e corte das fotos', folha: 's8', campos: [
    { k: 'fiLado', t: 'Fotos na ficha', icone: 'ficha', ops: [['esq', 'À esquerda'], ['dir', 'À direita'], ['cima', 'Acima do texto'], ['baixo', 'Abaixo do texto']] },
    { k: 'fiTam', t: 'Tamanho das fotos', ops: P3 },
    { k: 'fiFolha', t: 'Fichas por folha', ops: [['junto', 'Quantas couberem'], ['uma', 'Uma por folha']] },
    { k: 'prop', t: 'Formato das fotos', ops: [['orig', 'Original'], ['43', '4:3'], ['11', 'Quadrada'], ['169', '16:9']], aj: '"Original" mostra a foto inteira. Os outros formatos cortam as bordas da foto no PDF; a foto guardada no app não muda.' },
    { k: 'cantos', t: 'Cantos das fotos', ops: [['retos', 'Retos'], ['redondos', 'Arredondados']] },
    { k: 'borda', t: 'Borda fina nas fotos', chave: true },
    { k: 'legData', t: 'Data na legenda das fotos', chave: true },
    { k: 'qualidade', t: 'Tamanho do arquivo', ops: [['p', 'Leve'], ['m', 'Normal'], ['g', 'Melhor imagem']], aj: '"Leve" serve para enviar por mensagem. "Melhor imagem" serve para imprimir ou ampliar as fotos na tela.' }] },
];

// ---------- medidas que o pdf.js usa ----------
export const MARGENS = { p: [15, 27, 24], m: [18, 31, 28], g: [23, 33, 30] };   // lateral, alto e pé, em mm
export const LETRA = { p: 0.92, m: 1, g: 1.09 };
export const LINHAS = { p: 1.05, m: 1.12, g: 1.24 };
export const TAM = { p: 0.8, m: 1, g: 1.25 };
export const PROP = { orig: null, 43: 4 / 3, 11: 1, 169: 16 / 9 };
export const FOTO = { p: [1000, 0.7], m: [1400, 0.8], g: [2000, 0.86] };   // lado maior em pixels e qualidade do JPEG

// ---------- grades de fotos ----------
// lin: linhas da grade, cada uma com [quantas fotos, altura em mm, parte da largura útil]. Com mais fotos, a grade se repete.
export const GRADES = [
  { k: 'auto', t: 'Automático' }, { k: 'par', t: 'Par', lin: [[2, 60]] }, { k: 'tres', t: 'Três', lin: [[3, 41]] }, { k: 'grade', t: 'Grade 2×2', lin: [[2, 56]] },
  { k: 'uma', t: 'Uma por linha', lin: [[1, 92, 0.72]] }, { k: 'inteira', t: 'Folha inteira', lin: [[1, 195]] }, { k: 'quatro', t: 'Quatro', lin: [[4, 31]] }, { k: 'pe', t: 'Fotos em pé', lin: [[4, 54]] },
  { k: 'g12', t: 'Uma e duas', lin: [[1, 92, 0.72], [2, 56]] }, { k: 'g13', t: 'Uma e três', lin: [[1, 92, 0.72], [3, 41]] }, { k: 'g23', t: 'Duas e três', lin: [[2, 60], [3, 41]] },
  { k: 'destaque', t: 'Destaque' }, { k: 'termo', t: 'Termográfica' }, { k: 'faixa', t: 'Faixa', lin: [[1, 52]] },
];
export const gradesDaEmpresa = (E = cfg.ler()) => (E.grades || []).map(g => ({ k: g.id, t: g.nome, lin: g.lin, minha: true }));
export const grades = (E = cfg.ler()) => [...GRADES, ...gradesDaEmpresa(E)];
export const acharGrade = (k, E = cfg.ler()) => grades(E).find(g => g.k === k) || GRADES[0];
const emPe = f => f.im.h > f.im.w * 1.05;
// arranjo automático: pelo número de fotos e, quando todas estão em pé, com colunas mais estreitas e mais altas
export function gradeAuto(fotos) {
  const n = fotos.length, pe = n > 0 && fotos.every(emPe);
  if (pe) return n === 1 ? [[1, 112, 0.6]] : n === 2 ? [[2, 88]] : n === 3 ? [[3, 70]] : [[4, 54]];
  return n === 1 ? [[1, 92, 0.72]] : n === 2 ? [[2, 60]] : n === 3 ? [[3, 41]] : [[2, 56]];
}
// fotos que sobram da ficha, no arranjo automático
export const gradeSobra = (fotos, L) => (fotos.length && fotos.every(emPe) ? (L.fiTam === 'g' ? [[3, 70]] : [[4, 54]]) : L.fiTam === 'g' ? [[2, 60]] : L.fiTam === 'p' ? [[4, 31]] : [[3, 41]]);

// Onde entram as fotos da ficha. LI: largura interna em mm. Devolve { lado, cx: [larg, alt] em mm, wf, juntas, dentro, cols, h }
//   lado: quantas ficam ao lado do texto; juntas: duas lado a lado; dentro: quantas entram na ficha, em grade de cols colunas
export function arranjoFicha(fotos, L, LI, tec) {
  const n = fotos.length, f = TAM[L.fiTam] || 1, pe = l => l.length > 0 && l.every(emPe), nada = { lado: 0, cx: [0, 0], wf: 0, juntas: false, dentro: 0, cols: 3, h: 39 };
  if (!n) return nada;
  const grade = (q, cols, h) => ({ ...nada, dentro: q, cols, h: Math.min(h, 150 / Math.ceil(q / cols)) });
  const naFicha = () => {
    const q = Math.min(n, 6), p = pe(fotos.slice(0, q));
    if (q === 1) return grade(1, 1, (p ? 92 : 74) * f);
    if (q === 2) return grade(2, 2, (p ? 80 : 58) * f);
    if (q === 4) return grade(4, L.fiTam === 'p' ? 4 : 2, L.fiTam === 'p' ? (p ? 50 : 32) : (p ? 70 : 54) * f);
    return L.fiTam === 'g' && q === 3 ? grade(3, p ? 3 : 2, p ? 72 : 60) : grade(q, 3, p ? 62 : 40);
  };
  if (L.fiLado === 'cima' || L.fiLado === 'baixo') return naFicha();
  const uma = pe(fotos.slice(0, 1)) ? [46 * f, 61 * f] : [60 * f, 42 * f];
  if (tec) {   // inspeção e investigação: uma foto ao lado do texto, duas lado a lado, de três a seis em linhas de três dentro da ficha
    if (n > 2) return { ...nada, dentro: Math.min(n, 6), cols: 3, h: 39 };
    if (n === 1) return { ...nada, lado: 1, cx: uma, wf: uma[0] };
    const cx = pe(fotos) ? [42 * f, 56 * f] : [50 * f, 38 * f], wf = 2 * cx[0] + 3;
    return wf > LI * 0.64 ? grade(2, 2, pe(fotos) ? 76 : 58) : { ...nada, lado: 2, cx, wf, juntas: true };
  }
  if (n === 1) return { ...nada, lado: 1, cx: uma, wf: uma[0] };
  const dois = fotos.slice(0, 2);
  if (pe(dois)) { const cx = [38 * f, 51 * f], wf = 2 * cx[0] + 3; return wf > LI * 0.62 ? grade(2, 2, 76) : { ...nada, lado: 2, cx, wf, juntas: true }; }
  return { ...nada, lado: 2, cx: [60 * f, 42 * f], wf: 60 * f };
}

// ---------- textos próprios ----------
// { id, tit, txt, onde: 'ini' (depois da apresentação) | 'fim' (antes do encerramento), tipos: [] (vazio = todos os laudos) }
export const CAMPOS_TXT = [['contratante', 'Contratante'], ['imóvel', 'Imóvel'], ['endereço', 'Endereço'], ['número', 'Nº do documento'], ['revisão', 'Revisão'], ['data da vistoria', 'Data da vistoria'], ['data de emissão', 'Data de emissão'], ['quem elaborou', 'Quem elaborou'], ['responsável técnico', 'Responsável técnico'], ['ART', 'Nº da ART'], ['empresa', 'Empresa'], ['cidade', 'Cidade']];
export const secoesDe = (L, tipo, onde) => (L.secoes || []).filter(s => s.tit?.trim() && s.txt?.trim() && s.onde === onde && (!s.tipos?.length || s.tipos.includes(tipo)));
// troca {campo} pelo valor; campo sem valor vira um traço para completar, e campo que não existe fica como foi escrito
export const preencher = (txt, dados) => String(txt || '').replace(/\{([^{}]+)\}/g, (m, k) => { k = k.trim().toLowerCase(); const c = CAMPOS_TXT.find(([x]) => x.toLowerCase() === k); return c ? (String(dados[c[0]] ?? '').trim() || '__________') : m; });
// linhas em branco separam parágrafos; linhas começadas por "-" viram lista
export function blocosDe(txt) {
  const out = [];
  for (const par of String(txt || '').replace(/\r/g, '').split(/\n\s*\n/)) {
    let it = null;
    for (const l of par.split('\n').map(x => x.trim()).filter(Boolean)) {
      const m = l.match(/^[-•*]\s+(.+)$/);
      if (m) { if (!it) out.push(it = { ul: [] }); it.ul.push(m[1]); } else { it = null; out.push({ p: l }); }
    }
  }
  return out;
}

// ---------- desenhos pequenos da tela ----------
const svg = (w, h, c, o = '') => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" ${o}>${c}</svg>`;
const re = (x, y, w, h, cor = 'var(--terra)', r = 0.8) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r}" fill="${cor}"/>`;
const CZ = '#cdbfb1', FT = '#a58f7e';
export function iconeGrade(g) {
  const W = 38, H = 28, G = 1.6;
  if (g.k === 'auto') return svg(W, H, `${re(0, 0, 38, 28, 'none')}<rect x=".6" y=".6" width="36.8" height="26.8" rx="3" fill="none" stroke="${CZ}" stroke-width="1.2" stroke-dasharray="3 2.4"/><text x="19" y="18.6" text-anchor="middle" font-family="Mont,sans-serif" font-size="11" font-weight="700" fill="${FT}">A</text>`);
  if (g.k === 'destaque') return svg(W, H, re(0, 2, 23.5, 24, FT) + re(25.2, 2, 12.8, 11.2, FT) + re(25.2, 14.8, 12.8, 11.2, FT));
  if (g.k === 'termo') return svg(W, H, re(2, 4, 16.2, 20, FT) + re(19.8, 4, 16.2, 20, '#c0563a'));
  const lin = g.lin || [], unica = lin.length === 1 && lin[0][1] < 100 && !(lin[0][0] === 1) ? 2 : 1, ls = unica === 2 ? [...lin, ...lin] : lin;
  const tot = ls.reduce((s, l) => s + l[1], 0), esc = Math.min((H - G * (ls.length - 1)) / tot, 0.34); let y = (H - tot * esc - G * (ls.length - 1)) / 2, c = '';
  for (const [n, h, fr = 1] of ls) { const wt = W * fr, w = (wt - G * (n - 1)) / n; for (let i = 0; i < n; i++) c += re((W - wt) / 2 + i * (w + G), y, w, h * esc, FT); y += h * esc + G; }
  return svg(W, H, c);
}
export function iconeCapa(k) {
  const t = (x, y, w, h = 2.6, cor = '#3A2E29') => re(x, y, w, h, cor, 0.6), W = 44, H = 62, f = { fmm: () => re(5, 4, 11, 6, 'var(--terra)') + t(5, 17, 24, 4) + t(5, 22.5, 18, 4) + re(5, 29, 5, 1.2) + t(5, 32, 20, 1.6, CZ) + t(5, 43, 18, 2.2) + t(5, 47, 26, 1.4, CZ) + `<path d="M0 56C12 54.5 26 57.5 44 53V62H0Z" fill="var(--bege)"/>`,
    foto: () => re(5, 4, 11, 6) + t(5, 14, 22, 3.4) + t(5, 18.8, 16, 3.4) + re(5, 24, 5, 1.2) + re(5, 27.5, 39, 14, FT, 0) + t(5, 45, 18, 2.2) + t(5, 49, 26, 1.4, CZ) + `<path d="M0 56C12 54.5 26 57.5 44 53V62H0Z" fill="var(--bege)"/>`,
    cheia: () => re(0, 0, 44, 29, FT, 0) + re(0, 0, 15, 9, '#fff', 0) + re(2.5, 1.8, 10, 5.2) + re(0, 29, 44, 1.4, 'var(--terra)', 0) + t(5, 34, 24, 3.4) + t(5, 38.8, 17, 3.4) + t(5, 47, 18, 2) + t(5, 51, 26, 1.4, CZ),
    faixa: () => re(0, 0, 4, 62, 'var(--terra)', 0) + re(4.8, 0, 0.9, 62, 'var(--bege)', 0) + re(9, 4, 11, 6) + t(9, 19, 24, 4) + t(9, 24.5, 18, 4) + re(9, 31, 5, 1.2) + t(9, 44, 18, 2.2) + t(9, 48, 26, 1.4, CZ),
    centro: () => `<rect x="2.6" y="2.6" width="38.8" height="56.8" fill="none" stroke="var(--terra)" stroke-width=".9"/>` + re(15, 8, 14, 8) + t(9, 23, 26, 3.6) + t(13, 28, 18, 3.6) + re(19, 34, 6, 1) + t(13, 41, 18, 2) + t(10, 45, 24, 1.4, CZ) + t(14, 53, 16, 1.4, CZ) }[k];
  return svg(W, H, re(0, 0, W, H, '#fff', 0) + (f ? f() : ''), 'class="folha-ic"');
}
export function iconeFicha(k) {
  const W = 50, H = 34, tx = (x, w, y, n) => Array.from({ length: n }, (_, i) => re(x, y + i * 3.6, w * (i % 3 === 2 ? 0.6 : 1), 1.4, CZ, 0.5)).join('');
  const c = { esq: () => re(3, 8, 18, 22, FT) + tx(24, 23, 9, 6), dir: () => tx(3, 23, 9, 6) + re(29, 8, 18, 22, FT), cima: () => re(3, 8, 21, 13, FT) + re(26, 8, 21, 13, FT) + tx(3, 44, 24, 2), baixo: () => tx(3, 44, 9, 2) + re(3, 17, 21, 13, FT) + re(26, 17, 21, 13, FT) }[k];
  return svg(W, H, `<rect x=".5" y=".5" width="49" height="33" rx="2" fill="#fff" stroke="${CZ}"/>` + re(0.5, 0.5, 49, 5, 'var(--off)', 0) + re(3, 2.2, 10, 1.6) + (c ? c() : ''), 'class="folha-ic"');
}
