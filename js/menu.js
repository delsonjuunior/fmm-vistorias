// Menu principal: gaveta no celular, coluna fixa nas telas largas. Um botão ao lado do logo abre a gaveta.
import { guardarVoltar } from './seguro.js';
import { daGestao, ehGeral, online } from './acesso.js';

const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LUPA = ic('<circle cx="10.5" cy="10.5" r="6.500"/><path d="M15.500 15.500 21 21"/>');
const AREAS = [
  { k: 'busca', t: 'Procurar em tudo', h: '#/busca', ic: LUPA },
  { k: 'dia', t: 'Meu dia', h: '#/dia', ic: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>') },
  { k: 'laudos', t: 'Laudos e vistorias', h: '#/', ic: ic('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>') },
  { k: 'clientes', t: 'Clientes', h: '#/clientes', ic: ic('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.9c2 .7 3.2 2.4 3.5 5.1"/>') },
  { k: 'gestao', t: 'Gestão', h: '#/gestao', ic: ic('<path d="M4 20V10M10 20V4M16 20v-7M21.500 20H2.500"/>'), sub: [['#/gestao', 'Painel da empresa'], ['#/gestao/servicos', 'Serviços'], ['#/gestao/assessoria', 'Assessoria condominial'], ['#/gestao/agenda', 'Agenda'], ['#/gestao/financeiro', 'Financeiro'], ['#/gestao/investimentos', 'Investimentos'], ['#/gestao/situacao', 'Caixa e decisões'], ['#/gestao/precos', 'Preços e propostas']] },
  { k: 'empresa', t: 'Empresa', h: '#/empresa', ic: ic('<path d="M4 21V6l8-3v18M12 9l8 2.5V21M2.5 21h19M7 9h2M7 13h2M7 17h2M15 14h2M15 17.5h2"/>'), sub: [['#/empresa/dados', 'Dados, logo e apresentação'], ['#/empresa/equipe', 'Equipe e assinaturas'], ['#/conta', 'Login e conta online', () => !online()], ['#/empresa/equipamentos', 'Equipamentos'], ['#/empresa/layout', 'Layout do laudo'], ['#/empresa/modelos', 'Modelos de ficha'], ['#/empresa/normas', 'Normas citadas'], ['#/empresa/ia', 'Inteligência artificial']] },
  { k: 'usuarios', t: 'Usuários', h: '#/usuarios', se: () => online() && daGestao(), ic: ic('<circle cx="9.500" cy="8" r="3.500"/><path d="M3 20c.6-3.600 3.200-5.500 6.500-5.500 1.300 0 2.500.3 3.500.850M15 18l2.200 2.200 4.300-4.700"/>') },
  { k: 'empresas', t: 'Empresas clientes', h: '#/empresas', se: ehGeral, ic: ic('<path d="M3 21V8l7-3v16M10 10h11v11M2 21h20M6 10.500v0M6 14v0M6 17.500v0M14 13.500h3M14 17h3"/>') },
  { k: 'copia', t: 'Cópia de segurança', h: '#/copia', ic: ic('<path d="M12 3v11M8 10.5l4 4 4-4M4 15v5h16v-5"/>') },
  { k: 'tutoriais', t: 'Tutoriais', h: '#/tutoriais', ic: ic('<circle cx="12" cy="12" r="9"/><path d="M9.300 9.400a2.750 2.750 0 1 1 4 2.450c-.850.450-1.300 1-1.300 1.900M12 16.900v.1"/>') },
  { k: 'aparelho', t: 'Este aparelho', h: '#/aparelho', ic: ic('<rect x="6.5" y="2.500" width="11" height="19" rx="2.2"/><path d="M10 18.300h4M9.500 10.500l1.800 1.800 3.400-3.600"/>') },
];
const areaDe = h => { const p = h.replace(/^#\/?/, '').split('/')[0]; return p === 'clientes' || p === 'c' ? 'clientes' : p === 'gestao' || p === 's' || p === 'a' ? 'gestao' : p === 'conta' ? (online() ? 'conta' : 'empresa') : p === 'mudar' ? 'copia' : ['empresa', 'usuarios', 'empresas', 'copia', 'aparelho', 'busca', 'dia', 'tutoriais'].includes(p) ? p : 'laudos'; };

let nav = null, soltar = null, quem = null;
const aberta = () => document.body.classList.contains('menu-on');
export function abrirMenu() {
  if (!nav || aberta()) return; quem = document.activeElement;
  document.body.classList.add('menu-on');
  soltar = guardarVoltar(() => fecharMenu()); nav.querySelector('a.on, a')?.focus({ preventScroll: true });
}
export function fecharMenu() { if (!aberta()) return; document.body.classList.remove('menu-on'); soltar?.(); soltar = null; quem?.isConnected && quem.focus?.({ preventScroll: true }); }
export const botaoMenu = () => '<button class="menu-bt" type="button" data-menu aria-label="Abrir o menu" aria-controls="menu"><img src="assets/fmm-logo-simbolo-terracota.svg" class="logo" alt=""><i></i></button>';
export const botaoBusca = () => `<a class="lupa" href="#/busca" aria-label="Procurar em tudo">${LUPA}</a>`;
// na busca de uma lista: leva o que já foi escrito ali para a busca única (telabusca.js)
export const linkTudo = '<a class="btn link" href="#/busca" data-levar>Procurar isto em tudo ›</a>';

// com a conta, aparecem as áreas de quem cuida dos acessos. É feito de novo quando muda o que a pessoa pode abrir (telaonline.js)
export function pintarAreas() {
  if (!nav) return; nav.querySelector('ul').innerHTML = AREAS.filter(a => !a.se || a.se()).map(a => `<li><a href="${a.h}" data-area="${a.k}">${a.ic}<span>${a.t}</span></a>${a.sub ? `<ul>${a.sub.filter(x => !x[2] || x[2]()).map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul>` : ''}</li>`).join(''); marcarMenu();
}
export function montarMenu(rodape) {
  nav = document.createElement('nav'); nav.id = 'menu'; nav.setAttribute('aria-label', 'Menu principal');
  nav.innerHTML = `<div class="menu-t"><img src="assets/fmm-logo-simbolo-terracota.svg" alt=""><b>FMM Engenharia</b><button type="button" data-menux aria-label="Fechar o menu">×</button></div>
    <ul></ul><a class="menu-c" href="#/conta" hidden></a><p>${rodape}</p>`;
  const fundo = document.createElement('div'); fundo.className = 'menu-f'; document.body.append(fundo, nav); pintarAreas();
  fundo.onclick = fecharMenu; nav.querySelector('[data-menux]').onclick = fecharMenu;
  nav.addEventListener('click', e => { const a = e.target.closest('a'); if (a && aberta()) { if (a.getAttribute('href') === (location.hash || '#/')) e.preventDefault(); fecharMenu(); } });
  document.addEventListener('click', e => { if (e.target.closest?.('[data-menu]')) abrirMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenu(); });
}
// marca a área e a página abertas
export function marcarMenu(h = location.hash || '#/') {
  if (!nav) return; const k = areaDe(h); if (/^#\/s\/|^#\/gestao\/novo/.test(h)) h = '#/gestao/servicos'; else if (/^#\/a\//.test(h)) h = '#/gestao/assessoria';
  nav.querySelectorAll('[data-area]').forEach(a => { const on = a.dataset.area === k; a.classList.toggle('on', on); a.parentElement.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  nav.querySelector('.menu-c').classList.toggle('on', k === 'conta'); const subs = [...nav.querySelectorAll('li li a')], alvo = subs.filter(a => h === a.getAttribute('href') || h.startsWith(`${a.getAttribute('href')}/`)).sort((a, b) => b.getAttribute('href').length - a.getAttribute('href').length)[0];
  subs.forEach(a => a.classList.toggle('on', a === alvo));
}
