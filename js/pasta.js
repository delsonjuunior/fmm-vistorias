// Cópia automática: grava sozinha, em uma pasta do aparelho, os dados e as fotos que ainda não estão nela. Nunca apaga foto da pasta.
// Precisa de um navegador que deixe o app gravar em uma pasta: Chrome e Edge no computador e, no Android, o Chrome 132 ou mais novo.
import { LS, doEspaco } from './espaco.js';
import * as db from './db.js';
import * as cfg from './config.js';
import * as loc from './local.js';
import { FORMATO, lerTudo, idsDaCopia, juntar, planejar } from './copia.js';

export const NOME = 'FMM Engenharia - cópia do app';   // não pode ser só o nome da empresa: ela costuma ter uma pasta de trabalho com esse nome
const NOMES = [NOME, 'FMM Vistorias'];   // o segundo é o nome usado até a 5.0: a pasta que já existe continua valendo
const CH = 'fmm-pasta', ESPERA = 6e5, DADOS = ['dados.json', 'dados-novo.json', 'dados-anterior.json'];
export const existe = () => typeof window.showDirectoryPicker === 'function';
// o que as telas mostram: { nome, em, n, erro, pede, nuvem }. A ligação com a pasta fica na memória pequena (local.js)
export const resumo = () => { try { return JSON.parse(LS.getItem(CH)); } catch { return null; } };
export const anotar = x => LS.setItem(CH, JSON.stringify({ ...resumo(), ...x }));
export const emDia = (r = resumo()) => !!r && !!r.em && !r.erro && !r.pede;

// no Android, uma pasta com problema pode não responder nunca: depois do prazo, o app desiste
const prazo = (p, s = 60) => { let t; return Promise.race([p, new Promise((_, erro) => { t = setTimeout(() => erro(new Error('a pasta não respondeu')), s * 1000); })]).finally(() => clearTimeout(t)); };
const motivo = e => ({ NotFoundError: 'a pasta não foi encontrada', NotAllowedError: 'o navegador não deixou gravar na pasta', SecurityError: 'o navegador não deixou gravar na pasta', QuotaExceededError: 'falta espaço no aparelho', NoModificationAllowedError: 'a pasta está ocupada por outro programa' }[e?.name] || e?.message || 'erro sem descrição');
const arquivo = (dir, nome) => prazo(dir.getFileHandle(nome)).then(f => prazo(f.getFile())).catch(e => { if (/NotFoundError|TypeMismatchError/.test(e.name)) return null; throw e; });
const apagar = (dir, nome) => prazo(dir.removeEntry(nome)).catch(() => {});
async function escrever(dir, nome, b) {
  const f = await prazo(dir.getFileHandle(nome, { create: true })), w = await prazo(f.createWritable());
  try { await prazo(w.write(b), 600); await prazo(w.close(), 600); } catch (e) { w.abort?.().catch(() => {}); throw e; }
  if ((await prazo(f.getFile())).size !== b.size) throw new Error('um arquivo foi gravado pela metade');
}
// a cópia que já existe em uma pasta. Se o arquivo principal foi interrompido no meio, vale o novo ou o do dia anterior
async function conteudo(dir) {
  for (const n of DADOS) { const f = await arquivo(dir, n); if (!f) continue; try { const d = JSON.parse(await f.text()); if (d.formato === FORMATO) return d; } catch { /* incompleto: tenta o próximo */ } }
  return null;
}
async function achar(dir0) {
  const d = await conteudo(dir0); if (d || NOMES.includes(dir0.name)) return { dir: dir0, d }; let vazia = null;
  for (const n of NOMES) { const sub = await prazo(dir0.getDirectoryHandle(n)).catch(() => null), x = sub && await conteudo(sub); if (x) return { dir: sub, d: x, sub: true }; vazia ||= sub; }
  return { dir: vazia, d: null, sub: true };
}

// confere a pasta escolhida e grava um arquivo de teste. la: a cópia que já estava nela, comparada com este aparelho
export async function provar(dir0) {
  const a = await achar(dir0), dir = a.dir || await prazo(dir0.getDirectoryHandle(NOME, { create: true })), t = `teste ${Date.now()}`;
  await escrever(dir, 'teste.txt', new Blob([t])); const lido = await (await arquivo(dir, 'teste.txt'))?.text(); await apagar(dir, 'teste.txt'); if (lido !== t) throw new Error('a pasta não guardou o arquivo de teste');
  return { dir, nome: dir === dir0 ? dir0.name : `${dir0.name} › ${dir.name}`, la: a.d ? await planejar(await daPasta(dir, a.d)) : null };
}
async function daPasta(dir, d) {
  const arqs = await prazo(dir.getDirectoryHandle('arquivos')).catch(() => null), z = new Map(arqs ? Object.keys(d.tipos || {}).map(id => [`arquivos/${id}`, { tam: 1, blob: async () => (await prazo(arqs.getFileHandle(id))).getFile() }]) : []);
  return juntar([{ z, d }]);
}
export async function abrirPasta(dir0) { const a = await achar(dir0); if (!a.d) throw new Error('Esta pasta não tem uma cópia do app.'); return planejar(await daPasta(a.dir, a.d)); }
// velhos: o que já estava na pasta antes de ligar. Pode ter fotos que saíram daqui, como as dos laudos arquivados: continuam na lista da cópia
export async function ligar({ dir, nome, la }) { await loc.gravar({ id: 'pasta', dir, tem: {}, velhos: la?.d.tipos || {}, ver: !!la, dia: '' }); LS.setItem(CH, JSON.stringify({ nome, desde: new Date().toISOString(), em: '', n: 0 })); }
export async function desligar() { await loc.apagar('pasta'); LS.removeItem(CH); }
export async function continuar() { const p = await loc.ler('pasta'); if (!p) return false; const ok = !p.dir.requestPermission || await p.dir.requestPermission({ mode: 'readwrite' }) === 'granted'; if (ok) anotar({ pede: false, erro: '' }); return ok; }

let andando = null, ouvinte = () => {};
export const emCurso = () => andando;
export const ouvir = f => { ouvinte = f || (() => {}); };
// 'ok', 'pede' (falta a permissão), 'andando' (outra gravação em curso) ou 'sem' (desligada)
export async function gravar() {
  if (andando) return 'andando'; const p = await loc.ler('pasta'); if (!p) return 'sem';
  if (p.dir.queryPermission && await p.dir.queryPermission({ mode: 'readwrite' }) !== 'granted') { anotar({ pede: true }); return 'pede'; }
  const f = async trava => {
    if (!trava) return 'andando'; andando = { i: 0, n: 0 }; ouvinte(); const em = new Date().toISOString(); LS.removeItem(db.MUDOU);
    try {
      const arqs = await prazo(p.dir.getDirectoryHandle('arquivos', { create: true })), novos = (await idsDaCopia()).filter(id => !(id in p.tem)); andando.n = novos.length;
      for (const id of novos) {
        const b = await db.lerFoto(id); andando.i++; if (!b) continue;
        if (!(p.ver && (await arquivo(arqs, id))?.size === b.size)) await escrever(arqs, id, b);   // pasta que já tinha uma cópia: o que está igual não é gravado de novo
        p.tem[id] = b.type || ''; if (andando.i % 25 === 0) await loc.gravar(p); ouvinte();
      }
      const d = { formato: FORMATO, em, empresa: cfg.bruto() || cfg.ler(), soEmpresa: false, ...await lerTudo(), tipos: { ...p.velhos, ...p.tem } }, txt = new Blob([JSON.stringify(d)], { type: 'application/json' }), dia = em.slice(0, 10);
      // no Android não há troca de arquivo de uma vez só: o novo é gravado e conferido ao lado antes de mexer no que vale
      await escrever(p.dir, 'dados-novo.json', txt);
      if (p.dia !== dia) { const v = await arquivo(p.dir, 'dados.json'); if (v?.size) await escrever(p.dir, 'dados-anterior.json', new Blob([await v.arrayBuffer()])); p.dia = dia; }   // guarda como estava no último dia de uso
      await escrever(p.dir, 'dados.json', txt); await apagar(p.dir, 'dados-novo.json');
      p.ver = false; await loc.gravar(p); anotar({ em, n: Object.keys(p.tem).length, erro: '', pede: false }); return 'ok';
    } catch (e) { LS.setItem(db.MUDOU, '1'); await loc.gravar(p).catch(() => {}); anotar({ erro: motivo(e) }); throw Object.assign(new Error(motivo(e)), { causa: e }); }
    finally { andando = null; ouvinte(); }
  };
  return navigator.locks ? navigator.locks.request(doEspaco('fmm-pasta'), { ifAvailable: true }, f) : f(true);   // duas janelas do app não gravam ao mesmo tempo
}
// sozinha: ao abrir o app e, durante o uso, no máximo a cada 10 minutos, só quando algo mudou. Depois de um erro, espera uma hora
let ini = 0;
async function rodar() { const r = resumo(); if (!r || document.hidden || andando || !LS.getItem(db.MUDOU) || Date.now() - ini < (r.erro ? 36e5 : ESPERA)) return; ini = Date.now(); await gravar().catch(e => console.error(e)); }
export function ligarRelogio() { if (!existe()) return; setTimeout(rodar, 8000); setInterval(rodar, 60000); }
