// Memória pequena, só deste aparelho e fora da cópia de segurança: que fotos já foram copiadas e a pasta da cópia automática.
// Fica em um banco à parte para não mexer no banco dos trabalhos.
import { doEspaco } from './espaco.js';

const abrir = () => new Promise((ok, erro) => { const r = indexedDB.open(doEspaco('fmm-local'), 1); r.onupgradeneeded = () => r.result.createObjectStore('guarda', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
async function tx(modo, f) {
  const b = await abrir();
  try { return await new Promise((ok, erro) => { const t = b.transaction('guarda', modo), s = f(t.objectStore('guarda')); t.oncomplete = () => ok(s.result); t.onerror = t.onabort = () => erro(t.error || new Error('a gravação foi interrompida')); }); } finally { b.close(); }
}
export const ler = id => tx('readonly', s => s.get(id));
export const gravar = o => tx('readwrite', s => s.put(o));
export const apagar = id => tx('readwrite', s => s.delete(id));
// vários de uma vez, pelo começo do nome, e gravar ou tirar vários na mesma hora
export const todos = p => tx('readonly', s => s.getAll(IDBKeyRange.bound(p, `${p}\uffff`)));
export const varios = (por, tirar = []) => tx('readwrite', s => { por.forEach(o => s.put(o)); tirar.forEach(i => s.delete(i)); return {}; });
