// Apoio aos testes feitos pelo console, com o app aberto: await import('/dev/ajuda.js')
import * as db from '../js/db.js';
const w = window;
w.db = db;
import('../js/tour.js').then(t => t.pausar());   // o tutorial da primeira vez não abre no meio dos testes
w.pausa = ms => new Promise(r => setTimeout(r, ms));
w.jan = () => [...document.querySelectorAll('.modal')].at(-1);                       // a janela aberta por cima
w.mb = re => [...(w.jan()?.querySelectorAll('button') || [])].find(b => re.test(b.innerText));   // botão dessa janela
w.ir = async (h, ms = 700) => { location.hash = h; await w.pausa(ms); return document.documentElement.scrollHeight; };
w.lido = s => document.querySelector(s).innerText.replace(/\u00a0/g, ' ');   // o texto como a pessoa lê, sem o espaço que prende o número à unidade
w.tx = (n = 1500) => document.querySelector('main').innerText.replace(/\n+/g, ' | ').slice(0, n);
w.bt = re => [...document.querySelectorAll('.modal button, .modal a, main button, main a, main label.btn, main summary')].find(b => re.test(b.innerText));
w.item = i => document.querySelectorAll('.item')[i];
w.sb = (i, re) => [...w.item(i).querySelectorAll('.st')].find(b => re.test(b.innerText));   // resposta de um item do checklist
w.toasts = () => [...document.querySelectorAll('.toast')].map(t => t.innerText);
w.por = (k, val) => { const e = document.querySelector(`[data-c="${k}"]`); e.value = val; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
if (!w.erros) { w.erros = []; addEventListener('error', e => w.erros.push(e.message)); addEventListener('unhandledrejection', e => w.erros.push(`promessa: ${e.reason?.message || e.reason}`)); }

// foto JPEG de teste, com o dia, a hora e o local gravados dentro do arquivo, como a câmera faz.
// em: '2026:12:20 10:32:00' · gps: [latitude, longitude, erro em metros] · mod: data do arquivo · des(x, w, h): desenha no lugar do nome
export async function fotoTeste({ em = '', gps = null, cor = '#b08968', t = 'TESTE', w = 1600, h = 1200, nome = 'foto.jpg', mod = Date.now(), des = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = cor; x.fillRect(0, 0, w, h); if (des) des(x, w, h); else { x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `700 ${h / 8}px sans-serif`; x.font = `700 ${h / 8 * Math.min(1, w * 0.84 / x.measureText(t).width)}px sans-serif`; x.fillText(t, w * 0.08, h / 2); }
  const jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85))).arrayBuffer());
  const u16 = n => [(n >> 8) & 255, n & 255], u32 = n => [(n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255], tx = s => [...s].map(k => k.charCodeAt(0)).concat(0);
  const quadro = (base, l) => {   // l: [código, tipo, quantidade, bytes]; o que passa de 4 bytes vai para depois do quadro
    let pos = base + 2 + l.length * 12 + 4; const dados = [];
    const e = l.flatMap(([tag, tipo, n, by]) => { const cab = [...u16(tag), ...u16(tipo), ...u32(n)]; if (by.length <= 4) return [...cab, ...by, ...Array(4 - by.length).fill(0)]; const r = [...cab, ...u32(pos)]; dados.push(...by); pos += by.length; return r; });
    return [...u16(l.length), ...e, 0, 0, 0, 0, ...dados];
  };
  const gms = v => { const a = Math.abs(v), g = Math.floor(a), m = Math.floor((a - g) * 60), s = ((a - g) * 60 - m) * 60; return [g, 1, m, 1, Math.round(s * 1000), 1000].flatMap(u32); };
  const b1 = 8 + 2 + ((em ? 1 : 0) + (gps ? 1 : 0)) * 12 + 4, qe = em ? quadro(b1, [[0x9003, 2, 20, tx(em)]]) : [], b2 = b1 + qe.length;
  const qg = gps ? quadro(b2, [[1, 2, 2, tx(gps[0] < 0 ? 'S' : 'N')], [2, 5, 3, gms(gps[0])], [3, 2, 2, tx(gps[1] < 0 ? 'W' : 'E')], [4, 5, 3, gms(gps[1])], ...(gps[2] ? [[31, 5, 1, [...u32(gps[2]), ...u32(1)]]] : [])]) : [];
  const corpo = [...tx('Exif'), 0, 0x4D, 0x4D, 0, 42, ...u32(8), ...quadro(8, [...(em ? [[0x8769, 4, 1, u32(b1)]] : []), ...(gps ? [[0x8825, 4, 1, u32(b2)]] : [])]), ...qe, ...qg];
  const app1 = em || gps ? [0xFF, 0xE1, ...u16(corpo.length + 2), ...corpo] : [];
  return new File([jpg.slice(0, 2), new Uint8Array(app1), jpg.slice(2)], nome, { type: 'image/jpeg', lastModified: mod });
}
// põe arquivos num campo de escolher foto, como se a pessoa tivesse escolhido
export function escolherFotos(campo, ...arqs) { const d = new DataTransfer(); arqs.forEach(a => d.items.add(a)); campo.files = d.files; campo.dispatchEvent(new Event('change', { bubbles: true })); }
