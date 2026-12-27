// Visitas ao imóvel de um serviço: a primeira é a data da vistoria, na ficha; as outras são tarefas do tipo Visita, que já aparecem na agenda, no Meu dia e no Google Agenda.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import { cheio } from './clientes.js';
import { plural, listaTxt } from './analise.js';
import { campo, area, numero, escolha, ligarCampos, janela } from './campos.js';
import { linhaTarefa, avisoChoque, quando } from './telagestao.js';
import { duras, DURACAO } from './agenda.js';

const dm = d => G.dataBR(d).slice(0, 5), MAX = 60;
export const REPETE = [['', 'Uma visita só'], ['util', 'Todo dia útil'], ['sem', 'Toda semana'], ['quin', 'A cada 15 dias'], ['mes', 'Todo mês']];
// as datas da série. Dia útil pula fim de semana e feriado nacional; as outras repetem o dia da primeira
export function datasDe(d, rep, n) {
  if (!d) return []; const q = rep ? Math.max(1, Math.min(MAX, Math.round(n) || 1)) : 1;
  return Array.from({ length: q }, (_, i) => (!i ? d : rep === 'util' ? G.maisUteis(d, i) : rep === 'mes' ? G.maisMeses(d, i) : G.maisDias(d, i * (rep === 'sem' ? 7 : 15))));
}
export const visitasDe = (D, s) => D.atividades.filter(a => a.servicoId === s.id && a.tipo === 'Visita').sort((a, b) => `${a.data || '9'}${a.hora || ''}`.localeCompare(`${b.data || '9'}${b.hora || ''}`));

export function blocoVisitas(D, s, nome) {
  const l = visitasDe(D, s), ab = l.filter(a => !a.feitoEm), fe = l.filter(a => a.feitoEm), tot = l.length + (s.vistoria ? 1 : 0), h = G.hojeISO();
  const prim = s.vistoria ? `<div class="tar"><button type="button" class="tar-t" data-ac="vistoria"><b>${nome}</b><small>${dm(s.vistoria)}${s.hora ? ` às ${s.hora}` : ''} · ${quando(G.entre(h, s.vistoria))}</small></button></div>` : '';
  return `<h2 id="svis">Visitas ao imóvel <small>${tot || ''}</small></h2>${prim || ab.length ? `<div class="tars">${prim}${ab.map(a => linhaTarefa(a, true)).join('')}</div>` : tot ? '' : '<p class="mini">Marque aqui cada ida ao imóvel. Todas aparecem na agenda.</p>'}
    ${fe.length ? `<details class="mais"><summary>Visitas feitas <small>${fe.length}</small></summary><div class="tars">${fe.map(a => linhaTarefa(a, true)).join('')}</div></details>` : ''}
    <div class="${prim ? '' : 'linha2 '}bts">${prim ? '' : `<button type="button" class="btn sec" data-ac="vistoria">Marcar a ${nome.toLowerCase()}</button>`}<button type="button" class="btn sec" data-ac="maisvisitas">+ Adicionar visitas</button></div>`;
}

export function janelaVisitas(C, D, s, depois) {
  const eq = cfg.ler().engenheiros.filter(e => cheio(e.nome)), ult = visitasDe(D, s).at(-1), base = [s.vistoria, ult?.data, G.hojeISO()].filter(Boolean).sort().at(-1);
  const x = { titulo: '', data: G.maisUteis(base, 1), hora: ult?.hora || s.hora || '', dur: ult?.dur || DURACAO.vistoria, quem: s.resp || '', rep: '', n: 5, obs: '' };
  const ver = () => {
    const ds = datasDe(x.data, x.rep, x.n), r = m.querySelector('[data-rn]'), b = m.querySelector('[data-chq]'), pr = m.querySelector('.mbot .prim'); r.hidden = !x.rep;
    const ch = ds.map(d => [d, avisoChoque(D, { data: d, hora: x.hora, id: '', quem: x.quem, min: +x.dur })]).filter(y => y[1].bate);
    m.querySelector('[data-ds]').textContent = ds.length > 1 ? `${plural(ds.length, 'visita', 'visitas')}: ${ds.length > 8 ? `${ds.slice(0, 6).map(dm).join(', ')} … ${G.dataBR(ds.at(-1))}` : listaTxt(ds.map(dm))}.` : '';
    b.innerHTML = !ch.length ? '' : ds.length === 1 ? ch[0][1].html : `<div class="aviso">⚠ Já há compromisso no mesmo horário em ${listaTxt(ch.slice(0, 6).map(y => dm(y[0])))}${ch.length > 6 ? ` e em mais ${ch.length - 6}` : ''}.</div>`;
    pr.textContent = ch.length ? 'Marcar assim mesmo' : ds.length > 1 ? `Marcar ${ds.length} visitas` : 'Marcar';
  };
  const m = janela(C, 'Adicionar visitas', `${campo(x, 'titulo', 'O que será feito', 'placeholder="ex.: abrir a parede do banheiro; medir a umidade" autocomplete="off"')}
    <div class="linha2">${campo(x, 'data', 'Data', '', 'date')}${campo(x, 'hora', 'Hora (opcional)', '', 'time')}</div>${escolha(x, 'dur', 'Duração, com o deslocamento', duras(x.dur))}
    ${eq.length > 1 ? escolha(x, 'quem', 'Quem vai', [['', 'Não definido'], ...eq.map(e => [e.id, e.nome])]) : ''}
    ${escolha(x, 'rep', 'Repetir', REPETE)}<div data-rn hidden>${numero(x, 'n', 'Quantas visitas ao todo')}</div><p class="mini" data-ds role="status"></p><div data-chq role="status"></div>
    ${area(x, 'obs', 'Observação', 'placeholder="ex.: levar a escada; portaria pede documento"')}`, async () => {
    const ds = datasDe(x.data, x.rep, x.n); if (!ds.length) { C.toast('Escolha a data.'); return false; } if (x.rep && !(x.n >= 1 && x.n <= MAX)) { C.toast(`Escreva de 1 a ${MAX} visitas.`); return false; }
    for (const d of ds) await db.gravar('atividades', G.tarefaNova({ tipo: 'Visita', titulo: x.titulo.trim() || 'Visita ao local', servicoId: s.id, clienteId: s.clienteId, quem: x.quem, data: d, hora: x.hora, obs: x.obs.trim(), ...(x.hora ? { dur: +x.dur } : {}) }));
    C.toast(ds.length > 1 ? `${ds.length} visitas marcadas na agenda.` : `Visita marcada para ${dm(ds[0])}.`); depois();
  }, { t: 'Marcar' });
  ligarCampos(m, x, ver); ver();
}
