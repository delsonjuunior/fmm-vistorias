// O que falta para emitir o laudo, com o endereço da tela e do campo que resolvem cada ponto.
// g: 'r' = faz falta no laudo; 'a' = vale conferir. O app avisa, mas quem decide emitir é o profissional.
import { progressoAmbiente, numerarNCs, nomeAmb, plantaDoAmb, ambientesOrdenados, prefixo, contarItens, nadaVerificado, semForn, docsRespondidos, preMarcadas, motivoContra, palavra, fotosEntrega } from './laudo.js';
import { docsDe, acharItem, instrumento, FISSUROMETRO, COM_MEDIDA } from './roteiro.js';
import { objetivos, respostaDe } from './objetivos.js';
import { ehInsp, ehInv, ehCompra, comPrioridade, resumoDocs, resumoManut, prazoDe, acimaDoTeto, evidencias, nomeEnsaio, codEnsaio, naoInspecionados, plural, listaTxt } from './analise.js';
import { ensaio, lerLinha, lerConjunto } from './ensaios.js';
import { tituloGeral } from './catalogo.js';
import { patamar, leiLocal } from './roteiro-inspecao.js';
import { faltasAuto } from './autovistoria.js';
import { porteDe, compararAreas } from './compra.js';
import { verificando, voltou, soTexto, resolvida, resultados, contradiz } from './revisao.js';
import { ehLoc, ehSaida, usoComercial, CAPACIDADE } from './roteiro-locacao.js';
import { partesLoc, contratou, ciencias, chavesDe, medidores, fotosSemPar, temAcab, ELEMENTOS, pedeMudanca, tipoMud } from './locacao.js';
import { nivelDe, posicao, semAcesso, jaComecou } from './cautelar.js';
import { classeFissura, acharAnom } from './roteiro-cautelar.js';
import { abertosDaFicha, temAberto, semConferir } from './ia.js';
import { faltasIdas } from './idas.js';
import { recebida, diaOrigem } from './origemfoto.js';
import { fotosGerais, semFotoDe, nomesPartes } from './fotosgerais.js';
import { ehPar, especie, usaProcesso, temVistoria, respondido, capPronto, capVazio, capFichas, titCap, semCitas, quesitosPorGrupo, processoConfere, normasSemLista } from './parecer.js';

const SECOES = [['dados', 'Dados'], ['itens', 'Checklist'], ['fichas', 'Fichas'], ['tec', 'Análise'], ['croqui', 'Croqui'], ['anexos', 'ART e fotos'], ['ass', 'Assinatura']];
const SEC_PAR = [['dados', 'Dados'], ['tec', 'Capítulos'], ['fichas', 'Fichas'], ['croqui', 'Croqui'], ['anexos', 'ART e fotos'], ['ass', 'Assinatura']];   // o parecer não tem checklist
const SEC_LOC = SECOES.map(([k, t]) => [k, k === 'tec' ? 'Chaves e ciência' : t]);
export const secoesDe = v => (ehPar(v) ? SEC_PAR : ehLoc(v) ? SEC_LOC : SECOES);

// o que falta na vistoria de locação: as partes, as chaves, os medidores e a ciência. A comparação de cada item está no local e na ficha
function daLocacao(v, por) {
  const L = v.loc, p = partesLoc(v), S = ehSaida(v), sai = L.fase === 'sai', vazio = s => !String(s ?? '').trim(), K = chavesDe(v), M = medidores(v), nomes = l => listaTxt(l.map(m => m.t.toLowerCase()));
  for (const [k, t] of [['locador', 'locador(a)'], ['locatario', 'locatário(a)']]) if (!p[k] && contratou(v) !== k) por('dados', 'a', `Nome do(a) ${t}`, `dados/loc.${k}`, 'sai na identificação e na página de ciência');
  if (!L.uso) por('dados', 'a', 'Uso do imóvel', 'dados/loc.uso', 'moradia, comércio ou temporada; no comércio, entram mais itens');
  if (!L.mob) por('dados', 'a', 'Como é alugado', 'dados/loc.mob', 'sem móveis, com parte deles ou mobiliado');
  const semQ = K.filter(c => vazio(sai ? c.dev : c.q)).length, semL = S ? M.filter(m => !vazio(m.m.ent) && vazio(m.m.sai)) : [], menor = M.filter(m => m.menor);
  if (!K.length) por('tec', 'a', 'Chaves e controles', 'entrega/chaves', 'nenhuma na lista', AQUI); else if (semQ) por('tec', 'a', 'Chaves e controles', 'entrega/chaves', `${semQ} sem a quantidade${sai ? ' devolvida' : ''}`, AQUI);
  if (semL.length) por('tec', 'a', 'Leitura dos medidores', 'entrega/medidores', `falta a de agora: ${nomes(semL)}`, AQUI); else if (!M.some(m => !vazio(sai ? m.m.sai : m.m.ent))) por('tec', 'a', 'Leitura dos medidores', 'entrega/medidores', 'nenhuma leitura', AQUI);
  if (menor.length) por('tec', 'a', 'Leitura dos medidores', `entrega/med-${menor[0].k}`, `a de agora é menor que a da entrada: ${nomes(menor)}`, AQUI);
  if (usoComercial(v) && !CAPACIDADE.some(([k]) => !vazio(L.cap[k]))) por('tec', 'a', 'Capacidade instalada', 'entrega/capacidade', 'energia, ar-condicionado, água e gás', AQUI);
  const c = L.cie === 'nao' ? [] : ciencias(v), ass = c.filter(x => x.img).length; if (ass && ass < c.length) por('tec', 'a', 'Ciência das partes', 'conc/ciencia', `${ass} de ${c.length} assinaram na tela; quem falta sai com a linha em branco`);
}
// num local da locação: o que falta além dos itens, numa linha só
function doLocal(v, a, visto) {
  const S = ehSaida(v), l = [], est = temAcab(a) && visto ? ELEMENTOS.filter(([k]) => !a.acab?.[k]?.e).length : 0, bens = (a.bens || []).filter(b => (S && b.ent ? !b.r : !b.e)).length, f = S && visto ? fotosSemPar(a).length : 0;
  if (f) l.push(['pares', `${plural(f, 'foto da entrada', 'fotos da entrada')} sem a de agora`]);
  if (est) l.push(['acab', est === ELEMENTOS.length ? 'acabamentos sem o estado' : `${plural(est, 'acabamento', 'acabamentos')} sem o estado`]);
  if (bens) l.push(['bens', `${plural(bens, 'móvel', 'móveis')} sem resposta`]);
  return l;
}

// o que falta na vistoria para compra: negócio, documentos, áreas, mudanças e limites
function daCompra(v, por, UMA) {
  const K = v.compra, vazio = s => !String(s || '').trim(), algum = o => Object.values(o || {}).some(s => !vazio(s));
  if (!K.fase) por('dados', 'a', 'Fase da compra', 'negocio/compra.fase', 'muda as recomendações do fim');
  if (!K.ocup) por('dados', 'a', 'Como estava o imóvel', 'negocio/compra.ocup', 'vazio, com móveis ou habitado', UMA);
  if (!algum(K.anam)) por('dados', 'a', 'Histórico informado', 'negocio/compra.anam.tempo', 'pergunte ao vendedor, ao morador ou ao corretor', UMA);
  else if (vazio(K.inf)) por('dados', 'a', 'Quem informou o histórico', 'negocio/compra.inf');
  if (!algum(K.areas)) por('dados', 'a', 'Áreas', 'confronto/compra.areas.mat', 'nenhuma área digitada', UMA); else if (!compararAreas(v).length) por('dados', 'a', 'Áreas', 'confronto/compra.areas.mat', 'com uma área só, não há comparação');
  K.conf.forEach((x, i) => { const f = [vazio(x.o) && 'o que é diferente', vazio(x.d) && 'o que há nos documentos', vazio(x.l) && 'o que há no local'].filter(Boolean); if (f.length) por('dados', vazio(x.o) ? 'r' : 'a', vazio(x.o) ? `Diferença ${i + 1}` : x.o, `confronto/${x.id}`, `falta ${listaTxt(f)}`); });
  K.nver.forEach((x, i) => { if (vazio(x.t) || vazio(x.m)) por('tec', vazio(x.t) ? 'r' : 'a', vazio(x.t) ? `Ponto ${i + 1} sem verificar` : x.t, `limites/${x.id}`, vazio(x.t) ? 'sem dizer o que é' : 'sem o motivo'); });
  K.mud.forEach((x, i) => { const f = [vazio(x.t) && 'sem dizer qual é', !x.r && 'sem resposta', vazio(x.j) && 'sem a explicação'].filter(Boolean); if (f.length) por('tec', vazio(x.t) || !x.r ? 'r' : 'a', vazio(x.t) ? `Mudança ${i + 1}` : x.t, `mudancas/${x.id}`, f.join('; ')); });
}

// o que falta no parecer técnico. Só os pontos do local dependem de ter havido vistoria
const CAUSA = /\b(?:causad[oa]s? por|por causa d|provocad[oa]s? por|decorrentes? d|devido a|em raz[ãa]o d|recomenda-se|dever[áa] ser (?:refeit|trocad|reparad|substitu[ií]d))/i;   // no laudo de constatação, não cabe
function doParecer(v, x, por) {
  const P = v.parecer, E = especie(v), q = P.proc, doc = palavra(v), im = v.imovel, vi = v.vistoria, vist = temVistoria(v), vazio = s => !String(s || '').trim(), g0 = E.jud ? 'r' : 'a';
  const gAb = v.ia?.usos?.length ? 'r' : 'a', aberto = s => { const t = temAberto(semCitas(v, s)); return !t ? null : /excluída\]$/.test(t) ? ['r', `cita algo que foi excluído: ${t.slice(1, -1)}`] : [gAb, `falta completar ${t}`]; };
  const linha = (t, link, l) => { l = l.filter(Boolean); if (l.length) por('tec', l.some(x => x[0] === 'r') ? 'r' : 'a', t, link, l.map(x => x[1]).join('; ')); };
  if (vazio(v.cliente.nome) && P.doc !== 'per') por('dados', 'r', 'Nome do contratante', 'dados/cliente.nome');
  if (/\((a|ra)\)/.test(v.cliente.repr || '') && ['Empresa', 'Condomínio'].includes(v.cliente.tratamento)) por('dados', 'a', 'Representante do contratante', 'dados/cliente.repr', 'escreva a função sem o "(a)"');
  if (!vazio(v.cliente.nome) && vazio(v.cliente.tratamento)) por('dados', 'a', 'Tratamento do contratante', 'dados/trat', `Sr., Sra., Empresa ou Condomínio; enquanto faltar, o ${doc} usa só o nome`);
  if (x.docRuim) por('dados', 'a', 'CPF ou CNPJ', 'dados/cliente.cpf', 'os dígitos não conferem');
  if (soTexto(v) && vazio(v.revistoria.comp.desc)) por('dados', 'r', `O que mudou na revisão ${v.revisao}`, 'rev', `sai no histórico do ${doc}`);
  if (vazio(P.assunto)) por('dados', 'r', 'Assunto', 'assunto/parecer.assunto', 'sai na capa e na identificação');
  if (usaProcesso(v)) {
    if (vazio(q.num)) por('dados', g0, 'Número do processo', 'assunto/parecer.proc.num'); else if (processoConfere(q.num) === false) por('dados', 'a', 'Número do processo', 'assunto/parecer.proc.num', 'o dígito não confere');
    if (vazio(q.vara)) por('dados', 'a', 'Vara e comarca', 'assunto/parecer.proc.vara');
    if (vazio(q.autor) || vazio(q.reu)) por('dados', 'a', 'Partes do processo', `assunto/parecer.proc.${vazio(q.autor) ? 'autor' : 'reu'}`);
    if (E.jud && P.doc !== 'per' && vazio(q.parte)) por('dados', P.doc === 'ass' ? 'r' : 'a', 'Parte para quem vocês trabalham', 'assunto/parecer.proc.parte');
    if (P.doc === 'ass') { if (vazio(q.perito)) por('dados', 'a', 'Perito do juízo', 'assunto/parecer.proc.perito'); if (vazio(q.laudo)) por('dados', 'a', 'Laudo analisado', 'assunto/parecer.proc.laudo', 'data e folhas'); }
  }
  if (!P.vist) por('dados', 'r', 'Houve vistoria do local?', 'dados/parecer.vist', `o ${doc} precisa dizer se você foi ao local`);
  if (vist) {
    if (vazio(vi.data)) por('dados', 'r', 'Data da vistoria', 'dados/vistoria.data');
    faltasIdas(v).forEach(([g, t, link, det]) => por('dados', g, t, link, det));
    if (vazio(im.endereco)) por('dados', 'a', 'Endereço do local', 'dados/imovel.endereco');
    if (vazio(vi.acompanhantes)) por('dados', 'a', 'Quem acompanhou a vistoria', 'dados/vistoria.acompanhantes', 'se ninguém acompanhou, escreva isso', AQUI);
  }
  // capítulos: o que ficou vazio não sai no documento
  if (nadaVerificado(v)) por('tec', 'r', 'Nenhum capítulo escrito', '', 'sem isso não há conclusão, e o app gera só a prévia');
  if (P.doc === 'per') [['met', 'Método'], ['ana', 'Análise técnica']].forEach(([m, t]) => { if (!P.caps.some(c => c.m === m)) por('tec', 'a', t, '', 'o Código de Processo Civil (art. 473) pede no laudo pericial; confira se está em outro capítulo'); });
  for (const c of P.caps) {
    const cap = `cap/${c.id}`, pede = P.doc === 'per' && ['met', 'ana'].includes(c.m), mudas = c.fotos.filter(f => vazio(f.leg)).length;
    if (vazio(c.t) && !capVazio(v, c)) por('tec', 'r', 'Capítulo sem título', cap);
    if (c.k === 'txt') linha(titCap(c), `${cap}/${vazio(c.txt) || !mudas ? 'txt' : 'fotos'}`, [vazio(c.txt) && [pede ? 'r' : 'a', c.fotos.length ? 'tem fotos, mas não tem texto' : pede ? 'o Código de Processo Civil (art. 473) pede no laudo pericial' : `vazio: não sai no ${doc}`],
      aberto(c.txt), mudas && ['a', `${plural(mudas, 'foto', 'fotos')} sem legenda`], P.doc === 'con' && CAUSA.test(c.txt) && ['a', 'parece falar de causa ou de solução, que não cabem no laudo de constatação']]);
    if (c.k === 'ques') {
      if (!P.ques.length) por('tec', ['per', 'que'].includes(P.doc) ? 'r' : 'a', titCap(c), cap, P.doc === 'per' ? 'copie os quesitos do processo; se não houver, remova o capítulo' : `nenhum quesito: não sai no ${doc}`);
      const gs = quesitosPorGrupo(v); gs.forEach(g => g.l.forEach(({ q: x, n }) => linha(`${gs.length > 1 ? `${g.t}, nº` : 'Quesito'} ${n}`, `${cap}/${x.id}`, [vazio(x.p) && ['r', 'sem a pergunta'], !vazio(x.p) && !respondido(v, x) && [P.doc === 'ass' ? 'a' : 'r', P.doc === 'ass' ? 'sem a posição e sem comentário' : 'sem resposta'], aberto(x.r)])));
    }
    if (c.k === 'fichas') linha(titCap(c), cap, [!v.ncs.length && [P.doc === 'con' ? 'r' : 'a', vazio(c.txt) ? `nenhuma ficha: não sai no ${doc}` : 'nenhuma ficha'], aberto(c.txt)]);
  }
  linha('Objetivo', 'assunto/obj', [aberto(P.obj)]); linha('Limites', 'assunto/parecer.lim', [aberto(P.lim)]);
  if (E.conc) linha('Conclusão', 'conc/txt', [vazio(P.conc) && E.conc === 'r' && ['r', 'sem texto'], aberto(P.conc), P.doc === 'con' && CAUSA.test(P.conc) && ['a', 'parece falar de causa ou de solução, que não cabem no laudo de constatação']]);
  if (['ass', 'per'].includes(P.doc) && vazio(P.docs)) por('tec', 'a', 'Documentos analisados', 'refs/docs', 'a lista está vazia');
  const fora = normasSemLista(v); if (fora.length) por('tec', 'a', fora.length > 1 ? 'Normas fora da lista' : 'Norma fora da lista', 'refs/refs', `${listaTxt(fora)}: ${fora.length > 1 ? 'citadas' : 'citada'} no texto`);
  // fichas
  const nums = numerarNCs(v), croqui = v.opcionais.croqui && capFichas(v), pl = v.planta || (v.pavs || []).some(p => p.planta), qIA = semConferir(v); if (qIA) por('tec', 'a', 'Textos com apoio de IA', 'ia', `${qIA} ainda não ${qIA > 1 ? 'conferidos' : 'conferido'}`);
  for (const n of [...v.ncs].sort((a, b) => parseInt(nums[a.id].slice(3), 10) - parseInt(nums[b.id].slice(3), 10))) {
    const t = `${nums[n.id]} · ${n.titulo || 'sem título'}`, ab = abertosDaFicha(n)[0], l = [vazio(n.titulo) && ['r', 'titulo', 'sem título'], !n.fotos.length && ['r', 'fotos', 'sem foto', vist], vazio(n.local) && ['a', 'local', 'sem o local exato', vist], ab && [gAb, ab[0], `falta completar ${ab[1]}`],
      P.doc === 'con' && CAUSA.test(n.descricao) && ['a', 'descricao', 'parece falar de causa ou de solução, que não cabem no laudo de constatação']].filter(Boolean).sort((x, y) => (y[0] === 'r') - (x[0] === 'r'));
    const um = (q2, loc) => (q2.length ? por('fichas', q2[0][0], t, `nc/${n.id}/${q2[0][1]}`, q2.map(x => x[2]).join('; '), loc) : {});
    um(l); Object.assign(um(l.filter(x => x[3]), AQUI), { so: true, nc: n.id });
    if (croqui && pl && !n.croqui) por('croqui', 'a', t, `nc/${n.id}/croqui`, 'sem marcação na planta', vist);
  }
  if (croqui && !pl) por('croqui', 'r', 'Planta ou croqui', 'planta', 'a opção está ligada, mas não há planta', vist);
}

// x: { docRuim: o CPF ou CNPJ digitado não confere; rt: nome do responsável técnico sem assinatura salva; semRT: o que falta no cadastro dele; numRep: outro laudo com o mesmo número; eqs: lista de equipamentos da empresa }
export const pendencias = (v, x = {}) => coletar(v, x).filter(p => !p.so);
// só o que depende de estar no local: é a lista da tela "Antes de sair do local"
// cada ambiente vira uma linha só, com tudo o que falta nele
export function noLocal(v) {
  const l = [], em = new Map();
  for (const p of coletar(v)) { if (!p.loc) continue; const k = /\/a\/[^/]+/.exec(p.link)?.[0], x = k && em.get(k); if (!x) { l.push(p); if (k) em.set(k, p); continue; } x.det += `; ${p.det}`; if (p.g === 'r') x.g = 'r'; }
  return l;
}

const AQUI = true;   // marca o que se resolve no local. p.so: aparece só na lista de antes de sair
function coletar(v, x = {}) {
  const out = [], raiz = `#/v/${v.id}`, por = (sec, g, t, link, det = '', loc = false) => { const p = { sec, g, t, link: `${raiz}/${link}`, det, loc }; out.push(p); return p; };
  const insp = ehInsp(v), inv = ehInv(v), compra = ehCompra(v), loc = ehLoc(v), sai = ehSaida(v), doc = palavra(v), caut = v.tipoLaudo === 'cautelar', via = caut && v.cautelar?.objeto === 'viario', op = v.opcionais || {}, im = v.imovel, vi = v.vistoria, pre = prefixo(v), rev = verificando(v);
  const vazio = s => !String(s || '').trim(), UMA = !rev || sai;   // UMA: depende do local só na primeira vistoria. Na revistoria, já veio do laudo anterior. A saída de locação é um laudo novo
  // dados
  if (vazio(v.numero) || /^0+\//.test(v.numero)) por('dados', 'r', `Número do ${doc}`, 'dados/numero', 'ainda está com o número provisório');
  else if (x.numRep) por('dados', 'a', `Número do ${doc}`, 'dados/numero', `o mesmo número está em outro trabalho: ${x.numRep}`);
  if (x.semRT) out.push({ sec: 'dados', g: 'r', t: 'Responsável técnico', det: x.semRT, link: '#/empresa/equipe' });
  if (ehPar(v)) { doParecer(v, x, por); equipamentos(v, x, out); fim(v, x, por, out, temVistoria(v)); return out; }
  if (vazio(v.cliente.nome)) por('dados', 'r', 'Nome do contratante', 'dados/cliente.nome');
  if (/\((a|ra)\)/.test(v.cliente.repr || '') && ['Empresa', 'Condomínio'].includes(v.cliente.tratamento)) por('dados', 'a', 'Representante do contratante', 'dados/cliente.repr', 'escreva a função sem o "(a)"');
  if (vazio(v.cliente.tratamento)) por('dados', 'a', 'Tratamento do contratante', 'dados/trat', `Sr., Sra., Empresa ou Condomínio; enquanto faltar, o ${doc} usa só o nome`);
  if (vazio(im.endereco)) por('dados', 'r', via ? 'Logradouro e trecho' : 'Endereço do imóvel', 'dados/imovel.endereco');
  if (vazio(vi.data)) por('dados', 'r', 'Data da vistoria', 'dados/vistoria.data');
  faltasIdas(v).forEach(([g, t, link, det]) => por('dados', g, t, link, det));
  if (vazio(im.cidade)) por('dados', 'a', 'Cidade e estado', 'dados/imovel.cidade');
  if (x.docRuim) por('dados', 'a', 'CPF ou CNPJ', 'dados/cliente.cpf', 'os dígitos não conferem');
  if (!caut && v.tipoLaudo === 'recebimento' && vazio(im.unidade)) por('dados', 'a', 'Unidade', 'dados/imovel.unidade');
  // respostas que só quem esteve no local pode dar: o app não marca nada sozinho
  const sf = semForn(v); if (sf.length) { const t = listaTxt(sf); por('dados', 'r', `${t.charAt(0).toUpperCase()}${t.slice(1)} no dia da vistoria`, 'dados/forn', `diga se ${sf.length > 1 ? 'estavam ligados' : 'havia ou não'}`, UMA); }
  if (!insp && docsDe(v).length && !docsRespondidos(v)) por('dados', 'a', 'Documentos recebidos', compra ? 'confronto/docsrec' : 'dados/docsrec', 'marque os recebidos ou "Nenhum documento"');
  if (preMarcadas(v).length) out.push({ sec: 'dados', g: 'a', t: 'Respostas que já vinham marcadas', det: 'este laudo começou numa versão que marcava algumas sozinha; confira', acao: 'conf' });
  equipamentos(v, x, out);
  if (caut) {   // o que a NBR 13752 (7.3.3.2) e a norma do IBAPE/SP pedem no laudo cautelar
    const K = v.cautelar, o = K.obra, n = nivelDe(v), am = new Set(v.ambientes.map(a => a.tipo)), junta = l => l.filter(Boolean).join(', ');
    if (vazio(o.desc)) por('dados', 'a', 'Obra vizinha: o que será executado', 'dados/cautelar.obra.desc');
    if (!rev && !o.situacao) por('dados', 'a', 'Situação da obra no dia da vistoria', 'dados/situacao', 'não começou, em demolição, em escavação…', AQUI);
    if (jaComecou(v) && o.inicio > vi.data) por('dados', 'a', 'Início da obra', 'dados/cautelar.obra.inicio', 'a data é depois da vistoria, mas a obra está marcada como já começada');
    if (!posicao(v) && !K.situacao?.img) por('dados', 'a', `Posição d${via ? 'a via' : 'o imóvel'} em relação à obra`, 'dados/situacao', 'a norma pede esse croqui no laudo', UMA);
    if (!via) {
      if (!n) por('dados', 'r', 'Nível da vistoria', 'dados/nivel', 'a norma pede que ele conste no laudo');
      else if (n === '1' && am.has('I')) por('dados', 'a', 'Nível da vistoria', 'dados/nivel', 'está no nível 1 (só por fora), mas há ambientes internos na lista');
      else if (n !== '1' && !am.has('I') && !semAcesso(v)) por('dados', 'a', 'Nível da vistoria', 'dados/nivel', `está no nível ${n}, mas não há ambiente interno na lista`);
      else if (n === '3' && !(am.has('T') && am.has('X'))) por('dados', 'a', 'Nível da vistoria', 'dados/nivel', 'o nível 3 inclui a cobertura e a área externa');
      const acab = Object.values(K.acab || {}).some(l => l.length), d = junta([!K.uso && 'uso', !K.ocupacao && 'ocupação', vazio(K.idade) && 'idade aparente', !K.estrutura && 'estrutura', !K.cobertura && 'cobertura', !K.padrao && 'padrão construtivo', !K.conservacao && 'conservação', n > '1' && !acab && 'acabamentos']);
      if (d) por('dados', 'a', 'Descrição do imóvel', 'dados/descimovel', `falta ${d}`, UMA);
      if (!K.acesso) por('dados', 'a', 'Acesso ao imóvel', 'dados/acesso', 'autorizado, recusado ou ninguém no local', AQUI);
      else if (semAcesso(v) && vazio(K.tentativas)) por('dados', 'a', 'Tentativas de contato', 'dados/cautelar.tentativas', 'datas e como foi feito');
      // contradição: o laudo diria que não houve entrada e, ao mesmo tempo, traria ambientes internos vistoriados
      const dentro = v.ambientes.filter(a => a.tipo === 'I' && Object.values(a.itens || {}).some(i => i?.s && i.s !== 'NA')).length;
      if (dentro && semAcesso(v) && n !== '1') por('dados', 'a', 'Acesso ao imóvel', 'dados/acesso', `está sem acesso ao interior, mas há ${dentro === 1 ? '1 ambiente interno vistoriado' : `${dentro} ambientes internos vistoriados`}`);
      else if (K.acesso === 'ok' && !K.assOcupante) por('dados', 'a', 'Assinatura do termo de acesso', 'dados/termo', 'de quem autorizou a entrada', AQUI);
    }
    if (!v.fotosObra?.length) por('anexos', 'a', 'Fotos da obra vizinha', 'fotosobra', 'terreno, limites e muros, vistos da rua', AQUI);
    if (!op.art) por('anexos', 'a', 'ART ou RRT', 'dados/opcionais.art', 'a norma pede a ART no laudo cautelar; ligue a opção e anexe');
  }
  if (voltou(v) && vazio(v.revistoria?.data)) por('dados', 'r', caut ? 'Data da nova vistoria' : 'Data da revistoria', 'rev');
  if (rev && caut && !v.revistoria?.fase) por('dados', 'a', 'Fase da obra vizinha', 'rev', 'durante ou depois da obra', AQUI);
  if (soTexto(v) && vazio(v.revistoria.comp.desc)) por('dados', 'r', `O que mudou na revisão ${v.revisao}`, 'rev', `sai no histórico do ${doc}`);
  if (insp) {
    const I = v.inspecao, D = resumoDocs(v), M = resumoManut(v), tp = Object.values(I.tip).filter(l => l?.length).length, an = Object.values(I.anam).filter(s => !vazio(s)).length;
    if (vazio(I.resp.nome)) por('dados', 'r', 'Responsável legal pela edificação', 'edif/inspecao.resp.nome');
    if (vazio(I.ocup) && vazio(I.habite)) por('dados', 'r', 'Início da ocupação ou Habite-se', 'edif/inspecao.ocup', 'define a idade da edificação');
    if (vazio(I.nPav)) por('dados', 'a', 'Número de pavimentos', 'edif/inspecao.nPav', '', UMA);
    if (vazio(im.areaMemorial)) por('dados', 'a', 'Área construída', 'edif/imovel.areaMemorial');
    if (!I.expo) por('dados', 'a', 'Ambiente em volta da edificação', 'edif/expo', 'litoral, urbana, industrial ou rural');
    if (!tp) por('dados', 'r', 'Descrição dos sistemas da edificação', 'edif/tip', 'marque o que existe em cada sistema', UMA); else if (tp < 6) por('dados', 'a', 'Descrição dos sistemas da edificação', 'edif/tip', `${tp} de 12 preenchidos`, UMA);
    if (!an) por('dados', 'a', 'Histórico informado', 'edif/inspecao.anam.queixas', 'reclamações, reparos e obras', UMA);
    const jaPed = D.sem.filter(x => x.r.ped).length;
    if (D.sem.length) por('dados', D.resp.length ? 'a' : 'r', 'Documentos', 'docs', `${D.resp.length ? `${D.sem.length} sem resposta` : 'nenhum documento respondido'}${jaPed ? `, ${jaPed} já ${jaPed > 1 ? 'pedidos' : 'pedido'}` : ''}`);
    if (M.sem.length) por('tec', 'r', 'Avaliação da manutenção', `manut/${M.sem[0].m.k}`, `${plural(M.sem.length, 'aspecto', 'aspectos')} sem resposta`);
    if (!I.usoEd.s) por('tec', 'r', 'Avaliação do uso', 'manut/uso', 'regular ou irregular');
    if (!I.prox.meses) por('tec', 'r', 'Data da próxima inspeção', 'conc/prox', 'a norma pede que ela conste na conclusão'); else if (vazio(I.prox.just)) por('tec', 'a', 'Justificativa da próxima inspeção', 'conc/inspecao.prox.just');
    if (leiLocal(im.cidade)?.cert && !I.cert) por('tec', 'r', 'Condição da edificação', 'conc', `exigida pela ${leiLocal(im.cidade).nome}`);
    const nao = naoInspecionados(v).filter(s => !s.motivos.length && vazio(I.sisObs[s.sis])); if (nao.length) por('tec', 'a', 'Sistemas não inspecionados', 'conc', `falta o motivo em ${nao.length}`);
    faltasAuto(v).forEach(p => por(...p));
    if (!op.art) por('anexos', 'r', 'ART ou RRT', 'dados/opcionais.art', 'exigida na inspeção predial; ligue a opção e anexe');
  }
  if (compra) daCompra(v, por, UMA); if (loc) daLocacao(v, por);
  if (inv) {
    const J = v.invest, at = J.hip.filter(h => h.st !== 'desc');
    if (!J.temas.length) por('dados', 'r', 'O que será investigado', 'relato/temas');
    if (vazio(J.motivo)) por('dados', 'r', 'Pedido do contratante', 'relato/invest.motivo');
    if (!Object.values(J.sint).some(s => !vazio(s))) por('dados', 'a', 'Descrição do sintoma', 'relato/invest.sint.cron', 'quando começou, onde aparece, o que piora', UMA);
    if (!J.hip.length) por('tec', 'r', 'Causas', 'causas', 'nenhuma causa analisada');
    J.hip.forEach((h, i) => {   // uma linha por causa, com tudo o que falta nela
      const l = [], ph = (g, det) => l.push({ g, det }), ativa = ['conf', 'prov'].includes(h.st);
      if (vazio(h.t)) ph('r', 'sem nome');
      if (h.st === 'conf' && !h.ens.length && !evidencias(h).length) ph('r', 'confirmada, mas sem ensaio nem evidência');
      if (ativa && !h.o) ph('r', 'sem a origem');
      if (h.st === 'desc' && !h.ens.length && !evidencias(h, 'con').length) ph('a', 'descartada, mas sem o motivo');
      if (ativa && !h.nt) ph('a', 'sem a natureza');
      if (h.st !== 'desc' && v.ncs.length && !h.ncs.length) ph('a', 'sem ligação com uma ficha');
      if (l.length) por('tec', l[0].g, vazio(h.t) ? `Causa ${i + 1}` : h.t, `causas/${h.id}`, l.map(x => x.det).join('; '));
    });
    const ligadas = new Set(at.flatMap(h => h.ncs)), soltas = J.hip.length ? v.ncs.filter(n => !ligadas.has(n.id)).length : 0;
    if (soltas) por('tec', 'a', 'Fichas sem causa', 'causas', `${plural(soltas, 'ficha', 'fichas')} sem ligação com uma causa`);
    if (!J.ens.length) por('tec', 'a', 'Ensaios e medições', 'ensaios', 'sem ensaio, a causa fica como hipótese');
    const leAuto = e => !!lerConjunto(e.tp, e.pts, e) || (e.pts || []).some(r => lerLinha(e.tp, r, e));   // sem resultado escrito, o laudo usa a leitura automática
    J.ens.forEach((e, i) => {
      const d = vazio(e.res) && !leAuto(e) ? ['r', 'sem o resultado', AQUI] : !e.ambId ? ['a', 'sem o local', AQUI] : ensaio(e.tp)?.ins && !v.equipamentos.includes(ensaio(e.tp).ins) && vazio(e.instr) && vazio(e.quem) ? ['a', 'sem o instrumento usado'] : vazio(e.res) ? ['a', 'o laudo usa a leitura automática, confira'] : null;
      if (d) por('tec', d[0], `${codEnsaio(i)} · ${nomeEnsaio(e)}`, `ensaios/${e.id}`, d[1], d[2]);
    });
    if (!J.trs.length && vazio(J.trExtra)) por('tec', at.some(h => ['conf', 'prov'].includes(h.st)) ? 'r' : 'a', 'Recuperação', 'terapia/trs', 'nenhum tratamento indicado');
    if (at.some(h => h.st !== 'conf') && !J.inv.length && vazio(J.invExtra)) por('tec', 'a', 'Investigação complementar', 'terapia/invest.invExtra', 'há causa sem confirmação');

    J.objs.forEach((o, i) => { if (vazio(o.t)) { if (!vazio(o.r)) por('tec', 'a', `Objetivo ${i + 1}`, 'relato/objs', 'há resposta sem o objetivo'); return; } const r = respostaDe(v, o), ab = temAberto(o.t) || temAberto(r); if (vazio(r) || ab) por('tec', 'r', `Objetivo ${objetivos(v).indexOf(o) + 1}`, ab && temAberto(o.t) ? 'relato/objs' : `conc/invest.objs.${i}.r`, vazio(r) ? 'sem resposta' : `falta completar ${ab}`); });
    J.ques.forEach((q, i) => { if (vazio(q.r) || temAberto(q.r)) por('tec', 'r', `Quesito ${i + 1}`, `conc/invest.ques.${i}.r`, vazio(q.r) ? 'sem resposta' : `falta completar ${temAberto(q.r)}`); });
  }
  // trecho entre colchetes não pode ir para o laudo; texto que veio da IA precisa de conferência
  const gAb = v.ia?.usos?.length ? 'r' : 'a', cAb = temAberto((v.inspecao || v.invest || v.compra || v.loc)?.conc), qIA = semConferir(v);
  if (cAb) por('tec', gAb, 'Conclusão', 'conc', `falta completar ${cAb}`);
  if (qIA) por('fichas', 'a', 'Textos com apoio de IA', 'ia', `${qIA} ainda não ${qIA > 1 ? 'conferidos' : 'conferido'}`);
  // checklist
  if (nadaVerificado(v)) { const it = !contarItens(v).ver; por(it ? 'itens' : 'fichas', 'r', it ? 'Nenhum item verificado' : 'Resultado da nova vistoria', it ? '' : 'rev', 'sem isso não há conclusão, e o app gera só a prévia'); }
  if (!v.ambientes.some(a => a.tipo !== 'G' && a.tipo !== 'P')) por('itens', 'r', via ? 'Nenhum trecho cadastrado' : insp || inv || compra || loc ? 'Nenhum local cadastrado' : 'Nenhum ambiente cadastrado', '', 'adicione na lista da vistoria', AQUI);
  for (const a of ambientesOrdenados(v)) {
    const p = progressoAmbiente(a, v), falta = p.total - p.feitos;
    if (falta) por('itens', 'r', nomeAmb(v, a), `a/${a.id}/itens`, `${falta} ${falta > 1 ? 'itens' : 'item'} sem resposta`, AQUI);
    const naoAv = Object.values(a.itens || {}).filter(i => i?.s === 'NA'), semMot = naoAv.filter(i => vazio(i.motivo)).length, contra = naoAv.filter(i => motivoContra(v, i.motivo));
    if (semMot) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/motivo`, `${compra || loc ? plural(semMot, 'item não verificado', 'itens não verificados') : plural(semMot, 'item não avaliado', 'itens não avaliados')} sem o motivo`, AQUI);
    if (contra.length) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/motivo`, `${plural(contra.length, 'item está', 'itens estão')} como "${contra[0].motivo}", mas em Dados consta que havia`, AQUI);
    if (a.tipo !== 'G' && a.tipo !== 'P') {   // ambiente em que nada pôde ser verificado (sem acesso) também não tem o que fotografar
      const visto = !!falta || Object.values(a.itens || {}).some(i => ['C', 'NC'].includes(i?.s)), sf = v.emitidoEm ? [] : semFotoDe(v, a), ql = loc ? doLocal(v, a, visto) : [];
      if (ql.length) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/${ql[0][0]}`, ql.map(x => x[1]).join('; '), AQUI);
      if (visto && !fotosGerais(a).length && ql[0]?.[0] !== 'pares') por('itens', 'a', nomeAmb(v, a), `a/${a.id}/foto`, 'sem foto geral', UMA);
      else if (visto && sf.length) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/foto`, `confira se as fotos mostram ${nomesPartes(sf)}`, UMA);
    }
    if (op.areas && !caut && COM_MEDIDA.includes(a.tipo) && !a.med?.ar && !(a.med?.l && a.med?.c)) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/medidas`, 'medição de áreas ligada, sem as medidas', UMA);
  }
  const am = v.amostra, nUn = (v.pavs || []).filter(p => p.tipo === 'unidade').length;
  if (am?.unidades?.length && nUn && nUn < Number(am.minimo)) por('itens', 'a', 'Amostra de unidades', 'pavs', `${nUn} de ${am.minimo}: abaixo do mínimo, e o laudo vai dizer isso`, UMA);
  // fichas
  const nums = numerarNCs(v), temPlanta = !!v.planta || (v.pavs || []).some(p => p.planta);
  for (const n of [...v.ncs].sort((a, b) => parseInt(nums[a.id].slice(3), 10) - parseInt(nums[b.id].slice(3), 10))) {
    const a = v.ambientes.find(y => y.id === n.ambId), t = `${nums[n.id]} · ${n.titulo || nomeAmb(v, a)}`;
    const l = [], pf = (g, alvo, det, loc = false, so = false) => l.push({ g, alvo, det, loc, so });   // uma linha por ficha, com tudo o que falta nela
    const fim = resolvida(v, n);   // já resolvida: a análise e as providências não saem mais no laudo
    if (vazio(n.titulo)) pf('r', 'titulo', 'sem título'); else if ((insp || inv || compra) && !n.titManual && !n.doc && tituloGeral(n.tec?.man, n.tec?.vs)) pf('a', 'vistos', 'título geral, marque o que foi visto', UMA || n.novaRev);
    if (!n.fotos.length && !n.doc) pf('r', 'fotos', 'sem foto', UMA || n.novaRev);   // ficha aberta por documento pendente não precisa de foto
    if (!caut && !fim && !n.doc && (!rev || n.novaRev) && vazio(n.medida)) { const it = acharItem(n.itemId); if (it?.medida) pf('a', 'medida', `sem a medida${it.instr ? ` (${it.instr})` : ''}`, AQUI, true); }
    if (insp && !fim) {
      const k = n.tec || {}, p = patamar(n);
      if (!k.origem) pf('r', 'origem', 'sem a origem');
      if (!p) pf('r', 'prioridade', 'sem a prioridade'); else if (prazoDe(n) === '') pf('r', 'prioridade', 'sem o prazo'); else if (acimaDoTeto(n)) pf('a', 'prioridade', 'prazo acima do limite da prioridade');
      if (!k.trs?.length && !k.ens?.length && vazio(k.rec)) pf('r', 'trat', 'sem recomendação');
      if (!k.causas?.length && vazio(k.causaTxt)) pf('a', 'causas', 'sem causa provável');
      if (!k.ok) pf('a', 'conferi', 'análise ainda não conferida');
    }
    if (compra && !fim) {
      const k = n.tec || {}, p = patamar(n);
      if (!p) pf('r', 'quando', 'sem dizer quando resolver');
      if (!k.trs?.length && !k.ens?.length && vazio(k.rec)) pf('r', 'trat', 'sem recomendação');
      if (!porteDe(n)) pf('a', 'porte', 'sem o tamanho do serviço');
      if (!k.ok) pf('a', 'conferi', 'análise ainda não conferida');
    }
    if (inv && !fim && vazio(n.tec?.conseq)) pf('a', 'efeito', 'sem a consequência');
    if (inv && !fim && comPrioridade(v)) { if (!patamar(n)) pf('a', 'prioridade', 'sem a prioridade, e outras fichas têm'); else if (prazoDe(n) === '') pf('a', 'prioridade', 'sem o prazo'); else if (acimaDoTeto(n)) pf('a', 'prioridade', 'prazo acima do limite da prioridade'); }
    if (caut && !via) { const an = acharAnom('edificacao', n.anom), cl = classeFissura(n.abertura); if (an?.fis && vazio(n.abertura) && (!rev || n.novaRev)) pf('a', 'abertura', 'sem a abertura', AQUI); if (an?.fis && cl && cl.k !== an.k) pf('a', 'titulo', `o tipo é ${an.t.toLowerCase()}, mas ${n.abertura} mm é ${cl.t.toLowerCase()}`); }
    if (pedeMudanca(v) && (sai ? n.novaRev || n.rev?.s === 'a' : true)) {
      if (!tipoMud(v, n)) pf('r', 'mudanca', sai && !n.novaRev ? 'sem dizer por que piorou' : 'sem o tipo da mudança', AQUI); else if (n.mud?.k === 'alt' && !n.mud.aut) pf('a', 'mudanca', 'sem dizer se foi autorizada');
      else if (n.mud?.aut === 'sim' && vazio(n.mud.doc)) pf('a', 'mudanca', 'sem o documento da autorização');
    }
    if (rev && !n.novaRev && !n.rev?.s) pf('r', 'revistoria', caut || sai ? 'sem a comparação' : 'sem o resultado da revistoria', AQUI);
    if (rev && !n.novaRev && n.rev?.s && !n.rev.em) {
      if (n.rev.s === 'x' && vazio(n.rev.obs)) pf('a', 'revistoria', 'sem o motivo de não ter sido verificada', AQUI);
      else if (n.rev.s !== 'x' && !n.rev.fotos?.length && !(sai && n.rev.s === 'n')) pf('a', 'revistoria', sai ? 'sem foto de agora' : 'sem foto da revistoria', AQUI);   // na saída, o que continua igual já aparece na foto do local
      if (contradiz(v, n)) pf('a', 'revistoria', `a medida aumentou, mas o resultado é "${resultados(v)[n.rev.s][0].toLowerCase()}"`, AQUI);
      if (insp && n.rev.s === 'a' && n.tec?.ini && prazoDe(n) === n.tec.ini.d) pf('a', 'prioridade', `${resultados(v).a[1]}, com a mesma prioridade e o mesmo prazo de antes`);
    }
    if (vazio(n.local) && !n.doc) pf('a', 'local', 'sem o local exato', AQUI);
    const ab = abertosDaFicha(n)[0]; if (ab) pf(gAb, ab[0], `falta completar ${ab[1]}`);
    l.sort((x, y) => (y.g === 'r') - (x.g === 'r')); const linha = (q, loc) => (q.length ? por('fichas', q[0].g, t, `nc/${n.id}/${q[0].alvo}`, q.map(x => x.det).join('; '), loc) : {});
    linha(l.filter(x => !x.so)); Object.assign(linha(l.filter(x => x.loc), AQUI), { so: true, nc: n.id });
    if (op.croqui && a && plantaDoAmb(v, a) && !n.croqui && !n.doc) por('croqui', 'a', t, `nc/${n.id}/croqui`, 'sem marcação na planta', UMA || n.novaRev);
  }
  if (op.croqui && !temPlanta) por('croqui', 'r', 'Planta ou croqui', 'planta', 'a opção está ligada, mas não há planta', UMA);
  fim(v, x, por, out, UMA); return out;
}

// o laudo só cita o instrumento da medida se ele estiver marcado
function equipamentos(v, x, out) {
  if (v.emitidoEm || v.eqOk || (ehPar(v) && !temVistoria(v))) return;
  const vazio = s => !String(s || '').trim(), eqs = x.eqs || [], usa = eqs.filter(e => v.equipamentos.includes(e.id)), med = v.ncs.flatMap(n => [!vazio(n.medida) && acharItem(n.itemId), v.tipoLaudo === 'cautelar' && !vazio(n.abertura) && FISSUROMETRO]);
  const falta = [...new Set(med.filter(it => it?.ins && instrumento(it, eqs) && !instrumento(it, usa)).map(it => it.instr))];
  out.push({ sec: 'dados', g: 'a', t: 'Equipamentos usados', det: falta.length ? `há medida que costuma pedir ${listaTxt(falta)}; marque o que foi usado` : `confirme a lista que sai no ${palavra(v)}`, acao: 'eq' });
}
// ART, fotos gerais, anexos e assinatura: iguais em todos os documentos
// fotos que não foram tiradas pela equipe: o documento precisa dizer de quem vieram e de quando são
function fotosRecebidas(v, por) {
  const de = (l, link) => (l || []).filter(recebida).map(f => [f, link]), l = [...(v.parecer?.caps || []).flatMap(c => de(c.fotos, `cap/${c.id}/fotos`)), ...v.ncs.flatMap(n => [...de(n.fotos, `nc/${n.id}/fotos`), ...de(n.rev?.fotos, `nc/${n.id}/fotos`)]), ...v.ambientes.flatMap(a => de(fotosGerais(a), `a/${a.id}/gerais`)),
    ...(v.invest?.ens || []).flatMap(e => de(e.fotos, `ensaios/${e.id}`)), ...(v.opcionais?.fotosImovel ? de(v.fotosImovel, 'fotos') : []), ...(v.tipoLaudo === 'cautelar' ? de(v.fotosObra, 'fotosobra') : []), ...(ehLoc(v) ? de(fotosEntrega(v), 'entrega') : [])];
  const quem = l.filter(([f]) => f.forn === 'out' && !String(f.fornQ || '').trim()), dia = l.filter(([f]) => !diaOrigem(f));
  if (quem.length) por('anexos', 'a', 'De quem são as fotos recebidas', quem[0][1], `${plural(quem.length, 'foto', 'fotos')} sem dizer de quem veio`);
  if (dia.length) por('anexos', 'a', 'Data das fotos recebidas', dia[0][1], `${plural(dia.length, 'foto', 'fotos')} sem o dia em que ${dia.length > 1 ? 'foram tiradas' : 'foi tirada'}`);
}
function fim(v, x, por, out, UMA) {
  const op = v.opcionais || {}, doc = palavra(v), insp = ehInsp(v), caut = v.tipoLaudo === 'cautelar', via = caut && v.cautelar?.objeto === 'viario', vazio = s => !String(s || '').trim();
  // Todo contrato de serviço de engenharia, até o verbal, precisa de ART (Lei 6.496/1977, arts. 1º a 3º)
  if (!op.art && !insp && !caut) por('anexos', 'a', 'ART ou RRT', 'dados/opcionais.art', `a lei pede ART em todo serviço de engenharia; para sair no ${doc}, ligue a opção`);
  if (op.art && vazio(v.responsavel.art)) por('anexos', 'r', 'Número da ART', 'art');
  if (op.art && !v.artFotos.length) por('anexos', 'r', 'PDF da ART', 'art', 'não foi enviado');
  if (op.fotosImovel && !v.fotosImovel.length) por('anexos', 'a', `Fotos gerais d${via ? 'a via' : insp ? 'a edificação' : ehPar(v) ? 'o local' : 'o imóvel'}`, 'fotos', 'a opção está ligada, mas não há foto', UMA);
  fotosRecebidas(v, por);
  (v.anexos || []).forEach((a, i) => { const nome = vazio(a.t) ? `${i + 1}º anexo` : `Anexo "${a.t}"`; if (!a.pags.length) por('anexos', 'a', nome, 'anexos', `sem páginas: não sai no ${doc}`); else if (vazio(a.t)) por('anexos', 'r', nome, 'anexos', 'sem título'); });
  // assinatura: não tem tela própria, é resolvida na tela de emissão
  if (!v.assinatura) out.push({ sec: 'ass', g: 'r', t: `Assinatura do ${doc}`, det: 'você assina ao gerar o PDF', acao: 'assinar' });
  if (x.rt) out.push({ sec: 'ass', g: 'a', t: `Assinatura de ${x.rt}`, det: 'responsável técnico, sem assinatura salva', acao: 'rt' });
}

// parecer: no lugar do checklist, os capítulos que já têm conteúdo
function doTexto(v, agora) {
  const P = v.parecer, cheio = s => String(s || '').trim() !== '', emit = !!v.emitidoEm, pedeConc = especie(v).conc === 'r', falta = P.caps.find(c => !capPronto(v, c));
  const tot = P.caps.length + (pedeConc ? 1 : 0), ok = P.caps.filter(c => capPronto(v, c)).length + (pedeConc && cheio(P.conc) ? 1 : 0), dados = cheio(P.assunto) && (cheio(v.cliente.nome) || P.doc === 'per');
  const prox = emit ? '' : !cheio(P.assunto) ? 'escrever o assunto' : !dados ? 'completar os dados' : falta ? (falta.k === 'ques' && P.ques.length ? 'responder os quesitos' : `preencher "${titCap(falta)}"`) : ok < tot ? 'escrever a conclusão' : 'conferir e emitir';
  return { grupo: emit ? 'emitido' : 'andamento', etapas: [dados ? 2 : 1, tot && ok === tot ? 2 : ok ? 1 : 0, emit ? 2 : 0], abertos: 0, pct: tot ? Math.round(100 * ok / tot) : 0, prox, dias: emit ? 0 : Math.floor((agora - new Date(v.atualizadoEm || v.criadoEm || agora).getTime()) / 864e5),
    tela: !cheio(P.assunto) ? '/assunto' : !dados ? '/dados' : prox === 'conferir e emitir' ? '/pend' : '' };
}
// Situação de um trabalho para a lista do início: etapa atual, o que fazer em seguida e se está parado
export function situacao(v, agora = Date.now()) {
  if (v.tipoLaudo === 'croqui') return { grupo: 'croqui', etapas: null };
  if (ehPar(v)) return doTexto(v, agora);
  const tot = v.ambientes.reduce((s, a) => { const p = progressoAmbiente(a, v); return [s[0] + p.feitos, s[1] + p.total]; }, [0, 0]);
  const temAmb = v.ambientes.some(a => a.tipo !== 'G' && a.tipo !== 'P'), rev = verificando(v);
  const dados = !!(String(v.cliente.nome || '').trim() && String(v.imovel.endereco || v.imovel.empreendimento || '').trim());
  const aVer = rev ? v.ncs.filter(n => !n.novaRev && !n.rev?.s).length : 0;
  const itens = temAmb && tot[0] === tot[1] && !aVer, emit = !!v.emitidoEm;
  const dias = Math.floor((agora - new Date(v.atualizadoEm || v.criadoEm || agora).getTime()) / 864e5);
  const prox = emit ? '' : !dados ? 'completar os dados' : !temAmb ? 'cadastrar os ambientes' : aVer ? (ehSaida(v) ? `comparar ${plural(aVer, 'ocorrência', 'ocorrências')} da entrada` : `verificar ${aVer} ${prefixo(v)} na revistoria`) : !itens ? `responder ${plural(tot[1] - tot[0], 'item', 'itens')}` : 'conferir e emitir';
  return { grupo: emit ? 'emitido' : 'andamento', etapas: [dados ? 2 : 1, itens ? 2 : tot[0] ? 1 : 0, emit ? 2 : 0], abertos: tot[1] - tot[0], pct: tot[1] ? Math.round(100 * tot[0] / tot[1]) : 0, prox, dias: emit ? 0 : dias, tela: !dados ? '/dados' : prox === 'conferir e emitir' ? '/pend' : aVer ? (ehSaida(v) ? '/mudou' : '/rev') : '' };
}
