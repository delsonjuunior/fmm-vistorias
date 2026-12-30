// Busca única: procura em tudo o que está guardado neste aparelho. Aqui ficam só as regras; a tela está em telabusca.js.
// O que a pessoa escreve não é gravado nem vai para o endereço da página: pode ser o nome, o CPF ou o telefone de um cliente.
import { simples, cheio, nomeCli, nomeEd, nomePerfil, nomeTipoEd, papelTxt, resumoDocsEd, SIT_DOC } from './clientes.js';
import { tipoServ, nomeEtapa, nomeServ, dataBR, nomeMes, brl, hojeISO } from './gestao.js';
import { nomePredio, predioDe, cod, situacaoD, itemV } from './assessoria.js';
import { sisDe, plural } from './analise.js';
import { grupoDoItem } from './roteiro.js';
import { SISTEMAS } from './catalogo.js';
import { numerarNCs, nomeAmb, semNumero, palavra } from './laudo.js';
import { ehPar, nomeTipo, titCap, textoPuro, quesitosPorGrupo } from './parecer.js';
import { ehAuto } from './roteiro-inspecao.js';
import { leiDe } from './autovistoria.js';
import { regra } from './fixas.js';
import { outras, quemFoi } from './idas.js';
import { nome as nomePrazo } from './intimacao.js';
import { abreTela } from './acesso.js';

// [chave, título na lista, nome curto no filtro], na ordem em que aparecem
export const GRUPOS = [['trab', 'Laudos, pareceres e croquis', 'Trabalhos'], ['cli', 'Clientes, imóveis e contatos', 'Clientes'], ['serv', 'Serviços e propostas', 'Serviços'], ['fic', 'Fichas', 'Fichas'], ['ass', 'Demandas e visitas', 'Assessoria'], ['age', 'Tarefas', 'Agenda'], ['fin', 'Financeiro', 'Financeiro'], ['mod', 'Modelos de ficha', 'Modelos'], ['lixo', 'Excluídos', 'Excluídos'], ['app', 'Telas do app', 'Telas']];
const TELAS = [
  ['Meu dia', '#/dia', 'hoje fazer agora pendência lembrete adiar um por um'], ['Painel da empresa', '#/gestao', 'dashboard resumo situação da empresa indicadores números gestão caixa mês propostas trabalho pendências'], ['Novo trabalho', '#/nova', 'laudo parecer croqui vistoria criar começar'], ['Novo serviço', '#/gestao/novo', 'pedido orçamento cliente criar colar whatsapp e-mail site'], ['Serviços', '#/gestao/servicos', 'etapa contato fechado'], ['Agenda', '#/gestao/agenda', 'tarefa compromisso calendário lembrete vistoria marcada'],
  ['Financeiro', '#/gestao/financeiro', 'receber pagar despesa recebimento cobrança nota fiscal comprovante'], ['Investimentos', '#/gestao/investimentos', 'equipamento epi ferramenta marketing adesivo brinde compra investido'], ['Contas fixas', '#/gestao/financeiro/fixas', 'despesa mensal todo mês repetir contador internet aluguel pró-labore anuidade débito automático'], ['Previsão do caixa', '#/gestao/situacao', 'saldo situação 90 dias mínimo meta imposto simples fator r lucro resultado sobrou'], ['Decisões', '#/gestao/situacao/decisoes', 'rendimento hora origem clientes motivo recusa tempo etapa prazo'], ['Fechar o mês', '#/gestao/situacao/fechar', 'contador fechamento relatório mensal entradas saídas resultado pdf'], ['Preços e propostas', '#/gestao/precos', 'tarifa hora custo calculadora imposto validade parcelas'], ['Taxas do cartão', '#/gestao/precos/tabela', 'maquininha link juros parcelado vezes'], ['Textos da proposta', '#/gestao/precos/textos', 'modelo escopo condições orçamento comercial'], ['Recursos técnicos da proposta', '#/gestao/precos/recursos', 'termografia drone foto metodologia modelo'], ['Assessoria condominial', '#/gestao/assessoria', 'demanda visita relatório síndico condomínio'],
  ['Dados, logo e apresentação', '#/empresa/dados', 'cnpj endereço site pix banco conta link pagamento infinitetag logotipo empresa'], ['Equipe e assinaturas', '#/empresa/equipe', 'engenheiro crea responsável técnico'], ['Minha conta', '#/conta', 'online usuário login entrar senha trocar sair e-mail cpf convite primeiro acesso sincronizar mesmos dados aparelhos nuvem conta da empresa'], ['Usuários', '#/usuarios', 'liberar acesso permissão função prazo renovar bloquear equipe colaborador convite senha gestão gestora'], ['Empresas clientes', '#/empresas', 'gestão geral plano mensal teste assinatura pagamento renovar suspender uso cliente do aplicativo'], ['Equipamentos', '#/empresa/equipamentos', 'trena fissurômetro umidade calibração instrumento'],
  ['Layout do laudo', '#/empresa/layout', 'capa cor cabeçalho rodapé marca modelo pdf'], ['Modelos de ficha', '#/empresa/modelos', 'texto guardado'], ['Normas citadas', '#/empresa/normas', 'nbr abnt ano edição referência'], ['Inteligência artificial', '#/empresa/ia', 'ia ferramenta texto'],
  ['Tutoriais', '#/tutoriais', 'ajuda passo a passo como usar aprender explicação dúvida manual rever'], ['Cópia de segurança', '#/copia', 'backup restaurar passar para outro aparelho pasta'], ['Arquivar laudos antigos', '#/copia/arquivar', 'liberar espaço fotos'], ['Este aparelho', '#/aparelho', 'teste câmera caneta localização armazenamento instalar versão'], ['Excluídos', '#/excluidos', 'lixeira recuperar apagado'],
];

// ---------- o que entra na busca ----------
const junta = (l, s = ', ') => l.map(x => String(x || '').trim()).filter(Boolean).join(s), dia = d => (cheio(d) ? `${dataBR(d)}, ${nomeMes(String(d))}` : '');
// textos escritos em uma parte do registro. Códigos do app ("umi", "p2-par") e identificadores ficam de fora
const PULA = /^(id|ids|k|s|st|em|vez|por|tp|de|doc|tipo|fase|ocup|objeto|nivel|acesso|modo|marca|versao|enqId|vis|sis|man|pc|porte|origem|etapa|com|fotoId|gps|cor)$/;
const frase = s => /\s|[A-ZÀ-Ú]/.test(s) && !/^\d{4}-\d\d-\d\d(T|$)/.test(s), solta = s => frase(s) || /^[a-zà-ú]{5,}$/.test(s);
const textos = (o, vale = solta) => (typeof o === 'string' ? (vale(o) ? [o] : []) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, x]) => (PULA.test(k) && typeof x === 'string' ? [] : textos(x, vale))) : []);
const partes = (o, mapa, resto) => Object.entries(o || {}).map(([k, x]) => { const [h, r] = Object.entries(mapa).find(([, [, ks]]) => ks.includes(k)) || []; return [r ? r[0] : resto[0], junta(textos({ [k]: x }), ' · '), r ? h : resto[1]]; });
const INSP = { docs: ['Documentos', ['docs']], dados: ['Lei e notificação', ['auto']], manut: ['Manutenção e uso', ['manut', 'usoEd']], conc: ['Conclusão', ['conc', 'prox']] }, INV = { ensaios: ['Ensaios e medições', ['ens']], causas: ['Causas', ['hip']], terapia: ['Recuperação', ['imed', 'trs', 'trExtra', 'nr', 'nrExtra']], conc: ['Quesitos e conclusão', ['ques', 'conc', 'inv', 'invExtra']] };
const LOC = { entrega: ['Chaves, medidores e capacidade', ['chaves', 'med', 'cap', 'chFotos', 'chFotosS']], conc: ['Conclusão e ciência', ['conc', 'ass']] };
const COMPRA = { confronto: ['Documentos e áreas', ['conf', 'areas']], mudancas: ['Mudanças pretendidas', ['mud']], limites: ['O que não foi verificado', ['nver']], conc: ['Passos e conclusão', ['passos', 'conc']] };

// c: o que é do próprio registro, [nome do campo, texto, endereço]. cx: o contexto, que ajuda a achar ("infiltração Farol") e sozinho não basta:
// sem isso, o nome de um cliente traria todas as fichas e todos os contatos dele. O que aparece no cartão também é contexto
function doTrabalho(v, nome) {
  const b = `#/v/${v.id}`, c = v.cliente || {}, im = v.imovel || {}, vi = v.vistoria || {}, K = v.croqui, P = v.parecer, dt = v.revistoria?.data || vi.data || '', t = nome(v), leg = l => junta((l || []).flatMap(f => [f.leg, f.term?.leg, f.fornQ]), ' · '), l = [];
  const p = (r, x, h = '') => l.push([r, x, h ? `${b}/${h}` : b]);
  p('Número', semNumero(v) ? '' : v.numero); p('Contratante', junta([c.nome, c.repr], ' · '), 'dados'); p('CPF ou CNPJ', c.cpf, 'dados'); p('Telefone', c.telefone, 'dados'); p('E-mail', c.email, 'dados');
  p('Endereço', junta([im.empreendimento, im.unidade, im.endereco, im.cidade]), 'dados'); p('Construtora', im.construtora, 'dados'); p('Tipo', K ? 'Croqui' : nomeTipo(v));
  if (K) { p('Data', dia(v.criadoEm?.slice(0, 10))); p('Assunto', K.assunto); p('Observações', K.obs); p('Folhas', junta(K.folhas?.map(f => f.nome) || [])); } else {
    p('Vistoria', dia(dt), 'dados'); p('Quem acompanhou', junta([quemFoi(v), vi.representante]), 'dados'); p('Visitas ao local', junta([vi.feito, ...outras(v).map(x => [dia(x.data), x.feito].filter(Boolean).join(': '))], ' · '), 'dados'); p('Equipe', junta([v.responsavel?.nome, vi.equipe]), 'dados'); p('Locais não acessados', vi.naoAcessados, 'dados'); p('ART', v.responsavel?.art, 'art');
    p('Ambientes', junta((v.ambientes || []).filter(a => a.tipo !== 'G' && a.tipo !== 'P').map(a => nomeAmb(v, a)))); p('Fotos gerais', leg(v.fotosImovel), 'fotos'); p('Anexos', junta(textos(v.anexos), ' · '), 'anexos'); p('Revisões', junta(textos(v.historico, frase), ' · '), 'rev'); p('Lista de materiais', junta(textos(v.listaMat), ' · '), 'materiais');
    if (v.cautelar) p('Dados da cautelar', junta(textos(v.cautelar), ' · '), 'dados'); if (ehAuto(v)) p('Notificação da Prefeitura', junta([v.inspecao.auto.num, leiDe(v)?.nome], ' · '), 'dados');
    l.push(...[...partes(v.inspecao, INSP, ['Edificação e histórico', 'edif']), ...partes(v.invest, INV, ['Relato e triagem', 'relato']), ...partes(v.compra, COMPRA, ['Negócio e histórico', 'negocio']), ...partes(v.loc && { ...v.loc, ent: null }, LOC, ['Partes e contrato', 'dados'])].map(([r, x, h]) => [r, x, `${b}/${h}`]));
    if (v.loc) (v.ambientes || []).forEach(a => { p(`Móveis e acabamentos · ${a.nome}`, junta([...(a.bens || []).flatMap(b => [b.t, b.obs]), ...Object.values(a.acab || {}).map(x => x.m)], ' · '), `a/${a.id}`); });
    if (P) {
      p('Assunto e objetivo', junta([P.assunto, P.obj, P.lim], ' · '), 'assunto'); p('Processo', P.proc?.num, 'assunto'); p('Partes e perito', junta([P.proc?.autor, P.proc?.reu, P.proc?.perito, P.proc?.vara]), 'assunto'); p('Normas e documentos', junta([P.docs, P.refs], ' · '), 'refs'); p('Conclusão', textoPuro(P.conc), 'conc');
      (P.caps || []).forEach(k => p(titCap(k), junta([textoPuro(k.txt), leg(k.fotos)], ' · '), `cap/${k.id}`)); const q = (P.caps || []).find(k => k.k === 'ques');
      if (q) quesitosPorGrupo(v).forEach(g => g.l.forEach(({ q: x, n }) => p(`Quesito ${n}`, junta([x.p, textoPuro(x.r), textoPuro(x.rp), x.mt], ' · '), `cap/${q.id}/${x.id}`)));
    }
  }
  const sub = junta([c.nome && simples(c.nome) !== simples(t) ? c.nome : '', K ? plural(K.folhas?.length || 0, 'folha', 'folhas') : `${palavra(v)} ${semNumero(v) ? 'sem número' : v.numero} ${v.revisao}`, dt && !K ? dataBR(dt) : '', v.arq && 'arquivado'], ' · ');
  const e = { g: 'trab', k: K ? 'Croqui' : nomeTipo(v), t, s: sub, h: b, em: v.atualizadoEm || '', c: l }; if (K) return [e];
  const num = numerarNCs(v), cx = [['Contratante', c.nome], ['Imóvel', junta([im.empreendimento, im.unidade, im.endereco, im.cidade])]];
  return [e, ...(v.ncs || []).map(n => { const a = (v.ambientes || []).find(x => x.id === n.ambId), onde = a && a.tipo !== 'G' ? nomeAmb(v, a) : '', T = n.tec || {}, h = `${b}/nc/${n.id}`, q = (r, x) => [r, x, h];
    return { g: 'fic', k: junta([nomeTipo(v), !semNumero(v) && v.numero], ' · '), t: `${num[n.id]} · ${n.titulo || 'sem título'}`, s: junta([onde, ehPar(v) ? n.local : '', t], ' · '), h, em: v.atualizadoEm || '', cx, c: [q('Local', junta([onde, n.local])), q('Descrição', n.descricao), q('Sistema', SISTEMAS[sisDe(n)] || (ehPar(v) ? '' : grupoDoItem(n.itemId)?.nome)), q('Referência', n.requisito), q('Análise', junta([T.rec, T.causaTxt, T.conseq, T.imed, ...textos(T.causas)], ' · ')), q('Anotação', n.anot), q('Nova vistoria', n.rev?.obs), q('Fotos', leg([...(n.fotos || []), ...(n.rev?.fotos || [])]))] }; })];
}
function doCliente(c) {
  const b = `#/c/${c.id}`, n = nomeCli(c), igual = (c.edifs || []).find(e => simples(nomeEd(e)) === simples(n)), lugar = o => junta([o.endereco, o.cidade, o.cep]);
  const doEd = e => { const h = `${b}/imoveis/${e.id}`; return [['Endereço', lugar(e), h], ['Construtora', e.construtora, h], ['Observações', junta([e.obs, e.tipObs, ...textos(e.anam, frase)], ' · '), h], ...resumoDocsEd(e, hojeISO()).l.filter(x => x.r.s && x.r.s !== 'a').map(({ d, r, s }) => ['Documento', junta([d.t, s.t === 'Vencido' ? `vencido em ${dataBR(r.val)}` : r.s === 'r' && r.val ? `até ${dataBR(r.val)}` : (SIT_DOC[r.s] || '').toLowerCase(), r.obs, ...(r.arq || []).map(a => a.nome)], ' · '), `${b}/docs/${e.id}`])]; };
  const k = [{ g: 'cli', k: nomePerfil(c.perfil), t: n, s: junta([c.cidade || igual?.cidade, c.telefone, c.arquivado && 'arquivado'], ' · '), h: b, em: c.atualizadoEm || '', c: [['CPF ou CNPJ', c.doc], ['Telefone', c.telefone], ['E-mail', c.email], ['Endereço', lugar(c)], ['Indicado por', c.indicadoPor], ['Como chegou', c.origem], ['Observações', c.obs], ...(igual ? doEd(igual) : [])] }];
  (c.edifs || []).forEach(e => { if (e !== igual) k.push({ g: 'cli', k: nomeTipoEd(e.tipo), t: nomeEd(e), s: junta([e.nome || e.unidade ? e.endereco : e.cidade, n], ' · '), h: `${b}/imoveis/${e.id}`, em: c.atualizadoEm || '', c: doEd(e) }); });
  (c.contatos || []).forEach(x => k.push({ g: 'cli', k: 'Contato', t: x.nome || papelTxt(x) || 'Contato', s: junta([papelTxt(x), x.telefone, n], ' · '), h: `${b}/contatos/${x.id}`, em: c.atualizadoEm || '', cx: (c.edifs || []).map(e => ['Imóvel', junta([nomeEd(e), lugar(e)])]), c: [['Função', String(x.papel || '').replace(/([\wÀ-ÿ]+?)(o?)\(a\)/g, (_, r, o) => `${r}${o}, ${r.toLowerCase()}a`)], ['Telefone', x.telefone], ['E-mail', x.email], ['CPF', x.doc], ['Observações', x.obs]] }));
  return k;
}
function doServico(s, D, semValor) {
  const c = D.clientes.find(x => x.id === s.clienteId), ed = c?.edifs?.find(e => e.id === s.edId), h = `#/s/${s.id}`, n = c ? nomeCli(c) : '';
  return { g: 'serv', k: `Serviço · ${nomeEtapa(s.etapa)}`, t: nomeServ(s, D.clientes), s: junta([n, s.numero && `proposta ${s.numero}`], ' · '), h, em: s.atualizadoEm || '', c: [['Cliente', n], ['Tipo', tipoServ(s.tipo).t], ['Proposta', s.numero], ['Imóvel', ed && junta([nomeEd(ed), ed.endereco, ed.cidade])], ['Vistoria', dia(s.vistoria)], ['Anotação', s.obs], ['Motivo', s.motivo], ['Valor', !semValor && s.valor ? brl(s.valor) : ''], ['Texto da proposta', junta(textos(s.prop, frase), ' · '), `${h}/proposta`], ['Horas', junta(textos(s.horas, frase), ' · ')], ['Registro da visita', s.reg ? junta(textos(s.reg, frase), ' · ') : '', `${h}/visita`], ...(s.prazos || []).map(p => ['Prazo', junta([nomePrazo(p), p.num], ' · '), h]), ['Guia da visita', s.guia ? junta(textos(s.guia, frase), ' · ') : '', `${h}/guia`]] };
}
function daAssessoria(D) {
  const de = id => { const s = D.servicos.find(x => x.id === id), c = D.clientes.find(x => x.id === s?.clienteId); return s && { s, n: nomePredio(s, c), cx: [['Cliente', c && nomeCli(c)], ['Endereço', junta([predioDe(s, c)?.endereco, predioDe(s, c)?.cidade])]] }; };
  return [...D.demandas.map(d => { const S = de(d.servicoId); return S && { g: 'ass', k: `Demanda · ${situacaoD(d)}`, t: `${cod(d)} · ${d.titulo || 'sem título'}`, s: S.n, h: `#/a/${S.s.id}/d/${d.id}`, em: d.atualizadoEm || d.criadoEm || '', cx: S.cx, c: [['Local', d.local], ['Descrição', d.desc], ['Sistema', SISTEMAS[d.sis]], ['Com quem está', junta([d.quem, d.falta, d.motivo], ' · ')], ['Para o condomínio', junta(Object.values(d.cli || {}), ' · ')], ['Andamento', junta((d.and || []).map(a => a.t), ' · ')], ['Fotos', junta((d.fotos || []).map(f => f.leg), ' · ')]] }; }),
    ...D.visitas.map(v => { const S = de(v.servicoId), d = v.feitaEm || v.data; return S && { g: 'ass', k: v.feitaEm ? 'Visita feita' : 'Visita marcada', t: 'Visita técnica', s: junta([dataBR(d) || 'data a definir', S.n], ' · '), h: `#/a/${S.s.id}/visitas/${v.id}`, em: d || '', cx: S.cx, c: [['Mês', dia(d)], ['Resumo', v.resumo], ...Object.entries(v.itens || {}).filter(([, r]) => cheio(r?.obs)).map(([k, r]) => [itemV(k, S.s)?.o || 'Ponto da visita', r.obs])] }; })].filter(Boolean);
}
// D: tudo o que está no aparelho. op: { nome(v): nome do trabalho na lista, modelos: [{ m, onde }], semValor: os valores estão escondidos }
export function indice(D, { nome, modelos = [], semValor = false }) {
  const cli = id => D.clientes.find(c => c.id === id), nc = id => (cli(id) ? nomeCli(cli(id)) : '');
  const l = [...D.vistorias.flatMap(v => doTrabalho(v, nome)), ...D.clientes.flatMap(doCliente), ...D.servicos.map(s => doServico(s, D, semValor)), ...daAssessoria(D),
    ...D.atividades.map(a => ({ g: 'age', id: a.id, k: a.feitoEm ? 'Feita' : '', t: a.titulo || a.tipo, s: junta([a.data && dataBR(a.data), a.hora, nc(a.clienteId)], ' · '), em: a.data || '', c: [['Tipo', a.tipo], ['Observação', a.obs], ['Data', dia(a.data)]] })),
    ...(D.fixas || []).map(x => ({ g: 'fin', k: 'Conta fixa', t: x.desc || x.cat || 'Conta fixa', s: junta([!semValor && brl(regra(x, hojeISO().slice(0, 7)).valor), x.cat, x.ate && 'com fim marcado'], ' · '), h: '#/gestao/financeiro/fixas', em: x.atualizadoEm || '', c: [['Categoria', x.cat], ['Observação', x.obs]] })),
    ...D.lancamentos.filter(x => !x.virt).map(x => { const d = x.pago || x.venc; return { g: 'fin', id: x.id, k: x.tipo === 'desp' ? 'Despesa' : 'Recebimento', t: x.desc || x.cat || 'Lançamento', s: junta([!semValor && brl(x.valor), d && `${x.pago ? 'pago em' : 'vence em'} ${dataBR(d)}`, nc(x.clienteId)], ' · '), em: d || '', c: [['Categoria', x.cat], ['Observação', x.obs], ['Valor', semValor ? '' : brl(x.valor)], ['Data', dia(d)]] }; }),
    ...modelos.map(({ m, onde }) => ({ g: 'mod', id: m.id, k: `Modelo · ${onde.tipo}`, t: m.titulo, s: junta([onde.grupo, onde.item], ' · '), em: '', c: [['Texto', String(m.descricao || '').replace(/\{(\w+)\}/g, '($1)')], ['Referência', m.requisito], ['Item', onde.item]] })),
    ...D.lixo.map(v => ({ g: 'lixo', k: v.tipoLaudo === 'croqui' ? 'Croqui' : nomeTipo(v), t: nome(v) || 'Sem nome', s: `Excluído em ${new Date(v.lixo).toLocaleDateString('pt-BR')}`, h: '#/excluidos', em: v.lixo, c: [['Contratante', v.cliente?.nome], ['Endereço', junta([v.imovel?.empreendimento, v.imovel?.unidade, v.imovel?.endereco, v.imovel?.cidade])], ['Número', semNumero(v) ? '' : v.numero]] })),
    // laudos feitos em outro aparelho da equipe: aqui só há o nome e o número
    ...(D.fora || []).map(x => ({ g: 'trab', k: x.doc, t: x.nome || 'Sem nome', s: junta([semNumero(x) ? 'sem número' : `${x.pal} ${x.numero}`, `em outro aparelho: ${x.onde || 'sem nome'}`], ' · '), h: `#/v/${x.id}`, em: x.em || '', c: [['Número', semNumero(x) ? '' : x.numero]], cx: [['Cliente', nc(x.clienteId)]] })),
    ...TELAS.filter(([, h]) => abreTela(h)).map(([t, h, w]) => ({ g: 'app', t, s: '', h, em: '', c: [['', w]], mudo: true }))];
  const arruma = (e, c) => (c || []).filter(x => cheio(x[1])).map(([r, x, h]) => [r, String(x).replace(/\s+/g, ' ').trim(), h || e.h]);
  const nomeG = new Map(GRUPOS.map(g => [g[0], g[1]]));   // "ficha trinca", "proposta farol": o nome do grupo também é contexto
  l.forEach(e => { e.c = arruma(e, e.c); e.cx = arruma(e, e.cx); e.tt = ` ${simples(e.t)} `; e.x = ` ${simples([e.t, ...e.c.map(x => x[1])].join(' '))} `; e.y = ` ${simples([e.s, e.k, nomeG.get(e.g), ...e.cx.map(x => x[1])].join(' '))} `; e.d = [e.t, ...e.c.map(x => x[1])].map(soNum).filter(Boolean).join(' '); });
  return l;
}
// telefone, CPF, número do laudo, do processo e valor: só os algarismos, para achar com ou sem pontuação
const soNum = s => { const x = String(s).replace(/R\$|nº/g, ''); return /[a-zà-ú]/i.test(x) ? '' : x.replace(/\D/g, ''); };

// ---------- procurar ----------
// n: a pessoa escreveu só números. r: o que se procura, a palavra sem o plural. Número que já foi terminado vale inteiro: o dia 22 de uma data não acha "220"
const LIGA = new Set('a ao aos as com da das de do dos e em na nas no nos o os ou para por um uma'.split(' '));
export function pedido(q) {
  const s = String(q || '').replace(/R\$/gi, ' ').replace(/nº/gi, ' '), n = soNum(s), t = simples(s).split(' ').filter(Boolean), l = t.some(p => !LIGA.has(p)) ? t.filter(p => !LIGA.has(p)) : t;
  return { n: n.length > 3 ? n : '', ps: [...new Set(l)].map((p, i, a) => { const so = /^\d+$/.test(p) && i < a.length - 1; return { p, so, r: so ? `${p} ` : /\d/.test(p) || p.length < 5 ? p : p.length > 6 ? p.replace(/(oes|aes|ais|eis|ns|s)$/, '') : p.replace(/(ns|s)$/, '') }; }) };
}
const letras = new Intl.Collator('pt-BR', { numeric: true }).compare, novo = (a, b) => (b > a) - (b < a);
const comeca = (x, w) => x.includes(` ${w}`), dentro = (x, w) => x.includes(w), inteira = (x, w) => x.includes(` ${w.p} `) || x.includes(` ${w.r} `);
export function procurar(ind, q) {
  const { ps, n } = pedido(q); if (ps.map(w => w.p).join('').length < 2) return { total: 0, grupos: [] };
  const passa = ok => ind.flatMap(e => {
    const num = n && e.d.split(' ').some(d => d.includes(n)); let seu = 0, pts = num ? 10 : 0;
    for (const w of ps) { if (ok(e.x, w.r)) { seu++; pts += inteira(e.tt, w) ? 12 : ok(e.tt, w.r) ? 8 : inteira(e.x, w) ? 3 : 2; } else if (ok(e.y, w.r)) pts += 1; else if (!num) return []; else pts -= 1; }
    return seu || num ? [{ e, pts }] : [];
  });
  let l = passa(comeca); if (!l.length && ps.every(w => w.p.length > 2)) l = passa(dentro);   // o meio da palavra só vale quando nada começa assim
  l.sort((a, b) => b.pts - a.pts || novo(a.e.em, b.e.em) || letras(a.e.t, b.e.t));
  // primeiro o grupo do resultado mais parecido com o que foi escrito; excluídos e telas ficam no fim
  const fim = ['lixo', 'app'], nota = g => (fim.includes(g.k) ? -1 - fim.indexOf(g.k) : g.p);
  return { total: l.length, grupos: GRUPOS.map(([k, t, c]) => { const r = l.filter(x => x.e.g === k); return { k, t, c, p: r[0]?.pts, l: r.map(x => x.e) }; }).filter(g => g.l.length).sort((a, b) => nota(b) - nota(a)) };
}

// ---------- mostrar ----------
// texto em pedaços, [texto, achado]: compara sem acento, palavra por palavra
export function marcas(txt, { ps, n }) {
  const s = String(txt ?? '').normalize('NFC'), out = []; let i = 0; if (n && soNum(s).includes(n)) return [[s, true]];
  for (const m of s.matchAll(/[0-9A-Za-zÀ-ÖØ-öø-ÿ]+/g)) {
    const t = simples(m[0]), w = ps.find(x => (x.so ? t === x.p : t.startsWith(x.p))) || ps.find(x => t.startsWith(x.r)) || ps.find(x => x.r.length > 2 && t.includes(x.r)); if (!w) continue;
    const a = m.index + Math.max(0, t.indexOf(t.startsWith(w.p) ? w.p : w.r)), f = a + (t.startsWith(w.p) ? w.p : w.r).length; if (a > i) out.push([s.slice(i, a), false]); out.push([s.slice(a, f), true]); i = f;
  }
  if (i < s.length) out.push([s.slice(i), false]); return out;
}
// o campo em que está o que não aparece no título nem na linha de baixo, cortado em volta do que foi achado: { r: nome do campo, t: trecho, h: endereço }
export function trecho(e, p) {
  if (e.mudo) return null; const visto = ` ${simples(`${e.t} ${e.s} ${e.k || ''}`)} `, num = !!p.n && e.c.some(c => soNum(c[1]).includes(p.n)), falta = p.ps.filter(w => !comeca(visto, w.r));
  if (num ? `${e.t}${e.s}`.replace(/\D/g, '').includes(p.n) : !falta.length) return null;
  const nota = x => (num ? (soNum(x).includes(p.n) ? 9 : 0) : ((y, z) => falta.reduce((k, w) => k + (inteira(y, w) ? 3 : comeca(y, w.r) ? 2 : z.includes(w.r) ? 1 : 0), 0))(...(y => [y, y])(` ${simples(x)} `)));
  let m = null, mn = 0; for (const l of [e.c, e.cx]) if (!m) for (const c of l) { const k = nota(c[1]); if (k > mn) { m = c; mn = k; } } if (!m) return null;
  const s = m[1].normalize('NFC'); if (s.length <= 130 || num) return { r: m[0], t: s, h: m[2] };
  const pe = marcas(s, { ps: falta, n: '' }); let a = 0; for (const [x, on] of pe) { if (on) break; a += x.length; }
  let i = Math.max(0, a - 40), f = Math.min(s.length, i + 130); if (i) i = s.indexOf(' ', i) + 1; if (f < s.length) f = Math.max(s.lastIndexOf(' ', f), a + 1);
  return { r: m[0], t: `${i ? '… ' : ''}${s.slice(i, f)}${f < s.length ? '…' : ''}`, h: m[2] };
}
