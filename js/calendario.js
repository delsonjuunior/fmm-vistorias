// Calendário e relógio do app, para todos os campos de data e de hora.
// O calendário do aparelho fica preso ao campo que o abriu. Como muitas telas se refazem ao sair de um campo, ele perdia o campo e dava erro.
// Este abre em uma janela do app e, ao escolher, grava no campo igual que estiver na tela naquele momento.
import { anotar, achar } from './toque.js';
import { esc } from './campos.js';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const TIPOS = /^(date|time|month)$/, ICONE = 44, n2 = v => String(v).padStart(2, '0'), iso = d => `${d.getFullYear()}-${n2(d.getMonth() + 1)}-${n2(d.getDate())}`, dia = (a, m, d) => new Date(a, m, d, 12), maiusc = t => t.replace(/^./, c => c.toUpperCase());
let dedo = false, janela = null;
const alvoDe = e => { const t = e.target; return t?.localName === 'input' && TIPOS.test(t.type) && !t.disabled && !t.readOnly ? t : null; };
// com o dedo ou a caneta, o campo inteiro abre o calendário. Com o mouse, só o desenho do calendário: no resto do campo dá para digitar
const abreAqui = (t, e) => dedo || e.clientX > t.getBoundingClientRect().right - ICONE;

addEventListener('pointerdown', e => { dedo = e.pointerType !== 'mouse'; }, true);
// sem isto, o campo anterior perderia o cursor e a tela poderia se refazer antes de o toque chegar
addEventListener('mousedown', e => { const t = alvoDe(e); if (t && !e.button && abreAqui(t, e)) e.preventDefault(); }, true);
addEventListener('click', e => { const t = alvoDe(e); if (!t) return; if (abreAqui(t, e)) { e.preventDefault(); abrirCalendario(t); } }, true);
addEventListener('keydown', e => { const t = alvoDe(e); if (t && (e.key === 'F4' || e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); abrirCalendario(t); } }, true);

const rotulo = t => (t.getAttribute('aria-label') || t.closest('label')?.querySelector('span')?.textContent || '').trim().replace(/\s*\(.*\)$/, '');
export function abrirCalendario(t) {
  if (janela) return; const a = anotar(t, {}), tipo = t.type, val = t.value, min = t.min, max = t.max, obrig = t.required, nome = t.dataset.f || t.id, antes = document.activeElement;
  const d = janela = document.createElement('div'); d.className = 'modal cal'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  const fecha = () => { d.remove(); janela = null; document.removeEventListener('keydown', tecla, true); };
  const por = v => {
    fecha(); const e = t.isConnected ? t : achar(a); if (!e) return; if (e.value === v) return;
    e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const tecla = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecha(); } };
  const pode = v => !(min && v < min || max && v > max), hoje = iso(new Date()), cab = esc(rotulo(t) || (tipo === 'time' ? 'Horário' : 'Data'));
  const casca = (corpo, rod) => { d.innerHTML = `<div class="caixa"><h2>${cab}</h2>${corpo}<div class="cal-rod">${rod}</div></div>`; d.querySelector('[data-fecha]').onclick = fecha; const l = d.querySelector('[data-limpa]'); if (l) l.onclick = () => por(''); };
  const fim = `${val && !obrig ? '<button type="button" class="btn link" data-limpa>Limpar</button>' : ''}<button type="button" class="btn sec" data-fecha>Cancelar</button>`;
  const base = /^\d{4}-\d{2}/.test(val) ? val : min && hoje < min ? min : max && hoje > max ? max : hoje; let ano = +base.slice(0, 4), mes = +base.slice(5, 7) - 1;

  function meses(soMes) {
    casca(`<div class="cal-cab"><button type="button" data-a="-1" aria-label="Ano anterior">‹</button><label><select aria-label="Ano">${Array.from({ length: 141 }, (_, i) => ano - 100 + i).map(y => `<option ${y === ano ? 'selected' : ''}>${y}</option>`).join('')}</select></label><button type="button" data-a="1" aria-label="Próximo ano">›</button></div>
      <div class="cal-mes">${MESES.map((m, i) => `<button type="button" data-m="${i}" class="${i === mes && (soMes ? val.slice(0, 4) === String(ano) : true) ? 'on' : ''}">${maiusc(m.slice(0, 3))}</button>`).join('')}</div>`, fim);
    d.querySelector('select').onchange = e => { ano = +e.target.value; meses(soMes); }; d.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { ano += +b.dataset.a; meses(soMes); }; });
    d.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { mes = +b.dataset.m; if (soMes) por(`${ano}-${n2(mes + 1)}`); else dias(); }; });
  }
  function dias(foco) {
    const ini = dia(ano, mes, 1), q = ini.getDay(), tot = dia(ano, mes + 1, 0).getDate(), cels = [...Array(q).fill(null), ...Array.from({ length: tot }, (_, i) => iso(dia(ano, mes, i + 1)))];
    const atalhos = [['Hoje', 0], ['Amanhã', 1], ...(/validade/i.test(nome) ? [['15 dias', 15], ['30 dias', 30]] : [['Em 7 dias', 7]])].map(([r, n]) => { const x = new Date(); x.setHours(12); x.setDate(x.getDate() + n); return [r, iso(x)]; }).filter(([, v]) => pode(v));
    casca(`<div class="cal-cab"><button type="button" data-p="-1" aria-label="Mês anterior">‹</button><button type="button" class="cal-tit" data-meses aria-label="Escolher o mês e o ano">${maiusc(MESES[mes])} de ${ano} <i></i></button><button type="button" data-p="1" aria-label="Próximo mês">›</button></div>
      <div class="cal-dias">${SEM.map(s => `<em>${s}</em>`).join('')}${cels.map(v => (v ? `<button type="button" data-d="${v}" ${pode(v) ? '' : 'disabled'} class="${v === val ? 'on' : ''}${v === hoje ? ' cal-h' : ''}" aria-label="${+v.slice(8)} de ${MESES[mes]} de ${ano}"${v === val ? ' aria-pressed="true"' : ''}>${+v.slice(8)}</button>` : '<i></i>')).join('')}</div>
      <div class="cal-at">${atalhos.map(([r, v]) => `<button type="button" class="chip" data-d="${v}">${r}</button>`).join('')}</div>`, fim);
    d.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => por(b.dataset.d); }); d.querySelector('[data-meses]').onclick = () => meses(false);
    d.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const x = dia(ano, mes + +b.dataset.p, 1); ano = x.getFullYear(); mes = x.getMonth(); dias(); d.querySelector(`[data-p="${b.dataset.p}"]`).focus(); }; });
    const g = d.querySelector('.cal-dias'); g.onkeydown = e => {
      const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], c = e.target.dataset?.d; if (!n || !c) return; e.preventDefault(); const x = dia(+c.slice(0, 4), +c.slice(5, 7) - 1, +c.slice(8) + n); ano = x.getFullYear(); mes = x.getMonth(); dias(iso(x)); };
    if (foco) g.querySelector(`[data-d="${foco}"]`)?.focus();
  }
  function horas() {
    let [h, m] = /^\d\d:\d\d/.test(val) ? val.split(':').map(Number) : [null, null]; const ms = Array.from({ length: 12 }, (_, i) => i * 5); if (m !== null && m % 5) ms.push(m);
    const des = () => {
      casca(`<p class="cal-hr" role="status">${h === null ? '--' : n2(h)}:${m === null ? '--' : n2(m)}</p><div class="an-rot">Hora</div><div class="cal-hs">${Array.from({ length: 24 }, (_, i) => `<button type="button" data-h="${i}" class="${i === h ? 'on' : ''}">${n2(i)}</button>`).join('')}</div><div class="an-rot">Minutos</div><div class="cal-hs">${ms.map(i => `<button type="button" data-mi="${i}" class="${i === m ? 'on' : ''}">${n2(i)}</button>`).join('')}</div>`, `${fim}<button type="button" class="btn prim" data-ok ${h === null ? 'disabled' : ''}>Usar</button>`);
      d.querySelectorAll('[data-h]').forEach(b => { b.onclick = () => { h = +b.dataset.h; if (m === null) m = 0; des(); }; }); d.querySelectorAll('[data-mi]').forEach(b => { b.onclick = () => { m = +b.dataset.mi; des(); }; }); d.querySelector('[data-ok]').onclick = () => por(`${n2(h)}:${n2(m ?? 0)}`);
    }; des();
  }
  if (tipo === 'time') horas(); else if (tipo === 'month') meses(true); else dias();
  // primeiro a janela entra na tela e só depois o campo anterior perde o cursor: se a tela se refizer, é por baixo dela
  document.body.appendChild(d); d.onclick = e => { if (e.target === d) fecha(); }; document.addEventListener('keydown', tecla, true); if (antes && antes !== document.body) antes.blur();
  (d.querySelector('.on') || d.querySelector('.cal-h') || d.querySelector('button')).focus({ preventScroll: true });
}
addEventListener('hashchange', () => { if (janela) { janela.remove(); janela = null; } });
