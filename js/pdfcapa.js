// Capa do laudo, em cinco modelos. O pdf.js entrega os textos prontos; aqui fica só o lugar de cada coisa na folha 1.
// K: { L (layout), C (cores), MM, W, H, logoNo(larg, alt), medir(texto, corpo, peso), sobre, titulo, sub, num, rev, foto,
//      alvo: { rot, nome, corpo, linhas }, resp: [[rótulo, texto]], emissao: [rótulo, texto], respLarg, site, contatos, onda }
const em = (x, y, w, no) => ({ absolutePosition: { x, y }, columns: [{ width: w, ...no }] });   // largura própria: a capa não muda com as margens das outras folhas
const LIN = 1.219;   // altura da linha da Montserrat

const ve = (K, k) => (K.L.capaMostra || []).includes(k);
const LOGO = { p: 31, m: 40, g: 52 };
// tamanho do título que cabe na largura
function corpoTit(K, [p, m, g], larg) {
  const c = { p, m, g }[K.L.capaTit] || m, maior = Math.max(...K.titulo.split('\n').map(l => K.medir(l, c, 700)));
  return maior > larg ? Math.floor(c * larg / maior * 2) / 2 : c;
}
function numero(K, alinhar = 'right') {
  const { C } = K;
  return { stack: [{ text: `${(K.doc || 'Laudo').toUpperCase()} Nº ${K.num}`, font: 'Mont', bold: true, fontSize: 8.6, color: C.terra, characterSpacing: 0.3, alignment: alinhar },
    { text: `REVISÃO ${K.rev}`, font: 'Mont', italics: true, fontSize: 6.8, color: C.cinza2, characterSpacing: 1, alignment: alinhar, margin: [0, 3, 0, 0] }] };
}
// título: linha de cima, título, barra e descrição. Devolve os blocos e a altura aproximada
function titulo(K, corpo, larg, { centro = false, dir = 0 } = {}) {
  const { C, MM } = K, a = centro ? { alignment: 'center' } : {}, b = 15 * MM, util = larg - dir;
  const nl = fs => (K.sub ? Math.max(1, Math.ceil(K.medir(K.sub, fs, 400) / util * 1.04)) : 0), fSub = nl(13) > 3 ? 10.5 : 13, nSub = nl(fSub);   // assunto comprido, no parecer: letra menor
  return { h: 10.5 * LIN * 1.12 + 4 + K.titulo.split('\n').length * corpo * LIN * 0.98 + 9.1 * MM + nSub * fSub * LIN * 1.2,
    stack: [
      { text: K.sobre, font: 'Mont', bold: true, fontSize: 10.5, color: C.terra, characterSpacing: 0.2, ...a },
      { text: K.titulo, font: 'Mont', bold: true, fontSize: corpo, lineHeight: 0.98, color: C.titulo, margin: [0, 4, 0, 0], ...a },
      { canvas: [{ type: 'rect', x: 0, y: 0, w: b, h: 1.1 * MM, color: C.terra }], margin: [centro ? (larg - b) / 2 : -2.5 * MM, 4 * MM, 0, 4 * MM] },
      { text: K.sub, font: 'Mont', fontSize: fSub, color: C.texto2, lineHeight: 1.2, margin: [0, 0, dir, 0], ...a }] };
}
function alvo(K, { centro = false, dir = 0, corpo = K.alvo.corpo } = {}) {
  const { C } = K, a = centro ? { alignment: 'center' } : {}, l = K.alvo.linhas.filter(Boolean).join(' · ');
  return { stack: [{ text: K.alvo.rot, style: 'lbl', ...a }, { text: K.alvo.nome, font: 'Mont', bold: true, fontSize: corpo, color: C.titulo, margin: [0, 1, dir, 0], ...a },
    ...(l ? [{ text: l, font: 'Mont', fontSize: 10, color: C.texto2, margin: [0, 3, dir, 0], ...a }] : [])] };
}
const rotulado = ([rot, txt], topo = 0, a = {}) => [{ text: rot, style: 'lbl', fontSize: 7, margin: [0, topo, 0, 3], ...a }, { text: txt, font: 'Mont', fontSize: 9.6, lineHeight: 1.3, ...a }];
// responsável, quem elaborou e data em colunas iguais
function trio(K, a = {}) {
  const l = [...(ve(K, 'resp') ? K.resp : []), ...(ve(K, 'data') ? [K.emissao] : [])];
  return l.length ? { columns: l.map(x => ({ width: '*', stack: rotulado(x, 0, a) })), columnGap: 5 * K.MM } : null;
}

const MODELOS = {
  fmm(K) {
    const { MM } = K, x = 19 * MM, w = 173 * MM, lw = LOGO[K.L.capaLogo] * MM;
    return [{ ...K.logoNo(lw, lw * 0.6), absolutePosition: { x, y: 9 * MM } },
      ...(ve(K, 'num') ? [em(x, 16.5 * MM, w - MM, { columns: [{ width: '*', text: '' }, { width: 'auto', ...numero(K) }] })] : []),
      em(x, 52 * MM, w, { stack: titulo(K, corpoTit(K, [36, 46, 54], w), w, { dir: 40 * MM }).stack }),
      ...(K.alvo ? [em(x, 197 * MM, w, alvo(K, { dir: K.alvo.dir ? 20 * MM : 0 }))] : []),
      ...(ve(K, 'resp') || ve(K, 'data') ? [em(x, 234 * MM, w, { columns: [
        ...(ve(K, 'resp') ? [{ width: K.respLarg * MM, stack: K.resp.flatMap((r, i) => rotulado(r, i ? 5 : 0)) }] : []),
        ...(ve(K, 'data') ? [{ width: '*', stack: [{ text: K.emissao[0], style: 'lbl', fontSize: 7, margin: [0, 0, 0, 3] }, { text: K.emissao[1], font: 'Mont', fontSize: 9.6 }] }] : [])] })] : [])];
  },
  foto(K) {
    const { MM, W } = K, x = 19 * MM, w = 173 * MM, lw = LOGO[K.L.capaLogo] * MM, y0 = Math.max(40 * MM, 9 * MM + lw * 0.62 + 6 * MM), t = titulo(K, corpoTit(K, [28, 34, 42], w), w, { dir: 20 * MM });
    const yf = y0 + t.h + 7 * MM, hf = Math.max(60 * MM, 192 * MM - yf);
    return [{ ...K.logoNo(lw, lw * 0.6), absolutePosition: { x, y: 9 * MM } },
      ...(ve(K, 'num') ? [em(x, 16.5 * MM, w - MM, { columns: [{ width: '*', text: '' }, { width: 'auto', ...numero(K) }] })] : []),
      em(x, y0, w, { stack: t.stack }),
      { image: K.foto.url, cover: { width: W - x, height: hf, align: 'center', valign: 'center' }, absolutePosition: { x, y: yf } },
      ...(K.alvo ? [em(x, yf + hf + 7 * MM, w, alvo(K, { dir: 20 * MM, corpo: Math.min(19, K.alvo.corpo) }))] : []),
      ...(trio(K) ? [em(x, 238 * MM, w, trio(K))] : [])];
  },
  cheia(K) {
    const { MM } = K, x = 19 * MM, w = 173 * MM, y0 = 139 * MM, t = titulo(K, corpoTit(K, [26, 32, 38], w), w, { dir: 20 * MM });
    const ya = Math.max(206 * MM, y0 + t.h + 5 * MM);
    return [...(ve(K, 'num') ? [em(x, y0, w, { columns: [{ width: '*', text: '' }, { width: 'auto', ...numero(K) }] })] : []),
      em(x, y0, w, { stack: t.stack }),
      ...(K.alvo ? [em(x, ya, w, alvo(K, { dir: 20 * MM, corpo: Math.min(19, K.alvo.corpo) }))] : []),
      ...(trio(K) ? [em(x, Math.max(240 * MM, ya + 27 * MM), w, trio(K))] : [])];
  },
  faixa(K) {
    const { MM } = K, x = 29 * MM, w = 164 * MM, lw = LOGO[K.L.capaLogo] * MM;
    return [{ ...K.logoNo(lw, lw * 0.6), absolutePosition: { x, y: 16 * MM } },
      ...(ve(K, 'num') ? [em(x, 23 * MM, w, { columns: [{ width: '*', text: '' }, { width: 'auto', ...numero(K) }] })] : []),
      em(x, 72 * MM, w, { stack: titulo(K, corpoTit(K, [34, 44, 52], w), w, { dir: 30 * MM }).stack }),
      ...(K.alvo ? [em(x, 194 * MM, w, alvo(K, { dir: 10 * MM }))] : []),
      ...(trio(K) ? [em(x, 234 * MM, w, trio(K))] : [])];
  },
  centro(K) {
    const { MM, W } = K, x = 24 * MM, w = W - 48 * MM, lw = LOGO[K.L.capaLogo] * 1.4 * MM, a = { alignment: 'center' }, y0 = Math.max(80, 26 + LOGO[K.L.capaLogo] * 0.87 + 10) * MM;
    const logo = K.logoNo(lw, lw * 0.6), t = titulo(K, corpoTit(K, [30, 38, 46], w), w, { centro: true }), ya = Math.max(178 * MM, y0 + t.h + 9 * MM);
    return [logo.svg ? { ...logo, absolutePosition: { x: (W - lw) / 2, y: 26 * MM } } : em((W - lw) / 2, 26 * MM, lw, { ...logo, alignment: 'center' }),
      em(x, y0, w, { stack: t.stack }),
      ...(K.alvo ? [em(x, ya, w, alvo(K, { centro: true, corpo: Math.min(20, K.alvo.corpo) }))] : []),
      ...(ve(K, 'num') ? [em(x, ya + 33 * MM, w, numero(K, 'center'))] : []),
      ...(trio(K, a) ? [em(x, Math.max(236 * MM, ya + 48 * MM), w, trio(K, a))] : [])];
  },
};
const modelo = K => (K.foto || !['foto', 'cheia'].includes(K.L.capa) ? MODELOS[K.L.capa] || MODELOS.fmm : MODELOS.fmm);   // sem foto, as capas com foto saem no modelo de título grande
export const usaFoto = L => ['foto', 'cheia'].includes(L.capa);
export const capa = K => modelo(K)(K);

// desenhos de fundo e contatos da capa
export function fundoCapa(K) {
  const { L, C, MM, W, H } = K, m = modelo(K), out = [], cont = ve(K, 'cont'), y = H - 7.5 * MM - 11;
  const ret = (x, yy, w, h, color, o = {}) => ({ canvas: [{ type: 'rect', x: 0, y: 0, w, h, color, ...o }], absolutePosition: { x, y: yy } });
  if (m === MODELOS.cheia) {
    const lw = LOGO[L.capaLogo] * MM, lh = lw * 0.62, bw = lw + 26 * MM, bh = lh + 13 * MM;
    out.push({ image: K.foto.url, cover: { width: W, height: 128 * MM, align: 'center', valign: 'center' }, absolutePosition: { x: 0, y: 0 } }, ret(0, 128 * MM, W, 2.2 * MM, C.terra), ret(0, 0, bw, bh, '#ffffff'),
      { ...K.logoNo(lw, lw * 0.6), absolutePosition: { x: 19 * MM, y: 7 * MM } });
  }
  if (m === MODELOS.faixa) out.push(ret(0, 0, 13 * MM, H, C.terra), ret(14.6 * MM, 0, 2 * MM, H, C.bege));
  if (m === MODELOS.centro) {
    const q = (d, lineWidth, lineColor) => ({ canvas: [{ type: 'rect', x: 0, y: 0, w: W - 2 * d, h: H - 2 * d, lineWidth, lineColor }], absolutePosition: { x: d, y: d } });
    out.push(q(10 * MM, 1.1, C.terra), q(11.6 * MM, 0.5, C.bege2));
    if (cont) out.push(em(20 * MM, H - 22 * MM, W - 40 * MM, { text: [K.site, K.contatos].filter(Boolean).join(' · '), font: 'Mont', bold: true, fontSize: 8.6, color: C.terra, alignment: 'center' }));
    return out;
  }
  const lat = m === MODELOS.faixa, x = lat ? 29 * MM : 19 * MM, wr = lat ? 105 * MM : 130 * MM;
  if (!lat) {
    if (L.fundo === 'onda') out.push({ svg: K.onda(), width: W, absolutePosition: { x: 0, y: H - 31 * MM } });
    if (L.fundo === 'faixa') out.push(ret(0, H - 17.5 * MM, W, 1.6 * MM, C.bege), ret(0, H - 15 * MM, W, 15 * MM, C.terra));
    if (L.fundo === 'linha') out.push(ret(x, H - 15.5 * MM, W - 2 * x, 0.7, C.bege2));
  }
  const cor = !lat && L.fundo === 'faixa' ? '#ffffff' : C.terra, yc = !lat && L.fundo === 'faixa' ? H - 7.5 * MM - 5.5 : y;
  if (cont) out.push({ absolutePosition: { x, y: yc }, text: K.site || '', font: 'Mont', bold: true, fontSize: 9, color: cor },
    { absolutePosition: { x: W - (lat ? 17 : 20) * MM - wr, y: yc }, columns: [{ width: wr, text: K.contatos, font: 'Mont', bold: true, fontSize: 9, color: cor, alignment: 'right' }] });
  return out;
}
