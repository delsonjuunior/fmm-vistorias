// Empresa: página de entrada com o resumo de cada parte e as telas de dados, equipe e equipamentos. Cada campo grava na hora.
import { PALETAS, temaAtual, guardarTema } from './tema.js';
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import { assinar } from './desenho.js';
import { padraoDaEmpresa } from './layout.js';
import { cfgIA, nomeIA } from './ia.js';
import { CONFERIDO } from './normas.js';
import { QUANDO, quandoDe, doApp } from './caso.js';
import { esc, campo, area, chave, chips, dinheiro, ligarCampos } from './campos.js';
import { naTela, guardarFoto, andamento, naoGravou } from './guarda.js';
import { lerChave } from './pix.js';
import { lerTag } from './link.js';
import { telaModelos } from './telamodelos.js';
import { linhaConta } from './telaonline.js';
import { estadoDe, novoDe } from './telausuarios.js';
import { situacao } from './sinc.js';
import { online, ondeFica, veValores, daGestao, soLer, pode } from './acesso.js';

const cheio = s => String(s ?? '').trim() !== '', pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const CARGOS = ['Engenheiro Civil', 'Engenheira Civil', 'Arquiteto e Urbanista', 'Arquiteta e Urbanista', 'Técnico em Edificações', 'Técnica em Edificações', 'Engenheiro de Segurança do Trabalho', 'Engenheira de Segurança do Trabalho', 'Tecnólogo em Construção Civil', 'Tecnóloga em Construção Civil'];
const FALTA = [['cnpj', 'CNPJ'], ['endereco', 'endereço'], ['telefone', 'telefone'], ['email', 'e-mail'], ['cidade', 'cidade'], ['pix', 'chave PIX']];
let C = null;
const gravar = E => { cfg.salvar(E); const s = document.querySelector('#salvo'); if (s) s.textContent = 'salvo ✓'; };
const calib = e => { if (!cheio(e.calVal)) return null; const d = G.entre(G.hojeISO(), e.calVal); return { d, t: d < 0 ? `calibração vencida em ${G.dataBR(e.calVal)}` : `calibração até ${G.dataBR(e.calVal)}`, al: d <= G.CALIBRA_AVISO }; };
const rtDe = E => E.engenheiros.find(g => g.id === E.rtId) || E.engenheiros[0] || {};

export function telaEmpresa(ctx, sub) { C = ctx; const E = cfg.ler(); return ({ dados: telaDados, equipe: telaEquipe, equipamentos: telaEquip, modelos: () => telaModelos(C) }[sub] || telaResumo)(E); }

// ---------- página de entrada ----------
function telaResumo(E) {
  const falta = FALTA.filter(([k]) => !cheio(E[k]) && (k !== 'pix' || veValores())).map(x => x[1]), rt = rtDe(E), eq = E.equipamentos, venc = eq.map(calib).filter(c => c?.al).length, c = cfgIA(E);
  const semAss = E.engenheiros.filter(g => !g.assinaturaId).length;
  const linha = (h, t, s, al = '', k = '') => `<a class="cartao emp-l" href="#/${k || `empresa/${h}`}" ${k && `data-l="${k}"`}><span><b>${t}</b><span>${esc(s)}</span>${al ? `<em>${esc(al)}</em>` : ''}</span><i aria-hidden="true">›</i></a>`;
  C.app.innerHTML = `${C.topo('Empresa')}<main class="pad form">
    <div class="emp-cab"><img id="logoimg" alt="Logo da empresa"><div><b>${esc(E.nome || 'Nome da empresa')}</b><span>${esc([E.cidade, E.telefone].filter(cheio).join(' · '))}</span></div></div>
    <p class="mini">O que está aqui entra em todos os laudos e propostas. Fica guardado ${ondeFica()}.</p>
    <h2>Cadastro</h2>
    ${linha('dados', 'Dados, logo e cores', [E.site, E.email].filter(cheio).join(' · ') || 'nome, contato, logo, cores e o texto de apresentação', falta.length ? `Falta: ${falta.join(', ')}` : '')}
    ${linha('equipe', 'Responsável técnico e equipe', E.engenheiros.length > 1 ? `${rt.nome || 'Sem nome'} e mais ${E.engenheiros.length - 1}` : rt.nome || 'Cadastre quem assina', semAss ? (E.engenheiros.length > 1 ? `${semAss} sem assinatura salva` : 'Sem assinatura salva') : '')}
    ${linha('equipamentos', 'Equipamentos', pl(eq.length, 'cadastrado', 'cadastrados'), venc ? `${pl(venc, 'calibração vencida ou perto de vencer', 'calibrações vencidas ou perto de vencer')}` : '')}
    ${online() && daGestao() ? linha('', 'Usuários', 'Quem entra no app, o que cada pessoa pode usar e até quando', '', 'usuarios') : ''}
    ${linha('', online() ? 'Minha conta' : 'Login e conta online', 'Cada pessoa com a sua senha, e os mesmos dados em todos os aparelhos', '', 'conta')}
    <h2>Laudo</h2>
    ${linha('layout', 'Layout do laudo', padraoDaEmpresa(E).nome)}
    ${linha('modelos', 'Modelos de ficha', E.modelos?.length ? pl(E.modelos.length, 'texto guardado', 'textos guardados') : 'Nenhum ainda: guarde a partir de uma ficha')}
    ${linha('normas', 'Normas citadas', `Edições conferidas em ${G.dataBR(CONFERIDO)}`)}
    ${linha('ia', 'Inteligência artificial', c.uso === false ? 'Desligada' : nomeIA(E) || 'Rascunho e conferência de textos, sem dados do cliente')}</main>`;
  logo(E); linhaConta().then(({ cl, t }) => { const cx = C.app.querySelector('[data-l="conta"] > span'); if (!cx) return; if (cl === 'at') cx.insertAdjacentHTML('beforeend', `<em>${esc(t)}</em>`); else cx.querySelector('span').textContent = t; });
}
// a empresa cliente sem logo mostra só o aviso: o logo da FMM é da FMM
async function logo(E) { const i = document.querySelector('#logoimg'); if (!i) return; if (!E.logoId && cfg.ehCliente()) { const s = document.createElement('span'); s.className = 'mini'; s.textContent = 'Sem logo'; return i.replaceWith(s); } i.src = E.logoId ? await C.urlFoto(E.logoId) : 'assets/fmm-logo-completo-terracota.svg'; }

// ---------- dados, logo e apresentação ----------
function telaDados(E) {
  const refaz = () => { const y = scrollY; telaDados(E); scrollTo(0, y); };
  C.app.innerHTML = `${C.topo('Dados da empresa', '#/empresa')}<main class="pad form" id="ed">
    ${campo(E, 'nome', 'Nome (como aparece no laudo)')}${campo(E, 'razao', 'Razão social (opcional)')}
    <label class="fld"><span>CNPJ</span><input data-f="cnpj" data-mask="doc" value="${esc(E.cnpj)}" inputmode="numeric" placeholder="00.000.000/0000-00"><small class="dica-doc mini"></small></label>
    <div class="linha2"><label class="fld"><span>Telefone</span><input type="tel" data-f="telefone" data-mask="tel" value="${esc(E.telefone)}"></label>${campo(E, 'cidade', 'Cidade/UF')}</div>
    ${campo(E, 'email', 'E-mail', 'autocapitalize="off"', 'email')}${campo(E, 'site', 'Site', 'autocapitalize="off" inputmode="url"')}${campo(E, 'endereco', 'Endereço (opcional)')}
    ${veValores() ? `<h2>Para receber</h2>
    ${campo(E, 'pix', 'Chave PIX', 'autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="CNPJ, celular, e-mail ou chave aleatória"')}<p class="mini" id="pixt" role="status"></p>
    ${campo(E, 'pixNome', 'Nome de quem recebe, como aparece no banco', `placeholder="${esc(E.razao || E.nome || '')}"`)}
    <div class="linha2">${campo(E, 'banco', 'Banco (opcional)')}${campo(E, 'agencia', 'Agência (opcional)', 'autocomplete="off"')}</div>${campo(E, 'conta', 'Conta (opcional)', 'autocomplete="off"')}
    <p class="mini">Entram nas cobranças, no QR Code e na proposta completa. Ficam ${ondeFica()}. Confira com atenção: o app não tem como saber se a chave é a sua.</p>
    <h2>Link de pagamento do cartão</h2>
    ${campo(E, 'linkTag', 'InfiniteTag da empresa', 'autocapitalize="off" autocomplete="off" spellcheck="false" inputmode="email" placeholder="ex.: minhaempresa"')}<p class="mini" id="tagt" role="status"></p>
    <details class="mais"><summary>Como preparar a conta da InfinitePay</summary><ol class="lista-s"><li>A InfiniteTag é o nome da empresa na InfinitePay. Ela aparece no perfil do aplicativo, com um cifrão na frente.</li><li>Nas configurações do Checkout, ligue "Habilitar checkout integrado". Sem isso, o app não consegue criar o link.</li><li>Em "Parcelamento e taxas", escolha até quantas vezes a empresa paga a taxa. Use o mesmo número que está em <a class="t" href="#/gestao/precos/tabela">Preços</a>.</li></ol></details>
    <h2>Nota fiscal</h2>
    <div class="chaves">${chave(E, 'nota', 'Emitir nota fiscal de todo serviço', 'cada recebimento novo já nasce com a nota a emitir')}</div>` : ''}
    <h2>Depois da entrega</h2>
    ${campo(E, 'linkAval', 'Endereço para o cliente avaliar a empresa (opcional)', 'autocapitalize="off" autocomplete="off" spellcheck="false" inputmode="url" placeholder="ex.: https://g.page/r/…/review"')}
    <p class="mini" id="avalt" role="status"></p>
    <p class="mini">O que o app deve lembrar quando a entrega for registrada:</p>
    <div class="chaves">${chave(E, 'posApr', 'Apresentar o laudo', 'dois dias úteis depois')}${chave(E, 'posArt', 'Dar baixa na ART', 'três dias úteis depois')}${chave(E, 'posAval', 'Pedir uma avaliação', 'uma semana depois')}${chave(E, 'posVolta', 'Voltar a falar com o cliente', 'de um a seis meses depois, conforme o serviço')}</div>
    <h2>Logo e cores</h2>
    <div class="idv"><div class="logo-prev"><img id="logoimg" alt="Logo"></div><div class="form">
      <label class="btn sec">Trocar o logo<input type="file" accept="image/*" id="logoin" hidden></label>
      ${E.logoId ? `<button class="btn link" id="logorem">${cfg.ehCliente() ? 'Tirar o logo' : 'Voltar ao logo FMM'}</button>` : '<p class="mini">PNG ou JPG. Prefira PNG com fundo transparente.</p>'}</div></div>
    <p class="mini"><b>No laudo, na proposta e nos outros PDFs</b></p><div class="linha2">${campo(E, 'cor', 'Cor principal (títulos, tabelas)', '', 'color')}${campo(E, 'cor2', 'Cor secundária (onda, destaques)', '', 'color')}</div>
    <div class="chips">${PALETAS.map(([n, c], i) => `<button type="button" class="chip" data-pal="${i}"><i class="bola" style="background:${c}"></i>${n}</button>`).join('')}</div>
    <button class="btn link" id="coresPad">${cfg.ehCliente() ? 'Voltar às cores do começo' : 'Voltar às cores FMM'}</button>
    <p class="mini"><b>Nas telas do app, neste aparelho</b></p><div class="chips">${PALETAS.map(([n, c], i) => { const on = (temaAtual() || PALETAS[0][1]).toLowerCase() === c.toLowerCase(); return `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-tela="${i}"><i class="bola" style="background:${c}"></i>${n}</button>`; }).join('')}</div>
    <h2>Apresentação</h2>
    ${area(E, 'apresentacao', 'Primeiro parágrafo da página "Apresentação" do laudo', 'rows="5"').replace('rows="2"', '')}
    <p class="mini">O app troca {empresa}, {do(a)}, {responsável} e {registro} pelos dados.</p>
    <div class="cx"><h2>Como sai no laudo</h2><p id="prev">${esc(cfg.textoApresentacao(E))}</p></div></main>`;
  const verPix = () => { if (C.$('#pixt')) { const k = lerChave(E.pix), t = C.$('#pixt'); t.textContent = !k ? '' : k.erro || `Reconhecida como ${k.tipo === 'aleatória' ? 'chave aleatória' : k.tipo}${k.v === E.pix.trim() ? '' : `: ${k.v}`}${k.duvida ? '. Se for um celular, escreva com o DDD entre parênteses.' : ' ✓'}`; t.classList.toggle('t', !!k?.erro); const g = lerTag(E.linkTag), y = C.$('#tagt'); y.textContent = !g ? 'Com ela, o app cria o link de cada cobrança já com o valor.' : g.erro || `Página da empresa: infinitepay.io/${g.tag}`; y.classList.toggle('t', !!g?.erro); } const av = (E.linkAval || '').trim(), z = C.$('#avalt'), ruim = av && !/^https:\/\/[^\s/]+\.[^\s]+$/i.test(av); z.textContent = !av ? 'No Google, abra o Perfil da Empresa e procure a opção de pedir avaliações: ela mostra o endereço para copiar.' : ruim ? 'O endereço precisa começar com https:// e não pode ter espaço.' : 'Entra na mensagem em que você pede a avaliação.'; z.classList.toggle('t', !!ruim); };
  const cx = C.$('#ed'); C.mascarar(cx); ligarCampos(cx, E, () => { gravar(E); C.$('#prev').textContent = cfg.textoApresentacao(E); verPix(); }); logo(E); verPix();
  C.$('#logoin').onchange = async e => {
    const f = e.target.files[0], volta = naTela(refaz); if (!f) return; let id = null;
    if (f.type === 'image/png') { id = db.uid(); try { await db.salvarFoto(id, f); } catch (x) { return naoGravou(x, 'O logo'); } } else id = await guardarFoto(f, 1200);   // PNG fica como está, para não perder o fundo transparente
    if (!id) return; const ant = E.logoId; E.logoId = id; gravar(E); if (ant) await db.excluirFoto(ant); volta();
  };
  if (C.$('#logorem')) C.$('#logorem').onclick = async () => { await db.excluirFoto(E.logoId); E.logoId = null; gravar(E); refaz(); };
  cx.querySelectorAll('[data-tela]').forEach(b => { b.onclick = () => { guardarTema(+b.dataset.tela ? PALETAS[b.dataset.tela][1] : ''); refaz(); }; });
  cx.querySelectorAll('[data-pal]').forEach(b => b.onclick = () => { const p = PALETAS[b.dataset.pal]; E.cor = p[1]; E.cor2 = p[2]; gravar(E); refaz(); });
  C.$('#coresPad').onclick = () => { const p = cfg.padrao(); E.cor = p.cor; E.cor2 = p.cor2; gravar(E); refaz(); }; soLer(cx, 'nome');
}

// ---------- responsável técnico e equipe ----------
function telaEquipe(E, aberto = '') {
  const refaz = (a = '') => { const y = scrollY; telaEquipe(E, a); scrollTo(0, y); }, rt = rtDe(E), um = E.engenheiros.length === 1, meu = cfg.eu(E);
  C.app.innerHTML = `${C.topo('Responsável técnico e equipe', '#/empresa')}<main class="pad form">
    <p class="mini">O responsável técnico aparece em todos os laudos: apresentação, folha de controle e assinatura. Quem fez a vistoria, se for outra pessoa, aparece e assina ao lado.</p>
    ${online() ? `<p class="mini">A assinatura não vai para a conta: cada pessoa cria a sua no aparelho em que emite.${daGestao() ? ' Quem entra no app, e o que cada um vê, fica em <a class="t" href="#/usuarios">Usuários</a>.' : ''}</p>` : ''}<datalist id="cargos">${CARGOS.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    ${E.engenheiros.map((g, i) => { const eRt = rt === g; return `<details class="cartao ctt" data-g="${g.id}" ${um || aberto === g.id ? 'open' : ''}><summary><span class="av p">${esc((g.nome || '?').trim().split(/\s+/).filter((x, j, l) => !j || j === l.length - 1).map(x => x[0]).join('').toUpperCase())}</span><span class="cli-t"><b>${esc(g.nome || 'Sem nome')}</b><span>${esc([g.titulo, eRt ? (/engenheira|arquiteta|tecnóloga|técnica/i.test(g.titulo) ? 'responsável técnica' : 'responsável técnico') : '', meu?.id === g.id && !um ? 'usa este aparelho' : !i && !um && !meu ? 'padrão dos laudos novos' : ''].filter(cheio).join(' · ') || 'toque para preencher')}</span></span></summary>
      <div class="form">${campo(g, 'nome', 'Nome completo')}${campo(g, 'titulo', 'Cargo', 'list="cargos" placeholder="ex.: Engenheira Civil"')}${campo(g, 'crea', 'Registro profissional', 'placeholder="ex.: CREA-SP nº …, CAU nº …"')}${campo(g, 'email', 'E-mail', 'placeholder="o que a pessoa usa" autocapitalize="off" spellcheck="false"', 'email')}<p class="mini" data-ace="${g.id}" hidden></p>
        <div class="fld"><span class="rot">Assinatura ${C.btnI('assinatura')}</span><div class="ass-prev">${g.assinaturaId ? `<img data-ass="${g.assinaturaId}" alt="Assinatura de ${esc(g.nome)}">` : '<span class="mini">Sem assinatura salva</span>'}</div></div>
        <button class="btn sec" data-assina>${g.assinaturaId ? 'Assinar de novo' : 'Criar a assinatura'}</button>
        ${um ? '' : `<div class="chaves">${chave({ eu: meu?.id === g.id }, 'eu', 'Usa este aparelho', 'os laudos novos daqui já começam com esta pessoa')}</div><div class="chaves">${chave({ rt: eRt }, 'rt', 'Responsável técnico da empresa', eRt ? 'para trocar, ligue em outra pessoa' : '')}${eRt ? '' : chave(g, 'assinaSozinho', 'Pode assinar o laudo sem o responsável técnico', 'use só com a autorização de quem responde pela empresa')}</div>
        <div class="linha2 bts">${i && !meu ? '<button class="btn sec" data-padrao>Usar nos laudos novos</button>' : ''}${eRt ? '' : '<button class="btn sec perigo" data-rem>Remover</button>'}</div>`}</div></details>`; }).join('')}
    <button class="btn sec" id="enadd">+ Adicionar profissional</button></main>`;
  C.app.querySelectorAll('[data-g]').forEach(d => {
    const g = E.engenheiros.find(x => x.id === d.dataset.g), q = s => d.querySelector(s), i = E.engenheiros.indexOf(g); let nome = g.nome;
    ligarCampos(d, g, k => { if (k === 'eu') { cfg.sou(g.eu ? g.id : ''); delete g.eu; return; } if (k === 'rt') { delete g.rt; E.rtId = g.id; delete g.assinaSozinho; } gravar(E); }, k => { if (k === 'rt' || k === 'eu' || k === 'nome' && nome !== g.nome) { nome = g.nome; refaz(g.id); } });
    q('[data-assina]').onclick = async () => { const r = await assinar({ nome: `${esc(g.nome)} · ${esc(g.crea)}`, semPadrao: true }); if (!r?.blob) return; if (g.assinaturaId) await db.excluirFoto(g.assinaturaId); g.assinaturaId = db.uid(); await db.salvarFoto(g.assinaturaId, r.blob); g.assinaturaMeta = r.meta || null; gravar(E); refaz(g.id); };
    if (q('[data-padrao]')) q('[data-padrao]').onclick = () => { E.engenheiros.splice(i, 1); E.engenheiros.unshift(g); gravar(E); refaz(g.id); C.toast('Entra nos próximos laudos.'); };
    if (q('[data-rem]')) q('[data-rem]').onclick = () => C.confirmar(`Remover ${g.nome || 'esta pessoa'} da lista? Os laudos já feitos não mudam.`, 'Remover', () => { E.engenheiros.splice(i, 1); if (g.assinaturaId) db.excluirFoto(g.assinaturaId); gravar(E); refaz(); });
  });
  C.app.querySelectorAll('[data-ass]').forEach(m => C.urlFoto(m.dataset.ass).then(u => { m.src = u; }));
  if (online() && daGestao()) situacao().then(S => { const l = (S.equipe || []).filter(p => !p.saiu); C.app.querySelectorAll('[data-ace]').forEach(x => {   // para a gestão: quem da equipe já entra no app
    const g = E.engenheiros.find(y => y.id === x.dataset.ace), p = l.find(y => y.eng === x.dataset.ace), [c, t] = p ? estadoDe(p) : ['', '']; if (!g || (!p && !cheio(g.nome))) return;
    x.innerHTML = p ? `${esc(c === 'ok' ? `Entra no app, ${t.toLowerCase()}` : t)}. <a class="t" href="#/usuarios/${p.id}">Ver o acesso</a>` : 'Ainda não entra no app. <a class="t" href="#/usuarios/novo">Incluir em Usuários</a>'; x.hidden = false; if (!p) x.querySelector('a').onclick = () => novoDe(g); }); });
  C.$('#enadd').onclick = () => { const g = { id: db.uid(), nome: '', titulo: '', crea: '', assinaturaId: null }; E.engenheiros.push(g); gravar(E); refaz(g.id); foco(`[data-g="${g.id}"]`); };
  soLer(C.app.querySelector('main'), 'engenheiros', '[data-assina],[data-f="eu"]', 'Só quem é da gestão muda os dados da equipe. A sua assinatura e a escolha "Usa este aparelho" são suas.');
}
const foco = s => { const d = document.querySelector(s); d?.scrollIntoView({ block: 'start' }); scrollBy(0, -70); d?.querySelector('input:not([type=file]),textarea')?.focus({ preventScroll: true }); };

// ---------- equipamentos ----------
// cada folha do certificado vira uma imagem: é o que o anexo do laudo usa
async function paginasCert(f) {
  const bs = [];
  if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) { const { abrirPdf } = await import('./artpdf.js'), pdf = await abrirPdf(f); try { for (let i = 1; i <= Math.min(pdf.n, 12); i++) { const cv = await pdf.pagina(i, 1654); bs.push(await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.85))); cv.width = cv.height = 0; } } finally { pdf.fechar(); } } else bs.push(await db.prepararFoto(f, 2000));
  const pags = []; for (const b of bs) { const id = db.uid(); await db.salvarFoto(id, b); pags.push({ id }); } return pags;
}
const resumoEq = e => esc([e.modelo, { sempre: 'sempre marcado', nunca: 'só quando você marcar' }[quandoDe(e)]].filter(cheio).join(' · ') || 'toque para preencher');
function telaEquip(E, aberto = '') {
  const refaz = (a = '') => { const y = scrollY; telaEquip(E, a); scrollTo(0, y); }, L = E.equipamentos;
  C.app.innerHTML = `${C.topo('Equipamentos', '#/empresa')}<main class="pad form">
    <p class="mini">No laudo novo, o app marca os equipamentos comuns naquele tipo de trabalho, e você confere antes de emitir. Em cada um, dá para trocar essa escolha. A foto e a calibração saem no laudo.</p>
    ${L.map(e => { const c = calib(e); return `<details class="cartao ctt eqp" data-q="${e.id}" ${aberto === e.id ? 'open' : ''}><summary><span class="av eq">${e.fotoId ? `<img data-im="${e.fotoId}" alt="">` : '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.400"/></svg>'}</span><span class="cli-t"><b>${esc(e.nome || 'Equipamento sem nome')}</b><span>${resumoEq(e)}</span>${c ? `<span class="${c.al ? 'al' : ''}">${esc(c.t)}</span>` : ''}</span></summary>
      <div class="form">${campo(e, 'nome', 'Nome')}${campo(e, 'modelo', 'Marca e modelo')}${campo(e, 'uso', 'Para que serve na vistoria')}
        <div class="linha2">${campo(e, 'calibracao', 'Certificado ou nº de série', 'placeholder="opcional"')}${campo(e, 'calVal', 'Calibração válida até', '', 'date')}</div>
        <div class="linha2">${campo(e, 'compra', 'Data da compra', '', 'date')}${dinheiro(e, 'valor', 'Valor investido')}</div>
        <div data-cond>${chips({ cond: e.cond || '' }, 'cond', 'Comprado', [['novo', 'Novo'], ['semi', 'Seminovo']])}</div>
        <p class="mini">${pode('financeiro') ? 'Com o valor preenchido, a compra entra sozinha em <a class="t" href="#/gestao/investimentos">Investimentos</a>.' : 'O lançamento em Investimentos é feito por quem tem a função Financeiro.'}</p>
        <div class="linha2 bts"><label class="btn sec">${e.cert?.pags?.length ? 'Trocar o certificado' : '+ Certificado de calibração'}<input type="file" accept="image/*,application/pdf,.pdf" data-cert hidden></label>${e.cert?.pags?.length ? '<button type="button" class="btn sec perigo" data-certx>Tirar o certificado</button>' : ''}</div>
        ${e.cert?.pags?.length ? `<p class="mini">Certificado guardado: ${e.cert.pags.length} ${e.cert.pags.length === 1 ? 'página' : 'páginas'}. Para anexar a um laudo, abra os dados do laudo: a escolha fica embaixo da lista de equipamentos.</p>` : ''}
        <div class="linha2 bts"><label class="btn sec">${e.fotoId ? 'Trocar a foto' : '+ Foto'}<input type="file" accept="image/*" data-ft hidden></label><button class="btn sec perigo" data-rem>Remover</button></div>
        <div data-qd>${chips({ q: quandoDe(e) }, 'q', 'Já vem marcado no laudo novo', QUANDO.filter(([k]) => k !== 'auto' || doApp(e.id)), true)}</div></div></details>`; }).join('')}
    <button class="btn sec" id="eqadd">+ Adicionar equipamento</button></main>`;
  C.app.querySelectorAll('[data-q]').forEach(d => {
    const e = L.find(x => x.id === d.dataset.q), q = s => d.querySelector(s); let era = JSON.stringify([e.nome, e.modelo, e.calVal, e.quando]);
    const w = { q: quandoDe(e) }; ligarCampos(d, e, () => gravar(E), () => ver()); ligarCampos(q('[data-qd]'), w, () => { e.quando = w.q; e.marcado = w.q === 'sempre' || (w.q === 'auto' && e.marcado); gravar(E); ver(); q('[data-qd]').querySelectorAll('.chip').forEach(b => { const on = b.dataset.v === w.q; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); });
    const ver = () => { const a = JSON.stringify([e.nome, e.modelo, e.calVal, e.quando]); if (a === era) return; era = a; const c = calib(e), t = d.querySelector('.cli-t'); t.innerHTML = `<b>${esc(e.nome || 'Equipamento sem nome')}</b><span>${resumoEq(e)}</span>${c ? `<span class="${c.al ? 'al' : ''}">${esc(c.t)}</span>` : ''}`; };
    // compra: o investimento acompanha o que está no equipamento
    const investe = () => { if (pode('financeiro')) G.investimentoDoEq(e).catch(x => naoGravou(x, 'O investimento')); };
    d.querySelectorAll('[data-f="compra"],[data-f="valor"],[data-f="nome"],[data-f="modelo"]').forEach(i => i.addEventListener('change', investe));
    const c0 = { cond: e.cond || '' }; ligarCampos(q('[data-cond]'), c0, () => { e.cond = c0.cond; gravar(E); investe(); q('[data-cond]').querySelectorAll('.chip').forEach(b => { const on = b.dataset.v === c0.cond; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); });
    q('[data-cert]').onchange = async x => { const f = x.target.files[0], volta = naTela(refaz); if (!f) return; const ant = e.cert?.pags || []; let pags; const av = andamento('Lendo o certificado…'); try { pags = await paginasCert(f); } catch (err) { console.error(err); return C.toast('O arquivo não abriu. Use um PDF ou uma foto.', 5000); } finally { av.fim(); } if (!pags.length) return; e.cert = { nome: f.name, pags }; gravar(E); for (const p of ant) await db.excluirFoto(p.id); volta(e.id); };
    if (q('[data-certx]')) q('[data-certx]').onclick = () => C.confirmar('Tirar o certificado deste equipamento? Os laudos que já o anexaram continuam com ele.', 'Tirar', async () => { const ant = e.cert?.pags || []; delete e.cert; gravar(E); for (const p of ant) await db.excluirFoto(p.id); refaz(e.id); });
    q('[data-ft]').onchange = async x => { const f = x.target.files[0], volta = naTela(refaz); if (!f) return; const id = await guardarFoto(f, 900); if (!id) return; const ant = e.fotoId; e.fotoId = id; gravar(E); if (ant) await db.excluirFoto(ant); volta(e.id); };
    q('[data-rem]').onclick = () => C.confirmar(`Remover "${e.nome || 'equipamento'}" da lista? Os laudos já feitos continuam com ele.`, 'Remover', () => { E.equipamentos = E.equipamentos.filter(y => y !== e); (E.eqFora ||= []).push(e); gravar(E); refaz(); });   // L fica velha: ao gravar, a lista é posta em ordem e trocada por outra
  });
  C.app.querySelectorAll('[data-im]').forEach(m => C.urlFoto(m.dataset.im).then(u => { m.src = u; }));
  C.$('#eqadd').onclick = () => { const e = { id: db.uid(), nome: '', modelo: '', uso: '', marcado: true, quando: 'sempre', fotoId: null, calibracao: '' }; E.equipamentos.push(e); gravar(E); refaz(e.id); foco(`[data-q="${e.id}"]`); };
  soLer(C.app.querySelector('main'), 'equipamentos');
}
