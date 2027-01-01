// Tela "Layout do laudo": escolher, copiar e ajustar os modelos vendo as folhas do laudo mudarem ao lado. Cuida também das grades de fotos da
// empresa e, em "Para emitir", da escolha do modelo e da foto da capa de cada laudo.
import * as cfg from './config.js';
import * as db from './db.js';
import * as LAY from './layout.js';
import { usaFoto } from './pdfcapa.js';
import { fotoLaudo, rotuloNum, palavra } from './laudo.js';
import { fotosCaps } from './parecer.js';
import { fotosGerais } from './fotosgerais.js';
import { TIPOS_LAUDO, gruposDoAmbiente } from './roteiro.js';
import { mudaEmpresa, seMuda } from './acesso.js';

const LAUDOS = TIPOS_LAUDO.filter(t => t.id !== 'croqui');
const NOME_CURTO = { recebimento: 'Recebimento de imóvel', obra: 'Recebimento de obra', areas: 'Áreas comuns', inspecao: 'Inspeção predial', cautelar: 'Cautelar', patologia: 'Investigação', compra: 'Compra de imóvel', locacao: 'Locação', parecer: 'Parecer e perícia' };
const rotulo = (c, v) => c.ops?.find(o => o[0] === v)?.[1] || '';

// "Faixa lateral · Letra menor…": o que o modelo tem de diferente do padrão
function diferencas(m, grupos = LAY.GRUPOS) {
  const L = LAY.completo(m), out = [];
  for (const g of grupos) for (const c of g.campos) {
    if (c.se && !c.se(L)) continue;
    if (c.secoes) { const n = (L.secoes || []).length; if (n) out.push(n > 1 ? `${n} textos próprios` : '1 texto próprio'); continue; }
    if (JSON.stringify(L[c.k]) === JSON.stringify(LAY.PADRAO[c.k])) continue;
    if (c.chave) out.push(`${c.t}: ${L[c.k] ? 'sim' : 'não'}`); else if (c.varios) out.push(`${c.t}: ${L[c.k].length} de ${c.ops.length}`); else out.push(`${c.t}: ${rotulo(c, L[c.k]).toLowerCase()}`);
  }
  return out;
}

// ---------- laudo de exemplo da prévia: dados inventados e fotos desenhadas aqui mesmo ----------
const CENAS = {
  fachada(g, w, h) {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#b9cedb'); s.addColorStop(1, '#eaf0f1'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#a9b19c'; g.fillRect(0, h * .86, w, h * .14); g.fillStyle = '#c9c4bb'; g.fillRect(0, h * .93, w, h * .07);
    g.fillStyle = '#ddd0c0'; g.fillRect(w * .27, h * .1, w * .46, h * .78); g.fillStyle = '#b98a6d'; g.fillRect(w * .27, h * .1, w * .07, h * .78); g.fillRect(w * .66, h * .1, w * .07, h * .78);
    for (let l = 0; l < 7; l++) for (let c = 0; c < 3; c++) { const x = w * (.375 + c * .09), y = h * (.15 + l * .092); g.fillStyle = '#f4efe8'; g.fillRect(x - 4, y - 4, w * .07 + 8, h * .058 + 8); g.fillStyle = l % 3 === c % 3 ? '#8fa5b3' : '#5f7685'; g.fillRect(x, y, w * .07, h * .058); }
    g.fillStyle = '#6d5344'; g.fillRect(w * .465, h * .79, w * .07, h * .09);
  },
  sala(g, w, h) {
    g.fillStyle = '#ece5da'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7f3ec'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w * .82, h * .14); g.lineTo(w * .18, h * .14); g.fill();
    g.fillStyle = '#b99b7c'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * .18, h * .72); g.lineTo(w * .82, h * .72); g.lineTo(w, h); g.fill();
    g.fillStyle = '#dfd6c8'; g.fillRect(w * .18, h * .14, w * .64, h * .58); g.fillStyle = '#fff'; g.fillRect(w * .34, h * .24, w * .32, h * .32); g.fillStyle = '#bcd0da'; g.fillRect(w * .355, h * .26, w * .14, h * .28); g.fillRect(w * .505, h * .26, w * .14, h * .28);
    g.fillStyle = '#fff'; g.fillRect(w * .18, h * .7, w * .64, h * .022);
  },
  porta(g, w, h) { g.fillStyle = '#e6ddd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8a38c'; g.fillRect(0, h * .88, w, h * .12); g.fillStyle = '#fff'; g.fillRect(w * .22, h * .1, w * .56, h * .78); g.fillStyle = '#8a6248'; g.fillRect(w * .26, h * .13, w * .48, h * .75); g.fillStyle = '#d9c9a8'; g.beginPath(); g.arc(w * .68, h * .52, w * .022, 0, 7); g.fill(); g.fillStyle = '#e9dcc0'; g.fillRect(w * .43, h * .24, w * .14, h * .05); },
  fissura(g, w, h) {
    g.fillStyle = '#e8e1d5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4f453d'; g.lineWidth = w * .0042; g.lineJoin = 'round'; g.beginPath(); g.moveTo(w * .12, h * .12);
    [[.2, .2], [.25, .22], [.31, .33], [.38, .37], [.43, .47], [.52, .52], [.57, .61], [.66, .66], [.72, .77], [.83, .84]].forEach(([x, y]) => g.lineTo(w * x, h * y)); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(w * .5, h * .16, w * .36, h * .2); g.strokeStyle = '#333'; for (let i = 0; i < 8; i++) { g.lineWidth = 1 + i * 1.3; g.beginPath(); g.moveTo(w * (.54 + i * .04), h * .2); g.lineTo(w * (.54 + i * .04), h * .32); g.stroke(); }
  },
  piso(g, w, h) {
    g.fillStyle = '#a99d8e'; g.fillRect(0, 0, w, h); const t = w / 4.4;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#dcd4c7', '#d6cdbf', '#e0d9cd'][(i * 2 + j) % 3]; g.fillRect(i * t + 4, j * t + 4, t - 8, t - 8); }
    g.strokeStyle = '#b1502f'; g.lineWidth = w * .009; g.lineCap = 'round'; for (const [i, j] of [[1, 1], [2, 1], [2, 2]]) { g.beginPath(); g.moveTo((i + .3) * t, (j + .3) * t); g.lineTo((i + .7) * t, (j + .7) * t); g.moveTo((i + .7) * t, (j + .3) * t); g.lineTo((i + .3) * t, (j + .7) * t); g.stroke(); }
  },
  ralo(g, w, h) {
    CENAS.piso2(g, w, h, 5.2); g.fillStyle = 'rgba(120,158,178,.62)'; g.beginPath(); g.ellipse(w * .42, h * .56, w * .27, h * .2, .3, 0, 7); g.fill();
    g.fillStyle = '#8b8f92'; g.beginPath(); g.arc(w * .74, h * .3, w * .075, 0, 7); g.fill(); g.fillStyle = '#55595b'; for (let i = -2; i < 3; i++) g.fillRect(w * .69, h * .3 + i * w * .022 - 3, w * .1, 6);
  },
  piso2(g, w, h, n) { g.fillStyle = '#b7b9b8'; g.fillRect(0, 0, w, h); const t = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < h / t; j++) { g.fillStyle = (i + j) % 2 ? '#e7e9e8' : '#dfe2e1'; g.fillRect(i * t + 3, j * t + 3, t - 6, t - 6); } },
  azulejo(g, w, h) { CENAS.piso2(g, w, h, 3); g.strokeStyle = '#5a5f61'; g.lineWidth = w * .005; g.beginPath(); g.moveTo(w * .36, h * .3); g.lineTo(w * .45, h * .38); g.lineTo(w * .5, h * .37); g.lineTo(w * .62, h * .49); g.stroke(); },
};
const desenhar = (nome, w, h) => new Promise(ok => { const c = document.createElement('canvas'); c.width = w; c.height = h; CENAS[nome](c.getContext('2d'), w, h); c.toBlob(ok, 'image/jpeg', .86); });

let EX = null;   // montado uma vez só
export async function exemplo(C) {
  if (EX) return EX;
  const E = cfg.ler(), v = C.novaVistoria('recebimento'), fotos = new Map();
  const foto = async (cena, leg = '', pe = false) => { const id = `ex-${fotos.size}`; fotos.set(id, await desenhar(cena, pe ? 900 : 1200, pe ? 1200 : 900)); return { id, leg }; };
  Object.assign(v, { id: 'exemplo', numero: `012/${new Date().getFullYear()}`, pacotes: [], ncs: [] });
  Object.assign(v.cliente, { tratamento: 'Sra.', nome: 'Contratante de Exemplo' });
  Object.assign(v.imovel, { tipo: 'apartamento', unidade: 'Apto 101', empreendimento: 'Edifício Exemplo', construtora: 'Construtora Exemplo', endereco: 'Rua Exemplo, 100', cidade: E.cidade || 'Santos/SP' });
  const amb = (id, nome, sigla, tipo) => ({ id, nome, sigla, tipo, itens: {}, extras: [] }), geral = v.ambientes.find(a => a.tipo === 'G');
  v.ambientes = [amb('ex-s', 'Sala de estar e jantar', 'SALA', 'S'), amb('ex-c', 'Cozinha', 'COZ.', 'C'), amb('ex-b', 'Banheiro social', 'WC 1', 'M'), geral].filter(Boolean);
  for (const a of v.ambientes) for (const g of gruposDoAmbiente(a, v)) for (const i of g.itens) a.itens[i.id] = { s: 'C' };
  const nc = (ambId, itemId, titulo, descricao, requisito, fs, x = {}) => { v.ambientes.find(a => a.id === ambId).itens[itemId] = { s: 'NC' }; v.ncs.push({ id: `ex-n${v.ncs.length}`, ambId, itemId, titulo, destaque: '', descricao, descManual: true, requisito, medida: '', medida2: '', unidade: '', local: '', fotos: fs, croqui: null, criadoEm: v.criadoEm, ...x }); };
  nc('ex-s', 'par-fissura', 'Fissura em parede', 'Fissura inclinada na parede da janela, a partir do canto superior esquerdo, com cerca de 0,80 m de comprimento.', '', [await foto('fissura', 'Abertura medida com fissurômetro')], { medida: '0,2', unidade: 'mm' });
  nc('ex-c', 'piso-cavo', 'Revestimento de piso com som cavo', 'Três peças com som cavo em frente à pia, identificadas por percussão e marcadas com fita.', 'ABNT NBR 13753', [await foto('piso', 'Peças marcadas com fita'), await foto('sala', 'Vista geral do ambiente')]);
  nc('ex-b', 'piso-caimento', 'Caimento insuficiente do piso do box', 'A água fica parada no centro do box depois do teste, sem escoar para o ralo.', 'Caimento do box entre 1,5% e 2,5% (ABNT NBR 13753)', [await foto('ralo', 'Água parada após o teste', true), await foto('porta', 'Localização do ambiente', true)], { destaque: 'uso', medida: '0,4', unidade: '%' });
  nc('ex-b', 'par-ceram', 'Revestimento de parede trincado', 'Uma peça trincada na parede do chuveiro, a 1,50 m do piso.', 'ABNT NBR 13754', [await foto('azulejo', 'Peça trincada'), await foto('azulejo', 'Detalhe', true), await foto('ralo', 'Vista do box')]);
  v.fotosImovel = [await foto('fachada', 'Fachada do edifício'), await foto('porta', 'Porta da unidade', true), await foto('sala', 'Sala de estar e jantar')];
  return (EX = { v, lerFoto: async id => fotos.get(id) || db.lerFoto(id) });
}

// ---------- folhas do laudo na tela, refeitas a cada ajuste ----------
let fonteAtual = '';   // laudo usado na prévia: vazio = o de exemplo
function criarPrevia(C, box, layout, alvo) {
  const { esc, modal, toast } = C, fs = box.querySelector('.lay-fs'), msg = box.querySelector('.lay-msg'), sel = box.querySelector('select');
  let relogio = 0, ocupado = false, pedido = false, doc = null, saida = {}, irAinda = true, mira = '', tipo = 'recebimento', olho = null;
  const vivo = () => document.contains(box), folhaDe = k => (k === 'capa' ? 1 : k === 's8' ? saida.ficha : 0) || saida.pag?.[k] || (k === 'sumario' ? saida.pag?.apres || saida.pag?.controle : 0) || 1;
  const largura = () => Math.min(1100, Math.round((fs.firstElementChild?.clientWidth || 300) * Math.min(2, devicePixelRatio || 1)));
  // só desenha a folha que está à vista (ou quase)
  const desenhar = async el => {
    const d = doc; if (!d || el.dataset.feito === el.dataset.lote) return; el.dataset.feito = el.dataset.lote;
    try { const cv = await d.pagina(+el.dataset.p, largura()); if (d !== doc) return; const velho = el.querySelector('canvas'); if (velho) velho.replaceWith(cv); else el.prepend(cv); }
    catch { if (d === doc) el.dataset.feito = ''; }
  };
  const rolar = (p, suave = true) => { const el = fs.children[p - 1]; if (!el) return; fs.scrollTo({ left: el.offsetLeft - (fs.clientWidth - el.clientWidth) / 2, top: el.offsetTop - 10, behavior: suave ? 'smooth' : 'instant' }); };
  let lote = 0;
  const mostrar = async blob => {
    const { abrirPdf } = await import('./artpdf.js'), novo = await abrirPdf(blob); if (!vivo()) return novo.fechar();
    const velho = doc; doc = novo; lote++;
    while (fs.children.length > novo.n) fs.lastElementChild.remove();
    for (let i = fs.children.length; i < novo.n; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fl'; b.dataset.p = i + 1; b.innerHTML = `<i>${i + 1}</i>`; b.setAttribute('aria-label', `Ampliar a folha ${i + 1}`); b.onclick = () => ampliar(i + 1); fs.appendChild(b); }
    olho?.disconnect(); olho = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) desenhar(x.target); }), { root: fs, rootMargin: '60% 60%' });
    [...fs.children].forEach(el => { el.dataset.lote = lote; olho.observe(el); });
    velho?.fechar();
    if (irAinda) { irAinda = false; rolar(folhaDe(saida.pag?.[mira] ? mira : alvo()), false); mira = ''; }
  };
  async function fazer() {
    if (ocupado) { pedido = true; return; }
    ocupado = true;
    do {
      pedido = false; msg.textContent = fs.children.length ? 'Atualizando…' : 'Montando as folhas…';
      try {
        const src = fonteAtual ? { v: await db.lerVistoria(fonteAtual), lerFoto: db.lerFoto } : await exemplo(C); if (!src.v) { fonteAtual = sel.value = ''; pedido = true; continue; }
        tipo = src.v.tipoLaudo; const { gerarPDF } = await import('./pdf.js'), s = {}, L = layout();
        const blob = await gerarPDF({ ...structuredClone(src.v), assinatura: null }, { lerFoto: src.lerFoto, layout: L, saida: s, etapa: () => { if (!vivo() || pedido) throw new Error('parar'); } });
        if (!vivo() || pedido) continue;
        const antes = folhaDe(alvo()); saida = s; if (folhaDe(alvo()) !== antes) irAinda = true;
        await mostrar(blob); msg.textContent = `${s.total} folhas`;
      } catch (e) { if (e.message !== 'parar') { console.error(e); msg.textContent = 'Não foi possível montar as folhas.'; } }
    } while (pedido && vivo());
    ocupado = false;
    if (!vivo()) { olho?.disconnect(); doc?.fechar(); doc = null; }
  }
  // folha grande, com as outras a um toque
  async function ampliar(p) {
    const t = document.createElement('div'); t.className = 'tela-cheia'; t.setAttribute('role', 'dialog');
    t.innerHTML = '<div class="tc-topo"><b></b><div class="tc-bt"><button class="btn sec" data-a="-1" aria-label="Folha anterior">‹</button><button class="btn sec" data-a="1" aria-label="Próxima folha">›</button><button class="btn prim" data-a="0">Fechar</button></div></div><div class="tc-corpo folhona"></div>';
    document.body.appendChild(t);
    const corpo = t.querySelector('.tc-corpo'), ver = async () => { const d = doc; t.querySelector('b').textContent = `Folha ${p} de ${d.n}`; const cv = await d.pagina(p, Math.min(1654, Math.round(Math.min(900, innerWidth) * Math.min(2, devicePixelRatio || 1) * 1.15))).catch(() => null); if (cv) { corpo.replaceChildren(cv); corpo.scrollTop = 0; } };
    const anda = n => { if (!n) { removeEventListener('keydown', tecla); removeEventListener('hashchange', sai); t.remove(); rolar(p, false); return; } const x = p + n; if (x >= 1 && x <= doc.n) { p = x; ver(); } };
    const tecla = e => { const n = { Escape: 0, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n !== undefined) anda(n); }, sai = () => anda(0);
    addEventListener('keydown', tecla); addEventListener('hashchange', sai); t.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => anda(+b.dataset.a); }); ver();
  }
  db.listarVistorias().then(l => {
    if (!vivo()) return;
    l.filter(v => v.tipoLaudo !== 'croqui').sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')).slice(0, 30).forEach(v => { const o = document.createElement('option'); o.value = v.id; o.textContent = `${rotuloNum(v)} ${v.revisao || ''} · ${C.nomeTrab(v)}`; sel.appendChild(o); });
    sel.value = fonteAtual; if (sel.selectedIndex < 0) { fonteAtual = sel.value = ''; }
  });
  sel.onchange = () => { fonteAtual = sel.value; irAinda = true; fazer(); };
  fazer();
  // espera a pessoa terminar de mexer; se já estava montando, desiste daquela e começa de novo com o ajuste novo
  return { pedir: (ms = 650) => { clearTimeout(relogio); if (ocupado) pedido = true; else relogio = setTimeout(fazer, ms); }, ir: k => rolar(folhaDe(k)), tipo: () => tipo, mirar: k => { mira = k; irAinda = true; } };
}
const htmlPrevia = `<section class="lay-prev" aria-label="Prévia das folhas"><div class="lay-barra"><label>Prévia com <select aria-label="Laudo usado na prévia"><option value="">laudo de exemplo</option></select></label><span class="lay-msg" role="status"></span></div><div class="lay-fs"></div></section>`;

// ---------- telas ----------
export function telaLayout(C, id) {
  if (!id) return telaLista(C);
  const m = LAY.acharModelo(id);
  if (!m) { location.replace('#/empresa/layout'); return undefined; }
  return telaModelo(C, m);
}
const ehPadrao = (m, E) => LAY.padraoDaEmpresa(E).id === m.id;

function telaLista(C) {
  const { app, $, esc, topo, modal, confirmar, toast } = C, E = cfg.ler(), pode = mudaEmpresa('layouts'), dono = mudaEmpresa('layoutPadrao'), re = () => { const y = scrollY; telaLista(C); scrollTo(0, y); };
  const cartao = m => {
    const pr = LAY.ehPronto(m.id), pad = ehPadrao(m, E), dif = pr ? [] : diferencas(m);
    return `<div class="cartao lay-m ${pad ? 'pad-emp' : ''}"><a class="lay-t" href="#/empresa/layout/${m.id}">${LAY.iconeCapa(m.capa || 'fmm')}<span><b>${esc(m.nome)}</b>
      <small>${esc(pr ? m.d : dif.length ? dif.slice(0, 3).join(' · ') + (dif.length > 3 ? ` · e mais ${dif.length - 3}` : '') : `Ainda igual ao ${LAY.PRONTOS[0].nome}`)}</small>${pad ? '<em class="sigla">padrão da empresa</em>' : ''}</span></a>
      <div class="pav-b"><a class="btn sec mini-btn" href="#/empresa/layout/${m.id}">${pr || !pode ? 'Ver as folhas' : 'Ajustar'}</a>${pode ? `<button class="btn sec mini-btn" data-copia="${m.id}">${pr ? 'Copiar e ajustar' : 'Duplicar'}</button>` : ''}${pad || !dono ? '' : `<button class="btn link" data-pad="${m.id}">Usar como padrão</button>`}${pr || !pode || (pad && !dono) ? '' : `<button class="btn link" data-exc="${m.id}">Excluir</button>`}</div></div>`;
  };
  app.innerHTML = `${topo('Layout do laudo', '#/empresa')}
  <main class="pad">
    <p class="mini">O layout é a aparência do PDF: capa, letra, margens, cabeçalho, fichas e fotos. Trocar o layout não muda o conteúdo do laudo nem os PDFs já gerados.</p>
    <h2>Modelos</h2>
    <p class="mini">O <b>padrão da empresa</b> vale para todos os laudos. Para usar outro modelo em um laudo só, escolha na tela "Para emitir" dele. Os modelos prontos não mudam: copie um para ajustar. As cores ficam em <a class="t" href="#/empresa/dados">Dados, logo e cores</a>.</p>
    <div class="lay-grade">${LAY.modelos(E).map(cartao).join('')}</div>
    <h2>Grades de fotos <small>${E.grades?.length || 0}</small></h2>
    <p class="mini">A grade diz quantas fotos ficam em cada linha e com que altura. As suas aparecem junto com as prontas em "Arranjo das fotos no PDF", nas fichas, nas fotos gerais e nos capítulos do parecer.</p>
    <div class="lista">${LAY.gradesDaEmpresa(E).map(g => `<button class="cartao lay-g" data-gr="${g.k}">${LAY.iconeGrade(g)}<span><b>${esc(g.t)}</b><small>${esc(descGrade(g.lin))}</small></span><em>›</em></button>`).join('')}</div>
    ${pode ? '<button class="btn sec" id="gnova">+ Nova grade de fotos</button>' : '<p class="aviso neutro">Só quem tem a função "Modelos e equipamentos" muda os modelos e as grades da empresa.</p>'}
    <a class="btn prim grande" href="#/empresa">Concluir ›</a>
  </main>`;
  app.querySelectorAll('[data-copia]').forEach(b => { b.onclick = () => { const o = LAY.acharModelo(b.dataset.copia), n = LAY.copiar(o, LAY.nomeLivre(LAY.ehPronto(o.id) ? 'Meu layout' : `${o.nome} (cópia)`)); location.hash = `#/empresa/layout/${n.id}`; }; });
  app.querySelectorAll('[data-pad]').forEach(b => { b.onclick = () => { E.layoutPadrao = b.dataset.pad; cfg.salvar(E); re(); toast('Vale para todos os laudos que não têm outro modelo escolhido.'); }; });
  app.querySelectorAll('[data-exc]').forEach(b => { b.onclick = () => { const m = LAY.acharModelo(b.dataset.exc); confirmar(`Excluir o modelo "${m.nome}"? Os laudos que usam este modelo passam a sair no padrão da empresa. Os PDFs já gerados não mudam.`, 'Excluir', () => { E.layouts = E.layouts.filter(x => x.id !== m.id); if (E.layoutPadrao === m.id) E.layoutPadrao = 'fmm'; cfg.salvar(E); re(); }); }; });
  app.querySelectorAll('[data-gr]').forEach(b => { b.onclick = seMuda(C, 'grades', () => editarGrade(C, b.dataset.gr, re)); });
  if ($('#gnova')) $('#gnova').onclick = () => editarGrade(C, null, re);
}

function telaModelo(C, m) {
  const { app, $, esc, topo, modal, confirmar, toast } = C, E = cfg.ler(), pode = mudaEmpresa('layouts'), pronto = LAY.ehPronto(m.id) || !pode;   // quem não muda os modelos só vê as folhas
  let aberto = '', prev = null; const L = () => LAY.completo(m);
  const guardar = () => { cfg.salvar(E); const s = $('#salvo'); if (s) s.textContent = 'salvo ✓'; prev.pedir(); };
  const chip = (c, [v, t]) => { const on = c.varios ? L()[c.k].includes(v) : L()[c.k] === v; return `<button type="button" class="chip ${on ? 'on' : ''}" data-k="${c.k}" data-v="${v}" aria-pressed="${on}">${t}</button>`; };
  const campo = c => {
    if (c.se && !c.se(L())) return '';
    if (c.secoes) return `<div class="fld"><span class="rot">${c.t}</span><p class="mini">Textos da empresa que entram em todos os laudos deste modelo: garantia do serviço, política de arquivo, condições de uso do laudo…</p>${(m.secoes || []).map((s, i) => `<button type="button" class="cartao fino lay-s" data-sec="${i}"><b>${esc(s.tit || 'Sem título')}</b><span>${s.onde === 'ini' ? 'Depois da apresentação' : 'Antes do encerramento'} · ${s.tipos?.length ? s.tipos.map(t => NOME_CURTO[t]).join(', ') : 'todos os laudos'}</span></button>`).join('')}<button type="button" class="btn sec" id="secnova">+ Novo texto</button></div>`;
    if (c.chave) return `<div class="chaves"><label class="chave"><span><b>${c.t}</b>${c.d ? `<small>${c.d}</small>` : ''}</span><input type="checkbox" role="switch" data-c="${c.k}" ${L()[c.k] ? 'checked' : ''}><i></i></label></div>`;
    const ic = { capa: LAY.iconeCapa, ficha: LAY.iconeFicha }[c.icone];
    return `<div class="fld"><span class="rot">${c.t}</span>${ic ? `<div class="ics">${c.ops.map(([v, t]) => `<button type="button" class="ic ${L()[c.k] === v ? 'on' : ''}" data-k="${c.k}" data-v="${v}" aria-pressed="${L()[c.k] === v}">${ic(v)}<span>${t}</span></button>`).join('')}</div>` : `<div class="chips">${c.ops.map(o => chip(c, o)).join('')}</div>`}${c.aj ? `<p class="mini">${c.aj}</p>` : ''}</div>`;
  };
  const resumo = g => esc(diferencas(m, [g]).join(' · ') || g.d);
  app.innerHTML = `${topo(pronto ? m.nome : 'Ajustar o layout', '#/empresa/layout')}
  <main class="lay">${htmlPrevia}
    <section class="lay-ctrl form">${pronto ? `<div class="cartao"><b>${esc(m.nome)}</b>${m.d ? `<span>${esc(m.d)}</span>` : ''}</div>
      ${pode ? `<p class="mini">Este modelo vem pronto no app e não muda. Para ajustar capa, letra, margens ou fotos, faça uma cópia.</p>
      <button class="btn prim" id="copiar">Copiar e ajustar</button>` : '<p class="aviso neutro">Só quem tem a função "Modelos e equipamentos" muda os modelos da empresa.</p>'}` : `<label class="fld">Nome do modelo<input id="nome" value="${esc(m.nome)}" maxlength="40"></label>
      <div class="tec-secs">${LAY.GRUPOS.map(g => `<details class="tec-sec" data-g="${g.k}"><summary><span><b>${g.t}</b><small>${resumo(g)}</small></span><em>›</em></summary><div class="form"></div></details>`).join('')}</div>`}
      <div id="pad"></div>
      ${pronto ? '' : '<button class="btn link" id="voltar">Voltar às opções do ${LAY.PRONTOS[0].nome}</button>'}
      <a class="btn ${pronto ? 'sec' : 'prim'} grande" href="#/empresa/layout">${pronto ? 'Voltar aos modelos' : 'Concluir ›'}</a>
    </section></main>`;
  const pintarPad = () => { $('#pad').innerHTML = ehPadrao(m, E) ? '<p class="mini">✓ É o <b>padrão da empresa</b>: vale para todos os laudos que não têm outro modelo escolhido.</p>' : !mudaEmpresa('layoutPadrao') ? '' : '<button class="btn sec" id="usar">Usar como padrão da empresa</button>'; const b = $('#usar'); if (b) b.onclick = () => { E.layoutPadrao = m.id; cfg.salvar(E); pintarPad(); toast('Este modelo agora é o padrão da empresa.'); }; };
  pintarPad();
  prev = criarPrevia(C, app.querySelector('.lay-prev'), L, () => LAY.GRUPOS.find(g => g.k === aberto)?.folha || 'capa');
  if (pronto) { if ($('#copiar')) $('#copiar').onclick = () => { const n = LAY.copiar(m, LAY.nomeLivre('Meu layout')); location.replace(`#/empresa/layout/${n.id}`); }; return; }

  $('#nome').oninput = e => { m.nome = e.target.value.trim() || 'Sem nome'; cfg.salvar(E); $('#salvo').textContent = 'salvo ✓'; };
  $('#voltar').onclick = () => confirmar(`Voltar todas as opções deste modelo para as do ${LAY.PRONTOS[0].nome}? O nome e os textos próprios continuam.`, 'Voltar', () => { Object.keys(LAY.PADRAO).forEach(k => { if (k !== 'secoes') delete m[k]; }); guardar(); app.querySelectorAll('.tec-sec').forEach(pintar); });
  function pintar(d) {
    const g = LAY.GRUPOS.find(x => x.k === d.dataset.g), corpo = d.querySelector('.form'); d.querySelector('small').innerHTML = resumo(g);
    if (!d.open) { corpo.innerHTML = ''; return; }
    corpo.innerHTML = g.campos.map(campo).join('');
    corpo.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => {
      const c = g.campos.find(x => x.k === b.dataset.k), v = b.dataset.v;
      if (c.varios) { const s = new Set(L()[c.k]); if (s.has(v)) s.delete(v); else s.add(v); m[c.k] = c.ops.map(o => o[0]).filter(x => s.has(x)); } else m[c.k] = v;
      guardar(); pintar(d); corpo.querySelector(`[data-k="${c.k}"][data-v="${v}"]`)?.focus({ preventScroll: true });
    }; });
    corpo.querySelectorAll('[data-c]').forEach(x => { x.onchange = () => { m[x.dataset.c] = x.checked; guardar(); pintar(d); corpo.querySelector(`[data-c="${x.dataset.c}"]`)?.focus({ preventScroll: true }); }; });
    // depois de mudar um texto, a prévia vai até a folha dele
    const mudou = s => { const k = s && LAY.secoesDe(L(), prev.tipo(), s.onde).findIndex(x => x.id === s.id); if (k >= 0) prev.mirar(`${s.onde === 'ini' ? 'pi' : 'px'}${k}`); else if (s) toast('Guardado. Não aparece nesta prévia porque vale para outro tipo de laudo.', 4200); guardar(); pintar(d); };
    corpo.querySelectorAll('[data-sec]').forEach(b => { b.onclick = () => editarTexto(C, m, +b.dataset.sec, mudou); });
    const nv = corpo.querySelector('#secnova'); if (nv) nv.onclick = () => editarTexto(C, m, -1, mudou);
  }
  app.querySelectorAll('.tec-sec').forEach(d => { d.ontoggle = () => {
    if (d.open) { aberto = d.dataset.g; app.querySelectorAll('.tec-sec[open]').forEach(x => { if (x !== d) x.open = false; }); pintar(d); prev.ir(LAY.GRUPOS.find(g => g.k === aberto).folha); } else { if (aberto === d.dataset.g) aberto = ''; pintar(d); }
  }; });
}

// ---------- texto próprio (garantia, política de arquivo…) ----------
function editarTexto(C, m, i, depois) {
  const { modal, toast, esc } = C, s = i >= 0 ? structuredClone(m.secoes[i]) : { id: `sec-${Date.now().toString(36)}`, tit: '', txt: '', onde: 'fim', tipos: [] };
  const j = modal(`<h2>${i >= 0 ? 'Texto próprio' : 'Novo texto próprio'}</h2><div class="form">
    <label class="fld">Título do item<input id="st" value="${esc(s.tit)}" maxlength="70" placeholder="ex.: Guarda dos arquivos"></label>
    <label class="fld">Texto<textarea id="sx" rows="6" placeholder="Escreva como deve sair no laudo. Linha em branco separa os parágrafos; linha que começa com - vira lista.">${esc(s.txt)}</textarea></label>
    <div class="fld"><span class="rot">Inserir um dado do laudo no texto</span><div class="chips">${LAY.CAMPOS_TXT.map(([k, t]) => `<button type="button" class="chip" data-ins="${k}">${t}</button>`).join('')}</div></div>
    <div class="fld"><span class="rot">Onde entra</span><div class="chips"><button type="button" class="chip" data-on="ini">Depois da apresentação</button><button type="button" class="chip" data-on="fim">Antes do encerramento</button></div></div>
    <div class="fld"><span class="rot">Em quais laudos</span><div class="chips"><button type="button" class="chip" data-tp="">Todos</button>${LAUDOS.map(t => `<button type="button" class="chip" data-tp="${t.id}">${NOME_CURTO[t.id]}</button>`).join('')}</div></div></div>`,
  [{ t: 'Cancelar', f: () => {} }, ...(i >= 0 ? [{ t: 'Excluir', perigo: true, f: () => { m.secoes = m.secoes.filter((_, k) => k !== i); depois(); } }] : []), { t: 'Salvar', prim: true, f: () => {} }]);
  const q = x => j.querySelector(x), pinta = () => { j.querySelectorAll('[data-on]').forEach(b => b.classList.toggle('on', b.dataset.on === s.onde)); j.querySelectorAll('[data-tp]').forEach(b => b.classList.toggle('on', b.dataset.tp ? s.tipos.includes(b.dataset.tp) : !s.tipos.length)); };
  j.onclick = null; pinta();   // tocar fora não fecha: evita perder o texto digitado
  j.querySelectorAll('[data-on]').forEach(b => { b.onclick = () => { s.onde = b.dataset.on; pinta(); }; });
  j.querySelectorAll('[data-tp]').forEach(b => { b.onclick = () => { const t = b.dataset.tp; s.tipos = !t ? [] : s.tipos.includes(t) ? s.tipos.filter(x => x !== t) : [...s.tipos, t]; if (s.tipos.length === LAUDOS.length) s.tipos = []; pinta(); }; });
  j.querySelectorAll('[data-ins]').forEach(b => { b.onclick = () => { const a = q('#sx'), p = a.selectionStart ?? a.value.length, f = a.selectionEnd ?? p, t = `{${b.dataset.ins}}`; a.value = a.value.slice(0, p) + t + a.value.slice(f); a.focus(); a.setSelectionRange(p + t.length, p + t.length); }; });
  q('.mbot .prim').onclick = () => {
    s.tit = q('#st').value.trim(); s.txt = q('#sx').value.trim();
    if (!s.tit || !s.txt) { toast('Preencha o título e o texto.'); return; }
    m.secoes = [...(m.secoes || [])]; if (i >= 0) m.secoes[i] = s; else m.secoes.push(s); j.remove(); depois(s);
  };
}

// ---------- grade de fotos da empresa ----------
const descGrade = lin => lin.map(([n, h]) => `${n} foto${n > 1 ? 's' : ''} de ${h} mm`).join(' + ');
const UTIL = [174, 236];   // largura e altura úteis da folha, em mm, com as margens normais
function editarGrade(C, id, depois) {
  const { modal, toast, esc, confirmar } = C, E = cfg.ler(), g0 = (E.grades || []).find(g => g.id === id), lin = structuredClone(g0?.lin || [[1, 92, 0.72], [2, 56]]);
  const j = modal(`<h2>${g0 ? 'Grade de fotos' : 'Nova grade de fotos'}</h2><div class="form"><label class="fld">Nome<input id="gn" value="${esc(g0?.nome || '')}" maxlength="24" placeholder="ex.: Duas grandes"></label><div class="g-ed"><div id="gl"></div><div id="gp"></div></div></div>`,
    [{ t: 'Cancelar', f: () => {} }, ...(g0 ? [{ t: 'Excluir', perigo: true, f: () => confirmar(`Excluir a grade "${g0.nome}"? As fichas que usam esta grade voltam ao arranjo automático.`, 'Excluir', () => { E.grades = E.grades.filter(x => x !== g0); cfg.salvar(E); depois(); }) }] : []), { t: 'Salvar', prim: true, f: () => {} }]);
  const q = x => j.querySelector(x); j.onclick = null;
  const ver = () => {
    const G = 4, tot = lin.reduce((s, l) => s + l[1] + 7, 0), W = 210, H = 297, x0 = 18; let y = 31, r = '';
    for (const [n, h, fr = 1] of lin) { const wt = UTIL[0] * fr, w = (wt - G * (n - 1)) / n; for (let k = 0; k < n; k++) r += `<rect x="${x0 + (UTIL[0] - wt) / 2 + k * (w + G)}" y="${y}" width="${w}" height="${h}" fill="#a58f7e"/><rect x="${x0 + (UTIL[0] - wt) / 2 + k * (w + G)}" y="${y + h + 1.8}" width="${w * .5}" height="2" fill="#cdbfb1"/>`; y += h + 7; }
    q('#gp').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Desenho da grade na folha"><rect width="${W}" height="${H}" fill="#fff" stroke="#cdbfb1" stroke-width="1.4"/><rect x="18" y="10" width="60" height="3" fill="#cdbfb1"/>${r}</svg><small>${tot > UTIL[1] ? '<b class="t">Passa de uma folha</b>: as linhas de baixo vão para a folha seguinte.' : `Ocupa ${Math.round(tot / UTIL[1] * 100)}% da folha.`} Com mais fotos, a grade se repete.</small>`;
  };
  const pinta = () => {
    q('#gl').innerHTML = `${lin.map(([n, h, fr], i) => `<div class="g-lin"><span class="rot"><b>Linha ${i + 1}</b>${lin.length > 1 ? `<button type="button" class="cat-x" data-gx="${i}" aria-label="Remover a linha ${i + 1}">×</button>` : ''}</span>
      <div class="chips">${[1, 2, 3, 4].map(k => `<button type="button" class="chip ${n === k ? 'on' : ''}" data-gq="${i}" data-v="${k}">${k} foto${k > 1 ? 's' : ''}</button>`).join('')}</div>
      ${n === 1 ? `<div class="chips">${[[0.5, 'Meia largura'], [0.72, 'Quase toda'], [1, 'Largura toda']].map(([k, t]) => `<button type="button" class="chip ${(fr || 1) === k ? 'on' : ''}" data-gf="${i}" data-v="${k}">${t}</button>`).join('')}</div>` : ''}
      <label class="g-alt">Altura <input type="range" min="25" max="200" step="1" value="${h}" data-gh="${i}"><output>${h} mm</output></label></div>`).join('')}${lin.length < 5 ? '<button type="button" class="btn sec mini-btn" id="gmais">+ Linha de fotos</button>' : ''}`;
    j.querySelectorAll('[data-gq]').forEach(b => { b.onclick = () => { const l = lin[b.dataset.gq], n = +b.dataset.v; if (l[0] !== n) { l[0] = n; l[1] = { 1: 92, 2: 58, 3: 41, 4: 31 }[n]; l.length = 2; if (n === 1) l.push(0.72); } pinta(); }; });
    j.querySelectorAll('[data-gf]').forEach(b => { b.onclick = () => { lin[b.dataset.gf][2] = +b.dataset.v; pinta(); }; });
    j.querySelectorAll('[data-gx]').forEach(b => { b.onclick = () => { lin.splice(+b.dataset.gx, 1); pinta(); }; });
    j.querySelectorAll('[data-gh]').forEach(r => { r.oninput = () => { lin[r.dataset.gh][1] = +r.value; r.nextElementSibling.textContent = `${r.value} mm`; ver(); }; });
    const a = q('#gmais'); if (a) a.onclick = () => { lin.push([2, 58]); pinta(); };
    ver();
  };
  pinta();
  q('.mbot .prim').onclick = () => {
    const nome = q('#gn').value.trim() || descGrade(lin).replace(/ de \d+ mm/g, '').slice(0, 24); E.grades = [...(E.grades || [])];
    if (g0) Object.assign(E.grades.find(x => x.id === id), { nome, lin }); else E.grades.push({ id: `gr-${Date.now().toString(36)}`, nome, lin });
    cfg.salvar(E); j.remove(); toast('Grade guardada.'); depois();
  };
}
// "Arranjo das fotos no PDF": mostra o arranjo atual e abre a lista, com o desenho de cada grade
const resumoGrade = g => `${LAY.iconeGrade(g)}<span><b>Arranjo das fotos no PDF</b><small>${g.t.replace(/[&<>"]/g, '')}${g.k === 'auto' ? ': o app decide pela quantidade' : ''}</small></span>`;
export function escolherGrade(atual, ajuda) {
  const E = cfg.ler(), g0 = LAY.acharGrade(atual, E);
  return `<details class="lay-esc"><summary><div>${resumoGrade(g0)}</div>${ajuda}<em>›</em></summary><div class="ics grades">${LAY.grades(E).map(g => `<button type="button" class="ic ${g.k === g0.k ? 'on' : ''}" data-lay="${g.k}" aria-pressed="${g.k === g0.k}">${LAY.iconeGrade(g)}<span>${g.t.replace(/[&<>"]/g, '')}</span></button>`).join('')}</div></details>`;
}
export function ligarGrade(C, aplicar) {
  const bs = [...C.app.querySelectorAll('[data-lay]')];
  bs.forEach(b => { b.onclick = () => { aplicar(b.dataset.lay); bs.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); b.closest('details').querySelector('summary>div').innerHTML = resumoGrade(LAY.acharGrade(b.dataset.lay)); }; });
}

// ---------- em "Para emitir": modelo e foto da capa deste laudo ----------
const candidatas = v => { const vistos = new Set(); return [...(v.fotosImovel || []).map(f => [f.id, fotoLaudo(f), f.leg]), ...(v.fotosObra || []).map(f => [f.id, fotoLaudo(f), f.leg || 'Obra vizinha']), ...fotosCaps(v).map(f => [f.id, fotoLaudo(f), f.leg]), ...(v.ambientes || []).flatMap(a => fotosGerais(a).map(f => [f.id, fotoLaudo(f), f.leg ? `${a.nome}: ${f.leg}` : a.nome]))].filter(([id]) => !vistos.has(id) && vistos.add(id)); };
const capaDe = v => { const l = candidatas(v); return l.find(c => c[0] === v.fotoCapa) || l[0] || null; };
export function cartaoLaudo(C) {
  const { esc } = C, v = C.v(), E = cfg.ler(), m = (v.layoutId && LAY.acharModelo(v.layoutId, E)) || LAY.padraoDaEmpresa(E), c = usaFoto(LAY.completo(m)) ? capaDe(v) : null;
  return `<div class="pends lay-l"><button class="pend" id="lmodelo">${LAY.iconeCapa(m.capa || 'fmm')}<span><b>Layout do ${palavra(v)}</b><small>${esc(m.nome)}${v.layoutId && LAY.acharModelo(v.layoutId, E) ? ` · só neste ${palavra(v)}` : LAY.ehCurto(v) ? ' · sem apresentação, sumário nem legenda' : ' · padrão da empresa'}</small></span><em>›</em></button>
    ${usaFoto(LAY.completo(m)) ? `<button class="pend" id="lcapa">${c ? `<img data-fcapa="${c[1]}" alt="">` : ''}<span><b>Foto da capa</b><small>${c ? `${esc(c[2] || 'Foto do imóvel')}${v.fotoCapa && c[0] === v.fotoCapa ? '' : ' · escolhida pelo app'}` : 'Sem foto geral: a capa sai no modelo de título grande'}</small></span><em>›</em></button>` : ''}</div>`;
}
export function ligarCartaoLaudo(C, refazer) {
  const { $, esc, modal, salvar, urlFoto, app } = C, v = C.v(), E = cfg.ler();
  app.querySelectorAll('[data-fcapa]').forEach(i => urlFoto(i.dataset.fcapa).then(u => { i.src = u; }));
  $('#lmodelo').onclick = () => {
    const pad = LAY.padraoDaEmpresa(E), atual = LAY.acharModelo(v.layoutId, E)?.id || '';
    const j = modal(`<h2>Layout deste ${palavra(v)}</h2><p class="mini">Muda só a aparência do PDF deste ${palavra(v)}. O conteúdo é o mesmo.</p><div class="lay-op">${[{ id: '', nome: 'Padrão da empresa', d: LAY.ehCurto(v) ? `${pad.nome}, com menos folhas: sem apresentação, sumário nem legenda` : pad.nome, capa: pad.capa }, ...LAY.modelos(E)].map(m => `<button class="lay-o ${m.id === atual ? 'on' : ''}" data-lm="${m.id}">${LAY.iconeCapa(m.capa || 'fmm')}<span><b>${esc(m.nome)}</b><small>${esc(m.d || diferencas(m).slice(0, 2).join(' · '))}</small></span></button>`).join('')}</div>`, [{ t: 'Fechar', f: () => {} }, { t: 'Ajustar os modelos', f: () => { location.hash = '#/empresa/layout'; } }]);
    j.querySelectorAll('[data-lm]').forEach(b => { b.onclick = () => { if (b.dataset.lm) v.layoutId = b.dataset.lm; else delete v.layoutId; salvar(); j.remove(); refazer(); }; });
  };
  const bc = $('#lcapa'); if (!bc) return;
  bc.onclick = () => {
    const l = candidatas(v), at = l.find(c => c[0] === v.fotoCapa)?.[0] || '';
    const j = modal(l.length ? `<h2>Foto da capa</h2><p class="mini">Prefira a fachada, deitada e sem pessoas nem placas de carro.</p><div class="lay-fcs">${l.map(([id, vis, leg]) => `<button class="${id === at ? 'on' : ''}" data-fc="${id}"><img data-fv="${vis}" alt=""><span>${esc(leg || 'Sem legenda')}</span></button>`).join('')}</div>` : `<h2>Foto da capa</h2><p>Este ${palavra(v)} ainda não tem foto geral. Inclua uma foto da fachada para ela aparecer na capa.</p>`,
      [{ t: 'Fechar', f: () => {} }, ...(l.length && at ? [{ t: 'Deixar o app escolher', f: () => { delete v.fotoCapa; salvar(); refazer(); } }] : []), ...(l.length ? [] : [{ t: 'Incluir fotos', prim: true, f: () => { location.hash = `#/v/${v.id}/fotos`; } }])]);
    j.querySelectorAll('[data-fv]').forEach(i => urlFoto(i.dataset.fv).then(u => { i.src = u; }));
    j.querySelectorAll('[data-fc]').forEach(b => { b.onclick = () => { v.fotoCapa = b.dataset.fc; salvar(); j.remove(); refazer(); }; });
  };
}
