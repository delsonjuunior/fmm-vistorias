// Cópia de segurança: laudos, fotos, clientes, gestão e dados da empresa em arquivos .zip. Aqui ficam os dados; as telas estão em telacopia.js.
// Dentro de cada arquivo: dados.json (tudo o que é texto) e arquivos/ (fotos e PDFs). Serve para guardar e para passar tudo a outro aparelho.
// Todo arquivo é uma cópia válida: a cópia grande sai em partes, e a do que mudou leva só as fotos ainda não copiadas. Os textos vão inteiros em todos.
import { LS, lerOutro } from './espaco.js';
import * as db from './db.js';
import * as cfg from './config.js';
import * as loc from './local.js';
import { criarZip, lerZip } from './zip.js';
import { idsPlanta, todasFotos } from './laudo.js';
import { arquivosPorContrato } from './assessoria.js';

export const FORMATO = 'fmm-copia-1', GAVETAS = ['vistorias', ...db.CADASTROS];
export const LIMITE = db.WEBKIT ? 3e8 : 15e8;   // tamanho de cada parte. No iPhone, um arquivo grande derruba o app
const ULTIMA = 'fmm-copia';
export const lerTudo = async () => Object.fromEntries(await Promise.all(GAVETAS.map(async g => [g, await (g === 'vistorias' ? db.listarVistorias() : db.listar(g))])));
// a última cópia feita (em, tam) e a última completa. Até a versão 3.6, todas eram completas
export const ultima = () => { try { return JSON.parse(LS.getItem(ULTIMA) || 'null'); } catch { return null; } };
export const completa = (u = ultima()) => (!u ? null : u.parcial ? u.cheia || null : u);
// quantos registros mudaram depois dela. T: tudo o que há no aparelho
export const mexidos = (T, u = ultima()) => GAVETAS.reduce((n, g) => n + T[g].filter(o => !u || (o.atualizadoEm || '') > u.em).length, 0);

// no laudo arquivado (arquivar.js), só as fotos saem do aparelho. Os PDFs e os croquis ficam: são leves, e o croqui ainda serve para copiar em outra unidade
const ficam = v => new Set([...(v.emitidos || []).flatMap(e => [e.id, e.dig?.id]), ...idsPlanta(v.planta), ...(v.pavs || []).flatMap(p => idsPlanta(p.planta))].filter(Boolean));
export const fotosDe = v => { const p = ficam(v); return todasFotos(v).filter(id => !p.has(id)); };

// fotos e PDFs que entram na cópia: todos, menos os rascunhos e os de trabalhos excluídos
export async function idsDaCopia() { const fora = new Set((await db.listarLixo()).flatMap(todasFotos)); return (await db.chavesFotos()).filter(k => !String(k).startsWith('rasc-') && !fora.has(k)); }
// as que ainda não foram para nenhuma cópia. null: este aparelho ainda não fez a completa nesta versão do app, e não dá para saber
export async function idsNovos() { const c = await loc.ler('copiadas'); if (!c) return null; const ja = new Set(c.ids); return (await idsDaCopia()).filter(k => !ja.has(k)); }
// tudo o que parece código de foto dentro de um dado
export const citados = o => new Set((JSON.stringify(o).match(/"[^"\\]{6,60}"/g) || []).map(s => s.slice(1, -1)));

// modo: 'tudo', 'mudou', 'empresa' ou 'arquivo' (so: os laudos a arquivar). Entrega uma parte por vez, e a seguinte só é feita depois que esta foi guardada
export async function* partes(modo, { aviso = () => {}, limite = LIMITE, so = null } = {}) {
  const E = cfg.bruto() || cfg.ler(), em = new Date().toISOString(); let T = {}, ids;
  if (modo === 'empresa') ids = cfg.imagens(E);
  else if (modo === 'arquivo') { const cs = new Set(so.map(v => v.clienteId).filter(Boolean)); T = { vistorias: so, clientes: (await db.listar('clientes')).filter(c => cs.has(c.id)) }; const c = citados(T); ids = (await db.chavesFotos()).filter(k => c.has(k)); }
  else { T = await lerTudo(); ids = (modo === 'mudou' && await idsNovos()) || await idsDaCopia(); }
  const n = ids.length; let i = 0, parte = 0;
  do {
    const tipos = {}, meus = []; let tam = 0; parte++;
    const fila = function* () {
      while (i < n && tam < limite && meus.length < 60000) { const id = ids[i++]; meus.push(id); yield { nome: `arquivos/${id}`, dados: async () => { const b = await db.lerFoto(id); tipos[id] = b?.type || ''; tam += b?.size || 0; if (i % 10 === 0 || i === n) aviso(i, n); return b || ''; } }; }
      yield { nome: 'dados.json', dados: () => JSON.stringify({ formato: FORMATO, em, empresa: E, soEmpresa: modo === 'empresa', ...(modo === 'arquivo' ? { arquivo: true } : {}), ...(modo === 'mudou' ? { mudou: true } : {}), ...(parte > 1 || i < n ? { parte, ultima: i >= n } : {}), ...T, tipos }) };   // por último: os tipos já foram lidos
    };
    const blob = await criarZip(fila()); if (blob.size > 4294967000) throw new Error('um dos arquivos passou de 4 GB');
    yield { blob, parte, ultima: i >= n, ids: meus, todos: ids.slice(0, i), em, T };
  } while (i < n);
}
// depois que a pessoa guardou o arquivo: o app sabe que essas fotos já têm cópia. total: soma das partes
export async function anotarCopia(modo, p, total) {
  // a completa só substitui a lista quando termina: parada no meio, as cópias de antes continuam valendo
  const ids = modo === 'tudo' && p.ultima ? p.todos : [...new Set([...(await loc.ler('copiadas'))?.ids || [], ...p.ids])]; await loc.gravar({ id: 'copiadas', ids });
  if (p.ultima) LS.setItem(ULTIMA, JSON.stringify(modo === 'tudo' ? { em: p.em, tam: total, partes: p.parte } : { em: p.em, tam: total, parcial: true, cheia: completa() || { em: p.em, tam: total } }));   // sem uma completa antes, é a que parou no meio: com esta, os arquivos guardados têm tudo
}

// ---------- abrir ----------
// vários arquivos (a completa, as partes, as do que mudou) valem como um só: o registro mais recente de cada trabalho e todas as fotos
export function juntar(zs) {
  zs.sort((a, b) => String(b.d.em || '').localeCompare(a.d.em || '')); const emp = zs.find(x => !x.d.arquivo)?.d, z = new Map(), d = { em: zs[0].d.em, empresa: emp?.empresa || null, arquivo: !emp, soEmpresa: zs.every(x => x.d.soEmpresa), tipos: {} };
  for (const g of GAVETAS) { const m = new Map(); for (const x of zs) for (const o of x.d[g] || []) { const a = m.get(o.id); if (!a || (o.atualizadoEm || '') > (a.atualizadoEm || '')) m.set(o.id, o); } d[g] = [...m.values()]; }
  for (const x of zs) for (const [k, e] of x.z) if (k.startsWith('arquivos/') && e.tam && !z.has(k)) { z.set(k, e); d.tipos[k.slice(9)] = x.d.tipos?.[k.slice(9)] || ''; }
  return { z, d };
}
export async function lerArquivos(arqs) {
  const zs = [];
  for (const a of [arqs].flat()) { const z = await lerZip(a), t = z.get('dados.json'), d = t && JSON.parse(await t.texto()); if (d?.formato !== FORMATO) throw new Error(`O arquivo "${a.name}" não é uma cópia de segurança do app.`); zs.push({ z, d }); }
  return juntar(zs);
}
// os dados de um espaço fechado deste aparelho (os de antes do login), no formato de uma cópia aberta
export async function deOutro(id) {
  const o = await lerOutro(id, GAVETAS), z = new Map(), d = { em: new Date().toISOString(), empresa: o.empresa, arquivo: false, soEmpresa: false, tipos: {}, ...o.d }, fora = new Set(d.vistorias.filter(v => v.lixo).flatMap(todasFotos)); d.vistorias = d.vistorias.filter(v => !v.lixo);
  for (const k of o.ids) if (!/^(rasc|teste)-/.test(k) && !fora.has(k)) z.set(`arquivos/${k}`, { tam: 1, blob: async () => { const f = await o.foto(k), b = f && (f.bytes ? new Blob([f.bytes], { type: f.tipo }) : f.blob); d.tipos[k] = b?.type || ''; return b || null; } });
  return { z, d };
}
// compara a cópia com o que há no aparelho
export async function planejar(r) {
  const aqui = await lerTudo(), semData = e => JSON.stringify({ ...cfg.padrao(), ...e, atualizadoEm: 0 }), tem = new Set(await db.chavesFotos()); r.plano = {};
  r.igualEmpresa = !r.d.empresa || semData(r.d.empresa) === semData(cfg.bruto() || cfg.ler());
  for (const g of GAVETAS) { const m = new Map(aqui[g].map(o => [o.id, o])), p = r.plano[g] = { novos: [], trocar: [], iguais: 0, velhos: 0 };
    for (const o of r.d[g]) { const a = m.get(o.id), da = a?.atualizadoEm || '', dn = o.atualizadoEm || ''; if (!a) p.novos.push(o); else if (dn > da) p.trocar.push(o); else if (dn < da) p.velhos++; else if (o.clienteId && !a.clienteId) p.trocar.push(o); else p.iguais++; } }
  // o laudo arquivado aqui continua arquivado: as fotos dele só voltam pela tela do laudo ou por um arquivo de laudos arquivados
  const troca = new Set(r.plano.vistorias.trocar.map(o => o.id)); r.pula = new Set(r.d.arquivo ? [] : aqui.vistorias.filter(v => v.arq && !troca.has(v.id)).flatMap(fotosDe).filter(id => !tem.has(id)));
  const vem = [...r.z.keys()].map(k => k.slice(9)).filter(id => !tem.has(id)); r.fotos = vem.filter(id => !r.pula.has(id)).length; r.arqs = vem.length - r.fotos;
  return r;
}
export async function abrir(arqs) {
  const l = [arqs].flat(), um = l.length === 1 && (/\.json$/i.test(l[0].name) || l[0].type === 'application/json');
  return um ? { umLaudo: await db.importarVistoria(await l[0].text()) } : planejar(await lerArquivos(l));
}
// traz as fotos que faltam, na lista de ids. Devolve quantas vieram
export async function trazerFotos(r, ids, aviso = () => {}) {
  let i = 0, n = 0;
  for (const id of ids) {
    const e = r.z.get(`arquivos/${id}`), b = e?.tam ? await Promise.resolve(e.blob()).catch(x => { if (x.name !== 'NotFoundError') throw x; }) : null;
    if (b) { await db.salvarFoto(id, new Blob([await b.arrayBuffer()], { type: r.d.tipos?.[id] || 'image/jpeg' })); n++; } if (++i % 10 === 0 || i === ids.length) aviso(i, ids.length);
  }
  return n;
}
export async function aplicar(r, comEmpresa, aviso = () => {}) {
  const tem = new Set(await db.chavesFotos()), so = r.d.soEmpresa ? new Set(comEmpresa ? cfg.imagens(r.d.empresa) : []) : null;
  await trazerFotos(r, [...r.z.keys()].map(k => k.slice(9)).filter(id => !tem.has(id) && !r.pula.has(id) && (!so || so.has(id))), aviso);
  for (const g of GAVETAS) for (const o of [...r.plano[g].novos, ...r.plano[g].trocar]) await (g === 'vistorias' ? db.salvarVistoria(o, true, true) : db.gravar(g, o, true));
  if (comEmpresa) cfg.trocar(r.d.empresa);
  await conferirArquivados(); return faltando();
}
// fotos e arquivos citados que não estão neste aparelho: { n, em: quantos registros }. As que saíram com o laudo arquivado não contam. O contrato de assessoria conta como um registro; a prova do aceite e o comprovante, um para cada
export async function faltando() {
  const tem = new Set(await db.chavesFotos()), T = await lerTudo(), l = [...T.vistorias.map(v => { const sairam = new Set(v.arq ? fotosDe(v) : []); return todasFotos(v).filter(id => !sairam.has(id)); }), ...arquivosPorContrato(T), ...T.servicos.map(s => [s.aceite?.arq?.id, s.propAssinada?.id, s.propExt?.id, ...(s.reg?.fotos || []).map(f => f.id)].filter(Boolean)), ...T.lancamentos.map(x => x.prova?.id)].map(x => (Array.isArray(x) ? x : x ? [x] : [])).map(ids => ids.filter(id => !tem.has(id)).length).filter(Boolean);
  return { n: l.reduce((a, b) => a + b, 0), em: l.length };
}
// o laudo arquivado que recebeu todas as fotos de volta deixa de ser arquivado
export async function conferirArquivados() {
  const tem = new Set(await db.chavesFotos()), l = (await db.listarVistorias()).filter(v => v.arq && todasFotos(v).every(id => tem.has(id)));
  for (const v of l) await db.mudarVistoria(v.id, x => { delete x.arq; }); return l.length;
}
