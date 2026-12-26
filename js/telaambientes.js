// Adicionar ambientes: marca vários de uma vez, com modelos de 1, 2 e 3 dormitórios, e aceita outros nomes.
import * as db from './db.js';
import { plural } from './analise.js';
import { modelosAmb } from './roteiro.js';

const limpo = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
// tipo mais provável pelo nome escrito. Quem escreve confere e troca, se precisar
const PELO_NOME = {
  rec: [['L', /lavabo/], ['M', /banh|\bwc\b|sanit|vestiario/], ['C', /cozinha|copa|servico|lavanderia/], ['V', /varanda|sacada|terraco|quintal|extern|jardim|piscina|garden|churrasq/]],
  caut: [['X', /fachada|muro|calcada|portao|quintal|jardim|extern|corredor lateral|piscina/], ['T', /telhado|cobertura|laje|atico/]],
  insp: [['m', /elevador|casa de maquinas/], ['d', /gerador/], ['j', /lixo/], ['g', /\bgas\b/], ['k', /quadro|medidor|eletric|energia|subestacao/], ['r', /reservat|bomba|barrilete|caixa d/], ['l', /piscina|lazer|churrasq|playground|quadra|sauna/], ['s', /garage|subsolo|doca|estacionamento/], ['e', /escada|rampa|fuga/], ['f', /fachada|empena/],
    ['t', /telhado|cobertura|laje|atico/], ['x', /muro|calcada|jardim|extern|patio|portao|quintal/], ['u', /unidade|\bapto\b|apartamento/]],
  compra: [['a', /comum|comuns|condominio|\bhall\b|portaria/], ['k', /quadro|medidor|eletric|energia/], ['r', /reservat|bomba|caixa d/], ['l', /piscina|lazer|churrasq|sauna|quadra/], ['g', /garage|\bvaga|\bbox\b|doca/], ['e', /escada/], ['b', /banh|\bwc\b|sanit|vestiario|lavabo/], ['c', /cozinha|copa|servico|lavanderia/], ['v', /varanda|sacada/], ['f', /fachada|empena|parede externa/],
    ['t', /telhado|cobertura|laje|atico|terraco|calha/], ['x', /muro|calcada|jardim|extern|patio|portao|quintal/]],
  loc: [['k', /quadro|medidor|eletric|energia|registro/], ['b', /banh|\bwc\b|sanit|vestiario|lavabo/], ['c', /cozinha|copa|servico|lavanderia/], ['v', /varanda|sacada/], ['g', /garage|\bvaga|\bbox\b|deposito/], ['m', /\bloja|salao|galpao|mezanino|area principal/], ['x', /fachada|muro|calcada|jardim|extern|patio|portao|quintal|telhado|cobertura|laje|terraco|piscina|churrasq/]],
  inv: [['n', /entorno|junto a/], ['y', /piscina|reservat|tubula|caixa d|bomba|casa de maquinas/], ['z', /muro|terreno|fundac|divisa|talude/], ['h', /telhado|cobertura|laje|atico|terraco/], ['b', /vizinh|de cima|de baixo|do lado|acima|abaixo/], ['n', /fachada|calcada|jardim|extern|patio|quintal|sacada/], ['c', /hall|garage|comum|corredor|escada|portaria/]],
};
// comum: a letra que vale quando o nome não diz nada (ex.: "Sala")
export function tipoPeloNome(nome, tipos, comum) {
  const n = limpo(nome), fam = tipos.X ? 'caut' : tipos.u ? 'insp' : tipos.q ? (tipos.m ? 'loc' : 'compra') : tipos.y ? 'inv' : 'rec', a = PELO_NOME[fam].find(([k, re]) => tipos[k] && re.test(n));
  return a ? a[0] : tipos[comum] ? comum : Object.keys(tipos)[0];
}
// sigla do croqui: até 8 letras, com o número do nome ("Varanda 2" = VAR. 2) e sem repetir as que já existem
export function siglaDe(nome, usadas = []) {
  const s = nome.trim().toUpperCase(), tr = s.match(/^TRECHO\s+(\w{1,3})\b/), [p] = s.split(/\s+/), num = (s.match(/\s(\d{1,3}|[IVX]{1,4}|[A-Z])$/) || [])[1];
  const r = tr ? `T${tr[1]}` : s.length <= 8 ? s : num ? `${p.length > 4 ? `${p.slice(0, 3)}.` : p} ${num}` : p.length <= 8 && p.length > 2 ? p : `${p.slice(0, 6)}.`;
  const tem = new Set(usadas); let o = r; for (let i = 2; tem.has(o); i++) o = `${r.length > 6 ? `${r.slice(0, 4).trim()}.` : r} ${i}`;
  return o;
}

// x: { lista: sugestões, tipos: { letra: nome }, comum: letra mais usada, rot: ['ambiente', 'ambientes'], ex: exemplo de nome, pavs: [[id, nome]], pav }
export function adicionarAmbientes(C, x, depois) {
  const v = C.v(), { esc } = C, [um, varios] = x.rot, novos = []; let pav = x.pav || '';
  const marcados = new Set(), ops = () => [...x.lista, ...novos], nomesDe = p => new Set(v.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P' && (a.pavId || '') === p).map(a => limpo(a.nome)));
  const mods = modelosAmb(v, x.lista);
  const m = C.modal(`<h2>Adicionar ${varios}</h2>
    ${x.pavs.length ? `<label class="fld">Pavimento<select id="avp"><option value="">Sem pavimento</option>${x.pavs.map(([id, n]) => `<option value="${id}" ${id === pav ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
    <div class="fld lamb-mod"><span>Marcar de uma vez</span><div class="chips">${mods.map((k, i) => `<button type="button" class="chip" data-mod="${i}">${esc(k.t)}</button>`).join('')}<button type="button" class="chip" data-mod="t">Todos</button></div></div>
    <div class="fld"><span>Toque para marcar ou desmarcar</span><div class="chips lamb-l" id="avl"></div></div>
    <div class="lamb-n"><label class="fld">Outro nome<input id="avn" placeholder="${esc(x.ex)}" autocomplete="off"></label>
      <div class="lamb-t" id="avt" hidden><label class="fld">Tipo<select id="avk">${Object.entries(x.tipos).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></label><button type="button" class="btn sec" id="avi">Incluir</button></div></div>
    <p class="mini lamb-m" id="avm" role="status"></p>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Adicionar', prim: true, f: () => criar() }]);
  const q = s => m.querySelector(s), ok = q('.mbot .prim'), inp = q('#avn'), sel = q('#avk');
  const ver = () => {
    const tem = nomesDe(pav); ops().forEach(a => { if (tem.has(limpo(a.nome))) marcados.delete(a.nome); });
    q('#avl').innerHTML = ops().map((a, i) => { const ja = tem.has(limpo(a.nome)), on = marcados.has(a.nome); return `<button type="button" class="chip ${on ? 'on' : ''}" data-av="${i}" aria-pressed="${on}" ${ja ? 'disabled' : ''}>${ja ? '✓ ' : ''}${esc(a.nome)}</button>`; }).join('');
    q('#avm').textContent = ops().some(a => tem.has(limpo(a.nome))) ? `O que já está ${x.pavs.length ? 'neste pavimento' : 'no laudo'} aparece com ✓.` : '';
    ok.disabled = !marcados.size; ok.textContent = marcados.size ? `Adicionar ${plural(marcados.size, um, varios)}` : 'Adicionar';
    q('#avl').querySelectorAll('[data-av]').forEach(b => { b.onclick = () => { const n = ops()[+b.dataset.av].nome; if (marcados.has(n)) marcados.delete(n); else marcados.add(n); ver(); }; });
  };
  // modelo: marca a lista dele e desmarca o resto das sugestões. Os nomes escritos continuam marcados
  m.querySelectorAll('[data-mod]').forEach(b => { b.onclick = () => {
    const todos = b.dataset.mod === 't', l = todos ? x.lista.map(a => a.nome) : mods[+b.dataset.mod].l, cheios = todos && x.lista.every(a => marcados.has(a.nome) || nomesDe(pav).has(limpo(a.nome)));
    x.lista.forEach(a => marcados.delete(a.nome)); if (!cheios) l.forEach(n => marcados.add(n)); ver();
  }; });
  if (q('#avp')) q('#avp').onchange = e => { pav = e.target.value; ver(); };
  inp.oninput = () => { const n = inp.value.trim(), abriu = n && q('#avt').hidden; q('#avt').hidden = !n; if (n) sel.value = tipoPeloNome(n, x.tipos, x.comum); if (abriu) q('#avt').scrollIntoView({ block: 'nearest' }); };
  const incluir = () => {
    const n = inp.value.trim(); if (!n) return;
    if (nomesDe(pav).has(limpo(n))) return C.toast(`Já existe um ${um} com esse nome${x.pavs.length ? ' neste pavimento' : ''}.`);
    const a = ops().find(y => limpo(y.nome) === limpo(n)); if (!a) novos.push({ nome: n, sigla: siglaDe(n, [...v.ambientes, ...ops()].map(y => y.sigla)), tipo: sel.value });
    marcados.add(a ? a.nome : n); inp.value = ''; q('#avt').hidden = true; ver();
  };
  q('#avi').onclick = incluir; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); incluir(); } };
  function criar() {
    if (inp.value.trim()) incluir();   // nome escrito e não incluído: vale como se tivesse tocado em "Incluir"
    const l = ops().filter(a => marcados.has(a.nome)), g = v.ambientes.findIndex(a => a.tipo === 'G' || a.tipo === 'P');
    v.ambientes.splice(g < 0 ? v.ambientes.length : g, 0, ...l.map(a => ({ id: db.uid(), nome: a.nome, sigla: a.sigla, tipo: a.tipo, pavId: pav || undefined, itens: {}, extras: [] })));
    C.salvar(); depois(); C.toast(`${plural(l.length, um, varios)} no laudo.`);
  }
  // com um nome escrito, o botão vale mesmo sem nada marcado
  inp.addEventListener('input', () => { if (inp.value.trim()) { ok.disabled = false; if (!marcados.size) ok.textContent = `Adicionar ${um}`; } else ver(); });
  ver();
}
