// Provas do app com a conta já publicada (js/casa.js preenchido). Ligue servidor.ps1 -Porta 8770, rode comecar('casa') de teste_entrada.js até o fim, troque por servidor.ps1 -Porta 8770 -CasaProva e,
// a cada recarga: (await import('/dev/teste_casa.js')).passo('…'). A conta é a de mentira (antes_nuvem.js), e o estado dela fica em prova-nuvem.
import * as db from '../js/db.js';
import * as N from '../js/nuvem.js';
import * as Po from '../js/porteiro.js';
import * as Sc from '../js/sinc.js';
import { ESPACO, espacos, oQueTem } from '../js/espaco.js';
import { acesso } from '../js/acesso.js';
import { URLF } from './nuvem_falsa.js';

if (location.port !== '8770') throw new Error('porta errada');
if (N.conta()?.url !== URLF || !N.daCasa()) throw new Error('ligue o servidor com -CasaProva');
const q = s => document.querySelector(s), espera = ms => new Promise(r => setTimeout(r, ms)), ate = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await f(); if (r) return r; await espera(50); } return null; };
const poe = (s, v) => { const e = q(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
export const ver = async () => ({ est: (await Po.estado()).k, quem: acesso()?.nome || '', esp: ESPACO, espacos: espacos().map(e => [e.id, e.nome]), n: await oQueTem(ESPACO), entrada: !!q('#ens'), prep: !!q('a[href="#/conta/preparar"]'), menu: !!q('#menu a[href="#/clientes"]')?.offsetParent, tela: (q('main') || document.body).innerText.slice(0, 260) });
export const entrar = async (quem, senha) => { poe('#enq', quem); poe('#ens', senha); q('form .prim').click(); await ate(() => q('#ensim') || document.querySelector('.erro:not(:empty)')); return ver(); };
export const sair = () => Po.sair();
// outro aparelho: tira tudo o que é do app e deixa a conta de mentira. dados: com um cliente e um laudo feitos sem login
export async function outro(dados = false) {
  for (const { name } of await indexedDB.databases()) if (/^fmm-/.test(name)) await new Promise(r => { const p = indexedDB.deleteDatabase(name); p.onsuccess = p.onerror = p.onblocked = r; });
  Object.keys(localStorage).filter(k => k.startsWith('fmm-')).forEach(k => localStorage.removeItem(k)); if (dados) sessionStorage.setItem('prova-semear', '1'); location.href = '/'; location.reload();
}
export async function semear() { sessionStorage.removeItem('prova-semear'); await db.gravar('clientes', { id: 'casa-c1', nome: 'Cliente Sem Login' }); const v = await (await import('./teste_conta.js')).recebimento(); await db.salvarVistoria({ ...v, id: 'casa-v1', numero: '' }, false, true); location.reload(); }
export const conversa = async () => { await Sc.sincronizar({ agora: true }).catch(() => {}); await ate(() => !Sc.ocupado()); return [await ver(), window.X.dado('clientes/casa-c1')?.d?.nome || null, (await db.listar('clientes')).map(c => c.nome)]; };
