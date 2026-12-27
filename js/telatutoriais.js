// Tutoriais: a lista de todos os passo a passo, para ler ou rever na própria tela, e a chave que liga ou desliga a abertura automática.
import * as db from './db.js';
import { TUT, GRUPOS_TUT, endereco } from './tutoriais.js';
import { ligado, ligar, viu, zerar, quantosViu, pedir, textoDo } from './tour.js';
import { abreTela, acesso, ehGeral, online } from './acesso.js';
import { plural } from './analise.js';
import * as Sc from './sinc.js';

const recente = (a, b) => String(b.atualizadoEm || b.criadoEm || '').localeCompare(String(a.atualizadoEm || a.criadoEm || ''));
let abertos = new Set();   // grupos abertos: continuam abertos quando a pessoa volta da tela que foi ver

export async function telaTutoriais(C) {
  const onde = location.hash, [trabs, ...r] = await Promise.all([db.listarVistorias(), ...['clientes', 'servicos', 'lancamentos', 'demandas', 'visitas'].map(s => db.listar(s))]), { esc, app } = C;
  if (location.hash !== onde) return;
  const D = { trabs: [...trabs].sort(recente), ...Object.fromEntries(['clientes', 'servicos', 'lancamentos', 'demandas', 'visitas'].map((s, i) => [s, [...r[i]].sort(recente)])) }; D.usuarios = abreTela('#/usuarios') ? ((await Sc.situacao()).equipe || []).filter(p => !p.saiu && p.id !== acesso()?.id) : []; if (location.hash !== onde) return;
  const vale = k => abreTela(TUT[k].h || TUT[k].de || '') && (k !== 'conta-preparar' || !online() || ehGeral());   // só os das telas que esta pessoa abre
  const linha = k => {
    const x = TUT[k], h = endereco(k, D);
    return `<details class="tut-i"><summary><span>${esc(x.t)}</span>${viu(k) ? '<small>visto</small>' : ''}</summary><ol>${x.p.map(p => `<li><b>${esc(p[1])}</b> ${esc(textoDo(p))}</li>`).join('')}</ol>${h ? `<button type="button" class="btn sec mini-btn" data-ver="${k}" data-h="${esc(h)}">Ver na tela</button>` : `<p class="mini">${x.g === 'edi' ? 'Abre dentro da ficha, da foto ou do croqui. Para rever, toque no "?" ao lado do título.' : `${x.h ? 'Ainda não há nada deste tipo no aparelho. ' : ''}O passo a passo abre quando você entrar na tela.`}</p>`}</details>`;
  };
  app.innerHTML = `${C.topo('Tutoriais')}<main class="pad form tut">
    <p class="mini">Cada tela tem um passo a passo que abre na primeira vez. Para rever, toque no "?" no topo da tela ou escolha aqui.</p>
    <label class="chk"><input type="checkbox" id="tuto" ${ligado() ? 'checked' : ''}> Abrir sozinho na primeira vez em cada tela</label>
    ${GRUPOS_TUT.map(([g, t]) => { const ks = Object.keys(TUT).filter(k => TUT[k].g === g && vale(k)); return !ks.length ? '' : `<details class="mais" data-gt="${g}" ${abertos.has(g) ? 'open' : ''}><summary>${esc(t)} <small>${plural(ks.length, 'tela', 'telas')}</small></summary>${ks.map(linha).join('')}</details>`; }).join('')}
    ${quantosViu() ? '<button type="button" class="btn sec" id="tutz">Mostrar todos de novo</button>' : ''}</main>`;
  C.$('#tuto').onchange = e => { ligar(e.target.checked); C.toast(e.target.checked ? 'O passo a passo abre na primeira vez em cada tela.' : 'Desligado. O "?" no topo continua funcionando.', 3500); };
  app.querySelectorAll('[data-gt]').forEach(d => { d.ontoggle = () => (d.open ? abertos.add(d.dataset.gt) : abertos.delete(d.dataset.gt)); });
  app.querySelectorAll('[data-ver]').forEach(b => { b.onclick = () => { pedir(b.dataset.ver); location.hash = b.dataset.h; }; });
  if (C.$('#tutz')) C.$('#tutz').onclick = () => { zerar(); telaTutoriais(C); C.toast('Pronto: cada tela volta a mostrar o passo a passo.', 3500); };
}
