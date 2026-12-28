// Testes da versão 3.7, com o app aberto no endereço local: const T = await import('/dev/teste_v37.js'); await T.semear(60); await T.limpar()
// Tudo é fictício e fica só no navegador de teste, com o código começando por "t37-".
import * as db from '../js/db.js';
import * as G from '../js/gestao.js';
import * as R from '../js/clientes.js';
import * as loc from '../js/local.js';
import * as Cp from '../js/copia.js';
import * as Arq from '../js/arquivar.js';
import * as Pasta from '../js/pasta.js';
import { lembrete } from '../js/telacopia.js';
import { criarZip, lerZip } from '../js/zip.js';
import { todasFotos } from '../js/laudo.js';
import { TIPOS, montar } from './laudos_teste.js';
import './ajuda.js';

const LOJAS = ['clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas'];
// apaga só o que estes testes criaram
export async function limpar() {
  let n = 0; for (const v of [...await db.listarVistorias(), ...await db.listarLixo()]) if (v.id.startsWith('t37-') || v.t37) { for (const x of todasFotos(v)) await db.excluirFoto(x); await db.excluirVistoria(v.id); n++; }
  for (const l of LOJAS) for (const x of await db.listar(l)) if (x.id.startsWith('t37-')) { await db.excluir(l, x.id); n++; }
  ['fmm-filtro', 'fmm-filtro-tipo', 'fmm-meses', 'fmm-novo'].forEach(k => sessionStorage.removeItem(k)); return n;
}
const RUAS = ['Rua das Palmeiras, 100', 'Avenida do Porto, 1200', 'Rua do Ipê, 45', 'Alameda dos Pinhais, 310'], CID = ['Santos/SP', 'Guarujá/SP', 'São Vicente/SP', 'Praia Grande/SP'];
// clientes, serviços e tarefas do dia: vistoria às 9h, entrega hoje, entrega atrasada, vistoria amanhã, tarefas e um laudo preparado antes
export async function semearDia(h = G.hojeISO()) {
  const d = n => G.maisDias(h, n);
  const c1 = R.clienteNovo('cond', { id: 't37-c1', nome: 'Condomínio Exemplo das Flores', telefone: '(13) 90000-0001', contatos: [R.contatoNovo({ nome: 'Marta Exemplo', papel: 'Síndico(a)', telefone: '(13) 90000-0002', email: 'marta@exemplo.com.br', faz: ['aprova', 'laudo'] }), R.contatoNovo({ nome: 'José Fictício', papel: 'Zelador(a)', telefone: '(13) 90000-0003', faz: ['visita'] }), R.contatoNovo({ nome: 'Rita Administração', papel: 'Administradora', telefone: '(13) 90000-0004', email: 'cobranca@exemplo.com.br', faz: ['cobra'] })] });
  c1.edifs = [R.edNova({ id: 't37-e1', nome: 'Edifício das Flores', endereco: RUAS[0], cidade: CID[0], tipo: 'edificio' })];
  const c2 = R.clienteNovo('pessoa', { id: 't37-c2', nome: 'Cliente Fictícia da Silva', telefone: '(13) 90000-0005' }); c2.edifs = [R.edNova({ id: 't37-e2', endereco: RUAS[1], cidade: CID[1] })];
  for (const c of [c1, c2]) await db.gravar('clientes', c);
  const S = [['s1', c1, { tipo: 'insp', etapa: 'fechado', vistoria: h, hora: '09:00', edId: 't37-e1' }], ['s2', c2, { tipo: 'receb', etapa: 'execucao', entrega: h, edId: 't37-e2' }], ['s3', c1, { etapa: 'execucao', entrega: d(-2), edId: 't37-e1' }], ['s4', c2, { tipo: 'receb', etapa: 'fechado', vistoria: d(1), hora: '14:00', edId: 't37-e2' }], ['s5', c1, { etapa: 'fechado', vistoria: h, hora: '15:30', edId: '' }]];
  for (const [id, c, x] of S) await db.gravar('servicos', G.servicoNovo({ id: `t37-${id}`, clienteId: c.id, ...x }));
  const A = [['a1', { tipo: 'Cobrar', titulo: 'Cobrar a segunda parcela', hora: '15:00', clienteId: 't37-c1' }], ['a2', { tipo: 'Enviar proposta', titulo: 'Enviar proposta', data: d(-3), clienteId: 't37-c2' }], ['a3', { titulo: 'Comprar trena', feitoEm: h }], ['a4', { tipo: 'Pedir documentos', titulo: 'Pedir o projeto elétrico', data: d(1), servicoId: 't37-s1' }], ['a5', { titulo: 'Calibrar o medidor', data: d(20) }]];
  for (const [id, x] of A) await db.gravar('atividades', G.tarefaNova({ id: `t37-${id}`, data: h, ...x }));
  const v = montar('cautelar', 'zero', true); v.id = 't37-hoje'; v.numero = '900/2026'; v.criadoEm = `${d(-3)}T10:00:00.000Z`; v.atualizadoEm = `${d(-3)}T10:00:00.000Z`; v.vistoria.data = h; await db.salvarVistoria(v, true, true);
}
// recebimentos em todas as situações, para cobrar, dar baixa e emitir nota. Os clientes e os serviços são os de semearDia
export async function semearContas(h = G.hojeISO()) {
  const d = n => G.maisDias(h, n), c1 = 't37-c1', c2 = 't37-c2', L = [
    ['l1', { clienteId: c1, servicoId: 't37-s1', valor: 1250.5, venc: d(-12), desc: 'Primeira parcela' }], ['l2', { clienteId: c1, servicoId: 't37-s1', valor: 1250.5, venc: d(3), desc: 'Segunda parcela' }],
    ['l3', { clienteId: c1, servicoId: 't37-s3', valor: 800, venc: d(40), desc: 'Parcela única' }], ['l4', { clienteId: c2, servicoId: 't37-s2', valor: 950, venc: h, desc: 'Recebimento de imóvel' }],
    ['l5', { clienteId: c2, valor: 600, venc: d(-5), pago: d(-5), forma: 'PIX', nf: 'emitir', desc: 'Visita técnica' }], ['l6', { tipo: 'desp', cat: 'ART e taxas', valor: 100, venc: d(1), desc: 'Taxa da ART' }],
    ['l7', { clienteId: c1, servicoId: 't37-s1', valor: 300, venc: h, semData: true, desc: 'Na entrega do laudo' }], ['l8', { clienteId: c2, valor: 450, venc: d(-30), pago: d(-30), forma: 'PIX', nf: 'ok', nfNum: '1234', nfData: d(-29), desc: 'Parecer' }],
    ['l9', { valor: 75, venc: d(-1), desc: 'Avulso, sem cliente' }], ['l10', { clienteId: c1, valor: 220, venc: d(6), nf: 'emitir', desc: 'Relatório extra' }]];
  for (const [id, x] of L) await db.gravar('lancamentos', G.lancNovo({ id: `t37-${id}`, tipo: 'rec', cat: 'Serviços', ...x }));
  return L.length;
}
// clientes para conferir a ordem de A a Z e modelos de ficha de cada tipo de laudo. Os modelos entram na empresa: quem chama guarda e devolve o cadastro
export async function semearNomes() { const N = ['Edifício Aurora', 'Condomínio Edifício Zênite', 'Residencial Bela Vista', 'Água Viva Empreendimentos', 'Carlos Exemplo', 'Condomínio', 'Ed. Delta', 'ávila teste']; for (const [i, nome] of N.entries()) await db.gravar('clientes', R.clienteNovo(/^(Ed|Cond|Res)/.test(nome) ? 'cond' : 'pessoa', { id: `t37-n${i}`, nome, criadoEm: `2026-0${i + 1}-01T10:00:00.000Z`, atualizadoEm: `2026-0${i + 1}-01T10:00:00.000Z` })); return N.length; }
export const MODELOS = [
  { id: 't37-m1', itemId: 'piso-caimento', titulo: 'Caimento contrário ao ralo', requisito: 'Requisito de teste', destaque: 'uso', titManual: false, descricao: 'No {ambiente}, {local}, a água corre para o lado oposto ao ralo e fica parada junto à parede.' },
  { id: 't37-m2', itemId: 'ele-especif', titulo: 'Tomada sem energia', requisito: '', destaque: 'seg', titManual: true, descricao: '' },
  { id: 't37-m3', itemId: 'item-que-nao-existe', titulo: 'Item incluído por mim', requisito: 'Memorial', destaque: '', titManual: true, descricao: 'Texto curto.' }];
// n trabalhos de tipos e meses diferentes: um a cada 6 dias para trás
export async function semear(n = 60, h = G.hojeISO()) {
  for (let i = 0; i < n; i++) {
    const t = i % 11 === 10 ? 'croqui' : TIPOS[i % TIPOS.length], v = t === 'croqui' ? { ...montar('recebimento', 'zero', false), tipoLaudo: 'croqui', croqui: { titulo: `Croqui de teste ${i}`, folhas: [{ id: `f${i}`, nome: 'Folha 1', planta: null }], rev: null } } : montar(t, i % 3 ? 'parte' : 'tudo3', true), dia = G.maisDias(h, -1 - i * 6);
    v.id = `t37-v${i}`; v.numero = `${String(300 - i).padStart(3, '0')}/${dia.slice(0, 4)}`; v.criadoEm = `${dia}T09:00:00.000Z`; v.atualizadoEm = `${G.maisDias(dia, i % 4)}T15:00:00.000Z`; v.vistoria.data = dia; v.imovel.endereco = RUAS[i % 4]; v.imovel.cidade = CID[i % 4]; v.cliente.nome ||= `Cliente ${i}`; if (i % 5 === 0 && t !== 'croqui') v.emitidoEm = dia;
    await db.salvarVistoria(v, true, true);
  }
  return n;
}
// ---------- croqui: traço de mentira no editor aberto ----------
export const traco = (x1, y1, x2, y2) => { const c = document.querySelector('#dcv'), r = c.getBoundingClientRect(), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, isPrimary: true, pointerType: 'mouse', clientX: r.left + x * r.width, clientY: r.top + y * r.height, buttons: t === 'pointerup' ? 0 : 1, button: 0, bubbles: true, cancelable: true, pressure: 0.5 })); ev('pointerdown', x1, y1); for (let i = 1; i < 6; i++) ev('pointermove', x1 + (x2 - x1) * i / 5, y1 + (y2 - y1) * i / 5); ev('pointerup', x2, y2); };
// ---------- troca de tipo: um laudo trocado tem de ficar igual a um começado no tipo certo ----------
const BOT = { recebimento: /recebimento de im/, obra: /recebimento de obra/, areas: /áreas comuns/, inspecao: /^Inspeção/, cautelar: /cautelar de vizinhança: edifi/, via: /cautelar de vizinhança: via/, patologia: /Investigação/ };
const abrirNovo = async t => { await ir('#/nova', 250); const b = bt(t === 'cautelar' || t === 'via' ? /cautelar/ : BOT[t]); b.click(); await pausa(250); if (t === 'cautelar' || t === 'via') { mb(t === 'via' ? /via|rua/i : /edifica/i).click(); await pausa(250); } return location.hash.split('/')[2]; };
const limpo = v => { const { id, criadoEm, vez, por, atualizadoEm, ...x } = structuredClone(v); x.ambientes.forEach(a => { delete a.id; }); return x; };
const difere = (a, b, p = '') => (typeof a !== 'object' || !a || !b || typeof b !== 'object' ? (JSON.stringify(a) === JSON.stringify(b) ? [] : [`${p}: ${JSON.stringify(a)?.slice(0, 60)} ≠ ${JSON.stringify(b)?.slice(0, 60)}`]) : [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => difere(a[k], b[k], `${p}.${k}`)));
export async function trocas(de = Object.keys(BOT)) {
  const R = { ok: 0, erros: [] }, novo = {};
  const gravado = async id => { por('imovel.cidade', 'Santos/SP'); await pausa(420); return db.lerVistoria(id); };
  for (const t of Object.keys(BOT)) { const id = await abrirNovo(t); novo[t] = limpo(await gravado(id)); await db.excluirVistoria(id); }
  for (const a of de) for (const b of Object.keys(BOT)) {
    if (a === b) continue; const id = await abrirNovo(a); document.querySelector('#trocat').click(); await pausa(60); const op = [...jan().querySelectorAll('[data-tt]')].find(x => BOT[b].test(x.innerText)); if (!op) { R.erros.push(`${a} → ${b}: sem opção`); continue; }
    op.click(); await pausa(120); if (jan()) { R.erros.push(`${a} → ${b}: pediu confirmação sem nada preenchido: ${jan().innerText.slice(0, 200)}`); jan().remove(); continue; }
    const v = limpo(await gravado(id)), d = difere(v, novo[b]); if (d.length) R.erros.push(`${a} → ${b}: ${d.slice(0, 4).join(' ; ')}`); else R.ok++; await db.excluirVistoria(id);
  }
  await ir('#/', 300); return R;
}
// ---------- fotos: ordem, passar para outra lista, excluir e desfazer ----------
import { fotoTeste } from './ajuda.js';
import { revisar } from './laudos_teste.js';
import { listasDeFotos } from '../js/arrumarfotos.js';
const espera = async (f, ms = 3000) => { for (const fim = Date.now() + ms; Date.now() < fim;) { const x = f(); if (x) return x; await pausa(40); } return null; };
export async function laudoComFotos(t, id, q = 5, rev = false) {
  const v = rev ? revisar(t, 'x-c') : montar(t, 'tudo3', true); v.id = id; v.numero = '700/2026';
  const nova = async (tx, leg) => { const k = db.uid(); await db.salvarFoto(k, await fotoTeste({ t: tx, w: 400, h: 300, cor: `hsl(${Math.random() * 360} 40% 55%)` })); return { id: k, leg, em: '2026-12-10T10:32' }; };
  v.ncs.forEach(n => { n.fotos = []; }); for (let i = 0; i < q; i++) v.ncs[0].fotos.push(await nova(`F${i + 1}`, `f${i + 1}`)); if (rev) v.ncs[0].rev = { s: '', obs: '', fotos: [await nova('R1', 'r1'), await nova('R2', 'r2')] };
  if (v.invest) v.invest.ens = [{ id: 'e1', tp: '', nome: 'Termografia', ambId: v.ambientes[0].id, ncs: [], data: '', instr: '', quem: '', pts: [], res: '', lim: '', fotos: [await nova('E1', 'e1')] }];
  await db.salvarVistoria(v, false, true); return v;
}
export async function arrumar() {
  const R = [], ok = (n, c, x = '') => R.push(`${c ? 'ok' : 'FALHOU'} ${n}${c ? '' : ` ${JSON.stringify(x)}`}`), leg = async (id, k) => { await pausa(420); const v = await db.lerVistoria(id); return listasDeFotos(v).find(x => x.k === k).pega(v).map(f => f.leg).join(','); };
  const toca = (...n) => n.forEach(i => document.querySelectorAll('.arr-f')[i - 1].click()), bot = s => document.querySelector(s).click(), desfaz = async () => { [...document.querySelectorAll('.toast button')].at(-1).click(); await pausa(500); };
  let v = await laudoComFotos('recebimento', 't37-f1'); const n1 = v.ncs[0].id, n2 = v.ncs[1].id, a1 = v.ambientes[0].id, k = `nc-${n1}`;
  await ir(`#/v/t37-f1/nc/${n1}`, 500); const b = document.querySelector('.arr-l'); ok('botão na ficha', b?.getAttribute('href') === `#/v/t37-f1/arrumar/${k}`, b?.outerHTML); location.hash = b.getAttribute('href'); await pausa(500); ok('5 fotos na tela', document.querySelectorAll('.arr-f').length === 5);
  ok('barra escondida', document.querySelector('.arr-b').hidden); toca(4); bot('#aant'); bot('#aant'); ok('foto 4 vai para a 2ª', await leg('t37-f1', k) === 'f1,f4,f2,f3,f5', await leg('t37-f1', k)); bot('#aant'); ok('e para a 1ª, com "Antes" desligado', await leg('t37-f1', k) === 'f4,f1,f2,f3,f5' && document.querySelector('#aant').disabled);
  bot('#alimpa'); toca(1, 2); bot('#adep'); ok('duas juntas andam', await leg('t37-f1', k) === 'f2,f4,f1,f3,f5', await leg('t37-f1', k)); for (let i = 0; i < 5; i++) bot('#adep'); ok('param no fim', await leg('t37-f1', k) === 'f2,f3,f5,f4,f1' && document.querySelector('#adep').disabled, await leg('t37-f1', k)); ok('ordem na tela igual à gravada', [...document.querySelectorAll('.arr-f small')].map(x => x.innerText).join() === 'f2,f3,f5,f4,f1');
  bot('#apas'); await pausa(200); const ops = [...jan().querySelectorAll('[data-es]')].map(x => x.dataset.es); ok('destinos sem a própria ficha e sem a ART', !ops.includes(k) && !ops.includes('art') && ops.includes(`nc-${n2}`) && ops.includes(`ger-${a1}`) && ops.includes('imovel'), ops); ok('mesmo ambiente primeiro', ops[0].includes(v.ncs.find(n => n.id !== n1 && n.ambId === v.ncs[0].ambId)?.id || a1), ops);
  [...jan().querySelectorAll('[data-es]')].find(x => x.dataset.es === `nc-${n2}`).click(); ok('passaram para a outra ficha', await leg('t37-f1', k) === 'f2,f3,f5' && await leg('t37-f1', `nc-${n2}`) === 'f4,f1', [await leg('t37-f1', k), await leg('t37-f1', `nc-${n2}`)]); ok('aviso', /2 fotos passaram para/.test(toasts().at(-1)), toasts());
  await desfaz(); ok('desfazer devolve ao lugar', await leg('t37-f1', k) === 'f2,f3,f5,f4,f1' && await leg('t37-f1', `nc-${n2}`) === '', await leg('t37-f1', k));
  toca(1, 3); bot('#aexc'); await pausa(150); const f2 = (await db.lerVistoria('t37-f1')).ncs[0].fotos[0].id; mb(/Excluir/).click(); ok('exclui duas', await leg('t37-f1', k) === 'f3,f4,f1' && !!await db.lerFoto(f2), await leg('t37-f1', k)); await desfaz(); ok('volta com o arquivo', await leg('t37-f1', k) === 'f2,f3,f5,f4,f1' && !!await db.lerFoto(f2) && !localStorage.getItem('fmm-saiu'));
  toca(5); bot('#apas'); await pausa(150); [...jan().querySelectorAll('[data-es]')].find(x => x.dataset.es === `ger-${a1}`).click(); ok('passa para foto geral', await leg('t37-f1', `ger-${a1}`) === 'f1', await leg('t37-f1', `ger-${a1}`)); await ir('#/', 400); await desfaz(); ok('desfazer de outra tela', await leg('t37-f1', k) === 'f2,f3,f5,f4,f1' && await leg('t37-f1', `ger-${a1}`) === '', [await leg('t37-f1', k), await leg('t37-f1', `ger-${a1}`)]);
  await ir(`#/v/t37-f1/nc/${n1}`, 500); document.querySelectorAll('[data-xf]')[1].click(); await pausa(150); mb(/Excluir/).click(); ok('× da ficha exclui', await leg('t37-f1', k) === 'f2,f5,f4,f1'); await desfaz(); ok('× da ficha desfaz', await leg('t37-f1', k) === 'f2,f3,f5,f4,f1' && document.querySelectorAll('.fotos figure').length === 5);
  await ir(`#/v/t37-f1/arrumar/${k}`, 400); bot('.arr-f'); bot('#atudo'); bot('#apas'); await pausa(150); jan().querySelector('[data-es="imovel"]').click(); await pausa(600); ok('lista vazia volta para a ficha', location.hash === `#/v/t37-f1/nc/${n1}`, location.hash); await desfaz(); ok('e desfaz', await leg('t37-f1', k) === 'f2,f3,f5,f4,f1');
  // revistoria: as fotos da vistoria anterior e as de agora não se misturam
  v = await laudoComFotos('recebimento', 't37-f2', 2, true); const vel = v.ncs[0].id; await ir(`#/v/t37-f2/arrumar/rev-${vel}`, 500); ok('revistoria: fotos de agora', document.querySelectorAll('.arr-f').length === 2); toca(1); bot('#apas'); await pausa(150); const o2 = [...jan().querySelectorAll('[data-es]')].map(x => x.dataset.es); ok('só destinos de agora', o2.some(x => x.startsWith('rev-')) && !o2.some(x => x.startsWith('nc-') && !v.ncs.find(n => `nc-${n.id}` === x)?.novaRev), o2); jan().remove();
  // investigação: do ensaio para a ficha
  v = await laudoComFotos('patologia', 't37-f3', 1); await ir('#/v/t37-f3/ensaios/e1', 600); ok('botão no ensaio', !!document.querySelector('.arr-l')); await ir('#/v/t37-f3/arrumar/ens-e1', 400); toca(1); bot('#apas'); await pausa(150); [...jan().querySelectorAll('[data-es]')].find(x => x.dataset.es === `nc-${v.ncs[0].id}`).click(); ok('do ensaio para a ficha', await leg('t37-f3', `nc-${v.ncs[0].id}`) === 'f1,e1'); await espera(() => location.hash.endsWith('/ensaios/e1')); ok('volta ao ensaio', location.hash === '#/v/t37-f3/ensaios/e1', location.hash);
  ok('sem erros', !erros.length, erros); return R;
}
// ---------- fotos: laudo já entregue, páginas da ART e ambiente no formato antigo (uma foto só) ----------
export async function arrumarEspeciais() {
  const R = [], ok = (n, c, x = '') => R.push(`${c ? 'ok' : 'FALHOU'} ${n}${c ? '' : ` ${JSON.stringify(x)}`}`), Em = await import('../js/emissao.js'), CF = { toast: () => {} };
  const abre = async (id, k) => { await ir('#/', 250); await ir(`#/v/${id}/arrumar/${k}`, 450); }, fs = () => [...document.querySelectorAll('.arr-f')];
  // laudo entregue: mudar a ordem das fotos muda o laudo, então o app pergunta antes de gravar
  let v = await laudoComFotos('cautelar', 't37-f5', 3); await Em.guardarPdf(CF, v, new Blob(['x'], { type: 'application/pdf' }), 'x.pdf'); v.emitidoEm = '2026-12-20'; v.emitidos.at(-1).entregue = '2026-12-20T10:00:00.000Z'; await db.salvarVistoria(v, false, true);
  await abre('t37-f5', `nc-${v.ncs[0].id}`); fs()[0].click(); document.querySelector('#adep').click(); await pausa(500); const m = document.querySelector('.modal'); ok('laudo entregue pergunta antes', /já foi emitido/.test(m?.innerText || ''), m?.innerText); [...(m?.querySelectorAll('button') || [])].find(b => /Corrigir este laudo/.test(b.textContent))?.click(); await pausa(500);
  let g = await db.lerVistoria('t37-f5'); ok('depois de "Corrigir", grava a ordem', g.ncs[0].fotos.map(f => f.leg).join() === 'f2,f1,f3', g.ncs[0].fotos.map(f => f.leg));
  // páginas da ART: só ordem e excluir
  v = await laudoComFotos('cautelar', 't37-f6', 1); v.artFotos = []; for (const n of [1, 2, 3]) { const k = db.uid(); await db.salvarFoto(k, await fotoTeste({ t: `ART ${n}`, w: 300, h: 420, cor: '#668' })); v.artFotos.push({ id: k, leg: `p${n}` }); } v.opcionais.art = true;
  // formato antigo: o ambiente guardava uma foto geral só
  const a = v.ambientes.find(x => x.tipo !== 'G' && x.tipo !== 'P'), kg = db.uid(); await db.salvarFoto(kg, await fotoTeste({ t: 'GERAL', w: 400, h: 300, cor: '#486' })); delete a.fotosGerais; a.fotoGeral = kg; await db.salvarVistoria(v, false, true);
  await ir('#/v/t37-f6/art', 500); ok('botão da ART', /Mudar a ordem das páginas/.test(app.innerText), app.innerText.slice(0, 200)); await abre('t37-f6', 'art'); ok('ART: sem "Passar para"', fs().length === 3 && !document.querySelector('#apas') && /Ordem das páginas/.test(document.body.innerText), fs().length); fs()[2].click(); document.querySelector('#aant').click(); await pausa(500); g = await db.lerVistoria('t37-f6'); ok('ART: ordem gravada', g.artFotos.map(f => f.leg).join() === 'p1,p3,p2', g.artFotos.map(f => f.leg));
  await abre('t37-f6', `ger-${a.id}`); ok('formato antigo: a foto aparece', fs().length === 1, [fs().length, app.innerText.slice(0, 120)]); fs()[0]?.click(); document.querySelector('#apas')?.click(); await pausa(200); const d = [...document.querySelectorAll('.modal button')].find(b => /AN-01|AN 01/.test(b.innerText)); ok('formato antigo: passa para a ficha', !!d, document.querySelector('.modal')?.innerText.slice(0, 200)); d?.click(); await pausa(500); g = await db.lerVistoria('t37-f6'); ok('a foto está na ficha e saiu do ambiente', g.ncs[0].fotos.some(f => (f.id || f) === kg) && !JSON.stringify(g.ambientes.find(x => x.id === a.id)).includes(kg), g.ncs[0].fotos);
  ok('sem erros', !erros.length, erros); await ir('#/', 300); return R;
}
// ---------- troca de tipo com locais e item extra já criados: o que sai, o que fica e o "Desfazer" ----------
export async function trocaComLocais() {
  const R = [], ok = (n, c, x = '') => R.push(`${c ? 'ok' : 'FALHOU'} ${n}${c ? '' : ` ${JSON.stringify(x)}`}`), L = v => v.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P').map(a => a.nome || a.id).join();
  const semear = async (t, id) => { const v = montar(t, 'novo'); v.id = id; v.numero = '710/2026'; v.ncs = []; v.ambientes.forEach(a => { a.itens = {}; delete a.fotos; delete a.fotoGeral; delete a.med; delete a.obs; }); v.revisao = 'R00'; v.emitidoEm = ''; v.emitidos = []; v.assinatura = ''; return v; };
  const para = async (id, re) => { await ir(`#/v/${id}/dados`, 450); document.querySelector('#trocat').click(); await pausa(80); const op = [...(jan()?.querySelectorAll('[data-tt]') || [])].find(x => re.test(x.innerText)); op?.click(); await pausa(150); return !!op; };
  // recebimento → obra: os mesmos ambientes, sem confirmação
  let v = await semear('recebimento', 't37-t1'); const loc = v.ambientes.find(a => a.tipo !== 'G' && a.tipo !== 'P'); loc.extras = [{ id: 'xx1', t: 'Item extra de teste', c: 'C' }]; await db.salvarVistoria(v, false, true); const antes = JSON.stringify(limpo(await db.lerVistoria('t37-t1'))), locais = L(v);
  await para('t37-t1', BOT.obra); ok('recebimento → obra não pede confirmação', !jan(), jan()?.innerText); await pausa(450); let g = await db.lerVistoria('t37-t1'); ok('os locais e o item extra continuam', L(g) === locais && g.tipoLaudo === 'obra' && g.ambientes.some(a => a.extras?.length), [L(g), locais]);
  [...document.querySelectorAll('.toast button')].find(b => /Desfazer/.test(b.textContent)).click(); await pausa(600); g = await db.lerVistoria('t37-t1'); ok('desfazer devolve igual', JSON.stringify(limpo(g)) === antes || !difere(limpo(g), JSON.parse(antes)).length, difere(limpo(g), JSON.parse(antes)).slice(0, 4));
  // recebimento → cautelar: os locais saem, com aviso
  await para('t37-t1', BOT.cautelar); const tx1 = jan()?.innerText || ''; ok('recebimento → cautelar avisa o que sai', /lista de locais, com \d+ nomes?/.test(tx1) && /itens que você incluiu/.test(tx1), tx1); [...jan().querySelectorAll('button')].find(b => b.textContent === 'Cancelar').click(); await pausa(450); ok('cancelar não muda nada', JSON.stringify(limpo(await db.lerVistoria('t37-t1'))) === antes || !difere(limpo(await db.lerVistoria('t37-t1')), JSON.parse(antes)).length);
  await para('t37-t1', BOT.cautelar); [...jan().querySelectorAll('button')].find(b => b.textContent === 'Trocar').click(); await pausa(600); g = await db.lerVistoria('t37-t1'); ok('trocou', g.tipoLaudo === 'cautelar' && !g.ambientes.some(a => a.extras?.length), g.tipoLaudo);
  [...document.querySelectorAll('.toast button')].find(b => /Desfazer/.test(b.textContent)).click(); await pausa(600); g = await db.lerVistoria('t37-t1'); ok('desfazer devolve os locais', L(g) === locais && g.tipoLaudo === 'recebimento' && !difere(limpo(g), JSON.parse(antes)).length, difere(limpo(g), JSON.parse(antes)).slice(0, 4));
  // com resposta no checklist, não troca
  g.ambientes.find(a => a.tipo !== 'G' && a.tipo !== 'P').itens = { 'x-1': { s: 'C' } }; await db.salvarVistoria(g, false, true); await ir('#/', 250); await ir('#/v/t37-t1/dados', 450); document.querySelector('#trocat').click(); await pausa(80); ok('com resposta, explica por que não troca', /não troca mais/.test(jan()?.innerText || '') && /1 resposta/.test(jan().innerText), jan()?.innerText); jan()?.remove();
  ok('sem erros', !erros.length, erros); await ir('#/', 300); return R;
}
// ---------- clientes e gestão: PIX, cobrança, nota, calendário, resumo do cliente, ordem e modelos ----------
import { lerChave, crc16, copiaECola } from '../js/pix.js';
import { texto, destinos, naHora } from '../js/cobrar.js';
import * as cfg from '../js/config.js';
export async function contas() {
  const Q = { ok: 0, erros: [] }, ve = (n, c, x) => { if (c) Q.ok++; else Q.erros.push(`${n}: ${JSON.stringify(x)}`); }, h = G.hojeISO(), d = n => G.maisDias(h, n), antes = localStorage.getItem('fmm-empresa'), E = { nome: 'Empresa de Teste', razao: 'Empresa de Teste Ltda', cidade: 'São Vicente/SP', pix: '11.222.333/0001-81', pixNome: '' };
  // os dois exemplos completos do manual do Banco Central e o valor de conferência do CRC
  ve('CRC', crc16('123456789') === '29B1', crc16('123456789'));
  ve('exemplo 1 do manual', copiaECola({ chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Fulano de Tal', cidade: 'BRASILIA' }).endsWith('63041D3D'), copiaECola({ chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Fulano de Tal', cidade: 'BRASILIA' }));
  ve('exemplo 2 do manual', crc16('00020104141234567890123426580014BR.GOV.BCB.PIX0136123e4567-e12b-12d1-a456-42665544000027300012BR.COM.OUTRO011001234567895204000053039865406123.455802BR5917NOME DO RECEBEDOR6008BRASILIA61087007490062190515RP12345678-201980390012BR.COM.OUTRO01190123.ABCD.3456.WXYZ6304') === 'AD38');
  // o código montado, lido campo a campo
  const ler = s => { const o = {}; for (let i = 0; i < s.length;) { const n = +s.slice(i + 2, i + 4); o[s.slice(i, i + 2)] = s.slice(i + 4, i + 4 + n); i += 4 + n; } return o; }, c = copiaECola({ chave: E.pix, nome: 'Ações & Construção José D\'Ávila Engenharia', cidade: E.cidade, valor: 1234.5 }), o = ler(c), pg = ler(o['26']);
  ve('campos do código', o['54'] === '1234.50' && o['58'] === 'BR' && o['60'] === 'Sao Vicente' && o['59'].length <= 25 && /^[\x20-\x7e]+$/.test(c) && pg['01'] === '11222333000181' && crc16(c.slice(0, -4)) === c.slice(-4), o);
  for (const [t, tipo] of [['11.222.333/0001-81', 'CNPJ'], ['12.ABC.345/01DE-35', 'CNPJ'], ['529.982.247-25', 'CPF'], ['(13) 91234-5678', 'celular'], ['13912345678', 'celular'], ['+5513912345678', 'celular'], ['a@b.com', 'e-mail'], ['123e4567e12b12d1a456426655440000', 'aleatória']]) ve(`chave ${t}`, lerChave(t)?.tipo === tipo, lerChave(t));
  for (const t of ['11.222.333/0001-82', '529.982.247-26', '1391234', 'abc', '000.000.000-00']) ve(`recusa ${t}`, !!lerChave(t)?.erro, lerChave(t)); ve('vazia', lerChave('  ') === null);
  // mensagem em cada situação
  await semearDia(); await semearContas(); const D = await G.lerTudo(cfg.ler()), L = id => D.lancamentos.find(l => l.id === `t37-${id}`), cl = id => D.clientes.find(x => x.id === `t37-${id}`), sv = l => D.servicos.find(s => s.id === l.servicoId), T = (id, x = {}) => texto(L(id), { c: cl(L(id).clienteId.slice(4)), s: sv(L(id)), E, h, ...x });
  ve('vencido', /venceu em/.test(T('l1')) && /Se já foi pago/.test(T('l1')) && T('l1').includes('R$ 1.250,50') && T('l1').includes('Chave PIX (CNPJ): 11.222.333/0001-81') && T('l1').includes('Em nome de: Empresa de Teste Ltda') && !/undefined|null|NaN|\u00a0/.test(T('l1')), T('l1'));
  ve('vence hoje', /vence hoje/.test(T('l4')), T('l4')); ve('a vencer', /vence em/.test(T('l2')), T('l2')); ve('sem chave', !/PIX/.test(T('l1', { E: { ...E, pix: '' } }))); ve('chave errada não vai', !/PIX/.test(T('l1', { E: { ...E, pix: '123' } })));
  ve('sem cliente', !/undefined|null/.test(texto(L('l9'), { E, h })), texto(L('l9'), { E, h })); const ds = destinos(cl('c1')); ve('quem cobra vem primeiro', ds[0]?.faz?.includes('cobra'), ds.map(x => x.nome)); ve('pessoa', T('l4', { quem: destinos(cl('c2'))[0] }).startsWith('Olá, Cliente!'), T('l4', { quem: destinos(cl('c2'))[0] }).slice(0, 40));
  ve('botão só na hora', ['l1', 'l2', 'l4', 'l9'].every(i => naHora(L(i))) && !['l3', 'l5', 'l6', 'l7', 'l8', 'l10'].some(i => naHora(L(i))), D.lancamentos.filter(l => naHora(l)).map(l => l.id));
  // telas
  await ir('#/', 250); await ir('#/gestao/financeiro', 450); ve('cobrar na lista', !!document.querySelector('[data-lk="t37-l1"]') && !document.querySelector('[data-lk="t37-l10"]')); ve('notas a emitir', document.querySelectorAll('[data-ln]').length === (d(6).slice(0, 7) === h.slice(0, 7) ? 2 : 1), document.querySelector('.notas')?.innerText);
  document.querySelector('[data-lk="t37-l1"]').click(); await pausa(200); ve('janela de cobrar', /1\.250,50/.test(jan().querySelector('textarea').value)); document.querySelector('.modal').remove();
  // calendário: dois lembretes por compromisso
  const ics = await G.ics([{ id: 'a', t: 'Com hora', data: d(2), hora: '09:00' }, { id: 'b', t: 'Sem hora', data: d(3) }]).text(); ve('lembretes', ['-P1D', '-PT1H', '-PT15H', 'PT9H'].every(t => ics.includes(`TRIGGER:${t}\r\n`)) && ics.split('BEGIN:VALARM').length === 5 && ics.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75), ics);
  await ir('#/gestao/agenda/lista', 400); ve('um de cada vez', document.querySelectorAll('[data-cal]').length === 7, document.querySelectorAll('[data-cal]').length);
  // resumo do cliente, ordem e modelos
  await ir('#/c/t37-c1', 450); const t = document.querySelector('.tiles').innerText; ve('resumo', /3\n/.test(t) && /atraso/.test(t) && /entrega atrasada/.test(t), t); await semearNomes(); localStorage.setItem('fmm-ordem-cli', 'az'); await ir('#/clientes', 450); const n = [...document.querySelectorAll('#clis [data-i] b')].map(x => x.innerText).filter(x => !/Exemplo das|Fictícia/.test(x)); ve('de A a Z', n.join('|') === 'Água Viva Empreendimentos|Edifício Aurora|ávila teste|Residencial Bela Vista|Carlos Exemplo|Condomínio|Ed. Delta|Condomínio Edifício Zênite', n); localStorage.removeItem('fmm-ordem-cli');
  const X = cfg.ler(); X.modelos = structuredClone(MODELOS); cfg.salvar(X); await ir('#/empresa/modelos', 400); ve('modelos', document.querySelectorAll('[data-m]').length === 3 && /Itens que você incluiu/.test(document.querySelector('main').innerText));
  if (antes === null) localStorage.removeItem('fmm-empresa'); else localStorage.setItem('fmm-empresa', antes); await ir('#/', 300); return Q;
}
// ---------- cópia de segurança: partes, só o que mudou, laudos arquivados e pasta ----------
const sha = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
// tudo o que está no aparelho: textos e, de cada foto, o tipo e o resumo do conteúdo. "vez" e "por" são controles de janela e mudam a cada gravação
export async function retrato() {
  const T = await Cp.lerTudo(), f = {}; for (const id of (await db.chavesFotos()).sort()) { const b = await db.lerFoto(id); f[id] = `${b.type} ${b.size} ${await sha(b)}`; }
  for (const g in T) T[g] = T[g].map(({ vez, por, ...o }) => o).sort((a, b) => a.id.localeCompare(b.id)); return JSON.stringify({ T, f });
}
// como um aparelho novo. Só roda no endereço local, onde tudo é de teste
export async function esvaziar() {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) throw new Error('só no endereço local');
  for (const v of await db.listarVistorias()) await db.excluirVistoria(v.id); for (const l of LOJAS) for (const x of await db.listar(l)) await db.excluir(l, x.id); for (const id of await db.chavesFotos()) await db.excluirFoto(id);
}
const caderno = () => { const Q = { ok: 0, erros: [] }; return [Q, (n, c, x) => { if (c) Q.ok++; else Q.erros.push(`${n}: ${JSON.stringify(x)}`.slice(0, 400)); }]; };
const arqDe = (blob, nome) => new File([blob], nome, { type: 'application/zip' }), CHAVES = ['fmm-copia', 'fmm-pasta', 'fmm-mudou'];
const guardarChaves = async () => { const m = CHAVES.map(k => [k, localStorage.getItem(k)]), c = await loc.ler('copiadas'), p = await loc.ler('pasta'); return async () => { m.forEach(([k, x]) => (x === null ? localStorage.removeItem(k) : localStorage.setItem(k, x))); for (const [id, o] of [['copiadas', c], ['pasta', p]]) if (o) await loc.gravar(o); else await loc.apagar(id); }; };
const falha = async f => { try { await f(); return ''; } catch (e) { return e.message; } };
// limite para a cópia sair em n partes, pelo tamanho real das fotos que estão no navegador
const limiteDe = async n => { let s = 0; for (const id of await Cp.idsDaCopia()) s += (await db.lerFoto(id))?.size || 0; return Math.ceil(s / n); };

export async function copias() {
  const [Q, ve] = caderno(), volta = await guardarChaves(), arqs = []; await loc.apagar('copiadas'); localStorage.removeItem('fmm-copia');
  try {
    for (const [i, t] of ['recebimento', 'cautelar', 'patologia'].entries()) await laudoComFotos(t, `t37-cp${i}`, 5, i === 0); await db.salvarFoto('rasc-t37', new Blob(['x']));
    ve('antes da primeira cópia', await Cp.idsNovos() === null && !Cp.ultima());
    const todos = await Cp.idsDaCopia(), vistos = [], limite = await limiteDe(4); let soma = 0;
    for await (const x of Cp.partes('tudo', { limite })) { const f = arqDe(x.blob, `p${x.parte}.zip`), z = await lerZip(f), d = JSON.parse(await z.get('dados.json').texto()); arqs.push(f); vistos.push(...x.ids); soma += x.blob.size; ve(`parte ${x.parte} é uma cópia válida`, z.size === x.ids.length + 1 && d.vistorias.length === x.T.vistorias.length && d.parte === x.parte && d.ultima === x.ultima && Object.keys(d.tipos).length === x.ids.length, [z.size, x.ids.length, d.parte, d.ultima]); await Cp.anotarCopia('tudo', x, soma); }
    ve('saiu em partes', arqs.length > 2, arqs.length); ve('cada foto em uma parte só', new Set(vistos).size === vistos.length && vistos.length === todos.length && !vistos.includes('rasc-t37'), [vistos.length, todos.length]);
    const u = Cp.ultima(); ve('completa anotada', u.tam === soma && u.partes === arqs.length && !u.parcial && Cp.completa().em === u.em, u); ve('nada novo depois dela', (await Cp.idsNovos()).length === 0);
    // só o que mudou
    await laudoComFotos('obra', 't37-cp9', 3); ve('três fotos novas', (await Cp.idsNovos()).length === 3, await Cp.idsNovos());
    const m = []; for await (const x of Cp.partes('mudou')) { m.push(x); await Cp.anotarCopia('mudou', x, x.blob.size); } arqs.push(arqDe(m[0].blob, 'mudou.zip'));
    ve('leva só as novas', m.length === 1 && m[0].ids.length === 3 && m[0].ultima, m.map(x => x.ids.length)); ve('a completa continua anotada', Cp.ultima().parcial && Cp.completa().em === u.em && (await Cp.idsNovos()).length === 0);
    // outra completa, parada depois da primeira parte: o que já tinha cópia continua com cópia
    const c0 = Cp.ultima().em; await db.salvarFoto('t37-solta', new Blob(['y'.repeat(50)])); for await (const x of Cp.partes('tudo', { limite })) { await Cp.anotarCopia('tudo', x, 1); break; }
    ve('parou no meio: nada se perde', Cp.ultima().em === c0 && (await Cp.idsNovos()).every(id => id === 't37-solta'), await Cp.idsNovos()); await db.excluirFoto('t37-solta');
    await db.excluirFoto('rasc-t37'); const antes = await retrato();
    // aparelho novo: primeiro só o arquivo do que mudou, depois os outros
    await esvaziar(); let r = await Cp.abrir([arqs.at(-1)]), f = await Cp.aplicar(r, false); ve('avisa o que falta', f.n === todos.length - (await fora(todos)) && f.em > 0, [f, todos.length]);
    r = await Cp.abrir(arqs.slice(0, -1)); f = await Cp.aplicar(r, false); ve('completou', f.n === 0, f); ve('igual ao que era', await retrato() === antes);
    // todos de uma vez, fora de ordem
    await esvaziar(); r = await Cp.abrir([...arqs].reverse()); ve('uma cópia só', r.d.vistorias.length === JSON.parse(antes).T.vistorias.length && r.fotos === Object.keys(JSON.parse(antes).f).length, [r.d.vistorias.length, r.fotos]); f = await Cp.aplicar(r, false); ve('igual de uma vez', f.n === 0 && await retrato() === antes, f);
    r = await Cp.abrir(arqs); ve('de novo: nada novo', !r.fotos && Cp.GAVETAS.every(g => !r.plano[g].novos.length && !r.plano[g].trocar.length));
    // mudou aqui depois da cópia: a cópia não passa por cima. Mudou na cópia: ela vale
    const v = await db.lerVistoria('t37-cp9'); v.numero = 'mexido'; await db.salvarVistoria(v); r = await Cp.abrir(arqs); await Cp.aplicar(r, false); ve('o mais novo daqui fica', r.plano.vistorias.velhos === 1 && (await db.lerVistoria('t37-cp9')).numero === 'mexido');
    const w = await db.lerVistoria('t37-cp9'); w.atualizadoEm = '2026-01-01T00:00:00.000Z'; await db.salvarVistoria(w, true, true); r = await Cp.abrir(arqs); await Cp.aplicar(r, false); ve('o mais novo da cópia entra', r.plano.vistorias.trocar.length === 1 && (await db.lerVistoria('t37-cp9')).numero === '700/2026');
    // só a empresa e arquivos errados
    const e = (await Cp.partes('empresa').next()).value; r = await Cp.abrir([arqDe(e.blob, 'e.zip')]); ve('só a empresa', r.d.soEmpresa && !r.d.vistorias.length && r.igualEmpresa, [r.d.soEmpresa, r.igualEmpresa]);
    ve('arquivo cortado', /não é um .zip ou está incompleto/.test(await falha(() => Cp.abrir([arqDe(arqs[0].slice(0, arqs[0].size * 0.6), 'x.zip')])))); ve('zip de outra coisa', /"outro.zip" não é uma cópia/.test(await falha(async () => Cp.abrir([arqDe(await criarZip([{ nome: 'a.txt', dados: 'oi' }]), 'outro.zip')]))));
    // ninguém salvou a tela Empresa: os valores de fábrica, mesmo de uma cópia feita antes dos campos do PIX, não contam como diferença
    const minha = cfg.bruto();
    try { cfg.trocar(null); const { pix, pixNome, nota, ...velha } = cfg.ler(), z = await criarZip([{ nome: 'dados.json', dados: JSON.stringify({ formato: Cp.FORMATO, em: new Date().toISOString(), empresa: velha, vistorias: [], tipos: {} }) }]); r = await Cp.abrir([arqDe(z, 'v36.zip')]); ve('empresa de fábrica é igual', r.igualEmpresa); cfg.trocar({ ...velha, nome: 'Outra' }); r = await Cp.abrir([arqDe(z, 'v36.zip')]); ve('empresa mudada é diferente', !r.igualEmpresa); } finally { cfg.trocar(minha); }
    ve('empresa intacta', cfg.bruto() && JSON.stringify(cfg.bruto()).length > 100);
  } finally { for (const id of ['t37-cp0', 't37-cp1', 't37-cp2', 't37-cp9']) { const v = await db.lerVistoria(id); if (v) { for (const x of todasFotos(v)) await db.excluirFoto(x); await db.excluirVistoria(id); } } await db.excluirFoto('rasc-t37'); await volta(); }
  return Q;
}
// das fotos do aparelho, quantas nenhum trabalho cita (são de clientes, da empresa ou de testes)
async function fora(ids) { const c = new Set((await db.listarVistorias()).flatMap(todasFotos)); return ids.filter(id => !c.has(id)).length; }
// laudo emitido há dias, com PDF guardado, croqui com foto de fundo e fotos
export async function laudoEmitido(t, id, ha = 200, q = 4) {
  const v = await laudoComFotos(t, id, q), pdf = db.uid(), fundo = db.uid(), dia = G.maisDias(G.hojeISO(), -ha); await db.salvarFoto(pdf, new Blob([`%PDF de mentira ${id} ${'x'.repeat(900)}`], { type: 'application/pdf' })); await db.salvarFoto(fundo, await fotoTeste({ t: 'CROQUI', w: 300, h: 200 }));
  v.planta = { id: fundo, w: 300, h: 200, pontos: [] }; v.emitidoEm = dia; v.mudou = false; v.emitidos = [{ id: pdf, em: `${dia}T15:00:00.000Z`, rev: v.revisao, numero: v.numero, nome: `${id}.pdf`, tam: 20, ass: false, entregue: `${dia}T15:05:00.000Z` }]; await db.salvarVistoria(v, false, true); return v;
}
const mudaByte = async (blob, id) => { const u = new Uint8Array(await blob.arrayBuffer()), k = new TextEncoder().encode(`arquivos/${id}`); for (let i = 0; i < u.length - k.length; i++) if (k.every((b, j) => u[i + j] === b)) { u[i + k.length + 200] ^= 1; return new Blob([u]); } throw new Error('foto não achada no zip'); };
export async function arquivo() {
  const [Q, ve] = caderno(), volta = await guardarChaves(), ID = ['t37-ar0', 't37-ar1', 't37-ar2', 't37-ar3']; const pega = id => db.lerVistoria(id), so = async (...l) => Promise.all(l.map(pega)), faz = async (...l) => (await Cp.partes('arquivo', { so: await so(...l), limite: 4e9 }).next()).value;
  try {
    await laudoEmitido('recebimento', ID[0]); await laudoEmitido('patologia', ID[1], 300); await laudoEmitido('cautelar', ID[2], 10); await laudoComFotos('obra', ID[3], 2);
    let tem = new Set(await db.chavesFotos()); const pode = v => Arq.podeArquivar(v, tem), a0 = await pega(ID[0]);
    ve('emitido pode', pode(a0)); ve('não emitido não pode', !pode(await pega(ID[3]))); ve('mudado não pode', !pode({ ...a0, mudou: true })); ve('já arquivado não pode', !pode({ ...a0, arq: { n: 1 } })); ve('sem PDF não pode', !pode({ ...a0, emitidos: [] })); ve('croqui não pode', !pode({ ...a0, tipoLaudo: 'croqui' }));
    const antes = await retrato(), x = await faz(ID[0], ID[1]), nada = new Set(), f1 = arqDe(x.blob, 'laudos.zip');
    ve('arquivo com fotos, croqui e PDF', x.ids.length === todasFotos(a0).length + todasFotos(await pega(ID[1])).length, x.ids.length);
    let c = await Arq.conferir(f1, nada); ve('confere igual', c.bons.length === 2 && !c.nao.length, [c.bons.length, c.nao.map(n => n[1])]);
    ve('PDF e croqui não saem', c.bons.every(b => !b.ids.includes(b.v.emitidos[0].id) && !b.ids.includes(b.v.planta.id)));
    // um byte trocado, laudo mexido depois, foto usada em outro lugar e cópia de segurança no lugar do arquivo
    c = await Arq.conferir(arqDe(await mudaByte(x.blob, a0.ncs[0].fotos[1].id), 'ruim.zip'), nada); ve('um byte diferente', c.bons.length === 1 && c.bons[0].v.id === ID[1] && /não tem todas/.test(c.nao[0][1]), c.nao.map(n => n[1]));
    c = await Arq.conferir(arqDe(await mudaByte(x.blob, a0.emitidos[0].id), 'ruim.zip'), nada); ve('PDF diferente também recusa', c.bons.length === 1 && c.bons[0].v.id === ID[1], c.bons.length);
    const m = await pega(ID[1]); m.cliente.nome = 'Outro nome'; await db.salvarVistoria(m, false, true); c = await Arq.conferir(f1, nada); ve('mudou depois', c.bons.length === 1 && /mudou depois/.test(c.nao[0][1]), c.nao.map(n => n[1])); m.cliente.nome = JSON.parse(antes).T.vistorias.find(v => v.id === ID[1]).cliente.nome; m.atualizadoEm = JSON.parse(antes).T.vistorias.find(v => v.id === ID[1]).atualizadoEm; await db.salvarVistoria(m, true, true);
    const o = await pega(ID[3]), ant = o.fotosImovel; o.fotosImovel = [{ id: a0.ncs[0].fotos[0].id, leg: 'emprestada' }]; await db.salvarVistoria(o, true, true); c = await Arq.conferir(f1, nada); ve('foto usada em outro laudo fica', c.bons.length === 2 && !c.bons.find(b => b.v.id === ID[0]).ids.includes(a0.ncs[0].fotos[0].id)); o.fotosImovel = ant; await db.salvarVistoria(o, true, true);
    const tudo = (await Cp.partes('tudo').next()).value, f2 = arqDe(tudo.blob, 'completa.zip'); c = await Arq.conferir(f2, nada); ve('cópia completa: sem marcar, nada', !c.bons.length && !c.nao.length, c.bons.length); c = await Arq.conferir(f2, new Set([ID[0]])); ve('cópia completa: só os marcados', c.bons.length === 1 && c.bons[0].v.id === ID[0], c.bons.length);
    // libera um e confere o que ficou
    c = await Arq.conferir(f1, nada); ve('outra janela mexeu: não libera', !await db.arquivarVistoria(ID[0], { n: 1 }, c.bons[0].ids, -5) && (await db.chavesFotos()).length === tem.size);
    const l = await Arq.liberar(c.bons.filter(b => b.v.id === ID[0]), 'laudos.zip'), v = await pega(ID[0]); tem = new Set(await db.chavesFotos());
    ve('liberou', l.n === 1 && l.tam > 1000 && v.arq.nome === 'laudos.zip' && v.arq.n === a0.ncs.flatMap(n => n.fotos).length && v.arq.tam === l.tam, [l, v.arq]); ve('fotos fora, PDF e croqui dentro', v.ncs.flatMap(n => n.fotos).every(f => !tem.has(f.id)) && tem.has(v.emitidos[0].id) && tem.has(v.planta.id)); ve('data igual', v.atualizadoEm === a0.atualizadoEm); ve('não conta como foto que falta', !(await Cp.faltando()).n, await Cp.faltando());
    // a cópia de antes não traz as fotos de volta; o arquivo de laudos traz
    let r = await Cp.abrir([f2]); ve('a cópia avisa', r.arqs === v.arq.n && !r.fotos, [r.arqs, r.fotos]); await Cp.aplicar(r, false); ve('continua arquivado', !!(await pega(ID[0])).arq && (await db.chavesFotos()).length === tem.size);
    const nova = (await Cp.partes('tudo').next()).value; ve('cópia nova leva o laudo sem as fotos', nova.T.vistorias.find(y => y.id === ID[0]).arq && nova.ids.length === tem.size, [nova.ids.length, tem.size]);
    r = await Cp.abrir([f1]); await Cp.aplicar(r, false); ve('voltou igual', await retrato() === antes); ve('sem marca de arquivado', !(await pega(ID[0])).arq);
    // aparelho novo: a cópia de depois do arquivo e, em seguida, o arquivo
    await Arq.liberar((await Arq.conferir(f1, nada)).bons, 'laudos.zip'); const n2 = arqDe((await Cp.partes('tudo').next()).value.blob, 'n2.zip'); await esvaziar(); r = await Cp.abrir([n2]); let f = await Cp.aplicar(r, false); ve('aparelho novo: arquivados sem alarme', !f.n && !!(await pega(ID[0])).arq && !!(await pega(ID[1])).arq, f);
    r = await Cp.abrir([f1]); f = await Cp.aplicar(r, false); ve('com o arquivo, tudo volta', !f.n && await retrato() === antes, f);
    // com laudos arquivados e a cópia em partes, abertas uma a uma e de trás para a frente: o PDF e o croqui deles também voltam
    await Arq.liberar((await Arq.conferir(f1, nada)).bons, 'laudos.zip'); const ps = []; for await (const y of Cp.partes('tudo', { limite: await limiteDe(8) })) ps.unshift(arqDe(y.blob, `p${y.parte}.zip`)); const meio = await retrato(); await esvaziar(); let avisou = 0;
    for (const p of ps) { r = await Cp.abrir([p]); f = await Cp.aplicar(r, false); if (f.n) avisou++; } ve('em partes, uma a uma', ps.length > 3 && avisou === ps.length - 1 && !f.n && await retrato() === meio, [ps.length, avisou, f]); await Cp.aplicar(await Cp.abrir([f1]), false); ve('e o arquivo por último', await retrato() === antes);
  } finally { for (const id of ID) { const v = await pega(id); if (v) { for (const x of todasFotos(v)) await db.excluirFoto(x); await db.excluirVistoria(id); } } await volta(); }
  return Q;
}
// cópia automática, com uma pasta interna do navegador no lugar da pasta do aparelho
export async function pastas() {
  const [Q, ve] = caderno(), volta = await guardarChaves(), raiz = await navigator.storage.getDirectory(), nome = `t37-${db.uid()}`, casa = await raiz.getDirectoryHandle(nome, { create: true }), nomes = async d => { const l = []; for await (const k of d.keys()) l.push(k); return l.sort(); }, ler = async (d, n) => (await (await d.getFileHandle(n)).getFile());
  const pode = FileSystemHandle.prototype.queryPermission, pede = FileSystemHandle.prototype.requestPermission, cria = FileSystemFileHandle.prototype.createWritable, põe = async (d, n, t) => { const w = await cria.call(await d.getFileHandle(n, { create: true })); await w.write(t); await w.close(); };
  try {
    await laudoComFotos('recebimento', 't37-pa0', 4); const ids = await Cp.idsDaCopia();
    let a = await Pasta.provar(casa); ve('pasta vazia', a.la === null && a.nome === `${nome} › ${Pasta.NOME}` && (await nomes(casa)).join() === Pasta.NOME, [a.nome, await nomes(casa)]); ve('arquivo de teste some', !(await nomes(a.dir)).length, await nomes(a.dir));
    await Pasta.ligar(a); ve('ligada, ainda sem gravar', Pasta.resumo().em === '' && !Pasta.emDia());
    ve('primeira gravação', await Pasta.gravar() === 'ok'); const sub = await casa.getDirectoryHandle(Pasta.NOME), arqs = await sub.getDirectoryHandle('arquivos');
    ve('tudo na pasta', (await nomes(sub)).join() === 'arquivos,dados.json' && (await nomes(arqs)).length === ids.length, [await nomes(sub), (await nomes(arqs)).length, ids.length]); ve('em dia', Pasta.emDia() && Pasta.resumo().n === ids.length && !localStorage.getItem('fmm-mudou'), Pasta.resumo());
    const velha = await casa.getDirectoryHandle('casa-velha', { create: true }), va = await velha.getDirectoryHandle('FMM Vistorias', { create: true }); await põe(va, 'dados.json', await (await ler(sub, 'dados.json')).text()); const pv = await Pasta.provar(velha); ve('a pasta com o nome antigo continua valendo', pv.dir.name === 'FMM Vistorias' && !!pv.la && (await nomes(velha)).join() === 'FMM Vistorias', await nomes(velha)); await casa.removeEntry('casa-velha', { recursive: true });
    // só o que é novo
    const g0 = (await ler(arqs, ids[0])).lastModified; await pausa(30); await laudoComFotos('obra', 't37-pa1', 2); ve('marca que mudou', localStorage.getItem('fmm-mudou') === '1'); let abertos = 0; FileSystemFileHandle.prototype.createWritable = function (...x) { abertos++; return cria.apply(this, x); };
    await Pasta.gravar(); ve('grava só as novas', abertos === 4 && (await nomes(arqs)).length === ids.length + 2 && (await ler(arqs, ids[0])).lastModified === g0, abertos);   // 2 fotos, dados-novo e dados
    FileSystemFileHandle.prototype.createWritable = cria; const antes = await retrato();
    // outro aparelho, ou o navegador apagou o app: a pasta traz tudo de volta e não é gravada por cima
    await esvaziar(); a = await Pasta.provar(casa); ve('avisa que a pasta já tem uma cópia', a.la?.plano.vistorias.novos.length === JSON.parse(antes).T.vistorias.length && a.la.fotos === ids.length + 2, a.la?.fotos);
    let f = await Cp.aplicar(a.la, false); ve('trouxe tudo', !f.n && await retrato() === antes, f); await Pasta.ligar(a); abertos = 0; FileSystemFileHandle.prototype.createWritable = function (...x) { abertos++; return cria.apply(this, x); }; await Pasta.gravar(); FileSystemFileHandle.prototype.createWritable = cria; ve('religada: não grava de novo o que é igual', abertos <= 3, abertos);
    // gravação interrompida no meio
    const bom = await (await ler(sub, 'dados.json')).text(); await põe(sub, 'dados-novo.json', bom); await põe(sub, 'dados.json', bom.slice(0, 500)); let r = await Pasta.abrirPasta(casa); ve('dados pela metade: usa o novo', r.d.vistorias.length === JSON.parse(antes).T.vistorias.length); await sub.removeEntry('dados-novo.json'); await põe(sub, 'dados-anterior.json', bom); r = await Pasta.abrirPasta(sub); ve('sem o novo: usa o do dia anterior', r.d.vistorias.length === JSON.parse(antes).T.vistorias.length);
    localStorage.setItem('fmm-mudou', '1'); await Pasta.gravar(); ve('a próxima gravação conserta', JSON.parse(await (await ler(sub, 'dados.json')).text()).vistorias.length === JSON.parse(antes).T.vistorias.length);
    ve('pasta sem cópia', /não tem uma cópia/.test(await falha(() => Pasta.abrirPasta(arqs)))); ve('foto apagada da pasta', await (async () => { const x = (await db.lerVistoria('t37-pa0')).ncs[0].fotos[0].id; await arqs.removeEntry(x); await db.excluirFoto(x); const q = await Pasta.abrirPasta(casa); await Cp.aplicar(q, false); return !(await db.lerFoto(x)); })());   // some só ela; o resto continua valendo
    // falha, permissão e avisos da tela inicial
    const lista = await db.listarVistorias(); FileSystemFileHandle.prototype.createWritable = () => Promise.reject(new DOMException('x', 'QuotaExceededError')); localStorage.removeItem('fmm-mudou'); const er = await falha(() => Pasta.gravar()); FileSystemFileHandle.prototype.createWritable = cria;
    ve('erro anotado', /falta espaço/.test(er) && /falta espaço/.test(Pasta.resumo().erro) && localStorage.getItem('fmm-mudou') === '1' && /parou:/.test(lembrete(lista)), [er, Pasta.resumo()]);
    FileSystemHandle.prototype.queryPermission = async () => 'prompt'; ve('falta permissão', await Pasta.gravar() === 'pede' && Pasta.resumo().pede && /Permitir e continuar/.test(lembrete(lista))); FileSystemHandle.prototype.requestPermission = async () => 'denied'; ve('permissão negada', await Pasta.continuar() === false && Pasta.resumo().pede); FileSystemHandle.prototype.requestPermission = async () => 'granted'; ve('permissão dada', await Pasta.continuar() && !Pasta.resumo().pede); if (pode) FileSystemHandle.prototype.queryPermission = pode;
    ve('volta a gravar', await Pasta.gravar() === 'ok' && Pasta.emDia());
    localStorage.setItem('fmm-copia', JSON.stringify({ em: new Date(Date.now() - 20 * 864e5).toISOString(), tam: 1 })); ve('20 dias sem cópia de fora: não lembra', lembrete(lista) === ''); localStorage.setItem('fmm-copia', JSON.stringify({ em: new Date(Date.now() - 40 * 864e5).toISOString(), tam: 1 })); ve('40 dias: lembra', /fora dele foi há 40 dias/.test(lembrete(lista)), lembrete(lista)); Pasta.anotar({ nuvem: true }); ve('pasta na nuvem: não lembra', lembrete(lista) === '');
    const [p1, p2] = await Promise.all([Pasta.gravar(), Pasta.gravar()]); ve('duas ao mesmo tempo: uma só', [p1, p2].sort().join() === 'andando,ok', [p1, p2]);
    await Pasta.desligar(); ve('desligada', Pasta.resumo() === null && await Pasta.gravar() === 'sem' && /há 40 dias/.test(lembrete(lista)));
  } finally {
    FileSystemFileHandle.prototype.createWritable = cria; if (pode) FileSystemHandle.prototype.queryPermission = pode; if (pede) FileSystemHandle.prototype.requestPermission = pede;
    for (const id of ['t37-pa0', 't37-pa1']) { const v = await db.lerVistoria(id); if (v) { for (const x of todasFotos(v)) await db.excluirFoto(x); await db.excluirVistoria(id); } } await raiz.removeEntry(nome, { recursive: true }).catch(() => {}); await volta();
  }
  return Q;
}
// área do croqui diferente de largura × comprimento: o laudo explica, só nos ambientes em que isso acontece
export async function areaNoLaudo() {
  const L = await import('./ler_pdf.js'), { gerarPDF } = await import('../js/pdf.js'), Q = [], ok = (n, c, x) => Q.push(`${c ? 'ok' : 'FALHA'} ${n}${c ? '' : ` ${JSON.stringify(x)}`}`);
  const faz = async (tipo, ...med) => { const v = montar(tipo, 'parte'); v.opcionais.areas = true; v.ambientes.forEach((a, i) => { if (med[i]) a.med = med[i]; else delete a.med; }); return (await L.trecho(await gerarPDF(v, { lerFoto: db.lerFoto }), /4\.1 Medição de áreas/, /5\. Diretrizes/)).join(' '); };
  const igual = { l: '3,00', c: '2,00', ar: '6' }, torto = { l: '6,15', c: '2,00', ar: '11,95' }; let t = await faz('recebimento', igual, torto); ok('um ambiente', /No ambiente banheiro social, a área foi calculada/.test(t) && /6,15 × 2,00 11,95/.test(t), t);
  t = await faz('recebimento', { ...igual, ar: '5,7' }, torto); ok('dois ambientes', /Nos ambientes sala e banheiro social, a área foi calculada/.test(t), t);
  t = await faz('recebimento', igual, { l: '2,00', c: '1,50' }); ok('sem diferença, sem frase', /4\.1/.test(t) && !/contorno das paredes/.test(t), t);
  t = await faz('areas', { l: '4,00', c: '3,00', extra: [{ l: '2,00', c: '1,50' }], ar: '15' }, { ar: '9,87' }); ok('em L e só pelo croqui, sem frase', /15,00/.test(t) && /9,87/.test(t) && !/contorno das paredes/.test(t), t);
  return Q;
}
