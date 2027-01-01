// FMM Engenharia (laudos, pareceres, propostas, clientes, gestão, assessoria condominial, Meu dia, busca única, tutoriais e apoio de IA; recebimento de imóvel, de obra e de áreas comuns; inspeção predial; investigação de manifestações patológicas; vistoria cautelar; compra de imóvel usado; parecer técnico; revistoria)
import './toque.js';
import './calendario.js';
import { LS } from './espaco.js';
import * as db from './db.js';
import * as trena from './trena.js';
import * as cfg from './config.js';
import { aplicarTema } from './tema.js';
import * as Lembretes from './lembretes.js';
aplicarTema();
import { assinar } from './desenho.js';
import { editarCroqui } from './croqui.js';
import { anotarFoto } from './anotacao.js';
import { enquadrarFoto } from './enquadrar.js';
import { COMO_TESTAR } from './comotestar.js';
import { COMO_MAIS, OQUE } from './comotestar2.js';
import { TIPOS_AMBIENTE, AMBIENTES_SUGERIDOS, AMBIENTES_AREAS, MOTIVOS_NA, OPCOES_LAUDO, TIPOS_IMOVEL, CONDICOES, condicoesDe, condDe, PACOTES, pacote, docsDe, gruposDoAmbiente, acharItem, instrumento, ITENS_SEPARADOS, COM_MEDIDA } from './roteiro.js';
import { PACOTES_PADRAO } from './pacotes.js';
import { TIPOS_AMB_CAUTELAR, AMBIENTES_CAUTELAR, ROTULOS_CAUTELAR, CONSERVACAO, anomalias, acharAnom, classeFissura } from './roteiro-cautelar.js';
import { inspecaoVazia, ehAuto } from './roteiro-inspecao.js';
import * as Auto from './telaauto.js';
import { investVazia } from './roteiro-investigacao.js';
import { compraVazia } from './roteiro-compra.js';
import { INFO_COMPRA } from './telacompra.js';
import { ehLoc, ehSaida, nomeFase, FASES_LOC, completarLoc } from './roteiro-locacao.js';
import { acertarItem, conhecido, pedeMudanca, tipoInicial, descricaoLoc } from './locacao.js';
import * as Loc from './telalocacao.js';
import * as Par from './telaparecer.js';
import { ehPar, especie, nomeTipo as nomeLaudo, parecerVazio, completar as completarPar, sincronizar as citasEmDia, capFichas, temVistoria } from './parecer.js';
import { plural, listaTxt } from './analise.js';
import * as Tec from './tecnico.js';
import { telaNormas } from './telanormas.js';
import * as Lay from './telalayout.js';

import * as Rev from './telarevisao.js';
import * as Caut from './telacautelar.js';
import * as Cli from './telaclientes.js';
import * as Cop from './aproveitar.js';
import * as Des from './desfazer.js';
import { adicionarAmbientes } from './telaambientes.js';
import * as Copia from './telacopia.js';
import * as Arq from './arquivar.js';
import * as Ges from './telagestao.js';
import { telaNovoServico } from './telapedido.js';
import { separar } from './dia.js';
import { equipamentosDoCaso, cartaoRelato } from './caso.js';
import { telaDia } from './teladia.js';
import * as Srv from './telaservico.js';
import { INFO_VIS } from './telavisitatec.js';
import { INFO_GUIA } from './telaguia.js';
import { INFO_MAT, telaMateriais, botaoLista } from './telamateriais.js';
import { botaoRoteiro, ligarRoteiro } from './telaroteiro.js';
import { cartaoHoras } from './horas.js';
import { telaAgenda } from './telasemana.js';
import { INFO_GOOGLE, acompanhar } from './telagagenda.js';
import { INFO_REUNIAO } from './telareuniao.js';
import * as Lg from './ligagoogle.js';
import * as Ass from './telaassessoria.js';
import { telaPrecos } from './telaprecos.js';
import { telaInvestimentos } from './telainvest.js';
import { telaFixas } from './telafixas.js';
import { telaSituacao } from './telasituacao.js';
import { telaPainel } from './telapainel.js';
import { resumo, usa } from './painel.js';
import { montar as separarLancs } from './fixas.js';
import * as Ia from './telaia.js';
import { telaEmpresa } from './telaempresa.js';
import { indice, partesDosTitulos, ir, irAoProximo, abrirEm } from './indice.js';
import { telaAnexos, cartaoAnexos, certNoLaudo, trocarCert } from './telaanexos.js';
import * as Lixo from './lixeira.js';
import * as Ini from './inicio.js';
import { trocarTipo, podeTrocar } from './trocartipo.js';
import { excluirFotos, botaoArrumar, ligarPares, telaArrumar } from './arrumarfotos.js';
import { janelaDados } from './teladadosfoto.js';
import { recebida, linhaOrigem } from './origemfoto.js';
import { umaLinha, ehTexto } from './campos.js';
import { ligarGuarda, naTela as soAqui, nesta, refazer, noTrabalho, receberFotos, naoGravou, escolherVersao, telaErro, resgatar, soltarResgate, voltarResgate } from './guarda.js';
import * as Em from './emissao.js';
import { telaAssinar, cartaoAssinar } from './pdfassinado.js';
import * as Ap from './aparelho.js';
import * as En from './endereco.js';
import { INFO_MUDAR, telaMudar, telaEncerrado, avisoTrazer, ligarTrazer } from './telamudar.js';
import { telaAparelho } from './telaaparelho.js';
import { mascaraCep, cheio } from './clientes.js';
import { montarMenu, marcarMenu, botaoMenu, botaoBusca, linkTudo } from './menu.js';
import { iniciarTour, chegou, botaoTour, telaDe } from './tour.js';
import { telaTutoriais } from './telatutoriais.js';
import { telaBusca } from './telabusca.js';
import { cautelarNova, nivelDe, ACESSOS } from './cautelar.js';
import { comVisita, verificando, voltou, soTexto, nomeRes, dataRef } from './revisao.js';
import { pendencias, noLocal, situacao, secoesDe } from './pendencias.js';
import { pedirLocal, quandoFoto, diaFoto } from './fotodados.js';
import * as Ida from './telaidas.js';
import { diasDeIda } from './idas.js';
import { lerPos } from './numero.js';
import { proximoNumero, nomeMes } from './gestao.js';
import * as Nu from './nuvem.js';
import * as Sc from './sinc.js';
import { telaConta, acompanharConta, INFO_CONTA } from './telaonline.js';
import { telaPreparar, INFO_PREPARAR } from './telapreparar.js';
import { telaUsuarios, INFO_USUARIOS } from './telausuarios.js';
import { telaEmpresas, INFO_EMPRESAS } from './telaempresas.js';
import * as Po from './porteiro.js';
import { telaEntrar } from './telaentrar.js';
import { abreTela, inicioDe, pode, podeTipo, telaFechada, vigiarLinks, online, mudaEmpresa, seMuda } from './acesso.js';
import { foraDaqui, blocoFora, telaFora } from './laudofora.js';
import { fotosGerais, listaGerais, partesDaFoto, faltaFotografar, dizerNaPrimeira } from './fotosgerais.js';
import { numeroRepetido, semNumero, numerarNCs, porNum, progressoAmbiente, ambientesOrdenados, pavNome, pavDe, nomeAmb, plantaDoAmb, todasFotos, idsFoto, idsPlanta, prefixo, nadaVerificado, textoNada, motivoContra, preMarcadas, FORN, pedeForn, fotoLaudo, palavra, Palavra, naPalavra } from './laudo.js';

// ---------- máscaras: telefone, CPF/CNPJ ----------
const digitos = s => String(s || '').replace(/\D/g, '');
export function mascaraTel(s) {
  const d = digitos(s).slice(0, 11);
  if (!d) return '';
  if (d.length <= 2) return `(${d}`;
  const dd = d.slice(0, 2), n = d.slice(2);
  if (d.length === 11) return `(${dd}) ${n.slice(0, 5)}-${n.slice(5)}`; // celular
  return n.length > 4 ? `(${dd}) ${n.slice(0, 4)}-${n.slice(4)}` : `(${dd}) ${n}`; // fixo (ou celular ainda sendo digitado)
}
export function mascaraDoc(s) {
  const d = digitos(s).slice(0, 14);
  if (d.length <= 11) return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}
function docValido(s) {
  const d = digitos(s);
  const dv = (base, pesos) => { const r = base.split('').reduce((t, n, i) => t + +n * pesos[i], 0) % 11; return r < 2 ? 0 : 11 - r; };
  if (d.length === 11 && !/^(\d)\1+$/.test(d)) {
    const p1 = [10, 9, 8, 7, 6, 5, 4, 3, 2], p2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
    return dv(d.slice(0, 9), p1) === +d[9] && dv(d.slice(0, 10), p2) === +d[10];
  }
  if (d.length === 14 && !/^(\d)\1+$/.test(d)) {
    const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], p2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    return dv(d.slice(0, 12), p1) === +d[12] && dv(d.slice(0, 13), p2) === +d[13];
  }
  return false;
}
function ligarMascaras(raiz = app) {
  raiz.querySelectorAll('[data-mask]').forEach(el => {
    const f = { tel: mascaraTel, cep: mascaraCep }[el.dataset.mask] || mascaraDoc;
    const dica = el.parentElement.querySelector('.dica-doc');
    const ver = () => { if (!dica) return; const n = digitos(el.value).length; dica.textContent = !n ? '' : (n === 11 || n === 14) ? (docValido(el.value) ? `${n === 11 ? 'CPF' : 'CNPJ'} válido ✓` : `Confira o ${n === 11 ? 'CPF' : 'CNPJ'}: os dígitos não conferem`) : ''; dica.classList.toggle('t', (n === 11 || n === 14) && !docValido(el.value)); };
    el.addEventListener('input', () => { const v = f(el.value); if (v !== el.value) { el.value = v; el.dispatchEvent(new Event('input')); } ver(); });
    ver();
  });
}

const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hojeLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dataBR = d => d ? d.split('-').reverse().join('/') : '';

let V = null;
let timer = null;
const urls = new Map();

let pendente = null;   // o que falta gravar: guardado à parte, porque a pessoa pode mudar de tela antes dos 0,3 s
const sinal = t => { const s = $('#salvo'); if (s) s.textContent = t; };
async function gravarJa() {
  clearTimeout(timer); const v = pendente; pendente = null;
  // laudo emitido que muda: antes da primeira gravação, a pessoa escolhe entre corrigir este ou criar a revisão
  if (v && Em.conferirMudanca(v, base.id === v.id ? base.marca : '')) { pendente = v; resgatar([...db.naFila(), ['vistorias', { ...v, mudou: true, mudaOk: true }]]); sinal('falta responder'); return perguntarMudanca(v); }
  const vez = { v }; if (v) indo.add(vez);
  try { await db.gravarAdiados(); if (v) { await db.salvarVistoria(v); indo.delete(vez); esquecerNovo(v.id); sinal('salvo ✓'); } tudoGravado(); }
  catch (e) { indo.delete(vez); if (v && !pendente) pendente = v; if (db.ehConflito(e)) noutraJanela(e, v); else falhou(e); }   // fica na fila para tentar de novo
}
// indo: os trabalhos sendo gravados agora. Ao fechar o app, o navegador avisa duas vezes seguidas, e a segunda não pode soltar o resgate da primeira:
// o resgate e os arquivos antigos só são soltos quando não há mais nada por gravar nem no meio do caminho
const indo = new Set(), tudoGravado = () => { if (indo.size || pendente || db.naFila().length) return; soltarResgate(); aposGravar.splice(0).forEach(f => f()); };
const gravarAgora = () => { pendente = V; if (V) mexidos.add(V); return gravarJa(); };
// Foto que sai do trabalho: o arquivo só é apagado depois que a mudança foi gravada. Se a pessoa desistir da mudança, nada se perde
const aposGravar = [], soltarFoto = id => { if (id) aposGravar.push(() => db.excluirFoto(id)); };
const largar = v => { if (pendente === v) { pendente = null; clearTimeout(timer); } aposGravar.length = 0; soltarResgate(); V = null; };   // deixa de lado o que não foi gravado
// ---------- laudo emitido que muda ----------
// base: o conteúdo do laudo no último PDF. Sem mudança desde então, vale o laudo como foi aberto: assim um campo novo do app não parece mudança
let base = { id: '', marca: '' }, pergunta = null, aoChegar = null;   // aoChegar: o que fazer quando a próxima tela aparecer
const basear = v => { base = { id: v.id, marca: !v.emitidoEm || v.tipoLaudo === 'croqui' ? '' : v.mudou ? Em.ultimoPdf(v)?.marca || '' : Em.marca(v) }; };
function perguntarMudanca(v) { if (!pergunta?.isConnected) pergunta = Em.perguntarMudanca(CTX, v, { corrigir: () => { v.mudaOk = true; gravarJa(); }, revisar: () => irRevisar(v) }); }
// a mudança que ainda não foi gravada é deixada de lado: a revisão nasce do laudo como foi emitido
async function irRevisar(v) {
  largar(v); aoChegar = () => Rev.criarRevisao(CTX);
  const h = `#/v/${v.id}`; if (location.hash === h) rota(); else location.hash = h;
}
// ---------- o mesmo trabalho em outra janela ----------
function noutraJanela(e, v) {
  resgatar(porGravar()); sinal('não gravou');
  escolherVersao(e, { outra: () => { largar(v); rota(); },
    esta: async () => { try { delete v.lixo; await db.salvarVistoria(v, false, true); if (pendente === v) pendente = null; soltarResgate(); aposGravar.splice(0).forEach(f => f()); sinal('salvo ✓'); } catch (x) { falhou(x); } } });
}
let velha = false, tFora = 0, avisou = 0;   // velha: outra janela gravou este trabalho e a próxima tela precisa ler de novo
async function deFora(id) {
  if (!V || V.id !== id || pendente) return;   // com mudança daqui por gravar, a gravação mostra a escolha
  velha = true; if (document.querySelector('.modal,.tela-cheia') || /\/(laudo|previa)$/.test(location.hash)) return;
  await rota(); if (!V) return toast('Este trabalho foi excluído em outra janela.', 5000);
  if (Date.now() - avisou > 6e4) { avisou = Date.now(); toast('Este trabalho mudou em outra janela. Aqui já aparece a versão nova.', 5000); }
}
db.ouvirJanelas(m => {
  if (m.t === 'porta') return location.reload();   // outra janela entrou ou saiu
  if (m.t === 'conta') return void Sc.outraJanela();   // outra janela recebeu dados de outro aparelho
  if (!V || m.id !== V.id) return;
  if (m.t === 'gravou') { clearTimeout(tFora); tFora = setTimeout(() => deFora(m.id), 500); }
  else if (m.t === 'abri') db.avisarJanelas({ t: 'tambem', id: m.id, para: m.de });
  else if (m.t === 'tambem' && m.para === db.JANELA) toast('Este trabalho também está aberto em outra janela. Use uma só: o que você mudar em uma aparece na outra.', 7000);
});
// sem o aviso entre janelas (navegador antigo), confere ao voltar para esta
const conferirFora = async () => { const v = V; if (!v?.vez || pendente || document.hidden) return; const a = await db.lerVistoria(v.id).catch(() => v); if (V === v && !pendente && (!a || ((a.vez || 0) > v.vez && a.por !== db.JANELA))) deFora(v.id); };
addEventListener('focus', conferirFora); document.addEventListener('visibilitychange', conferirFora);
const porGravar = () => [...db.naFila(), ...new Map([...[...indo].map(x => x.v), pendente].filter(Boolean).map(v => [v.id, ['vistorias', v]])).values()];
const falhou = e => { resgatar(porGravar()); sinal('não gravou'); naoGravou(e, 'O que você mudou', gravarJa); };
db.aoGravar(ok => { sinal(ok ? 'salvo ✓' : 'salvando…'); if (ok) tudoGravado(); }, falhou);   // cadastro de clientes e gestão
function salvar() {
  clearTimeout(timer);
  if (pendente && pendente !== V) { const p = { v: pendente }; indo.add(p); db.salvarVistoria(p.v).then(() => { indo.delete(p); tudoGravado(); }, e => { if (db.ehConflito(e)) noutraJanela(e, p.v); else { resgatar(porGravar()); naoGravou(e); } indo.delete(p); }); }
  pendente = V; if (V) mexidos.add(V);
  sinal('salvando…');
  timer = setTimeout(gravarJa, 300);
}
const aoSair = () => { resgatar(porGravar()); gravarJa(); };
addEventListener('pagehide', aoSair); document.addEventListener('visibilitychange', () => { if (document.hidden) aoSair(); });
async function urlFoto(id) {
  if (!urls.has(id)) { const b = await db.lerFoto(id); urls.set(id, b ? URL.createObjectURL(b) : ''); }
  return urls.get(id);
}
// o iPhone pode descartar as imagens abertas quando o app fica em segundo plano: lê a foto de novo, uma vez
document.addEventListener('error', async e => {
  const i = e.target; if (i.tagName !== 'IMG' || i.dataset.reler || !i.src.startsWith('blob:')) return;
  const id = [...urls].find(x => x[1] === i.src)?.[0]; if (!id) return;
  i.dataset.reler = 1; urls.delete(id); const u = await urlFoto(id); if (u) i.src = u;
}, true);
// acao: { t: texto do botão, f: o que fazer }, para "Desfazer"
function toast(msg, ms = 2800, acao = null) {
  const t = $('#toast'), some = () => { t.classList.remove('on', 'com'); t.querySelectorAll('button').forEach(b => { b.disabled = true; }); }; t.textContent = msg; t.classList.add('on'); t.classList.toggle('com', !!acao);
  if (acao) { const b = document.createElement('button'); b.type = 'button'; b.textContent = acao.t; b.onclick = () => { clearTimeout(toast.t); some(); acao.f(); }; t.append(b); }
  clearTimeout(toast.t); toast.t = setTimeout(some, ms);
}

// Textos dos botões "i"
const INFO = {
  tipoImovel: ['Tipo de imóvel', 'Escolha o que está sendo vistoriado. O app usa essa resposta para:\n- sugerir os ambientes;\n- ligar os grupos de itens mais comuns daquele imóvel;\n- escrever a descrição no laudo.\nSe você trocar o tipo depois, os pacotes voltam ao padrão do novo tipo. Confira a lista de pacotes.'],
  pacotes: ['Pacotes de itens', 'Um pacote é um grupo de verificações do imóvel como um todo (telhado, bombas, incêndio…). Ele é verificado uma vez só e não se repete em cada ambiente.\n- O app já liga os mais comuns para o tipo de imóvel.\n- Ligue ou desligue conforme o que existe no local.\n- Na dúvida, deixe ligado: dentro dele dá para marcar um item como "Inexistente".'],
  complementos: ['Complementos', 'São verificações extras, usadas só em alguns imóveis:\n- Alto padrão: banheira de hidromassagem, piso aquecido, automação, pedras naturais.\n- Unidade acessível: medidas da NBR 9050 (norma de acessibilidade), como largura das portas e altura do lavatório.\nLigue só se o imóvel tiver esses itens ou se o contrato pedir.'],
  docsCli: ['Documentos do imóvel', 'Aqui ficam os documentos do prédio ou da unidade, com validade e arquivo.\n- Recebido: você tem o documento. Dá para anexar o PDF ou a foto.\n- Pedido: você pediu e está esperando.\n- Não existe: o cliente confirmou que não tem.\n- Não se aplica: o imóvel não precisa dele.\nO que estiver marcado aqui entra sozinho nos próximos laudos. O app avisa quando a validade estiver perto.'],
  pavs: ['Pavimentos e blocos', 'Use em prédios. Cada pavimento, faixa de andares iguais (ex.: 3º ao 10º) ou bloco vira uma pasta, com ambientes, planta e croqui próprios.\nO que atende o prédio inteiro (elevador, incêndio, para-raios) não entra aqui: fica nos pacotes e é verificado uma vez.'],
  amostra: ['Unidades por amostragem', 'Quando há muitas unidades, vistoria-se uma parte delas.\nCritério da empresa:\n- no mínimo 10% das unidades, arredondado para cima, e nunca menos de 3;\n- ao menos uma de cada planta;\n- andares baixo, intermediário e último.\nO app faz o sorteio e guarda o registro. O laudo informa que a amostragem não é estatística, ou seja, o resultado vale para as unidades vistas.'],
  lay: ['Arranjo das fotos', 'Escolha como estas fotos aparecem no laudo. O desenho de cada botão mostra o resultado.\n- Automático: o app decide pela quantidade e pela posição das fotos, em pé ou deitadas. Use este se tiver dúvida.\n- Destaque: uma grande e duas pequenas.\n- Termográfica: foto comum e foto térmica lado a lado, com a mesma altura.\n- Folha inteira: uma foto por folha, para detalhes que precisam de zoom.\nCom mais fotos do que o desenho, o arranjo se repete. Para montar um arranjo seu, vá em Empresa › Layout do laudo › Grades de fotos.'],
  tolDim: ['Tolerância das dimensões', 'É a diferença aceita entre a medida do projeto e a medida no local, em porcentagem.\nExemplo: com 5%, um quarto de 3,00 m no projeto é aceito entre 2,85 m e 3,15 m.\nFora disso, o app sugere registrar uma não conformidade. Confira o contrato e combine o valor com o responsável técnico.'],
  anexosLaudo: ['Outros anexos', 'São documentos que comprovam ou completam o que está no laudo: certificado de calibração, projeto, habite-se, laudo de terceiro.\n- Cada página do PDF e cada foto vira uma folha no fim do laudo.\n- O app dá a letra (Anexo A, B, C…) na ordem da lista, depois da ART.\n- Se citar o anexo num texto do laudo, confira a letra depois de definir a ordem.\n- Anexe só as páginas necessárias. Documentos com dados pessoais de terceiros não devem ir para o laudo sem motivo.'],
  engenheiro: ['Quem fez a vistoria', 'Selecione quem foi ao local e escreveu o laudo. Pode ser engenheiro, arquiteto, técnico em edificações ou estagiário.\nO responsável técnico da empresa é outra pessoa no laudo: ele aparece sempre, em todos os documentos. Quem não pode assinar sozinho, como o estagiário, precisa da assinatura dele.\nPara incluir alguém, use "editar a equipe".'],
  cautelarObj: ['O que será vistoriado', 'A vistoria cautelar registra como o vizinho estava antes da obra. Faça um laudo para cada:\n- Edificação: uma casa, um prédio ou um galpão, por dentro e por fora;\n- Via pública: um trecho de rua, com pista, guias, calçadas, drenagem e sinalização.'],
  ocupante: ['Proprietário ou ocupante', 'É quem abriu a porta e acompanhou a vistoria: dono, inquilino, síndico ou responsável.\nNão precisa ser quem contratou. Na cautelar, quem contrata costuma ser a obra ao lado.\nPeça o nome completo e diga que o laudo só registra o estado do imóvel, sem apontar culpados.'],
  anom: ['Tipo de anomalia', 'Anomalia é o defeito encontrado. Escolha na lista o que mais se parece com o que você vê.\nPara fissuras, encoste o fissurômetro (cartão com linhas de várias larguras) e digite a abertura em milímetros: o app escolhe sozinho entre fissura, trinca, rachadura, fenda ou brecha.'],
  revisao: ['Revisões do laudo', 'Laudo entregue não se altera: o app cria uma revisão (R01, R02…) e guarda a anterior.\n- Com nova vistoria: marque o resultado de cada ficha. O número da ficha não muda.\n- Só para corrigir ou completar: escreva o que mudou. Sai no histórico do laudo.\n- Fotografe o mesmo ponto, do mesmo ângulo da foto anterior.\n- O que aparecer agora entra pelo checklist, como ficha nova.\nConfira se a ART cobre a nova vistoria: pode ser preciso uma complementar.'],
  opcionais: ['Opcionais do laudo', 'Ligue só o que vai entrar neste laudo:\n- ART: anexa o PDF do documento de responsabilidade técnica. A lei pede ART em todo serviço de engenharia, mesmo sem contrato escrito, registrada antes de começar. Ligar a opção faz ela sair no laudo.\n- Croqui: a planta do imóvel, com o número de cada não conformidade no lugar certo.\n- Fotos gerais: fachada, entrada e porta da unidade.\n- Dia e hora nas fotos: saem na legenda, como a câmera gravou. Foto da galeria sem essa informação sai sem data.\n- Local nas fotos: as coordenadas saem na legenda. O app só pede o local com esta opção ligada e com a sua permissão, e guarda no próprio laudo.\n- Medição de áreas: largura, comprimento e altura dos ambientes, comparados com o projeto ou memorial.\nDá para ligar ou desligar depois, sem perder o que já foi feito.'],
  condicao: ['Condição do contratante', 'É a relação de quem contratou com o imóvel: proprietário, síndico, representante…\nO app ajusta o texto do laudo ao tratamento escolhido. Com "Sra.", por exemplo, escreve "proprietária" e "inscrita".'],
  doc: ['CPF ou CNPJ', 'Digite só os números: o app coloca os pontos e o traço. São 11 números para CPF e 14 para CNPJ.\nSe aparecer aviso, algum número foi digitado errado: confira com o documento.'],
  assinatura: ['Equipe e assinaturas', 'Cadastre aqui quem faz vistorias, com cargo e registro profissional (CREA, CAU ou CFT).\nPara assinar:\n- use a caneta ou o dedo no espaço da tela;\n- assine com o aparelho deitado, para ter mais espaço;\n- se errar, use a borracha ou limpe e refaça.\nA assinatura fica salva neste aparelho e entra no fim do laudo, acima do nome.'],
  status: ['Como marcar cada item', 'Olhe ou teste o item e toque em uma opção:\n- Conforme: foi verificado e está certo.\n- Não conforme: tem defeito ou está diferente do previsto. O app abre a ficha para descrever e fotografar.\n- Inexistente: este ambiente não tem esse item (ex.: não há forro).\n- Não avaliado: o item existe, mas não deu para verificar (sem água, sem energia, sem acesso). Escolha o motivo.\nO "i" de cada item mostra o passo a passo do teste. Na dúvida entre conforme e não conforme, fotografe e fale com o responsável técnico.'],
  statusCaut: ['Como marcar cada item', 'Na cautelar não se julga se está certo ou errado: registra-se o que existe.\n- Sem anomalia: foi olhado e não há dano visível.\n- Com anomalia: há fissura, mancha ou outro dano. O app abre a ficha para descrever, medir e fotografar.\n- Inexistente: o local não tem esse item.\n- Não verificado: existe, mas não deu para ver (móveis, sem acesso, não autorizado). Escolha o motivo.\nRegistre também os danos pequenos e antigos: é o que permite comparar depois da obra.'],
  titulo: ['Título', 'Escreva em poucas palavras o elemento e o defeito.\n- Bom: "Caimento insuficiente do piso do box".\n- Evite: "Problema no banheiro" (vago) ou "Piso mal feito" (opinião).\nNão escreva a causa nem a palavra "vício": no recebimento, o laudo só constata (NBR 13752, 7.3.3.6).'],
  local: ['Local exato', 'Descreva de um jeito que outra pessoa ache o ponto sem você.\n- Diga a parede, o canto e a altura.\n- Exemplo: "parede da janela, a 1,20 m do piso, à direita".\nO nome do ambiente já entra sozinho.'],
  descricao: ['Descrição no laudo', 'O app monta o texto com o título e o local. Complete, se precisar, com:\n- tamanho ou quantidade (ex.: "em 4 peças");\n- como foi constatado (ex.: "por percussão com martelo").\nDescreva só o que viu e mediu, sem opinião. Depois que você edita à mão, o app não refaz mais o texto sozinho.'],
  requisito: ['Requisito de referência', 'É a regra que o item deveria atender: uma norma técnica, com o número do item, ou o memorial descritivo (a lista de materiais prometidos).\nO app já sugere quando há critério no roteiro. Se não souber qual norma usar, deixe a sugestão ou deixe em branco e consulte o responsável técnico. Não invente número de norma.'],
  medida: ['Valor medido', 'Digite o número lido no instrumento indicado, na unidade que aparece ao lado (mm, m ou %).\n- Meça duas vezes e anote o pior resultado.\n- Fotografe o instrumento no local, com o número visível.\n- Medidas em metros podem vir direto da trena com Bluetooth.'],
  destaque: ['Destaque', 'Chama a atenção para o que é mais urgente:\n- Uso: impede ou atrapalha o uso normal (tomada sem energia, porta que não fecha).\n- Segurança: pode machucar alguém (guarda-corpo solto, falta de DR no quadro).\n- Nenhum: os demais casos, como defeitos de acabamento.\nSe houver risco imediato, avise o responsável na hora, sem esperar o laudo.'],
  croqui: ['Local no croqui', 'Toque na planta, no ponto onde está o defeito. Aparece um número, o mesmo que identifica a não conformidade no laudo.\nTocou no lugar errado? Toque de novo no ponto certo.'],
  medAmb: ['Medidas do ambiente', 'Como medir:\n- Encoste a trena numa parede e aponte para a parede em frente, reta, a cerca de 1 m do piso.\n- Largura e comprimento são de face a face, ou seja, só o espaço livre entre as paredes prontas.\n- Pé-direito é a altura do piso pronto até o teto ou forro.\nCom a trena conectada, toque no campo e meça: o valor entra sozinho. Sem ela, digite.\nA área é calculada pelo app (largura × comprimento). Se o ambiente for em L, acrescente outra parte ou pinte a área no croqui.\nOs campos "no projeto" são opcionais e servem para comparar com a planta. Tudo sai no quadro de áreas do laudo.'],
  fotosGerais: ['Fotos gerais', 'Mostram como o ambiente estava no dia, mesmo sem anomalia. Se um dano aparecer depois, são elas que mostram o estado de antes.\nA norma do IBAPE/SP pede, nos níveis 2 e 3, fotos que mostrem o piso, as paredes, o teto e as esquadrias de cada ambiente.\n- Toque no nome do que falta: a câmera abre, e a legenda já sai escrita.\n- Fotografe em pé, de um canto do ambiente, com a luz acesa.\n- Se uma foto já mostra tudo, toque em "Já aparecem na foto": a legenda dela passa a dizer isso.\n- Toque na foto para mudar a legenda, marcar, enquadrar ou excluir.'],
  fotos: ['Fotos', 'Tire pelo menos duas por não conformidade:\n- uma de longe, para mostrar onde é;\n- uma de perto, com o defeito nítido e, se houver medida, o instrumento encostado.\nNa legenda, diga o que a foto mostra (ex.: "água parada após o teste"). Em Anotar, use setas e círculos para apontar o defeito. Em Enquadrar, recorte, endireite ou clareie.\nO app guarda uma cópia de cada foto, com até 2.000 pixels no lado maior. As marcas e o recorte ficam em outra cópia: a foto sem eles continua guardada. Se precisar do arquivo em tamanho cheio, tire com a câmera do aparelho e escolha da galeria.\nEvite pessoas, documentos e objetos pessoais na foto. Se aparecerem, use Anotar › Ocultar: a área fica borrada no laudo e no pacote de fotos. A foto sem o borrão continua só neste aparelho e na cópia de segurança.'],
  emitir: ['Para emitir', 'O app confere o que falta antes de gerar o laudo.\n- Vermelho: faz falta no laudo (item sem resposta, ficha sem foto, contratante sem nome).\n- Amarelo: vale conferir, mas o laudo sai completo sem isso.\n- Verde: nada a fazer.\nToque numa pendência para ir direto ao lugar onde ela se resolve. Depois use o botão "‹ Pendências" para voltar aqui.\nCom pendências, a decisão de emitir é sua. O app só não gera o laudo final quando nenhum item foi verificado: nesse caso, sai a prévia.\nCom o PDF pronto, aparece aqui a opção "Assinatura digital", com o passo a passo do gov.br.'],
  forn: ['O que estava ligado no dia', 'Responda o que você encontrou no local. O laudo usa isso para dizer o que pôde ser testado.\n- Sim: havia fornecimento, e os testes foram possíveis.\n- Não: não havia. Os itens que dependem dele podem ser marcados como não avaliados de uma vez, no ambiente.\nSem resposta, o laudo diz que a informação não foi registrada. Se o imóvel não tem instalação de gás, marque "Não" e responda, nos itens de gás, que eles não existem.'],
  digital: ['Assinatura digital', 'A assinatura desenhada no app é uma imagem. A digital fica dentro do arquivo: mostra quem assinou e acusa mudança feita depois.\n- Conta gov.br: gratuita. A lei chama de assinatura avançada.\n- Certificado ICP-Brasil: pago. A lei chama de assinatura qualificada, a de nível mais alto.\nEntre empresas e pessoas, a do gov.br vale quando as duas partes aceitam. Confirme com o cliente ou combine na proposta. Se ele exigir ICP-Brasil, use o certificado.\nEntregue sempre o arquivo: no papel, a assinatura digital não vale.'],
  pdfs: ['PDFs guardados', 'O app guarda o PDF gerado, para você saber sempre o que o cliente recebeu.\n- O que foi enviado ou salvo não é trocado nem apagado.\n- O que ainda não saiu do app dá lugar ao próximo.\n- Se o laudo mudar depois de entregue, o app pergunta se é para corrigir ou criar uma revisão.\n- O PDF com assinatura digital fica junto do PDF que você assinou, e é ele que abre.\nEles entram na cópia de segurança e saem do aparelho junto com o laudo, se ele for excluído.'],
  arquivos: ['Outros arquivos', 'Acompanham o laudo e são opcionais:\n- Planilha: abre no Excel ou no Google Planilhas, com uma linha para cada registro e colunas para responsável, prazo e situação. Serve para cobrar os reparos.\n- Lista de materiais: o que comprar para os tratamentos do laudo. Aparece quando eles usam materiais.\n- Fotos: um arquivo .zip com as fotos como saem no laudo, com o número da ficha no nome.\nO laudo assinado continua sendo o documento técnico.'],
  modelos: ['Meus modelos', 'São os textos que você já usou e quer aproveitar.\n- Guardar: salva o texto desta ficha para este item do checklist. Na inspeção predial, a análise vai junto: causas, origem, prioridade e tratamento.\n- Usar: na próxima ficha do mesmo item, o texto entra pronto, já com o nome do ambiente certo.\nConfira sempre o texto antes de emitir. Medidas, local e fotos não são guardados. Os modelos ficam nos dados da empresa.\nPara rever, corrigir ou apagar todos: menu Empresa, Modelos de ficha.'],
  etapasD: ['As etapas da demanda', 'Toque em uma etapa, ou em "Passar para…", para mudar onde a demanda está, com quem fica e até quando.\n- Recebida: o pedido chegou e ainda não foi analisado.\n- Análise: a equipe vê o local e define a solução.\n- Propostas: a equipe pede e compara os preços de empresas.\n- Aprovação: espera a decisão do síndico, do conselho ou da assembleia.\n- Obra: a empresa contratada pelo condomínio está executando.\n- Conferida: a equipe viu o serviço pronto. Anote a garantia: o app avisa 30 dias antes de ela terminar.\nFora dessa ordem há duas situações:\n- Só acompanhar: sem obra por enquanto, só observar nas visitas.\n- Adiada: decidiram esperar. O motivo sai no relatório.\nÀs vezes uma etapa não existe. Pule para a que vale.'],
  condVe: ['O que o condomínio vê', 'Nada sai do app sem você ligar a chave da demanda. Quem lê é leigo: escreva como se explicasse a um vizinho, sem termo técnico.\n- O que é: o problema, em uma ou duas frases.\n- Por que fazer: o que acontece se ninguém fizer nada.\n- Próximo passo: o que vem agora.\nNunca saem:\n- as anotações da equipe e os andamentos com cadeado;\n- as fotos marcadas "Só a equipe";\n- a nota fiscal;\n- o que falta, quando está com a equipe ou com a empresa.\nNão cite nome, telefone nem unidade de morador. O app avisa quando encontra algo parecido, mas a conferência é sua.'],
  statusVis: ['Como marcar cada ponto', 'O roteiro segue o prédio de cima para baixo, só com os sistemas que ele tem.\n- Em ordem: você olhou e está como deveria.\n- Atenção: há algo a resolver ou a observar. Anote, fotografe e toque em "Abrir demanda".\n- Não visto: não deu para olhar hoje. Volta marcado na próxima visita.\n- Não existe: o prédio não tem isso. Sai do roteiro das próximas visitas.\nO que já é demanda aparece no alto, em "Ver nesta visita". É uma visita de acompanhamento e não substitui a inspeção predial.'],
  tempo: ['Tempo no dia', 'O sol e a chuva mudam o que se vê no local. Uma mancha úmida depois de dias de chuva não diz o mesmo que uma mancha úmida depois de dias secos.\n- Marque como estava o tempo durante a vistoria.\n- Marque também se choveu nos dias anteriores. Quem mora no imóvel costuma saber.\nA resposta é opcional e sai na folha de controle. Se você voltar ao local antes de emitir o laudo, use "Outra visita ao local": cada ida fica com o seu dia, o tempo, quem acompanhou e o que foi feito.'],
  repetir: ['Repetir em outro lugar', 'Use quando o mesmo defeito aparece em mais de um ambiente. O app cria uma ficha em cada lugar escolhido, com o mesmo título, requisito e destaque.\nO local exato, a medida e a foto ficam em branco, porque são próprios de cada lugar. O que faltar aparece em "Para emitir".'],
};
Object.assign(INFO, Tec.INFO_TEC, INFO_COMPRA, Loc.INFO_LOC, Par.INFO_PARECER, Caut.INFO_CAUT, Auto.INFO_AUTO, INFO_VIS, INFO_GUIA, INFO_MAT, INFO_GOOGLE, INFO_REUNIAO, INFO_CONTA, INFO_PREPARAR, INFO_USUARIOS, INFO_EMPRESAS, INFO_MUDAR);
// monta o texto do "i": linhas que começam com "- " viram lista
function textoInfo(k) {
  const [t, s] = (INFO[k] || ['Ajuda', 'Sem informação para este campo.']).map(x => naPalavra(V, x)); let h = '', lista = false;
  s.split('\n').forEach(l => { const it = l.startsWith('- '); if (it !== lista) { h += it ? '<ul class="passos">' : '</ul>'; lista = it; } const x = esc(it ? l.slice(2) : l), m = it && x.match(/^([^:.(]{2,28}):(.*)$/s); h += it ? `<li>${m ? `<b>${m[1]}:</b>${m[2]}` : x}</li>` : `<p>${x}</p>`; });
  return `<h2>${esc(t)}</h2>${h}${lista ? '</ul>' : ''}`;
}
const btnI = k => `<button class="i" type="button" data-ajuda="${k}" aria-label="Ajuda: ${INFO[k]?.[0] || ''}">i</button>`;
// um só ouvinte para todas as telas: nenhum "i" fica sem funcionar por falta de ligação na tela
document.addEventListener('click', e => { const b = e.target.closest?.('[data-ajuda]'); if (!b) return; e.preventDefault(); e.stopPropagation(); modal(textoInfo(b.dataset.ajuda), [{ t: 'Entendi', prim: true, f: () => {} }]); }, true);
// Cargos sugeridos (o campo aceita qualquer texto); o registro muda conforme o conselho: CREA, CAU ou CFT

export const VERSAO = '5.2';   // gravada em cada trabalho novo: diz com que listas ele começou
function novaVistoria(tipoLaudo, objeto = 'edificacao', imovel = '') {
  const E = cfg.ler(), eng = cfg.quemUsa(E);
  if (tipoLaudo === 'croqui') return normalizar({ id: db.uid(), criadoEm: new Date().toISOString(), tipoLaudo, revisao: 'R00', numero: '', ambientes: [], ncs: [], pacotes: [], equipamentos: [], responsavel: { nome: eng.nome, titulo: eng.titulo, crea: eng.crea, engId: eng.id, art: '' } });
  const caut = tipoLaudo === 'cautelar', insp = tipoLaudo === 'inspecao', inv = tipoLaudo === 'patologia', compra = tipoLaudo === 'compra', par = tipoLaudo === 'parecer', loc = tipoLaudo === 'locacao';   // objeto: na cautelar, via ou edificação; no parecer, o tipo de documento; na locação, a fase
  const nomeG = caut ? (objeto === 'viario' ? 'Geral do logradouro' : 'Geral da edificação') : tipoLaudo === 'areas' || insp ? 'Geral da edificação' : par ? 'Geral' : 'Geral do imóvel';
  const tipoIm = imovel || par ? imovel : (tipoLaudo === 'areas' || insp ? 'edificio' : tipoLaudo === 'obra' || caut ? 'casa' : 'apartamento');
  const v = normalizar({
    id: db.uid(), criadoEm: new Date().toISOString(), versao: VERSAO, tipoLaudo, revisao: 'R00', numero: `000/${new Date().getFullYear()}`,
    ambientes: inv ? [] : [{ id: db.uid(), nome: nomeG, sigla: 'GERAL', tipo: 'G', itens: {}, extras: [] }], ncs: [],
    cliente: tipoLaudo === 'areas' || insp ? { condicao: 'sindico' } : caut ? { condicao: 'representante' } : compra ? { condicao: 'interessado' } : loc ? { condicao: 'locador' } : undefined,   // o tratamento começa sem escolha: o app não adivinha se é Sr., Sra. ou empresa
    imovel: { tipo: tipoIm },
    cautelar: caut ? { objeto } : undefined,
    parecer: par ? parecerVazio(objeto) : undefined,
    loc: loc ? { fase: FASES_LOC.some(f => f[0] === objeto) ? objeto : 'ent' } : undefined,
    inspecao: insp && objeto === 'auto' ? { auto: { s: 'sim' } } : undefined,   // a mesma inspeção predial, para atender à Prefeitura
    opcionais: insp ? { art: true } : compra || loc ? { art: true, passos: false } : par ? { art: true, fotosImovel: false, passos: false } : undefined,   // a inspeção predial exige ART ou RRT; na compra, quem lê é o comprador, e o passo a passo dos serviços começa desligado
    pacotes: caut || insp || inv || compra || par || loc ? [] : [...(PACOTES_PADRAO[tipoIm] || [])],
    responsavel: { nome: eng.nome, titulo: eng.titulo, crea: eng.crea, engId: eng.id, art: '' },
  });
  // nada de resposta pronta: energia, água e gás começam sem escolha (nos laudos em que não se pergunta, ficam como ligados)
  v.vistoria.gas = v.vistoria.energia = v.vistoria.agua = caut || insp || inv || par ? true : null;
  if (par && !['con', 'rel'].includes(v.parecer.doc)) v.vistoria.data = '';   // o parecer costuma ser escrito dias depois da visita: a data de hoje enganaria
  sincronizarPacotes(v);
  return v;
}
// O trabalho novo só entra na lista depois do primeiro dado. Até lá, fica nesta memória, que aguenta trocar de tela e recarregar a página
const NOVO = 'fmm-novo', lerNovo = id => { try { const v = JSON.parse(sessionStorage.getItem(NOVO)); return v?.id === id ? v : null; } catch { return null; } };
const esquecerNovo = id => { if (lerNovo(id)) sessionStorage.removeItem(NOVO); };
const mexidos = new WeakSet(), nuncaGravado = v => !v.vez && !mexidos.has(v);   // mexidos: a pessoa já mudou algo, mesmo que a gravação ainda não tenha terminado
// Normaliza: completa campos de versões anteriores
function normalizar(v) {
  v.tipoLaudo ??= 'recebimento';
  v.cliente = { tratamento: '', nome: '', cpf: '', exibirCpf: false, condicao: 'proprietario', telefone: '', email: '', repr: '', ...v.cliente };
  if (!CONDICOES.some(c => c.id === v.cliente.condicao)) v.cliente.condicao = /promitente/.test(v.cliente.condicao) ? 'promitente' : /s[ií]ndic/.test(v.cliente.condicao) ? 'sindico' : 'proprietario';
  v.imovel = { tipo: 'apartamento', unidade: '', empreendimento: '', construtora: '', endereco: '', cidade: '', areaMemorial: '', ...v.imovel };
  v.vistoria = { data: hojeLocal(), acompanhantes: '', representante: '', energia: true, agua: true, gas: false, naoAcessados: '', ...v.vistoria };
  v.pacotes ??= []; v.pavs ??= []; v.historico ??= [];
  v.documentos = { ...Object.fromEntries(docsDe(v).map(d => [d.k, false])), ...v.documentos };
  v.responsavel = { ...cfg.ler().resp, art: '', ...v.responsavel };
  v.opcionais = { art: false, croqui: false, fotosImovel: true, tolDim: '1', passos: true, ...v.opcionais };
  v.equipamentos ??= equipamentosDoCaso(v);
  v.fotosImovel ??= []; v.artFotos ??= []; v.anexos ??= []; v.planta ??= null; v.assinatura ??= null; v.emitidos ??= [];
  if (v.tipoLaudo === 'cautelar') {
    const n = cautelarNova(); v.fotosObra ??= [];
    v.cautelar = { objeto: 'edificacao', ocupante: '', ocupanteCond: 'Proprietário(a)', ocupanteTel: '', uso: 'Residencial', pavimentos: '', idade: '', estrutura: '', cobertura: '', padrao: '', conservacao: '', extensao: '', largura: '', pavimento: '', calcadas: '', drenagem: '', trafego: '', assOcupante: null, ...n, ...v.cautelar,
      acab: { ...n.acab, ...v.cautelar?.acab }, situacao: { ...n.situacao, ...v.cautelar?.situacao }, obra: { desc: '', executora: '', endereco: '', distancia: '', inicio: '', situacao: '', area: '', ...(v.cautelar?.obra || {}) } };
  }
  if (Tec.ehInsp(v)) { const o = v.inspecao || {}, p = inspecaoVazia(); v.inspecao = { ...p, ...o, resp: { ...p.resp, ...o.resp }, usoEd: { ...p.usoEd, ...o.usoEd }, prox: { ...p.prox, ...o.prox }, auto: { ...p.auto, ...o.auto } }; }
  if (Tec.ehInv(v)) v.invest = { ...investVazia(), ...v.invest };
  if (Tec.ehCompra(v)) { const o = v.compra || {}, p = compraVazia(); v.compra = { ...p, ...o, areas: { ...p.areas, ...o.areas } }; }
  if (ehLoc(v)) v.loc = completarLoc(v.loc);
  if (ehPar(v)) { completarPar(v); citasEmDia(v); }
  if (v.tipoLaudo === 'croqui') { v.croqui = { titulo: 'Croqui da edificação', assunto: '', obs: '', mostrarAutor: true, papel: 'A4', orient: 'auto', modo: 'tec', folhas: [], ...v.croqui }; if (!v.croqui.folhas.length) v.croqui.folhas.push({ id: db.uid(), nome: '', planta: null }); }
  v.lista ??= ITENS_SEPARADOS().some(id => v.ambientes.some(a => a.itens?.[id]?.s)) ? 1 : 2;
  v.ncs.forEach(n => { n.medida2 ??= ''; if (n.descricao?.includes('{local preciso}')) n.descricao = ''; });
  if (v.revisao !== 'R00' && v.revistoria && !v.revistoria.rev) Object.assign(v.revistoria, { tipo: v.revistoria.tipo || 'rep', rev: v.revisao });   // revistoria criada até a versão 2.5
  return v;
}
const ehCaut = () => V.tipoLaudo === 'cautelar';
const ehVia = () => ehCaut() && V.cautelar.objeto === 'viario';
const rotFotos = () => `Fotos gerais d${ehVia() ? 'a via' : Tec.ehInsp(V) ? 'a edificação' : ehPar(V) ? 'o local' : 'o imóvel'}`;
// na inspeção e na investigação, o prédio não é só as áreas comuns
const nomeTipo = t => (t?.id === 'edificio' && Tec.perfil(V) ? (Tec.ehCompra(V) || ehLoc(V) ? 'Prédio inteiro' : 'Edifício ou condomínio') : t?.nome);
const termoNC = (pl = false) => Tec.perfil(V)?.termo[pl ? 1 : 0] || (ehPar(V) ? (pl ? 'constatações' : 'constatação') : ehCaut() ? (pl ? 'anomalias' : 'anomalia') : (pl ? 'não conformidades' : 'não conformidade'));
// nome do trabalho na lista do início e no topo do painel: só o que já foi preenchido. Um dado que falta não vira "?" nem ponto solto
const juntar = (...l) => l.map(x => String(x || '').trim()).filter(Boolean).join(' · ');
const nomeTrab = v => (v.tipoLaudo === 'croqui' ? juntar(v.croqui.titulo || 'Croqui', v.imovel.endereco)
  : v.tipoLaudo === 'cautelar' ? juntar(v.cautelar?.objeto === 'viario' ? 'Via pública' : 'Edificação', v.imovel.endereco)
  : ehPar(v) ? juntar(v.parecer?.assunto) || juntar(v.imovel.empreendimento, v.imovel.unidade) || juntar(v.imovel.endereco) || (v.parecer?.proc?.num ? `Processo ${v.parecer.proc.num}` : 'Documento sem assunto')
  : juntar(v.imovel.empreendimento, v.imovel.unidade) || juntar(v.imovel.endereco) || (Tec.ehInsp(v) || v.tipoLaudo === 'areas' ? 'Edificação sem nome' : 'Imóvel sem nome'));
// Cada pacote ligado vira um "ambiente" de itens (tipo P), antes do geral. O pacote I (documentos) só soma documentos.
function sincronizarPacotes(v) {
  for (const id of v.pacotes) {
    const p = pacote(id);
    if (!p?.grupos.length || v.ambientes.some(a => a.tipo === 'P' && a.pac === id)) continue;
    const g = v.ambientes.findIndex(a => a.tipo === 'G');
    v.ambientes.splice(g < 0 ? v.ambientes.length : g, 0, { id: db.uid(), nome: p.nome, sigla: p.sigla, tipo: 'P', pac: id, itens: {}, extras: [] });
  }
  v.documentos = { ...Object.fromEntries(docsDe(v).map(d => [d.k, false])), ...v.documentos };
}


// ---------- rotas ----------
const TELAS_TEC = /^(edif|docs|manut|conc|relato|causas|terapia|negocio|confronto|reparos|limites|mudancas|entrega|mudou|assunto|refs|cap)$/;   // telas em que o último trecho do endereço é um campo
// Rolagem: tela nova abre no começo; ao voltar, a tela abre onde a pessoa estava.
const POS = new Map(); let trilha = [], naTela = null, mexeu = false;   // posição por tela, telas visitadas e tela aberta
try { history.scrollRestoration = 'manual'; const g = JSON.parse(sessionStorage.getItem('fmm-trilha') || 'null'); if (g) { trilha = g.t; g.p.forEach(([k, y]) => POS.set(k, y)); } } catch { /* sem histórico guardado */ }
const aqui = () => location.hash || '#/';
addEventListener('scroll', () => { if (naTela === aqui()) POS.set(naTela, scrollY); }, { passive: true });
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { mexeu = true; }, { passive: true }));
addEventListener('pagehide', () => { try { sessionStorage.setItem('fmm-trilha', JSON.stringify({ t: trilha.slice(-40), p: [...POS].slice(-40) })); } catch { /* sem espaço */ } });
let porta = null;   // como está a entrada deste aparelho (porteiro.js). Vazio: ainda não se sabe, e nada aparece
async function rota() {
  if (!porta) return; const h = aqui(), i = trilha.lastIndexOf(h), mesma = naTela === h, y = mesma ? scrollY : i >= 0 ? POS.get(h) || 0 : 0;
  if (i < 0) trilha.push(h); else trilha.length = i + 1;
  naTela = null; mexeu = false; marcarMenu(h); if (!mesma) organizando = false;
  const por = () => { if (!mexeu && aqui() === h && Math.abs(scrollY - y) > 1) scrollTo(0, y); };
  const ob = new MutationObserver(() => { ob.disconnect(); if (!mesma) scrollTo(0, y); naTela = h; }); ob.observe(app, { childList: true });   // assim que a tela aparece
  let alvo; try { alvo = await abrirRota(); } catch (e) { ob.disconnect(); if (aqui() === h) telaErro(e, rota); return; }
  ob.disconnect(); if (aqui() !== h) return; naTela = h; if (!alvo) por();
  if (aoChegar) { const f = aoChegar; aoChegar = null; if (V) f(); }
  if (Po.passa(porta)) chegou(tutorial(), { direto: !!alvo || !!dePend });   // quem veio resolver um campo certo não é parado pelo tutorial
}
const tutorial = () => telaDe(location.hash.replace(/^#\/?/, '').split('/'), V);
// de onde o trabalho foi aberto: a seta do painel volta para a ficha do cliente ou para a gestão, se foi de lá
const DE_FORA = /^#\/(c|s|a|gestao|clientes|busca|dia)(\/|$)/;
const origem = () => { const a = trilha[trilha.findIndex(h => h.startsWith(`#/v/${V.id}`)) - 1]; return a && DE_FORA.test(a) ? a : '#/'; };
// trabalho já visitado e aberto de novo por um desses lugares: o caminho dele recomeça daqui, para a seta voltar para cá
const recomecar = id => { if (DE_FORA.test(aqui())) trilha = trilha.filter(h => !h.startsWith(`#/v/${id}`)); };
document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#/v/"]'); if (a) recomecar(a.getAttribute('href').split('/')[2]); }, true);
// as fichas de serviço, prédio e cliente também voltam para a tela de onde foram abertas. raiz: "#/s/código"
const VOLTA = /^#\/($|dia|c\/|s\/|a\/|busca|gestao$|gestao\/(agenda|financeiro|assessoria|servicos))/, raizDe = h => h.split('/').slice(0, 3).join('/');
const volta = (raiz, padrao) => { const i = trilha.findIndex(h => raizDe(h) === raiz), a = i > 0 ? trilha[i - 1] : ''; return VOLTA.test(a) ? a : padrao; };
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#/s/"],a[href^="#/a/"],a[href^="#/c/"]'); if (!a || !VOLTA.test(aqui())) return; const h = raizDe(a.getAttribute('href')), r = raizDe(aqui());
  if (h !== r && raizDe(trilha.filter(x => raizDe(x) !== r).at(-1) || '') !== h) trilha = trilha.filter(x => raizDe(x) !== h);   // aberta de novo por outro lugar: o caminho dela recomeça daqui
}, true);
async function abrirRota() {
  document.querySelectorAll('.modal.jan').forEach(m => m.remove());   // "voltar" do aparelho com uma pergunta aberta: ela sai junto com a tela
  trena.receberEm(null); await gravarJa();
  const p = location.hash.replace(/^#\/?/, '').split('/');
  const alvo = p[0] === 'v' ? (['a', 'nc', 'cap'].includes(p[2]) ? (p[4] === 'gerais' ? '' : p[4]) : p[2] === 'dados' || TELAS_TEC.test(p[2]) ? p[3] : '') : '';
  if (p[0] !== 'v' || !p[2] || ['pend', 'sair', 'laudo', 'previa', 'assinar'].includes(p[2])) dePend = '';
  $('#volta-pend')?.remove();
  if (dePend) document.body.insertAdjacentHTML('beforeend', `<a id="volta-pend" class="btn prim" href="#/v/${esc(p[1])}/${dePend}">‹ ${dePend === 'sair' ? 'Antes de sair' : 'Pendências'}</a>`);
  // vai ao campo assim que a tela nova aparece: aparelho lento ou trabalho grande podem demorar. Desiste se a pessoa já mexeu na tela
  if (alvo) { const h = aqui(); let n = 0; const vai = () => { if (aqui() !== h || mexeu) return; if (!(naTela === h && irPara(p[2], alvo)) && ++n < 30) setTimeout(vai, 80); }; setTimeout(vai, 80); }
  await telaDaRota(p); return alvo;
}
async function telaDaRota(p) {
  if (Po.passa(porta) && Po.fechou()) return location.reload();   // o acesso terminou com o app aberto: começa de novo, pela tela de entrada
  if (p[0] === 'entrar' || (!Po.passa(porta) && !(p[0] === 'conta' && p[1] === 'preparar'))) { V = null; return telaEntrar(CTX, porta, p); }
  if (!p[0] && inicioDe() !== '#/') return location.replace(inicioDe());
  if (!abreTela(p)) { V = null; return telaFechada(CTX, p); }   // a gestão não liberou esta parte
  if (p[0] === 'nova') return telaTipoLaudo();
  if (p[0] === 'busca') { V = null; return telaBusca(CTX); }
  if (['clientes', 'c', 'copia', 'gestao', 's', 'a', 'empresa', 'dia'].includes(p[0])) { V = null; buscaIni = ''; }
  if (p[0] === 'dia') return telaDia(CTX, p[1]);
  if (p[0] === 'clientes') return Cli.telaClientes(CTX);
  if (p[0] === 'c' && p[1]) return Cli.telaCliente(CTX, p[1], p[2], p[3], p[4]);
  if (p[0] === 'a' && p[1]) return Ass.telaPredio(CTX, p[1], p[2], p[3]);
  if (p[0] === 'copia') return p[1] === 'arquivar' ? Arq.telaArquivar(CTX) : Copia.telaCopia(CTX);
  if (p[0] === 'mudar') { V = null; return telaMudar(CTX); }
  if (p[0] === 'excluidos') { V = null; return Lixo.telaLixo(CTX); }
  if (p[0] === 'aparelho') { V = null; return telaAparelho(CTX); }
  if (p[0] === 'tutoriais') { V = null; return telaTutoriais(CTX); }
  if (p[0] === 'conta') { V = null; return p[1] === 'preparar' ? telaPreparar(CTX, !Po.passa(porta)) : telaConta(CTX); }
  if (p[0] === 'usuarios') { V = null; return telaUsuarios(CTX, ...p.slice(1)); }
  if (p[0] === 'empresas') { V = null; return telaEmpresas(CTX, ...p.slice(1)); }
  if (p[0] === 's' && p[1]) return p[2] === 'ia' ? Ia.telaIaProposta(CTX, p[1]) : Srv.telaServico(CTX, p[1], p[2]);
  if (p[0] === 'gestao') return p[1] === 'servicos' ? Ges.telaServicos(CTX) : p[1] === 'assessoria' ? Ass.telaPredios(CTX) : p[1] === 'novo' ? telaNovoServico(CTX, p[2], p[3]) : p[1] === 'agenda' ? telaAgenda(CTX, p[2]) : p[1] === 'financeiro' ? (p[2] === 'fixas' ? telaFixas(CTX) : Ges.telaFinanceiro(CTX, p[2])) : p[1] === 'investimentos' ? telaInvestimentos(CTX) : p[1] === 'situacao' ? telaSituacao(CTX, p[2], p[3]) : p[1] === 'precos' ? telaPrecos(CTX, p[2], p[3]) : telaPainel(CTX);
  if (p[0] === 'empresa') { V = null; return p[1] === 'normas' ? telaNormas(CTX) : p[1] === 'layout' ? Lay.telaLayout(CTX, p[2]) : p[1] === 'ia' ? Ia.telaIaEmpresa(CTX) : telaEmpresa(CTX, p[1]); }
  if (p[0] === 'v' && p[1]) {
    const relida = velha && !pendente, vale = nesta(); if (relida) V = null; velha = false;
    if (!V || V.id !== p[1]) {
      const v = await db.lerVistoria(p[1]) || lerNovo(p[1]); if (!vale()) return; V = v && !v.lixo ? normalizar(v) : null;
      if (V) { if (!relida) db.avisarJanelas({ t: 'abri', id: V.id }); basear(V); }
    }
    if (!V) { const x = foraDaqui().find(y => y.id === p[1]); if (x) return telaFora(CTX, x); location.hash = ''; return; }
    if (base.id !== V.id) basear(V);   // aberto por uma lista, já com os dados na mão
    if (ehPar(V) && citasEmDia(V)) salvar();   // mudou a ordem de fotos ou fichas: os números citados no texto acompanham
    if (V.tipoLaudo === 'croqui') return telaCroqui();
    if (V.arq) return Arq.telaArquivado(CTX, origem());   // laudo arquivado: sem as fotos, só dá para ler e abrir o PDF
    if (repetido.id !== V.id || !p[2] || p[2] === 'pend' || p[2] === 'laudo') { await conferirNumero(); if (!vale()) return; }
    const t = { dados: telaDados, fotos: telaFotosImovel, fotosobra: telaFotosObra, art: telaArt, laudo: () => telaLaudo(), previa: () => telaLaudo(true), pavs: telaPavs, rev: () => Rev.telaRevisao(CTX), pend: telaPendencias, sair: telaSair, anexos: () => telaAnexos(CTX), materiais: () => telaMateriais(CTX, /\/(laudo|pend|plano|terapia|reparos)$/.exec(trilha.at(-2) || '')?.[1] || ''), assinar: () => telaAssinar(CTX, { volta: /\/laudo$/.test(trilha.at(-2) || '') ? 'laudo' : 'pend', nomes: pedeRT() ? [V.responsavel.nome, rtDaEmpresa(cfg.ler()).nome] : [] }) };
    if (p[2] === 'planta') return telaPlanta(p[3] || null);
    if (p[2] === 'ia') return Ia.telaIa(CTX, p[3], p[4]);
    if (t[p[2]]) return t[p[2]]();
    if (p[2] === 'a' && p[3]) return p[4] === 'gerais' ? telaGerais(p[3]) : telaAmbiente(p[3]);
    if (p[2] === 'nc' && p[3]) return telaNC(p[3]);
    if (p[2] === 'arrumar' && p[3]) return telaArrumar(CTX, p[3]);
    if (Tec.temTela(V, p[2])) return Tec.abrirTela(p[2], p[3], p[4]);
    return telaVistoria();
  }
  V = null;
  return telaInicio();
}
window.addEventListener('hashchange', rota);
Lembretes.iniciar();
// quem veio de uma lista ('pend' ou 'sair'): a tela abre no campo certo, e um botão leva de volta à lista
let dePend = '';
const campoDados = alvo => app.querySelector(alvo === 'numero' ? '[data-raiz="numero"]' : `[data-c="${CSS.escape(alvo)}"],[data-alvo="${CSS.escape(alvo)}"]`) || document.getElementById(alvo);
function irPara(tela, alvo) {
  const el = tela === 'dados' ? campoDados(alvo)
    : TELAS_TEC.test(tela) ? app.querySelector(`[data-c="${CSS.escape(alvo)}"]`) || Tec.abrirSecao(alvo)
      : tela === 'a' ? app.querySelector({ itens: '.item:not(.feito)', foto: '.fotogeral', medidas: '.med-amb', motivo: '.mot.sem' }[alvo] || '#nada') || (ehLoc(V) ? Tec.abrirSecao(alvo) : null)
        : app.querySelector({ titulo: '[data-n="titulo"]', local: '[data-n="local"]', descricao: '[data-n="descricao"]', requisito: '[data-n="requisito"]', medida: '#medida', abertura: '#abert', fotos: '#cam', croqui: '#marcar', revistoria: '.rev-bloco' }[alvo] || '#nada') || (Tec.perfil(V) ? Tec.abrirSecao(alvo) : null);
  if (!el) return false; abrirEm(el);
  const cx = el.id === 'cam' ? el.closest('.linha2') : el.closest('.fld') || el;
  cx.style.scrollMarginTop = '72px'; cx.scrollIntoView({ block: cx.offsetHeight > innerHeight * .6 ? 'start' : 'center' });   // bloco alto: começa pelo título, abaixo da barra
  cx.classList.add('aqui'); setTimeout(() => cx.classList.remove('aqui'), 2600);
  if (el.matches('input:not([type=file]),textarea')) el.focus({ preventScroll: true });
  return true;
}

function topo(titulo, voltar) {
  return `<header class="topo">${voltar ? `<a class="voltar" href="${voltar}" aria-label="Voltar">‹</a>` : botaoMenu()}
    <h1>${esc(titulo)}</h1><span id="salvo" class="salvo"></span>${botaoTour(tutorial())}${voltar || aqui() === '#/busca' ? '' : botaoBusca()}</header>`;
}

// ---------- início ----------
// "1 ambiente", "3 trechos", "nenhum local"
const contaLocais = v => { if (ehPar(v)) return plural(v.parecer.caps.length, 'capítulo', 'capítulos'); const n = v.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P').length, [um, varios] = Tec.perfil(v) ? ['local', 'locais'] : v.cautelar?.objeto === 'viario' ? ['trecho', 'trechos'] : ['ambiente', 'ambientes']; return n ? plural(n, um, varios) : `nenhum ${um}`; };
// cartão de um trabalho: na lista do início e na ficha do cliente
const etapasTrab = (s, v) => (s.etapas ? `<span class="etapas" aria-label="Etapas">${['Dados', ehPar(v) ? 'Texto' : 'Vistoria', 'Emissão'].map((t, i) => `<span class="et e${s.etapas[i]}"><i></i>${t}${i === 1 && s.etapas[1] === 1 ? ` ${s.pct}%` : ''}</span>`).join('')}</span>` : '');
const resumoTrab = (v, s) => (!s.etapas ? '' : s.grupo === 'emitido' ? `<span class="mini">PDF gerado em ${dataBR(v.emitidoEm)}${Arq.selo(v)}${v.mudou ? ' · <b class="t">mudou depois do PDF</b>' : ''}${s.abertos ? ` · <b class="t">${plural(s.abertos, 'item', 'itens')} sem resposta</b>` : ''}</span>` : `<span class="mini">Próximo passo: <b class="t">${esc(s.prox)}</b>${s.dias > 4 ? ` · sem mudanças há ${s.dias} dias` : ''}</span>`);
const cartaoTrab = (v, s = situacao(v), i = '') => `<a class="cartao" data-i="${i}" href="#/v/${v.id}">
        <span class="mini t">${esc(nomeLaudo(v))}</span>
        <b>${esc(nomeTrab(v))}</b>
        <span>${esc(v.cliente.nome || (ehPar(v) && v.parecer.proc.num ? `Processo ${v.parecer.proc.num}` : 'Contratante não informado'))}${ehPar(v) && !temVistoria(v) ? '' : ` · ${dataBR(v.revistoria?.data || v.vistoria.data) || 'sem data'}`}</span>
        <span class="mini">${v.tipoLaudo === 'croqui' ? plural(v.croqui.folhas.filter(f => f.planta).length, 'desenho', 'desenhos') : `${contaLocais(v)}${ehPar(v) && !v.ncs.length ? '' : ` · ${plural(v.ncs.length, 'ficha', 'fichas')}`} · ${palavra(v)} ${esc(semNumero(v) ? 'sem número' : v.numero)} <b class="t">${esc(v.revisao)}</b>`}</span>${etapasTrab(s, v)}${resumoTrab(v, s)}</a>`;
// com trabalho guardado, pede ao navegador para não apagar os dados quando faltar espaço (uma vez por semana, até ele aceitar)
async function pedirGuarda() {
  try { const s = navigator.storage, k = 'fmm-guarda', d = Number(localStorage.getItem(k)) || 0; if (!s?.persist || Date.now() - d < 6048e5 || await s.persisted()) return; localStorage.setItem(k, String(Date.now())); await s.persist(); } catch { /* navegador sem esse recurso */ }
}
let buscaIni = '';   // a busca continua na volta de um trabalho e some quando a pessoa vai para outra área do app
async function telaInicio() {
  const vale = nesta(), [brutas, clientes, servicos, lancamentos, atividades, demandas, visitas] = await Promise.all([db.listarVistorias(), ...['clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas'].map(g => db.listar(g))]);
  const lista = brutas.map(normalizar).sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')), num = new Map(lista.map((v, i) => [v, i]));
  if (lista.length) pedirGuarda(); const nLixo = await Lixo.conferirLixo(CTX), E = cfg.ler(), fora = foraDaqui().filter(x => !lista.some(v => v.id === x.id)), Dd = { clientes, servicos, ...separarLancs(lancamentos), atividades, demandas, visitas, vistorias: lista, fora, E }, dia = separar(Dd, nomeTrab);
  const sit = new Map(lista.map(v => [v, situacao(v)]));
  const GR = [['todos', 'Todos'], ['andamento', 'Em andamento'], ['emitido', 'Emitidos'], ['croqui', 'Croquis']].map(([k, t]) => [k, t, lista.filter(v => k === 'todos' || sit.get(v).grupo === k).length]).filter(g => g[2]);
  let filtro = sessionStorage.getItem('fmm-filtro') || 'todos'; if (!GR.some(g => g[0] === filtro)) filtro = 'todos';
  const tipoDe = v => (ehAuto(v) ? 'auto' : v.tipoLaudo), TP = OPCOES_LAUDO.filter(t => t.id !== 'croqui').map(t => [t.o || t.id, t.nome, lista.filter(v => tipoDe(v) === (t.o || t.id)).length]).filter(t => t[2]);
  let tipo = sessionStorage.getItem('fmm-filtro-tipo') || ''; if (TP.length < 2 || !TP.some(t => t[0] === tipo)) tipo = '';

  const semAc = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const textoDe = v => semAc([v.numero, v.cliente.nome, v.imovel.empreendimento, v.imovel.unidade, v.imovel.endereco, v.imovel.cidade, v.imovel.construtora, v.croqui?.titulo, v.parecer?.assunto, v.parecer?.proc.num, dataBR(v.vistoria.data), dataRef(v) && nomeMes(dataRef(v)), nomeLaudo(v), OPCOES_LAUDO.find(t => t.id === v.tipoLaudo)?.nome].join(' '));
  if (!vale()) return;
  app.innerHTML = `${topo('Laudos e vistorias')}
  <main class="pad">

    ${Ap.avisoVersao()}${Po.avisoPrazo()}${Ap.avisoInstalar()}${avisoTrazer(CTX, lista.length || (online() ? 0 : clientes.length + servicos.length))}
    <a class="btn prim grande" href="#/nova">+ Novo trabalho</a>
    ${Ini.blocoHoje(dia.dia, dia, usa(Dd) ? resumo(Dd, E, dia) : null)}
    ${Copia.lembrete(lista)}
    <h2>Trabalhos neste aparelho <small>${lista.length}</small></h2>
    ${lista.length > 3 ? '<input class="txt-in" id="busca" type="search" placeholder="Nome, endereço, mês ou nº" aria-label="Procurar trabalho por nome, endereço, unidade, mês ou número do laudo">' : ''}
    ${GR.length > 2 || TP.length > 1 ? `<div class="chips filtros">${GR.length > 2 ? GR.map(([k, t, n]) => `<button class="chip ${filtro === k ? 'on' : ''}" data-gr="${k}">${t} <small>${n}</small></button>`).join('') : ''}${TP.length > 1 ? `<select class="chip" id="ftipo" aria-label="Tipo de laudo"><option value="">Todos os tipos</option>${TP.map(([k, t, n]) => `<option value="${k}" ${k === tipo ? 'selected' : ''}>${esc(t)} (${n})</option>`).join('')}</select>` : ''}</div>` : ''}
    <div id="trabs">${lista.length ? Ini.listaPorMes(Ini.porMes(lista), v => cartaoTrab(v, sit.get(v), num.get(v))) : '<p class="vazio">Nenhum trabalho ainda.</p>'}</div>
    <p class="vazio" id="nadaf" hidden>Nenhum trabalho encontrado.</p><div id="tudo" hidden>${linkTudo}</div>
    ${blocoFora(fora)}
    <a class="btn link" href="#/copia">Guardar ou abrir uma cópia de segurança</a>${Ap.linkInstalar()}
    ${nLixo ? `<a class="btn link" href="#/excluidos">Excluídos: ${plural(nLixo, 'trabalho', 'trabalhos')} para recuperar</a>` : ''}
    <p class="nota">${online() ? 'Os laudos e as fotos ficam neste aparelho. O resto vai também para a conta da empresa. Tudo funciona sem internet.' : 'Os dados ficam neste aparelho e funcionam sem internet.'}</p>
  </main>`;
  const txt = lista.map(textoDe), filtrar = () => {
    const ps = semAc(buscaIni).split(/\s+/).filter(Boolean); let n = 0;
    app.querySelectorAll('#trabs [data-i]').forEach(el => { const v = lista[+el.dataset.i], ok = (filtro === 'todos' || sit.get(v).grupo === filtro) && (!tipo || filtro === 'croqui' || tipoDe(v) === tipo) && ps.every(p => txt[+el.dataset.i].includes(p)); el.hidden = !ok; n += ok; });
    Ini.arrumarMeses(app, ps.length > 0); $('#nadaf').hidden = !!n || !lista.length; $('#tudo').hidden = !ps.length; if ($('#ftipo')) { $('#ftipo').hidden = filtro === 'croqui'; $('#ftipo').classList.toggle('on', !!tipo); }
  };
  app.querySelectorAll('[data-gr]').forEach(b => b.onclick = () => { filtro = b.dataset.gr; sessionStorage.setItem('fmm-filtro', filtro); app.querySelectorAll('[data-gr]').forEach(x => x.classList.toggle('on', x === b)); filtrar(); });
  if ($('#ftipo')) $('#ftipo').onchange = e => { tipo = e.target.value; sessionStorage.setItem('fmm-filtro-tipo', tipo); filtrar(); };
  if ($('#busca')) { $('#busca').value = buscaIni; $('#busca').oninput = e => { buscaIni = e.target.value; filtrar(); }; } else buscaIni = '';
  filtrar(); Ini.ligarHoje(CTX, refazer(telaInicio)); ligarTrazer(CTX, refazer(telaInicio));
}

function telaTipoLaudo() {
  app.innerHTML = `${topo('Novo trabalho', '#/')}
  <main class="pad">
    <h2>O que será feito?</h2>
    <div class="lista">${OPCOES_LAUDO.filter(t => podeTipo(t.id, t.o)).map(t => `<button class="cartao opc ${t.ativo ? '' : 'off'}" data-tl="${t.id}" data-to="${t.o || ''}" ${t.ativo ? '' : 'disabled'}>
      <b>${esc(t.nome)}</b><span>${esc(t.desc)}</span>${t.ativo ? '' : '<span class="selo">em breve</span>'}</button>`).join('')}</div>
  </main>`;
  const criar = (tl, obj) => { V = novaVistoria(tl, obj); try { sessionStorage.setItem(NOVO, JSON.stringify(V)); } catch { /* sem espaço: fica só na memória */ } location.hash = `#/v/${V.id}${tl === 'croqui' ? '' : '/dados'}`; };
  app.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => {
    if (b.dataset.tl === 'parecer') return Par.escolherEspecie(d => criar('parecer', d));
    if (b.dataset.tl === 'locacao') return Loc.escolherFase(criar);
    if (b.dataset.tl !== 'cautelar') return criar(b.dataset.tl, b.dataset.to || undefined);
    modal(`<h2>Vistoria cautelar: o que será vistoriado?</h2>${textoInfo('cautelarObj').replace(/^<h2>.*?<\/h2>/, '')}`, [
      { t: 'Cancelar', f: () => {} }, { t: 'Via pública (uma rua)', f: () => criar('cautelar', 'viario') }, { t: 'Edificação (casa ou prédio)', prim: true, f: () => criar('cautelar', 'edificacao') }]);
  });
}

// ---------- dados ----------
const pegar = caminho => caminho.split('.').reduce((o, k) => o?.[k], V);
function definir(caminho, val) { const ks = caminho.split('.'); let o = V; ks.slice(0, -1).forEach(k => { o = o[k] ??= {}; }); o[ks.at(-1)] = val; }
function campo(rotulo, caminho, tipo = 'text', extra = '') {
  const val = pegar(caminho);
  if (tipo === 'check') return `<label class="chk"><input type="checkbox" data-c="${caminho}" ${val ? 'checked' : ''}> ${rotulo}</label>`;
  if (tipo === 'area') return `<label class="fld">${rotulo}<textarea data-c="${caminho}" rows="2" ${extra}>${esc(val)}</textarea></label>`;
  return `<label class="fld">${rotulo}${ehTexto(tipo, extra) ? umaLinha(val, `data-c="${caminho}" ${extra}`) : `<input type="${tipo}" data-c="${caminho}" value="${esc(val)}" ${extra}>`}</label>`;
}
const chave = (rotulo, caminho, desc, extra = '') => `<label class="chave"><span><b>${rotulo}</b>${desc ? `<small>${desc}</small>` : ''}</span>${extra}<input type="checkbox" role="switch" data-c="${caminho}" ${pegar(caminho) ? 'checked' : ''}><i></i></label>`;
// Chips de escolha única gravados num caminho (ex.: cautelar.conservacao)
const opcoes = (rotulo, caminho, lista) => `<div class="fld">${rotulo}<div class="chips">${lista.map(o => `<button class="chip ${pegar(caminho) === o ? 'on' : ''}" data-op="${caminho}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;

// Parte recolhida da tela Dados: o título diz o que já foi preenchido, e ela continua aberta enquanto a pessoa mexe nela
let abertas = { id: '', s: new Set() };
const parte = (k, t, corpo) => `<details class="mais parte" data-parte="${k}" ${abertas.s.has(k) ? 'open' : ''}><summary><h2>${t}</h2><small data-res="${k}"></small></summary><div class="form">${corpo}</div></details>`;
const falta = t => `<b class="t">${t}</b>`, lt = l => l.filter(x => String(x || '').trim()).map(x => esc(String(x).trim())).join(' · ');
// o que aparece no título de cada parte enquanto ela está fechada
const RESUMOS = {
  pac: () => esc(V.pacotes.map(k => pacote(k)?.nome).filter(Boolean).join(', ')) || 'nenhum pacote ligado',
  laudo: () => { const o = V.opcionais, l = [o.art && 'ART', o.croqui && 'croqui', o.fotosImovel && 'fotos gerais', o.areas && 'medição de áreas', o.fotoHora && 'hora nas fotos', o.fotoLocal && 'local nas fotos', V.cliente.exibirCpf && 'CPF ou CNPJ'].filter(Boolean); return `${semNumero(V) ? falta('sem número') : `nº ${esc(V.numero)}`} · ${l.length ? `com ${listaTxt(l)}` : 'sem opcionais'}`; },
  docs: () => { const l = docsDe(V).filter(d => V.documentos[d.k]).map(d => d.t); return l.length ? esc(l.join(', ')) : V.docsNenhum ? 'nenhum documento foi recebido' : falta('sem resposta'); },
  eq: () => (V.equipamentos.length ? `${plural(V.equipamentos.length, 'marcado', 'marcados')}${V.eqOk ? '' : ', confira a lista'}` : falta('nenhum marcado')),
  quem: () => lt([V.responsavel.nome, V.responsavel.titulo, V.responsavel.crea]) || falta('sem o nome'),
  obra: () => { const o = V.cautelar.obra; return lt([o.desc, o.situacao]) || falta('preencher'); },
  nivel: () => { const n = nivelDe(V); return n ? `Nível ${n}` : falta('escolher'); },
  desc: () => { const k = V.cautelar, l = ehVia() ? [k.largura && `pista de ${k.largura} m`, k.pavimento, k.conservacao] : [k.uso, k.pavimentos && plural(+k.pavimentos || 0, 'pavimento', 'pavimentos'), k.estrutura, k.padrao, k.conservacao]; return lt(l) || falta('preencher'); },
  auto: () => Auto.resumoLei(CTX, falta),
  loc: () => Loc.resumoPartes(),
  ocup: () => { const k = V.cautelar, a = ehVia() ? '' : ACESSOS.find(x => x[0] === k.acesso)?.[1]; return `${lt([k.ocupante, a]) || (ehVia() ? 'opcional' : falta('dizer como foi o acesso'))}${k.assOcupante ? ' · assinado' : ''}`; },
};
// ao ligar "Local nas fotos", o aparelho pergunta na hora, e não na primeira foto
async function testarLocal(refaz) {
  const id = V.id, volta = soAqui(refaz), g = await pedirLocal(); if (Array.isArray(g)) return toast(`Local liberado. Neste momento, o erro é de até ${g[2]} m.`, 5000);
  if (g.erro === 2 || g.erro === 3) return toast(`O aparelho não achou um local preciso agora${g.longe ? ` (erro de ${g.longe} m)` : ''}. O app tenta de novo em cada foto.`, 6000);
  await noTrabalho(id, v => { v.opcionais.fotoLocal = false; }); volta(); toast(g.erro === 1 ? 'O local não foi autorizado. Libere a localização para este app nas configurações do aparelho e ligue de novo.' : 'Este aparelho não informa o local.', 7000);
}
// quem da empresa foi à vistoria: tocar no nome põe ou tira da linha da equipe
const membro = e => [e.nome, e.titulo].filter(cheio).join(', ');
function chipsEquipe() {
  const l = cfg.ler().engenheiros.filter(e => cheio(e.nome)), atual = String(V.vistoria.equipe || '');
  return l.length > 1 ? `<div class="chips" role="group" aria-label="Quem participou da vistoria">${l.map(e => `<button type="button" class="chip ${atual.includes(e.nome) ? 'on' : ''}" aria-pressed="${atual.includes(e.nome)}" data-eqp="${esc(e.id)}">${esc(e.nome)}</button>`).join('')}</div>` : '';
}
function ligarEquipe() {
  app.querySelectorAll('[data-eqp]').forEach(b => { b.onclick = () => {
    const e = cfg.ler().engenheiros.find(x => x.id === b.dataset.eqp), partes = String(V.vistoria.equipe || '').split(';').map(x => x.trim()).filter(Boolean), tinha = partes.some(x => x.includes(e.nome));
    const novo = (tinha ? partes.filter(x => !x.includes(e.nome)) : [...partes, membro(e)]).join('; '), i = app.querySelector('[data-c="vistoria.equipe"]');
    definir('vistoria.equipe', novo); salvar(); if (i) i.value = novo; b.classList.toggle('on', !tinha); b.setAttribute('aria-pressed', !tinha);
  }; });
}
function telaDados() {
  if (abertas.id !== V.id) abertas = { id: V.id, s: new Set() };
  const caut = ehCaut(), via = ehVia(), K = V.cautelar, insp = Tec.ehInsp(V), inv = Tec.ehInv(V), compra = Tec.ehCompra(V), par = ehPar(V), foi = !par || temVistoria(V), tecn = insp || inv || compra, loc = ehLoc(V), doc = palavra(V);   // foi: houve ida ao local
  const E = cfg.ler();
  const pacs = PACOTES.filter(p => !p.comp), comps = PACOTES.filter(p => p.comp);
  const chPac = p => `<label class="chave larga" for="pac-${p.id}"><span><b>${esc(p.id)}. ${esc(p.nome)}</b><small>${esc(p.info.split('.')[0])}.</small></span><button class="i" type="button" data-pinfo="${p.id}" aria-label="O que entra">i</button><input type="checkbox" role="switch" id="pac-${p.id}" data-pac="${p.id}" ${V.pacotes.includes(p.id) ? 'checked' : ''}><i></i></label>`;
  const rotDados = caut ? (via ? 'Via pública vistoriada' : 'Edificação vistoriada') : par ? 'Imóvel ou local' : V.tipoLaudo === 'obra' ? 'Obra' : V.tipoLaudo === 'areas' || insp ? 'Edificação' : 'Imóvel';
  app.innerHTML = `${topo(par ? `Dados do ${doc}` : 'Dados da vistoria', `#/v/${V.id}`)}
  <main class="pad form">
    <p class="mini t">${par ? (podeTrocar(V) ? 'Não é parecer nem perícia?' : esc(especie(V).t)) : esc(nomeLaudo(V))}${caut ? ` · ${via ? 'via pública' : 'edificação'}` : loc ? ` · ${nomeFase(V).toLowerCase()}` : ''}${V.revisao !== 'R00' ? ` · revisão ${esc(V.revisao)}` : ''}${podeTrocar(V) ? ' <button class="btn link junto" type="button" id="trocat">Trocar o tipo</button>' : ''}</p>
    ${par ? Par.chipsEspecie(V) : ''}${insp ? Auto.blocoFinalidade(CTX) : ''}${loc ? Loc.blocoFase() : ''}
    <button class="btn sec" id="copiard" hidden>${Cop.rotulo(V)}</button>
    <h2>Contratante</h2>
    ${par && V.parecer.doc === 'per' ? '<p class="mini">Na perícia judicial, quem pede é o juízo. O contratante pode ficar em branco.</p>' : ''}
    ${Cli.blocoCliente()}
    <div class="fld" id="trat">Tratamento<div class="chips">${['Sr.', 'Sra.', 'Empresa', 'Condomínio'].map(o => `<button class="chip ${V.cliente.tratamento === o ? 'on' : ''}" data-trat="${o}">${o}</button>`).join('')}</div></div>
    ${campo(V.cliente.tratamento === 'Empresa' ? 'Razão social' : V.cliente.tratamento === 'Condomínio' ? 'Nome do condomínio' : V.cliente.tratamento ? 'Nome completo' : 'Nome ou razão social', 'cliente.nome')}
    <label class="fld"><span class="rot">CPF ou CNPJ (para a nota fiscal) ${btnI('doc')}</span><input data-c="cliente.cpf" data-mask="doc" value="${esc(V.cliente.cpf)}" inputmode="numeric" placeholder="000.000.000-00"><small class="dica-doc mini"></small></label>
    ${['Empresa', 'Condomínio'].includes(V.cliente.tratamento) ? campo('Representado por (nome e função)', 'cliente.repr', 'text', 'placeholder="ex.: Maria Souza, síndica"') : ''}
    ${caut || par || (V.cliente.tratamento === 'Condomínio' && (insp || V.tipoLaudo === 'areas')) ? '' : `<div class="fld"><span class="rot">Condição do contratante ${btnI('condicao')}</span><div class="chips">${condicoesDe(V).filter(o => (o.id === 'interessado' ? compra : o.id !== 'sindico' || !(compra || V.cliente.tratamento === 'Condomínio')) || V.cliente.condicao === o.id).map(o => `<button class="chip ${V.cliente.condicao === o.id ? 'on' : ''}" data-cond="${o.id}">${esc(condDe(o.id, V.cliente.tratamento))}</button>`).join('')}</div></div>`}
    <div class="linha2"><label class="fld">Telefone<input type="tel" data-c="cliente.telefone" data-mask="tel" value="${esc(V.cliente.telefone)}" inputmode="tel" placeholder="(13) 90000-0000"></label>${campo('E-mail', 'cliente.email', 'email')}</div>
    <h2>${rotDados}</h2>
    ${par ? '<p class="mini">Só o que ajudar a identificar o local. Se o assunto não é um imóvel, deixe em branco.</p>' : ''}
    ${via ? '' : `<div class="fld"><span class="rot">Tipo de imóvel ${par ? '' : btnI(tecn || loc ? 'tipoImovelTec' : 'tipoImovel')}</span><div class="chips">${TIPOS_IMOVEL.map(t => `<button class="chip ${V.imovel.tipo === t.id ? 'on' : ''}" data-ti="${t.id}">${esc(nomeTipo(t))}</button>`).join('')}</div></div>`}
    ${caut ? '' : campo(V.tipoLaudo === 'obra' ? 'Nome da obra ou do local (opcional)' : tecn || par || loc ? 'Nome da edificação ou do condomínio (se houver)' : 'Empreendimento', 'imovel.empreendimento')}
    ${caut || V.tipoLaudo === 'areas' || insp ? '' : campo(V.tipoLaudo === 'obra' ? 'Complemento (ex.: casa 2, lote 14)' : inv || compra || par || loc ? 'Unidade ou complemento (ex.: Apto 52, casa 2)' : 'Unidade (ex.: Apto 52, Bloco B, vaga 31)', 'imovel.unidade')}
    ${caut || compra || par || loc ? '' : campo(V.tipoLaudo === 'obra' ? 'Empresa executora (construtora ou empreiteira)' : tecn ? 'Construtora (se souber)' : 'Construtora / incorporadora', 'imovel.construtora')}
    ${campo(via ? 'Logradouro e trecho (ex.: Rua das Flores, do nº 100 ao nº 300)' : 'Endereço (rua e número)', 'imovel.endereco')}
    ${caut && !via ? campo('Complemento (ex.: casa 2, apto 31)', 'imovel.unidade') : ''}
    ${compra || par || loc ? campo('Cidade/UF', 'imovel.cidade') : `<div class="linha2">${campo('Cidade/UF', 'imovel.cidade')}${caut ? (via ? campo('Extensão do trecho (m)', 'cautelar.extensao', 'text', 'inputmode="decimal" data-tm') : campo('Área construída aproximada (m²)', 'imovel.areaMemorial', 'text', 'inputmode="decimal"')) : campo(V.tipoLaudo === 'recebimento' ? 'Área privativa no memorial (m²)' : V.tipoLaudo === 'obra' ? 'Área da obra no projeto (m²)' : inv ? 'Área do imóvel (m²), se souber' : 'Área construída (m²)', 'imovel.areaMemorial', 'text', 'inputmode="decimal"')}</div>`}
    <h2>Vistoria</h2>
    ${par ? `<div class="fld" id="parecer.vist"><span class="rot">Houve vistoria do local? ${btnI('vistPar')}</span><div class="chips">${[['sim', 'Sim'], ['nao', 'Não']].map(([k, t]) => `<button class="chip ${V.parecer.vist === k ? 'on' : ''}" data-op="parecer.vist" data-v="${k}" aria-pressed="${V.parecer.vist === k}">${t}</button>`).join('')}</div></div>` : ''}
    ${foi ? `${campo(V.vistoria.visitas?.length ? 'Data da primeira visita' : 'Data da vistoria', 'vistoria.data', 'date')}
    ${Ida.blocoTempo(CTX, V.vistoria, 'vistoria')}
    ${campo(caut ? 'Quem acompanhou (além do ocupante, se houver)' : `Quem acompanhou (ex.: Sr. João Silva, ${compra ? 'corretor' : loc ? 'locatário' : 'contratante'})`, 'vistoria.acompanhantes')}
    ${Ida.blocoFeito(CTX)}
    ${campo('Equipe que participou (nome e função)', 'vistoria.equipe', 'text', 'placeholder="ex.: João Silva, estagiário de engenharia"')}${chipsEquipe()}
    ${caut || tecn || par || loc ? '' : campo(V.tipoLaudo === 'obra' ? 'Representante da empresa executora (se houver)' : 'Representante da construtora (se houver)', 'vistoria.representante')}
    ${!pedeForn(V) ? '' : `<div class="bloco forn" id="forn"><span class="rot">O que estava ligado no dia ${btnI('forn')}</span>${FORN.map(([k, t]) => `<div class="tst-q"><span>${t}</span><div class="chips" role="group" aria-label="${t}">${[[true, 'Sim'], [false, 'Não']].map(([x, r]) => `<button type="button" class="chip ${V.vistoria[k] === x ? 'on' : ''}" data-forn="${k}" data-fv="${x}" aria-pressed="${V.vistoria[k] === x}">${r}</button>`).join('')}</div></div>`).join('')}</div>`}
    ${campo(via ? 'Trechos não vistoriados e motivo (se houver)' : 'Locais não acessados e motivo (se houver)', 'vistoria.naoAcessados', 'area')}
    ${Ida.blocoIdas(CTX)}` : ''}
    <div class="partes dados">
    ${ehAuto(V) ? parte('auto', 'Lei e notificação da Prefeitura', Auto.blocoLei(CTX)) : ''}
    ${loc ? parte('loc', 'Partes e contrato', Loc.blocoPartes()) : ''}
    ${caut ? parte('ocup', via ? 'Quem acompanhou pela via (opcional)' : 'Proprietário ou ocupante', `<p class="mini rot"><span>${via ? 'Morador, comerciante ou agente público' : 'Quem abriu a porta e acompanhou'}</span> ${btnI('ocupante')}</p>
      ${Caut.blocoAcesso(CTX)}
      ${campo('Nome', 'cautelar.ocupante')}
      ${via ? '' : opcoes('Condição', 'cautelar.ocupanteCond', ['Proprietário(a)', 'Locatário(a)', 'Síndico(a)', 'Responsável', 'Ocupante'])}
      <label class="fld">Telefone<input type="tel" data-c="cautelar.ocupanteTel" data-mask="tel" value="${esc(K.ocupanteTel)}" inputmode="tel"></label>
      <div class="ass-prev" id="termo">${K.assOcupante ? '<img id="assoc" alt="Assinatura do ocupante">' : `<span class="mini">Sem assinatura. Ela entra no termo de ${via ? 'acompanhamento' : 'autorização de acesso'}, que sai como anexo do laudo.</span>`}</div>
      <button class="btn sec" id="assocb">${K.assOcupante ? 'Colher a assinatura de novo' : via ? 'Colher a assinatura de quem acompanhou' : 'Colher a assinatura de quem autorizou'}</button>`) : ''}
    ${caut ? parte('desc', via ? 'Descrição da via' : 'Descrição do imóvel', via ? `<div class="linha2">${campo('Largura da pista (m)', 'cautelar.largura', 'text', 'inputmode="decimal" data-tm')}${campo('Calçadas (material)', 'cautelar.calcadas')}</div>
      ${trena.barra()}
      ${opcoes('Pavimento da pista', 'cautelar.pavimento', ['Asfalto', 'Paralelepípedo', 'Bloco intertravado', 'Concreto', 'Sem pavimento'])}
      ${opcoes('Drenagem', 'cautelar.drenagem', ['Bocas de lobo e galerias', 'Só sarjetas', 'Inexistente'])}
      ${opcoes('Tráfego', 'cautelar.trafego', ['Leve', 'Médio', 'Pesado'])}
      ${opcoes('Estado geral de conservação', 'cautelar.conservacao', CONSERVACAO)}` : Caut.blocoDescricao(CTX)) : ''}
    ${caut ? parte('obra', 'Obra vizinha', Caut.blocoObra(CTX)) : ''}
    ${caut && !via ? parte('nivel', 'Nível da vistoria', Caut.blocoNivel(CTX)) : ''}
    ${caut || tecn || par || loc ? '' : parte('pac', 'Pacotes de itens', `<p class="mini rot"><span>Partes do imóvel verificadas uma vez só</span> ${btnI('pacotes')}</p><div class="chaves">${pacs.map(chPac).join('')}</div>
      <p class="mini rot"><span>Complementos</span> ${btnI('complementos')}</p><div class="chaves">${comps.map(chPac).join('')}</div>`)}
    ${parte('laudo', `Número e opcionais do ${doc}`, `${compra ? `<div class="fld"><span class="rot">Nome do documento ${btnI('docCompra')}</span><div class="chips">${[['laudo', 'Laudo técnico'], ['parecer', 'Parecer técnico']].map(([k, t]) => `<button class="chip ${doc === k ? 'on' : ''}" data-op="compra.doc" data-v="${k}">${t}</button>`).join('')}</div></div>` : ''}<label class="fld">Número do ${doc}<input data-raiz="numero" value="${esc(V.numero)}"></label><p class="mini num-dica" id="num-dica" role="status"></p>
      <p class="mini rot"><span>O que entra neste ${doc}</span> ${btnI(par ? 'opcionaisPar' : loc ? 'opcionaisLoc' : tecn ? 'opcionaisTec' : 'opcionais')}</p>
      <div class="chaves">
      ${chave('ART', 'opcionais.art', `${insp ? 'Exigida no laudo de inspeção predial' : 'A lei pede ART em todo serviço'}. Ligada, o PDF dela entra no anexo A, cada página numa folha inteira`)}
      ${par && !capFichas(V) && !V.opcionais.croqui ? '' : chave('Croqui', 'opcionais.croqui', caut || tecn || par || loc ? `Planta ou croqui com a localização de cada ${termoNC()}; sai ${compra || par ? 'junto das fichas' : 'no item 7'}` : 'Envie a planta ou desenhe o croqui antes de começar; sai no item 7')}
      ${chave(rotFotos(), 'opcionais.fotosImovel', via ? 'Vista geral do trecho, esquinas, referências' : par ? 'Fachada, acesso, entorno; saem antes dos capítulos' : 'Fachada, acesso, porta da unidade')}
      ${chave('Dia e hora nas fotos', 'opcionais.fotoHora', 'Saem na legenda, como a câmera gravou')}
      ${chave('Local nas fotos', 'opcionais.fotoLocal', 'Coordenadas na legenda. O aparelho pede a sua permissão')}
      ${tecn ? chave('Passo a passo dos serviços', 'opcionais.passos', `Etapas, materiais e cuidados de cada serviço indicado. ${compra ? 'Ligue se o comprador já for contratar os reparos' : 'Desligue para um laudo mais curto: fica só a lista dos serviços'}`) : ''}
      ${caut || tecn || par || loc ? '' : chave('Medição de áreas', 'opcionais.areas', 'Medidas de cada ambiente (trena), conferência com o projeto e comparação com o memorial; item 4.1')}
      ${chave(`Exibir o CPF ou CNPJ no ${doc}`, 'cliente.exibirCpf', 'O documento é sempre pedido no cadastro')}
      </div>
      ${V.opcionais.areas && !caut && !tecn && !loc ? `<label class="fld"><span class="rot">Tolerância das dimensões em relação ao projeto (%) ${btnI('tolDim')}</span><input data-c="opcionais.tolDim" value="${esc(V.opcionais.tolDim)}" inputmode="decimal"></label>` : ''}`)}
    ${insp || compra || par ? '' : parte('docs', 'Documentos recebidos', `<div class="linha2" id="docsrec">${docsDe(V).map(d => campo(esc(d.t), `documentos.${d.k}`, 'check')).join('')}<label class="chk"><input type="checkbox" id="docnen" ${V.docsNenhum ? 'checked' : ''}> Nenhum documento foi recebido</label></div>`)}
    ${!foi ? '' : parte('eq', 'Equipamentos usados', `<p class="mini">${V.eqOk ? 'Deixe marcado só o que foi usado nesta vistoria.' : 'O app marcou os mais comuns neste tipo de trabalho. Confira e deixe só o que foi usado.'} <a class="t" href="#/empresa/equipamentos">Editar a lista</a></p>
      <div class="eqs" id="equips">${E.equipamentos.map(e => `<label class="chk"><input type="checkbox" data-eq="${e.id}" ${V.equipamentos.includes(e.id) ? 'checked' : ''}> <span>${esc(e.nome)}<small>${esc(e.modelo)}</small></span></label>`).join('')}</div><div id="eqcert"></div>`)}
    ${parte('quem', `Quem fez ${foi ? 'a vistoria e ' : ''}o ${doc}`, `<p class="mini rot"><span>Responsável técnico da empresa: <b>${esc(E.resp.titulo)} ${esc(E.resp.nome)}</b>${E.resp.crea ? ` · ${esc(E.resp.crea)}` : ''}. Ele(a) consta em todos os laudos. Se quem elaborou for outra pessoa, ela aparece na folha de controle e na assinatura. <a class="t" href="#/empresa/equipe">Editar a equipe</a></span> ${btnI('engenheiro')}</p>
      ${E.engenheiros.length > 1 ? `<div class="chips">${E.engenheiros.map(e => `<button class="chip ${V.responsavel.engId === e.id || (!V.responsavel.engId && V.responsavel.nome === e.nome) ? 'on' : ''}" data-eng="${e.id}">${esc(e.nome || 'sem nome')}</button>`).join('')}</div>` : ''}
      ${campo('Nome de quem elaborou', 'responsavel.nome')}
      <div class="linha2 solta">${campo('Cargo', 'responsavel.titulo')}${campo('Registro (CREA, CAU, CFT)', 'responsavel.crea')}</div>
      ${V.opcionais.art ? campo('Nº da ART', 'responsavel.art', 'text', 'inputmode="numeric"') : ''}`)}
    </div>
    <button class="btn prim grande" id="seguir">${insp ? 'Continuar: edificação e histórico ›' : inv ? 'Continuar: relato e triagem ›' : compra ? 'Continuar: negócio e histórico ›' : par ? 'Continuar: assunto e objetivo ›' : V.opcionais.croqui && !V.planta ? 'Continuar: planta ou croqui ›' : `Continuar para os ${loc ? 'locais' : 'ambientes'} ›`}</button>
  </main>`;
  // o que chega um instante depois (botão de copiar, bloco do cliente e dica do número) já entra com o tamanho de antes: a tela não pula
  const redesenhar = () => { const y = scrollY, antes = ['copiard', 'clbloco', 'num-dica'].map(k => [k, $(`#${k}`)]); telaDados(); antes.forEach(([k, e]) => { const n = $(`#${k}`); if (e && n) { n.hidden = e.hidden; n.innerHTML = e.innerHTML; } }); scrollTo(0, y); };
  const ix = indice(partesDosTitulos());
  ligarEquipe();
  if ($('#trocat')) $('#trocat').onclick = () => trocarTipo(CTX, () => { telaDados(); scrollTo(0, 0); });
  $('.voltar').addEventListener('click', e => { if (nuncaGravado(V)) { e.preventDefault(); location.hash = '#/nova'; } });   // tocou no tipo errado: volta para a escolha
  app.querySelectorAll('[data-parte]').forEach(d => { d.ontoggle = () => { if (d.isConnected) abertas.s[d.open ? 'add' : 'delete'](d.dataset.parte); }; });
  // bolinhas do que falta, na barra e no título das partes fechadas, com o resumo de cada uma
  const sinais = () => {
    if (!app.querySelector('[data-res]')) return;
    const hs = [...app.querySelectorAll('main h2')], cor = new Map();
    listaPend().filter(p => p.link?.includes(`/${V.id}/dados/`)).forEach(p => { const e = campoDados(p.link.split('/').pop()), h = e && hs.filter(x => x.compareDocumentPosition(e) & 4).at(-1); if (h && cor.get(h) !== 'r') cor.set(h, p.g); });
    hs.forEach(h => { const c = cor.get(h) || '', d = h.closest('[data-parte]'); ix?.sinal(h, c); if (d) { if (c) d.dataset.p = c; else delete d.dataset.p; } });
    app.querySelectorAll('[data-res]').forEach(s => { s.innerHTML = RESUMOS[s.dataset.res](); });
  };
  sinais(); app.querySelector('main').addEventListener('change', () => setTimeout(sinais));
  // campos em metros: a medida da trena vai para o campo tocado por último
  let campoM = null; app.querySelectorAll('[data-tm]').forEach(i => i.addEventListener('focus', () => { campoM = i; }));
  trena.receberEm(m => { if (!campoM?.isConnected) return; campoM.value = f2(m); campoM.dispatchEvent(new Event('input')); navigator.vibrate?.(60); toast(`Medida recebida: ${campoM.value} m`); });
  app.querySelectorAll('[data-c]').forEach(el => el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
    definir(el.dataset.c, el.type === 'checkbox' ? el.checked : el.value);
    if (el.checked && el.dataset.c.startsWith('documentos.')) { V.docsNenhum = false; if ($('#docnen')) $('#docnen').checked = false; }
    salvar();
    if (el.dataset.c.startsWith('opcionais.') && el.type === 'checkbox') redesenhar();
    if (el.dataset.c === 'opcionais.fotoLocal' && el.checked) testarLocal(redesenhar);
  }));
  // "nenhum documento" é uma resposta: sem ela, o laudo diz que os documentos não foram informados
  if ($('#docnen')) $('#docnen').onchange = e => { V.docsNenhum = e.target.checked; if (V.docsNenhum) docsDe(V).forEach(d => { V.documentos[d.k] = false; const i = app.querySelector(`[data-c="documentos.${d.k}"]`); if (i) i.checked = false; }); salvar(); };
  app.querySelectorAll('[data-forn]').forEach(b => b.onclick = () => {
    const k = b.dataset.forn, x = b.dataset.fv === 'true'; V.vistoria[k] = V.vistoria[k] === x ? null : x; salvar();
    app.querySelectorAll(`[data-forn="${k}"]`).forEach(o => { const on = String(V.vistoria[k]) === o.dataset.fv; o.classList.toggle('on', on); o.setAttribute('aria-pressed', on); }); sinais();
  });
  app.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { definir(b.dataset.op, pegar(b.dataset.op) === b.dataset.v ? '' : b.dataset.v); salvar(); redesenhar(); });
  Ida.ligarIdas(CTX, redesenhar); if (insp) Auto.ligarDados(CTX, redesenhar, { aoLigar: () => { abertas.s.add('auto'); } });
  if (Cop.pode(V)) db.listarVistorias().then(l => { const b = $('#copiard'), outros = l.filter(x => x.id !== V?.id && Cop.serve(x)); if (b && outros.length) { b.hidden = false; b.onclick = () => Cop.escolher(CTX, outros, redesenhar); } });
  app.querySelectorAll('[data-pinfo]').forEach(b => b.onclick = e => { e.preventDefault(); const p = pacote(b.dataset.pinfo); modal(`<h2>${esc(p.id)}. ${esc(p.nome)}</h2><p>${esc(p.info)}</p>${p.grupos.length ? `<p class="mini">${p.grupos.reduce((s, g) => s + g.itens.length, 0)} itens: ${esc(p.grupos.map(g => g.nome).join(', '))}.</p>` : ''}`, [{ t: 'Entendi', prim: true, f: () => {} }]); });
  app.querySelectorAll('[data-pac]').forEach(el => el.onchange = () => {
    const id = el.dataset.pac;
    if (el.checked) { V.pacotes.push(id); sincronizarPacotes(V); salvar(); return redesenhar(); }
    const a = V.ambientes.find(x => x.tipo === 'P' && x.pac === id);
    const tirar = () => { V.pacotes = V.pacotes.filter(x => x !== id); salvar(); redesenhar(); };
    if (!a) return tirar();
    const ncs = V.ncs.filter(n => n.ambId === a.id);
    if (!ncs.length && !Object.keys(a.itens).length) { V.ambientes = V.ambientes.filter(x => x !== a); return tirar(); }
    el.checked = true;
    confirmar(`Desligar o pacote "${pacote(id).nome}"? As respostas dele${ncs.length ? ` e ${plural(ncs.length, 'ficha', 'fichas')}, com as fotos,` : ''} saem do laudo.`, 'Desligar', () => {
      Des.retirar({ ambs: [a], ncs, pac: id }, `Pacote "${pacote(id).nome}" desligado.`); redesenhar();
    });
  });
  app.querySelectorAll('[data-ti]').forEach(b => b.onclick = () => {
    if (V.imovel.tipo === b.dataset.ti && !par) return;
    V.imovel.tipo = V.imovel.tipo === b.dataset.ti ? '' : b.dataset.ti;   // no parecer, o tipo pode ficar sem resposta
    if (!caut && !tecn && !par && !loc) { const novos = (PACOTES_PADRAO[V.imovel.tipo] || []).filter(p => !V.pacotes.includes(p)); V.pacotes.push(...novos); sincronizarPacotes(V); if (novos.length) toast(`Pacotes ligados: ${novos.join(', ')}. Desligue os que não fizerem parte.`, 4000); }
    salvar(); redesenhar();
  });
  app.querySelectorAll('[data-trat]').forEach(b => b.onclick = () => { V.cliente.tratamento = b.dataset.trat; salvar(); redesenhar(); });
  app.querySelectorAll('[data-cond]').forEach(b => b.onclick = () => { V.cliente.condicao = b.dataset.cond; salvar(); redesenhar(); });
  app.querySelectorAll('[data-eng]').forEach(b => b.onclick = () => { const e = cfg.engenheiro(b.dataset.eng); V.responsavel = { ...V.responsavel, nome: e.nome, titulo: e.titulo, crea: e.crea, engId: e.id }; salvar(); redesenhar(); });
  ligarMascaras();
  app.querySelectorAll('[data-eq]').forEach(el => el.onchange = () => {
    V.equipamentos = [...app.querySelectorAll('[data-eq]')].filter(x => x.checked).map(x => x.dataset.eq); V.eqOk = true; salvar(); certs();
  });
  // certificados de calibração: escolha de um em um, só dos equipamentos marcados (ou de quem já está nos anexos)
  const certs = () => {
    const cx = $('#eqcert'), vv = V, l = cfg.ler().equipamentos.filter(e => e.cert?.pags?.length && (V.equipamentos.includes(e.id) || certNoLaudo(V, e))); if (!cx) return;
    cx.innerHTML = l.length ? `<div class="fld"><span>Certificados de calibração nos anexos do laudo</span><div class="chips">${l.map(e => { const on = !!certNoLaudo(V, e); return `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-eqcert="${e.id}">${on ? '✓ ' : '+ '}${esc(e.nome)}</button>`; }).join('')}</div></div>` : '<p class="mini">Com o certificado guardado em <a class="t" href="#/empresa/equipamentos">Equipamentos</a>, ele pode ir como anexo deste laudo.</p>';
    cx.querySelectorAll('[data-eqcert]').forEach(b => { b.onclick = async () => { b.disabled = true; await trocarCert(CTX, V, l.find(e => e.id === b.dataset.eqcert)); if (V === vv) certs(); }; });
  }; certs();
  // número: sugere o próximo do ano e avisa se outro laudo deste aparelho já usa o mesmo
  const cNum = app.querySelector('[data-raiz]'), v0 = V; let todos = null, vezNum = 0;
  const dicaNum = async () => {
    todos ??= await db.listarVistorias(); if (V !== v0 || !cNum.isConnected) return; const rep = await conferirNumero(todos), p = $('#num-dica'), ano = new Date().getFullYear(), prox = proximoNumero([...todos.filter(x => x.id !== v0.id && x.tipoLaudo !== 'croqui').map(x => x.numero), ...Sc.usados('laudos')], ano, '/');
    p.innerHTML = rep ? `<b class="ruim">Este número já está em outro trabalho: ${esc(rep)}.</b>` : semNumero(V) && Number(prox.split('/')[0]) > 1 ? `Pelos trabalhos ${online() ? 'da equipe' : 'deste aparelho'}, o próximo é <b>${prox}</b>. <button class="btn link junto" type="button">Usar este número</button>` : '';
    const b = p.querySelector('button'); if (b) b.onclick = () => { V.numero = cNum.value = prox; salvar(); dicaNum(); };
  };
  cNum.oninput = e => { V.numero = e.target.value; salvar(); clearTimeout(vezNum); vezNum = setTimeout(dicaNum, 500); }; dicaNum();
  if (caut) {
    Caut.ligar(CTX, redesenhar);
    if (K.assOcupante) urlFoto(K.assOcupante.id).then(u => { const i = $('#assoc'); if (i) i.src = u; });
    $('#assocb').onclick = async () => {
      const r = await assinar({ nome: esc(K.ocupante || ''), semPadrao: true, titulo: 'Assinatura de quem acompanhou' });
      if (!r?.blob) return;
      if (K.assOcupante) soltarFoto(K.assOcupante.id);
      K.assOcupante = { id: db.uid(), em: new Date().toISOString(), meta: r.meta || null }; await db.salvarFoto(K.assOcupante.id, r.blob); urls.delete(K.assOcupante.id);
      await gravarAgora(); redesenhar();
    };
  }
  Cli.ligarBloco(CTX, redesenhar); if (par) Par.ligarEspecie(redesenhar); if (loc) Loc.ligarDados(redesenhar);
  $('#seguir').onclick = async () => { await Cli.ligarAoCadastro(CTX); location.hash = `#/v/${V.id}${insp ? '/edif' : inv ? '/relato' : compra ? '/negocio' : par ? '/assunto' : V.opcionais.croqui && !V.planta ? '/planta' : ''}`; };
}

// ---------- painel ----------
let organizando = false;   // mostra as setas de ordem e a lixeira na lista de ambientes
const temPavs = () => V.pavs.length > 0 || ['edificio', 'galpao'].includes(V.imovel.tipo) || V.tipoLaudo === 'areas';
function telaVistoria() {
  const nums = numerarNCs(V);
  const caut = ehCaut(), via = ehVia(), pre = prefixo(V), pf = Tec.perfil(V), par = ehPar(V), loc = ehLoc(V);
  const sem = !pedeForn(V) ? [] : FORN.filter(([k]) => V.vistoria[k] === false).map(x => x[1].toLowerCase());
  const ti = TIPOS_IMOVEL.find(t => t.id === V.imovel.tipo);
  const titulo = caut ? V.imovel.endereco || (via ? 'Via pública' : 'Edificação') : nomeTrab(V);
  const ord = ambientesOrdenados(V), temAmb = ord.some(a => a.tipo !== 'G' && a.tipo !== 'P');
  const comPlanta = V.ncs.filter(n => n.croqui).length, nSair = pedeSair() && !nadaVerificado(V) ? noLocal(V).length : 0;
  const nPlantas = (V.planta ? 1 : 0) + V.pavs.filter(p => p.planta).length, lp = listaPend(), pr = ord.map(a => progressoAmbiente(a, V)).filter(p => p.total);
  let grupoAtual = null;
  const cab = a => {
    const g = a.tipo === 'G' ? 'geral' : a.tipo === 'P' ? 'pac' : (pavDe(V, a)?.id || 'sem');
    if (g === grupoAtual) return '';
    grupoAtual = g;
    if (g === 'pac') return `<h3 class="sub-amb">Pacotes de itens <small>verificados uma vez</small></h3>`;
    if (g === 'geral') return '';
    if (g === 'sem') return V.pavs.length ? `<h3 class="sub-amb">${V.tipoLaudo === 'inspecao' ? 'Áreas comuns e sistemas' : 'Sem pavimento'}</h3>` : '';
    return `<h3 class="sub-amb">${esc(pavNome(pavDe(V, a)))}</h3>`;
  };
  app.innerHTML = `${topo(titulo, origem())}
  <main class="pad">
    ${Rev.cartaoRevisao(CTX)}${loc ? Loc.cartaoSaida() : ''}
    <div class="lista grade pts"><a class="cartao fino" href="#/v/${V.id}/dados"><b>Dados d${par ? `o ${palavra(V)}` : 'a vistoria'}</b><span>${par ? `${esc(especie(V).t)} · ${V.cliente.nome ? esc(V.cliente.nome) : V.parecer.doc === 'per' ? 'sem contratante' : falta('contratante')} · ${temVistoria(V) ? `vistoria em ${dataBR(V.vistoria.data)}` : V.parecer.vist ? 'sem vistoria' : falta('dizer se houve vistoria')}` : `${loc ? `${nomeFase(V)} · ` : ''}${via ? 'Via pública' : esc(nomeTipo(ti))} · ${esc(V.cliente.nome || 'preencher contratante')} · ${dataBR(V.vistoria.data)}`}${sem.length ? ` · <em>sem ${listaTxt(sem)}</em>` : ''}${V.pacotes.length ? ` · pacotes ${V.pacotes.join(', ')}` : ''}</span></a>
    ${cartaoRelato(V, palavra(V))}${pf ? Tec.cartoesAntes() : par ? Par.cartoesAntes() : ''}
    ${temPavs() && !caut && !par ? `<a class="cartao fino" href="#/v/${V.id}/pavs"><b>${loc ? 'Pavimentos' : 'Pavimentos, blocos e amostragem'}</b><span>${V.pavs.length ? plural(V.pavs.length, 'pavimento ou unidade', 'pavimentos e unidades') : `organizar os ${nomeAmbs()[1]} por pavimento`}${V.amostra?.unidades?.length ? ` · amostra de ${V.amostra.unidades.length} unidades` : ''}</span></a>` : ''}
    ${V.opcionais.croqui && (!par || capFichas(V)) ? `<a class="cartao fino" href="#/v/${V.id}/planta"><b>Planta e croqui</b><span>${nPlantas ? `${nPlantas > 1 ? `${nPlantas} plantas · ` : ''}${comPlanta} de ${V.ncs.length} ${pre} marcadas` : '<b class="t">enviar a planta</b>'}</span></a>` : ''}
    ${V.opcionais.fotosImovel ? `<a class="cartao fino" href="#/v/${V.id}/fotos"><b>${rotFotos()}</b><span>${plural(V.fotosImovel.length, 'foto', 'fotos')} · ${via ? 'vista do trecho, esquinas' : par ? 'fachada, acesso, entorno' : 'fachada, acesso, porta'}</span></a>` : ''}
    ${caut ? `<a class="cartao fino" href="#/v/${V.id}/fotosobra"><b>Fotos da obra vizinha</b><span>${plural(V.fotosObra.length, 'foto', 'fotos')} · terreno, limites e muros, vistos da rua</span></a>` : ''}
    ${V.opcionais.art ? `<a class="cartao fino" href="#/v/${V.id}/art"><b>ART</b><span>${V.responsavel.art ? `nº ${esc(V.responsavel.art)}` : 'sem número'} · ${V.artFotos.length ? plural(V.artFotos.length, 'página', 'páginas') : 'sem páginas'}</span></a>` : ''}
    ${V.anexos.length ? cartaoAnexos(V) : ''}
    <a class="cartao fino" href="#/v/${V.id}/pend"><b>Para emitir</b>${semaforo(lp)}</a></div>
    ${par ? Par.blocoPainel() : `<h2>${via ? 'Trechos' : pf ? 'Locais' : 'Ambientes'} <small>na ordem do percurso</small>${temAmb ? `<button class="btn link org" id="organiza" aria-pressed="${organizando}">${organizando ? 'Pronto' : 'Organizar'}</button>` : ''}</h2>
    ${pf && !Tec.ehCompra(V) && !loc && !ord.some(a => a.tipo !== 'G') ? '<button class="btn prim" id="locais">Criar a lista de locais</button>' : !temAmb ? `<button class="btn prim larga" id="addamb">Escolher os ${nomeAmbs()[1]}</button>` : ''}
    <div class="lista grade">${ord.map(a => {
      const i = V.ambientes.indexOf(a);
      const p = progressoAmbiente(a, V);
      const nNc = V.ncs.filter(n => n.ambId === a.id).length, nFt = fotosGerais(a).length;
      return `${cab(a)}<div class="amb-row${organizando ? ' orgz' : ''}" data-amb="${a.id}" data-grp="${a.tipo === 'G' || a.tipo === 'P' ? a.tipo : pavDe(V, a)?.id || '-'}">${organizando && a.tipo !== 'G' && a.tipo !== 'P' ? `<button type="button" class="puxa" data-puxa aria-label="Arrastar ${esc(a.nome)} para mudar a ordem" title="Arraste para mudar a ordem">⠿</button>` : ''}<a class="cartao amb" href="#/v/${V.id}/a/${a.id}">
        <b><span class="sigla">${esc(a.sigla)}</span> ${esc(a.nome)}</b>
        <span class="barra"><i style="width:${p.total ? Math.round(100 * p.feitos / p.total) : 0}%"></i></span>
        <span class="mini">${p.feitos} de ${p.total} itens${nNc ? ` · <b class="t">${nNc} ${pre}</b>` : ''}${nFt ? ` · ${nFt > 1 ? `${nFt} fotos` : 'com foto'}` : ''}</span></a>
        ${organizando && a.tipo !== 'G' && a.tipo !== 'P' ? `<div class="ordem"><button data-sobe="${i}" aria-label="Subir ${esc(a.nome)}">▲</button><button data-desce="${i}" aria-label="Descer ${esc(a.nome)}">▼</button></div>
        <button class="rem" data-rem="${a.id}" aria-label="Remover ${esc(a.nome)} do ${palavra(V)}" title="Remover do ${palavra(V)}">🗑</button>` : ''}</div>`;
    }).join('')}</div>
    ${temAmb || (pf && !Tec.ehCompra(V) && !loc) ? `<button class="btn sec larga" id="addamb">+ Adicionar ${nomeAmbs()[1]}</button>` : ''}${pedeSair() ? botaoRoteiro(V) : ''}
    <h2>${pf ? pf.lista : caut ? 'Anomalias registradas' : 'Não conformidades'} <small>${V.ncs.length}</small></h2>
    <div class="lista grade">${[...V.ncs].sort(porNum(nums)).map(n => {
      const a = V.ambientes.find(x => x.id === n.ambId);
      return `<a class="cartao fino" href="#/v/${V.id}/nc/${n.id}"><b>${nums[n.id]} · ${esc(n.titulo || 'sem título')}</b><span>${esc(a ? nomeAmb(V, a) : '')}${pf ? Tec.resumoNC(n) : ''}${n.destaque ? ` · <b class="t">${n.destaque === 'seg' ? 'SEGURANÇA' : 'USO'}</b>` : ''} · ${plural(n.fotos.length, 'foto', 'fotos')}${ehSaida(V) ? '' : Rev.etiqueta(V, n)}</span></a>`;
    }).join('') || `<p class="vazio">Nenhuma ${termoNC()} registrada.</p>`}</div>
    ${pf ? Tec.cartoesDepois().replace(/<\/h2>/, '</h2><div class="lista grade">') + '</div>' : ''}`}
    <div class="acoes">
      ${par && pedeSair() ? botaoRoteiro(V) : ''}${pedeSair() ? `<a class="btn sec grande" id="sair" href="#/v/${V.id}/sair">Antes de sair do local${nSair ? ` <small>${plural(nSair, 'ponto', 'pontos')}</small>` : ''}</a>` : ''}
      <a class="btn prim grande" id="fin" href="#/v/${V.id}/pend">Finalizar e gerar o PDF</a>
      ${loc && V.loc.fase === 'ent' && V.emitidoEm ? '<button class="btn sec" id="saidanova">Fazer a vistoria de saída</button>' : ''}
      ${V.emitidoEm ? `<button class="btn sec" id="revnova">${Rev.rotuloCriar(V)}</button>` : ''}
      <button class="btn sec" id="exp">Salvar uma cópia deste ${palavra(V)}</button>
      <button class="btn perigo" id="del">Excluir ${par ? `este ${palavra(V)}` : 'vistoria'}</button>
    </div>
  </main>`;
  // painel comprido: atalhos para as partes. Curto, cabe em duas telas e a barra só ocuparia espaço
  if (document.documentElement.scrollHeight > 2 * innerHeight) {
    const hs = app.querySelectorAll('main > h2'), prontos = pr.filter(p => p.feitos === p.total).length, fim = $('main > .acoes');
    const ix = indice(par ? [{ el: $('.pts'), t: 'Dados' }, { el: hs[0], t: 'Capítulos', n: V.parecer.caps.length }, { el: hs[1], t: 'Fechamento' }, { el: fim, t: 'Finalizar' }] : [{ el: $('.pts'), t: 'Dados' }, { el: hs[0], t: via ? 'Trechos' : pf ? 'Locais' : 'Ambientes', n: pr.length && `${prontos}/${pr.length}`, ok: pr.length && prontos === pr.length }, { el: hs[1], t: pf ? pf.lista.split(' ')[0] : caut ? 'Anomalias' : 'Não conformidades', n: V.ncs.length }, ...(hs[2] ? [{ el: hs[2], t: loc ? 'Fechamento' : 'Análise' }] : []), { el: fim, t: 'Finalizar' }]);
    ix?.sinal(fim, lp.some(p => p.g === 'r') ? 'r' : lp.length ? 'a' : '');
  }
  if ($('#revnova')) $('#revnova').onclick = () => Rev.criarRevisao(CTX);   // só depois da primeira emissão
  if ($('#saidanova')) $('#saidanova').onclick = () => Loc.comecarSaida(V);
  $('#exp').onclick = async () => {
    const blob = await db.exportarVistoria(V, todasFotos(V));
    entregar(blob, par ? `${slug(especie(V).t).toLowerCase()}_${slug(nomeTrab(V)).slice(0, 40)}_${V.revisao}_${hojeLocal()}.json` : `vistoria_${slug(V.imovel.empreendimento || V.imovel.endereco)}_${slug(V.imovel.unidade)}_${V.revisao}_${V.vistoria.data}.json`);
  };
  $('#del').onclick = excluirTrab; ligarRoteiro(CTX);
  if (par) return Par.ligarPainel(telaVistoria);
  if ($('#locais')) $('#locais').onclick = () => Tec.criarLocais(telaVistoria);
  if ($('#organiza')) $('#organiza').onclick = () => { const y = scrollY; organizando = !organizando; telaVistoria(); scrollTo(0, y); $('#organiza')?.focus({ preventScroll: true }); };
  app.querySelectorAll('[data-rem]').forEach(b => b.onclick = () => removerAmbiente(V.ambientes.find(a => a.id === b.dataset.rem)));
  $('#addamb').onclick = () => adicionarAmbientes(CTX, { lista: sugeridos(), tipos: tiposAmb(), comum: Tec.ehInsp(V) ? (/^(casa|apartamento)/.test(V.imovel.tipo) ? 'u' : 'i') : Tec.ehCompra(V) || loc ? 'q' : '', rot: nomeAmbs(), ex: via ? 'ex.: Trecho 1, do nº 100 ao nº 180' : pf && !Tec.ehCompra(V) && !loc ? 'ex.: Garagem do 2º subsolo' : 'ex.: Despensa, Closet, Varanda 2', pavs: V.pavs.map(p => [p.id, pavNome(p)]) }, () => { const y = scrollY; telaVistoria(); scrollTo(0, y); });
  // sobe ou desce dentro do mesmo grupo (mesmo pavimento)
  const mover = (i, d) => {
    const a = V.ambientes[i], mesmo = x => x.tipo !== 'G' && x.tipo !== 'P' && (pavDe(V, x)?.id || '') === (pavDe(V, a)?.id || '');
    let j = i + d;
    while (j >= 0 && j < V.ambientes.length && !mesmo(V.ambientes[j])) j += d;
    if (j < 0 || j >= V.ambientes.length) return;
    [V.ambientes[i], V.ambientes[j]] = [V.ambientes[j], V.ambientes[i]];
    salvar(); telaVistoria();
  };
  // pelas setas: a tela anda junto, para a mesma seta continuar debaixo do dedo e dar para tocar várias vezes
  const seta = (b, i, d, qual) => { const antes = b.getBoundingClientRect().top, id = V.ambientes[i].id; mover(i, d); const n = app.querySelector(`[data-amb="${id}"] [data-${qual}]`); if (n) { scrollBy(0, n.getBoundingClientRect().top - antes); n.focus({ preventScroll: true }); } };
  app.querySelectorAll('[data-sobe]').forEach(b => b.onclick = () => seta(b, +b.dataset.sobe, -1, 'sobe'));
  app.querySelectorAll('[data-desce]').forEach(b => b.onclick = () => seta(b, +b.dataset.desce, 1, 'desce'));
  app.querySelectorAll('[data-puxa]').forEach(h => arrastarAmbiente(h));
}
// arrastar pelo punho: a linha segue o dedo e as outras abrem espaço. Nada muda de lugar na página antes de soltar: tirar a linha de onde ela está soltaria o dedo dela
function arrastarAmbiente(punho) {
  punho.onpointerdown = e => {
    if (e.button) return; e.preventDefault();
    const linha = punho.closest('.amb-row'), grupo = linha.dataset.grp, lista = linha.parentElement, rs = [...lista.querySelectorAll(`.amb-row[data-grp="${grupo}"]`)], de = rs.indexOf(linha);
    const cx = rs.map(r => { const q = r.getBoundingClientRect(); return { t: q.top + scrollY, m: q.top + scrollY + q.height / 2, h: q.height }; }), vao = rs.length > 1 ? cx[1].t - cx[0].t - cx[0].h : 8, passo = cx[de].h + vao, y0 = e.clientY + scrollY;
    let y = e.clientY, rola = 0, para = de; punho.setPointerCapture(e.pointerId); linha.classList.add('puxando'); lista.classList.add('abrindo');
    const coloca = () => {
      const dy = Math.max(cx[0].t - cx[de].t, Math.min(cx.at(-1).t + cx.at(-1).h - cx[de].t - cx[de].h, y + scrollY - y0)), alto = cx[de].t + dy, baixo = alto + cx[de].h; para = de;
      cx.forEach((q, j) => { if (j > de && baixo > q.m) para = j; }); for (let j = de - 1; j >= 0; j--) if (alto < cx[j].m) para = j;
      linha.style.transform = `translateY(${dy}px)`; rs.forEach((r, j) => { if (r !== linha) r.style.transform = j > de && j <= para ? `translateY(${-passo}px)` : j < de && j >= para ? `translateY(${passo}px)` : ''; });
    };
    const anda = () => { const v = y < 120 ? -8 : y > innerHeight - 90 ? 8 : 0; if (v) { scrollBy(0, v); coloca(); } rola = requestAnimationFrame(anda); }; rola = requestAnimationFrame(anda);
    punho.onpointermove = m => { y = m.clientY; coloca(); };
    const solta = vale => {
      cancelAnimationFrame(rola); punho.onpointermove = punho.onpointerup = punho.onpointercancel = null; linha.classList.remove('puxando'); lista.classList.remove('abrindo'); rs.forEach(r => { r.style.transform = ''; }); if (!vale || para === de) return;
      const ids = rs.map(r => r.dataset.amb); ids.splice(para, 0, ids.splice(de, 1)[0]); const vagas = V.ambientes.map((a, i) => (ids.includes(a.id) ? i : -1)).filter(i => i >= 0), novos = ids.map(id => V.ambientes.find(a => a.id === id));
      vagas.forEach((i, k) => { V.ambientes[i] = novos[k]; }); salvar(); const s = scrollY; telaVistoria(); scrollTo(0, s);
    };
    punho.onpointerup = m => { y = m.clientY; coloca(); solta(true); }; punho.onpointercancel = () => solta(false);
  };
}
const tiposAmb = () => (Tec.perfil(V) ? Tec.perfil(V).locais : ehCaut() ? TIPOS_AMB_CAUTELAR[V.cautelar.objeto] : Object.fromEntries(Object.entries(TIPOS_AMBIENTE).filter(([k]) => k !== 'G')));
const sugeridos = () => (Tec.perfil(V) ? Tec.locaisSugeridos(V) : ehCaut() ? AMBIENTES_CAUTELAR[V.cautelar.objeto].filter(a => a.tipo !== 'I' || nivelDe(V) !== '1') : V.tipoLaudo === 'areas' ? AMBIENTES_AREAS : AMBIENTES_SUGERIDOS);
const nomeAmbs = () => (ehVia() ? ['trecho', 'trechos'] : Tec.perfil(V) ? ['local', 'locais'] : ['ambiente', 'ambientes']);
// Remove o ambiente do laudo (com as NCs e as fotos dele). Vazio, sai sem pergunta; nos dois casos dá para desfazer
function removerAmbiente(a, aoFim = () => { const y = scrollY; telaVistoria(); scrollTo(0, y); }) {
  if (!a || a.tipo === 'G' || a.tipo === 'P') return;
  const ncs = V.ncs.filter(n => n.ambId === a.id);
  if (ehSaida(V) && a.antes) return toast(`"${a.nome}" faz parte da entrada e continua na comparação. Se não deu para ver agora, marque os itens como "não verificado".`, 6000);
  if (verificando(V) && ncs.some(n => !n.novaRev)) return toast(`"${a.nome}" tem fichas do ${palavra(V)} anterior e precisa continuar na revisão. Marque nelas "Não verificada", se for o caso.`, 6000);
  const tirar = () => { Des.retirar({ ambs: [a], ncs }, `"${a.nome}" saiu do ${palavra(V)}.`); aoFim(); };
  if (!ncs.length && Des.ambVazio(a)) return tirar();
  confirmar(`Remover "${a.nome}" do ${palavra(V)}, com ${ncs.length ? `as respostas, ${ncs.length > 1 ? `as ${ncs.length} fichas` : 'a ficha'} e as fotos` : 'as respostas e a foto'}?`, 'Remover', tirar);
}
const slug = s => String(s || 'imovel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '_');
// Fotos: a original fica em f.id; a cópia enquadrada em f.enqId (ajustes em f.enq); a cópia com as marcações em f.vis (formas em f.anot).
// dia, hora e local vêm da câmera (fotodados.js). O dia fica em destaque quando não é o da vistoria: pode ser a foto errada
const linhaFoto = (f, id = f?.id) => (recebida(f) ? `<small class="qf" data-qf="${id}">${esc(linhaOrigem(f).replace(/^./, c => c.toUpperCase()))}</small>` : f?.em || f?.gps ? `<small class="qf" data-qf="${id}">${f.em ? `${diasDeIda(V).includes(diaFoto(f)) ? quandoFoto(f) : `<b class="t">${quandoFoto(f)}</b> · outro dia`}` : ''}${f.gps ? `${f.em ? ' · ' : ''}com local` : ''}</small>` : '');
const caixaFoto = (f, i, alt, pre, rot = '') => { const m = [rot, f.enqId && 'enquadrada', f.vis && 'anotada'].filter(Boolean).join(' · '); return `<div class="foto-cx"><img data-foto="${f.vis || f.enqId || f.id}" data-${pre}anot="${i}" alt="${alt}">
      ${m ? `<span class="marca-anot">${m}</span>` : ''}
      <div class="foto-bts"><button class="foto-anot" data-${pre}anot="${i}">✎ ${f.vis ? 'Marcas' : 'Anotar'}</button><button class="foto-anot" data-${pre}enq="${i}">⛶ Enquadrar</button></div></div>`; };
// par de foto normal e térmica (parfoto.js): um cartão com as duas. A linha de baixo abre os dados da foto; na imagem da situação da obra, a origem já é a legenda
const figFoto = (f, i, legPh, alt = '', pre = '', mais = '') => `<figure${f.term ? ' class="fig-par"' : ''}>${f.term ? `<div class="par-i">${caixaFoto(f, i, alt, pre, 'normal')}${caixaFoto(f.term, `${i}t`, `${alt} térmica`.trim(), pre, 'térmica')}</div>` : caixaFoto(f, i, alt, pre)}
      ${pre === 'sit-' ? linhaFoto(f) : `<button type="button" class="qf-b" data-${pre}dados="${i}" aria-label="Dados da foto ${i + 1}">${linhaFoto(f) || `<small class="qf" data-qf="${f.id}">Dados da foto</small>`}<em>›</em></button>`}${umaLinha(f.leg, `aria-label="Legenda da foto ${i + 1}" data-${pre}leg="${i}" placeholder="${legPh}"`, 'leg')}${f.term ? umaLinha(f.term.leg, `aria-label="O que a térmica mostra na foto ${i + 1}" data-${pre}tleg="${i}" placeholder="O que a térmica mostra (opcional)"`, 'leg') : ''}${mais}
      <button class="x" data-${pre}xf="${i}" aria-label="Excluir foto">×</button></figure>`;
function ligarFotos(lista, depois, pre = '') {
  const qual = s => { const f = lista[parseInt(s, 10)]; return s.endsWith('t') ? f?.term : f; };   // "2" é a foto; "2t", a térmica do par
  app.querySelectorAll(`[data-${pre}dados]`).forEach(el => el.onclick = () => janelaDados(CTX, lista, +el.getAttribute(`data-${pre}dados`), depois));
  app.querySelectorAll(`[data-${pre}tleg]`).forEach(el => el.oninput = () => { const t = lista[+el.getAttribute(`data-${pre}tleg`)]?.term; if (t) { t.leg = el.value; salvar(); } });
  ligarPares(CTX, depois);
  app.querySelectorAll(`[data-${pre}anot]`).forEach(el => el.onclick = async () => {
    const f = qual(el.getAttribute(`data-${pre}anot`)); if (!f) return;
    const r = await anotarFoto({ src: await urlFoto(f.enqId || f.id), itens: f.anot || [] });
    if (!r) return;
    if (f.vis) { soltarFoto(f.vis); urls.delete(f.vis); }
    if (r.blob) { f.vis = db.uid(); await db.salvarFoto(f.vis, r.blob); f.anot = r.itens; }
    else { delete f.vis; delete f.anot; }
    salvar(); depois();
  });
  app.querySelectorAll(`[data-${pre}enq]`).forEach(el => el.onclick = async () => {
    const f = qual(el.getAttribute(`data-${pre}enq`)); if (!f) return;
    const abrir = async () => {
      const r = await enquadrarFoto({ src: await urlFoto(f.id), params: f.enq || null });
      if (!r) return;
      if (f.enqId) { soltarFoto(f.enqId); urls.delete(f.enqId); delete f.enqId; delete f.enq; }
      if (f.vis) { soltarFoto(f.vis); urls.delete(f.vis); delete f.vis; delete f.anot; }
      if (r.blob) { f.enqId = db.uid(); await db.salvarFoto(f.enqId, r.blob); f.enq = r.params; }
      salvar(); depois();
    };
    if (f.vis) confirmar('Esta foto tem marcações. Ao enquadrar de novo, as marcações são apagadas (refaça depois de enquadrar). Continuar?', 'Enquadrar', abrir);
    else abrir();
  });
}
const excluirFotoAnot = f => idsFoto(f).forEach(soltarFoto);

// ---------- para emitir: o que falta, com o caminho para resolver ----------
let repetido = { id: '', nome: '' };   // outro laudo com o mesmo número, neste aparelho ou em outro da equipe
async function conferirNumero(l) { const v = V, r = numeroRepetido(v, [...(l || await db.listarVistorias()), ...foraDaqui()]); repetido = { id: v.id, nome: !r ? '' : r.fora ? `${r.nome || 'sem nome'}, em outro aparelho` : nomeTrab(normalizar(r)) || 'sem nome' }; return repetido.nome; }
function listaPend() {
  const E = cfg.ler(), rt = rtDaEmpresa(E), d = digitos(V.cliente.cpf);
  const semRT = !cheio(rt?.nome) ? 'cadastre quem responde pela empresa' : [!cheio(rt.titulo) && 'o cargo', !cheio(rt.crea) && 'o registro (CREA, CAU ou CFT)'].filter(Boolean).join(' e ');
  return pendencias(V, { docRuim: !!d.length && !docValido(d), semRT: semRT && cheio(rt?.nome) ? `falta ${semRT} de ${rt.nome}` : semRT, rt: pedeRT() && !rt.assinaturaId ? rt.nome : '', numRep: repetido.id === V.id ? repetido.nome : '', eqs: E.equipamentos });
}
// uma bolinha por parte do laudo: vermelha, amarela ou verde
const corSec = (l, s) => { const x = l.filter(p => p.sec === s); return x.some(p => p.g === 'r') ? 'r' : x.length ? 'a' : 'v'; };
const NOMECOR = { r: 'falta', a: 'conferir', v: 'pronto' };
const temSec = s => (s === 'tec' ? !!Tec.perfil(V) || ehPar(V) : s === 'croqui' ? V.opcionais.croqui : s === 'anexos' ? V.opcionais.art || V.opcionais.fotosImovel || V.anexos.length : s === 'fichas' ? V.ncs.length : true);
const semaforo = l => `<span class="semaf">${secoesDe(V).filter(s => temSec(s[0])).map(([k, t]) => { const c = corSec(l, k); return `<span class="sm" aria-label="${t}: ${NOMECOR[c]}"><i class="p-${c}"></i>${t}</span>`; }).join('')}</span>`;
// linha de uma lista de pontos: a bolinha diz se faz falta no laudo (vermelha) ou se vale conferir (amarela)
const linhaPend = p => { const c = `<i class="p-${p.g}"></i><span><b>${esc(p.t)}</b>${p.det ? `<small>${esc(p.det)}</small>` : ''}</span><em>›</em>`; return p.acao ? `<button class="pend" data-pa="${p.acao}">${c}</button>` : `<a class="pend" href="${p.link}">${c}</a>`; };
const grupoPend = (l, k, t) => { const x = l.filter(p => p.sec === k).sort((a, b) => (a.g === b.g ? 0 : a.g === 'r' ? -1 : 1)); if (!x.length) return ''; const mais = x.length > 8; return `<h2>${t} <small>${x.length}</small></h2><div class="pends">${x.slice(0, mais ? 6 : 8).map(linhaPend).join('')}${mais ? `<details><summary>Ver mais ${x.length - 6}</summary>${x.slice(6).map(linhaPend).join('')}</details>` : ''}</div>`; };
// ---------- antes de sair do local: só o que depende de estar lá ----------
const pedeSair = () => (!V.emitidoEm || voltou(V)) && !soTexto(V) && (!ehPar(V) || temVistoria(V));
function telaSair() {
  const l = noLocal(V), rev = voltou(V), so = !String((rev ? V.revistoria : V.vistoria).acompanhantes || '').trim() && V.cautelar?.acesso !== 'aus', eq = cfg.ler().equipamentos.filter(e => e.id !== 'cel' && V.equipamentos.includes(e.id)).map(e => e.nome);
  app.innerHTML = `${topo('Antes de sair do local', `#/v/${V.id}`)}
  <main class="pad">
    <div class="como-marcar pend-res"><span>${l.length ? `<b class="t">${plural(l.length, 'ponto', 'pontos')}</b> que ${l.length > 1 ? 'dependem' : 'depende'} de estar no local. Toque para resolver.` : '<b class="ok">✓ Nada ficou para trás.</b> O que falta agora pode ser feito no escritório.'}</span></div>
    ${[['itens', nomeAmbs()[1].replace(/^./, c => c.toUpperCase())], ['fichas', 'Fichas'], ['tec', ehLoc(V) ? 'Chaves e medidores' : 'Ensaios'], ['anexos', 'Fotos'], ['croqui', 'Croqui'], ['dados', 'Dados']].map(([k, t]) => grupoPend(l, k, t)).join('')}
    <div class="cartao leva"><b>Na hora de ir embora</b><span>${ehVia() ? 'Recolha a sinalização que você usou.' : 'Feche as torneiras e os registros que você abriu. Desligue as luzes e os disjuntores que você ligou.'}</span>${so ? `<span>Se alguém acompanhou, <a class="pend-l" href="#/v/${V.id}/${rev ? 'rev' : 'dados/vistoria.acompanhantes'}">anote o nome e a relação com o imóvel</a>.</span>` : ''}${eq.length ? `<span>Leve de volta: ${esc(listaTxt(eq))}.</span>` : ''}</div>
    <div id="horas"></div>
    <div class="acoes"><a class="btn ${l.length ? 'sec' : 'prim grande'}" href="#/v/${V.id}/pend">Ver o que falta para emitir ›</a><a class="btn sec" href="#/v/${V.id}">Voltar à lista</a></div>
  </main>`;
  cartaoHoras(CTX, $('#horas'), V, 'sair');
  app.querySelectorAll('a.pend,a.pend-l').forEach(a => a.onclick = () => { dePend = 'sair'; });
}
function telaPendencias() {
  const l = listaPend(), nr = l.filter(p => p.g === 'r' && p.sec !== 'ass').length, na = l.filter(p => p.g === 'a').length, nada = nadaVerificado(V), ult = Em.ultimoPdf(V);

  app.innerHTML = `${topo('Para emitir', `#/v/${V.id}`)}
  <main class="pad">
    <div class="como-marcar pend-res"><span>${nr || na ? `${nr ? `<b class="t">${nr > 1 ? `${nr} pontos fazem` : '1 ponto faz'} falta no ${palavra(V)}</b>` : 'Nada em falta'}${na ? ` · ${na} para conferir` : ''}. Toque para resolver.` : 'Tudo preenchido.'}</span>${btnI('emitir')}</div>
    ${semaforo(l)}
    ${secoesDe(V).map(([k, t]) => grupoPend(l, k, t)).join('')}
    <h2>Emissão</h2>
    ${V.emitidoEm && V.mudou ? `<div class="aviso">Este ${palavra(V)} mudou depois do PDF de ${ult ? Em.dataHora(ult.em) : dataBR(V.emitidoEm)}. ${ult?.entregue ? 'Aquele PDF continua guardado aqui. ' : ''}Gere outro para ele sair com as mudanças.</div>` : ''}
    ${nada ? `<div class="aviso"><b>${textoNada(V)}.</b> Sem isso não há o que concluir. Por enquanto, o app gera só a prévia.</div>` : ''}
    ${Lay.cartaoLaudo(CTX)}${cartaoAnexos(V)}${Ia.cartaoLaudo(V)}${Ia.cartaoUso(V)}
    ${!nada && l.some(p => p.sec === 'itens' && p.link.endsWith('/itens')) ? `<p class="mini">Se emitir assim, os itens sem resposta saem como <b>${Tec.perfil(V) ? Tec.perfil(V).rot.NA : ehCaut() ? ROTULOS_CAUTELAR.NA : 'Não avaliado'}</b> no ${palavra(V)}.</p>` : ''}
    <div class="acoes topo0">
      <a class="btn ${nada ? 'prim grande' : 'sec'}" href="#/v/${V.id}/previa">Ver uma prévia do ${palavra(V)} inteiro</a>
      ${nada ? '' : `<button class="btn prim grande" id="emitir">${!V.assinatura ? 'Assinar e gerar o PDF' : ult && !V.mudou ? `Abrir o PDF do ${palavra(V)}` : 'Gerar o PDF'}</button>
      ${V.assinatura ? '<button class="btn link" id="reass2">Assinar de novo e gerar</button>' : '<button class="btn link" id="semass">Gerar sem assinatura</button>'}`}
    </div>
    ${nada ? '' : cartaoAssinar(V)}
    ${V.emitidos.length ? `<h2>PDFs guardados <small>${V.emitidos.length}</small> ${btnI('pdfs')}</h2><div class="pends">${Em.linhasPdf(V)}</div>` : ''}
    ${outrosArquivos()}
  </main>`;
  const re = () => { const y = scrollY; telaPendencias(); scrollTo(0, y); }, irDaqui = h => { dePend = 'pend'; location.hash = h; };   // com o botão "‹ Pendências" para voltar
  const irPDF = () => { location.hash = `#/v/${V.id}/laudo`; }, comAss = () => Em.antesDeMudar(CTX, V, () => assinarLaudo(irPDF), () => irRevisar(V));
  // antes do PDF: com pontos vermelhos, pergunta uma vez; depois confirma os equipamentos e o número, se ainda faltarem
  const nr2 = l.filter(p => p.g === 'r' && p.sec !== 'ass' && !p.link?.endsWith('dados/numero')).length;
  const emitir = f => {
    const passos = [nr2 && (d => modal(`<h2>Emitir com pendências?</h2><p>${nr2 > 1 ? `Há ${nr2} pontos que fazem` : 'Há 1 ponto que faz'} falta no ${palavra(V)}. Você pode emitir assim ou resolver antes.</p>`, [{ t: 'Resolver antes', prim: true, f: () => {} }, { t: 'Emitir assim', f: d }])),
      preMarcadas(V).length && (d => Em.conferirAntigas(CTX, d, irDaqui)), !V.emitidoEm && !V.eqOk && !(ehPar(V) && !temVistoria(V)) && (d => Em.confirmarEquip(CTX, d)), semNumero(V) && (d => Em.pedirNumero(CTX, d))].filter(Boolean);
    const seguir = () => { const p = passos.shift(); if (p) p(seguir); else f(); }; seguir();
  };
  if ($('#emitir')) $('#emitir').onclick = () => (V.assinatura && ult && !V.mudou ? irPDF() : emitir(V.assinatura ? irPDF : comAss));
  if ($('#reass2')) $('#reass2').onclick = () => emitir(comAss);
  if ($('#semass')) $('#semass').onclick = () => emitir(irPDF);
  app.querySelectorAll('a.pend').forEach(a => a.onclick = () => { dePend = 'pend'; });
  app.querySelectorAll('[data-pa]').forEach(b => b.onclick = () => ({ rt: () => assinarRT(telaPendencias), eq: () => Em.confirmarEquip(CTX, re), conf: () => Em.conferirAntigas(CTX, re, irDaqui) }[b.dataset.pa] || (() => Em.antesDeMudar(CTX, V, () => assinarLaudo(telaPendencias), () => irRevisar(V))))());
  Lay.ligarCartaoLaudo(CTX, re);
  Em.ligarPdfs(CTX, V);
  ligarArquivos();
}

// ---------- planilha e fotos que acompanham o laudo ----------
const outrosArquivos = () => (V.ncs.length || V.fotosImovel.length || V.parecer?.caps.some(c => c.fotos.length) || V.ambientes.some(a => fotosGerais(a).length) || botaoLista(V) ? `<h2>Outros arquivos ${btnI('arquivos')}</h2>
    <div class="acoes topo0">${V.ncs.length ? `<button class="btn sec" data-arq="plan">Planilha das ${termoNC(true)} (Excel)</button>` : ''}${botaoLista(V)}<button class="btn sec" data-arq="zip">Fotos numeradas (.zip)</button></div>` : '');
const nomeBase = () => { const resto = (ehPar(V) ? nomeTrab(V).slice(0, 70) : Tec.ehTec(V) ? `${Tec.ehInsp(V) ? nomeLaudo(V) : Tec.ehCompra(V) ? 'Compra' : 'Investigação'} ${[V.imovel.empreendimento, V.imovel.unidade].filter(Boolean).join(' ') || V.imovel.endereco}` : ehLoc(V) ? `${{ ent: 'Vistoria de entrada', sai: 'Vistoria de saída' }[V.loc.fase] || 'Vistoria de locação'} ${[V.imovel.empreendimento, V.imovel.unidade].filter(Boolean).join(' ') || V.imovel.endereco}` : ehCaut() ? `Cautelar ${V.imovel.endereco}` : `${V.imovel.empreendimento} ${V.imovel.unidade}`).trim(); return `${ehPar(V) ? especie(V).t : Palavra(V)} ${V.numero.replace(/\//g, '_')} ${V.revisao}${resto ? ` - ${resto}` : ''}`.replace(/[\\/:*?"<>|]+/g, ' ').trim(); };
const entregar = (blob, nome, enviar = false) => Ap.entregar(new File([blob], nome, { type: blob.type }), enviar);
function ligarArquivos() {
  app.querySelectorAll('[data-arq]').forEach(b => b.onclick = async () => {
    const txt = b.textContent; b.disabled = true; b.textContent = 'Preparando…';
    try {
      const { planilhaNCs, zipFotos } = await import('./planilha.js');
      if (b.dataset.arq === 'plan') await entregar(await planilhaNCs(V), `${nomeBase()} - ${Tec.ehInsp(V) ? 'plano de ação' : Tec.ehCompra(V) ? 'lista de reparos' : Tec.ehInv(V) ? 'relação de manifestações' : ehPar(V) ? 'relação de constatações' : ehLoc(V) ? 'relação de ocorrências' : ehCaut() ? 'relação de anomalias' : 'acompanhamento'}.xlsx`);
      else { const r = await zipFotos(V, id => db.lerFoto(id)); if (r) await entregar(r.blob, `${nomeBase()} - fotos.zip`); else toast('Este trabalho ainda não tem fotos.'); }
    } catch (e) { console.error(e); toast(`Não foi possível gerar o arquivo: ${e.message}`, 5000); }
    b.disabled = false; b.textContent = txt;
  });
}

// ---------- repetir uma ficha e modelos próprios ----------
function repetirNC(n, a) {
  const alvos = ambientesOrdenados(V).filter(x => gruposDoAmbiente(x, V).some(g => g.itens.some(i => i.id === n.itemId)));
  const m = modal(`<h2>Repetir em outro lugar ${btnI('repetir')}</h2><p class="mini">Marque onde "${esc(n.titulo)}" também aparece. Cada lugar ganha uma ficha.</p>
    <div class="opcoes">${alvos.map(x => `<label class="chk"><input type="checkbox" data-rp="${x.id}"> <span>${esc(nomeAmb(V, x))}${x === a ? ' <small class="mini">(outro ponto do mesmo ambiente)</small>' : ''}</span></label>`).join('')}</div>`,
  [{ t: 'Cancelar', f: () => {} }, { t: 'Criar as fichas', prim: true, f: () => {
    const ids = [...m.querySelectorAll('[data-rp]:checked')].map(i => i.dataset.rp); if (!ids.length) return toast('Nenhum lugar marcado.');
    const mod = modeloDe(n, a), novas = ids.map((id, i) => { const b = V.ambientes.find(x => x.id === id), x = novaNC(b, n.itemId); aplicarModelo(x, b, mod); x.unidade = n.unidade; x.criadoEm = new Date(Date.now() + i).toISOString(); b.itens[n.itemId] = { ...(b.itens[n.itemId] || {}), s: 'NC' }; return x; });
    salvar();
    if (novas.length === 1) location.hash = `#/v/${V.id}/nc/${novas[0].id}`; else telaNC(n.id);
    toast(`${novas.length > 1 ? `${novas.length} fichas criadas` : 'Ficha criada'}. Complete o local, a medida e as fotos.`, 4500);
  } }]);
}
// o texto guardado troca o ambiente e o local por marcas, para servir em outro lugar
const trocar = (s, de, por_) => (de ? s.split(de).join(por_) : s);
const modeloDe = (n, a) => ({ itemId: n.itemId, tec: n.tec ? { ...JSON.parse(JSON.stringify(n.tec)), ok: false } : undefined, titulo: n.titulo, requisito: n.requisito || '', destaque: n.destaque || '', anom: n.anom, titManual: !!n.titManual, descricao: n.descManual ? trocar(trocar(n.descricao, String(n.local || '').trim(), '{local}'), a.nome, '{ambiente}') : '' });
function aplicarModelo(n, a, m) {
  n.titulo = m.titulo; n.requisito = m.requisito; n.destaque = m.destaque; n.titManual = m.titManual; if (ehCaut() && m.anom !== undefined) n.anom = m.anom; if (m.tec) n.tec = JSON.parse(JSON.stringify(m.tec));
  const loc = String(n.local || '').trim();
  n.descManual = !!m.descricao;
  if (m.descricao) n.descricao = trocar(loc ? trocar(m.descricao, '{local}', loc) : m.descricao.replace(/,?\s*\{local\}/g, ''), '{ambiente}', a.nome);
  else n.descricao = descricaoAuto(n, a);
}
function escolherModelo(n, a, depois) {
  const E = cfg.ler(), meus = (E.modelos || []).filter(x => x.itemId === n.itemId);
  const m = modal(`<h2>Meus modelos ${btnI('modelos')}</h2><p class="mini">Toque para usar nesta ficha. Local, medidas e fotos não mudam.</p>
    <div class="modelos">${meus.map(x => `<div><button class="btn sec" data-mu="${x.id}">${esc(x.titulo)}<small>${esc(x.descricao ? x.descricao.replace(/[{}]/g, '') : x.requisito || 'descrição automática')}</small></button>${mudaEmpresa('modelos') ? `<button class="rem" data-mx="${x.id}" aria-label="Excluir o modelo ${esc(x.titulo)}">🗑</button>` : ''}</div>`).join('')}</div>`, [{ t: 'Fechar', f: () => {} }]);
  m.querySelectorAll('[data-mu]').forEach(b => b.onclick = () => {
    const usar = () => { m.remove(); aplicarModelo(n, a, meus.find(x => x.id === b.dataset.mu)); salvar(); depois(); toast('Modelo aplicado. Confira o texto.'); };
    if (n.descManual) confirmar('Trocar a descrição que você escreveu nesta ficha pela do modelo?', 'Trocar', usar); else usar();
  });
  m.querySelectorAll('[data-mx]').forEach(b => b.onclick = () => confirmar('Excluir este modelo? As fichas que já usaram o texto não mudam.', 'Excluir', () => { E.modelos = E.modelos.filter(x => x.id !== b.dataset.mx); cfg.salvar(E); m.remove(); depois(); }));
}
function guardarModelo(n, a, depois) {
  const E = cfg.ler(), novo = { id: db.uid(), ...modeloDe(n, a) }; E.modelos ??= [];
  if (!n.titulo.trim()) return toast('Dê um título à ficha antes de guardar.');
  const igual = E.modelos.findIndex(x => x.itemId === n.itemId && x.titulo.trim().toLowerCase() === n.titulo.trim().toLowerCase());
  const grava = () => { if (igual >= 0) E.modelos[igual] = { ...novo, id: E.modelos[igual].id }; else E.modelos.push(novo); cfg.salvar(E); depois(); toast('Modelo guardado para este item.'); };
  if (igual >= 0) confirmar(`Já existe um modelo com o título "${n.titulo}". Substituir pelo texto desta ficha?`, 'Substituir', grava); else grava();
}

// Assinatura do laudo com a S Pen (tela cheia). Cada engenheiro tem a sua assinatura salva na tela Empresa.
async function assinarLaudo(depois) {
  const E = cfg.ler();
  const eng = cfg.pessoaDo(V.responsavel, E) || E.engenheiros[0];
  const r = await assinar({ salva: eng?.assinaturaId, nome: esc([V.responsavel.nome, V.responsavel.crea].filter(cheio).join(' · ')) });
  if (!r) return;
  let blob = r.blob, meta = r.meta || null;
  if (r.usarSalva) { blob = await db.lerFoto(eng.assinaturaId); if (!blob) return toast('A assinatura salva não foi encontrada.'); meta = eng.assinaturaMeta || null; }
  const id = db.uid(); await db.salvarFoto(id, blob);
  if (r.padrao && eng) {
    if (eng.assinaturaId) await db.excluirFoto(eng.assinaturaId);
    eng.assinaturaId = db.uid(); await db.salvarFoto(eng.assinaturaId, blob); eng.assinaturaMeta = meta; cfg.salvar(E);
  }
  soltarFoto(V.assinatura?.id);
  V.assinatura = { id, em: new Date().toISOString(), meta };
  await gravarAgora();
  toast(`${Palavra(V)} assinado.`);
  // laudo de quem não é o responsável técnico: o lado dele(a) precisa de assinatura salva (colhida uma vez só)
  const rt = rtDaEmpresa(E);
  if (rt && precisaAssRT(E, eng) && !rt.assinaturaId) {
    modal(`<p><b>${esc(rt.nome)}</b> (responsável técnico) ainda não tem assinatura salva, e o lado dele(a) sairia em branco no PDF.</p><p class="mini">Passe o aparelho para ${esc(rt.nome.split(' ')[0])} assinar agora. A assinatura fica guardada na tela Empresa e entra sozinha nos próximos laudos.</p>`,
      [{ t: 'Deixar em branco', f: () => depois && depois() }, { t: 'Colher agora', prim: true, f: () => assinarRT(depois) }]);
    return;
  }
  if (depois) depois();
}
const rtDaEmpresa = E => E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0];
// o RT só precisa assinar quando quem elaborou é outra pessoa e essa pessoa não está liberada para assinar sozinha
const engDoLaudo = E => cfg.pessoaDo(V.responsavel, E);
const pedeRT = () => { const E = cfg.ler(); return precisaAssRT(E, engDoLaudo(E)); };   // assinam duas pessoas: quem vistoriou e o responsável técnico
const precisaAssRT = (E, eng) => { const rt = rtDaEmpresa(E); return !!(rt && V.responsavel.nome && rt.nome && V.responsavel.nome.trim() !== rt.nome.trim() && !eng?.assinaSozinho); };
async function assinarRT(depois) {
  const E = cfg.ler(), rt = rtDaEmpresa(E); if (!rt) return;
  const r = await assinar({ salva: rt.assinaturaId, nome: esc([rt.nome, rt.crea].filter(cheio).join(' · ')), semPadrao: true, titulo: 'Assinatura do responsável técnico' });
  if (!r) { if (depois) depois(); return; }
  if (!r.usarSalva) {
    if (rt.assinaturaId) await db.excluirFoto(rt.assinaturaId);
    rt.assinaturaId = db.uid(); await db.salvarFoto(rt.assinaturaId, r.blob); rt.assinaturaMeta = r.meta || null; cfg.salvar(E);
    toast('Assinatura do responsável técnico guardada.');
  }
  if (depois) depois();
}

function modal(html, botoes) {
  const m = document.createElement('div');
  m.className = 'modal jan';
  m.innerHTML = `<div class="caixa">${html}<div class="mbot">${botoes.map((b, i) => `<button class="btn ${b.prim ? 'prim' : b.perigo ? 'perigo' : 'sec'}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div></div>`;
  document.body.appendChild(m);
  m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { m.remove(); botoes[b.dataset.i].f?.(); });
  m.onclick = e => { if (e.target === m) m.remove(); };
  return m;
}
const confirmar = (txt, ok, f) => modal(`<p>${esc(txt)}</p>`, [{ t: 'Cancelar', f: () => {} }, { t: ok, perigo: true, f }]);

// ---------- listas de fotos (imóvel e ART) ----------
const chipsLay = atual => Lay.escolherGrade(atual, btnI('lay'));
// cod: código da lista na tela de arrumar; achar: a lista dentro do trabalho, quando não é uma das listas do laudo; volta: tela de onde se veio; sob(f): o que aparece embaixo da legenda; aoEscrever: depois de mudar uma legenda
function telaListaFotos({ titulo, cod, chaveLista, achar = v => v[chaveLista], volta = `#/v/${V.id}`, ajuda, legendaPh, extra = '', pdf = false, lay = 'layFotosImovel', sob = () => '', aoEscrever = () => {} }) {
  const lista = achar(V);
  app.innerHTML = `${topo(titulo, volta)}
  <main class="pad form">
    <p class="mini">${ajuda}</p>
    ${extra}
    ${pdf || !lay ? '' : chipsLay(V[lay])}
    <div class="fotos ${pdf ? 'paginas' : ''}">${lista.map((f, i) => pdf ? `<figure><img data-foto="${f.id}" alt="">
      ${umaLinha(f.leg, `aria-label="Legenda da foto ${i + 1}" data-leg="${i}" placeholder="${legendaPh}"`, 'leg')}
      <button class="x" data-xf="${i}" aria-label="Excluir">×</button></figure>` : figFoto(f, i, legendaPh, '', '', sob(f, i))).join('')}</div>
    ${botaoArrumar(CTX, cod, lista.length, pdf ? 2 : 1)}
    ${pdf ? `<label class="btn prim grande">${lista.length ? 'Trocar pelo PDF da ART' : 'Enviar o PDF da ART'}<input type="file" accept="application/pdf,.pdf" id="pdfin" hidden></label>
      <p class="mini" id="pdfmsg">Use o PDF baixado do site do CREA. Cada página vira uma folha inteira do Anexo A, do tamanho original.</p>` : ''}
    <div class="linha2">
      <label class="btn ${pdf ? 'sec' : 'prim'}">${pdf ? 'Foto de uma página' : 'Tirar foto'}<input type="file" accept="image/*" capture="environment" id="cam" hidden></label>
      <label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="gal" hidden></label>
    </div>
    ${pdf ? cartaoAnexos(V) : ''}
    <a class="btn prim grande" href="${volta}">Concluir ›</a>
  </main>`;
  app.querySelectorAll('[data-foto]').forEach(img => urlFoto(img.dataset.foto).then(u => img.src = u));
  app.querySelectorAll('[data-leg]').forEach(el => el.oninput = () => { lista[el.dataset.leg].leg = el.value; salvar(); aoEscrever(el); });
  if (lay) Lay.ligarGrade(CTX, k => { V[lay] = k; salvar(); });
  app.querySelectorAll('[data-xf]').forEach(b => b.onclick = () => confirmar(pdf ? 'Excluir esta página?' : 'Excluir esta foto?', 'Excluir', () => excluirFotos(CTX, achar, [lista[+b.dataset.xf].id], rota, pdf ? 'página' : 'foto')));
  if (!pdf) ligarFotos(lista, rota);
  const add = (files, cam = false) => receberFotos(files, achar, rota, pdf ? 2400 : 2000, cam);
  $('#cam').onchange = e => add(e.target.files, true);
  $('#gal').onchange = e => add(e.target.files);
  const pin = $('#pdfin');
  if (pin) pin.onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const msg = $('#pdfmsg'), id0 = V.id, volta = soAqui(rota);
    try {
      const { paginasDoPdf } = await import('./artpdf.js');
      const pags = await paginasDoPdf(f, (i, n) => { msg.textContent = `Lendo o PDF… página ${i} de ${n}`; });
      const novas = []; for (let i = 0; i < pags.length; i++) { const id = db.uid(); await db.salvarFoto(id, pags[i]); novas.push({ id, leg: `Página ${i + 1} de ${pags.length}`, pdf: true }); }
      let antigas = []; await noTrabalho(id0, v => { antigas = v[chaveLista]; v[chaveLista] = novas; }); antigas.forEach(x => soltarFoto(x.id));   // só apaga a anterior depois que a nova está guardada
      toast(`ART anexada: ${plural(pags.length, 'página', 'páginas')}.`); volta();
    } catch (err) { msg.textContent = `Não foi possível ler o PDF: ${err.message}.`; msg.classList.add('t'); }
  };
  const art = $('#artnum'); if (art) art.oninput = () => { V.responsavel.art = art.value; salvar(); };
  const aa = $('#artass'); if (aa) { const g = () => { V.artAss = { on: aa.checked, local: $('#artloc').value, data: $('#artdat').value, y: +$('#arty').value || 85 }; salvar(); $('#artassc').hidden = !aa.checked; }; aa.onchange = g; ['#artloc', '#artdat', '#arty'].forEach(s => $(s).oninput = g); }
}
// ---------- fotos gerais de um ambiente ----------
const acharGerais = id => v => { const a = v.ambientes.find(x => x.id === id); return a && listaGerais(a); };
// cautelar: o que ainda não aparece nas fotos. O toque abre a câmera com a legenda já escrita
function faltaFoto(a) {
  const l = faltaFotografar(V, a), n = fotosGerais(a).length; if (!l.length) return '';
  return `<p class="mini fg-f">${n ? 'Ainda falta mostrar' : 'O que fotografar'} ${btnI('fotosGerais')}</p>
    <div class="chips">${l.map(p => `<label class="chip">+ ${p.t}<input type="file" accept="image/*" capture="environment" data-fsug="${p.t}" hidden></label>`).join('')}</div>
    ${n && l.some(p => p !== partesDaFoto(V, a)[0]) ? `<button type="button" class="btn link" id="fsja">Já aparece${l.length > 1 ? 'm' : ''} na ${n > 1 ? 'primeira ' : ''}foto</button>` : ''}`;
}
function ligarFalta(a, refazer) {
  app.querySelectorAll('[data-fsug]').forEach(i => { i.onchange = () => receberFotos(i.files, acharGerais(a.id), refazer, 2000, true, i.dataset.fsug); });
  if ($('#fsja')) $('#fsja').onclick = () => { dizerNaPrimeira(V, a); salvar(); refazer(); };
}
function telaGerais(id) {
  const a = V.ambientes.find(x => x.id === id); if (!a || a.tipo === 'G' || a.tipo === 'P') return telaVistoria();
  const partes = partesDaFoto(V, a), refazerFalta = () => { $('#fgfalta').innerHTML = faltaFoto(a); ligarFalta(a, rota); };
  telaListaFotos({ titulo: `Fotos gerais · ${a.nome}`, cod: `ger-${id}`, achar: acharGerais(id), volta: `#/v/${V.id}/a/${id}`, lay: '', legendaPh: 'Legenda (ex.: vista da porta)',
    ajuda: `Mostram como ${nomeAmbs()[0] === 'local' ? 'o local' : `o ${nomeAmbs()[0]}`} estava no dia. Saem no item 7 do laudo, com a legenda.`.replace('no item 7 do laudo', Tec.ehCompra(V) || ehLoc(V) ? `no registro dos locais do ${palavra(V)}` : 'no item 7 do laudo'), extra: '<div id="fgfalta"></div>',
    sob: (f, i) => (partes.length && !f.leg ? `<div class="chips fg-leg" data-fgl="${i}">${partes.map(p => `<button type="button" class="chip" data-fleg="${i}">${p.t}</button>`).join('')}</div>` : ''),
    aoEscrever: el => { const c = app.querySelector(`[data-fgl="${el.dataset.leg}"]`); if (c) c.hidden = !!el.value.trim(); refazerFalta(); } });
  refazerFalta();
  app.querySelectorAll('[data-fleg]').forEach(b => { b.onclick = () => { listaGerais(a)[+b.dataset.fleg].leg = b.textContent; salvar(); rota(); }; });
}
const telaFotosImovel = () => telaListaFotos({ titulo: rotFotos(), cod: 'imovel', chaveLista: 'fotosImovel', ajuda: ehVia() ? 'Vista geral do trecho nos dois sentidos, esquinas, placas com o nome da rua e números de referência. Saem no item 1 do laudo.' : `Fachada do prédio ou da casa, acesso, ${Tec.ehInsp(V) ? 'entorno e cobertura' : 'porta da unidade, medidores'}. Saem no item ${ehCaut() ? '1' : '1.1'} do ${palavra(V)}.`, legendaPh: 'Legenda (ex.: fachada principal)' });
// cautelar: a norma do IBAPE/SP pede o registro do canteiro (ou do terreno) visto da rua e, quando possível, por dentro
const telaFotosObra = () => telaListaFotos({ titulo: 'Fotos da obra vizinha', cod: 'obra', chaveLista: 'fotosObra', lay: 'layFotosObra', ajuda: 'Fotografe da rua o terreno ou o canteiro inteiro, os dois lados, os muros e as divisas com os vizinhos. Entre só se for autorizado. As fotos saem no item 1 do laudo.', legendaPh: 'Legenda (ex.: terreno visto da rua, divisa direita)' });
const telaArt = () => telaListaFotos({ titulo: 'ART', cod: 'art', chaveLista: 'artFotos', pdf: true, ajuda: 'A ART entra no Anexo A ocupando a folha inteira, sem cabeçalho, como o documento original. Pode ter quantas páginas forem necessárias.', legendaPh: 'Página',
  extra: `<label class="fld">Nº da ART<input id="artnum" value="${esc(V.responsavel.art)}" inputmode="numeric"></label>
    <label class="chk"><input type="checkbox" id="artass" ${V.artAss?.on ? 'checked' : ''}> Assinar a ART neste ${palavra(V)} (use só se a ART enviada ainda não estiver assinada)</label>
    <div id="artassc" ${V.artAss?.on ? '' : 'hidden'}><div class="linha2"><label class="fld">Local<input id="artloc" value="${esc(V.artAss?.local ?? V.imovel?.cidade ?? '')}"></label><label class="fld">Data<input id="artdat" type="date" value="${esc(V.artAss?.data ?? hojeLocal())}"></label></div>
    <label class="fld">Altura da assinatura na última página (% a partir do topo)<input id="arty" type="number" min="40" max="95" value="${V.artAss?.y ?? 85}"></label>
    <p class="mini">A assinatura do responsável técnico (cadastrada em Empresa) entra com local e data no rodapé da última página da ART. Ajuste a altura para cair no espaço livre.</p></div>` });

// ---------- planta e croqui (uma geral e, nos edifícios, uma por pavimento) ----------
async function telaPlanta(pavId = null) {
  const nums = numerarNCs(V);
  const pav = pavId ? V.pavs.find(p => p.id === pavId) : null;
  if (pavId && !pav) { location.hash = `#/v/${V.id}/planta`; return; }
  const dono = pav || V;
  const pl = dono.planta;
  const daPlanta = n => { const a = V.ambientes.find(x => x.id === n.ambId); return a && plantaDoAmb(V, a) === pl; };
  const ambsDaqui = V.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P' && (pav ? a.pavId === pav.id : !pavDe(V, a)?.planta));
  const outras = [{ id: null, nome: 'Planta geral', pl: V.planta }, ...V.pavs.map(p => ({ id: p.id, nome: pavNome(p), pl: p.planta }))];
  app.innerHTML = `${topo(pav ? `Planta · ${pavNome(pav)}` : 'Planta e croqui', `#/v/${V.id}`)}
  <main class="pad form">
    ${V.pavs.length ? `<div class="chips">${outras.map(o => `<a class="chip ${o.id === pavId ? 'on' : ''}" href="#/v/${V.id}/planta${o.id ? `/${o.id}` : ''}">${esc(o.nome)}${o.pl ? ' ✓' : ''}</a>`).join('')}</div>
      <p class="mini">Cada pavimento pode ter a sua planta. Os ambientes de um pavimento sem planta usam a planta geral.</p>` : ''}
    <p class="mini">Envie a planta (imagem ou PDF) ou desenhe o croqui no próprio app. Dá também para desenhar por cima da planta enviada. Em cada ficha, toque em "Marcar na planta". O croqui sai no ${palavra(V)}, ${ehPar(V) ? 'antes das fichas' : 'junto do quadro-resumo'}.</p>
    ${pl ? `<div class="planta" id="pl"><img id="plimg" alt="Planta">${V.ncs.filter(n => n.croqui && daPlanta(n)).map(n => `<span class="pino" style="left:${n.croqui.x * 100}%;top:${n.croqui.y * 100}%">${nums[n.id].slice(3)}</span>`).join('')}</div>` : '<div class="semfoto">Nenhuma planta ainda</div>'}
    <div class="linha2">
      <button class="btn prim" id="desenhar">${pl?.desenho ? 'Editar o desenho' : pl ? 'Desenhar por cima' : 'Desenhar o croqui'}</button>
      <label class="btn sec">${pl ? 'Trocar a planta' : 'Enviar a planta'}<input type="file" accept="image/*,application/pdf,.pdf" id="plin" hidden></label>
    </div>
    <p class="mini" id="plmsg"></p>
    ${listaRevisoes(pl, 'p')}
    ${pl ? '<button class="btn link" id="plrem">Remover a planta</button>' : ''}
    <a class="btn prim grande" href="#/v/${V.id}">${ehPar(V) ? 'Voltar aos capítulos' : `Ir para os ${nomeAmbs()[1]}`} ›</a>
  </main>`;
  if (pl) $('#plimg').src = await urlFoto(pl.id);
  const apagarPlanta = async () => new Set(idsPlanta(pl)).forEach(soltarFoto);
  ligarRevisoes(() => dono, () => telaPlanta(pavId), () => { if (V.ncs.some(n => n.croqui && daPlanta(n))) setTimeout(() => toast('Confira as marcações das fichas: a posição pode ter mudado.', 5000), 2500); });
  app.querySelectorAll('.rev-cro [data-foto]').forEach(async i => { i.src = await urlFoto(i.dataset.foto); });
  const limparMarcas = () => V.ncs.forEach(n => { if (daPlanta(n)) n.croqui = null; });
  $('#plin').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const id0 = V.id, volta = soAqui(() => telaPlanta(pavId));
    let blob;
    try {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
        $('#plmsg').textContent = 'Lendo o PDF da planta…';
        const { paginasDoPdf } = await import('./artpdf.js');
        blob = (await paginasDoPdf(f))[0];
      } else blob = await db.prepararFoto(f, 2400);
    } catch (err) { $('#plmsg').textContent = `Não foi possível ler o arquivo: ${err.message}.`; return; }
    const hist = pl?.desenho ? (({ hist: h = [], ...ant }) => [...h, ant])(pl) : pl?.hist || [];   // o desenho anterior vira revisão guardada
    const id = db.uid(); try { await db.salvarFoto(id, blob); } catch (err) { return naoGravou(err, 'A planta'); }
    await noTrabalho(id0, v => { const d = pavId ? v.pavs.find(p => p.id === pavId) : v; if (!d) return false; d.planta = { id, hist, rev: hist.length ? (hist.at(-1).rev || 0) + 1 : 0, em: new Date().toISOString() }; });
    if (pl && !pl.desenho) soltarFoto(pl.id); volta();
  };
  $('#desenhar').onclick = async () => {
    const d = pl?.desenho, rascunho = rascunhoDe(pavId || 'geral');
    const fundoId = d ? d.fundoId : (pl?.id || null);
    const r = await editarCroqui({ itens: d?.itens || [], fundo: fundoId ? await urlFoto(fundoId) : null, escala: d?.escala || null, papel: d?.papel || null, opcoes: d?.opcoes || {},
      ambientes: ambsDaqui.map(a => ({ id: a.id, nome: a.nome, sigla: a.sigla, med: a.med || {} })), areaMemorial: pav ? '' : V.imovel.areaMemorial, trena, rascunho, pinos: V.ncs.filter(n => n.croqui && daPlanta(n)).map(n => n.croqui) });
    if (!r) return rascunho.desistir();
    const id = db.uid(); await db.salvarFoto(id, r.blob);
    let idMed = null; if (r.blobMed) { idMed = db.uid(); await db.salvarFoto(idMed, r.blobMed); }
    const idsDet = []; for (const b of r.blobsDet || []) { const i = db.uid(); await db.salvarFoto(i, b); idsDet.push(i); }   // planta e corte das escadas marcadas para o laudo
    const desenho = { itens: r.itens, fundoId, escala: r.escala, papel: r.papel, opcoes: r.opcoes }, rv = proximaRevisao(pl, desenho);
    if (!rv) { soltarFoto(pl.idMed); (pl.idsDet || []).forEach(soltarFoto); if (pl.id !== fundoId) soltarFoto(pl.id); }
    const mudou = pl && !d && V.ncs.some(n => n.croqui && daPlanta(n));
    // o nome corrigido no croqui vale para o laudo inteiro, e o ambiente criado lá entra na lista
    r.ambientes.forEach(x => {
      const a = V.ambientes.find(y => y.id === x.id);
      if (a) { a.med = x.med; if (x.renomeado) Object.assign(a, { nome: x.nome, sigla: x.sigla }); return; }
      if (!x.novo) return; const sug = AMBIENTES_SUGERIDOS.find(s => s.nome.toLowerCase() === x.nome.toLowerCase()), g = V.ambientes.findIndex(y => y.tipo === 'G');
      V.ambientes.splice(g < 0 ? V.ambientes.length : g, 0, { id: x.id, nome: x.nome, sigla: sug?.sigla || x.sigla, tipo: Tec.ehTec(V) ? Tec.perfil(V).unidade : sug?.tipo || 'S', ...(pav ? { pavId: pav.id } : {}), itens: {}, extras: [], med: x.med });
    });
    // papel ampliado: as marcações das NCs mudam de fração para continuarem no mesmo ponto do desenho
    if (r.mapa && d && (r.mapa.q || r.mapa.w1 !== r.mapa.w0 || r.mapa.h1 !== r.mapa.h0 || r.mapa.ox || r.mapa.oy)) V.ncs.forEach(n => {
      if (!n.croqui || !daPlanta(n)) return; let x = n.croqui.x * r.mapa.w0, y = n.croqui.y * r.mapa.h0; for (let i = 0; i < (r.mapa.q || 0); i++) [x, y] = [-y, x];
      n.croqui = { x: (x + r.mapa.ox) / r.mapa.w1, y: (y + r.mapa.oy) / r.mapa.h1 };
    });
    dono.planta = { id, ...(idMed ? { idMed } : {}), ...(idsDet.length ? { idsDet } : {}), desenho, ...(rv || { rev: pl.rev || 0, em: pl.em, hist: pl.hist || [] }) }; aposGravar.push(rascunho.apagar); gravarAgora(); telaPlanta(pavId);
    toast(mudou ? 'Croqui salvo. Confira as marcações já feitas: a posição pode ter mudado.' : rv ? `Croqui salvo como ${nRev(dono.planta)}.${dono.planta.hist.length ? ' A revisão anterior continua guardada.' : ''}` : 'Sem mudanças no desenho: a revisão continua a mesma.');
  };
  const rem = $('#plrem');
  if (rem) rem.onclick = () => confirmar('Remover a planta, o desenho e todas as revisões? As marcações feitas nela também saem.', 'Remover', async () => {
    limparMarcas(); await apagarPlanta(); dono.planta = null; salvar(); telaPlanta(pavId);
  });
}

// ---------- revisões do croqui: salvar nunca sobrepõe o desenho anterior ----------
const nRev = p => `R${String(p?.rev || 0).padStart(2, '0')}`;
const copiaDesenho = d => JSON.stringify([d.itens, d.escala, d.papel, d.opcoes && { ...d.opcoes, esp: d.opcoes.esp || undefined }]);
// planta anterior → { rev, em, hist } da nova; null se nada mudou no desenho
function proximaRevisao(p, desenho) {
  if (!p?.desenho) return { rev: p?.hist?.length ? (p.hist.at(-1).rev || 0) + 1 : 0, em: new Date().toISOString(), hist: p?.hist || [] };
  if (copiaDesenho(p.desenho) === copiaDesenho(desenho)) return null;
  const { hist = [], ...ant } = p; return { rev: (p.rev || 0) + 1, em: new Date().toISOString(), hist: [...hist, ant] };
}
const dataHora = s => (s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const listaRevisoes = (p, chave) => (p?.hist?.length ? `<details class="cfg"><summary>Revisões anteriores (${p.hist.length}) · atual: ${nRev(p)}</summary><div class="form">${[...p.hist].reverse().map(h => `<div class="rev-cro"><img data-foto="${h.id}" alt="Croqui ${nRev(h)}"><div><b>${nRev(h)}</b> <span class="mini">${dataHora(h.em)}</span><div class="pav-b"><button class="btn sec mini-btn" data-rvolta="${chave}|${h.rev || 0}">Usar esta</button><button class="btn link" data-rexc="${chave}|${h.rev || 0}">Excluir</button></div></div></div>`).join('')}<p class="mini">"Usar esta" cria uma revisão nova igual à escolhida: nenhuma se perde.</p></div></details>` : p?.desenho ? `<p class="mini">Revisão ${nRev(p)}${p.em ? ` · ${dataHora(p.em)}` : ''}. Ao salvar uma alteração, o app cria a revisão seguinte e guarda esta.</p>` : '');
// donoDe(chave) devolve o objeto que tem .planta
function ligarRevisoes(donoDe, re, nova = () => {}) {
  app.querySelectorAll('[data-rvolta]').forEach(b => b.onclick = () => {
    const [ch, r] = b.dataset.rvolta.split('|'), o = donoDe(ch), h = o.planta.hist.find(x => (x.rev || 0) === +r); if (!h) return;
    confirmar(`Voltar ao desenho da ${nRev(h)}? A ${nRev(o.planta)} continua guardada.`, 'Usar esta', async () => {
      const { hist, ...ant } = o.planta, n = JSON.parse(JSON.stringify(h));
      for (const k of ['id', 'idMed']) if (n[k]) { const bl = await db.lerFoto(n[k]); if (bl) { n[k] = db.uid(); await db.salvarFoto(n[k], bl); } }
      if (n.idsDet) { const l = []; for (const k of n.idsDet) { const bl = await db.lerFoto(k); if (bl) { const i = db.uid(); await db.salvarFoto(i, bl); l.push(i); } } n.idsDet = l; }
      o.planta = { ...n, rev: (ant.rev || 0) + 1, em: new Date().toISOString(), hist: [...hist, ...(ant.desenho ? [ant] : [])] }; nova(o); salvar(); re(); toast(`Desenho da ${nRev(h)} em uso, como ${nRev(o.planta)}.`);
    });
  });
  app.querySelectorAll('[data-rexc]').forEach(b => b.onclick = () => {
    const [ch, r] = b.dataset.rexc.split('|'), o = donoDe(ch), i = o.planta.hist.findIndex(x => (x.rev || 0) === +r); if (i < 0) return;
    confirmar(`Excluir a ${nRev(o.planta.hist[i])}? Não dá para desfazer.`, 'Excluir', async () => { const [h] = o.planta.hist.splice(i, 1), usados = new Set(idsPlanta(o.planta)); for (const id of new Set(idsPlanta(h))) if (!usados.has(id)) soltarFoto(id); salvar(); re(); });
  });
}

// ---------- croqui avulso (sem laudo): um ou mais desenhos, folha da empresa em PDF, CAD e imagem ----------
async function telaCroqui() {
  const K = V.croqui, eng = cfg.ler().engenheiros, prontas = K.folhas.filter(f => f.planta?.vet), semEsc = prontas.filter(f => !f.planta.desenho.escala);
  const chips = (rot, cam, op) => `<div class="fld"><span class="rot">${rot}</span><div class="chips">${op.map(([k, t]) => `<button class="chip ${pegar(cam) === k ? 'on' : ''}" data-ck="${cam}" data-v="${k}">${t}</button>`).join('')}</div></div>`;
  app.innerHTML = `${topo('Croqui', '#/')}
  <main class="pad form">
    ${K.folhas.map((f, i) => `<section class="cartao folha">
      ${K.folhas.length > 1 || f.nome ? `<label class="fld">Nome deste desenho${umaLinha(f.nome, `data-c="croqui.folhas.${i}.nome" placeholder="ex.: Térreo, Cobertura, Detalhe do banheiro"`)}</label>` : ''}
      ${f.planta ? `<div class="planta"><img data-foto="${f.planta.id}" alt="Croqui ${i + 1}"></div>` : '<div class="semfoto">Nenhum desenho ainda</div>'}
      <div class="linha2"><button class="btn prim" data-des="${i}">${f.planta?.desenho ? '✎ Editar o desenho' : f.planta ? '✎ Desenhar por cima' : '✎ Desenhar'}</button>
        ${f.planta ? `<button class="btn sec" data-rem="${i}">${K.folhas.length > 1 ? 'Excluir este desenho' : 'Apagar e recomeçar'}</button>` : `<label class="btn sec">Usar uma planta de fundo<input type="file" accept="image/*,application/pdf,.pdf" data-fundo="${i}" hidden></label>`}</div>
      ${listaRevisoes(f.planta, i)}
      ${!f.planta && K.folhas.length > 1 ? `<button class="btn link" data-rem="${i}">Remover esta folha</button>` : ''}
    </section>`).join('')}
    <button class="btn sec" id="mais">+ Outro desenho (pavimento, cobertura, detalhe)</button>
    <p class="mini" id="cmsg"></p>

    <h2>Dados da folha</h2>
    <p class="mini">Tudo é opcional: o que ficar em branco não aparece.</p>
    ${campo('Título', 'croqui.titulo', 'text', 'placeholder="Croqui da edificação"')}
    ${campo('Contratante', 'cliente.nome')}
    ${campo('Local (endereço, unidade)', 'imovel.endereco')}
    ${campo('Assunto', 'croqui.assunto', 'text', 'placeholder="ex.: Inspeção de infiltração"')}
    ${campo('Data da visita', 'vistoria.data', 'date')}
    ${campo('Observações', 'croqui.obs', 'area')}
    <label class="fld">Elaborado por<select id="aut"><option value="">Não mostrar</option>${eng.map(e => `<option value="${esc(e.id)}" ${K.mostrarAutor && V.responsavel.engId === e.id ? 'selected' : ''}>${esc(e.nome)}</option>`).join('')}</select></label>

    <h2>Exportar</h2>
    ${chips('Papel', 'croqui.papel', [['A4', 'A4'], ['A3', 'A3']])}
    ${chips('Posição da folha', 'croqui.orient', [['auto', 'Automática'], ['h', 'Deitada'], ['v', 'Em pé']])}
    ${chips('Tamanho do desenho', 'croqui.modo', [['tec', 'Em escala (1:50, 1:100…)'], ['fit', 'Ocupar a folha']])}
    ${semEsc.length ? '<p class="mini">⚠ Há desenho sem escala: no croqui, desenhe uma ↔ Cota e informe a medida real. Sem isso, a folha sai "Sem escala" e o CAD sai com tamanho aproximado.</p>' : ''}
    <button class="btn prim grande" id="xpdf" ${prontas.length ? '' : 'disabled'}>Folha em PDF (identidade da empresa)</button>
    <button class="btn sec grande" id="xdxf" ${prontas.length ? '' : 'disabled'}>Arquivo para AutoCAD (DXF)</button>
    <button class="btn sec grande" id="xpng" ${prontas.length ? '' : 'disabled'}>Imagem (PNG)</button>
    <p class="mini">O DXF abre direto no AutoCAD e em outros programas de CAD, em metros e com camadas separadas. Para ter o DWG, abra o DXF no AutoCAD e use "Salvar como". Para medir no papel, imprima o PDF em 100%, sem "ajustar à página".</p>

    <button class="btn link" id="exp">Salvar uma cópia deste croqui</button>
    <button class="btn link" id="del">Excluir este croqui</button>
  </main>`;
  app.querySelectorAll('[data-foto]').forEach(async i => { i.src = await urlFoto(i.dataset.foto); });
  app.querySelectorAll('[data-c]').forEach(i => i.oninput = () => { definir(i.dataset.c, i.value); salvar(); });
  app.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { definir(b.dataset.ck, b.dataset.v); salvar(); b.parentNode.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); });
  $('#aut').onchange = e => { const x = eng.find(g => g.id === e.target.value); K.mostrarAutor = !!x; if (x) V.responsavel = { ...V.responsavel, nome: x.nome, titulo: x.titulo, crea: x.crea, engId: x.id }; salvar(); };
  $('#mais').onclick = () => { K.folhas.push({ id: db.uid(), nome: '', planta: null }); salvar(); telaCroqui(); };
  const apagar = async p => new Set(idsPlanta(p)).forEach(soltarFoto);
  const novaRev = o => { K.rev = (K.rev ?? Math.max(0, ...K.folhas.map(f => (f === o ? 0 : f.planta?.rev || 0)))) + 1; if (K.folhas.length === 1 && o?.planta) o.planta.rev = K.rev = Math.max(K.rev, o.planta.rev || 0); };
  ligarRevisoes(i => K.folhas[+i], telaCroqui, novaRev);
  app.querySelectorAll('[data-rem]').forEach(b => b.onclick = async () => {
    const i = +b.dataset.rem, f = K.folhas[i], tirar = async () => { await apagar(f.planta); if (f.planta?.vet) novaRev(); if (K.folhas.length > 1) K.folhas.splice(i, 1); else f.planta = null; salvar(); telaCroqui(); };
    if (f.planta) confirmar('Apagar este desenho e todas as revisões dele? Não dá para desfazer.', 'Apagar', tirar); else tirar();
  });
  app.querySelectorAll('[data-fundo]').forEach(inp => inp.onchange = async e => {
    const a = e.target.files[0]; if (!a) return; const k = K.folhas[+inp.dataset.fundo].id, id0 = V.id, volta = soAqui(telaCroqui);
    try {
      let blob;
      if (a.type === 'application/pdf' || /\.pdf$/i.test(a.name)) { $('#cmsg').textContent = 'Lendo o PDF da planta…'; blob = (await (await import('./artpdf.js')).paginasDoPdf(a))[0]; } else blob = await db.prepararFoto(a, 2400);
      const id = db.uid(); await db.salvarFoto(id, blob); await noTrabalho(id0, v => { const f = v.croqui.folhas.find(x => x.id === k); if (!f) return false; f.planta = { id }; }); volta();
    } catch (err) { $('#cmsg').textContent = `Não foi possível ler o arquivo: ${err.message}.`; }
  });
  app.querySelectorAll('[data-des]').forEach(b => b.onclick = async () => {
    const f = K.folhas[+b.dataset.des], p = f.planta, d = p?.desenho, fundoId = d ? d.fundoId : (p?.id || null), rascunho = rascunhoDe(f.id);
    const r = await editarCroqui({ itens: d?.itens || [], fundo: fundoId ? await urlFoto(fundoId) : null, escala: d?.escala || null, papel: d?.papel || null, opcoes: d?.opcoes || {}, trena, avulso: true, rascunho });
    if (!r) return rascunho.desistir();
    const desenho = { itens: r.itens, fundoId, escala: r.escala, papel: r.papel, opcoes: r.opcoes }, rv = proximaRevisao(p, desenho), primeira = !K.folhas.some(x => x.planta?.vet) && K.rev == null;
    const id = db.uid(); await db.salvarFoto(id, r.blob); if (!rv && p.id !== fundoId) soltarFoto(p.id);
    f.planta = { id, vet: r.vet, recorte: r.recorte, upm: r.upm, desenho, ...(rv || { rev: p.rev || 0, em: p.em, hist: p.hist || [] }) };
    if (primeira) K.rev = 0; else if (rv) novaRev(f);
    aposGravar.push(rascunho.apagar); gravarAgora(); telaCroqui(); toast(rv ? `Croqui salvo como ${nRev(f.planta)}.${f.planta.hist.length ? ' A revisão anterior continua guardada.' : ''}` : 'Sem mudanças no desenho: a revisão continua a mesma.');
  });

  const base = [K.titulo || 'Croqui', V.imovel.endereco].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 90) + ` - ${nRev({ rev: K.rev ?? K.folhas[0]?.planta?.rev })}`;
  // oferece compartilhar (quando o aparelho aceita o tipo de arquivo) ou salvar em Downloads
  const pronto = (arqs, ver = false) => {
    const pode = navigator.canShare?.({ files: arqs });
    modal(`<h2>Arquivo pronto</h2><p>${arqs.map(a => `${esc(a.name)} <span class="mini">(${Math.max(1, Math.round(a.size / 1024))} KB)</span>`).join('<br>')}</p>`, [
      { t: 'Fechar', f: () => {} }, ...(ver ? [{ t: 'Ver', f: () => verArquivo(arqs[0], arqs[0].name) }] : []),
      { t: Ap.nomeGuardar().replace('na pasta', 'em'), prim: !pode, f: () => Ap.entregar(arqs) }, ...(pode ? [{ t: 'Compartilhar', prim: true, f: () => Ap.entregar(arqs, true) }] : [])]);
  };
  const gerar = (id, fn) => { $(id).onclick = async () => { const b = $(id), t = b.textContent; b.disabled = true; b.textContent = 'Gerando…'; try { await fn(); } catch (e) { console.error(e); toast(`Não foi possível gerar: ${e.message}`, 5000); } b.disabled = false; b.textContent = t; }; };
  gerar('#xpdf', async () => {
    const { gerarFolhaCroqui } = await import('./pdf.js'), r = V.responsavel;
    const folhas = await Promise.all(prontas.map(async f => ({ nome: f.nome, blob: await db.lerFoto(f.planta.id), recorte: f.planta.recorte, upm: f.planta.upm, escala: !!f.planta.desenho.escala })));
    const blob = await gerarFolhaCroqui(folhas, { titulo: K.titulo, revisao: nRev({ rev: K.rev ?? K.folhas[0]?.planta?.rev }), cliente: V.cliente.nome, endereco: V.imovel.endereco, assunto: K.assunto, data: V.vistoria.data, obs: K.obs, papel: K.papel, orient: K.orient, modo: K.modo, autor: K.mostrarAutor && r.nome ? [r.nome, r.titulo, r.crea].filter(Boolean).join(' · ') : '' }, { lerFoto: id => db.lerFoto(id) });
    pronto([new File([blob], `${base}.pdf`, { type: 'application/pdf' })], true);
  });
  gerar('#xdxf', async () => {
    const { gerarDXF } = await import('./cad.js');
    const blob = gerarDXF(prontas.map(f => ({ nome: f.nome, vet: f.planta.vet, upm: f.planta.upm, escala: !!f.planta.desenho.escala })), K.titulo || 'Croqui');
    pronto([new File([blob], `${base}.dxf`, { type: 'application/dxf' })]);
  });
  gerar('#xpng', async () => pronto(await Promise.all(prontas.map(async (f, i) => new File([await db.lerFoto(f.planta.id)], `${base}${prontas.length > 1 ? ` - ${(f.nome || i + 1).toString().replace(/[\\/:*?"<>|]+/g, ' ')}` : ''}.png`, { type: 'image/png' })))));
  $('#exp').onclick = async () => entregar(await db.exportarVistoria(V, todasFotos(V)), `${base}.json`);
  $('#del').onclick = excluirTrab;
}
// desenho começado antes de qualquer outro dado: o trabalho é guardado junto com o primeiro traço, para dar para recuperar. Se a pessoa desistir do desenho, ele sai da lista
function rascunhoDe(parte) {
  const v = V, r = db.rascunhoCroqui(v.id, parte); let so = false;
  return { ...r, gravar: async d => { if (nuncaGravado(v)) { so = true; await db.salvarVistoria(v); } return r.gravar(d); },
    desistir: async () => { await r.apagar(); if (so && !mexidos.has(v)) { so = false; await db.excluirVistoria(v.id); delete v.vez; delete v.por; } } };
}
const excluirTrab = () => (nuncaGravado(V) ? (esquecerNovo(V.id), V = null, location.hash = '#/') : confirmar(`Excluir ${V.tipoLaudo === 'croqui' ? 'este croqui' : `este ${palavra(V)}`}? Ele fica ${Lixo.DIAS} dias em "Excluídos", no fim da lista de trabalhos, e dá para recuperar.`, 'Excluir', async () => { clearTimeout(timer); pendente = null; const v = V; V = null; await Lixo.jogarFora(CTX, v); }));

// Marcar o local da NC tocando na planta do ambiente dela (tela cheia)
async function marcarNaPlanta(n, num, aoFim) {
  const nums = numerarNCs(V);
  const a = V.ambientes.find(x => x.id === n.ambId), pl = plantaDoAmb(V, a);
  const mesma = x => { const b = V.ambientes.find(y => y.id === x.ambId); return b && plantaDoAmb(V, b) === pl; };
  const m = document.createElement('div');
  m.className = 'tela-cheia'; m.dataset.tut = 'e-marcar';
  m.innerHTML = `<div class="tc-topo"><b>Toque no local da ${num}</b><button class="btn sec" id="tcx">Fechar</button></div>
    <div class="tc-corpo"><div class="planta" id="tcp"><img id="tci" alt="Planta">
    ${V.ncs.filter(x => x.croqui && x !== n && mesma(x)).map(x => `<span class="pino outro" style="left:${x.croqui.x * 100}%;top:${x.croqui.y * 100}%">${nums[x.id].slice(3)}</span>`).join('')}
    ${n.croqui ? `<span class="pino" id="atual" style="left:${n.croqui.x * 100}%;top:${n.croqui.y * 100}%">${num.slice(3)}</span>` : ''}</div></div>`;
  document.body.appendChild(m);
  m.querySelector('#tci').src = await urlFoto(pl.id);
  m.querySelector('#tcx').onclick = () => { m.remove(); aoFim(); };
  m.querySelector('#tcp').onclick = e => {
    const r = e.currentTarget.getBoundingClientRect();
    n.croqui = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    salvar(); m.remove(); aoFim(); toast(`${num} marcada na planta.`);
  };
}

// ---------- pavimentos, blocos e amostragem de unidades (edifícios) ----------
const PAV_UNICOS = ['Subsolo', 'Térreo', 'Mezanino', 'Pavimento de lazer', 'Cobertura', 'Ático', 'Pavimento técnico', 'Barrilete'];
const AMB_UNIDADE = ['Sala de estar e jantar', 'Dormitório 1', 'Dormitório 2', 'Banheiro social', 'Cozinha', 'Área de serviço', 'Varanda'];
function copiarAmbientes(de, para) {
  V.ambientes.filter(a => a.pavId === de).forEach(a => {
    const g = V.ambientes.findIndex(x => x.tipo === 'G' || x.tipo === 'P');
    V.ambientes.splice(g < 0 ? V.ambientes.length : g, 0, { id: db.uid(), nome: a.nome, sigla: a.sigla, tipo: a.tipo, pavId: para, itens: {}, extras: [] });
  });
}
// na inspeção e na investigação cada unidade começa como um local só; dá para separar por ambiente, se for preciso
const ambsUnidade = () => (Tec.ehTec(V) ? [...Tec.perfil(V).ambs, ...AMB_UNIDADE] : AMB_UNIDADE), ambsPadrao = () => (Tec.ehTec(V) ? Tec.perfil(V).ambs : AMB_UNIDADE);
function gerarAmbientesUnidade(pavId, nomes) {
  for (const nome of nomes) {
    const s0 = AMBIENTES_SUGERIDOS.find(x => x.nome === nome) || { nome, sigla: nome === 'Unidade inteira' ? 'UNID.' : nome.toUpperCase().slice(0, 8), tipo: 'S' }, s = Tec.ehTec(V) ? { ...s0, tipo: Tec.perfil(V).unidade } : s0;
    const g = V.ambientes.findIndex(x => x.tipo === 'G' || x.tipo === 'P');
    V.ambientes.splice(g < 0 ? V.ambientes.length : g, 0, { id: db.uid(), nome: s.nome, sigla: s.sigla, tipo: s.tipo, pavId, itens: {}, extras: [] });
  }
}
// Sorteio da amostra: pavimentos inferior, intermediário e último primeiro; depois ao acaso
function sortearAmostra(unidades, n, andar) {
  const por = {}; unidades.forEach(u => { (por[andar(u)] ??= []).push(u); });
  const andares = Object.keys(por).map(Number).sort((a, b) => a - b);
  const pega = arr => arr.splice(Math.floor(Math.random() * arr.length), 1)[0];
  const out = [];
  for (const k of [...new Set([andares[0], andares[Math.floor((andares.length - 1) / 2)], andares.at(-1)])]) if (k !== undefined && out.length < n && por[k].length) out.push(pega(por[k]));
  const resto = andares.flatMap(k => por[k]);
  while (out.length < n && resto.length) out.push(pega(resto));
  return out.sort((a, b) => andar(a) - andar(b) || a.localeCompare(b, 'pt', { numeric: true }));
}
function telaPavs() {
  const A = V.amostra ||= { andarDe: '1', andarAte: '', finais: '1, 2, 3, 4', plantas: '1', blocos: '', unidades: [], data: '' };
  const contar = id => V.ambientes.filter(a => a.pavId === id).length;
  const lista = () => {
    const de = parseInt(A.andarDe, 10), ate = parseInt(A.andarAte, 10), fins = String(A.finais).split(/[,;\s]+/).filter(Boolean);
    const blocos = String(A.blocos || '').split(/[,;\s]+/).filter(Boolean);
    if (!(de >= 0) || !(ate >= de) || !fins.length) return [];
    const out = [];
    for (const b of blocos.length ? blocos : ['']) for (let k = de; k <= ate; k++) for (const f of fins) out.push(`${b ? `${b}-` : ''}${k}${f}`);
    return out;
  };
  const andar = u => parseInt(String(u).replace(/^.*-/, '').slice(0, -String(A.finais).split(/[,;\s]+/).filter(Boolean)[0]?.length || 0), 10) || 0;
  const tot = lista().length, minimo = tot ? Math.min(tot, Math.max(3, Math.ceil(tot * 0.1), parseInt(A.plantas, 10) || 1)) : 0;
  app.innerHTML = `${topo(ehLoc(V) ? 'Pavimentos' : 'Pavimentos e amostragem', `#/v/${V.id}`)}
  <main class="pad form">
    <h2>Pavimentos e blocos ${btnI('pavs')}</h2>
    <div class="lista">${V.pavs.map((p, i) => `<div class="cartao pav">
      <div class="pav-t"><b>${esc(pavNome(p))}</b><span class="mini">${plural(contar(p.id), ...nomeAmbs())}${p.planta ? ' · com planta' : ''}${p.tipo === 'unidade' ? ' · unidade da amostra' : ''}</span></div>
      <div class="linha3">${p.tipo === 'faixa' ? `<label class="fld">Do<input data-pv="${i}" data-k="de" value="${p.de}" inputmode="numeric"></label><label class="fld">ao<input data-pv="${i}" data-k="ate" value="${p.ate}" inputmode="numeric"></label><label class="fld">Rótulo<input data-pv="${i}" data-k="rotulo" value="${esc(p.rotulo || '')}" placeholder="tipo A"></label>`
        : `<label class="fld">Nome${umaLinha(p.nome, `data-pv="${i}" data-k="nome"`)}</label>`}<label class="fld">Bloco<input data-pv="${i}" data-k="bloco" value="${esc(p.bloco || '')}" placeholder="A"></label></div>
      <div class="pav-b"><a class="btn sec mini-btn" href="#/v/${V.id}/planta/${p.id}">Planta</a><button class="btn sec mini-btn" data-pdup="${i}">Duplicar</button>${p.tipo === 'faixa' && p.ate > p.de ? `<button class="btn sec mini-btn" data-pdiv="${i}">Dividir faixa</button>` : ''}<button class="btn sec mini-btn" data-psobe="${i}">▲</button><button class="btn link" data-prem="${i}">Remover</button></div>
    </div>`).join('') || `<p class="vazio">Nenhum pavimento. Os ${nomeAmbs()[1]} ficam numa lista só.</p>`}</div>
    <div class="fld"><span class="rot">Adicionar pavimento único</span><div class="chips">${PAV_UNICOS.map(n => `<button class="chip" data-pun="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div></div>
    <div class="bloco"><span class="rot">Adicionar faixa de pavimentos-tipo</span>
      <div class="linha3"><label class="fld">Do<input id="fde" inputmode="numeric" placeholder="1"></label><label class="fld">ao<input id="fate" inputmode="numeric" placeholder="9"></label><label class="fld">Rótulo<input id="frot" placeholder="tipo A"></label></div>
      <button class="btn sec" id="fadd">+ Adicionar faixa</button></div>
    ${V.tipoLaudo !== 'obra' && !ehLoc(V) ? `<h2>Unidades por amostragem ${btnI('amostra')}</h2>
    <div class="linha3"><label class="fld">Do andar<input data-am="andarDe" value="${esc(A.andarDe)}" inputmode="numeric"></label><label class="fld">ao andar<input data-am="andarAte" value="${esc(A.andarAte)}" inputmode="numeric"></label><label class="fld">Finais<input data-am="finais" value="${esc(A.finais)}"></label></div>
    <div class="linha2"><label class="fld">Blocos (ex.: A, B)<input data-am="blocos" value="${esc(A.blocos || '')}"></label><label class="fld">Nº de plantas diferentes<input data-am="plantas" value="${esc(A.plantas)}" inputmode="numeric"></label></div>
    <p class="mini" id="amres">${tot ? `${tot} unidades · amostra mínima: <b>${minimo}</b> (10%, no mínimo 3 e ao menos 1 por planta).` : 'Informe os andares e os finais (ex.: 1, 2, 3, 4) para calcular.'}</p>
    <label class="fld">Tamanho da amostra<input id="amn" value="${A.unidades.length || minimo || ''}" inputmode="numeric"></label>
    <button class="btn sec" id="amsort" ${tot ? '' : 'disabled'}>Sortear as unidades</button>
    ${A.unidades.length ? `<div class="aviso">Sorteio de ${dataBR(A.data)}: <b>${A.unidades.map(esc).join(', ')}</b></div>
      <div class="fld"><span class="rot">Ambientes de cada unidade</span><div class="chips">${ambsUnidade().map(n => `<button class="chip ${(A.ambs || ambsPadrao()).includes(n) ? 'on' : ''}" data-amb="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>
      <button class="btn prim" id="amger">Gerar os ambientes das unidades sorteadas</button>` : ''}` : ''}
    <a class="btn prim grande" href="#/v/${V.id}">Concluir ›</a>
  </main>`;
  const re = () => { const y = scrollY; telaPavs(); scrollTo(0, y); };
  app.querySelectorAll('[data-pv]').forEach(el => el.onchange = () => { const p = V.pavs[el.dataset.pv], k = el.dataset.k; p[k] = ['de', 'ate'].includes(k) ? Math.max(0, parseInt(el.value, 10) || 0) : el.value.trim(); if (p.tipo === 'faixa' && p.ate < p.de) p.ate = p.de; salvar(); re(); });
  app.querySelectorAll('[data-pun]').forEach(b => b.onclick = () => { V.pavs.push({ id: db.uid(), tipo: 'unico', nome: b.dataset.pun }); salvar(); re(); });
  $('#fadd').onclick = () => { const de = parseInt($('#fde').value, 10), ate = parseInt($('#fate').value, 10) || de; if (!(de >= 0)) return toast('Informe o primeiro andar da faixa.'); V.pavs.push({ id: db.uid(), tipo: 'faixa', de, ate: Math.max(de, ate), rotulo: $('#frot').value.trim() }); salvar(); re(); };
  app.querySelectorAll('[data-pdup]').forEach(b => b.onclick = () => {
    const p = V.pavs[+b.dataset.pdup], n = { ...JSON.parse(JSON.stringify(p)), id: db.uid(), planta: null };
    if (n.tipo !== 'faixa') n.nome = `${p.nome} (cópia)`;
    V.pavs.splice(+b.dataset.pdup + 1, 0, n); copiarAmbientes(p.id, n.id); salvar(); toast('Pavimento duplicado com os mesmos ambientes (sem respostas). A planta não é copiada.', 4000); re();
  });
  app.querySelectorAll('[data-pdiv]').forEach(b => b.onclick = () => {
    const i = +b.dataset.pdiv, p = V.pavs[i];
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="caixa"><h2>Dividir ${esc(pavNome(p))}</h2><p class="mini">A partir de qual andar começa a nova faixa? Ela nasce como cópia (mesmos ambientes, sem respostas); ajuste o que muda.</p><input class="txt-in" inputmode="numeric" value="${p.de + 1}"><div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">Dividir</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector('[data-r="0"]').onclick = () => d.remove();
    d.querySelector('[data-r="1"]').onclick = () => {
      const k = parseInt(d.querySelector('input').value, 10); d.remove();
      if (!(k > p.de && k <= p.ate)) return toast(`Escolha um andar entre ${p.de + 1} e ${p.ate}.`);
      const n = { ...p, id: db.uid(), de: k, rotulo: p.rotulo ? `${p.rotulo} (2)` : '', planta: null }; p.ate = k - 1;
      V.pavs.splice(i + 1, 0, n); copiarAmbientes(p.id, n.id); salvar(); re();
    };
  });
  app.querySelectorAll('[data-psobe]').forEach(b => b.onclick = () => { const i = +b.dataset.psobe; if (i > 0) { [V.pavs[i - 1], V.pavs[i]] = [V.pavs[i], V.pavs[i - 1]]; salvar(); re(); } });
  app.querySelectorAll('[data-prem]').forEach(b => b.onclick = () => {
    const p = V.pavs[+b.dataset.prem], ambs = V.ambientes.filter(a => a.pavId === p.id), ncs = V.ncs.filter(n => ambs.some(a => a.id === n.ambId));
    if (verificando(V) && ncs.some(n => !n.novaRev)) return toast(`${pavNome(p)} tem fichas do ${palavra(V)} anterior e precisa continuar na revisão.`, 6000);
    const tirar = () => { Des.retirar({ ambs, ncs, pav: p }, `${pavNome(p)} saiu do ${palavra(V)}.`); re(); };
    if (!ncs.length && !p.planta && ambs.every(Des.ambVazio)) return tirar();
    confirmar(`Remover ${pavNome(p)}?${ambs.length ? ` ${ambs.length > 1 ? 'Saem também os' : 'Sai também o'} ${plural(ambs.length, `${nomeAmbs()[0]} dele`, `${nomeAmbs()[1]} dele`)}${ncs.length ? `, ${plural(ncs.length, 'ficha', 'fichas')} e as fotos` : ''}.` : ''}`, 'Remover', tirar);
  });
  app.querySelectorAll('[data-am]').forEach(el => el.onchange = () => { A[el.dataset.am] = el.value.trim(); salvar(); re(); });
  const so = $('#amsort');
  if (so) so.onclick = () => {
    const n = Math.max(1, Math.min(tot, parseInt($('#amn').value, 10) || minimo));
    if (n < minimo) toast(`Atenção: abaixo da amostra mínima (${minimo}).`, 4000);
    A.unidades = sortearAmostra(lista(), n, andar); A.data = hojeLocal(); A.total = tot; A.minimo = minimo; salvar(); re();
  };
  app.querySelectorAll('[data-amb]').forEach(b => b.onclick = () => { const s = new Set(A.ambs || ambsPadrao()); s.has(b.dataset.amb) ? s.delete(b.dataset.amb) : s.add(b.dataset.amb); A.ambs = [...s]; salvar(); re(); });
  const ger = $('#amger');
  if (ger) ger.onclick = () => {
    const ja = new Set(V.pavs.filter(p => p.tipo === 'unidade').map(p => p.unidade));
    const novas = A.unidades.filter(u => !ja.has(u));
    if (!novas.length) return toast('As unidades sorteadas já estão na lista.');
    for (const u of novas) { const id = db.uid(); const [b, n] = u.includes('-') ? u.split('-') : ['', u]; V.pavs.push({ id, tipo: 'unidade', nome: `Unidade ${n}`, bloco: b, unidade: u }); gerarAmbientesUnidade(id, A.ambs || ambsPadrao()); }
    if (Tec.ehInv(V)) { V.invest.unTot ||= String(A.total || tot); V.invest.unVis ||= String(A.unidades.length); }
    salvar(); toast(`${plural(novas.length, 'unidade', 'unidades')} com ${plural((A.ambs || ambsPadrao()).length, 'ambiente', 'ambientes')}${novas.length > 1 ? ' cada' : ''}.`); re();
  };
}

// ---------- checklist ----------
const numBR = s => lerPos(s);
const f2 = x => x.toFixed(2).replace('.', ',');
const pdMinimo = a => ('ML'.includes(a.tipo) || /hall|circula|corredor|vest[ií]bulo|despensa|lavabo|banheiro|\bwc\b/i.test(a.nome) ? 2.3 : 2.5);
// Conferência de dimensões: medido × projeto (tolerância em %) e pé-direito × mínimo da norma
export function conferirDim(a, tolTxt) {
  const m = a.med || {}, tol = numBR(tolTxt) ?? 1;
  const l = numBR(m.l), c = numBR(m.c), lp = numBR(m.lp), cp = numBR(m.cp), pd = numBR(m.pd), min = pdMinimo(a);
  const dif = (x, p) => (x && p ? (x - p) / p * 100 : null);
  const dl = dif(l, lp), dc = dif(c, cp);
  const temDim = dl !== null || dc !== null;
  const foraDim = [dl, dc].some(d => d !== null && Math.abs(d) > tol + 1e-9);
  return { l, c, lp, cp, pd, min, tol, dl, dc, temDim, foraDim, foraPd: pd !== null && pd < min - 1e-9 };
}
function novaNC(a, itemId, extra = {}) {
  const it = acharItem(itemId) || {};
  const n = { id: db.uid(), ambId: a.id, itemId, titulo: ehPar(V) || ehLoc(V) ? '' : it.nc || 'Não conformidade', destaque: it.d || '', descricao: '', descManual: false,
    requisito: it.ref || '', medida: '', medida2: '', unidade: it.medida || '', local: '', fotos: [], croqui: null, criadoEm: new Date().toISOString(), ...extra };
  if (ehCaut()) { n.anom = it.an ?? ''; n.abertura = ''; n.destaque = ''; n.requisito = ''; n.unidade = it.medida || ''; }
  if (Tec.ehTec(V)) { Object.assign(n, { titulo: '', destaque: '', requisito: '', abertura: '', area: '', tec: Tec.tecVazio() }); if (it.mf?.length === 1) Tec.aplicarManif(n, it.mf[0], V); }
  if (comVisita(V)) { n.novaRev = true; n.rev = { s: '', obs: '', fotos: [] }; }
  if (pedeMudanca(V)) n.mud = { k: ehSaida(V) ? tipoInicial(a, itemId) : '', aut: '', doc: '', ...extra.mud };   // locação: o que mudou desde a entrada
  V.ncs.push(n);
  return n;
}
const SEMPRE_TEM = new Set(['piso', 'parede', 'dim', 'geral', 'cI-par', 'cI-piso', 'cG-edif', 'cG-via', 'cR-pav', 'lo-rev', 'lo-sin', 'lo-mob', 'lo-ger']);
function telaAmbiente(ambId) {
  const a = V.ambientes.find(x => x.id === ambId);
  if (!a) { location.hash = `#/v/${V.id}`; return; }
  const caut = ehCaut(), pre = prefixo(V), pac = a.tipo === 'P' ? pacote(a.pac) : null, pf = Tec.perfil(V), loc = ehLoc(V), S = ehSaida(V);   // S: saída, que compara com a entrada
  const grupos = gruposDoAmbiente(a, V);
  // na compra e na locação, o quadro elétrico (tipo k) ainda pode ser visto sem energia
  const semCond = g => !pedeForn(V) ? null : ((g.id === 'eletrica' || (/^(cp|lo)-ele$/.test(g.id) && a.tipo !== 'k')) && V.vistoria.energia === false) ? 'Sem energia'
    : (/^(hidro|cp-hid|cp-esg|lo-hid)$/.test(g.id) && V.vistoria.agua === false) ? 'Sem água' : (/^((cp|lo)-)?gas$/.test(g.id) && V.vistoria.gas === false) ? 'Sem gás' : null;
  const ROT = pf ? pf.rot : caut ? ROTULOS_CAUTELAR : { C: 'Conforme', NC: 'Não conforme', IN: 'Inexistente', NA: 'Não avaliado' };
  const nums = numerarNCs(V);

  const linha = item => {
    const r = a.itens[item.id] || {};
    const ncs = V.ncs.filter(n => n.ambId === a.id && n.itemId === item.id), rot = loc ? Loc.rotulosDe(V, a, item.id) : ROT;
    return `<div class="item ${r.s ? 'feito' : ''}" data-item="${item.id}">
      <div class="it-t"><span>${esc(item.o)}${item.d === 'seg' ? ' <b class="t mini">segurança</b>' : ''}</span>
        <button class="i" data-info="${item.id}" aria-label="Como testar">i</button></div>${S ? Loc.linhaEntrada(a, item.id) : ''}
      <div class="sts${pf ? ' peq' : ''}">
        ${['C', 'NC', 'IN', 'NA'].map(k => `<button class="st st-${k} ${r.s === k ? 'on' : ''}" data-s="${k}">${rot[k]}</button>`).join('')}
      </div>
      ${r.s === 'NA' ? `<button type="button" class="mot${!r.motivo || motivoContra(V, r.motivo) ? ' sem' : ''}" data-mot>${r.motivo ? `Motivo: <b>${esc(r.motivo)}</b>` : '<b class="t">Escolher o motivo</b>'}</button>` : ''}
      ${item.qtd && r.s && r.s !== 'IN' ? `<div class="qtd">Testadas: <input type="number" min="0" data-qn inputmode="numeric" aria-label="Quantidade testada" value="${r.qn ?? ''}"> de <input type="number" min="0" data-qt inputmode="numeric" aria-label="Quantidade total" value="${r.qt ?? ''}"></div>` : ''}
      ${ncs.length ? `<div class="nc-links">${ncs.map(n => `<a class="btn mini-btn" href="#/v/${V.id}/nc/${n.id}">Abrir ${nums[n.id]}${comVisita(V) && !n.novaRev ? ` · ${n.rev?.s ? nomeRes(V, n.rev.s).toLowerCase() : 'verificar'}` : ''} ›</a>`).join('')}<button class="btn link" data-outra="${item.id}">+ outra ${pf ? pf.outra : caut ? 'anomalia' : 'NC'} neste item</button></div>` : ''}
    </div>`;
  };
  // "não existe" só aparece no que um ambiente pode mesmo não ter: piso e parede, todos têm
  const rotSem = g => (SEMPRE_TEM.has(g.id) || !g.itens.some(i => !a.itens[i.id]?.s) || (S && g.itens.some(i => conhecido(a, i.id))) ? '' : `<button class="btn link org" data-gin="${g.id}" aria-label="Marcar ${esc(g.nome)} como ${esc(ROT.IN).toLowerCase()}">${pf && pf === Tec.PERFIL.patologia ? 'Não se aplica' : 'Não existe aqui'}</button>`);
  const gerais = a.tipo !== 'G' && !pac ? fotosGerais(a) : null, conf = V.opcionais.areas && COM_MEDIDA.includes(a.tipo) && !caut, prg = progressoAmbiente(a, V), ordem = ambientesOrdenados(V), prox = ordem[ordem.indexOf(a) + 1];
  app.innerHTML = `${topo(`${a.sigla} · ${a.nome}`, `#/v/${V.id}`)}
  <main class="pad">
    ${pavDe(V, a) ? `<p class="mini t">${esc(pavNome(pavDe(V, a)))}</p>` : ''}
    ${pac ? `<div class="aviso">${esc(pac.info)}</div>` : ''}
    ${gerais ? S ? Loc.fotosDaSaida(a) : `<div class="fotogeral">${gerais.length ? `<div class="fg-t"><b>${gerais.length > 1 ? `Fotos gerais <small>${gerais.length}</small>` : 'Foto geral'}</b><a class="btn link" href="#/v/${V.id}/a/${a.id}/gerais">Legendas e marcas ›</a></div>
      <div class="tira gerais">${gerais.map((f, i) => `<a href="#/v/${V.id}/a/${a.id}/gerais"><img data-foto="${fotoLaudo(f)}" alt="Foto geral ${i + 1}">${f.leg ? `<span>${esc(f.leg)}</span>` : ''}${linhaFoto(f)}</a>`).join('')}</div>` : faltaFoto(a) ? '' : '<div class="semfoto">Sem foto geral</div>'}
      ${faltaFoto(a)}
      <div class="linha2"><label class="btn sec">${gerais.length ? 'Tirar outra' : faltaFoto(a) ? 'Tirar foto' : `Foto geral do ${nomeAmbs()[0]}`}<input type="file" accept="image/*" capture="environment" id="fgin" hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="fggal" hidden></label></div></div>` : ''}
    ${pac ? '' : `<div class="linha2 nome-amb"><label class="fld">Nome do ${pf ? 'local' : 'ambiente'}${umaLinha(a.nome, 'id="enome"')}</label><label class="fld">Sigla (croqui)<input id="esigla" value="${esc(a.sigla)}" maxlength="10"></label></div>
    ${a.tipo !== 'G' && (V.pavs.length || !(S && a.antes)) ? `<details class="cfg"><summary>${S && a.antes ? 'Pavimento' : V.pavs.length ? `Pavimento e remover ${pf ? 'local' : 'ambiente'}` : `Remover ${pf ? 'local' : 'ambiente'}`}</summary><div class="form">
      ${V.pavs.length ? `<label class="fld">Pavimento<select id="epav"><option value="">Sem pavimento</option>${V.pavs.map(p => `<option value="${p.id}" ${a.pavId === p.id ? 'selected' : ''}>${esc(pavNome(p))}</option>`).join('')}</select></label>` : ''}
      ${S && a.antes ? '' : '<button class="btn perigo" id="delamb">Remover do laudo</button>'}
    </div></details>` : ''}`}
    ${conf ? `<div class="bloco med-amb"><span class="rot">Medidas do ambiente (m) ${btnI('medAmb')}</span>
      ${trena.barra()}
      <div class="linha3"><label class="fld">Largura<input data-med="l" value="${esc(a.med?.l || '')}" inputmode="decimal"></label><label class="fld">Comprimento<input data-med="c" value="${esc(a.med?.c || '')}" inputmode="decimal"></label><label class="fld">Pé-direito<input data-med="pd" value="${esc(a.med?.pd || '')}" inputmode="decimal"></label></div>
      <div class="linha3"><label class="fld">Largura no projeto<input data-med="lp" value="${esc(a.med?.lp || '')}" inputmode="decimal"></label><label class="fld">Comprimento no projeto<input data-med="cp" value="${esc(a.med?.cp || '')}" inputmode="decimal"></label><span></span></div>
      <div id="medex"></div><p class="mini" id="medar"></p><div id="medconf"></div></div>` : ''}
    ${loc ? Loc.blocoLocal(a) : ''}
    <p class="mini como-marcar">Como marcar cada item ${btnI(pf ? pf.status : caut ? 'statusCaut' : 'status')}</p>
    ${grupos.map(g => {
      const cond = semCond(g);
      return `<section class="grupo" data-g="${g.id}"><h2>${esc(g.nome)}${rotSem(g)}</h2>
        ${cond ? `<div class="aviso">${cond} na vistoria. <button class="btn mini-btn" data-gna="${g.id}" data-motivo="${cond}">Marcar grupo como ${esc(ROT.NA).toLowerCase()}</button></div>` : ''}
        ${g.id === 'dim' ? '<p class="mini">Preenchidos pela conferência das medidas acima; ajuste se precisar.</p>' : ''}
        ${g.itens.map(linha).join('')}
        ${g.itens.some(i => !a.itens[i.id]?.s && (!S || conhecido(a, i.id))) ? `<div class="g-bts"><button class="btn link" data-gc="${g.id}">Marcar restantes deste grupo como ${pf ? pf.restantes : caut ? 'sem anomalia' : 'conforme'}</button></div>` : ''}</section>`;
    }).join('')}
    <div class="fim-amb"><p>${prg.feitos < prg.total ? `Faltam ${plural(prg.total - prg.feitos, 'item', 'itens')} ${pf ? 'neste local' : 'aqui'}.` : `<b class="ok">✓ Tudo respondido ${pf ? 'neste local' : 'aqui'}.</b>`}</p>
      ${prg.feitos < prg.total ? '<button class="btn sec" id="falta2">Ver o que falta</button>' : ''}
      ${prox ? `<a class="btn prim grande" href="#/v/${V.id}/a/${prox.id}">Próximo: ${esc(prox.nome)} ›</a>` : V.emitidoEm && !voltou(V) ? `<a class="btn prim grande" href="#/v/${V.id}/pend">Conferir para emitir ›</a>` : `<a class="btn prim grande" href="#/v/${V.id}/sair">Antes de sair do local ›</a>`}
      <a class="btn sec" href="#/v/${V.id}">Voltar à lista</a></div>
  </main>`;
  const proxFalta = () => irAoProximo(app.querySelectorAll('.item:not(.feito)'), x => x.dataset.item);
  if ($('#falta2')) $('#falta2').onclick = proxFalta;
  indice([...(conf ? [{ el: $('.med-amb'), t: 'Medidas', ok: !!(a.med?.l && a.med?.c && a.med?.pd) }] : []), ...grupos.map(g => { const f = g.itens.filter(i => a.itens[i.id]?.s).length; return { el: app.querySelector(`section[data-g="${g.id}"]`), t: g.nome, n: `${f}/${g.itens.length}`, ok: f === g.itens.length }; })],
    prg.feitos < prg.total ? { t: `Faltam ${prg.total - prg.feitos}`, f: proxFalta } : { t: 'Completo', ok: true });

  // a medida da trena vai para o campo tocado; sem campo tocado, para o primeiro vazio (largura, comprimento, pé-direito)
  const alvoTrena = inp => trena.receberEm(v => {
    const cs = [...app.querySelectorAll('[data-med="l"],[data-med="c"],[data-med="pd"]')], c = inp && document.body.contains(inp) ? inp : cs.find(x => !x.value); if (!c) return;
    c.value = f2(v); c.oninput(); if (navigator.vibrate) navigator.vibrate(60); toast(`Medida recebida: ${c.value} m`);
    const nx = cs[cs.indexOf(c) + 1]; if (cs.includes(c) && nx && !nx.value) { inp = nx; if (document.activeElement === c) nx.focus(); }
  });
  if (conf) alvoTrena(null);
  // Partes extras (ambiente em L ou irregular): cada parte é um retângulo somado à área
  const extrasArea = () => (a.med?.extra || []).reduce((s, p) => { const l = numBR(p.l), c = numBR(p.c); return s + (l && c ? l * c : 0); }, 0);
  const desenhaExtras = () => {
    const box = $('#medex'); if (!box) return;
    box.innerHTML = `${(a.med?.extra || []).map((p, j) => `<div class="linha3 ex-linha"><label class="fld">Parte ${j + 2}: largura<input data-ex="${j}" data-k="l" value="${esc(p.l || '')}" inputmode="decimal"></label><label class="fld">Comprimento<input data-ex="${j}" data-k="c" value="${esc(p.c || '')}" inputmode="decimal"></label><button class="btn link" data-rex="${j}">Remover</button></div>`).join('')}
      <button class="btn link" id="aex">+ parte (ambiente em L ou irregular)</button>`;
    box.querySelectorAll('[data-ex]').forEach(inp => {
      inp.oninput = () => { a.med.extra[inp.dataset.ex][inp.dataset.k] = inp.value.trim(); salvar(); medAr(); };
      inp.onfocus = () => alvoTrena(inp);
    });
    box.querySelectorAll('[data-rex]').forEach(b => b.onclick = () => { a.med.extra.splice(+b.dataset.rex, 1); salvar(); desenhaExtras(); medAr(); });
    $('#aex').onclick = () => { a.med = { ...a.med, extra: [...(a.med?.extra || []), { l: '', c: '' }] }; salvar(); desenhaExtras(); };
  };
  const medAr = () => {
    const p = $('#medar'); if (!p) return;
    const k = conferirDim(a, V.opcionais.tolDim);
    p.textContent = a.med?.ar ? `Área pelo croqui: ${a.med.ar} m²${k.l && k.c ? ` (largura × comprimento: ${f2(k.l * k.c + extrasArea())} m²)` : ""}` : k.l && k.c ? `Área: ${f2(k.l * k.c + extrasArea())} m²` : (trena.conectada() ? 'Trena conectada: toque num campo e meça.' : 'Toque num campo e meça com a trena, ou digite.');
    const box = $('#medconf'), msgs = [];
    const pct = d => `${d > 0 ? '+' : ''}${d.toFixed(1).replace('.', ',')}%`;
    if (k.dl !== null) msgs.push(`Largura ${f2(k.l)} × projeto ${f2(k.lp)}: ${pct(k.dl)}`);
    if (k.dc !== null) msgs.push(`Comprimento ${f2(k.c)} × projeto ${f2(k.cp)}: ${pct(k.dc)}`);
    if (k.pd) msgs.push(`Pé-direito ${f2(k.pd)} × mínimo ${f2(k.min)} m`);
    const temNC = id => V.ncs.some(n => n.ambId === a.id && n.itemId === id);
    // status automático quando está dentro do critério e ainda não foi respondido
    let mudou = false;
    if (k.temDim && !k.foraDim && !a.itens['dim-medidas']?.s) { a.itens['dim-medidas'] = { s: 'C' }; mudou = true; }
    if (k.pd && !k.foraPd && !a.itens['dim-pd']?.s) { a.itens['dim-pd'] = { s: 'C' }; mudou = true; }
    if (mudou) { salvar(); document.querySelectorAll('[data-item="dim-medidas"] .st-C, [data-item="dim-pd"] .st-C').forEach(b => { const it = b.closest('.item').dataset.item; b.classList.toggle('on', a.itens[it]?.s === 'C'); }); }
    box.innerHTML = msgs.length ? `<p class="mini">${msgs.map(esc).join(' · ')} (tolerância ±${String(k.tol).replace('.', ',')}%)</p>
      ${k.foraDim && !temNC('dim-medidas') ? '<div class="aviso">Dimensão fora da tolerância do projeto. <button class="btn mini-btn" id="ncdim">Registrar NC de dimensão</button></div>' : ''}
      ${k.foraPd && !temNC('dim-pd') ? '<div class="aviso">Pé-direito abaixo do mínimo da norma. <button class="btn mini-btn" id="ncpd">Registrar NC de pé-direito</button></div>' : ''}` : '';
    const cria = (itemId, extra) => { a.itens[itemId] = { s: 'NC' }; const n = novaNC(a, itemId, extra); salvar(); location.hash = `#/v/${V.id}/nc/${n.id}`; };
    const bd = $('#ncdim'); if (bd) bd.onclick = () => cria('dim-medidas', { medida: [k.l && f2(k.l), k.c && f2(k.c)].filter(Boolean).join(' × '), unidade: 'm', requisito: `Projeto arquitetônico: ${[k.lp && f2(k.lp), k.cp && f2(k.cp)].filter(Boolean).join(' × ')} m; tolerância adotada de ±${String(k.tol).replace('.', ',')}%` });
    const bp = $('#ncpd'); if (bp) bp.onclick = () => cria('dim-pd', { medida: f2(k.pd), unidade: 'm' });
  };
  app.querySelectorAll('[data-med]').forEach(inp => {
    inp.onchange = inp.oninput = () => { a.med = { ...a.med, [inp.dataset.med]: inp.value.trim() }; salvar(); medAr(); };
    inp.onfocus = () => alvoTrena(inp);
  });
  desenhaExtras(); medAr();
  if (gerais) {
    app.querySelectorAll('.gerais [data-foto]').forEach(i => urlFoto(i.dataset.foto).then(u => { i.src = u; }));
    const por = (e, cam) => receberFotos(e.target.files, acharGerais(ambId), () => redesenhaAmb(ambId), 2000, cam);
    $('#fgin').onchange = e => por(e, true); $('#fggal').onchange = e => por(e, false); ligarFalta(a, () => redesenhaAmb(ambId));
  }
  const en = $('#enome'); if (en) en.oninput = e => { a.nome = e.target.value; salvar(); };
  const es = $('#esigla'); if (es) es.oninput = e => { a.sigla = e.target.value; salvar(); };
  const ep = $('#epav'); if (ep) ep.onchange = () => { a.pavId = ep.value || undefined; salvar(); telaAmbiente(ambId); };
  const del = $('#delamb');
  if (del) del.onclick = () => removerAmbiente(a, () => { location.hash = `#/v/${V.id}`; });
  if (loc) Loc.ligarLocal(a, () => redesenhaAmb(ambId));

  app.querySelectorAll('[data-info]').forEach(b => b.onclick = () => {
    if (pf) return modal(Tec.ajudaItem(acharItem(b.dataset.info)), [{ t: 'Fechar', prim: true, f: () => {} }]);
    const it = acharItem(b.dataset.info), como = V.lista === 2 || caut ? { ...COMO_TESTAR, ...COMO_MAIS } : { ...COMO_MAIS, ...COMO_TESTAR }, ct = como[it.id] || como[it.como];   // na lista antiga, os itens juntos mantêm o texto antigo
    modal(`<h2>${esc(it.o)}</h2>
      ${OQUE[it.id] ? `<p><b>O que é:</b> ${esc(OQUE[it.id])}</p>` : ''}
      <p class="mini"><b>${caut ? 'Como verificar' : 'O que usar'}:</b> ${esc(it.c)}</p>
      ${ct ? `<p><b>Passo a passo</b></p><ol class="passos">${ct.p.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <p><b>${caut ? 'Quando marcar "Com anomalia"' : 'Quando é não conforme'}:</b> ${esc(ct.nc)}</p>${ct.obs ? `<p class="aviso">${esc(ct.obs)}</p>` : ''}` : ''}
      ${it.ref ? `<p><b>Critério de referência:</b> ${esc(it.ref)}</p>` : ''}
      ${caut ? `<p class="mini">Na cautelar não se julga conformidade: registra-se o estado encontrado. Marque <b>Com anomalia</b> para abrir a ficha com foto, abertura e extensão.</p>` : `<p class="mini"><b>Título sugerido da NC:</b> ${esc(it.nc)}</p>`}`, [{ t: 'Fechar', prim: true, f: () => {} }]);
  });
  app.querySelectorAll('.item').forEach(div => {
    const id = div.dataset.item;
    div.querySelectorAll('[data-s]').forEach(b => b.onclick = () => marcar(a, id, b.dataset.s));
    const mot = div.querySelector('[data-mot]');
    if (mot) mot.onclick = () => pedirMotivo(acharItem(id)?.o, a.itens[id].motivo, m => { a.itens[id].motivo = m; salvar(); redesenhaAmb(ambId); });
    const qn = div.querySelector('[data-qn]'), qt = div.querySelector('[data-qt]');
    if (qn) qn.oninput = () => { a.itens[id].qn = qn.value; salvar(); };
    if (qt) qt.oninput = () => { a.itens[id].qt = qt.value; salvar(); };
    const ou = div.querySelector('[data-outra]');
    if (ou) ou.onclick = () => { const n = novaNC(a, id); salvar(); location.hash = `#/v/${V.id}/nc/${n.id}`; };
  });
  app.querySelectorAll('[data-gc]').forEach(b => b.onclick = () => {
    const g = grupos.find(x => x.id === b.dataset.gc);
    if (S) return Loc.marcarGrupo(a, g.itens, 'n', { nome: g.nome, redesenhar: () => redesenhaAmb(ambId) });
    const rest = g.itens.filter(i => !a.itens[i.id]?.s);
    if (!rest.length) return toast('Nenhum item restante.');
    const des = desfazerGrupo(ambId, rest, 'C'); rest.forEach(i => { a.itens[i.id] = { s: 'C' }; });
    salvar(); redesenhaAmb(ambId); des(`${g.nome}: ${plural(rest.length, 'item marcado', 'itens marcados')} como ${pf ? pf.restantes : caut ? 'sem anomalia' : 'conforme'}`);
  });
  app.querySelectorAll('[data-gin]').forEach(b => b.onclick = () => {
    const g = grupos.find(x => x.id === b.dataset.gin), rest = g.itens.filter(i => !a.itens[i.id]?.s), des = desfazerGrupo(ambId, rest, 'IN'); rest.forEach(i => { a.itens[i.id] = { s: 'IN' }; });
    salvar(); redesenhaAmb(ambId); des(`${g.nome}: marcado como ${ROT.IN.toLowerCase()}`);
  });
  app.querySelectorAll('[data-gna]').forEach(b => b.onclick = () => {
    if (S) return Loc.marcarGrupo(a, grupos.find(x => x.id === b.dataset.gna).itens, 'x', { motivo: b.dataset.motivo, redesenhar: () => redesenhaAmb(ambId) });
    const g = grupos.find(x => x.id === b.dataset.gna), rest = g.itens.filter(i => !a.itens[i.id]?.s), des = desfazerGrupo(ambId, rest, 'NA');
    rest.forEach(i => a.itens[i.id] = { s: 'NA', motivo: b.dataset.motivo });
    salvar(); redesenhaAmb(ambId); des(plural(rest.length, 'item marcado como não avaliado', 'itens marcados como não avaliados'));
  });
}
// marcação em grupo: aviso com "Desfazer", que só volta os itens que ninguém mudou depois
function desfazerGrupo(ambId, itens, s) {
  const id0 = V.id, antes = itens.map(i => [i.id, V.ambientes.find(x => x.id === ambId).itens[i.id]]);
  return txt => { const volta = soAqui(() => redesenhaAmb(ambId)); toast(`${txt}.`, 8000, { t: 'Desfazer', f: async () => { await noTrabalho(id0, v => { const x = v.ambientes.find(y => y.id === ambId); if (!x) return false; antes.forEach(([k, o]) => { if (x.itens[k]?.s === s) { if (o) x.itens[k] = o; else delete x.itens[k]; } }); }); volta(); } }); };
}

const redesenhaAmb = id => { const y = scrollY; telaAmbiente(id); scrollTo(0, y); };
// O motivo de não avaliar sai no laudo: quem está no local escolhe na hora. O app não escreve um motivo sozinho
const motivosNA = () => Tec.perfil(V)?.motivos || (ehCaut() ? ['Sem acesso', 'Mobiliário ou objetos impedem', 'Não autorizado pelo ocupante', 'Exige ensaio específico', 'Outro'] : MOTIVOS_NA);
function pedirMotivo(item, atual, f) {
  const todos = motivosNA(), l = todos.filter(x => x !== 'Outro' && !motivoContra(V, x)), livre = atual && !todos.includes(atual) ? atual : '';   // com água em Dados, "Sem água" não aparece
  const m = modal(`<h2>Por que ${Tec.ehInsp(V) ? 'não foi inspecionado' : ehCaut() || Tec.ehInv(V) || Tec.ehCompra(V) || ehLoc(V) ? 'não foi verificado' : 'não foi avaliado'}?</h2>${item ? `<p class="mini">${esc(item)}</p>` : ''}
    <div class="opcoes mots">${l.map((x, i) => `<button class="btn ${x === atual ? 'prim' : 'sec'}" data-mv="${i}">${esc(x)}</button>`).join('')}</div>
    <label class="fld">Outro motivo<input id="motx" value="${esc(livre)}" placeholder="ex.: chuva no dia da vistoria" maxlength="80"></label>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Usar o motivo escrito', prim: true, f: () => { const x = m.querySelector('#motx').value.trim(); if (x) f(x); else toast('Escolha um motivo da lista ou escreva outro.'); } }]);
  m.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { m.remove(); f(l[+b.dataset.mv]); });
  const us = m.querySelector('.mbot .prim'), cx = m.querySelector('#motx'), ver = () => { us.hidden = !cx.value.trim(); }; cx.oninput = ver; ver();
  cx.onkeydown = e => { if (e.key === 'Enter' && cx.value.trim()) us.click(); };
}
function marcar(a, itemId, s, mot = '') {
  if (ehSaida(V)) return Loc.marcarSaida(a, itemId, s, { pedirMotivo, redesenhar: () => redesenhaAmb(a.id) });   // a resposta compara com a entrada
  const atual = a.itens[itemId]?.s;
  const ncs = V.ncs.filter(n => n.ambId === a.id && n.itemId === itemId);
  const aplicar = () => {
    a.itens[itemId] = { ...(a.itens[itemId] || {}), s };
    if (s === 'NA') a.itens[itemId].motivo = mot; else delete a.itens[itemId].motivo;
    if (s === 'NC' && !V.ncs.some(n => n.ambId === a.id && n.itemId === itemId)) {
      const novo = novaNC(a, itemId); salvar();
      location.hash = `#/v/${V.id}/nc/${novo.id}`;
      return;
    }
    salvar(); telaAmbiente(a.id);
  };
  const doAnt = verificando(V) && ncs.filter(n => !n.novaRev);
  if (atual === 'NC' && s !== 'NC' && doAnt.length) return modal(`<p>Este item tem ficha do ${palavra(V)} anterior, que não sai da revisão. Marque nela o resultado: ${esc(['c', 'x'].map(k => nomeRes(V, k).toLowerCase()).join(', '))} ou outro.</p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Abrir a ficha', prim: true, f: () => { location.hash = `#/v/${V.id}/nc/${doAnt[0].id}`; } }]);
  // primeiro o motivo, porque dá para desistir dele; só depois a troca, que pode excluir fichas
  if (s === 'NA' && !mot) return pedirMotivo(acharItem(itemId)?.o, atual === 'NA' ? a.itens[itemId].motivo : '', m => marcar(a, itemId, s, m));
  if (atual === 'NC' && s !== 'NC' && ncs.length) {
    const trocar = () => { const r = a.itens[itemId]; Des.retirar({ ncs, resp: [[a, itemId]] }, `${ncs.length > 1 ? 'As fichas deste item saíram' : 'A ficha deste item saiu'} do ${palavra(V)}.`); a.itens[itemId] = { ...r }; aplicar(); };
    if (ncs.every(Des.fichaVazia)) return trocar();
    return confirmar(`Este item tem ${ncs.length > 1 ? `${ncs.length} fichas` : 'uma ficha'}. Trocar a resposta tira ${ncs.length > 1 ? 'as fichas' : 'a ficha'} do ${palavra(V)}, com as fotos. Continuar?`, 'Trocar', trocar);
  }
  aplicar();
}

// Descrição automática: título + ambiente + local (até a pessoa editar à mão). Na cautelar: tipo, abertura e extensão.
export function descricaoAuto(n, a) {
  if (Tec.ehTec(V)) return Tec.descricaoTec(n, a);
  if (ehLoc(V)) return descricaoLoc(n, a);
  const onde = a.tipo === 'G' || a.tipo === 'P' ? '' : ` ${ehVia() ? 'no' : 'no ambiente'} ${a.nome}`;
  if (ehCaut()) {
    const an = acharAnom(V.cautelar.objeto, n.anom);
    const t = (an ? an.t : n.titulo || 'anomalia').toLowerCase();
    const ab = numBR(n.abertura), ex = n.medida2;
    return `Constatou-se ${t}${onde}${n.local ? `, ${n.local}` : ''}${ab ? `, com abertura de ${String(n.abertura).replace('.', ',')} mm` : ''}${ex ? `${ab ? ' e' : ', com'} extensão aproximada de ${String(ex).replace('.', ',')} m` : ''}.`;
  }
  const t = n.titulo ? n.titulo.charAt(0).toLowerCase() + n.titulo.slice(1) : '…';
  return `Constatou-se ${t}${onde}${n.local ? `, ${n.local}` : ''}.`.replace('….', '…');
}
// ---------- ficha da NC (na cautelar, ficha da anomalia) ----------
function telaNC(ncId) {
  const n = V.ncs.find(x => x.id === ncId);
  if (!n) { location.hash = `#/v/${V.id}`; return; }
  const a = V.ambientes.find(x => x.id === n.ambId);
  const it = acharItem(n.itemId) || {};
  const num = numerarNCs(V)[n.id];
  const caut = ehCaut(), tecn = Tec.ehTec(V), par = ehPar(V), loc = ehLoc(V), volta = par ? Par.voltaFicha(V) : `#/v/${V.id}/a/${a.id}`;
  const un = n.unidade || it.medida || '';
  const temMedida = !!(it.medida || n.medida || n.mostrarMedida);
  const pl = plantaDoAmb(V, a);
  const rev = verificando(V) && !n.novaRev;   // ficha do laudo anterior: o que se faz agora é a verificação
  const fixa = rev && ehSaida(V);   // ficha da entrada, vista na saída: o que foi entregue não muda, só se compara
  if (!n.descManual) n.descricao = descricaoAuto(n, a);
  const ANS = caut ? anomalias(V.cautelar.objeto) : [];
  const an = caut ? acharAnom(V.cautelar.objeto, n.anom) : null, opRev = { it, sempre: an?.fis ? ['abertura', 'medida2'] : [], depois: () => { if (!fixa) return; Loc.depoisDoResultado(n); salvar(); if (!!$('[data-alvo="mudanca"]') !== Loc.pedeTipo(n)) { const y = scrollY; telaNC(ncId); scrollTo(0, y); } } };   // "Piorou" pergunta por quê na mesma hora
  const cls = caut && an && an.fis ? classeFissura(n.abertura) : null;
  const botTrena = () => trena.barra(), nMod = (cfg.ler().modelos || []).filter(x => x.itemId === n.itemId).length;

  // a foto é o primeiro gesto em campo: fica no topo. Na revistoria, as de agora têm lugar próprio, e as daqui são as do laudo anterior
  const btFotos = `<div class="linha2">
      <label class="btn ${rev ? 'sec' : 'prim'}">Tirar foto<input type="file" accept="image/*" capture="environment" id="cam" hidden></label>
      <label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="gal" hidden></label>
    </div>`;
  const blFotos = `<h2 class="ft-topo">Fotos <small>${n.fotos.length}</small> ${btnI('fotos')}</h2>
    ${n.fotos.length ? `<div class="fotos">${n.fotos.map((f, i) => figFoto(f, i, 'Legenda (opcional)', `Foto ${i + 1}`)).join('')}</div>${botaoArrumar(CTX, `nc-${n.id}`, n.fotos.length)}` : ''}
    ${rev ? `<details class="cfg"><summary>Acrescentar foto da vistoria anterior</summary><div class="form">${btFotos}</div></details>` : btFotos}`;

  app.innerHTML = `${topo(par ? num : `${num} · ${a.sigla}`, volta)}
  <main class="pad form">
    ${par ? '' : `<p class="mini">${esc(nomeAmb(V, a))} · ${esc(it.grupo || '')}${n.novaRev ? ` · <b class="t">nova, constatada na ${ehSaida(V) ? 'saída' : esc(V.revistoria?.rev || V.revisao)}</b>` : ''}</p>`}
    ${rev ? `${Rev.blocoFicha(CTX, n, opRev)}${fixa ? Loc.blocoMudanca(n) : ''}${Ia.botaoFicha(V, n)}<h2>Como estava${fixa ? ' na entrada' : ''}</h2>` : ''}
    ${fixa ? Loc.comoEstava(n) : `${blFotos}
    ${caut ? `<label class="fld"><span class="rot">Tipo de anomalia ${btnI('anom')}</span><select id="anom">${ANS.map(x => `<option value="${x.k}" ${String(x.k) === String(n.anom) ? 'selected' : ''}>${esc(String(x.k))} · ${esc(x.t)}${x.d ? ` (${esc(x.d)})` : ''}</option>`).join('')}</select></label>` : ''}
    ${nMod ? `<button class="btn sec" id="usamod">★ Usar um dos meus modelos <small>(${nMod})</small></button>` : ''}
    ${tecn ? Tec.fichaAntes(n, it) : loc ? Loc.titulosProntos(n, it) : ''}
    <label class="fld"><span class="rot">Título ${btnI(par ? 'tituloPar' : tecn ? 'tituloTec' : loc ? 'tituloLoc' : 'titulo')}</span>${umaLinha(n.titulo, `data-n="titulo"${par ? ' placeholder="ex.: Mancha de umidade no teto"' : ''}`)}</label>
    <label class="fld"><span class="rot">Local exato ${btnI(par ? 'localPar' : 'local')}</span>${umaLinha(n.local, `data-n="local" placeholder="${par ? 'ex.: banheiro da suíte, teto, sobre o box' : caut ? 'ex.: parede da janela, canto superior esquerdo' : Tec.ehInsp(V) ? 'ex.: pilar da vaga 12, a 0,40 m do piso' : tecn ? 'ex.: teto, junto à parede do banheiro' : loc ? 'ex.: parede da janela, a 1 m do piso' : 'ex.: junto ao ralo do box'}"`)}</label>
    ${tecn ? Tec.fichaMedidas(n, it) : loc ? Loc.blocoMudanca(n) : ''}
    ${caut ? `<div class="bloco"><span class="rot"><span>Abertura e extensão<br><small>abertura com o fissurômetro; extensão com a trena</small></span></span>
      <div class="linha2"><label class="fld">Abertura (mm)<input data-n="abertura" id="abert" value="${esc(n.abertura || '')}" inputmode="decimal"></label><label class="fld">Extensão (m)<input data-n="medida2" data-trena id="ext" value="${esc(n.medida2 || '')}" inputmode="decimal"></label></div>
      <p class="mini" id="clsmsg">${cls ? `Classe pela abertura: <b>${esc(cls.t)}</b> (${esc(cls.d)})` : an?.fis ? 'Informe a abertura para classificar (fissura, trinca, rachadura, fenda ou brecha).' : ''}</p>
      ${it.medida ? `<label class="fld">${esc(it.mlabel || 'Valor medido')} (${esc(un)})<input data-n="medida" id="medida" ${un === 'mm' || un === '%' ? '' : 'data-trena'} value="${esc(n.medida)}" inputmode="decimal"></label>` : ''}
      ${botTrena('Medir a extensão com a trena')}</div>` : ''}
    <label class="fld"><span class="rot">Descrição no ${palavra(V)} ${btnI(par ? 'descPar' : 'descricao')}</span><textarea data-n="descricao" rows="3">${esc(n.descricao)}</textarea></label>
    ${n.descManual ? '<button class="btn link" id="refaz">Refazer a descrição automática</button>' : ''}
    ${rev ? '' : Ia.botaoFicha(V, n)}
    ${caut || tecn ? '' : `${loc ? '' : `<label class="fld"><span class="rot">${par ? 'Norma, projeto ou documento comparado (se houver)' : `Requisito de referência (norma ou memorial) ${btnI('requisito')}`}</span><textarea data-n="requisito" rows="2" placeholder="${par ? 'ex.: projeto de impermeabilização, folha 3' : 'ex.: ABNT NBR 13753, item 4.4.3; memorial descritivo, item 5.2'}">${esc(n.requisito)}</textarea></label>`}
    ${temMedida ? `<div class="bloco"><span class="rot"><span>${esc(it.mlabel || 'Valor medido')}${it.instr ? `<br><small>com ${esc(instrumento(it, cfg.ler().equipamentos) || it.instr)}</small>` : ''}</span> ${btnI('medida')}</span>
      <div class="linha2"><input data-n="medida" id="medida" ${un === 'mm' || un === '%' ? '' : 'data-trena'} value="${esc(n.medida)}" inputmode="decimal" placeholder="valor" aria-label="Valor medido"><input data-n="unidade" list="uns" value="${esc(un)}" placeholder="unidade" aria-label="Unidade da medida"><datalist id="uns">${['m', 'cm', 'mm', 'm²', '%', '°'].map(u => `<option value="${u}">`).join('')}</datalist></div>
      ${it.extra ? `<label class="fld">${esc(it.extra)}<input data-n="medida2" data-trena value="${esc(n.medida2)}" inputmode="decimal"></label>` : ''}
      ${(un !== 'mm' && un !== '%') || it.extra ? botTrena('Medir com a trena') : ''}
    </div>` : '<button class="btn link" id="addmed">+ Registrar uma medida</button>'}
    ${par ? '' : `<div class="fld"><span class="rot">Destaque ${btnI('destaque')}</span>
      <div class="sts tres">${[['', 'Nenhum'], ['uso', 'USO'], ['seg', 'SEGURANÇA']].map(([k, t]) => `<button class="st ${n.destaque === k ? 'on' : ''}" data-d="${k}">${t}</button>`).join('')}</div>
    </div>`}`}
    ${V.opcionais.croqui ? `<div class="bloco"><span class="rot">Local no croqui ${btnI('croqui')}</span>
      ${pl ? `<button class="btn sec" id="marcar">${n.croqui ? 'Mudar o local na planta' : 'Marcar na planta'}</button>${n.croqui ? '<p class="mini">Local marcado ✓</p>' : ''}`
        : `<a class="btn sec" href="#/v/${V.id}/planta${pavDe(V, a) ? `/${pavDe(V, a).id}` : ''}">Enviar a planta primeiro</a>`}</div>` : ''}
    ${n.fotos.length > 1 ? chipsLay(n.lay) : ''}
    ${tecn ? Tec.fichaDepois(n) : ''}`}

    ${par || fixa ? '' : `<div class="linha2 rep-mod"><span class="com-i"><button class="btn sec" id="repete">Repetir em outro lugar</button>${btnI('repetir')}</span><span class="com-i"><button class="btn sec" id="guardam">★ Guardar como modelo</button>${btnI('modelos')}</span></div>`}
    <button class="btn sec" id="previa">Ver a prévia desta ficha no ${palavra(V)}</button>
    <a class="btn prim grande" id="concluir" href="${volta}">Concluir ficha ›</a>
    ${rev ? '' : '<button class="btn link" id="xnc">Excluir esta ficha</button>'}
  </main>`;

  const desc = app.querySelector('[data-n="descricao"]');
  const refazDesc = () => { if (!n.descManual) { n.descricao = descricaoAuto(n, a); if (desc) desc.value = n.descricao; } };
  app.querySelectorAll('[data-n]').forEach(el => el.oninput = () => {
    n[el.dataset.n] = el.value;
    if (el === desc) n.descManual = true;
    else if (el.dataset.n === 'titulo') n.titManual = true;
    if (['titulo', 'local', 'abertura', 'medida2'].includes(el.dataset.n) || (loc && ['medida', 'unidade'].includes(el.dataset.n))) refazDesc();
    if (el.dataset.n === 'abertura' && an?.fis) {
      const c = classeFissura(n.abertura), msg = $('#clsmsg');
      if (c && String(c.k) !== String(n.anom)) { n.anom = c.k; $('#anom').value = c.k; if (!n.titManual) { n.titulo = tituloAnom(c, it); app.querySelector('[data-n="titulo"]').value = n.titulo; } refazDesc(); }
      msg.innerHTML = c ? `Classe pela abertura: <b>${esc(c.t)}</b> (${esc(c.d)})` : '';
    }
    salvar();
  });
  if (tecn) Tec.ligarFicha(n, it, () => telaNC(ncId), refazDesc);
  if (loc) Loc.ligarFicha(n, () => { const y = scrollY; telaNC(ncId); scrollTo(0, y); }, refazDesc);
  const sa = $('#anom');
  if (sa) sa.onchange = () => { n.anom = sa.value; const x = acharAnom(V.cautelar.objeto, n.anom); if (!n.titManual && x) n.titulo = tituloAnom(x, it); salvar(); telaNC(ncId); };
  const refaz = $('#refaz'); if (refaz) refaz.onclick = () => { n.descManual = false; salvar(); telaNC(ncId); };
  const addmed = $('#addmed'); if (addmed) addmed.onclick = () => { n.mostrarMedida = true; telaNC(ncId); };
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { n.destaque = b.dataset.d; salvar(); app.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('on', x === b)); });
  Lay.ligarGrade(CTX, k => { n.lay = k; salvar(); });
  app.querySelectorAll('[data-foto]').forEach(img => urlFoto(img.dataset.foto).then(u => img.src = u));
  app.querySelectorAll('[data-leg]').forEach(el => el.oninput = () => { n.fotos[el.dataset.leg].leg = el.value; salvar(); });
  app.querySelectorAll('[data-xf]').forEach(b => b.onclick = () => confirmar('Excluir esta foto?', 'Excluir', () => excluirFotos(CTX, v => v.ncs.find(x => x.id === ncId)?.fotos, [n.fotos[+b.dataset.xf].id], () => telaNC(ncId))));
  ligarFotos(n.fotos, () => telaNC(ncId));
  const addFotos = (files, lista, cam = false) => receberFotos(files, v => { const x = v.ncs.find(y => y.id === ncId); return x && lista(x); }, () => telaNC(ncId), 2000, cam);
  // falta algo que só dá para fazer no local: avisa uma vez, antes de sair da ficha
  $('#concluir').onclick = e => {
    const p = V.emitidoEm && !voltou(V) ? null : noLocal(V).find(x => x.nc === n.id); if (!p || avisadas.has(n.id)) return;
    e.preventDefault(); const vai = e.currentTarget.getAttribute('href');
    modal(`<h2>Ainda dá para completar</h2><p>Esta ficha está <b>${esc(p.det).replace(/;/g, ',')}</b>. Depois de sair do local, fica mais difícil.</p>`, [{ t: 'Concluir assim', f: () => { avisadas.add(n.id); location.hash = vai; } }, { t: 'Completar agora', prim: true, f: () => irPara('nc', p.link.split('/').pop()) }]);
  };
  if ($('#cam')) $('#cam').onchange = e => addFotos(e.target.files, x => x.fotos, true);
  if ($('#gal')) $('#gal').onchange = e => addFotos(e.target.files, x => x.fotos);
  if (rev) Rev.ligarBloco(CTX, n, opRev, () => telaNC(ncId), addFotos);
  const mk = $('#marcar'); if (mk) mk.onclick = () => marcarNaPlanta(n, num, () => telaNC(ncId));
  $('#previa').onclick = () => previaFicha(n, num);
  // a última ficha do item leva a resposta junto: o item volta a ficar sem resposta
  const excluir = () => { Des.retirar({ ncs: [n], resp: V.ncs.some(x => x !== n && x.ambId === a.id && x.itemId === n.itemId) ? [] : [[a, n.itemId]] }, `Ficha ${num} excluída.`); if (ehSaida(V)) { acertarItem(V, a, n.itemId); salvar(); } location.hash = volta; };
  if ($('#xnc')) $('#xnc').onclick = () => (Des.fichaVazia(n) ? excluir() : confirmar(`Excluir a ficha ${num}${n.fotos.length ? ', com as fotos' : ''}?`, 'Excluir', excluir));
  if ($('#repete')) $('#repete').onclick = () => repetirNC(n, a);
  if ($('#guardam')) $('#guardam').onclick = seMuda(CTX, 'modelos', () => guardarModelo(n, a, () => telaNC(ncId)));
  if ($('#usamod')) $('#usamod').onclick = () => escolherModelo(n, a, () => telaNC(ncId));

  if (app.querySelector('[data-trena]')) {
    // A medida vai para o campo tocado por último (ou o primeiro campo de medida): nada de redesenhar a tela
    let alvo = app.querySelector('[data-trena]');
    app.querySelectorAll('[data-trena]').forEach(i => i.addEventListener('focus', () => { alvo = i; }));
    trena.receberEm(m => {
      if (!alvo || !document.body.contains(alvo)) return;
      const rm = alvo.dataset.rm, princ = alvo.dataset.n === 'medida' || rm === 'med', uAt = princ ? String(n.unidade || it.medida || 'm').trim().toLowerCase() : 'm', cm = uAt === 'cm', casas = princ ? 3 : 2;
      if (princ && uAt !== 'm' && !cm) return toast(`Este campo está em ${uAt}. A trena mede em m ou cm: troque a unidade ou digite o valor.`, 5000);
      alvo.value = (cm ? m * 100 : m).toFixed(cm ? 1 : casas).replace('.', ',');
      if (rm) { alvo.dispatchEvent(new Event('input')); if (navigator.vibrate) navigator.vibrate(60); return toast(`Medida recebida: ${alvo.value} ${cm ? 'cm' : 'm'}`); }   // medida nova da revistoria
      n[alvo.dataset.n] = alvo.value;
      if (princ) { n.unidade = cm ? 'cm' : 'm'; const u = app.querySelector('[data-n="unidade"]'); if (u) u.value = n.unidade; }
      refazDesc(); salvar(); if (tecn) alvo.dispatchEvent(new Event('input'));   // a área é calculada quando os dois lados chegam
      if (navigator.vibrate) navigator.vibrate(60);
      toast(`Medida recebida: ${alvo.value} ${cm ? 'cm' : 'm'}`);
    });
  }
}
const avisadas = new Set();   // fichas concluídas mesmo com algo faltando: não pergunta de novo enquanto o app está aberto
// Título padrão da anomalia: o tipo + o elemento do item (ex.: "Trinca em parede")
function tituloAnom(x, it) {
  const el = (it.nc || '').replace(/^\S+(\s+\S+)?\s+(em|no|na|nos|nas|de|do|da)\s+/i, '$2 ');
  const base = x.t.replace(/\s*\(.*\)$/, '');
  return /^(em|no|na|nos|nas|de|do|da) /.test(el) && x.fis ? `${base} ${el}` : base;
}

// Prévia: gera só a ficha num PDF de uma página e mostra como imagem
async function previaFicha(n, num) {
  const m = modal(`<div class="previa-topo"><button class="btn sec" id="prvolta">‹ Voltar</button><h2>Prévia da ${esc(num)}</h2></div><div class="previa" id="prv"><div class="spin"></div><p class="mini">Montando a página…</p></div>`, [{ t: '‹ Voltar para a ficha', prim: true, f: () => {} }]);
  m.querySelector('.caixa').classList.add('larga');
  m.querySelector('#prvolta').onclick = () => m.remove();
  try {
    const [{ gerarPDF }, { paginasDoPdf }] = await Promise.all([import('./pdf.js'), import('./artpdf.js')]);
    const blob = await gerarPDF(V, { lerFoto: id => db.lerFoto(id), so: n.id });
    const pags = await paginasDoPdf(blob);
    const box = m.querySelector('#prv'); if (!box) return;
    box.innerHTML = '';
    for (const p of pags) { const i = document.createElement('img'); i.src = URL.createObjectURL(p); i.alt = 'Prévia da página'; box.appendChild(i); }
  } catch (e) { const box = m.querySelector('#prv'); if (box) box.innerHTML = `<p>Não foi possível montar a prévia: ${esc(e.message)}</p>`; }
}

// abre o arquivo dentro do app: no iPhone, com o app instalado, sair para o PDF não tem botão de voltar
const verArquivo = async (b, nome, idPdf = '', dig = false) => { const id0 = V.id; return (await import('./campos.js')).telaArquivo({ ...CTX, imprime: false, entregar: async (...a) => { const ok = await entregar(...a); if (ok) await pdfSaiu(id0, idPdf, dig); return ok; } }, b, nome); };
// o PDF saiu do app (enviado ou salvo): daí em diante ele não é trocado por outro, e mudar o laudo pede uma escolha. dig: foi o arquivo assinado digitalmente
const pdfSaiu = (id, idPdf, dig = false) => (idPdf ? noTrabalho(id, v => { const e = (v.emitidos || []).find(x => x.id === idPdf), x = dig ? e?.dig : e; if (!x || x.entregue) return false; x.entregue = new Date().toISOString(); if (e === v.emitidos.at(-1)) v.mudaOk = false; }) : null);

// ---------- laudo em PDF ----------
// denovo: gera outro mesmo que o último PDF ainda sirva
async function telaLaudo(previa = false, denovo = false) {
  if (previa) return telaPrevia(); if (!pode('emitir')) return telaFechada(CTX, ['v', V.id, 'laudo'], 'emitir');   // quem só preenche vê a prévia
  const trava = nadaVerificado(V) ? `${textoNada(V)}. Por enquanto, dá para ver só a prévia.` : semNumero(V) ? `Falta o número do ${palavra(V)}.` : '';
  if (trava) { location.replace(`#/v/${V.id}/pend`); toast(trava, 5000); return; }
  const v = V, aqui = () => V === v && location.hash === `#/v/${v.id}/laudo`, ult = Em.ultimoPdf(v), outraCara = !!ult && ult.empresa !== Em.marcaEmpresa();
  // sem mudança no laudo, abre o PDF guardado: o que foi entregue continua igual, com a mesma data
  const pronto = !denovo && ult && !v.mudou && (ult.entregue || !outraCara) ? ult : null, nome = pronto?.nome || `${nomeBase()}.pdf`;
  const rt0 = rtDaEmpresa(cfg.ler());
  app.innerHTML = `${topo(`${Palavra(V)} em PDF`, `#/v/${V.id}/pend`)}
  <main class="pad">
    <div class="gerando" id="ger"><div class="spin"></div><p id="etapa">Preparando o ${palavra(V)}…</p></div>
    <div id="pronto" hidden>
      <div class="cartao"><b id="nomearq">${esc(nome)}</b><span id="info"></span></div>
      <button class="btn prim grande" id="compartilhar">Abrir em aplicativo padrão / Compartilhar</button>
      <button class="btn sec grande" id="baixar">${Ap.nomeGuardar()}</button>
      <button class="btn sec" id="ver">Ver o PDF</button>
      ${pode('word') ? '<button class="btn link" id="word">Baixar em Word, para editar</button><p class="mini">O Word sai sem assinatura e não substitui o PDF emitido.</p>' : ''}
      <div id="digcx"></div>
      ${pronto ? `${outraCara ? '<p class="mini">Os dados da empresa ou o layout mudaram depois deste PDF. Se quiser as mudanças, gere de novo: este continua guardado.</p>' : ''}<button class="btn link" id="denovo">Gerar outro PDF</button>` : ''}
      <button class="btn link" id="reass">${V.assinatura ? 'Refazer a assinatura e gerar de novo' : 'Assinar e gerar de novo'}</button>
      ${pedeRT() ? `<button class="btn sec" id="assrt">${rt0.assinaturaId ? 'Refazer a assinatura de ' : 'Colher a assinatura de '}${esc(rt0.nome)} (responsável técnico)</button>` : ''}
      <div id="pdfs"></div>
      ${outrosArquivos()}
      <h2>Entregar ao cliente</h2>${Ia.cartaoMsg(V)}
      <div id="quemr"></div><div id="horas"></div><div id="entr"></div>
      <p class="mini">Ao compartilhar, o aparelho mostra os aplicativos disponíveis: escolha um leitor de PDF, um app de notas, de mensagens, de e-mail ou o armazenamento na nuvem. As opções mudam conforme o aparelho.</p>
    </div>
  </main>`;
  try {
    let blob = pronto && await db.lerFoto(pronto.id), reg = blob ? pronto : null; if (!aqui()) return;
    if (!blob) {
      const { gerarPDF } = await import('./pdf.js');
      blob = await gerarPDF(v, { lerFoto: id => db.lerFoto(id), etapa: t => { if (!aqui()) throw new Error('a tela mudou'); $('#etapa').textContent = t; } }); if (!aqui()) return;   // saiu antes de terminar: não conta como emitido
      const g = await Em.guardarPdf(CTX, v, blob, nome); reg = g?.e || null; v.emitidoEm = hojeLocal(); if (!g) v.mudou = false;
      if (V !== v) return; basear(v); await gravarAgora(); g?.limpar(); if (!aqui()) return;
    }
    // com assinatura digital, é o arquivo assinado que se envia, salva e vê
    const arq = reg?.dig ? await Em.arquivoDe(reg) : { b: blob, nome, dig: false }; if (!aqui()) return;
    $('#ger').hidden = true; $('#pronto').hidden = false; $('#nomearq').textContent = arq.nome; if (reg) $('#digcx').innerHTML = cartaoAssinar(v);
    const dizer = () => { const x = arq.dig ? reg.dig : reg; $('#info').textContent = [Em.mb(arq.b.size), arq.dig && Em.nDig(reg.dig), reg && `gerado em ${Em.dataHora(reg.em)}`, reg && 'guardado no app', x?.entregue && `enviado ou salvo em ${Em.dataHora(x.entregue)}`].filter(Boolean).join(' · '); };
    dizer();
    const sai = async enviar => { if (await entregar(arq.b, arq.nome, enviar)) { await pdfSaiu(v.id, reg?.id, arq.dig); if (aqui()) dizer(); } };
    $('#compartilhar').onclick = () => sai(true); $('#baixar').onclick = () => sai(false);
    $('#ver').onclick = () => verArquivo(arq.b, arq.nome, reg?.id, arq.dig);
    if ($('#word')) $('#word').onclick = async e => {
      const b = e.currentTarget, t = b.textContent; b.disabled = true; b.textContent = 'Montando o Word…';
      try { const { gerarPDF } = await import('./pdf.js'), x = await gerarPDF({ ...v, assinatura: null, artAss: null }, { lerFoto: id => db.lerFoto(id), word: true }); await entregar(x, arq.nome.replace(/(\.pdf)?$/i, '.docx'), false); }
      catch (x) { console.error(x); toast(`Não foi possível gerar o Word: ${x.message}`); } finally { if (b.isConnected) { b.disabled = false; b.textContent = t; } }
    };
    // os outros PDFs deste laudo, que já saíram do app
    const guardados = () => { const l = v.emitidos.filter(e => e.id !== reg?.id); $('#pdfs').innerHTML = l.length ? `<h2>Outros PDFs deste ${palavra(v)} <small>${l.length}</small> ${btnI('pdfs')}</h2><div class="pends">${Em.linhasPdf({ emitidos: l })}</div>` : ''; Em.ligarPdfs(CTX, v); };
    guardados();
    ligarArquivos(); Cli.quemRecebe(CTX, $('#quemr')); Srv.blocoEntrega(CTX, $('#entr'), V); cartaoHoras(CTX, $('#horas'), V, 'laudo');
    if ($('#denovo')) $('#denovo').onclick = () => { const f = () => telaLaudo(false, true); if (arq.dig) confirmar('O PDF novo sai sem a assinatura digital, e será preciso assinar de novo. O assinado continua guardado.', 'Gerar outro PDF', f); else f(); };
    $('#reass').onclick = () => Em.antesDeMudar(CTX, v, () => assinarLaudo(() => telaLaudo(false, true)), () => irRevisar(v));
    if ($('#assrt')) $('#assrt').onclick = () => assinarRT(() => telaLaudo(false, true));
  } catch (e) { if (aqui()) { console.error(e); $('#ger').innerHTML = `<p>Não foi possível gerar o PDF: ${esc(e.message)}</p>`; } }
}

// Prévia do laudo inteiro: páginas na tela, com a palavra PRÉVIA por cima e sem assinatura. Não conta como laudo emitido.
async function telaPrevia() {
  const id = V.id, aqui = () => location.hash === `#/v/${id}/previa`;
  app.innerHTML = `${topo(`Prévia do ${palavra(V)}`, `#/v/${id}/pend`)}
  <main class="pad"><div class="gerando" id="ger"><div class="spin"></div><p id="etapa">Preparando a prévia…</p></div>
    <p class="mini" id="pvn" hidden>Só para conferência: sai com a palavra PRÉVIA e sem assinatura. O ${palavra(V)} não fica marcado como emitido.</p>
    <div class="previa" id="pvs" hidden></div><div class="acoes" id="pva" hidden><button class="btn sec" id="pvb">Salvar esta prévia em PDF</button><a class="btn prim" href="#/v/${id}/pend">Voltar para emitir ›</a></div></main>`;
  try {
    const [{ gerarPDF }, { folhasNaTela }] = await Promise.all([import('./pdf.js'), import('./artpdf.js')]);
    const blob = await gerarPDF(V, { lerFoto: f => db.lerFoto(f), previa: true, etapa: t => { if (!aqui()) throw new Error('a tela mudou'); $('#etapa').textContent = t; } }); if (!aqui()) return;
    $('#ger').hidden = true; ['#pvn', '#pvs', '#pva'].forEach(s => { $(s).hidden = false; });
    await folhasNaTela(blob, $('#pvs')); if (!aqui()) return;
    $('#pvb').onclick = () => entregar(blob, `PRÉVIA - ${nomeBase()}.pdf`);
  } catch (e) { console.error(e); if (aqui()) $('#ger').innerHTML = `<p>Não foi possível montar a prévia: ${esc(e.message)}</p>`; }
}

// ---------- empresa: dados, identidade visual, engenheiros (com assinatura) e equipamentos ----------
const CTX = { versao: VERSAO, rota, reabrir: id => { V = null; if (location.hash === `#/v/${id}`) rota(); else location.hash = `#/v/${id}`; }, sincronizarPacotes, irInicio: () => telaInicio(), v: () => V, verArquivo, pdfSaiu, novaVistoria, normalizar, nomeTrab, cartaoTrab, volta, nomeBase, abrirTrab: (v, resto = '') => { V = v; recomecar(v.id); location.hash = `#/v/${v.id}${resto}`; }, entregar, mascaraTel, mascaraDoc, docValido, app, $, esc, topo, modal, confirmar, toast, salvar, btnI, dataBR, campo, opcoes, pegar, definir, urlFoto, figFoto, ligarFotos, excluirFotoAnot, soltarFoto, novaNC, mascarar: ligarMascaras, trena };   // o que os módulos de tela recebem do app
Tec.ligar(CTX); Copia.ligar(CTX); ligarGuarda(CTX);
// versão nova, ou o endereço novo no ar: na tela inicial, o aviso aparece na hora ou, com o tutorial ou uma janela aberta, assim que ela fecha. Na entrada, aparece sem apagar o que a pessoa já escreveu
const avisar = texto => {
  if (!porta) return; if (!Po.passa(porta)) { const cx = $('.ent-c'); if (cx) { while (cx.firstElementChild?.matches('.aviso')) cx.firstElementChild.remove(); cx.insertAdjacentHTML('afterbegin', Ap.avisoVersao()); } return; }
  const inicio = () => /^#?\/?(dia|gestao)?$/.test(location.hash), livre = () => !document.querySelector('.modal,.tour');
  if (!inicio()) return toast(texto, 5000); if (livre()) return rota();
  const t = setInterval(() => { if (!inicio()) clearInterval(t); else if (livre()) { clearInterval(t); rota(); } }, 500);
};
Ap.ligarAparelho(CTX, () => avisar('Há uma versão nova do app. Atualize na tela inicial, quando puder.'));
// voltar do Google pelo botão do navegador traz a tela como estava, com o botão ainda ocupado
addEventListener('pageshow', e => { if (e.persisted && /^#\/gestao\/agenda/.test(location.hash)) rota(); });
// a volta da tela do Google, que liga a agenda da pessoa: troca o código pela autorização e limpa o endereço
async function voltaDoGoogle() { try { const t = await Nu.voltar(); history.replaceState(null, '', Nu.casa() + t); Sc.logo(200); return ''; } catch (e) { history.replaceState(null, '', Nu.casa() + (e.tela || '#/gestao/agenda/google')); return e.message; } }
async function comecar() {
  const prova = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && sessionStorage.getItem('prova-antes'); if (prova) await import(prova);   // só no computador de quem desenvolve: o servidor de mentira das provas entra antes do app
  if (En.encerrado()) return telaEncerrado(CTX);   // endereço antigo, com a mudança já feita: nada do app é ligado
  if (await Po.daAntiga()) await Lg.largarConta(); const e = await Po.estado(), google = Nu.voltando();
  if (!Po.passa(e)) { porta = e; document.body.classList.add('na-porta'); if (google) history.replaceState(null, '', Nu.casa()); await rota(); return mudouDeEndereco(); }   // só a tela de entrada: nada do app é ligado
  Des.ligarDesfazer(CTX); Lg.ligar(CTX); acompanhar(CTX); Sc.ligar(CTX); Copia.ligarAutomatica(); montarMenu(`Versão ${VERSAO}`); acompanharConta(CTX); iniciarTour(CTX); vigiarLinks();
  // a tela em que o app abre neste aparelho, escolhida no fim do painel. Só vale quando o endereço chega sem página
  const abre = { dia: '#/dia', gestao: '#/gestao' }[LS.getItem('fmm-abre')]; if (abre && !location.hash && !google && abreTela(abre)) history.replaceState(null, '', abre);
  const n = await voltarResgate().catch(() => 0), erro = google ? await voltaDoGoogle() : ''; await Sc.pronta(); porta = e; await rota();
  if (erro) toast(erro, 9000); else if (n) toast('A última mudança, que não tinha terminado de gravar, foi recuperada.', 5000); return mudouDeEndereco();
}
const mudouDeEndereco = () => En.vigiar(() => avisar('O app mudou de endereço. Veja como levar os dados, na tela inicial.'));
comecar().catch(e => telaErro(e, () => location.reload()));
