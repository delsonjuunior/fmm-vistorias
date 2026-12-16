// FMM Vistorias — protótipo 1 (laudo de recebimento de imóvel)
import * as db from './db.js';
import * as trena from './trena.js';
import { GRUPOS, TIPOS_AMBIENTE, AMBIENTES_SUGERIDOS, MOTIVOS_NA, itensDoTipo, acharItem } from './roteiro.js';
import { gerarLaudo, numerarNCs, progressoAmbiente } from './laudo.js';

const $ = s => document.querySelector(s);
const app = $('#app');
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hoje = () => new Date().toISOString().slice(0, 10);
const dataBR = d => d ? d.split('-').reverse().join('/') : '';

let V = null;          // vistoria aberta
let timer = null;      // autosave
const urls = new Map(); // cache de URLs das fotos

function salvar() {
  clearTimeout(timer);
  $('#salvo').textContent = 'salvando…';
  timer = setTimeout(async () => { await db.salvarVistoria(V); $('#salvo').textContent = 'salvo ✓'; }, 300);
}

async function urlFoto(id) {
  if (!urls.has(id)) { const b = await db.lerFoto(id); urls.set(id, b ? URL.createObjectURL(b) : ''); }
  return urls.get(id);
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  setTimeout(() => t.classList.remove('on'), 2600);
}

function novaVistoria() {
  const ano = new Date().getFullYear();
  return {
    id: db.uid(), criadoEm: new Date().toISOString(), modelo: 'recebimento', revisao: 'R00',
    numero: `000/${ano}`,
    cliente: { tratamento: 'Sr.', nome: '', cpf: '', exibirCpf: false, condicao: 'proprietário', telefone: '', email: '' },
    imovel: { tipologia: 'um apartamento', unidade: '', empreendimento: '', construtora: '', endereco: '', cidade: '', areaMemorial: '' },
    vistoria: { data: hoje(), acompanhantes: '', representante: '', energia: true, agua: true, gas: false, naoAcessados: '' },
    documentos: { memorial: true, planta: true, manual: false, projetos: false },
    responsavel: { nome: 'Fabíola Monteiro Martins', titulo: 'Engenheira Civil', crea: 'CREA-SP nº 5070445655', art: '' },
    ambientes: [{ id: db.uid(), nome: 'Geral do imóvel', sigla: 'GERAL', tipo: 'G', itens: {}, extras: [] }],
    ncs: [],
  };
}

// ---------- rotas ----------
async function rota() {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'v' && p[1]) {
    if (!V || V.id !== p[1]) V = await db.lerVistoria(p[1]);
    if (!V) { location.hash = ''; return; }
    if (p[2] === 'dados') return telaDados();
    if (p[2] === 'a' && p[3]) return telaAmbiente(p[3]);
    if (p[2] === 'nc' && p[3]) return telaNC(p[3]);
    if (p[2] === 'laudo') return telaLaudo();
    return telaVistoria();
  }
  V = null;
  return telaInicio();
}
window.addEventListener('hashchange', rota);

function topo(titulo, voltar) {
  return `<header class="topo">${voltar ? `<a class="voltar" href="${voltar}" aria-label="Voltar">‹</a>` : '<img src="assets/fmm-logo-simbolo-terracota.svg" class="logo" alt="FMM">'}
    <h1>${esc(titulo)}</h1><span id="salvo" class="salvo"></span></header>`;
}

// ---------- início ----------
async function telaInicio() {
  const lista = (await db.listarVistorias()).sort((a, b) => b.atualizadoEm?.localeCompare(a.atualizadoEm));
  app.innerHTML = `${topo('Vistorias')}
  <main class="pad">
    <button class="btn prim grande" id="nova">+ Nova vistoria de recebimento</button>
    <div class="lista">${lista.map(v => {
      const n = v.ncs.length;
      return `<a class="cartao" href="#/v/${v.id}"><b>${esc(v.imovel.empreendimento || 'Sem empreendimento')} · ${esc(v.imovel.unidade || 'unidade?')}</b>
        <span>${esc(v.cliente.nome || 'Contratante não informado')} · ${dataBR(v.vistoria.data)}</span>
        <span class="mini">${v.ambientes.length - 1} ambientes · ${n} NC · laudo ${esc(v.numero)} ${esc(v.revisao)}</span></a>`;
    }).join('') || '<p class="vazio">Nenhuma vistoria ainda.</p>'}</div>
    <label class="btn sec">Importar cópia de segurança (.json)<input type="file" accept=".json,application/json" id="imp" hidden></label>
    <p class="nota">Protótipo 1 · os dados ficam neste aparelho, sem internet. Faça a cópia de segurança de cada vistoria.</p>
  </main>`;
  $('#nova').onclick = async () => { const v = novaVistoria(); await db.salvarVistoria(v); location.hash = `#/v/${v.id}/dados`; };
  $('#imp').onchange = async e => {
    try { const v = await db.importarVistoria(await e.target.files[0].text()); location.hash = `#/v/${v.id}`; }
    catch (err) { alert(err.message); }
  };
}

// ---------- dados da vistoria ----------
function campo(rotulo, caminho, tipo = 'text', extra = '') {
  const [o, k] = caminho.split('.');
  const val = V[o][k];
  if (tipo === 'check') return `<label class="chk"><input type="checkbox" data-c="${caminho}" ${val ? 'checked' : ''}> ${rotulo}</label>`;
  if (tipo === 'area') return `<label class="fld">${rotulo}<textarea data-c="${caminho}" rows="2" ${extra}>${esc(val)}</textarea></label>`;
  return `<label class="fld">${rotulo}<input type="${tipo}" data-c="${caminho}" value="${esc(val)}" ${extra}></label>`;
}

function telaDados() {
  app.innerHTML = `${topo('Dados da vistoria', `#/v/${V.id}`)}
  <main class="pad form">
    <h2>Laudo</h2>
    <label class="fld">Número do laudo<input data-raiz="numero" value="${esc(V.numero)}"></label>
    <h2>Contratante</h2>
    <label class="fld">Tratamento<select data-c="cliente.tratamento">${['Sr.', 'Sra.'].map(o => `<option ${V.cliente.tratamento === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    ${campo('Nome completo', 'cliente.nome')}
    ${campo('CPF (obrigatório no cadastro, para a nota fiscal)', 'cliente.cpf', 'text', 'inputmode="numeric"')}
    ${campo('Exibir o CPF no laudo', 'cliente.exibirCpf', 'check')}
    <label class="fld">Condição<select data-c="cliente.condicao">${['proprietário', 'proprietária', 'promitente comprador', 'promitente compradora'].map(o => `<option ${V.cliente.condicao === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    ${campo('Telefone', 'cliente.telefone', 'tel')}
    ${campo('E-mail', 'cliente.email', 'email')}
    <h2>Imóvel</h2>
    ${campo('Empreendimento', 'imovel.empreendimento')}
    ${campo('Unidade (ex.: Apto 52, Bloco B, vaga 31)', 'imovel.unidade')}
    ${campo('Construtora / incorporadora', 'imovel.construtora')}
    ${campo('Endereço completo', 'imovel.endereco')}
    ${campo('Cidade', 'imovel.cidade')}
    ${campo('Área privativa no memorial (m²)', 'imovel.areaMemorial', 'text', 'inputmode="decimal"')}
    <h2>Vistoria</h2>
    ${campo('Data da vistoria', 'vistoria.data', 'date')}
    ${campo('Acompanhantes (entra no texto como "acompanhada por …"; ex.: Sr. João Silva, contratante)', 'vistoria.acompanhantes')}
    ${campo('Representante da construtora presente (se houver)', 'vistoria.representante')}
    <div class="linha3">${campo('Com energia', 'vistoria.energia', 'check')}${campo('Com água', 'vistoria.agua', 'check')}${campo('Com gás', 'vistoria.gas', 'check')}</div>
    ${campo('Locais não acessados e motivo (se houver)', 'vistoria.naoAcessados', 'area')}
    <h2>Documentos recebidos</h2>
    <div class="linha2">${campo('Memorial descritivo', 'documentos.memorial', 'check')}${campo('Planta da unidade', 'documentos.planta', 'check')}${campo('Manual do proprietário', 'documentos.manual', 'check')}${campo('Projetos executivos', 'documentos.projetos', 'check')}</div>
    <h2>Responsável técnico</h2>
    ${campo('Nome', 'responsavel.nome')}
    ${campo('Título', 'responsavel.titulo')}
    ${campo('Registro', 'responsavel.crea')}
    ${campo('Nº da ART (opcional)', 'responsavel.art')}
    <a class="btn prim grande" href="#/v/${V.id}">Continuar para os ambientes ›</a>
  </main>`;
  app.querySelectorAll('[data-c]').forEach(el => el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
    const [o, k] = el.dataset.c.split('.');
    V[o][k] = el.type === 'checkbox' ? el.checked : el.value;
    salvar();
  }));
  app.querySelector('[data-raiz]').oninput = e => { V.numero = e.target.value; salvar(); };
}

// ---------- painel da vistoria ----------
function telaVistoria() {
  const nums = numerarNCs(V);
  const sem = [!V.vistoria.energia && 'energia', !V.vistoria.agua && 'água', !V.vistoria.gas && 'gás'].filter(Boolean);
  app.innerHTML = `${topo(`${V.imovel.empreendimento || 'Vistoria'} · ${V.imovel.unidade || ''}`, '#/')}
  <main class="pad">
    <a class="cartao fino" href="#/v/${V.id}/dados"><b>Dados da vistoria</b><span>${esc(V.cliente.nome || 'preencher contratante')} · ${dataBR(V.vistoria.data)}${sem.length ? ` · <em>sem ${sem.join(', ')}</em>` : ''}</span></a>
    <h2>Ambientes <small>na ordem do percurso</small></h2>
    <div class="lista">${V.ambientes.map((a, i) => {
      const p = progressoAmbiente(a);
      const nNc = V.ncs.filter(n => n.ambId === a.id).length;
      return `<div class="amb-row"><a class="cartao amb" href="#/v/${V.id}/a/${a.id}">
        <b><span class="sigla">${esc(a.sigla)}</span> ${esc(a.nome)}</b>
        <span class="barra"><i style="width:${p.total ? Math.round(100 * p.feitos / p.total) : 0}%"></i></span>
        <span class="mini">${p.feitos} de ${p.total} itens${nNc ? ` · <b class="t">${nNc} NC</b>` : ''}${a.fotoGeral ? ' · 📷' : ''}</span></a>
        ${a.tipo !== 'G' ? `<div class="ordem"><button data-sobe="${i}" aria-label="Subir">▲</button><button data-desce="${i}" aria-label="Descer">▼</button></div>` : ''}</div>`;
    }).join('')}</div>
    <details class="add"><summary class="btn sec">+ Adicionar ambiente</summary>
      <div class="sug">${AMBIENTES_SUGERIDOS.map((s, i) => `<button class="chip" data-sug="${i}">${esc(s.nome)}</button>`).join('')}</div>
      <div class="form">
        <label class="fld">Nome (como na planta da construtora)<input id="an"></label>
        <label class="fld">Sigla no croqui<input id="as" placeholder="ex.: DORM. 3"></label>
        <label class="fld">Tipo<select id="at">${Object.entries(TIPOS_AMBIENTE).filter(([k]) => k !== 'G').map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
        <button class="btn prim" id="addamb">Adicionar</button>
      </div>
    </details>
    <h2>Não conformidades <small>${V.ncs.length}</small></h2>
    <div class="lista">${[...V.ncs].sort((x, y) => nums[x.id].localeCompare(nums[y.id])).map(n => {
      const a = V.ambientes.find(x => x.id === n.ambId);
      return `<a class="cartao fino" href="#/v/${V.id}/nc/${n.id}"><b>${nums[n.id]} · ${esc(n.titulo)}</b><span>${esc(a?.nome)}${n.destaque ? ` · <b class="t">${n.destaque === 'seg' ? 'SEGURANÇA' : 'USO'}</b>` : ''} · ${n.fotos.length} foto(s)</span></a>`;
    }).join('') || '<p class="vazio">Nenhuma NC registrada.</p>'}</div>
    <div class="acoes">
      <button class="btn prim grande" id="fin">Finalizar e gerar laudo</button>
      <button class="btn sec" id="exp">Cópia de segurança (.json)</button>
      <button class="btn perigo" id="del">Excluir vistoria</button>
    </div>
  </main>`;

  app.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => {
    const s = AMBIENTES_SUGERIDOS[b.dataset.sug];
    $('#an').value = s.nome; $('#as').value = s.sigla; $('#at').value = s.tipo;
  });
  $('#addamb').onclick = () => {
    const nome = $('#an').value.trim();
    if (!nome) return toast('Informe o nome do ambiente.');
    const geral = V.ambientes.findIndex(a => a.tipo === 'G');
    V.ambientes.splice(geral, 0, { id: db.uid(), nome, sigla: $('#as').value.trim() || nome.toUpperCase().slice(0, 8), tipo: $('#at').value, itens: {}, extras: [] });
    salvar(); telaVistoria();
  };
  const mover = (i, d) => {
    const j = i + d;
    if (j < 0 || V.ambientes[j].tipo === 'G') return;
    [V.ambientes[i], V.ambientes[j]] = [V.ambientes[j], V.ambientes[i]];
    salvar(); telaVistoria();
  };
  app.querySelectorAll('[data-sobe]').forEach(b => b.onclick = () => mover(+b.dataset.sobe, -1));
  app.querySelectorAll('[data-desce]').forEach(b => b.onclick = () => mover(+b.dataset.desce, 1));
  $('#fin').onclick = finalizar;
  $('#exp').onclick = async () => {
    const blob = await db.exportarVistoria(V);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vistoria_${(V.imovel.empreendimento || 'imovel').replace(/\W+/g, '_')}_${V.imovel.unidade.replace(/\W+/g, '_')}_${V.vistoria.data}.json`;
    a.click();
  };
  $('#del').onclick = async () => {
    if (!confirm('Excluir esta vistoria e as fotos dela deste aparelho? Não dá para desfazer.')) return;
    for (const a of V.ambientes) if (a.fotoGeral) await db.excluirFoto(a.fotoGeral);
    for (const n of V.ncs) for (const f of n.fotos) await db.excluirFoto(f.id);
    await db.excluirVistoria(V.id); location.hash = '';
  };
}

// Aviso antes de emitir: itens sem resposta, NC sem foto, ambiente sem foto geral
function finalizar() {
  const faltas = [];
  for (const a of V.ambientes) {
    const p = progressoAmbiente(a);
    if (p.feitos < p.total) faltas.push(`${a.nome}: ${p.total - p.feitos} itens sem resposta`);
    if (a.tipo !== 'G' && !a.fotoGeral) faltas.push(`${a.nome}: sem foto geral`);
  }
  const nums = numerarNCs(V);
  for (const n of V.ncs) if (!n.fotos.length) faltas.push(`${nums[n.id]} sem foto`);
  if (!V.cliente.nome) faltas.push('Contratante sem nome');
  modal(`<h2>Antes de emitir</h2>${faltas.length
    ? `<p>Encontrei ${faltas.length} pendência(s):</p><ul class="faltas">${faltas.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
       <p class="mini">Ao emitir assim, os itens sem resposta saem como <b>Não avaliado</b> no laudo.</p>`
    : '<p>Tudo preenchido. ✓</p>'}`,
    [{ t: 'Voltar e completar', f: () => {} }, { t: faltas.length ? 'Emitir assim mesmo' : 'Gerar laudo', prim: true, f: () => { location.hash = `#/v/${V.id}/laudo`; } }]);
}

function modal(html, botoes) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="caixa">${html}<div class="mbot">${botoes.map((b, i) => `<button class="btn ${b.prim ? 'prim' : 'sec'}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div></div>`;
  document.body.appendChild(m);
  m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { m.remove(); botoes[b.dataset.i].f(); });
}

// ---------- checklist do ambiente ----------
function telaAmbiente(ambId) {
  const a = V.ambientes.find(x => x.id === ambId);
  if (!a) { location.hash = `#/v/${V.id}`; return; }
  const grupos = itensDoTipo(a.tipo);
  const semCond = g => (g.id === 'eletrica' && !V.vistoria.energia) ? 'Sem energia'
    : (g.id === 'hidro' && !V.vistoria.agua) ? 'Sem água' : (g.id === 'gas' && !V.vistoria.gas) ? 'Sem gás' : null;

  const linha = item => {
    const r = a.itens[item.id] || {};
    const nc = V.ncs.find(n => n.ambId === a.id && n.itemId === item.id);
    return `<div class="item ${r.s ? 'feito' : ''}" data-item="${item.id}">
      <div class="it-t"><span>${esc(item.o)}${item.d === 'seg' ? ' <b class="t mini">segurança</b>' : ''}</span>
        <button class="i" data-info="${item.id}" aria-label="Como testar">i</button></div>
      <div class="sts">
        ${[['C', 'Conforme'], ['NC', 'Não conforme'], ['IN', 'Inexistente'], ['NA', 'Não avaliado']].map(([k, t]) =>
          `<button class="st st-${k} ${r.s === k ? 'on' : ''}" data-s="${k}">${t}</button>`).join('')}
      </div>
      ${r.s === 'NA' ? `<select class="mot" data-mot>${MOTIVOS_NA.map(m => `<option ${r.motivo === m ? 'selected' : ''}>${m}</option>`).join('')}</select>` : ''}
      ${item.qtd && r.s && r.s !== 'IN' ? `<div class="qtd">Testadas: <input type="number" min="0" data-qn value="${r.qn ?? ''}"> de <input type="number" min="0" data-qt value="${r.qt ?? ''}"></div>` : ''}
      ${nc ? `<a class="btn mini-btn" href="#/v/${V.id}/nc/${nc.id}">Abrir ficha da NC ›</a>` : ''}
    </div>`;
  };

  app.innerHTML = `${topo(`${a.sigla} · ${a.nome}`, `#/v/${V.id}`)}
  <main class="pad">
    ${a.tipo !== 'G' ? `<div class="fotogeral">${a.fotoGeral ? `<img id="fg" alt="Foto geral">` : '<div class="semfoto">Sem foto geral do ambiente</div>'}
      <label class="btn sec">📷 ${a.fotoGeral ? 'Trocar foto geral' : 'Foto geral do ambiente'}<input type="file" accept="image/*" capture="environment" id="fgin" hidden></label></div>` : ''}
    <details class="cfg"><summary>Nome, sigla e tipo do ambiente</summary><div class="form">
      <label class="fld">Nome<input id="enome" value="${esc(a.nome)}"></label>
      <label class="fld">Sigla<input id="esigla" value="${esc(a.sigla)}"></label>
      ${a.tipo !== 'G' ? `<button class="btn perigo" id="delamb">Excluir ambiente</button>` : ''}
    </div></details>
    ${grupos.map(g => {
      const cond = semCond(g);
      return `<section class="grupo" data-g="${g.id}"><h2>${esc(g.nome)}</h2>
        ${cond ? `<div class="aviso">${cond} na vistoria. <button class="btn mini-btn" data-gna="${g.id}" data-motivo="${cond}">Marcar grupo como não avaliado</button></div>` : ''}
        ${g.itens.map(linha).join('')}
        <button class="btn link" data-gc="${g.id}">Marcar restantes deste grupo como conforme</button></section>`;
    }).join('')}
  </main>`;

  if (a.fotoGeral) urlFoto(a.fotoGeral).then(u => { const i = $('#fg'); if (i) i.src = u; });
  const fgin = $('#fgin');
  if (fgin) fgin.onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (a.fotoGeral) await db.excluirFoto(a.fotoGeral);
    a.fotoGeral = db.uid(); await db.salvarFoto(a.fotoGeral, await db.prepararFoto(f));
    salvar(); telaAmbiente(ambId);
  };
  $('#enome').oninput = e => { a.nome = e.target.value; salvar(); };
  $('#esigla').oninput = e => { a.sigla = e.target.value; salvar(); };
  const del = $('#delamb');
  if (del) del.onclick = () => {
    if (V.ncs.some(n => n.ambId === a.id)) return alert('Este ambiente tem NCs. Exclua as fichas antes.');
    if (!confirm(`Excluir o ambiente "${a.nome}"?`)) return;
    V.ambientes = V.ambientes.filter(x => x !== a); salvar(); location.hash = `#/v/${V.id}`;
  };

  app.querySelectorAll('[data-info]').forEach(b => b.onclick = () => {
    const it = acharItem(b.dataset.info);
    modal(`<h2>${esc(it.o)}</h2><p><b>Como testar:</b> ${esc(it.c)}</p>${it.ref ? `<p><b>Critério:</b> ${esc(it.ref)}</p>` : ''}<p><b>NC padrão:</b> ${esc(it.nc)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]);
  });

  app.querySelectorAll('.item').forEach(div => {
    const id = div.dataset.item;
    div.querySelectorAll('[data-s]').forEach(b => b.onclick = () => marcar(a, id, b.dataset.s));
    const mot = div.querySelector('[data-mot]');
    if (mot) mot.onchange = () => { a.itens[id].motivo = mot.value; salvar(); };
    const qn = div.querySelector('[data-qn]'), qt = div.querySelector('[data-qt]');
    if (qn) qn.oninput = () => { a.itens[id].qn = qn.value; salvar(); };
    if (qt) qt.oninput = () => { a.itens[id].qt = qt.value; salvar(); };
  });

  app.querySelectorAll('[data-gc]').forEach(b => b.onclick = () => {
    const g = grupos.find(x => x.id === b.dataset.gc);
    const rest = g.itens.filter(i => !a.itens[i.id]?.s);
    if (!rest.length) return toast('Nenhum item restante.');
    if (!confirm(`Marcar ${rest.length} item(ns) restante(s) de "${g.nome}" como Conforme?`)) return;
    rest.forEach(i => a.itens[i.id] = { s: 'C' }); salvar(); telaAmbiente(ambId);
  });
  app.querySelectorAll('[data-gna]').forEach(b => b.onclick = () => {
    const g = grupos.find(x => x.id === b.dataset.gna);
    g.itens.filter(i => !a.itens[i.id]?.s).forEach(i => a.itens[i.id] = { s: 'NA', motivo: b.dataset.motivo });
    salvar(); telaAmbiente(ambId);
  });
}

function marcar(a, itemId, s) {
  const atual = a.itens[itemId]?.s;
  const nc = V.ncs.find(n => n.ambId === a.id && n.itemId === itemId);
  if (atual === 'NC' && s !== 'NC' && nc) {
    if (!confirm('Este item tem uma ficha de NC. Trocar o status exclui a ficha. Continuar?')) return;
    nc.fotos.forEach(f => db.excluirFoto(f.id));
    V.ncs = V.ncs.filter(n => n !== nc);
  }
  a.itens[itemId] = { ...(a.itens[itemId] || {}), s };
  if (s === 'NA' && !a.itens[itemId].motivo) a.itens[itemId].motivo = MOTIVOS_NA[0];
  if (s === 'NC' && !nc) {
    const it = acharItem(itemId);
    const novo = {
      id: db.uid(), ambId: a.id, itemId, titulo: it.nc, destaque: it.d || '',
      descricao: `Constatou-se ${it.nc.charAt(0).toLowerCase() + it.nc.slice(1)}${a.tipo === 'G' ? '' : ` no ambiente ${a.nome}`}, {local preciso}.`,
      requisito: it.ref || '', medida: '', unidade: it.medida || '', local: '', fotos: [], criadoEm: new Date().toISOString(),
    };
    V.ncs.push(novo); salvar();
    location.hash = `#/v/${V.id}/nc/${novo.id}`;
    return;
  }
  salvar(); telaAmbiente(a.id);
}

// ---------- ficha da NC ----------
function telaNC(ncId) {
  const n = V.ncs.find(x => x.id === ncId);
  if (!n) { location.hash = `#/v/${V.id}`; return; }
  const a = V.ambientes.find(x => x.id === n.ambId);
  const num = numerarNCs(V)[n.id];
  app.innerHTML = `${topo(`${num} · ${a.sigla}`, `#/v/${V.id}/a/${a.id}`)}
  <main class="pad form">
    <label class="fld">Título<input data-n="titulo" value="${esc(n.titulo)}"></label>
    <label class="fld">Local preciso (ex.: parede da janela, junto ao ralo)<input data-n="local" value="${esc(n.local)}"></label>
    <label class="fld">Descrição (o app sugere; ajuste o texto. {local preciso} é trocado pelo campo Local)<textarea data-n="descricao" rows="4">${esc(n.descricao)}</textarea></label>
    <label class="fld">Requisito / critério<textarea data-n="requisito" rows="3">${esc(n.requisito)}</textarea></label>
    <div class="linha2">
      <label class="fld">Valor medido<input data-n="medida" value="${esc(n.medida)}" inputmode="decimal"></label>
      <label class="fld">Unidade<input data-n="unidade" value="${esc(n.unidade)}" placeholder="m, mm, %"></label>
    </div>
    <button class="btn sec" id="trena">📏 Medir com a trena Bosch (Bluetooth)</button>
    <div class="fld">Destaque
      <div class="sts">${[['', 'Nenhum'], ['uso', 'USO'], ['seg', 'SEGURANÇA']].map(([k, t]) => `<button class="st ${n.destaque === k ? 'on' : ''}" data-d="${k}">${t}</button>`).join('')}</div>
    </div>
    <h2>Fotos <small>${n.fotos.length}</small></h2>
    <div class="fotos">${n.fotos.map((f, i) => `<figure><img data-foto="${f.id}" alt="Foto ${i + 1}">
      <input class="leg" data-leg="${i}" value="${esc(f.leg)}" placeholder="Legenda (opcional)">
      <button class="x" data-xf="${i}" aria-label="Excluir foto">×</button></figure>`).join('')}</div>
    <div class="linha2">
      <label class="btn prim">📷 Tirar foto<input type="file" accept="image/*" capture="environment" id="cam" hidden></label>
      <label class="btn sec">🖼 Da galeria<input type="file" accept="image/*" multiple id="gal" hidden></label>
    </div>
    <p class="mini">Marcação sobre a foto (S Pen) e croqui entram no protótipo 2.</p>
    <a class="btn prim grande" href="#/v/${V.id}/a/${a.id}">Concluir ficha ›</a>
  </main>`;

  app.querySelectorAll('[data-n]').forEach(el => el.oninput = () => { n[el.dataset.n] = el.value; salvar(); });
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { n.destaque = b.dataset.d; salvar(); telaNC(ncId); });
  app.querySelectorAll('[data-foto]').forEach(img => urlFoto(img.dataset.foto).then(u => img.src = u));
  app.querySelectorAll('[data-leg]').forEach(el => el.oninput = () => { n.fotos[el.dataset.leg].leg = el.value; salvar(); });
  app.querySelectorAll('[data-xf]').forEach(b => b.onclick = () => {
    if (!confirm('Excluir esta foto?')) return;
    const [f] = n.fotos.splice(+b.dataset.xf, 1); db.excluirFoto(f.id); salvar(); telaNC(ncId);
  });
  const addFotos = async files => {
    for (const f of files) { const id = db.uid(); await db.salvarFoto(id, await db.prepararFoto(f)); n.fotos.push({ id, leg: '' }); }
    salvar(); telaNC(ncId);
  };
  $('#cam').onchange = e => addFotos(e.target.files);
  $('#gal').onchange = e => addFotos(e.target.files);

  $('#trena').onclick = async () => {
    try {
      if (!trena.conectada()) { toast('Procurando a trena… feche o MeasureOn e ligue o Bluetooth da trena.'); await trena.conectar(); toast('Trena conectada. Meça pelo botão da trena ou toque de novo.'); }
      else await trena.medir();
    } catch (e) { if (e.name !== 'NotFoundError') alert(e.message); }
  };
  const off = trena.aoMedir(m => {
    if (!document.body.contains($('#trena'))) return off();
    n.medida = m.toFixed(3).replace('.', ','); if (!n.unidade) n.unidade = 'm';
    salvar(); telaNC(ncId); toast(`Medida recebida: ${n.medida} m`);
  });
}

// ---------- laudo ----------
async function telaLaudo() {
  app.innerHTML = `<div class="barra-laudo no-print">
    <a class="btn sec" href="#/v/${V.id}">‹ Voltar</a>
    <button class="btn prim" onclick="print()">Salvar PDF / imprimir</button>
    <span class="mini">No diálogo, escolha "Salvar como PDF", papel A4, sem cabeçalhos do navegador.</span></div>
    <div id="laudo" class="laudo">Gerando…</div>`;
  const fotos = {};
  const ids = [...V.ambientes.map(a => a.fotoGeral).filter(Boolean), ...V.ncs.flatMap(n => n.fotos.map(f => f.id))];
  for (const id of ids) fotos[id] = await urlFoto(id);
  $('#laudo').innerHTML = gerarLaudo(V, fotos);
  document.title = `Laudo ${V.numero} ${V.revisao} - ${V.imovel.empreendimento} ${V.imovel.unidade}`;
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
rota();
