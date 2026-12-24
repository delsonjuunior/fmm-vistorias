// O que falta para emitir o laudo, com o endereço da tela e do campo que resolvem cada ponto.
// g: 'r' = faz falta no laudo; 'a' = vale conferir. O app avisa, mas quem decide emitir é o profissional.
import { progressoAmbiente, numerarNCs, nomeAmb, plantaDoAmb, ambientesOrdenados, prefixo, contarItens, nadaVerificado, semForn, docsRespondidos, preMarcadas, motivoContra } from './laudo.js';
import { docsDe, acharItem, instrumento, FISSUROMETRO, COM_MEDIDA } from './roteiro.js';
import { ehInsp, ehInv, resumoDocs, resumoManut, prazoDe, acimaDoTeto, evidencias, nomeEnsaio, codEnsaio, naoInspecionados, plural, listaTxt } from './analise.js';
import { ensaio, lerLinha, lerConjunto } from './ensaios.js';
import { tituloGeral } from './catalogo.js';
import { patamar, leiLocal } from './roteiro-inspecao.js';
import { verificando, soTexto, resolvida, resultados, contradiz } from './revisao.js';
import { nivelDe, posicao, semAcesso, jaComecou } from './cautelar.js';
import { classeFissura, acharAnom } from './roteiro-cautelar.js';
import { abertosDaFicha, temAberto, semConferir } from './ia.js';
import { fotosGerais, semFotoDe, nomesPartes } from './fotosgerais.js';

export const SECOES = [['dados', 'Dados'], ['itens', 'Checklist'], ['fichas', 'Fichas'], ['tec', 'Análise'], ['croqui', 'Croqui'], ['anexos', 'ART e fotos'], ['ass', 'Assinatura']];

// x: { docRuim: o CPF ou CNPJ digitado não confere; rt: nome do responsável técnico sem assinatura salva; numRep: outro laudo com o mesmo número; eqs: lista de equipamentos da empresa }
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
  const insp = ehInsp(v), inv = ehInv(v), caut = v.tipoLaudo === 'cautelar', via = caut && v.cautelar?.objeto === 'viario', op = v.opcionais || {}, im = v.imovel, vi = v.vistoria, pre = prefixo(v), rev = verificando(v);
  const vazio = s => !String(s || '').trim(), UMA = !rev;   // UMA: depende do local só na primeira vistoria. Na revistoria, já veio do laudo anterior
  // dados
  if (vazio(v.numero) || /^0+\//.test(v.numero)) por('dados', 'r', 'Número do laudo', 'dados/numero', 'ainda está com o número provisório');
  else if (x.numRep) por('dados', 'a', 'Número do laudo', 'dados/numero', `o mesmo número está em outro laudo: ${x.numRep}`);
  if (vazio(v.cliente.nome)) por('dados', 'r', 'Nome do contratante', 'dados/cliente.nome');
  if (/\((a|ra)\)/.test(v.cliente.repr || '') && ['Empresa', 'Condomínio'].includes(v.cliente.tratamento)) por('dados', 'a', 'Representante do contratante', 'dados/cliente.repr', 'escreva a função sem o "(a)"');
  if (vazio(v.cliente.tratamento)) por('dados', 'a', 'Tratamento do contratante', 'dados/trat', 'Sr., Sra., Empresa ou Condomínio; enquanto faltar, o laudo usa só o nome');
  if (vazio(im.endereco)) por('dados', 'r', via ? 'Logradouro e trecho' : 'Endereço do imóvel', 'dados/imovel.endereco');
  if (vazio(vi.data)) por('dados', 'r', 'Data da vistoria', 'dados/vistoria.data');
  if (vazio(im.cidade)) por('dados', 'a', 'Cidade e estado', 'dados/imovel.cidade');
  if (x.docRuim) por('dados', 'a', 'CPF ou CNPJ', 'dados/cliente.cpf', 'os dígitos não conferem');
  if (!caut && v.tipoLaudo === 'recebimento' && vazio(im.unidade)) por('dados', 'a', 'Unidade', 'dados/imovel.unidade');
  // respostas que só quem esteve no local pode dar: o app não marca nada sozinho
  const sf = semForn(v); if (sf.length) { const t = listaTxt(sf); por('dados', 'r', `${t.charAt(0).toUpperCase()}${t.slice(1)} no dia da vistoria`, 'dados/forn', `diga se ${sf.length > 1 ? 'estavam ligados' : 'havia ou não'}`, UMA); }
  if (!insp && docsDe(v).length && !docsRespondidos(v)) por('dados', 'a', 'Documentos recebidos', 'dados/docsrec', 'marque os recebidos ou "Nenhum documento"');
  if (preMarcadas(v).length) out.push({ sec: 'dados', g: 'a', t: 'Respostas que já vinham marcadas', det: 'este laudo começou numa versão que marcava algumas sozinha; confira', acao: 'conf' });
  if (!v.emitidoEm && !v.eqOk) {   // o laudo só cita o instrumento da medida se ele estiver marcado
    const eqs = x.eqs || [], usa = eqs.filter(e => v.equipamentos.includes(e.id)), med = v.ncs.flatMap(n => [!vazio(n.medida) && acharItem(n.itemId), caut && !vazio(n.abertura) && FISSUROMETRO]);
    const falta = [...new Set(med.filter(it => it?.ins && instrumento(it, eqs) && !instrumento(it, usa)).map(it => it.instr))];
    out.push({ sec: 'dados', g: 'a', t: 'Equipamentos usados', det: falta.length ? `há medida que costuma pedir ${listaTxt(falta)}; marque o que foi usado` : 'confirme a lista que sai no laudo', acao: 'eq' });
  }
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
  if (rev && vazio(v.revistoria?.data)) por('dados', 'r', caut ? 'Data da nova vistoria' : 'Data da revistoria', 'rev');
  if (rev && caut && !v.revistoria?.fase) por('dados', 'a', 'Fase da obra vizinha', 'rev', 'durante ou depois da obra', AQUI);
  if (soTexto(v) && vazio(v.revistoria.comp.desc)) por('dados', 'r', `O que mudou na revisão ${v.revisao}`, 'rev', 'sai no histórico do laudo');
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
    if (!op.art) por('anexos', 'r', 'ART ou RRT', 'dados/opcionais.art', 'exigida na inspeção predial; ligue a opção e anexe');
  }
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
    const leAuto = e => !!lerConjunto(e.tp, e.pts) || (e.pts || []).some(r => lerLinha(e.tp, r));   // sem resultado escrito, o laudo usa a leitura automática
    J.ens.forEach((e, i) => {
      const d = vazio(e.res) && !leAuto(e) ? ['r', 'sem o resultado', AQUI] : !e.ambId ? ['a', 'sem o local', AQUI] : ensaio(e.tp)?.ins && !v.equipamentos.includes(ensaio(e.tp).ins) && vazio(e.instr) && vazio(e.quem) ? ['a', 'sem o instrumento usado'] : vazio(e.res) ? ['a', 'o laudo usa a leitura automática, confira'] : null;
      if (d) por('tec', d[0], `${codEnsaio(i)} · ${nomeEnsaio(e)}`, `ensaios/${e.id}`, d[1], d[2]);
    });
    if (!J.trs.length && vazio(J.trExtra)) por('tec', at.some(h => ['conf', 'prov'].includes(h.st)) ? 'r' : 'a', 'Recuperação', 'terapia/trs', 'nenhum tratamento indicado');
    if (at.some(h => h.st !== 'conf') && !J.inv.length && vazio(J.invExtra)) por('tec', 'a', 'Investigação complementar', 'terapia/invest.invExtra', 'há causa sem confirmação');
    J.ques.forEach((q, i) => { if (vazio(q.r) || temAberto(q.r)) por('tec', 'r', `Quesito ${i + 1}`, `conc/invest.ques.${i}.r`, vazio(q.r) ? 'sem resposta' : `falta completar ${temAberto(q.r)}`); });
  }
  // trecho entre colchetes não pode ir para o laudo; texto que veio da IA precisa de conferência
  const gAb = v.ia?.usos?.length ? 'r' : 'a', cAb = temAberto((v.inspecao || v.invest)?.conc), qIA = semConferir(v);
  if (cAb) por('tec', gAb, 'Conclusão', 'conc', `falta completar ${cAb}`);
  if (qIA) por('fichas', 'a', 'Textos com apoio de IA', 'ia', `${qIA} ainda não ${qIA > 1 ? 'conferidos' : 'conferido'}`);
  // checklist
  if (nadaVerificado(v)) { const it = !contarItens(v).ver; por(it ? 'itens' : 'fichas', 'r', it ? 'Nenhum item verificado' : 'Resultado da nova vistoria', it ? '' : 'rev', 'sem isso não há conclusão, e o app gera só a prévia'); }
  if (!v.ambientes.some(a => a.tipo !== 'G' && a.tipo !== 'P')) por('itens', 'r', via ? 'Nenhum trecho cadastrado' : insp || inv ? 'Nenhum local cadastrado' : 'Nenhum ambiente cadastrado', '', 'adicione na lista da vistoria', AQUI);
  for (const a of ambientesOrdenados(v)) {
    const p = progressoAmbiente(a, v), falta = p.total - p.feitos;
    if (falta) por('itens', 'r', nomeAmb(v, a), `a/${a.id}/itens`, `${falta} ${falta > 1 ? 'itens' : 'item'} sem resposta`, AQUI);
    const naoAv = Object.values(a.itens || {}).filter(i => i?.s === 'NA'), semMot = naoAv.filter(i => vazio(i.motivo)).length, contra = naoAv.filter(i => motivoContra(v, i.motivo));
    if (semMot) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/motivo`, `${plural(semMot, 'item não avaliado', 'itens não avaliados')} sem o motivo`, AQUI);
    if (contra.length) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/motivo`, `${plural(contra.length, 'item está', 'itens estão')} como "${contra[0].motivo}", mas em Dados consta que havia`, AQUI);
    if (a.tipo !== 'G' && a.tipo !== 'P') {   // ambiente em que nada pôde ser verificado (sem acesso) também não tem o que fotografar
      const visto = !!falta || Object.values(a.itens || {}).some(i => ['C', 'NC'].includes(i?.s)), sf = v.emitidoEm ? [] : semFotoDe(v, a);
      if (visto && !fotosGerais(a).length) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/foto`, 'sem foto geral', UMA);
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
    if (vazio(n.titulo)) pf('r', 'titulo', 'sem título'); else if ((insp || inv) && !n.titManual && !n.doc && tituloGeral(n.tec?.man, n.tec?.vs)) pf('a', 'vistos', 'título geral, marque o que foi visto', UMA || n.novaRev);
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
    if (inv && !fim && vazio(n.tec?.conseq)) pf('a', 'efeito', 'sem a consequência');
    if (caut && !via) { const an = acharAnom('edificacao', n.anom), cl = classeFissura(n.abertura); if (an?.fis && vazio(n.abertura) && (!rev || n.novaRev)) pf('a', 'abertura', 'sem a abertura', AQUI); if (an?.fis && cl && cl.k !== an.k) pf('a', 'titulo', `o tipo é ${an.t.toLowerCase()}, mas ${n.abertura} mm é ${cl.t.toLowerCase()}`); }
    if (rev && !n.novaRev && !n.rev?.s) pf('r', 'revistoria', caut ? 'sem a comparação' : 'sem o resultado da revistoria', AQUI);
    if (rev && !n.novaRev && n.rev?.s && !n.rev.em) {
      if (n.rev.s === 'x' && vazio(n.rev.obs)) pf('a', 'revistoria', 'sem o motivo de não ter sido verificada', AQUI);
      else if (n.rev.s !== 'x' && !n.rev.fotos?.length) pf('a', 'revistoria', 'sem foto da revistoria', AQUI);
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
  // ART e fotos do imóvel. Todo contrato de serviço de engenharia, até o verbal, precisa de ART (Lei 6.496/1977, arts. 1º a 3º)
  if (!op.art && !insp && !caut) por('anexos', 'a', 'ART ou RRT', 'dados/opcionais.art', 'a lei pede ART em todo serviço de engenharia; para sair no laudo, ligue a opção');
  if (op.art && vazio(v.responsavel.art)) por('anexos', 'r', 'Número da ART', 'art');
  if (op.art && !v.artFotos.length) por('anexos', 'r', 'PDF da ART', 'art', 'não foi enviado');
  if (op.fotosImovel && !v.fotosImovel.length) por('anexos', 'a', `Fotos gerais d${via ? 'a via' : v.tipoLaudo === 'inspecao' ? 'a edificação' : 'o imóvel'}`, 'fotos', 'a opção está ligada, mas não há foto', UMA);
  (v.anexos || []).forEach((a, i) => { const nome = vazio(a.t) ? `${i + 1}º anexo` : `Anexo "${a.t}"`; if (!a.pags.length) por('anexos', 'a', nome, 'anexos', 'sem páginas: não sai no laudo'); else if (vazio(a.t)) por('anexos', 'r', nome, 'anexos', 'sem título'); });
  // assinatura: não tem tela própria, é resolvida na tela de emissão
  if (!v.assinatura) out.push({ sec: 'ass', g: 'r', t: 'Assinatura do laudo', det: 'você assina ao gerar o PDF', acao: 'assinar' });
  if (x.rt) out.push({ sec: 'ass', g: 'a', t: `Assinatura de ${x.rt}`, det: 'responsável técnico, sem assinatura salva', acao: 'rt' });
  return out;
}

// Situação de um trabalho para a lista do início: etapa atual, o que fazer em seguida e se está parado
export function situacao(v, agora = Date.now()) {
  if (v.tipoLaudo === 'croqui') return { grupo: 'croqui', etapas: null };
  const tot = v.ambientes.reduce((s, a) => { const p = progressoAmbiente(a, v); return [s[0] + p.feitos, s[1] + p.total]; }, [0, 0]);
  const temAmb = v.ambientes.some(a => a.tipo !== 'G' && a.tipo !== 'P'), rev = verificando(v);
  const dados = !!(String(v.cliente.nome || '').trim() && String(v.imovel.endereco || v.imovel.empreendimento || '').trim());
  const aVer = rev ? v.ncs.filter(n => !n.novaRev && !n.rev?.s).length : 0;
  const itens = temAmb && tot[0] === tot[1] && !aVer, emit = !!v.emitidoEm;
  const dias = Math.floor((agora - new Date(v.atualizadoEm || v.criadoEm || agora).getTime()) / 864e5);
  const prox = emit ? '' : !dados ? 'completar os dados' : !temAmb ? 'cadastrar os ambientes' : aVer ? `verificar ${aVer} ${prefixo(v)} na revistoria` : !itens ? `responder ${plural(tot[1] - tot[0], 'item', 'itens')}` : 'conferir e emitir';
  return { grupo: emit ? 'emitido' : 'andamento', etapas: [dados ? 2 : 1, itens ? 2 : tot[0] ? 1 : 0, emit ? 2 : 0], abertos: tot[1] - tot[0], pct: tot[1] ? Math.round(100 * tot[0] / tot[1]) : 0, prox, dias: emit ? 0 : dias, tela: !dados ? '/dados' : prox === 'conferir e emitir' ? '/pend' : aVer ? '/rev' : '' };
}
