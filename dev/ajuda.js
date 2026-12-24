// Apoio aos testes feitos pelo console, com o app aberto: await import('/dev/ajuda.js')
import * as db from '../js/db.js';
const w = window;
w.db = db;
w.pausa = ms => new Promise(r => setTimeout(r, ms));
w.jan = () => [...document.querySelectorAll('.modal')].at(-1);                       // a janela aberta por cima
w.mb = re => [...(w.jan()?.querySelectorAll('button') || [])].find(b => re.test(b.innerText));   // botão dessa janela
w.ir = async (h, ms = 700) => { location.hash = h; await w.pausa(ms); return document.documentElement.scrollHeight; };
w.tx = (n = 1500) => document.querySelector('main').innerText.replace(/\n+/g, ' | ').slice(0, n);
w.bt = re => [...document.querySelectorAll('.modal button, .modal a, main button, main a, main label.btn, main summary')].find(b => re.test(b.innerText));
w.item = i => document.querySelectorAll('.item')[i];
w.sb = (i, re) => [...w.item(i).querySelectorAll('.st')].find(b => re.test(b.innerText));   // resposta de um item do checklist
w.toasts = () => [...document.querySelectorAll('.toast')].map(t => t.innerText);
w.por = (k, val) => { const e = document.querySelector(`[data-c="${k}"]`); e.value = val; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
if (!w.erros) { w.erros = []; addEventListener('error', e => w.erros.push(e.message)); addEventListener('unhandledrejection', e => w.erros.push(`promessa: ${e.reason?.message || e.reason}`)); }
