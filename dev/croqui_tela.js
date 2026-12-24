// Croqui no celular (v3.5): confere se as imagens do laudo e o arquivo do CAD não mudam com o zoom nem com o painel, e mede as letras na tela.
// Abrir dev/croqui_cotas.html e importar este arquivo. Dados fictícios.
export const sha = async b => { if (!b) return null; const h = await crypto.subtle.digest('SHA-256', await b.arrayBuffer()); return [...new Uint8Array(h)].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join('') + ':' + b.size; };
export const AMBS = [['a', 'Sala', 'SALA'], ['b', 'Cozinha', 'COZ.'], ['c', 'Área de serviço', 'A.S.'], ['d', 'Quarto', 'QUARTO'], ['e', 'Banheiro', 'WC'], ['f', 'Escritório', 'ESCRIT.']].map(([id, nome, sigla]) => ({ id, nome, sigla, med: {} }));
export const desenho = () => [...CASA(), { t: 'texto', x: 430, y: 330, s: 'DORM. 1', r: 0 }, { t: 'texto', x: 900, y: 700, s: 'SALA DE ESTAR', r: Math.PI / 2, f: 1.4 }, { t: 'area', x: 800, y: 350, amb: 'a' }, { t: 'area', x: 430, y: 700, amb: 'd' }, { t: 'area', x: 630, y: 600, amb: 'e' }, { t: 'area', x: 630, y: 800, amb: 'f' },
  { t: 'el', k: 'pia', x: 900, y: 235, r: 0, enc: true }, { t: 'el', k: 'janela', x: 1100, y: 500, r: Math.PI / 2 }, { t: 'cota', a: [300, 960, 1100, 960], v: 8 }];
// abre, gera as cotas, faz o que `mexe` pedir e salva; devolve o que o editor entrega ao laudo
export async function gera(itens, opcoes, mais = {}, mexe) {
  let f; const p = editarCroqui({ itens, escala: { upm: 100 }, opcoes, ambientes: structuredClone(AMBS), ...mais }).then(r => { f = r; });
  await dorme(150); if (mexe) await mexe(); q('#cgerar').click(); await dorme(150);
  q('#dok').click(); await dorme(60); q('.pergunta [data-pg="salva"]')?.click(); await p; return f;
}
export async function imagens(mexe) {
  const out = {};
  let r = await gera(desenho(), { esp: 0.15, cotasNC: true, medicao: true }, {}, mexe); out.nc = await sha(r.blob); out.med = await sha(r.blobMed); window.rNC = r;
  r = await gera(desenho(), { esp: 0.15, verEsp: true, cotasNC: false, medicao: true, ft: 1.3, fc: 0.8 }, {}, mexe); out.nc2 = await sha(r.blob); out.med2 = await sha(r.blobMed);
  r = await gera(desenho(), { esp: 0.15, cotasNC: true, medicao: true, verEsp: true }, { avulso: true }, mexe); out.avulso = await sha(r.blob); out.vet = await sha(new Blob([JSON.stringify(r.vet)]));
  r = await gera(desenho(), { esp: 0, cotasNC: true, medicao: true }, { papel: { w: 2400, h: 1640 } }, mexe); out.grande = await sha(r.blobMed); return out;
}
// `base` = resultado de imagens() com a versão anterior do croqui.js
export async function confere(base, mexe) { const b = await imagens(mexe); return Object.fromEntries(Object.keys(base).map(k => [k, b[k] === base[k] ? 'igual' : b[k]])); }
export const medidas = () => { const t = q('.an-tela').getBoundingClientRect(), l = q('.an-lado').getBoundingClientRect(), c = q('#dcv').getBoundingClientRect(); return { tela: [t.width, Math.round(t.height)], painel: [l.width, Math.round(l.height)], papel: [Math.round(c.width), Math.round(c.height)], zoom: q('#zpct').textContent, barra: q('.an-rec')?.innerText.replace(/\n/g, ' | '), sobra: document.documentElement.scrollWidth - innerWidth }; };
