// Roteiro de campo: o botão no painel do laudo e a janela em que se escolhe o que sai no papel. Regras em roteirocampo.js; o PDF em pdfroteiro.js.
import * as db from './db.js';
import { esc, chips, chave, ligarCampos, janela, telaArquivo } from './campos.js';
import { nomeAmb, ambientesOrdenados } from './laudo.js';
import { plural } from './analise.js';
import { temRoteiro, comecou, locais } from './roteirocampo.js';

const o = { so: 'tudo', como: false, maior: false, grade: '1' };   // as escolhas continuam até o app ser fechado
export const botaoRoteiro = v => (temRoteiro(v) ? '<button type="button" class="btn sec larga" id="roteiro">Roteiro para imprimir</button>' : '');
export const ligarRoteiro = C => { const b = C.app.querySelector('#roteiro'); if (b) b.onclick = () => janelaRoteiro(C); };

export function janelaRoteiro(C) {
  const v = C.v(), ini = comecou(v), nomes = Object.fromEntries(ambientesOrdenados(v).map(a => [a.id, nomeAmb(v, a)])), todos = locais(v), fora = new Set(); if (!ini) o.so = 'tudo';
  const ids = () => (fora.size ? todos.map(l => l.id).filter(id => !fora.has(id)) : null);
  const conta = () => { const l = locais(v, { so: o.so, ids: ids() }), n = l.reduce((s, x) => s + x.grupos.reduce((t, g) => t + g.itens.length, 0), 0); return !todos.length ? '' : !l.length ? (o.so === 'falta' ? 'Nada falta nos locais escolhidos.' : 'Sem a lista dos locais.') : n ? `${plural(n, 'item', 'itens')} em ${plural(l.length, 'local', 'locais')}.` : `Itens respondidos. Ainda há foto ou medida para fazer em ${plural(l.length, 'local', 'locais')}.`; };
  const m = janela(C, 'Roteiro para imprimir', `<p class="mini">Folhas para levar e preencher à mão: o que separar, perguntar, medir e conferir em cada local. É de uso interno. Depois, passe as respostas para o app.</p>
    ${todos.length || v.tipoLaudo === 'parecer' ? '' : '<div class="aviso neutro">Os locais ainda não foram escolhidos. Escolha antes, para o roteiro sair com os itens de cada um.</div>'}
    ${ini ? chips(o, 'so', 'O que imprimir', [['tudo', 'Tudo'], ['falta', 'Só o que falta']], true) : ''}
    ${chips(o, 'grade', 'Folhas quadriculadas para desenhar', [['0', 'Nenhuma'], ['1', '1'], ['2', '2'], ['3', '3']], true)}
    ${todos.length ? chave(o, 'como', 'Explicar cada item', 'o que é esperado, em letra pequena; usa mais folhas') : ''}${chave(o, 'maior', 'Letra maior', 'e mais espaço para escrever')}
    ${todos.length > 1 ? `<details class="cfg"><summary>Escolher os locais (<span data-rn>todos</span>)</summary>${todos.length > 5 ? '<button type="button" class="btn link" data-rt>Desmarcar todos</button>' : ''}<div class="esc-docs">${todos.map(l => `<label class="chk"><input type="checkbox" data-rl="${l.id}" checked> <span>${esc(nomes[l.id])}</span></label>`).join('')}</div></details>` : ''}
    <p class="mini" data-rr role="status"></p>`, async () => {
    try {
      const { gerarRoteiro } = await import('./pdfroteiro.js'), D = { c: v.clienteId ? await db.ler('clientes', v.clienteId) : null, s: v.servicoId ? await db.ler('servicos', v.servicoId) : null, atividades: await db.listar('atividades') };
      await telaArquivo(C, await gerarRoteiro(v, D, { ...o, grade: +o.grade, ids: ids() }), `Roteiro de campo - ${C.nomeBase()}.pdf`);
    } catch (e) { console.error(e); C.toast(`Não foi possível montar o roteiro: ${e.message}`, 5000); return false; }
  }, { t: 'Ver o roteiro' });
  const $ = s => m.querySelector(s), pinta = () => {
    m.querySelectorAll('[data-fc]').forEach(b => { const on = o[b.dataset.fc] === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('[data-rr]').textContent = conta(); if ($('[data-rn]')) $('[data-rn]').textContent = fora.size ? `${todos.length - fora.size} de ${todos.length}` : 'todos'; if ($('[data-rt]')) $('[data-rt]').textContent = fora.size ? 'Marcar todos' : 'Desmarcar todos';
  };
  ligarCampos(m, o, pinta); m.querySelectorAll('[data-rl]').forEach(x => { x.onchange = () => { if (x.checked) fora.delete(x.dataset.rl); else fora.add(x.dataset.rl); pinta(); }; });
  if ($('[data-rt]')) $('[data-rt]').onclick = () => { const marca = !!fora.size; fora.clear(); m.querySelectorAll('[data-rl]').forEach(x => { x.checked = marca; if (!marca) fora.add(x.dataset.rl); }); pinta(); };
  pinta(); return m;
}
