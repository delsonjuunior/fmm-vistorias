// Cada pessoa que entra neste aparelho tem um espaço só dela: bancos de dados e memória pequena com o código do espaço no fim do nome.
// O espaço sem código ('') é o de sempre, de quem já usava o app antes das contas: os nomes antigos continuam valendo, e nada precisa ser copiado.
// Trocar de espaço é gravar o código e abrir o app de novo. Assim nenhuma tela mistura o que é de duas pessoas.
const ATUAL = 'fmm-espaco', LISTA = 'fmm-espacos', MARCA = 'fmm-de';
// o que é do aparelho, e não de quem entrou: o endereço da conta, os testes do aparelho, o pedido de guarda ao navegador, o preparo da conta e a mudança de endereço do app
const DO_APARELHO = [ATUAL, LISTA, 'fmm-online', 'fmm-aparelho', 'fmm-guarda', 'fmm-preparo', 'fmm-endereco'];
const BANCOS = ['fmm-vistorias', 'fmm-local'];

const pega = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const ESPACO = pega(ATUAL) || '';
// o nome de um banco, de uma chave, de um canal ou de uma trava dentro de um espaço
export const doEspaco = (k, e = ESPACO) => (e ? `${k}~${e}` : k);
export const LS = { getItem: k => localStorage.getItem(doEspaco(k)), setItem: (k, v) => localStorage.setItem(doEspaco(k), v), removeItem: k => localStorage.removeItem(doEspaco(k)) };

// a memória desta janela (filtros, caminho das telas, rascunhos) é de quem estava antes: com outra pessoa, começa vazia
const chaves = m => Array.from({ length: m.length }, (_, i) => m.key(i)).filter(k => k.startsWith('fmm-'));
try { if ((sessionStorage.getItem(MARCA) || '') !== ESPACO) { chaves(sessionStorage).forEach(k => sessionStorage.removeItem(k)); sessionStorage.setItem(MARCA, ESPACO); } } catch { /* sem essa memória, não há o que limpar */ }

// ---------- a lista de espaços: { id, uid, nome, empresa, em } ----------
export const espacos = () => { try { const l = JSON.parse(pega(LISTA)); return Array.isArray(l) ? l : []; } catch { return []; } };
const gravar = l => localStorage.setItem(LISTA, JSON.stringify(l));
export const donoDe = (id = ESPACO) => espacos().find(e => e.id === id) || null;
export const espacoDe = uid => (uid && espacos().find(e => e.uid === uid)) || null;
export function anotarEspaco(id, dados) { const l = espacos(), a = l.find(e => e.id === id); if (a) Object.assign(a, dados); else l.push({ id, ...dados }); gravar(l); }
export function novoEspaco() { const l = '23456789abcdefghjkmnpqrstuvwxyz'; let id; do id = Array.from(crypto.getRandomValues(new Uint8Array(6)), n => l[n % l.length]).join(''); while (donoDe(id)); return id; }
// o espaço deixa de ter dono: volta a abrir sem senha
export const soltarEspaco = id => gravar(espacos().filter(e => e.id !== id));
export const irPara = id => { if (id) localStorage.setItem(ATUAL, id); else localStorage.removeItem(ATUAL); };

// ---------- o que há num espaço, sem criar nada: para perguntar de quem é ----------
const pede = r => new Promise((ok, erro) => { r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
const abrirSe = id => new Promise(ok => { const r = indexedDB.open(doEspaco(BANCOS[0], id)); r.onupgradeneeded = () => r.transaction.abort(); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => ok(null); });   // sem o banco, o navegador criaria um vazio: desfaz
export async function oQueTem(id) {
  const n = { empresa: pega(doEspaco('fmm-empresa', id)) ? 1 : 0 }, b = await abrirSe(id); if (!b) return n;
  try {
    for (const g of [...b.objectStoreNames].filter(x => x !== 'fotos' && x !== 'vistorias')) n[g] = await pede(b.transaction(g).objectStore(g).count());
    if (b.objectStoreNames.contains('vistorias')) { n.vistorias = 0; await new Promise((ok, erro) => { const r = b.transaction('vistorias').objectStore('vistorias').openCursor(); r.onerror = () => erro(r.error); r.onsuccess = () => { const c = r.result; if (!c) return ok(); if (!c.value.lixo) n.vistorias++; return c.continue(); }; }); }
  } finally { b.close(); } return n;
}
// lê o que há num espaço que não é o aberto, para juntar ao da pessoa (copia.js). As fotos são lidas uma a uma, na hora de gravar
export async function lerOutro(id, gavetas) {
  const b = await abrirSe(id), tem = g => !!b?.objectStoreNames.contains(g), d = {}, st = g => b.transaction(g).objectStore(g); for (const g of gavetas) d[g] = tem(g) ? await pede(st(g).getAll()) : [];
  return { d, empresa: JSON.parse(pega(doEspaco('fmm-empresa', id)) || 'null'), ids: tem('fotos') ? await pede(st('fotos').getAllKeys()) : [], foto: k => pede(st('fotos').get(k)) };
}
// apaga tudo de um espaço. Só a pedido da pessoa, com aviso antes (telaonline.js)
export async function apagarEspaco(id) {
  for (const b of BANCOS) await new Promise((ok, erro) => { const r = indexedDB.deleteDatabase(doEspaco(b, id)); r.onsuccess = ok; r.onerror = () => erro(r.error); });
  chaves(localStorage).filter(k => (id ? k.endsWith(`~${id}`) : !k.includes('~') && !DO_APARELHO.includes(k))).forEach(k => localStorage.removeItem(k)); gravar(espacos().filter(e => e.id !== id)); if ((pega(ATUAL) || '') === id) irPara('');
}
// a memória pequena de outro espaço (local.js só fala com o espaço aberto): grava a entrada de quem acabou de entrar, ou tira o que não vale mais
async function noOutro(id, f) {
  const r = indexedDB.open(doEspaco(BANCOS[1], id), 1); r.onupgradeneeded = () => r.result.createObjectStore('guarda', { keyPath: 'id' }); const b = await pede(r);
  try { const t = b.transaction('guarda', 'readwrite'); await f(t.objectStore('guarda')); await new Promise((ok, erro) => { t.oncomplete = ok; t.onerror = t.onabort = () => erro(t.error || new Error('a gravação foi interrompida')); }); } finally { b.close(); }
}
export const gravarEm = (id, o) => noOutro(id, s => { s.put(o); });
export const limparEm = (id, qual) => noOutro(id, async s => { (await pede(s.getAllKeys())).filter(qual).forEach(k => s.delete(k)); });

// outra janela trocou de pessoa: esta recarrega, mesmo que estivesse parada em segundo plano
const outro = () => { if ((pega(ATUAL) || '') !== ESPACO) location.reload(); };
addEventListener('storage', e => { if (e.key === ATUAL || e.key === null) outro(); });
addEventListener('pageshow', e => { if (e.persisted) outro(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) outro(); });
