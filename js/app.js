// FMM Vistorias — protótipo 1.1 (laudo de recebimento de imóvel)
import * as db from './db.js';
import * as trena from './trena.js';
import { TIPOS_AMBIENTE, AMBIENTES_SUGERIDOS, MOTIVOS_NA, TIPOS_LAUDO, TIPOS_IMOVEL, EQUIPAMENTOS, itensDoTipo, acharItem } from './roteiro.js';
import { numerarNCs, progressoAmbiente } from './laudo.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hojeLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dataBR = d => d ? d.split('-').reverse().join('/') : '';

let V = null;
let timer = null;
const urls = new Map();

function salvar() {
  clearTimeout(timer);
  const s = $('#salvo'); if (s) s.textContent = 'salvando…';
  timer = setTimeout(async () => { await db.salvarVistoria(V); const s2 = $('#salvo'); if (s2) s2.textContent = 'salvo ✓'; }, 300);
}
async function urlFoto(id) {
  if (!urls.has(id)) { const b = await db.lerFoto(id); urls.set(id, b ? URL.createObjectURL(b) : ''); }
  return urls.get(id);
}
function toast(msg, ms = 2800) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms);
}

// Textos dos botões "i"
const INFO = {
  tipoImovel: 'Define a descrição do imóvel no laudo e os ambientes sugeridos. Edifício completo e galpão usam, por enquanto, o mesmo roteiro da unidade; os pacotes de áreas comuns (A a I) entram no protótipo 2.',
  opcionais: 'Ligue só o que vai entrar neste laudo. ART: anexa as páginas da ART no Anexo A. Croqui: você envia a planta no começo e marca cada NC nela; sai no Anexo B. Fotos gerais do imóvel: fachada, acesso, porta da unidade; saem no item 4.',
  titulo: 'Nome curto da não conformidade: o elemento e o problema (ex.: "Caimento insuficiente do piso do box"). Sem causa e sem "vício" — o recebimento só constata (NBR 13752, 7.3.3.6).',
  local: 'Onde exatamente está, para a construtora achar: parede, canto, peça, altura. Ex.: "parede da janela, a 1,20 m do piso". O ambiente já entra sozinho.',
  descricao: 'O app monta o texto com o título e o local. Ajuste se quiser detalhar extensão, quantidade ou como foi constatado. Depois de editado à mão, o texto não é mais refeito sozinho.',
  requisito: 'O que deveria estar atendido: a norma (com o item) ou o memorial descritivo. No laudo sai como "Requisito de referência". O app já sugere o critério do roteiro.',
  medida: 'Valor medido em campo, comparado com o requisito. Use o instrumento indicado. Só a trena (medidas em metros) recebe o valor por Bluetooth.',
  destaque: 'USO: impede ou prejudica o uso normal (ex.: tomada sem energia, porta que não fecha). SEGURANÇA: risco aos usuários (ex.: guarda-corpo solto, falta de DR). Nenhum: as demais.',
  croqui: 'Toque na planta no ponto da NC. O número aparece no croqui do Anexo B.',
  fotos: 'Ao menos uma foto por NC. Use a legenda para dizer o que a foto mostra (ex.: "água parada após o teste").',
};
const btnI = k => `<button class="i" type="button" data-ajuda="${k}" aria-label="Ajuda">i</button>`;
function ligarAjuda(raiz = app) {
  raiz.querySelectorAll('[data-ajuda]').forEach(b => b.onclick = e => { e.preventDefault(); modal(`<p>${esc(INFO[b.dataset.ajuda])}</p>`, [{ t: 'Entendi', prim: true, f: () => {} }]); });
}

function novaVistoria(tipoLaudo) {
  return normalizar({
    id: db.uid(), criadoEm: new Date().toISOString(), tipoLaudo, revisao: 'R00', numero: `000/${new Date().getFullYear()}`,
    ambientes: [{ id: db.uid(), nome: 'Geral do imóvel', sigla: 'GERAL', tipo: 'G', itens: {}, extras: [] }], ncs: [],
  });
}
// Completa campos de versões anteriores
function normalizar(v) {
  v.tipoLaudo ??= 'recebimento';
  v.cliente = { tratamento: 'Sr.', nome: '', cpf: '', exibirCpf: false, condicao: 'proprietário', telefone: '', email: '', ...v.cliente };
  v.imovel = { tipo: 'apartamento', unidade: '', empreendimento: '', construtora: '', endereco: '', cidade: '', areaMemorial: '', ...v.imovel };
  v.vistoria = { data: hojeLocal(), acompanhantes: '', representante: '', energia: true, agua: true, gas: false, naoAcessados: '', ...v.vistoria };
  v.documentos = { memorial: true, planta: true, manual: false, projetos: false, ...v.documentos };
  v.responsavel = { nome: 'Fabíola Monteiro Martins', titulo: 'Engenheira Civil', crea: 'CREA-SP nº 5070445655', art: '', ...v.responsavel };
  v.opcionais = { art: false, croqui: false, fotosImovel: true, ...v.opcionais };
  v.equipamentos ??= EQUIPAMENTOS.filter(e => e.marcado).map(e => e.id);
  v.fotosImovel ??= []; v.artFotos ??= []; v.planta ??= null;
  v.ncs.forEach(n => { n.medida2 ??= ''; if (n.descricao?.includes('{local preciso}')) n.descricao = ''; });
  return v;
}

// ---------- rotas ----------
async function rota() {
  trena.receberEm(null);
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'nova') return telaTipoLaudo();
  if (p[0] === 'v' && p[1]) {
    if (!V || V.id !== p[1]) { const v = await db.lerVistoria(p[1]); V = v && normalizar(v); }
    if (!V) { location.hash = ''; return; }
    const t = { dados: telaDados, planta: telaPlanta, fotos: telaFotosImovel, art: telaArt, laudo: telaLaudo };
    if (t[p[2]]) return t[p[2]]();
    if (p[2] === 'a' && p[3]) return telaAmbiente(p[3]);
    if (p[2] === 'nc' && p[3]) return telaNC(p[3]);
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
  const lista = (await db.listarVistorias()).map(normalizar).sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || ''));
  app.innerHTML = `${topo('FMM Vistorias')}
  <main class="pad">
    <a class="btn prim grande" href="#/nova">+ Nova vistoria</a>
    <h2>Vistorias neste aparelho <small>${lista.length}</small></h2>
    <div class="lista">${lista.map(v => `<a class="cartao" href="#/v/${v.id}">
        <span class="mini t">${esc(TIPOS_LAUDO.find(t => t.id === v.tipoLaudo)?.nome)}</span>
        <b>${esc(v.imovel.empreendimento || 'Sem empreendimento')} · ${esc(v.imovel.unidade || 'unidade?')}</b>
        <span>${esc(v.cliente.nome || 'Contratante não informado')} · ${dataBR(v.vistoria.data)}</span>
        <span class="mini">${v.ambientes.length - 1} ambientes · ${v.ncs.length} NC · laudo ${esc(v.numero)} ${esc(v.revisao)}</span></a>`).join('') || '<p class="vazio">Nenhuma vistoria ainda.</p>'}</div>
    <label class="btn sec">Importar cópia de segurança (.json)<input type="file" accept=".json,application/json" id="imp" hidden></label>
    <p class="nota">Protótipo 1.1 · os dados ficam neste aparelho e funcionam sem internet. Faça a cópia de segurança de cada vistoria.</p>
  </main>`;
  $('#imp').onchange = async e => {
    try { const v = await db.importarVistoria(await e.target.files[0].text()); location.hash = `#/v/${v.id}`; }
    catch (err) { modal(`<p>${esc(err.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); }
  };
}

function telaTipoLaudo() {
  app.innerHTML = `${topo('Nova vistoria', '#/')}
  <main class="pad">
    <h2>Qual laudo será feito?</h2>
    <div class="lista">${TIPOS_LAUDO.map(t => `<button class="cartao opc ${t.ativo ? '' : 'off'}" data-tl="${t.id}" ${t.ativo ? '' : 'disabled'}>
      <b>${esc(t.nome)}</b><span>${esc(t.desc)}</span>${t.ativo ? '' : '<span class="selo">em breve</span>'}</button>`).join('')}</div>
  </main>`;
  app.querySelectorAll('[data-tl]').forEach(b => b.onclick = async () => {
    const v = novaVistoria(b.dataset.tl); await db.salvarVistoria(v); V = v; location.hash = `#/v/${v.id}/dados`;
  });
}

// ---------- dados ----------
function campo(rotulo, caminho, tipo = 'text', extra = '') {
  const [o, k] = caminho.split('.');
  const val = V[o][k];
  if (tipo === 'check') return `<label class="chk"><input type="checkbox" data-c="${caminho}" ${val ? 'checked' : ''}> ${rotulo}</label>`;
  if (tipo === 'area') return `<label class="fld">${rotulo}<textarea data-c="${caminho}" rows="2" ${extra}>${esc(val)}</textarea></label>`;
  return `<label class="fld">${rotulo}<input type="${tipo}" data-c="${caminho}" value="${esc(val)}" ${extra}></label>`;
}
const chave = (rotulo, caminho, desc) => {
  const [o, k] = caminho.split('.');
  return `<label class="chave"><span><b>${rotulo}</b>${desc ? `<small>${desc}</small>` : ''}</span><input type="checkbox" role="switch" data-c="${caminho}" ${V[o][k] ? 'checked' : ''}><i></i></label>`;
};

function telaDados() {
  const ti = TIPOS_IMOVEL.find(t => t.id === V.imovel.tipo);
  app.innerHTML = `${topo('Dados da vistoria', `#/v/${V.id}`)}
  <main class="pad form">
    <p class="mini t">${esc(TIPOS_LAUDO.find(t => t.id === V.tipoLaudo)?.nome)}</p>
    <h2>Tipo de imóvel ${btnI('tipoImovel')}</h2>
    <div class="chips">${TIPOS_IMOVEL.map(t => `<button class="chip ${V.imovel.tipo === t.id ? 'on' : ''}" data-ti="${t.id}">${esc(t.nome)}</button>`).join('')}</div>
    ${ti?.parcial ? '<div class="aviso">Por enquanto o roteiro é o da unidade. Os pacotes de áreas comuns e de galpão entram no protótipo 2.</div>' : ''}
    <h2>Opcionais do laudo ${btnI('opcionais')}</h2>
    <div class="chaves">
      ${chave('ART', 'opcionais.art', 'Anexo A, com as páginas da ART')}
      ${chave('Croqui sobre a planta', 'opcionais.croqui', 'Envie a planta antes de começar; Anexo B')}
      ${chave('Fotos gerais do imóvel', 'opcionais.fotosImovel', 'Fachada, acesso, porta da unidade')}
      ${chave('Exibir o CPF no laudo', 'cliente.exibirCpf', 'O CPF é sempre pedido no cadastro')}
    </div>
    <h2>Laudo</h2>
    <label class="fld">Número do laudo<input data-raiz="numero" value="${esc(V.numero)}"></label>
    <h2>Contratante</h2>
    <label class="fld">Tratamento<select data-c="cliente.tratamento">${['Sr.', 'Sra.'].map(o => `<option ${V.cliente.tratamento === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    ${campo('Nome completo', 'cliente.nome')}
    ${campo('CPF (para a nota fiscal)', 'cliente.cpf', 'text', 'inputmode="numeric"')}
    <label class="fld">Condição<select data-c="cliente.condicao">${['proprietário', 'proprietária', 'promitente comprador', 'promitente compradora'].map(o => `<option ${V.cliente.condicao === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
    <div class="linha2">${campo('Telefone', 'cliente.telefone', 'tel')}${campo('E-mail', 'cliente.email', 'email')}</div>
    <h2>Imóvel</h2>
    ${campo('Empreendimento', 'imovel.empreendimento')}
    ${campo('Unidade (ex.: Apto 52, Bloco B, vaga 31)', 'imovel.unidade')}
    ${campo('Construtora / incorporadora', 'imovel.construtora')}
    ${campo('Endereço (rua e número)', 'imovel.endereco')}
    <div class="linha2">${campo('Cidade/UF', 'imovel.cidade')}${campo('Área privativa no memorial (m²)', 'imovel.areaMemorial', 'text', 'inputmode="decimal"')}</div>
    <h2>Vistoria</h2>
    ${campo('Data da vistoria', 'vistoria.data', 'date')}
    ${campo('Quem acompanhou (ex.: Sr. João Silva, contratante)', 'vistoria.acompanhantes')}
    ${campo('Representante da construtora (se houver)', 'vistoria.representante')}
    <div class="linha3">${campo('Com energia', 'vistoria.energia', 'check')}${campo('Com água', 'vistoria.agua', 'check')}${campo('Com gás', 'vistoria.gas', 'check')}</div>
    ${campo('Locais não acessados e motivo (se houver)', 'vistoria.naoAcessados', 'area')}
    <h2>Documentos recebidos</h2>
    <div class="linha2">${campo('Memorial descritivo', 'documentos.memorial', 'check')}${campo('Planta da unidade', 'documentos.planta', 'check')}${campo('Manual do proprietário', 'documentos.manual', 'check')}${campo('Projetos executivos', 'documentos.projetos', 'check')}</div>
    <h2>Equipamentos usados</h2>
    <div class="eqs">${EQUIPAMENTOS.map(e => `<label class="chk"><input type="checkbox" data-eq="${e.id}" ${V.equipamentos.includes(e.id) ? 'checked' : ''}> <span>${esc(e.nome)}<small>${esc(e.modelo)}</small></span></label>`).join('')}</div>
    <h2>Responsável técnico</h2>
    ${campo('Nome', 'responsavel.nome')}
    <div class="linha2">${campo('Título', 'responsavel.titulo')}${campo('Registro', 'responsavel.crea')}</div>
    ${V.opcionais.art ? campo('Nº da ART', 'responsavel.art', 'text', 'inputmode="numeric"') : ''}
    <button class="btn prim grande" id="seguir">${V.opcionais.croqui && !V.planta ? 'Continuar: enviar a planta ›' : 'Continuar para os ambientes ›'}</button>
  </main>`;
  ligarAjuda();
  app.querySelectorAll('[data-c]').forEach(el => el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
    const [o, k] = el.dataset.c.split('.');
    V[o][k] = el.type === 'checkbox' ? el.checked : el.value;
    salvar();
    if (el.dataset.c.startsWith('opcionais.')) { const y = scrollY; telaDados(); scrollTo(0, y); }
  }));
  app.querySelectorAll('[data-ti]').forEach(b => b.onclick = () => { V.imovel.tipo = b.dataset.ti; salvar(); const y = scrollY; telaDados(); scrollTo(0, y); });
  app.querySelectorAll('[data-eq]').forEach(el => el.onchange = () => {
    V.equipamentos = EQUIPAMENTOS.map(e => e.id).filter(id => app.querySelector(`[data-eq="${id}"]`).checked); salvar();
  });
  app.querySelector('[data-raiz]').oninput = e => { V.numero = e.target.value; salvar(); };
  $('#seguir').onclick = () => { location.hash = V.opcionais.croqui && !V.planta ? `#/v/${V.id}/planta` : `#/v/${V.id}`; };
}

// ---------- painel ----------
function telaVistoria() {
  const nums = numerarNCs(V);
  const sem = [!V.vistoria.energia && 'energia', !V.vistoria.agua && 'água', !V.vistoria.gas && 'gás'].filter(Boolean);
  const ti = TIPOS_IMOVEL.find(t => t.id === V.imovel.tipo);
  app.innerHTML = `${topo(`${V.imovel.empreendimento || 'Vistoria'} · ${V.imovel.unidade || ''}`, '#/')}
  <main class="pad">
    <a class="cartao fino" href="#/v/${V.id}/dados"><b>Dados da vistoria</b><span>${esc(ti?.nome)} · ${esc(V.cliente.nome || 'preencher contratante')} · ${dataBR(V.vistoria.data)}${sem.length ? ` · <em>sem ${sem.join(', ')}</em>` : ''}</span></a>
    ${V.opcionais.croqui ? `<a class="cartao fino" href="#/v/${V.id}/planta"><b>Planta e croqui</b><span>${V.planta ? `${V.ncs.filter(n => n.croqui).length} de ${V.ncs.length} NC marcadas na planta` : '<b class="t">enviar a planta</b>'}</span></a>` : ''}
    ${V.opcionais.fotosImovel ? `<a class="cartao fino" href="#/v/${V.id}/fotos"><b>Fotos gerais do imóvel</b><span>${V.fotosImovel.length} foto(s) · fachada, acesso, porta</span></a>` : ''}
    ${V.opcionais.art ? `<a class="cartao fino" href="#/v/${V.id}/art"><b>ART</b><span>${V.responsavel.art ? `nº ${esc(V.responsavel.art)}` : 'sem número'} · ${V.artFotos.length} página(s)</span></a>` : ''}
    <h2>Ambientes <small>na ordem do percurso</small></h2>
    <div class="lista">${V.ambientes.map((a, i) => {
      const p = progressoAmbiente(a);
      const nNc = V.ncs.filter(n => n.ambId === a.id).length;
      return `<div class="amb-row"><a class="cartao amb" href="#/v/${V.id}/a/${a.id}">
        <b><span class="sigla">${esc(a.sigla)}</span> ${esc(a.nome)}</b>
        <span class="barra"><i style="width:${p.total ? Math.round(100 * p.feitos / p.total) : 0}%"></i></span>
        <span class="mini">${p.feitos} de ${p.total} itens${nNc ? ` · <b class="t">${nNc} NC</b>` : ''}${a.fotoGeral ? ' · com foto' : ''}</span></a>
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
      <button class="btn prim grande" id="fin">Finalizar e gerar o PDF</button>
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
    baixar(blob, `vistoria_${slug(V.imovel.empreendimento)}_${slug(V.imovel.unidade)}_${V.vistoria.data}.json`);
  };
  $('#del').onclick = () => confirmar('Excluir esta vistoria e as fotos dela deste aparelho? Não dá para desfazer.', 'Excluir', async () => {
    for (const id of todasFotos(V)) await db.excluirFoto(id);
    await db.excluirVistoria(V.id); location.hash = '';
  });
}
const slug = s => String(s || 'imovel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '_');
const todasFotos = v => [...v.ambientes.map(a => a.fotoGeral), ...v.ncs.flatMap(n => n.fotos.map(f => f.id)), ...v.fotosImovel.map(f => f.id), ...v.artFotos.map(f => f.id), v.planta?.id].filter(Boolean);
function baixar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); }

function finalizar() {
  const faltas = [];
  for (const a of V.ambientes) {
    const p = progressoAmbiente(a);
    if (p.feitos < p.total) faltas.push(`${a.nome}: ${p.total - p.feitos} itens sem resposta`);
    if (a.tipo !== 'G' && !a.fotoGeral) faltas.push(`${a.nome}: sem foto geral`);
  }
  const nums = numerarNCs(V);
  for (const n of V.ncs) {
    if (!n.fotos.length) faltas.push(`${nums[n.id]} sem foto`);
    if (V.opcionais.croqui && V.planta && !n.croqui) faltas.push(`${nums[n.id]} sem local no croqui`);
  }
  if (V.opcionais.croqui && !V.planta) faltas.push('Croqui ligado, mas a planta não foi enviada');
  if (V.opcionais.art && !V.responsavel.art) faltas.push('ART ligada, mas sem número');
  if (!V.cliente.nome) faltas.push('Contratante sem nome');
  modal(`<h2>Antes de emitir</h2>${faltas.length
    ? `<p>Encontrei ${faltas.length} pendência(s):</p><ul class="faltas">${faltas.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
       <p class="mini">Ao emitir assim, os itens sem resposta saem como <b>Não avaliado</b> no laudo.</p>`
    : '<p>Tudo preenchido.</p>'}`,
    [{ t: 'Voltar e completar', f: () => {} }, { t: faltas.length ? 'Gerar assim mesmo' : 'Gerar o PDF', prim: true, f: () => { location.hash = `#/v/${V.id}/laudo`; } }]);
}

function modal(html, botoes) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="caixa">${html}<div class="mbot">${botoes.map((b, i) => `<button class="btn ${b.prim ? 'prim' : b.perigo ? 'perigo' : 'sec'}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div></div>`;
  document.body.appendChild(m);
  m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { m.remove(); botoes[b.dataset.i].f(); });
  m.onclick = e => { if (e.target === m) m.remove(); };
  return m;
}
const confirmar = (txt, ok, f) => modal(`<p>${esc(txt)}</p>`, [{ t: 'Cancelar', f: () => {} }, { t: ok, perigo: true, f }]);

// ---------- listas de fotos (imóvel e ART) ----------
function telaListaFotos({ titulo, chaveLista, ajuda, legendaPh, extra = '' }) {
  const lista = V[chaveLista];
  app.innerHTML = `${topo(titulo, `#/v/${V.id}`)}
  <main class="pad form">
    <p class="mini">${ajuda}</p>
    ${extra}
    <div class="fotos">${lista.map((f, i) => `<figure><img data-foto="${f.id}" alt="">
      <input class="leg" data-leg="${i}" value="${esc(f.leg)}" placeholder="${legendaPh}">
      <button class="x" data-xf="${i}" aria-label="Excluir foto">×</button></figure>`).join('')}</div>
    <div class="linha2">
      <label class="btn prim">Tirar foto<input type="file" accept="image/*" capture="environment" id="cam" hidden></label>
      <label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="gal" hidden></label>
    </div>
    <a class="btn prim grande" href="#/v/${V.id}">Concluir ›</a>
  </main>`;
  app.querySelectorAll('[data-foto]').forEach(img => urlFoto(img.dataset.foto).then(u => img.src = u));
  app.querySelectorAll('[data-leg]').forEach(el => el.oninput = () => { lista[el.dataset.leg].leg = el.value; salvar(); });
  app.querySelectorAll('[data-xf]').forEach(b => b.onclick = () => confirmar('Excluir esta foto?', 'Excluir', () => {
    const [f] = lista.splice(+b.dataset.xf, 1); db.excluirFoto(f.id); salvar(); rota();
  }));
  const add = async files => { for (const f of files) { const id = db.uid(); await db.salvarFoto(id, await db.prepararFoto(f)); lista.push({ id, leg: '' }); } salvar(); rota(); };
  $('#cam').onchange = e => add(e.target.files);
  $('#gal').onchange = e => add(e.target.files);
  const art = $('#artnum'); if (art) art.oninput = () => { V.responsavel.art = art.value; salvar(); };
}
const telaFotosImovel = () => telaListaFotos({ titulo: 'Fotos gerais do imóvel', chaveLista: 'fotosImovel', ajuda: 'Fachada do prédio ou da casa, acesso, porta da unidade, medidores. Saem no item 4 do laudo.', legendaPh: 'Legenda (ex.: fachada principal)' });
const telaArt = () => telaListaFotos({ titulo: 'ART', chaveLista: 'artFotos', ajuda: 'Fotografe ou envie um print de cada página da ART. Saem no Anexo A, uma página por imagem.', legendaPh: 'Página (opcional)',
  extra: `<label class="fld">Nº da ART<input id="artnum" value="${esc(V.responsavel.art)}" inputmode="numeric"></label>` });

// ---------- planta e croqui ----------
async function telaPlanta() {
  const nums = numerarNCs(V);
  app.innerHTML = `${topo('Planta e croqui', `#/v/${V.id}`)}
  <main class="pad form">
    <p class="mini">Envie a planta de vendas ou a planta do projeto como imagem (foto ou print do PDF). Em cada ficha de NC, toque em "Marcar na planta". O croqui sai no Anexo B, sem escala.</p>
    ${V.planta ? `<div class="planta" id="pl"><img id="plimg" alt="Planta">${V.ncs.filter(n => n.croqui).map(n => `<span class="pino" style="left:${n.croqui.x * 100}%;top:${n.croqui.y * 100}%">${nums[n.id].slice(3)}</span>`).join('')}</div>` : '<div class="semfoto">Nenhuma planta enviada</div>'}
    <div class="linha2">
      <label class="btn prim">${V.planta ? 'Trocar a planta' : 'Enviar a planta'}<input type="file" accept="image/*" id="plin" hidden></label>
      <a class="btn sec" href="#/v/${V.id}">Ir para os ambientes ›</a>
    </div>
  </main>`;
  if (V.planta) $('#plimg').src = await urlFoto(V.planta.id);
  $('#plin').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (V.planta) await db.excluirFoto(V.planta.id);
    const id = db.uid(); await db.salvarFoto(id, await db.prepararFoto(f, 2400));
    V.planta = { id }; salvar(); telaPlanta();
  };
}

// Marcar o local da NC tocando na planta (tela cheia)
async function marcarNaPlanta(n, num, aoFim) {
  const nums = numerarNCs(V);
  const m = document.createElement('div');
  m.className = 'tela-cheia';
  m.innerHTML = `<div class="tc-topo"><b>Toque no local da ${num}</b><button class="btn sec" id="tcx">Fechar</button></div>
    <div class="tc-corpo"><div class="planta" id="tcp"><img id="tci" alt="Planta">
    ${V.ncs.filter(x => x.croqui && x !== n).map(x => `<span class="pino outro" style="left:${x.croqui.x * 100}%;top:${x.croqui.y * 100}%">${nums[x.id].slice(3)}</span>`).join('')}
    ${n.croqui ? `<span class="pino" id="atual" style="left:${n.croqui.x * 100}%;top:${n.croqui.y * 100}%">${num.slice(3)}</span>` : ''}</div></div>`;
  document.body.appendChild(m);
  m.querySelector('#tci').src = await urlFoto(V.planta.id);
  m.querySelector('#tcx').onclick = () => { m.remove(); aoFim(); };
  m.querySelector('#tcp').onclick = e => {
    const r = e.currentTarget.getBoundingClientRect();
    n.croqui = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    salvar(); m.remove(); aoFim(); toast(`${num} marcada na planta.`);
  };
}

// ---------- checklist ----------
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
      <label class="btn sec">${a.fotoGeral ? 'Trocar foto geral' : 'Foto geral do ambiente'}<input type="file" accept="image/*" capture="environment" id="fgin" hidden></label></div>` : ''}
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
    if (V.ncs.some(n => n.ambId === a.id)) return modal('<p>Este ambiente tem NCs. Exclua as fichas antes.</p>', [{ t: 'Fechar', prim: true, f: () => {} }]);
    confirmar(`Excluir o ambiente "${a.nome}"?`, 'Excluir', () => { V.ambientes = V.ambientes.filter(x => x !== a); salvar(); location.hash = `#/v/${V.id}`; });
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
    confirmar(`Marcar ${rest.length} item(ns) restante(s) de "${g.nome}" como Conforme?`, 'Marcar', () => { rest.forEach(i => a.itens[i.id] = { s: 'C' }); salvar(); telaAmbiente(ambId); });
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
  const aplicar = () => {
    a.itens[itemId] = { ...(a.itens[itemId] || {}), s };
    if (s === 'NA' && !a.itens[itemId].motivo) a.itens[itemId].motivo = MOTIVOS_NA[0];
    if (s === 'NC' && !V.ncs.some(n => n.ambId === a.id && n.itemId === itemId)) {
      const it = acharItem(itemId);
      const novo = { id: db.uid(), ambId: a.id, itemId, titulo: it.nc, destaque: it.d || '', descricao: '', descManual: false,
        requisito: it.ref || '', medida: '', medida2: '', unidade: it.medida || '', local: '', fotos: [], croqui: null, criadoEm: new Date().toISOString() };
      V.ncs.push(novo); salvar();
      location.hash = `#/v/${V.id}/nc/${novo.id}`;
      return;
    }
    salvar(); telaAmbiente(a.id);
  };
  if (atual === 'NC' && s !== 'NC' && nc) {
    return confirmar('Este item tem uma ficha de NC. Trocar o status exclui a ficha e as fotos dela. Continuar?', 'Trocar', () => {
      nc.fotos.forEach(f => db.excluirFoto(f.id)); V.ncs = V.ncs.filter(n => n !== nc); aplicar();
    });
  }
  aplicar();
}

// Descrição automática: título + ambiente + local (até a pessoa editar à mão)
export function descricaoAuto(n, a) {
  const t = n.titulo ? n.titulo.charAt(0).toLowerCase() + n.titulo.slice(1) : '…';
  const onde = a.tipo === 'G' ? '' : ` no ambiente ${a.nome}`;
  return `Constatou-se ${t}${onde}${n.local ? `, ${n.local}` : ''}.`;
}

// ---------- ficha da NC ----------
function telaNC(ncId) {
  const n = V.ncs.find(x => x.id === ncId);
  if (!n) { location.hash = `#/v/${V.id}`; return; }
  const a = V.ambientes.find(x => x.id === n.ambId);
  const it = acharItem(n.itemId) || {};
  const num = numerarNCs(V)[n.id];
  const un = n.unidade || it.medida || '';
  const temMedida = !!(it.medida || n.medida || n.mostrarMedida);
  if (!n.descManual) n.descricao = descricaoAuto(n, a);

  app.innerHTML = `${topo(`${num} · ${a.sigla}`, `#/v/${V.id}/a/${a.id}`)}
  <main class="pad form">
    <p class="mini">${esc(a.nome)} · ${esc(it.grupo || '')}</p>
    <label class="fld"><span class="rot">Título ${btnI('titulo')}</span><input data-n="titulo" value="${esc(n.titulo)}"></label>
    <label class="fld"><span class="rot">Local exato ${btnI('local')}</span><input data-n="local" value="${esc(n.local)}" placeholder="ex.: junto ao ralo do box"></label>
    <label class="fld"><span class="rot">Descrição no laudo ${btnI('descricao')}</span><textarea data-n="descricao" rows="3">${esc(n.descricao)}</textarea></label>
    ${n.descManual ? '<button class="btn link" id="refaz">Refazer a descrição automática</button>' : ''}
    <label class="fld"><span class="rot">Requisito de referência (norma ou memorial) ${btnI('requisito')}</span><textarea data-n="requisito" rows="2" placeholder="ex.: ABNT NBR 13753, item 4.4.3; memorial descritivo, item 5.2">${esc(n.requisito)}</textarea></label>
    ${temMedida ? `<div class="bloco"><span class="rot"><span>${esc(it.mlabel || 'Valor medido')}${it.instr ? `<br><small>com ${esc(it.instr)}</small>` : ''}</span> ${btnI('medida')}</span>
      <div class="linha2"><input data-n="medida" id="medida" value="${esc(n.medida)}" inputmode="decimal" placeholder="valor"><input data-n="unidade" value="${esc(un)}" placeholder="unidade (m, mm, %)"></div>
      ${it.extra ? `<label class="fld">${esc(it.extra)}<input data-n="medida2" value="${esc(n.medida2)}" inputmode="decimal"></label>` : ''}
      ${un === 'm' ? `<button class="btn sec" id="trena">${trena.conectada() ? 'Medir com a trena' : 'Conectar a trena Bosch'}</button><p class="mini" id="trmsg">${trena.conectada() ? `Conectada: ${esc(trena.nome())}. Meça pelo botão da trena ou toque acima.` : 'Feche o MeasureOn, ligue a trena e toque em "Parear" na janela que abrir.'}</p>` : ''}
    </div>` : '<button class="btn link" id="addmed">+ Registrar uma medida</button>'}
    <div class="fld"><span class="rot">Destaque ${btnI('destaque')}</span>
      <div class="sts tres">${[['', 'Nenhum'], ['uso', 'USO'], ['seg', 'SEGURANÇA']].map(([k, t]) => `<button class="st ${n.destaque === k ? 'on' : ''}" data-d="${k}">${t}</button>`).join('')}</div>
    </div>
    ${V.opcionais.croqui ? `<div class="bloco"><span class="rot">Local no croqui ${btnI('croqui')}</span>
      ${V.planta ? `<button class="btn sec" id="marcar">${n.croqui ? 'Mudar o local na planta' : 'Marcar na planta'}</button>${n.croqui ? '<p class="mini">Local marcado ✓</p>' : ''}`
        : `<a class="btn sec" href="#/v/${V.id}/planta">Enviar a planta primeiro</a>`}</div>` : ''}
    <h2>Fotos <small>${n.fotos.length}</small> ${btnI('fotos')}</h2>
    <div class="fotos">${n.fotos.map((f, i) => `<figure><img data-foto="${f.id}" alt="Foto ${i + 1}">
      <input class="leg" data-leg="${i}" value="${esc(f.leg)}" placeholder="Legenda (opcional)">
      <button class="x" data-xf="${i}" aria-label="Excluir foto">×</button></figure>`).join('')}</div>
    <div class="linha2">
      <label class="btn prim">Tirar foto<input type="file" accept="image/*" capture="environment" id="cam" hidden></label>
      <label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="gal" hidden></label>
    </div>
    <p class="mini">Marcação sobre a foto com a S Pen entra no protótipo 2.</p>
    <a class="btn prim grande" href="#/v/${V.id}/a/${a.id}">Concluir ficha ›</a>
  </main>`;
  ligarAjuda();

  const desc = app.querySelector('[data-n="descricao"]');
  app.querySelectorAll('[data-n]').forEach(el => el.oninput = () => {
    n[el.dataset.n] = el.value;
    if (el === desc) n.descManual = true;
    else if (!n.descManual && (el.dataset.n === 'titulo' || el.dataset.n === 'local')) { n.descricao = descricaoAuto(n, a); desc.value = n.descricao; }
    salvar();
  });
  const refaz = $('#refaz'); if (refaz) refaz.onclick = () => { n.descManual = false; salvar(); telaNC(ncId); };
  const addmed = $('#addmed'); if (addmed) addmed.onclick = () => { n.mostrarMedida = true; telaNC(ncId); };
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { n.destaque = b.dataset.d; salvar(); app.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('on', x === b)); });
  app.querySelectorAll('[data-foto]').forEach(img => urlFoto(img.dataset.foto).then(u => img.src = u));
  app.querySelectorAll('[data-leg]').forEach(el => el.oninput = () => { n.fotos[el.dataset.leg].leg = el.value; salvar(); });
  app.querySelectorAll('[data-xf]').forEach(b => b.onclick = () => confirmar('Excluir esta foto?', 'Excluir', () => {
    const [f] = n.fotos.splice(+b.dataset.xf, 1); db.excluirFoto(f.id); salvar(); telaNC(ncId);
  }));
  const addFotos = async files => {
    for (const f of files) { const id = db.uid(); await db.salvarFoto(id, await db.prepararFoto(f)); n.fotos.push({ id, leg: '' }); }
    salvar(); telaNC(ncId);
  };
  $('#cam').onchange = e => addFotos(e.target.files);
  $('#gal').onchange = e => addFotos(e.target.files);
  const mk = $('#marcar'); if (mk) mk.onclick = () => marcarNaPlanta(n, num, () => telaNC(ncId));

  const bt = $('#trena');
  if (bt) {
    // Uma única função recebe a medida e só altera o campo: nada de redesenhar a tela
    trena.receberEm(m => {
      const campoM = document.getElementById('medida');
      if (!campoM) return;
      n.medida = m.toFixed(3).replace('.', ','); n.unidade = 'm';
      campoM.value = n.medida; salvar();
      if (navigator.vibrate) navigator.vibrate(60);
      toast(`Medida recebida: ${n.medida} m`);
    });
    bt.onclick = async () => {
      const msg = $('#trmsg');
      try {
        if (!trena.conectada()) {
          bt.disabled = true; msg.textContent = 'Procurando a trena… toque em "Parear" na janela que abrir.';
          await trena.conectar();
          bt.textContent = 'Medir com a trena'; msg.textContent = `Conectada: ${trena.nome()}. Meça pelo botão da trena ou toque acima.`;
        } else { await trena.medir(); }
      } catch (e) {
        msg.textContent = e.name === 'NotFoundError' ? 'Nenhuma trena escolhida.' : `Não foi possível usar a trena: ${e.message}`;
      } finally { bt.disabled = false; }
    };
  }
}

// ---------- laudo em PDF ----------
async function telaLaudo() {
  const nome = `Laudo ${V.numero.replace(/\//g, '_')} ${V.revisao} - ${V.imovel.empreendimento} ${V.imovel.unidade}`.replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.pdf';
  app.innerHTML = `${topo('Laudo em PDF', `#/v/${V.id}`)}
  <main class="pad">
    <div class="gerando" id="ger"><div class="spin"></div><p id="etapa">Preparando o laudo…</p></div>
    <div id="pronto" hidden>
      <div class="cartao"><b>${esc(nome)}</b><span id="info"></span></div>
      <button class="btn prim grande" id="compartilhar">Abrir no Samsung Notes / compartilhar</button>
      <button class="btn sec grande" id="baixar">Salvar na pasta Downloads</button>
      <button class="btn sec" id="ver">Ver o PDF</button>
      <p class="mini">"Compartilhar" abre a lista de apps do celular: escolha Samsung Notes, Drive, WhatsApp ou e-mail.</p>
    </div>
  </main>`;
  try {
    const { gerarPDF } = await import('./pdf.js');
    const blob = await gerarPDF(V, { lerFoto: id => db.lerFoto(id), etapa: t => { const e = $('#etapa'); if (e) e.textContent = t; } });
    const arq = new File([blob], nome, { type: 'application/pdf' });
    $('#ger').hidden = true; $('#pronto').hidden = false;
    $('#info').textContent = `${(blob.size / 1048576).toFixed(1).replace('.', ',')} MB`;
    $('#compartilhar').onclick = async () => {
      if (navigator.canShare && navigator.canShare({ files: [arq] })) {
        try { await navigator.share({ files: [arq], title: nome }); } catch (e) { if (e.name !== 'AbortError') toast('Não foi possível compartilhar. Use "Salvar na pasta Downloads".'); }
      } else { baixar(blob, nome); toast('Este navegador não compartilha arquivos; o PDF foi salvo em Downloads.'); }
    };
    $('#baixar').onclick = () => { baixar(blob, nome); toast('PDF salvo em Downloads.'); };
    $('#ver').onclick = () => { location.href = URL.createObjectURL(blob); };
  } catch (e) {
    console.error(e);
    $('#ger').innerHTML = `<p>Não foi possível gerar o PDF: ${esc(e.message)}</p>`;
  }
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
rota();
