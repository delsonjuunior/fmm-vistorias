// Endereço em partes, painel sem dados e visitas do serviço. Só roda na bancada (8770), com dados fictícios.
import * as db from '/js/db.js';
import * as cfg from '/js/config.js';
import * as G from '/js/gestao.js';
import * as Ag from '/js/agenda.js';
import { lerEnd, juntarEnd } from '/js/logradouro.js';
import { datasDe } from '/js/visitasserv.js';

if (location.port !== '8770') throw new Error('porta errada');
const esp = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
const ate = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await f(); if (r) return r; await esp(40); } return null; };
const placa = () => { let n = 0; const e = []; return { ve: (t, ok, x) => { if (ok) n++; else e.push(x === undefined ? t : `${t}: ${JSON.stringify(x)}`); }, fim: () => [n, e] }; };
const por = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
const dados = async () => { await db.gravarAdiados(); return G.lerTudo(cfg.ler()); };
const abre = async (h, s) => { location.hash = h; return ate(() => location.hash === h && q(s)); };
const bt = (t, em = document) => [...em.querySelectorAll('button')].find(b => t.test(b.textContent));

export function regras() {
  const { ve, fim } = placa(), le = (t, r, n = '', c = '', b = '') => { const p = lerEnd(t), v = [p.rua, p.num, p.compl, p.bairro]; ve(`lê "${t}"`, JSON.stringify(v) === JSON.stringify([r, n, c, b]), v); };
  le('Rua das Flores, 120, Bloco B - Boqueirão', 'Rua das Flores', '120', 'Bloco B', 'Boqueirão'); le('Rua das Flores, 120 - Boqueirão', 'Rua das Flores', '120', '', 'Boqueirão'); le('Rua das Flores - Boqueirão', 'Rua das Flores', '', '', 'Boqueirão');
  le('Rua das Flores, 120', 'Rua das Flores', '120'); le('Av. Brasil, s/n', 'Av. Brasil', 's/n'); le('Av. Brasil, nº 45-A, fundos', 'Av. Brasil', 'nº 45-A', 'fundos'); le('Rua X, 120 - Apto 5', 'Rua X', '120', 'Apto 5'); le('Rua X, 120 - Apto 5 - Gonzaga', 'Rua X', '120', 'Apto 5', 'Gonzaga');
  le('Rua X, Lote 5 - Centro', 'Rua X', '', 'Lote 5', 'Centro'); le('Rua 15 de Novembro, 10 - Casa Verde', 'Rua 15 de Novembro', '10', '', 'Casa Verde'); le('Rua sem nada', 'Rua sem nada'); le('', '');
  le('Rua das Flores, do nº 100 ao nº 300', 'Rua das Flores, do nº 100 ao nº 300');
  for (const p of [['Rua A', '1', 'Sala 3, 2º andar', 'Centro'], ['Rua A', '1', 'ao lado do mercado', ''], ['Rodovia SP-55', '', 'km 12', 'Praia'], ['Rua A', '10 a 20', '', 'Vila - Alta']]) { const o = { rua: p[0], num: p[1], compl: p[2], bairro: p[3] }, t = juntarEnd(o); ve(`escreve e lê de novo "${t}"`, juntarEnd(lerEnd(t)) === t && lerEnd(t).num === p[1], lerEnd(t)); }
  ve('uma visita', datasDe('2027-01-04', '', 9).length === 1); ve('dia útil pula o fim de semana', datasDe('2027-01-07', 'util', 3).join() === '2027-01-07,2027-01-08,2027-01-11', datasDe('2027-01-07', 'util', 3)); ve('semana', datasDe('2027-01-04', 'sem', 3).at(-1) === '2027-01-18'); ve('15 dias', datasDe('2027-01-04', 'quin', 2)[1] === '2027-01-19'); ve('mês', datasDe('2027-01-31', 'mes', 2)[1] === '2027-02-28'); ve('sem data', !datasDe('', 'sem', 3).length); ve('limite', datasDe('2027-01-04', 'sem', 999).length === 60);
  return fim();
}

export async function telas() {
  const { ve, fim } = placa(), busca = window.fetch; window.fetch = async (u, o) => (/viacep/.test(u) ? new Response(JSON.stringify(/11000000/.test(u) ? { logradouro: '', bairro: '', localidade: 'Cidade Única', uf: 'SP' } : { logradouro: 'Rua Inventada', bairro: 'Bairro Novo', localidade: 'Santos', uf: 'SP' })) : busca(u, o));
  const nome = `Condomínio Prova ${Date.now() % 100000}`; let c, s;
  try {
    // serviço novo: CEP, número e complemento
    await abre('#/gestao/novo', '#nbusca'); por(q('#nbusca'), nome); await ate(() => q('[data-cep]')); por(q('[data-f="cep"]'), '11045-000'); q('[data-cep]').click();
    await ate(() => q('[data-en="rua"]')?.value === 'Rua Inventada'); ve('CEP traz rua, bairro e cidade', q('[data-en="bairro"]').value === 'Bairro Novo' && q('[data-f="cidade"]').value === 'Santos/SP'); ve('cursor no número', document.activeElement?.dataset.en === 'num');
    por(q('[data-en="num"]'), '250'); por(q('[data-en="compl"]'), 'Torre 2'); q('[data-ts="recebimento"]')?.click() || qa('[data-ts]')[0].click(); q('#ncria').click(); await ate(() => /^#\/s\//.test(location.hash) && q('#svis'));
    let D = await dados(); c = D.clientes.find(x => x.nome === nome); s = D.servicos.find(x => x.clienteId === c?.id); ve('endereço gravado em uma linha', c?.edifs[0]?.endereco === 'Rua Inventada, 250, Torre 2 - Bairro Novo', c?.edifs[0]?.endereco);
    // imóvel: abre em partes, e o que muda fica
    const hi = `#/c/${c.id}/imoveis/${c.edifs[0].id}`; await abre(hi, '[data-en="num"]'); ve('reabre em partes', q('[data-en="num"]').value === '250' && q('[data-en="compl"]').value === 'Torre 2'); por(q('[data-en="num"]'), '300'); por(q('[data-f="cep"]'), '11000-000'); q('[data-cep]').click(); await ate(() => q('[data-f="cidade"]')?.value === 'Cidade Única/SP');
    ve('CEP da cidade inteira não apaga a rua', q('[data-en="rua"]').value === 'Rua Inventada' && q('[data-en="num"]').value === '300'); await db.gravarAdiados(); ve('mudança gravada', (await db.ler('clientes', c.id)).edifs[0].endereco === 'Rua Inventada, 300, Torre 2 - Bairro Novo');
    bt(/^Apartamento/, q('#fed')).click(); await ate(() => q('[data-f="unidade"]')); ve('apartamento: a unidade fica ao lado do número, e o complemento escrito continua', q('.end-n [data-f="unidade"]') && q('[data-en="compl"]')?.value === 'Torre 2');
    // visitas
    await abre(`#/s/${s.id}`, '#svis'); bt(/Adicionar visitas/).click(); let m = await ate(() => q('.modal')); por(m.querySelector('[data-f="titulo"]'), 'Medir a umidade'); por(m.querySelector('[data-f="data"]'), '2027-03-01'); por(m.querySelector('[data-f="hora"]'), '09:00'); por(m.querySelector('[data-f="rep"]'), 'sem'); por(m.querySelector('[data-f="n"]'), '4');
    ve('mostra as datas', /4 visitas: 01\/03, 08\/03, 15\/03 e 22\/03/.test(m.querySelector('[data-ds]').textContent), m.querySelector('[data-ds]').textContent); m.querySelector('.mbot .prim').click(); await ate(() => qa('#svis ~ .tars [data-te]').length === 4);
    D = await dados(); let v = D.atividades.filter(a => a.servicoId === s.id && a.tipo === 'Visita'); ve('quatro visitas gravadas', v.length === 4 && v.every(a => a.hora === '09:00' && a.clienteId === c.id), v.length); ve('entram na agenda', ['2027-03-01', '2027-03-22'].every(d => JSON.stringify(Ag.choque(D, { data: d, hora: '09:30', id: '', quem: '', min: 60 }).bate).includes('Medir')));
    bt(/Adicionar visitas/).click(); m = await ate(() => q('.modal')); por(m.querySelector('[data-f="data"]'), '2027-03-08'); por(m.querySelector('[data-f="hora"]'), '10:00'); ve('avisa o horário ocupado', /Já existe compromisso/.test(m.querySelector('[data-chq]').textContent) && /assim mesmo/.test(m.querySelector('.mbot .prim').textContent)); bt(/Cancelar/, m).click();
    q('#svis ~ .tars [data-tf]').click(); await ate(() => qa('main summary').some(x => /Visitas feitas/.test(x.textContent))); ve('visita feita sai da lista aberta', (await dados()).atividades.filter(a => a.servicoId === s.id && a.feitoEm).length === 1);
    bt(/^Marcar a vistoria/, q('#svis').parentElement).click(); m = await ate(() => q('.modal')); por(m.querySelector('[data-f="vistoria"]'), '2027-02-22'); m.querySelector('.mbot .prim').click(); await ate(() => q('#svis ~ .tars [data-ac="vistoria"]')); ve('a vistoria entra na mesma lista', /22\/02/.test(q('#svis ~ .tars [data-ac="vistoria"]').textContent) && q('#svis small').textContent === '5', q('#svis small').textContent);
  } catch (e) { ve(`parou: ${e.stack?.slice(0, 300)}`, false); } finally { window.fetch = busca; }
  if (s) { for (const a of (await dados()).atividades.filter(a => a.servicoId === s.id)) await db.excluir('atividades', a.id); await db.excluir('servicos', s.id); } if (c) await db.excluir('clientes', c.id);
  return fim();
}
