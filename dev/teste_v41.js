// Testes da versão 4.1 (vistoria para compra, parecer técnico e busca em tudo), com o app aberto no endereço local:
// const T = await import('/dev/teste_v41.js'); await T.gravar(await T.compra()); … ; await T.limpar()
// Tudo é fictício e fica só no navegador de teste, com o código começando por "t41-".
import * as db from '../js/db.js';
import * as A from '../js/analise.js';
import { gruposDoAmbiente, docsDe } from '../js/roteiro.js';
import { AMBIENTES_COMPRA, compraVazia } from '../js/roteiro-compra.js';
import { todasFotos } from '../js/laudo.js';
import { fotoTeste } from './ajuda.js';
export { verPagina, verTrecho, verFolhas } from './teste_v40.js';

const COR = ['#b08968', '#8a9aa8', '#7f9a83', '#a98f78', '#8c7b9d', '#9aa37a', '#a8807a', '#7a93a0'], fts = new Map(); let nF = 0;
// foto fictícia, reaproveitada quando o texto é o mesmo
export const foto = async (t, leg = '', em = '') => { if (!fts.has(t)) { const id = `t41-f${db.uid()}`; await db.salvarFoto(id, await fotoTeste({ t: t.toUpperCase(), cor: COR[nF++ % COR.length], w: 1200, h: 900 })); fts.set(t, id); } return { id: fts.get(t), leg, ...(em ? { em } : {}) }; };
export async function limpar() { const l = (await db.listarVistorias()).filter(v => v.id.startsWith('t41-')); for (const v of l) { for (const x of todasFotos(v)) await db.excluirFoto(x); await db.excluirVistoria(v.id); } for (const id of fts.values()) await db.excluirFoto(id); fts.clear(); for (const k of ['clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas']) for (const x of await db.listar(k)) if (x.id.startsWith('t41-')) await db.excluir(k, x.id); return l.length; }
export const gravar = async v => { await db.excluirVistoria(v.id); await db.salvarVistoria(v, false, true); return v.id; };
export const pdf = async (v, x = {}) => (await import('../js/pdf.js')).gerarPDF(v, { lerFoto: db.lerFoto, ...x });
export const textos = async b => (await import('./ler_pdf.js')).linhas(b);
// folhas de vários PDFs na mesma tela: [[blob, folha], …], em linhas de "colunas" folhas
export async function verJuntas(l, colunas = 4) {
  document.querySelector('#t40v')?.remove(); const L = await import('./ler_pdf.js'), docs = new Map(), cx = document.createElement('div'); cx.id = 't40v'; cx.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#555;display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;overflow:hidden'; document.body.append(cx);
  for (const [b, n] of l) { if (!docs.has(b)) docs.set(b, await L.abrir(b)); const doc = docs.get(b); if (n > doc.numPages) continue; const pg = await doc.getPage(n), w = Math.floor((innerWidth - 16 - 6 * (colunas - 1)) / colunas), v = pg.getViewport({ scale: w / pg.getViewport({ scale: 1 }).width }), cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height; cx.append(cv); await pg.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise; }
}
const base = (id, tipoLaudo, numero) => ({ id: `t41-${id}`, criadoEm: '2026-12-22T10:00:00Z', versao: '4.1', lista: 2, tipoLaudo, numero, revisao: 'R00', pacotes: [], pavs: [], historico: [], ncs: [], fotosImovel: [], fotosObra: [], artFotos: [], anexos: [], emitidos: [], planta: null, assinatura: null, equipamentos: ['cel', 'termo', 'trena', 'fiss', 'umid', 'tomada', 'martelo'], eqOk: true, documentos: {}, ambientes: [],
  responsavel: { nome: 'Fabíola Monteiro Martins', titulo: 'Engenheira Civil', crea: 'CREA-SP nº 5070445655', art: '2620260000001' }, opcionais: { art: true, croqui: false, fotosImovel: true, tolDim: '1', passos: false } });

// ---------- vistoria para compra ----------
// apartamento de 1994, com ocorrências de todos os tamanhos, custos em parte delas, documentos em parte, diferença de área e mudanças pretendidas.
// Os títulos ficam gerais de propósito, para o app avisar. Com { exemplo: true }, cada ficha diz o que foi visto, como em um laudo pronto
export async function compra(x = {}) {
  const v = base(x.id || 'compra', 'compra', x.numero || '041/2026'), so = ['Sala de estar e jantar', 'Cozinha', 'Área de serviço', 'Dormitório 1', 'Dormitório 2', 'Banheiro social', 'Varanda', 'Quadro elétrico e medidores', 'Vaga de garagem', 'Áreas comuns do condomínio'];
  v.cliente = { tratamento: 'Sr.', nome: 'Carlos Exemplo Pereira', cpf: '', exibirCpf: false, condicao: 'interessado', telefone: '', email: '', repr: '' };
  v.imovel = { tipo: 'apartamento', unidade: 'Apto 71', empreendimento: 'Edifício Mar Fictício', construtora: '', endereco: 'Avenida Exemplo, 500', cidade: 'Santos/SP', areaMemorial: '' };
  v.vistoria = { data: '2026-12-22', acompanhantes: 'o corretor João Exemplo', representante: '', energia: true, agua: true, gas: false, naoAcessados: '' };
  v.compra = { ...compraVazia(), doc: x.doc || 'laudo', fase: x.fase || 'proposta', preoc: 'A mancha no teto do quarto e a idade da fiação', ano: '1994', ocup: 'mobiliado', inf: 'o corretor João Exemplo',
    anam: { tempo: 'imóvel com a mesma família desde 1999; vazio há quatro meses', reformas: 'cozinha reformada em 2015, sem projeto', agua: 'vazamento no banheiro em 2021, reparado pelo morador de cima', instal: 'não soube informar', cobras: 'recuperação da fachada prevista para 2027', ctaxa: 'taxa extra em discussão para a fachada' },
    areas: { mat: '78,40', iptu: '92', proj: '78,40', med: '83,10' },
    mud: [{ id: 'm1', t: 'Abrir a parede entre a sala e o dormitório 2', r: 'dep', j: 'Depende do sistema construtivo, que não aparece nos documentos recebidos. Exige projeto, ART e o plano da reforma (ABNT NBR 16280).' }, { id: 'm2', t: 'Instalar ar-condicionado nos quartos', r: 'cond', j: 'Exige circuito próprio, com a fiação refeita (ficha OC-09), e local permitido para a condensadora.' }, { id: 'm3', t: 'Trocar o piso da sala', r: 'sim', j: 'A base está firme e seca. Conferir a altura das portas antes de comprar o material.' }, { id: 'm4', t: 'Fechar a varanda com vidro fixo', r: 'nao', j: 'O guarda-corpo atual não serve de apoio e o padrão da fachada não permite vidro fixo.' }],
    nver: [{ id: 'x1', t: 'Prumada de água dentro da parede da cozinha', m: 'exige abrir a parede', c: 'teste de pressão e, se houver queda, abertura no ponto indicado' }], passos: 'Confirmar com o síndico a data da obra da fachada' };
  v.ambientes = [...so.map(n => AMBIENTES_COMPRA.apartamento.find(a => a.nome === n)), { nome: 'Geral do imóvel', sigla: 'GERAL', tipo: 'G' }].map((a, i) => ({ ...a, id: `t41-a${i}`, itens: {}, extras: [] }));
  const amb = n => v.ambientes.find(a => a.nome.startsWith(n)); let k = 0;
  const oc = (a, item, man, o = {}) => {
    const n = { id: `t41-n${++k}`, ambId: amb(a).id, itemId: `cp-${item}`, titulo: '', destaque: '', descricao: '', requisito: '', medida: '', medida2: '', unidade: '', abertura: '', area: '', local: '', fotos: [], croqui: null, criadoEm: `2026-12-22T10:${String(k).padStart(2, '0')}:00.000Z`, tec: A.tecVazio() };
    A.aplicarManif(n, man, v); const { tec, vs, ...r } = o; Object.assign(n, r); Object.assign(n.tec, { ok: true, ...tec }); if (x.exemplo && vs) { n.tec.vs = vs; n.titulo = A.tituloFicha(man, vs, v); } if (!r.descricao) n.descricao = A.descricaoTec(n, amb(a)); amb(a).itens[n.itemId] = { s: 'NC' }; v.ncs.push(n); return n;
  };
  const F = foto, D = '2026-12-22T10:', mais = async (...f) => (x.exemplo ? [await F(...f)] : []);
  oc('Sala', 'est2', 'ved-parede-ret', { vs: ['retirada'], local: 'entre a sala e a cozinha', tec: { antes: true }, fotos: [await F('vão aberto', 'vão entre a sala e a cozinha', `${D}05`), await F('viga acima do vão', 'teto acima do vão', `${D}06`)] });
  oc('Sala', 'rev1', 'rev-madeira', { vs: ['de madeira', 'estufado'], local: 'perto da porta da varanda', area: '6,5', tec: { custo: { de: '2.500', ate: '4.500' } }, fotos: [await F('piso estufado', 'peças estufadas', `${D}09`)] });
  oc('Cozinha', 'hid2', 'hid-corrosao', { vs: ['com corrosão'], local: 'torneira da pia', tec: { porte: 'sist', antes: true, custo: { de: '9.000', ate: '16.000' } }, fotos: [await F('água com cor', 'água nos primeiros segundos', `${D}15`), ...await mais('tubo sob a pia', 'tubo aparente sob a pia', `${D}16`)] });
  oc('Cozinha', 'gas1', 'gas-tubo', { vs: ['sem identificação'], local: 'atrás do fogão', tec: { custo: { ate: '600' } }, fotos: [await F('tubo de gás', 'tubo de gás aparente, sem pintura de identificação', `${D}18`)] });
  oc('Dormitório 1', 'ved2', 'umi-mancha', { vs: ['no teto'], local: 'teto, junto à parede do banheiro', area: '0,96', tec: { antes: true, causas: ['Falha de impermeabilização da área molhada de cima'] }, fotos: [await F('mancha no teto', 'mancha no teto', `${D}22`), await F('medição de umidade', 'medição no centro da mancha', `${D}24`), await F('imagem térmica', 'imagem térmica do mesmo ponto', `${D}25`)] });
  oc('Banheiro', 'imp1', 'imp-molhada', { vs: ['banheiro'], local: 'box', tec: { custo: { de: '7.000', ate: '12.000' } }, fotos: [await F('rejunte aberto', 'rejunte aberto no box', `${D}31`), ...await mais('parede do corredor', 'umidade no corredor, atrás do box', `${D}32`)] });
  oc('Varanda', 'esq4', 'esq-gc-altura', { vs: ['altura'], local: 'todo o comprimento', medida: '0,92', unidade: 'm', tec: { custo: { de: '3.500', ate: '6.000' } }, fotos: [await F('altura do guarda-corpo', 'altura medida com trena', `${D}36`)] });
  oc('Quadro', 'ele6', 'ele-antiga', { local: 'quadro da entrada', tec: { antes: true, custo: { de: '12.000', ate: '20.000' } }, fotos: [await F('fiação antiga', 'condutores rígidos no quadro', `${D}41`), await F('emenda', 'emenda sem conector', `${D}42`)] });
  oc('Quadro', 'ele3', 'ele-dr', { local: 'quadro da entrada', fotos: [await F('quadro sem DR', 'quadro sem dispositivo DR', `${D}43`)] });
  oc('Áreas comuns', 'fac5', 'fac-ceramica', { vs: ['Pastilha'], local: 'fachada lateral, ao lado da varanda do apartamento', fotos: [await F('fachada lateral', 'trecho com pastilhas soltas', `${D}55`)] });
  const dif = oc('Geral', 'ges1', 'ges-area', { titulo: 'Vão aberto entre a sala e a cozinha sem registro', titManual: true, doc: 'conf', descricao: 'Há diferença entre o imóvel e os documentos. Nos documentos: a planta mostra parede entre a sala e a cozinha. No local: vão aberto de cerca de 2,60 m.', tec: { antes: true, rec: 'pedir ao vendedor o projeto, a ART da reforma e a autorização do condomínio' } });
  v.compra.conf = [{ id: 'c1', o: 'Vão aberto entre a sala e a cozinha', d: 'a planta mostra parede entre os dois cômodos', l: 'vão de cerca de 2,60 m, sem viga aparente', ef: 'pedir projeto, ART e autorização do condomínio', nc: dif.id }];
  // o dormitório 2 estava trancado; no resto, o que não foi visto tem o motivo
  gruposDoAmbiente(amb('Dormitório 2'), v).forEach(g => g.itens.forEach(i => { amb('Dormitório 2').itens[i.id] = { s: 'NA', motivo: 'Local fechado ou ocupado' }; }));
  Object.assign(amb('Áreas comuns').itens, { 'cp-imp7': { s: 'NA', motivo: 'Sem acesso seguro' }, 'cp-hid8': { s: 'NA', motivo: 'Local fechado ou ocupado' } }); Object.assign(amb('Cozinha').itens, { 'cp-hid3': { s: 'NA', motivo: 'Sem água, energia ou gás para testar' } }); Object.assign(amb('Vaga').itens, { 'cp-ele7': { s: 'IN' }, 'cp-esq5': { s: 'IN' }, 'cp-esq2': { s: 'IN' } });
  v.ambientes.forEach(a => gruposDoAmbiente(a, v).forEach(g => g.itens.forEach(i => { a.itens[i.id] ??= { s: 'C' }; })));
  v.documentos = Object.fromEntries(docsDe(v).map(d => [d.k, ['matricula', 'iptu', 'planta', 'convencao'].includes(d.k)]));
  v.fotosImovel = [await F('fachada do prédio', 'fachada principal', `${D}00`), await F('porta da unidade', 'porta da unidade', `${D}02`)];
  const sala = amb('Sala'); sala.fotoGeral = (await F('sala')).id; sala.fotoDados = { em: `${D}03` };
  if (x.exemplo) for (const a of v.ambientes) if (a !== sala && a.tipo !== 'G' && a.nome !== 'Dormitório 2') a.fotos = [await F(a.nome)];
  // com { planta: true }, as ocorrências de dentro do apartamento ficam marcadas no croqui
  if (x.planta || x.exemplo) { v.planta = await plantaTeste(); v.opcionais.croqui = true; [[.17, .52], [.5, .14], [.09, .84], [.29, .9], [.9, .3], [.72, .6]].forEach(([px, py], i) => { v.ncs[i].croqui = { x: px, y: py }; }); }
  return v;
}

// ---------- parecer técnico: um documento de cada tipo ----------
// número de processo impossível (sequencial e órgão zerados), só com o dígito certo, para não coincidir com um processo de verdade
const PROC = async () => { const { numeroProcesso, processoConfere } = await import('../js/parecer.js'); for (let d = 1; d < 98; d++) { const n = numeroProcesso(`0000000${String(d).padStart(2, '0')}20268260000`); if (processoConfere(n)) return n; } return ''; };
export async function plantaTeste() {
  const c = document.createElement('canvas'), id = `t41-f${db.uid()}`; c.width = 1200; c.height = 800; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 800); g.strokeStyle = '#333'; g.lineWidth = 9; g.strokeRect(60, 60, 1080, 680); g.lineWidth = 6;
  [[60, 420, 700, 420], [700, 60, 700, 740], [420, 420, 420, 740], [700, 330, 1140, 330], [700, 540, 1140, 540]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); });
  g.fillStyle = '#555'; g.font = '30px sans-serif'; [['SALA', 330, 250], ['COZINHA', 180, 590], ['CORREDOR', 480, 590], ['DORM. 1', 860, 200], ['BANHEIRO', 850, 445], ['DORM. 2', 860, 650]].forEach(([t, x, y]) => g.fillText(t, x, y));
  await db.salvarFoto(id, await new Promise(r => c.toBlob(r, 'image/png'))); fts.set(id, id); return { id, w: 1200, h: 800, pontos: [] };
}
export async function parecer(doc = 'par', x = {}) {
  const { parecerVazio, novoCap, novoQuesito } = await import('../js/parecer.js'), v = base(x.id || doc, 'parecer', x.numero || `0${50 + ['par', 'ass', 'per', 'con', 'rel', 'que'].indexOf(doc)}/2026`), P = v.parecer = parecerVazio(doc), F = foto; let k = 0;
  v.cliente = { tratamento: 'Condomínio', nome: 'Condomínio Edifício Farol Fictício', cpf: '', exibirCpf: false, condicao: 'proprietario', telefone: '', email: '', repr: 'José Exemplo, síndico' };
  v.imovel = { tipo: 'edificio', unidade: '', empreendimento: 'Edifício Farol Fictício', construtora: '', endereco: 'Rua Exemplo, 100', cidade: 'Santos/SP', areaMemorial: '' };
  v.vistoria = { data: '2026-12-16', acompanhantes: 'José Exemplo, síndico', representante: '', energia: true, agua: true, gas: true, naoAcessados: '' };
  v.ambientes = [{ id: 't41-g', nome: 'Geral', sigla: 'GERAL', tipo: 'G', itens: { 'par-ficha': { s: 'NC' } }, extras: [] }]; v.opcionais.fotosImovel = false; v.equipamentos = ['cel', 'trena', 'umid'];
  const cap = (m, txt, fotos = [], o = {}) => { let c = P.caps.find(c => c.m === m); if (!c) P.caps.push(c = novoCap(m)); Object.assign(c, { txt, fotos }, o); };
  const q = (de, p, r, o = {}) => P.ques.push({ ...novoQuesito(v, p, de), r, ...o });
  const ct = (titulo, local, descricao, fotos, o = {}) => v.ncs.push({ id: `t41-c${++k}`, ambId: 't41-g', itemId: 'par-ficha', titulo, destaque: '', descricao, descManual: true, requisito: '', medida: '', medida2: '', unidade: '', local, fotos, croqui: null, criadoEm: `2026-12-16T10:0${k}:00.000Z`, ...o });
  if (doc === 'par') {
    P.vist = 'sim'; P.assunto = 'Goteiras no teto da garagem, sob o jardim do térreo'; P.lim = 'A terra do jardim não foi retirada.\nO projeto de impermeabilização não foi encontrado pelo condomínio.'; P.docs = 'Orçamento do reparo de 2025, uma página, sem data.'; P.refs = 'NBR 9574\nNBR 9575\nNBR 13752';
    cap('caso', 'O condomínio relata goteiras no teto da garagem, sob o jardim do térreo, desde o início de 2025. Segundo o síndico, elas aparecem na chuva e continuam por um ou dois dias.\nEm agosto de 2025, uma empresa aplicou selante nas fissuras do teto, por baixo da laje. As goteiras voltaram na primeira chuva forte, ao lado dos pontos tratados.\nO condomínio quer saber de onde vem a água e se o reparo por baixo resolve.');
    cap('ver', '## Teto da garagem\nA vistoria foi feita três dias depois da última chuva forte. Havia manchas de umidade em uma faixa de cerca de 6 m, ao longo do limite do jardim [Foto 1]. Nessa faixa foram vistos:\n- fissuras com depósito branco e pontos úmidos [Foto 2];\n- concreto solto e armadura aparente, com corrosão, em um ponto de 20 cm [Foto 3];\n- restos do selante aplicado em 2025, com água saindo pela borda.\n## Jardim do térreo\nO ralo do jardim estava coberto de terra [Foto 4]. A proteção da impermeabilização aparece na parede da jardineira e está rompida no canto, na altura da terra.\nForam despejados cerca de 40 litros de água junto ao canto rompido. Depois de **35 minutos** surgiram gotas novas no teto da garagem, no mesmo alinhamento. No lado oposto do jardim, com o mesmo volume, não houve gota em uma hora.\n## Documentos\nO condomínio entregou o orçamento do reparo de 2025. O projeto de impermeabilização não foi encontrado.',
      [await F('teto da garagem', 'Faixa de umidade no teto da garagem'), await F('fissura úmida', 'Fissura com depósito branco e ponto úmido'), await F('armadura aparente', 'Concreto solto e armadura com corrosão'), await F('ralo do jardim', 'Ralo do jardim coberto de terra')]);
    cap('ana', 'A água sai por baixo da laje, mas o teste mostrou que ela entra por cima. Três explicações foram comparadas:\n1. **Vazamento de tubulação.** Não há tubo de água nem de esgoto nessa faixa do teto, e as goteiras seguem a chuva. Explicação descartada.\n2. **Condensação.** A umidade aparece em uma faixa estreita, com água nas fissuras, e não espalhada pelo teto. Explicação descartada.\n3. **Falha da impermeabilização do jardim.** A proteção está rompida, o ralo estava entupido e o teste repetiu a goteira no mesmo alinhamento. É a explicação que combina com todas as evidências.\nO depósito branco indica que a água passa pelo concreto há bastante tempo [Foto 2]. A corrosão da armadura é consequência dessa passagem e, por enquanto, foi vista em um ponto só [Foto 3].\nA NBR 9575 pede que o tipo de impermeabilização seja escolhido conforme o modo como a água atua. Aqui ela atua por cima, com a terra sempre úmida. O selante aplicado por baixo não impede a entrada de água na laje: só muda o ponto de saída.');
    cap('rec', 'Os serviços abaixo estão na ordem em que devem ser feitos.\n1. **Agora:** limpar o ralo do jardim e isolar as vagas sob o trecho com concreto solto.\n2. **Antes da obra:** contratar o projeto de impermeabilização do jardim, com ART.\n3. **Obra:** retirar a terra, refazer a impermeabilização e a proteção e testar com água por 72 horas antes de repor a terra (NBR 9574).\n4. **Depois:** reparar o concreto e a armadura do teto, com argamassa própria para reparo de estrutura.');
    P.conc = 'A água que goteja na garagem entra pelo jardim do térreo, por falha da impermeabilização junto ao canto da jardineira. O ralo entupido aumenta a quantidade de água parada.\nO reparo por baixo não resolve. É preciso refazer a impermeabilização pelo lado do jardim.\nNão foi possível dizer se a falha existe só no canto ou em todo o jardim, porque a terra não foi retirada. Isso precisa ser confirmado no começo da obra, antes de definir a área do reparo.';
  }
  if (doc === 'ass') {
    P.vist = 'sim'; P.assunto = 'Infiltração no teto do banheiro do apartamento 82'; P.proc = { num: await PROC(), vara: '3ª Vara Cível de Exemplo/SP', autor: 'Marina Exemplo Souza', reu: 'Condomínio Edifício Farol Fictício', perito: 'Eng. Paulo Exemplo', laudo: 'laudo de 12/03/2026, fls. 210 a 245', parte: 'Condomínio Edifício Farol Fictício, réu' };
    v.vistoria.data = '2026-02-10'; v.vistoria.acompanhantes = 'o perito, a autora e o síndico'; v.imovel.unidade = 'Apto 82'; P.docs = 'Laudo pericial de 12/03/2026, fls. 210 a 245.\nPetição inicial, fls. 1 a 18.'; P.refs = 'NBR 13752\nLei nº 13.105/2015 – Código de Processo Civil, arts. 464 a 480 (prova pericial)';
    cap('res', 'O laudo conclui que a umidade no teto do banheiro do apartamento 82 vem da tubulação de esgoto do condomínio, que atende a prumada (fls. 232). O método foi a vistoria visual e a leitura de umidade em três pontos (fls. 225).\nO laudo não descreve os testes com água feitos na vistoria conjunta de 10/02/2026.');
    cap('acordo', '- Existe umidade ativa no teto do banheiro. As leituras do perito e as nossas são próximas [Foto 1].\n- O forro e a pintura precisam ser refeitos depois que a entrada de água for eliminada.');
    cap('diverg', '## Origem da água\nO laudo diz que a água vem da prumada de esgoto (fls. 232). Na vistoria conjunta, a prumada ficou em uso por 40 minutos, com descargas seguidas, e a leitura de umidade não mudou.\nNo mesmo dia, o piso do box do apartamento 92 foi molhado por 20 minutos. A leitura no teto do apartamento 82, junto ao ralo, subiu de **18% para 31%** [Foto 2]. Os dois resultados apontam para o piso do box, e não para a prumada.\n## Método\nOs testes foram feitos na presença do perito, mas não aparecem no laudo. O Código de Processo Civil (art. 473) pede que o laudo indique e explique o método usado. Sem esses testes, a resposta sobre a origem fica apoiada só na vistoria visual.');
    P.caps.find(c => c.m === 'acordo').fotos = [await F('leitura no teto', 'Leitura de umidade no teto do banheiro do apartamento 82')]; P.caps.find(c => c.m === 'diverg').fotos = [await F('box molhado', 'Piso do box do apartamento 92 durante o teste')];
    q('juizo', 'Qual é a origem da umidade no teto do banheiro do apartamento 82?', 'Os testes da vistoria conjunta apontam para o piso do box do apartamento 92 [Foto 2]. A prumada foi testada separadamente e não alterou a umidade.', { rp: 'Afirma que a água vem da prumada de esgoto (fls. 232).', ps: 'd' });
    q('juizo', 'Quais reparos são necessários?', 'O forro e a pintura precisam de reparo. A troca da prumada não se justifica pelos testes.', { rp: 'Refazer o forro e a pintura e trocar a prumada (fls. 236).', ps: 'p' });
    q('juizo', 'O forro do banheiro precisa ser substituído?', '', { rp: 'Sim, por causa das manchas e da perda de resistência das placas (fls. 236).', ps: 'c' });
    q('reu', 'O box do apartamento 92 foi testado com água? Qual foi o resultado?', 'O teste foi feito em 10/02/2026, com o perito presente. O resultado precisa constar do laudo.', { rp: 'Não respondeu.', ps: 'd' });
    P.conc = 'O laudo pericial está correto quanto à existência da umidade e ao reparo do teto. Quanto à origem da água, a conclusão não combina com os testes de 10/02/2026.\nFalta o perito explicar por que os dois testes não entraram no laudo e rever a resposta do quesito 1 do juízo com base neles.';
  }
  if (doc === 'per') {
    Object.assign(v.cliente, { tratamento: '', nome: '', repr: '' }); v.imovel = { ...v.imovel, tipo: 'apartamento', unidade: 'Apto 82' };
    P.assunto = 'Piso cerâmico solto na cozinha e na área de serviço do apartamento 82'; P.proc = { num: await PROC(), vara: '3ª Vara Cível de Exemplo/SP', autor: 'Marina Exemplo Souza', reu: 'Construtora Exemplo Ltda.', perito: '', laudo: '', parte: '' };
    v.vistoria.data = '2026-10-14'; v.vistoria.acompanhantes = 'a autora, o preposto da ré e os assistentes técnicos das duas partes'; v.equipamentos = ['cel', 'trena', 'martelo']; P.lim = 'O custo do reparo não foi apurado, porque o processo não traz orçamento.'; P.docs = 'Petição inicial, fls. 1 a 18.\nContestação, fls. 40 a 61.\nDecisão que determinou a perícia, fls. 96.\nManual do proprietário, fls. 70 a 88.'; P.refs = 'NBR 13752\nNBR 13753\nLei nº 13.105/2015 – Código de Processo Civil, arts. 464 a 480 (prova pericial)';
    cap('hist', 'A autora pede o reparo do piso da cozinha e da área de serviço, com peças soltas um ano depois da entrega (fls. 5). A ré atribui o problema ao uso (fls. 48). O juízo quer saber a origem do problema e o reparo necessário (fls. 96).');
    cap('met', 'O trabalho seguiu estas etapas:\n1. leitura dos documentos do processo;\n2. vistoria com as partes e os assistentes técnicos;\n3. percussão de todas as peças do piso;\n4. retirada de quatro peças soltas, para ver o assentamento.\nA percussão localiza os vazios sob o revestimento sem danificar as peças, e a retirada confirma o que o som indica. Os dois procedimentos são de uso comum na inspeção de revestimentos cerâmicos.');
    cap('vis', 'A vistoria foi feita das 9h às 11h30, com todos os presentes acompanhando cada etapa [Foto 1].\nA cozinha tem 9,80 m² e a área de serviço, 4,20 m². Das 40 peças do piso, **14 têm som cavo**: 11 na cozinha e 3 na área de serviço [Foto 2].\nNas quatro peças retiradas, a argamassa estava só na base e cobria cerca de metade do verso da peça [Foto 3]. Não havia água sob o piso nem marca de impacto.', [await F('vista da cozinha', 'Cozinha no início da vistoria'), await F('peças marcadas', 'Peças com som cavo, marcadas com fita'), await F('verso da peça', 'Verso de uma peça retirada, com metade da área sem argamassa')]);
    cap('ana', 'O som cavo indica que falta contato entre a peça e a base. As quatro peças retiradas confirmaram isso.\nAs peças medem 60 cm x 60 cm, ou 3.600 cm². A NBR 13753 pede argamassa nas duas faces, na base e no verso da peça, quando a peça é grande. Nas peças retiradas havia argamassa só na base.\nUso inadequado deixaria outros sinais: marcas de impacto, riscos fundos ou água sob o piso. Nenhum deles foi encontrado.');
    q('juizo', 'O revestimento do piso apresenta peças soltas? Quantas?', 'Sim. São 14 peças com som cavo, em um total de 40, ou 35% do piso [Foto 2].'); q('juizo', 'Qual é a origem do problema?', 'O assentamento: a argamassa foi aplicada em uma face só e cobriu cerca de metade do verso das peças [Foto 3].'); q('juizo', 'Qual reparo é necessário?', 'Refazer o piso dos dois cômodos. A troca só das peças soltas não é indicada, porque as demais foram assentadas do mesmo modo.');
    q('autor', 'Há risco para quem usa o local?', 'Sim. Nas peças que se movem há risco de tropeço e de quebra. Elas ficam em frente à pia.'); q('reu', 'O problema pode ter sido causado pelo uso?', 'Não foram encontrados sinais disso: não havia marca de impacto, risco fundo nem água sob o piso.'); q('reu', 'A autora tem direito à troca de todo o piso?', 'A pergunta trata de direito e cabe ao juízo. Do ponto de vista técnico, o reparo indicado está na resposta do quesito 3 do juízo.');
    P.conc = 'O piso da cozinha e da área de serviço do apartamento 82 tem 14 peças soltas, em um total de 40. A origem é o assentamento, com argamassa em uma face só. Não há sinal de uso inadequado.\nO reparo indicado é refazer o piso dos dois cômodos, com argamassa na base e no verso das peças.';
  }
  if (doc === 'con') {
    v.cliente = { ...v.cliente, tratamento: 'Sra.', nome: 'Helena Exemplo Ramos', repr: '' }; v.imovel = { ...v.imovel, tipo: 'apartamento', unidade: 'Apto 101' }; P.assunto = 'Estado do apartamento 101 na devolução das chaves'; v.vistoria.acompanhantes = 'a contratante e o locatário Pedro Exemplo'; P.refs = 'NBR 13752'; v.opcionais.croqui = x.croqui !== false; v.equipamentos = ['cel', 'trena', 'umid', 'fiss'];
    cap('imo', 'Apartamento de dois dormitórios no 10º andar, com cerca de 70 m². O piso é cerâmico, as paredes têm pintura e as janelas são de alumínio. No dia da vistoria estava vazio, com água e energia ligadas.');
    ct('Furos na parede', 'sala, parede da televisão, entre 1,10 m e 1,40 m do piso', 'Seis furos sem massa, em duas linhas. A pintura em volta está lascada.', [await F('furos na parede', 'Seis furos em duas linhas'), await F('detalhe do furo', 'Pintura lascada em volta do furo')], { medida: '8', unidade: 'mm', croqui: { x: 0.12, y: 0.3 } });
    ct('Mancha no teto', 'banheiro, teto, sobre o box', 'Mancha amarelada, seca ao toque, com borda escura e cerca de 60 cm de largura. A leitura do medidor de umidade foi igual dentro e fora da mancha.', [await F('mancha no teto', 'Mancha com borda escura')], { croqui: { x: 0.72, y: 0.5 } });
    ct('Vidro trincado', 'cozinha, janela, folha da esquerda', 'Trinca de ponta a ponta no vidro, partindo do canto inferior. O vidro está preso e a folha corre.', [await F('vidro trincado', 'Trinca de ponta a ponta')], { croqui: { x: 0.1, y: 0.75 } });
    ct('Rodapé solto', 'corredor, lado direito, junto à porta do banheiro', 'Três peças do rodapé soltas, guardadas no armário da cozinha, sem quebra.', [await F('rodapé solto', 'Trecho sem as peças do rodapé'), await F('peças guardadas', 'Peças guardadas no armário')], { medida: '1,35', unidade: 'm', croqui: { x: 0.52, y: 0.6 } });
    cap('fic', 'As fichas seguem o percurso da vistoria, da entrada para os dormitórios.'); cap('nex', '- Armário do dormitório 2: trancado, sem a chave no dia.\n- Ar-condicionado do dormitório 1: não foi ligado, porque o controle não estava no local.'); if (v.opcionais.croqui) v.planta = await plantaTeste();
  }
  if (doc === 'rel') {
    P.assunto = 'Terceira visita de acompanhamento da recuperação da fachada'; v.vistoria.data = '2026-12-15'; v.vistoria.acompanhantes = 'o síndico José Exemplo e o encarregado da empresa contratada'; P.refs = 'NBR 13245'; P.docs = 'Contrato da obra e cronograma, revisão 1, de 20/11/2026.';
    cap('fei', 'A visita foi feita das 14h às 15h30, com acesso pelo balancim da fachada dos fundos. O objetivo foi conferir a base antes da pintura, do 4º ao 7º andar.\nA obra está no prazo do cronograma: a lavagem terminou e os reparos da argamassa estão em andamento.');
    ct('Reparo da argamassa ainda úmido', 'fachada dos fundos, 6º andar, entre as janelas', 'O reparo foi feito na véspera e está escuro e úmido. A pintura desse trecho precisa esperar a secagem.', [await F('reparo úmido', 'Reparo feito na véspera')], { medida: '0,80', unidade: 'm²' });
    ct('Fissura sem tratamento', 'fachada dos fundos, 5º andar, abaixo da janela da direita', 'Fissura já marcada na segunda visita, ainda sem abertura e sem selante.', [await F('fissura marcada', 'Fissura marcada na segunda visita'), await F('fissura no balancim', 'Vista geral do trecho')], { medida: '0,6', unidade: 'mm', requisito: 'Escopo do contrato, item 3.2' });
    ct('Proteção do piso incompleta', 'térreo, jardim dos fundos, sob o balancim', 'A lona cobre só metade da área abaixo do trabalho. Há respingos no piso.', [await F('lona no jardim', 'Lona cobrindo parte do jardim')]);
    cap('fic', ''); cap('nex', '- Fachada lateral: sem balancim montado no dia.'); cap('pro', '- **Empresa contratada:** tratar a fissura da ficha [CT-02] e completar a proteção do piso [CT-03] até 18/12/2026.\n- **Empresa contratada:** esperar a secagem do trecho [CT-01] antes de pintar.\n- **Condomínio:** avisar os moradores do 4º ao 7º andar sobre a pintura.\n- **FMM:** voltar em 22/12/2026, antes da primeira demão.');
    P.conc = 'O trecho do 4º ao 7º andar ainda não está liberado para a pintura. Faltam os itens das fichas [CT-01] e [CT-02].';
  }
  if (doc === 'que') {
    P.assunto = 'Infiltração no teto do banheiro do apartamento 82'; P.proc = { num: await PROC(), vara: '3ª Vara Cível de Exemplo/SP', autor: 'Marina Exemplo Souza', reu: 'Condomínio Edifício Farol Fictício', perito: '', laudo: '', parte: 'Condomínio Edifício Farol Fictício, réu' }; v.imovel.unidade = 'Apto 82'; v.vistoria.data = ''; v.vistoria.acompanhantes = '';
    cap('caso', 'A autora relata umidade no teto do banheiro do apartamento 82 e atribui a origem à tubulação do condomínio. O apartamento 92 fica logo acima, com o box na mesma posição.\nOs quesitos abaixo procuram separar as duas origens possíveis: a tubulação de esgoto do prédio e o piso do box do apartamento 92.');
    q('reu', 'O piso do box do apartamento 92 foi testado com água? Informar a data, a duração, o volume aproximado e quem estava presente.', '', { mt: 'Mostra se a origem mais provável foi verificada.' }); q('reu', 'Qual foi a leitura de umidade no teto do banheiro do apartamento 82 antes e depois do teste, em quais pontos e com qual instrumento?', '', { mt: 'Transforma a resposta em medida.' }); q('reu', 'A tubulação de esgoto foi testada separadamente do box? Qual foi o resultado?', '', { mt: 'Separa as duas origens.' });
    q('reu', 'Qual é o caimento do piso do box do apartamento 92, medido em pelo menos três pontos?', ''); q('reu', 'Existe impermeabilização sob o piso do box? Como isso foi verificado?', ''); q('reu', 'Que reparo elimina a entrada de água, e em qual local ele precisa ser feito?', '');
  }
  Object.assign(P, x.P || {}); return v;
}

// ---------- busca única ----------
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], ate = async (f, ms = 6000) => { const t = Date.now(); let r; while (!(r = await f()) && Date.now() - t < ms) await pausa(40); return r; };
const caderno = () => { const Q = { ok: 0, erros: [] }; return [Q, (t, ok, x) => { if (ok) Q.ok++; else Q.erros.push(`${t}${x === undefined ? '' : ` → ${typeof x === 'string' ? x : JSON.stringify(x)}`}`.slice(0, 500)); }]; };
const poe = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
export async function busca() {
  const [Q, ve] = caderno(), T40 = await import('./teste_v40.js'), T37 = await import('./teste_v37.js'), B = await import('../js/busca.js'), cfg = await import('../js/config.js'), n0 = erros.length, emp = localStorage.getItem('fmm-empresa');
  await limpar(); for (const d of ['par', 'ass', 'per', 'con', 'rel', 'que']) await gravar(await parecer(d)); await gravar(await compra()); await T40.semear(); await T37.semearDia(); await T37.semearContas();
  const x = structuredClone(await db.lerVistoria('t40-insp')); x.id = 't41-fora'; x.numero = '777/2026'; x.lixo = new Date().toISOString(); x.ncs = []; await db.salvarVistoria(x, true, true);
  const E = cfg.ler(), m0 = E.modelos; E.modelos = T37.MODELOS.map((m, i) => ({ ...m, id: `t41-m${i}` })); cfg.salvar(E);
  try {
    // o que a pessoa escreveu
    const pd = q => B.pedido(q).ps.map(w => w.r).join('|'), num = q => B.pedido(q).n;
    ve('plural', pd('trincas infiltrações portas') === 'trinca|infiltrac|porta', pd('trincas infiltrações portas')); ve('palavras de ligação ficam de fora', pd('infiltração na garagem do prédio') === 'infiltracao|garagem|predio', pd('infiltração na garagem do prédio')); ve('só palavra de ligação', pd('de') === 'de');
    ve('data: dia e mês inteiros', pd('22/12/2026') === '22 |12 |2026', pd('22/12/2026')); ve('só números', num('(13) 90000-0002') === '13900000002' && num('R$ 1.250,50') === '125050' && !num('laudo 041/2026') && !num('950'));
    const mk = (t, q) => B.marcas(t, B.pedido(q)).map(([s, on]) => (on ? `[${s}]` : s)).join('');
    ve('marca sem acento e no plural', mk('Infiltração e INFILTRAÇÕES', 'infiltracoes') === '[Infiltraç]ão e [INFILTRAÇÕES]', mk('Infiltração e INFILTRAÇÕES', 'infiltracoes')); ve('número não marca parte de outro', mk('dia 22, R$ 220,00', '22/12') === 'dia [22], R$ 220,00', mk('dia 22, R$ 220,00', '22/12'));
    ve('letra com acento separado', mk('ma\u0303o', 'mão') === '[mão]', mk('ma\u0303o', 'mão')); ve('telefone marca inteiro', mk('(13) 90000-0002', '900000002') === '[(13) 90000-0002]');
    // na tela
    location.hash = '#/'; await pausa(300); location.hash = '#/busca'; await ate(() => $('#bq')); ve('abre vazia, com o cursor no campo', $('#bq').value === '' && document.activeElement === $('#bq') && $('#bx').hidden, document.activeElement?.id); await pausa(700); ve('explica o que faz', /só o que está neste aparelho/.test($('#br').innerText));
    const di = async q => { poe($('#bq'), q); await pausa(170); return { n: parseInt($('#bn').textContent) || 0, g: $$('#br section h2').map(h => h.firstChild.textContent.trim()), l: $$('#br .bu').map(b => ({ h: b.getAttribute('href') || `${b.dataset.ab}:${b.dataset.id}`, t: b.innerText })) }; };
    const tem = (r, h) => r.l.some(y => (h instanceof RegExp ? h.test(y.h) : y.h === h));
    const acha = async (t, q, ok) => { const r = await di(q); let k = false; try { k = ok(r); } catch { /* sem resultado */ } ve(`"${q}": ${t}`, k, { n: r.n, g: r.g, l: r.l.slice(0, 3) }); };
    await acha('laudo pelo número', '041/2026', r => r.n === 1 && r.l[0].h === '#/v/t41-compra'); await acha('número com a palavra junto', 'laudo 041', r => r.n === 1 && tem(r, '#/v/t41-compra'));
    await acha('processo com pontuação', '0000000-92.2026.8.26.0000', r => tem(r, '#/v/t41-per/assunto')); await acha('processo sem pontuação', '00000009220268260000', r => tem(r, '#/v/t41-per/assunto'));
    await acha('telefone sem pontuação', '900000002', r => r.n === 2 && r.l.every(y => /\/contatos\//.test(y.h))); await acha('função no feminino', 'zeladora flores', r => r.n === 1 && /José Fictício/.test(r.l[0].t));
    await acha('o nome do cliente traz a ficha dele, e não cada tarefa e cada valor', 'exemplo flores', r => r.g[0] === 'Clientes, imóveis e contatos' && !r.g.includes('Tarefas') && !r.g.includes('Financeiro'));
    await acha('valor', '1.250,50', r => r.n === 2 && r.l.every(y => y.h.startsWith('fin:'))); await acha('mês', 'dezembro de 2026', r => r.g.length === 5 && r.g[0] === 'Laudos, pareceres e croquis'); await acha('dia', '22/12/2026', r => tem(r, '#/v/t41-compra') && r.l.filter(y => y.h.startsWith('fin:')).every(y => y.t.includes('22/12/2026')));   // as contas de exemplo têm datas contadas a partir de hoje: em alguns dias, uma cai nesta data
    await acha('documento do imóvel', 'avcb', r => r.l[0].h === '#/c/t40-c1/docs/t40-e1'); await acha('documento vencido', 'vencido elevadores', r => tem(r, '#/c/t40-c1/docs/t40-e1'));
    await acha('quesito abre no lugar', 'caimento box', r => tem(r, /^#\/v\/t41-que\/cap\/[^/]+\/[^/]+$/)); await acha('legenda de foto', 'guarda-corpo trena', r => tem(r, '#/v/t41-compra/nc/t41-n7')); await acha('uma palavra na ficha, outra no trabalho', 'infiltração santos', r => r.n >= 4 && r.g.includes('Demandas e visitas') && r.g.includes('Fichas'));
    await acha('demanda pelo código', 'd-002', r => tem(r, '#/a/t40-s1/d/t40-d2')); await acha('o nome do grupo ajuda', 'visita mar', r => tem(r, '#/a/t40-s1/visitas/t40-v2')); await acha('excluído', '777/2026', r => r.n === 1 && r.g[0] === 'Excluídos'); await acha('tela do app', 'pix', r => tem(r, '#/empresa/dados'));
    await acha('meio da palavra, quando nada começa assim', 'permeabiliza', r => r.n > 2); await acha('nada', 'zzzz', r => !r.n && /Nada encontrado/.test($('#br').innerText)); await acha('uma letra', 'x', r => !r.n && /mais uma letra/.test($('#br').innerText));
    // janelas, grupos e teclado
    await di('modelo tomada'); $('[data-ab="mod"]').click(); await pausa(250); ve('modelo abre em janela', $('.modal [data-f="titulo"]')?.value === 'Tomada sem energia'); $$('.modal').forEach(y => y.remove());
    await di('calibrar medidor'); $('[data-ab="age"]').click(); await pausa(250); poe($('.modal [data-f="titulo"]'), 'Calibrar o termômetro'); $$('.modal button').find(b => /salvar/i.test(b.textContent)).click(); await pausa(600); ve('mudou na janela, mudou na busca', (await di('termômetro calibrar')).n === 1 && !$('.modal'));
    await di('dezembro'); ve('grupos no filtro', $$('#bg button').some(b => /Financeiro/.test(b.textContent)) && $('#bg .on').textContent === 'Tudo'); $('[data-mais="fin"]').click(); await pausa(150); ve('ver os outros', $$('#br section').length === 1 && $$('#br .bu').length > 4 && $('#bg .on').textContent.startsWith('Financeiro') && document.activeElement === $$('#br .bu')[4]); $('[data-bg=""]').click(); await pausa(100); ve('volta a tudo', $$('#br section').length > 3);
    await di('marta'); $('#bq').focus(); $('#bq').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await pausa(120); ve('Enter vai para o primeiro resultado', document.activeElement === $('#br .bu')); $('#bx').click(); await pausa(180); ve('limpar', $('#bq').value === '' && document.activeElement === $('#bq') && $('#bx').hidden && !$('#br .bu'));
    // ir e voltar
    await di('goteiras jardim'); $('#br a').click(); await ate(() => !$('#bq')); await pausa(400); ve('a seta do trabalho volta para a busca', $('.topo .voltar').getAttribute('href') === '#/busca'); $('.topo .voltar').click(); await ate(() => $('#bq') && $('#br .bu')); ve('volta com o que foi escrito', $('#bq').value === 'goteiras jardim');
    // quem já estava no trabalho e abre a busca pelo menu também volta para a busca
    const tv = $('#br a').getAttribute('href'); location.hash = '#/'; await ate(() => !$('#bq')); await pausa(300); location.hash = tv; await ate(() => $('.topo .voltar')); await pausa(300); location.hash = '#/busca'; await ate(() => $('#bq')); await pausa(400); await di('goteiras jardim'); $('#br a').click(); await ate(() => !$('#bq')); await pausa(400);
    ve('também quando o trabalho já tinha sido aberto', $('.topo .voltar').getAttribute('href') === '#/busca'); $('.topo .voltar').click(); await ate(() => $('#bq') && $('#br .bu'));
    ve('nada do que foi escrito fica guardado', !/goteiras/i.test(location.href + JSON.stringify(localStorage) + JSON.stringify(sessionStorage)));
    location.hash = '#/'; await ate(() => $('#busca')); await pausa(300); poe($('#busca'), 'goteiras'); ve('atalho na lista', !$('#tudo').hidden); $('#tudo a').click(); await ate(() => $('#br .bu')); ve('leva o texto da lista', $('#bq').value === 'goteiras');
    location.hash = '#/clientes'; await ate(() => !$('#bq')); await pausa(300); $('#menu a[href="#/busca"]').click(); await ate(() => $('#bq')); ve('pelo menu, começa vazia', $('#bq').value === '');
    // valores escondidos
    const oc = localStorage.getItem('fmm-oculta'); localStorage.setItem('fmm-oculta', '1'); location.hash = '#/'; await pausa(300); location.hash = '#/busca'; await ate(() => $('#bq')); await pausa(500);
    ve('valor escondido não acha nem aparece', !(await di('1.250,50')).n && !(await di('segunda parcela')).l.some(y => /R\$/.test(y.t))); oc === null ? localStorage.removeItem('fmm-oculta') : localStorage.setItem('fmm-oculta', oc);
  } catch (e) { Q.erros.push(`parou: ${String(e.stack).slice(0, 400)}`); }
  $$('.modal').forEach(m => m.remove()); E.modelos = m0; cfg.salvar(E); localStorage.setItem('fmm-empresa', emp); location.hash = '#/gestao'; await pausa(400); await db.excluirVistoria('t41-fora'); await limpar(); await T40.limpar(); await T37.limpar();
  if (erros.length > n0) Q.erros.push(`erros na tela: ${erros.slice(n0).join(' · ')}`); return Q;
}

// ---------- troca de tipo: um trabalho trocado tem de ficar igual a um começado no tipo certo ----------
// as trocas entre os tipos antigos estão em teste_v37.js; aqui, as que saem ou chegam no laudo de compra e no parecer
import { CHECK, PARECERES } from './laudos_teste.js';
const NOMES = { recebimento: /recebimento de im/i, obra: /recebimento de obra/i, areas: /áreas comuns/i, inspecao: /^Inspeção/i, cautelar: /cautelar de vizinhança: edifi/i, via: /cautelar de vizinhança: via/i, patologia: /Investigação/i, compra: /compra/i, locacao: /locação/i, parecer: /^Parecer/i }, ehP = t => PARECERES.includes(t);
export async function novoTrabalho(t) {
  await ir('#/nova', 250); const k = ehP(t) ? 'parecer' : t === 'via' ? 'cautelar' : t; $(`[data-tl="${k}"]`).click(); await ate(() => (['parecer', 'cautelar', 'locacao'].includes(k) ? jan() : /#\/v\//.test(location.hash)), 2000); if (k === 'locacao') $('[data-fl="ent"]').click();
  if (ehP(t)) $(`[data-ep="${t}"]`).click(); else if (k === 'cautelar') mb(t === 'via' ? /via|rua/i : /edifica/i).click(); await ate(() => /#\/v\//.test(location.hash) && $('main'), 2000); await pausa(150); return location.hash.split('/')[2];
}
const limpo = v => { const { id, criadoEm, vez, por, atualizadoEm, ...x } = structuredClone(v); x.ambientes.forEach(a => { delete a.id; }); x.parecer?.caps.forEach(c => { delete c.id; }); return x; };
const difere = (a, b, p = '') => (typeof a !== 'object' || !a || !b || typeof b !== 'object' ? (JSON.stringify(a) === JSON.stringify(b) ? [] : [`${p}: ${JSON.stringify(a)?.slice(0, 60)} ≠ ${JSON.stringify(b)?.slice(0, 60)}`]) : [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => difere(a[k], b[k], `${p}.${k}`)));
export async function trocas(so = null) {
  const [Q, ve] = caderno(), novo = {}, n0 = erros.length, gravado = async id => { await ir(`#/v/${id}/dados`, 150); por('imovel.cidade', 'Santos/SP'); await pausa(420); return db.lerVistoria(id); };
  const usados = so || [...CHECK, ...PARECERES]; for (const t of usados) { const id = await novoTrabalho(t); novo[t] = limpo(await gravado(id)); await db.excluirVistoria(id); }
  for (const a of usados) for (const b of usados) {
    if (a === b || (ehP(a) && ehP(b)) || (![a, b].some(x => ehP(x) || ['compra', 'locacao'].includes(x)))) continue; const id = await novoTrabalho(a); await ir(`#/v/${id}/dados`, 150); $('#trocat').click(); await pausa(60);
    const op = $$('[data-tt]', jan()).find(x => NOMES[ehP(b) ? 'parecer' : b].test(x.innerText)); if (!op) { ve(`${a} → ${b}: opção na lista`, false, jan()?.innerText.slice(0, 200)); jan()?.remove(); await db.excluirVistoria(id); continue; }
    op.click(); await pausa(80); if (ehP(b)) { $(`[data-ep="${b}"]`, jan()).click(); await pausa(80); } if (jan()) { ve(`${a} → ${b}: sem nada preenchido, não pergunta`, false, jan().innerText.slice(0, 200)); jan().remove(); await db.excluirVistoria(id); continue; }
    await pausa(60); const d = difere(limpo(await gravado(id)), novo[b]); ve(`${a} → ${b}`, !d.length, d.slice(0, 4).join(' ; ')); await db.excluirVistoria(id);
  }
  // a data que alguém escolheu acompanha o trabalho; a que o app pôs sozinho não vira data de vistoria do parecer
  if (!so) {
    const id = await novoTrabalho('recebimento'); await ir(`#/v/${id}/dados`, 150); por('vistoria.data', '2026-12-02'); await pausa(420); $('#trocat').click(); await pausa(60); $$('[data-tt]', jan()).find(x => NOMES.parecer.test(x.innerText)).click(); await pausa(80); $('[data-ep="per"]', jan()).click(); await pausa(600);
    const v = await db.lerVistoria(id); ve('a data escolhida continua no laudo pericial', v.parecer?.doc === 'per' && v.vistoria.data === '2026-12-02', v.vistoria.data); await db.excluirVistoria(id);
  }
  await ir('#/', 300); if (erros.length > n0) Q.erros.push(`erros na tela: ${erros.slice(n0).join(' · ')}`); return Q;
}

// ---------- guardar: as fotos dos capítulos, as fichas e os PDFs do parecer e da compra na cópia, no arquivo e na lixeira ----------
export async function guardar() {
  const [Q, ve] = caderno(), T37 = await import('./teste_v37.js'), Cp = await import('../js/copia.js'), Arq = await import('../js/arquivar.js'), Lx = await import('../js/lixeira.js'), zip = (b, n) => new File([b], n, { type: 'application/zip' });
  const chaves = ['fmm-copia', 'fmm-pasta', 'fmm-mudou'].map(k => [k, localStorage.getItem(k)]), ids = ['t41-par', 't41-compra'], pega = id => db.lerVistoria(id), tem = async () => new Set(await db.chavesFotos()), uma = async (m, o) => (await Cp.partes(m, o).next()).value;
  await limpar();
  try {
    for (const v of [await parecer('par'), await compra()]) {
      const id = db.uid(); await db.salvarFoto(id, new Blob([`%PDF de mentira ${v.id} ${'x'.repeat(900)}`], { type: 'application/pdf' }));
      v.emitidoEm = '2026-12-22'; v.mudou = false; v.emitidos = [{ id, em: '2026-12-22T15:00:00.000Z', rev: 'R00', numero: v.numero, nome: `${v.id}.pdf`, tam: 20, ass: false, entregue: '2026-12-22T15:05:00.000Z' }]; await gravar(v);
    }
    const P0 = await pega(ids[0]), C0 = await pega(ids[1]), caps = P0.parecer.caps.flatMap(c => c.fotos || []).map(f => f.id), todas = [...new Set([P0, C0].flatMap(todasFotos))]; let t = await tem();
    ve('as fotos dos capítulos contam como do trabalho', caps.length > 3 && caps.every(id => todasFotos(P0).includes(id)), caps.length); ve('todas estão no aparelho', todas.every(id => t.has(id)) && t.size === todas.length, [todas.length, t.size]);
    // cópia completa e aparelho novo
    const antes = await T37.retrato(), c1 = await uma('tudo'), f0 = zip(c1.blob, 'copia.zip'); ve('a cópia leva todas', c1.ids.length === todas.length, [c1.ids.length, todas.length]);
    await T37.esvaziar(); let r = await Cp.abrir([f0]), f = await Cp.aplicar(r, false); ve('aparelho novo: tudo volta igual', !f.n && await T37.retrato() === antes, f);
    // uma foto de capítulo que se perdeu é percebida e volta pela cópia
    await db.excluirFoto(caps[0]); ve('foto de capítulo que falta é percebida', (await Cp.faltando()).n === 1, await Cp.faltando()); r = await Cp.abrir([f0]); await Cp.aplicar(r, false); ve('e volta pela cópia', !(await Cp.faltando()).n && await T37.retrato() === antes);
    // arquivar
    t = await tem(); ve('os dois podem ser arquivados', [P0, C0].every(v => Arq.podeArquivar(v, t))); const x = await uma('arquivo', { so: [P0, C0], limite: 4e9 }), f1 = zip(x.blob, 'laudos.zip'), c = await Arq.conferir(f1, new Set());
    ve('arquivo com todas as fotos e PDFs', x.ids.length === todas.length, [x.ids.length, todas.length]); ve('confere igual', c.bons.length === 2 && !c.nao.length, c.nao.map(n => n[1])); const l = await Arq.liberar(c.bons, 'laudos.zip'); t = await tem(); const P1 = await pega(ids[0]);
    ve('liberou os dois', l.n === 2 && !!P1.arq && !!(await pega(ids[1])).arq, l); ve('as fotos dos capítulos saíram, o PDF ficou', caps.every(id => !t.has(id)) && t.has(P1.emitidos[0].id)); ve('o texto e as citações continuam', JSON.stringify(P1.parecer) === JSON.stringify(P0.parecer) && JSON.stringify(P1.cit || {}) === JSON.stringify(P0.cit || {}));
    ve('arquivado não conta como foto que falta', !(await Cp.faltando()).n); r = await Cp.abrir([f0]); await Cp.aplicar(r, false); ve('a cópia antiga não desfaz o arquivo', !!(await pega(ids[0])).arq); r = await Cp.abrir([f1]); await Cp.aplicar(r, false); ve('o arquivo traz tudo de volta', await T37.retrato() === antes);
    // lixeira: fica fora da cópia, volta inteiro e, apagado de vez, só leva o que é dele
    const p = await pega(ids[0]); p.lixo = new Date().toISOString(); await db.salvarVistoria(p, true, true); const so = await Cp.idsDaCopia(); ve('o excluído fica fora da cópia', !caps.some(id => so.includes(id)) && so.length === new Set(todasFotos(C0)).size, so.length); await Lx.voltar(ids[0]); ve('volta da lixeira igual', await T37.retrato() === antes);
    await Lx.apagar(await pega(ids[0])); t = await tem(); ve('apagado de vez: nenhuma foto sobra solta', !todasFotos(P0).some(id => t.has(id)) && t.size === new Set(todasFotos(C0)).size, t.size); ve('o outro trabalho fica inteiro', todasFotos(C0).every(id => t.has(id)) && !(await Cp.faltando()).n);
  } finally { await limpar(); chaves.forEach(([k, x]) => (x === null ? localStorage.removeItem(k) : localStorage.setItem(k, x))); }
  ve('nada sobrou do teste', !(await db.chavesFotos()).length && !(await db.listarVistorias()).length); return Q;
}

// ---------- cadastro do cliente e cópia de dados entre trabalhos ----------
export async function cadastro() {
  const [Q, ve] = caderno(), R = await import('../js/clientes.js'), n0 = erros.length, novos = [], pega = id => db.lerVistoria(id), abre = async t => { const id = await novoTrabalho(t); novos.push(id); await ir(`#/v/${id}/dados`, 200); return id; };
  await limpar();
  try {
    // da compra para o cadastro, e de volta para outros tipos
    const v = await compra(); v.cliente = { ...v.cliente, tratamento: 'Sra.', nome: 'Marina Exemplo Souza', cpf: '', condicao: 'interessado' }; const l = [], { c, ed, novo } = R.cadastrar(v, l);
    ve('compra cria o cliente e o imóvel', novo && l.length === 1 && c.nome === v.cliente.nome && c.condicao === 'interessado' && ed.endereco === v.imovel.endereco && ed.unidade === v.imovel.unidade, [c.condicao, ed.endereco]); ve('documentos recebidos vão para o imóvel', ed.docs.matricula?.s === 'r' && ed.docs.iptu?.s === 'r' && !ed.docs.manual?.s, ed.docs);
    const d = t => ({ tipoLaudo: t, cliente: { nome: '', condicao: t === 'compra' ? 'interessado' : 'proprietario', tratamento: '' }, imovel: { tipo: 'apartamento' }, documentos: {}, vistoria: {}, pacotes: [], opcionais: {} });
    const w = d('recebimento'); R.paraLaudo(w, c, ed); ve('quem comprou não é "interessado" no recebimento', w.cliente.condicao === 'proprietario' && w.cliente.nome === c.nome, w.cliente.condicao);
    const y = d('compra'); R.paraLaudo(y, { ...c, condicao: 'proprietario' }, ed); ve('dono de outro imóvel é "interessado" na compra', y.cliente.condicao === 'interessado' && y.documentos.matricula && y.documentos.iptu, [y.cliente.condicao, y.documentos]); const z = d('compra'); R.paraLaudo(z, { ...c, condicao: 'representante' }, ed); ve('representante continua representante', z.cliente.condicao === 'representante');
    const p = await parecer('par'), x = R.cadastrar(p, l); ve('parecer cria o condomínio e o prédio', x.novo && x.c.perfil === 'cond' && x.ed.tipo === 'edificio' && x.ed.nome === p.imovel.empreendimento, [x.c.perfil, x.ed?.tipo]);
    // peças do mesmo processo: o contratante, o assunto e o processo vêm marcados
    await gravar(await parecer('ass')); let id = await abre('que'); const copia = async re => { const b = $$('button').find(k => /^Copiar de outr/.test(k.innerText.trim())); b.click(); await pausa(250); $$('[data-ap]', jan()).find(k => re.test(k.innerText)).click(); await pausa(200); };
    await copia(/apartamento 82|82/); ve('o que vem marcado', ['proc', 'imovel', 'cli'].every(k => $(`[data-lev="${k}"]`, jan())?.checked) && !$('[data-lev="caps"]', jan())?.checked, $$('[data-lev]', jan()).map(i => [i.dataset.lev, i.checked])); mb(/^Copiar$/).click(); await pausa(700); let a = await pega('t41-ass'), b = await pega(id);
    ve('quesitos com os dados do processo', b.parecer.proc.num === a.parecer.proc.num && b.parecer.proc.parte === a.parecer.proc.parte && b.parecer.assunto === a.parecer.assunto && b.cliente.nome === a.cliente.nome, b.parecer.proc); ve('nada escrito veio junto', !b.parecer.ques.length && !b.parecer.conc && !b.ncs.length && b.parecer.caps.every(k => !k.txt && !k.fotos.length));
    // de um recebimento para uma compra, e o contrário
    const rec = { ...base('rec', 'recebimento', '061/2026'), cliente: { tratamento: 'Sr.', nome: 'Paulo Exemplo', cpf: '', condicao: 'proprietario', telefone: '', email: '', repr: '' }, imovel: { tipo: 'apartamento', empreendimento: 'Residencial Maré Fictícia', unidade: 'Apto 12', construtora: 'Construtora Exemplo', endereco: 'Rua das Conchas, 50', cidade: 'Santos/SP', areaMemorial: '' } }; await gravar(rec);
    id = await abre('compra'); await copia(/Maré Fictícia/); const cli = $('[data-lev="cli"]', jan()); if (!cli.checked) cli.click(); mb(/^Copiar$/).click(); await pausa(700); b = await pega(id); ve('na compra, o dono de outro imóvel vira interessado', b.cliente.nome === 'Paulo Exemplo' && b.cliente.condicao === 'interessado' && b.imovel.endereco === rec.imovel.endereco && !b.imovel.construtora, [b.cliente, b.imovel.construtora]);
    await gravar(await compra()); id = await abre('recebimento'); await copia(/Farol|Exemplo, |compra/i); const cl = $('[data-lev="cli"]', jan()); if (cl && !cl.checked) cl.click(); mb(/^Copiar$/).click(); await pausa(700); b = await pega(id); ve('no recebimento, quem comprou não fica "interessado"', !!b.cliente.nome && b.cliente.condicao !== 'interessado', [b.cliente.nome, b.cliente.condicao]);
  } finally { jan()?.remove(); await ir('#/', 200); for (const id of novos) await db.excluirVistoria(id); await limpar(); }
  if (erros.length > n0) Q.erros.push(`erros na tela: ${erros.slice(n0).join(' · ')}`); return Q;
}
