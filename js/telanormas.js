// Tela "Normas citadas": a edição de cada norma que sai nos laudos. A empresa troca o ano ou o título aqui, sem esperar versão nova do app.
import * as cfg from './config.js';
import { CONFERIDO, NBR, OUTRAS, ajustarNormas, nomeNorma } from './normas.js';
import { mudaEmpresa, seMuda } from './acesso.js';

const semAc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const mesesDesde = d => (Date.now() - new Date(`${d}T12:00:00`)) / 2629800000;
export const usarNormas = () => ajustarNormas(cfg.ler().normas);
usarNormas();

export function telaNormas(C) {
  const { app, $, esc, topo, modal, toast, dataBR } = C, E = cfg.ler(), aj = E.normas || {};
  const conf = E.normasConf > CONFERIDO ? E.normasConf : CONFERIDO, velha = mesesDesde(conf) > 6;
  const nums = [...new Set([...Object.keys(NBR), ...Object.keys(aj)].map(Number))].sort((a, b) => a - b), nAj = Object.keys(aj).length;
  app.innerHTML = `${topo('Normas citadas', '#/empresa')}
  <main class="pad form">
    <p class="mini">É o ano e o título que saem no item "Normas e referências" dos laudos. Última conferência: <b class="t">${dataBR(conf)}</b>.</p>
    ${velha ? '<div class="aviso">A última conferência tem mais de seis meses. Veja no catálogo da ABNT se alguma norma mudou e troque o ano aqui.</div>' : ''}
    <p class="mini">Uma norma mudou? Toque nela e troque o ano. A troca vale para os próximos PDFs. Edição nova pode mudar também o critério: leia a norma antes de citar.</p>
    <input class="txt-in" type="search" id="nq" placeholder="Procurar por número ou assunto" aria-label="Procurar norma">
    <h2>Normas ABNT <small>${nums.length}${nAj ? ` · ${nAj} ${nAj === 1 ? 'trocada' : 'trocadas'} pela empresa` : ''}</small></h2>
    <div class="lista" id="nl">${nums.map(k => `<button class="cartao norma" data-nk="${k}"><span>${esc(nomeNorma(k))}</span>${aj[k] ? '<span class="mini t">trocada pela empresa</span>' : ''}</button>`).join('')}</div>
    <p class="vazio" id="nada" hidden>Nenhuma norma encontrada.</p>
    ${mudaEmpresa('normas') ? '<div class="linha2"><button class="btn sec" id="nmais">+ Outra norma ABNT</button><button class="btn sec" id="nconf">Conferi todas hoje</button></div>' : ''}
    <h2>Leis, NRs, ITs, IBAPE, DNIT e normas estrangeiras <small>${OUTRAS.length}</small></h2>
    <div class="lista" id="nl2">${OUTRAS.map(o => `<div class="cartao norma"><span>${esc(o[1])}</span></div>`).join('')}</div>
  </main>`;
  const grava = (k, v) => { const n = { ...aj }; if (v) n[k] = v; else delete n[k]; E.normas = n; cfg.salvar(E); usarNormas(); const y = scrollY; telaNormas(C); scrollTo(0, y); };
  const editar = k => {
    const [ano, t] = [aj[k]?.ano ?? NBR[k]?.[0] ?? '', aj[k]?.t || NBR[k]?.[1] || ''], novo = !k, m = modal(`<h2>${novo ? 'Outra norma ABNT' : `ABNT NBR ${k}`}</h2>
      ${novo ? '<label class="fld">Número<input id="nn" inputmode="numeric" placeholder="ex.: 15112"></label>' : ''}
      <label class="fld">Ano da edição<input id="na" value="${esc(ano)}" placeholder="ex.: 2027"></label>
      <label class="fld">Título curto<textarea id="nt" rows="2">${esc(t)}</textarea></label>
      ${NBR[k] ? `<p class="mini">No app: ${esc(NBR[k][0] || 'sem ano, porque as partes têm datas diferentes')} – ${esc(NBR[k][1])}</p>` : ''}`,
    [{ t: 'Cancelar', f: () => {} }, ...(aj[k] ? [{ t: NBR[k] ? 'Voltar ao do app' : 'Remover', f: () => { grava(k, null); toast(NBR[k] ? 'Voltou à edição do app.' : 'Norma removida.'); } }] : []), { t: 'Salvar', prim: true, f: () => {
      const n = k || +m.querySelector('#nn').value.replace(/\D/g, ''), a = m.querySelector('#na').value.trim(), tt = m.querySelector('#nt').value.trim();
      if (!n || !tt) { toast('Preencha o número e o título.'); return; }
      grava(n, a === NBR[n]?.[0] && tt === NBR[n]?.[1] ? null : { ano: a, t: tt }); toast(`NBR ${n} atualizada.`);
    } }]);
  };
  app.querySelectorAll('[data-nk]').forEach(b => { b.onclick = seMuda(C, 'normas', () => editar(+b.dataset.nk)); });
  if ($('#nmais')) $('#nmais').onclick = () => editar(0);
  if ($('#nconf')) $('#nconf').onclick = () => { const d = new Date(), h = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; E.normasConf = h; cfg.salvar(E); telaNormas(C); toast('Data da conferência registrada.'); };
  $('#nq').oninput = e => {
    const q = semAc(e.target.value).split(/\s+/).filter(Boolean); let n = 0;
    app.querySelectorAll('.norma').forEach(el => { const ok = q.every(p => semAc(el.textContent).includes(p)); el.hidden = !ok; n += ok; }); $('#nada').hidden = !!n;
  };
}
