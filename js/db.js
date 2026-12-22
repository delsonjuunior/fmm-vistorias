// Armazenamento local (IndexedDB): funciona sem internet. Camada trocável: depois, sincroniza com Supabase/Drive.
const DB_NAME = 'fmm-vistorias';
let dbp;

function abrir() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      db.createObjectStore('vistorias', { keyPath: 'id' });
      db.createObjectStore('fotos', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

async function tx(store, mode, fn) {
  const db = await abrir();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const out = fn(s);
    t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
    t.onerror = () => rej(t.error);
  });
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const listarVistorias = () => tx('vistorias', 'readonly', s => s.getAll());
export const lerVistoria = id => tx('vistorias', 'readonly', s => s.get(id));
export function salvarVistoria(v) {
  v.atualizadoEm = new Date().toISOString();
  return tx('vistorias', 'readwrite', s => s.put(structuredClone(v)));
}
export const excluirVistoria = async id => { await tx('fotos', 'readwrite', s => s.delete(IDBKeyRange.bound(`rasc-${id}-`, `rasc-${id}-\uffff`))); return tx('vistorias', 'readwrite', s => s.delete(id)); };
// rascunho de um croqui ainda não salvo (recuperado se o app fechar no meio do desenho)
export const rascunhoCroqui = (vistId, parte) => { const id = `rasc-${vistId}-${parte}`; return { ler: () => lerFoto(id), gravar: d => salvarFoto(id, d), apagar: () => excluirFoto(id) }; };

export const salvarFoto = (id, blob) => tx('fotos', 'readwrite', s => s.put({ id, blob }));
export const lerFoto = id => tx('fotos', 'readonly', s => s.get(id)).then(r => r && r.blob);
export const excluirFoto = id => tx('fotos', 'readwrite', s => s.delete(id));

// Reduz a foto para no máx. 2000 px (≈200 dpi numa largura de 25 cm), JPEG 85%. O app guarda só esta cópia no protótipo.
export async function prepararFoto(file, max = 2000) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
}

// Cópia de segurança: arquivo .json com a vistoria e as fotos (ids: todas as fotos da vistoria, de laudo.js)
export async function exportarVistoria(v, ids) {
  const fotos = {};
  for (const id of ids) {
    const b = await lerFoto(id);
    if (b) fotos[id] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  }
  return new Blob([JSON.stringify({ formato: 'fmm-vistoria-1', vistoria: v, fotos })], { type: 'application/json' });
}

export async function importarVistoria(texto) {
  const d = JSON.parse(texto);
  if (d.formato !== 'fmm-vistoria-1') throw new Error('Arquivo não é uma vistoria FMM.');
  for (const [id, url] of Object.entries(d.fotos || {})) await salvarFoto(id, await (await fetch(url)).blob());
  await salvarVistoria(d.vistoria);
  return d.vistoria;
}
