// "Copiar de outra unidade": traz de outro laudo o que se repete no mesmo prédio, na mesma obra ou com o mesmo cliente.
// Respostas, fichas, fotos, medidas e datas não vêm. Depois de copiar, o aviso traz "Desfazer".
import * as db from './db.js';
import * as cfg from './config.js';
import { levarEstrutura, copiarPlanta, resumoEstrutura, rotLocal, condicaoNo } from './clientes.js';
import { idsPlanta, rotuloNum, palavra } from './laudo.js';
import { plural } from './analise.js';
import { CONDICOES, pacote } from './roteiro.js';
import { ehPar, nomeTipo, capVazio, titCap, novoCap } from './parecer.js';
import { PACOTES_PADRAO } from './pacotes.js';
import { ambVazio, sairam, voltaram, TEMPO } from './desfazer.js';
import { andamento, noTrabalho } from './guarda.js';

const cheio = s => !!String(s ?? '').trim(), limpo = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const REC = ['recebimento', 'obra', 'areas'], caut = v => v.tipoLaudo === 'cautelar', via = v => caut(v) && v.cautelar?.objeto === 'viario';
// laudos com a mesma lista de tipos de ambiente podem trocar a estrutura entre si
const familia = v => (REC.includes(v.tipoLaudo) ? 'rec' : caut(v) ? `caut-${v.cautelar?.objeto}` : v.tipoLaudo);
const locais = v => v.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P');
const mesmoImovel = (a, b) => ['empreendimento', 'endereco'].some(k => cheio(a.imovel?.[k]) && limpo(a.imovel[k]) === limpo(b.imovel?.[k])) || (caut(a) && caut(b) && cheio(a.cautelar.obra?.endereco) && limpo(a.cautelar.obra.endereco) === limpo(b.cautelar?.obra?.endereco));

const curto = v => ['compra', 'parecer', 'locacao'].includes(v.tipoLaudo);   // não perguntam a construtora
// peças do mesmo processo: quesitos, relatório e parecer levam os mesmos dados
const mesmoProcesso = (a, b) => ehPar(a) && ehPar(b) && cheio(a.parecer.proc.num) && limpo(a.parecer.proc.num) === limpo(b.parecer.proc.num);
export const rotulo = v => (ehPar(v) ? 'Copiar de outro trabalho' : v.tipoLaudo === 'recebimento' ? 'Copiar de outra unidade' : caut(v) ? `Copiar de outr${via(v) ? 'a vistoria' : 'o vizinho'} da mesma obra` : 'Copiar de outro laudo');
// a estrutura só é trocada enquanto ninguém respondeu, fotografou ou mediu nada
const semResposta = v => !v.ncs.length && !v.emitidoEm && v.ambientes.every(ambVazio) && !(ehPar(v) && v.parecer.caps.some(c => !capVazio(v, c)));
export const pode = v => v.revisao === 'R00' && (!cheio(v.cliente.nome) || (semResposta(v) && !locais(v).length));
export const serve = x => x.tipoLaudo !== 'croqui' && (cheio(x.cliente?.nome) || cheio(x.imovel?.endereco) || cheio(x.imovel?.empreendimento) || cheio(x.parecer?.proc?.num) || cheio(x.parecer?.assunto) || locais(x).length > 0);

export function escolher(C, todos, refazer) {
  const v = C.v(), { esc, dataBR } = C, pt = x => (mesmoProcesso(v, x) ? 8 : 0) + (mesmoImovel(v, x) ? 4 : 0) + (x.tipoLaudo === v.tipoLaudo ? 2 : 0) + (familia(x) === familia(v) ? 1 : 0);
  const l = todos.map(x => [x, pt(x)]).sort((a, b) => b[1] - a[1] || (b[0].atualizadoEm || '').localeCompare(a[0].atualizadoEm || '')).map(x => x[0]);
  const linha = (x, i) => `<button class="btn sec" data-ap="${i}">${esc(C.nomeTrab(C.normalizar(x)))}<small>${esc([(x.tipoLaudo !== v.tipoLaudo || ehPar(x)) && nomeTipo(x), dataBR(x.vistoria?.data), ehPar(x) ? plural(x.parecer.caps.length, 'capítulo', 'capítulos') : resumoEstrutura(x) || 'sem ambientes'].filter(Boolean).join(' · '))}</small></button>`;
  const m = C.modal(`<h2>${rotulo(v)}</h2><p class="mini">Escolha de onde copiar. Depois você marca o que vem.</p>${l.length > 8 ? '<label class="fld">Procurar<input id="apq" type="search" placeholder="nome, endereço, unidade ou cliente"></label>' : ''}<div class="opcoes esq rola" id="aplis"></div>`, [{ t: 'Cancelar', f: () => {} }]);
  const cx = m.querySelector('#aplis'), q = m.querySelector('#apq');
  const lista = () => {
    const t = limpo(q?.value), vis = l.map((x, i) => [x, i]).filter(([x]) => !t || limpo([C.nomeTrab(x), x.imovel?.endereco, x.imovel?.unidade, x.cliente?.nome, rotuloNum(x)].join(' ')).includes(t)), n = t ? 40 : 20;
    cx.innerHTML = vis.slice(0, n).map(([x, i]) => linha(x, i)).join('') + (vis.length > n ? `<p class="mini">Mais ${vis.length - n}: use a busca.</p>` : '') || '<p class="mini">Nada encontrado.</p>';
    cx.querySelectorAll('[data-ap]').forEach(b => { b.onclick = () => { m.remove(); marcar(C, l[+b.dataset.ap], () => escolher(C, todos, refazer), refazer); }; });
  };
  if (q) q.oninput = lista; lista();
}

const OPC = [['art', 'ART'], ['croqui', 'croqui'], ['fotosImovel', 'fotos gerais'], ['areas', 'medição de áreas']];
function marcar(C, o, volta, refazer) {
  const v = C.v(), { esc } = C, fam = familia(o) === familia(v), livre = fam && semResposta(v), im = o.imovel, tem = locais(v).length, est = livre ? resumoEstrutura({ ...o, planta: null, pavs: (o.pavs || []).map(p => ({ ...p, planta: null })) }) : '';
  const plantas = livre ? (o.planta ? 1 : 0) + (o.pavs || []).filter(p => p.planta).length : 0, igual = v.tipoLaudo === 'recebimento' || mesmoImovel(v, o), rec = fam && REC.includes(v.tipoLaudo);
  const txt = l => esc(l.filter(x => x && cheio(x)).join(' · ')), op = OPC.filter(([k]) => o.opcionais[k]).map(x => x[1]);
  const P = ehPar(o) && ehPar(v) ? o.parecer : null, proc = P && Object.values(P.proc).some(cheio), caps = P && livre ? P.caps.map(titCap) : [];
  const L = [
    P && (proc || cheio(P.assunto)) && ['proc', proc ? 'Assunto e dados do processo' : 'Assunto', txt([P.assunto, P.proc.num, P.proc.vara]), true],
    P && (cheio(P.docs) || cheio(P.refs)) && ['refs', 'Documentos analisados e normas da lista', 'confira se valem para este documento', mesmoProcesso(v, o) || !cheio(v.parecer.proc.num)],
    caps.length > 0 && ['caps', 'Capítulos, só os títulos', txt(caps), P.doc === v.parecer.doc],
    caut(v) && fam && cheio(o.cautelar.obra.desc) && ['obra', 'Obra vizinha e nível da vistoria', txt([o.cautelar.obra.desc, o.cautelar.obra.endereco, o.cautelar.nivel && `nível ${o.cautelar.nivel}`]), true],
    !caut(v) && ['imovel', v.tipoLaudo === 'inspecao' ? 'Edificação: nome, endereço, porte e idade' : curto(v) ? 'Nome e endereço do imóvel' : 'Empreendimento, endereço e construtora', txt([im.empreendimento, im.endereco, !curto(v) && im.construtora]) || `não preenchidos nesse ${palavra(o)}`, cheio(im.empreendimento) || cheio(im.endereco)],
    est && ['est', est.charAt(0).toUpperCase() + est.slice(1), `só a lista, sem respostas, fotos nem medidas${tem ? `; troca ${tem > 1 ? `os ${tem} que já estão` : 'o que já está'} aqui` : ''}`, igual],
    plantas && ['pla', plantas > 1 ? `${plantas} plantas ou croquis` : 'Planta ou croqui', 'sem as marcações das fichas', igual],
    fam && ['opc', rec ? 'Pacotes, opcionais e equipamentos' : 'Opcionais e equipamentos', txt([rec && (o.pacotes.map(k => pacote(k)?.nome).filter(Boolean).join(', ') || 'nenhum pacote'), op.join(', ') || 'sem opcionais']), true],
    cheio(o.cliente.nome) && ['cli', `Contratante: ${esc(o.cliente.nome)}`, 'nome, documento e contatos', caut(v) || !!proc],
  ].filter(Boolean);
  const m = C.modal(`<h2>${esc(C.nomeTrab(o))}</h2><p class="mini">Marque o que deve vir. Nos dados, só os campos vazios são preenchidos.</p><div class="opcoes">${L.map(([k, t, s, on]) => `<label class="chk"><input type="checkbox" data-lev="${k}" ${on ? 'checked' : ''}> <span>${t}<small class="mini">${s}</small></span></label>`).join('')}</div>`, [{ t: 'Voltar', f: volta }, { t: 'Copiar', prim: true, f: () => copiar(C, o, new Set(L.map(x => x[0]).filter(k => m.querySelector(`[data-lev="${k}"]`)?.checked)), refazer) }]);
  const ok = m.querySelector('.mbot .prim'), ver = () => { ok.disabled = !m.querySelector('[data-lev]:checked'); }; m.querySelectorAll('[data-lev]').forEach(i => { i.onchange = ver; }); ver();
}

async function copiar(C, o, q, refazer) {
  const v = C.v(), antes = JSON.stringify(v), velhas = [...idsPlanta(v.planta), ...v.pavs.flatMap(p => idsPlanta(p.planta))], av = andamento('Copiando…');
  const leva = (de, para, ks) => ks.forEach(k => { if (!cheio(para[k]) && cheio(de?.[k])) para[k] = de[k]; });
  try {
    if (q.has('imovel')) {
      const novo = !cheio(v.imovel.empreendimento) && !cheio(v.imovel.endereco);
      leva(o.imovel, v.imovel, ['empreendimento', 'endereco', 'cidade', ...(curto(v) ? [] : ['construtora'])]);
      if (novo && familia(o) === familia(v) && o.imovel.tipo !== v.imovel.tipo) { v.imovel.tipo = o.imovel.tipo; if (REC.includes(v.tipoLaudo) && !q.has('opc')) v.pacotes = [...new Set([...v.pacotes, ...(PACOTES_PADRAO[o.imovel.tipo] || [])])]; }
      if (v.inspecao && o.inspecao) { leva(o.imovel, v.imovel, ['areaMemorial']); leva(o.inspecao, v.inspecao, ['ocup', 'habite', 'nPav', 'nTipo', 'nSub', 'nUn', 'vagas', 'nElev', 'expo', 'tipObs']); if (!Object.keys(v.inspecao.tip).length) v.inspecao.tip = JSON.parse(JSON.stringify(o.inspecao.tip || {})); }
    }
    if (q.has('proc')) { leva(o.parecer, v.parecer, ['assunto']); leva(o.parecer.proc, v.parecer.proc, Object.keys(v.parecer.proc)); }
    if (q.has('refs')) leva(o.parecer, v.parecer, ['docs', 'refs']);
    if (q.has('caps')) v.parecer.caps = o.parecer.caps.map(c => ({ ...novoCap(c.m), k: c.k, t: c.t }));
    if (q.has('obra')) { leva(o.imovel, v.imovel, ['cidade']); leva(o.cautelar.obra, v.cautelar.obra, ['desc', 'executora', 'endereco', 'inicio', 'situacao', 'area']); leva(o.cautelar, v.cautelar, ['nivel']); }
    if (q.has('cli')) { const sem = !cheio(v.cliente.nome); leva(o.cliente, v.cliente, ['nome', 'cpf', 'telefone', 'email', 'repr']); if (sem) { v.cliente.tratamento = o.cliente.tratamento || ''; if (!caut(v) && CONDICOES.some(c => c.id === o.cliente.condicao)) v.cliente.condicao = condicaoNo(v, o.cliente); v.clienteId ??= o.clienteId; } }   // o tratamento acompanha o nome
    if (q.has('opc')) {
      for (const k of ['art', 'croqui', 'fotosImovel', 'areas', 'tolDim', 'passos', 'fotoHora', 'fotoLocal']) if (o.opcionais[k] !== undefined) v.opcionais[k] = o.opcionais[k];
      v.cliente.exibirCpf = !!o.cliente.exibirCpf; if (o.layoutId) v.layoutId = o.layoutId;
      if (REC.includes(v.tipoLaudo)) { v.pacotes = [...o.pacotes]; v.ambientes = v.ambientes.filter(a => a.tipo !== 'P' || v.pacotes.includes(a.pac)); }
      const E = new Set(cfg.ler().equipamentos.map(e => e.id)); v.equipamentos = o.equipamentos.filter(id => E.has(id));
    }
    C.sincronizarPacotes(v);
    if (q.has('est')) { v.ambientes = v.ambientes.filter(a => a.tipo === 'G' || a.tipo === 'P'); if (v.planta && q.has('pla')) v.planta = null; await levarEstrutura(o, v, q.has('pla')); }
    else if (q.has('pla') && o.planta) { v.planta = await copiarPlanta(o.planta); v.opcionais.croqui = true; }
  } finally { av.fim(); }
  const novas = [...idsPlanta(v.planta), ...v.pavs.flatMap(p => idsPlanta(p.planta))].filter(id => id && !velhas.includes(id));
  if (C.v() !== v) { novas.forEach(id => db.excluirFoto(id)); return; }   // a pessoa saiu do laudo no meio da cópia
  const k = sairam(v.id, velhas.filter(id => id && ![...idsPlanta(v.planta), ...v.pavs.flatMap(p => idsPlanta(p.planta))].includes(id))), n = locais(v).length;
  C.salvar(); refazer();
  C.toast(`Copiado${q.has('est') ? `, com ${plural(n, ...rotLocal(v))}` : ''}. Confira antes de seguir.`, TEMPO, { t: 'Desfazer', f: async () => {
    voltaram(k); const { vez, por, ...a } = JSON.parse(antes);
    await noTrabalho(v.id, w => { Object.keys(w).forEach(x => { if (x !== 'vez' && x !== 'por') delete w[x]; }); Object.assign(w, a); });
    sairam(v.id, novas); C.rota();
  } });
}
