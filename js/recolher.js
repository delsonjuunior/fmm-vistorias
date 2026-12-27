// Painel dos editores (marcação da foto e croqui) que recolhe nas telas pequenas e deixa o espaço para a foto ou o desenho.
// No celular ele começa recolhido. No tablet em pé começa aberto, e o app lembra quando a pessoa prefere recolher.
// Quem mostra ou esconde a barra é o app.css: em telas largas, o painel fica sempre aberto ao lado.
import { LS } from './espaco.js';

const CHAVE = 'fmm-painel';
export const celular = () => Math.min(innerWidth, innerHeight) < 600;
const lembrado = () => { try { return LS.getItem(CHAVE); } catch { return null; } };
const frase = t => t.match(/^.*?\.(?=\s+[A-ZÀ-Ú])/)?.[0] || t;   // só a primeira frase da dica cabe na barra

// mudar(f): quem chama f() para trocar o painel e acerta a foto ou o desenho no espaço novo. excluir(): apaga o que está selecionado
export function recolher(lado, { mudar = f => f(), excluir }) {
  const barra = document.createElement('div'); barra.className = 'an-rec';
  barra.innerHTML = '<button type="button" class="an-rb"><i class="am-cor" hidden></i><span><b></b><small></small></span></button><button type="button" class="an-rx" hidden>✕<span> Excluir</span></button>';
  lado.prepend(barra);
  const [b, x] = barra.children, cor = b.querySelector('i'), cel = celular();
  const fechado = () => lado.classList.contains('rec');
  const por = f => { lado.classList.toggle('rec', f); b.setAttribute('aria-expanded', String(!f)); lado.scrollTop = 0; };
  const trocar = f => { if (fechado() !== f) mudar(() => por(f)); };
  por(cel || lembrado() === '0');
  b.onclick = () => { const f = !fechado(); trocar(f); if (!cel) try { LS.setItem(CHAVE, f ? '0' : '1'); } catch { /* sem armazenamento: vale só para esta vez */ } };
  x.setAttribute('aria-label', 'Excluir o que está selecionado'); x.onclick = () => excluir();
  return {
    // o que está em uso agora: título, dica curta, cor e se há algo selecionado (mostra o Excluir)
    dizer(titulo, { dica = '', toda = false, tinta = '', sel = false } = {}) {
      b.querySelector('b').textContent = titulo; b.querySelector('small').textContent = toda ? dica : frase(dica);
      cor.hidden = !tinta; cor.style.background = tinta; x.hidden = !sel;
    },
    fechar: () => { if (cel) trocar(true); },   // no celular, quem escolheu uma peça no painel vai usar o desenho
    abrir: () => trocar(false),
  };
}
