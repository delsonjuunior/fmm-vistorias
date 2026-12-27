// Google Agenda: o que vai para lá, o que volta e o que fazer quando o horário mudou dos dois lados. Regras sem tela e sem rede.
// A conversa com o Google fica em ligagoogle.js; o texto que roda na conta da empresa, em roteirogoogle.js.
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as Ag from './agenda.js';
import * as Re from './reuniao.js';

const { cheio } = R;
// ver: agendas da conta que aparecem no app, cada uma como { id, nome, cor, quem }. vis, prazo, tar e tard: o que o app manda. so: a pessoa dona desta agenda, quando não é para mandar o que é dos outros
export const PADRAO = { url: '', senha: '', conta: '', ver: [], vis: true, prazo: true, tar: true, tard: false, so: '', ag: '', em: '' };   // ag: a agenda do app, quando a ligação é pela conta da empresa. em: quando a pessoa mudou uma escolha
export const ler = E => ({ ...PADRAO, ...(E.google || {}) });
export const ligado = E => !!(E.google?.url && E.google?.senha);
export const MANDA = [['vis', 'Vistorias e visitas', 'com endereço e contato'], ['prazo', 'Entregas e prazos', 'no dia, sem hora marcada'], ['tar', 'Reuniões e tarefas com hora marcada', 'reunião, ligação, horas de laudo'], ['tard', 'Tarefas sem hora', 'aparecem no alto do dia']];
export const novaSenha = () => { const a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint32Array(40)); return [...b].map(n => a[n % a.length]).join(''); };

// endereço colado pela pessoa: só vale o do app publicado
export function lerEndereco(s) {
  const t = String(s ?? '').trim(), m = /https:\/\/script\.google\.com\/(?:a\/macros\/[^/\s]+|macros)\/s\/[\w-]+\/exec/.exec(t);
  if (m) return { url: m[0] }; if (!t) return { erro: 'Cole aqui o endereço do App da Web.' };
  if (/\/dev(\?|$)/.test(t)) return { erro: 'Este é o endereço de teste. Copie o que termina com /exec, em Implantar › Gerenciar implantações.' };
  if (/script\.google\.com\/(home|u\/|d\/|macros\/d)|\/edit/.test(t)) return { erro: 'Este é o endereço da página do texto. O que serve aparece depois de implantar: começa com https://script.google.com/macros/s/ e termina com /exec.' };
  return { erro: 'O endereço começa com https://script.google.com/macros/s/ e termina com /exec. Confira se copiou inteiro.' };
}

// ---------- o que vai ----------
const p2 = n => String(n).padStart(2, '0'), minutos = t => { const [a, b] = String(t).split(':').map(Number); return a * 60 + (b || 0); };
const ms = (d, m) => new Date(`${d}T${Ag.hhmm(m)}:00`).getTime();
// o registro do app que está por trás de cada código
export function dono(D, i) {
  const k = i.slice(0, 2), id = i.slice(2), acha = (l, x) => (l || []).find(y => y.id === x);
  if (k === 'v-' || k === 'e-') return { loja: 'servicos', o: acha(D.servicos, id) };
  if (k === 'a-') return { loja: 'visitas', o: acha(D.visitas, id) }; if (k === 'd-') return { loja: 'demandas', o: acha(D.demandas, id) }; if (k === 't-') return { loja: 'atividades', o: acha(D.atividades, id) };
  const r = /^(dil|n)-(.+)$/.exec(id); return { loja: '', o: r ? acha(r[1] === 'n' ? D.vistorias : D.servicos, r[2]) : (D.servicos || []).find(y => (y.prazos || []).some(p => p.id === id)) };   // data calculada: só para saber de quem é
}
// visita que aconteceu fica no Google como história, mesmo quando sai da lista do app
const aconteceu = (D, i, d) => { const { o } = dono(D, i), k = i.slice(0, 2); return !!o && (k === 'v-' ? o.vistoria === d && ['entregue', 'fim'].includes(o.etapa) : k === 'a-' && !!o.feitaEm); };
const RECADO = 'Marcado no app da empresa. Aqui, mude só o dia e a hora: o app acompanha.', CALCULADO = 'Data calculada pelo app. Mudar aqui não muda o prazo.';
// tudo o que está marcado de hoje em diante, do jeito que vai para o Google. d: dia inteiro. de e ate: hora marcada
export function compromissos(D, E, h = G.hojeISO()) {
  const o = ler(E), l = [], cli = id => D.clientes.find(c => c.id === id), meu = q => !o.so || !q || q === o.so;   // sem responsável, vale para todos
  const por = (i, k, t, data, hora, min, x = {}) => {
    const reg = dono(D, i).o, a = hora ? minutos(hora) : null, fim = hora ? Math.min(1439, a + (min || 60)) : null, obs = [cheio(x.tel) && `Contato: ${x.tel}`, x.obs, k === 'prazo' ? CALCULADO : RECADO].filter(Boolean).join('\n');
    l.push({ i, k, data, hora: hora || '', min: hora ? min || 60 : 0, t, l: x.local || '', o: obs, v: reg?.atualizadoEm || reg?.criadoEm || '', av: hora ? [1440, 60, ...(x.perto ? [10] : [])] : [900], ...(x.sala ? { s: true } : {}), ...(hora ? { de: ms(data, a), ate: ms(data, fim) } : { d: data }) });
  };
  for (const e of Ag.eventos(D, h)) {
    if (e.data < h || !meu(e.quem)) continue; const k = e.k === 'entrega' || e.k === 'demanda' ? 'entrega' : e.k === 'prazo' ? 'prazo' : 'vis'; if (!(k === 'vis' ? o.vis : o.prazo)) continue;
    por(e.id, k, [e.t, e.s].filter(cheio).join(': '), e.data, e.k ? '' : e.hora, e.min, e);
  }
  for (const a of D.atividades || []) {
    if (!a.data || a.data < h || (a.feitoEm && a.data !== h) || !(a.hora ? o.tar : o.tard)) continue;   // a tarefa feita hoje fica até o fim do dia, com a marca
    const s = D.servicos.find(x => x.id === a.servicoId), c = cli(a.clienteId || s?.clienteId); if (!meu(a.quem || s?.resp)) continue; const fora = Ag.lugar(a, c, s?.edId), meio = a.meio ? G.meioDe(a) : '', aqui = !D.salas || D.salas.has(`t-${a.id}`), link = meio === 'meet' && cheio(a.link) && !(a.sala === 'google' && aqui) ? a.link : '';   // sala: a que nasceu neste mesmo compromisso já aparece nele, com o botão do Meet. aqui: ela nasce nesta agenda, e não na de outra pessoa da equipe
    por(`t-${a.id}`, 'tar', `${a.feitoEm ? '✓ ' : ''}${[meio ? Re.titulo(a) : a.titulo || a.tipo, c && R.nomeCli(c)].filter(Boolean).join(' · ')}`, a.data, a.hora, Ag.duraTar(a), { obs: [link && `Link da reunião: ${link}`, meio === 'tel' && 'Reunião por telefone', a.obs].filter(cheio).join('\n'), tel: meio === 'tel' ? Ag.contato(c, Ag.FAZ[a.tipo]).tel : '', local: link || (fora ? [fora.endereco, fora.cidade].filter(cheio).join(', ') : ''), perto: ['meet', 'tel'].includes(meio), sala: aqui && !!a.meio && Re.semSala(a) && !!a.hora && !a.feitoEm });
  }
  return l;
}
export const marca = x => JSON.stringify([x.t, x.d || '', x.de || 0, x.ate || 0, x.l, x.o, x.av, ...(x.s ? ['sala'] : [])]);   // muda quando algo que aparece no Google muda. s: a reunião ainda não tem a sala do Meet
const quandoTxt = x => `${x.data}|${x.hora}|${x.min}`, anota = x => ({ m: marca(x), q: quandoTxt(x), d: x.data });
// env: o que este aparelho já mandou, por código: { m marca, q quando, d dia, sumiu }. solta: o que o app deixa de acompanhar, sem apagar no Google
export function plano(D, l, env, h = G.hojeISO()) {
  const vivo = new Set(l.map(x => x.i)), fora = Object.keys(env).filter(i => !vivo.has(i)), larga = i => env[i].d < h || !!env[i].sumiu || (env[i].d === h && aconteceu(D, i, h));
  return { por: l.filter(x => (env[x.i]?.sumiu ? env[x.i].q !== quandoTxt(x) : env[x.i]?.m !== marca(x))), tirar: fora.filter(i => !larga(i)), solta: fora.filter(larga) };   // apagado no Google só volta para lá se a data mudar aqui
}
export const envio = x => ({ i: x.i, v: x.v, t: x.t, l: x.l, o: x.o, av: x.av, ...(x.d ? { d: x.d } : { de: x.de, ate: x.ate }), ...(x.f ? { f: true } : {}), ...(x.s ? { s: true } : {}) });

// ---------- o que volta ----------
// horário que veio do Google, nos campos do app
export function quando(m) { if (m.d) return { data: m.d, hora: '', min: 0 }; const a = new Date(m.de); return { data: G.iso(a), hora: `${p2(a.getHours())}:${p2(a.getMinutes())}`, min: Math.max(1, Math.round((m.ate - m.de) / 60000)) }; }
const TEM_HORA = /^[vat]-/, mesmo = (x, q) => x.data === q.data && (!TEM_HORA.test(x.i) || (x.hora === q.hora && (!x.hora || minutos(x.hora) + x.min > 1439 || x.min === q.min)));   // entrega e prazo não têm hora no app
// l: os compromissos do app. env: o que já foi mandado. r: a resposta. O que fazer: mudar (no app), forcar (gravar de novo lá), sumidos (apagados lá), velhos (outro aparelho tem versão mais nova)
// antes: os compromissos dos últimos dias. A vistoria que não aconteceu e foi arrastada para a frente no Google é remarcada aqui também
export function lerVolta(D, l, env, r, h = G.hojeISO(), antes = []) {
  const passou = new Map(antes.filter(x => x.data < h && x.k !== 'prazo').map(x => [x.i, x])), porI = new Map(l.map(x => [x.i, x])), novo = { ...env }, res = new Map((r.feito || []).map(f => [f.i, f.r])), la = new Map((r.meus || []).map(m => [m.i, m])), mudar = [], forcar = [], sumidos = [], velhos = [];
  const salas = [...la.values()].filter(m => m.s && m.i.startsWith('t-')).map(m => ({ i: m.i, link: Re.lerLink(m.s).url || '' })).filter(x => x.link.startsWith(Re.MEET) && Re.semSala(dono(D, x.i).o));   // a sala do Meet que nasceu no Google
  for (const [i, f] of res) { const x = porI.get(i); if (!x) { delete novo[i]; continue; } if (f === 'ok') novo[i] = anota(x); else if (f === 'velho') { novo[i] = anota(x); velhos.push(i); } }
  for (const m of la.values()) {
    const x = porI.get(m.i), p = passou.get(m.i); if (!x) { if (p && m.m && quando(m).data >= h) mudar.push({ i: m.i, x: p, q: quando(m) }); continue; } if (novo[m.i]?.sumiu) delete novo[m.i];   // voltou da lixeira do Google: manda de novo
    const velho = res.get(m.i) === 'velho' || (!res.has(m.i) && String(m.v || '') > x.v); if (!m.m && !velho) continue;   // velho: outro aparelho gravou depois. O horário de lá é o que vale
    const q = quando(m), aqui = env[m.i]?.q !== undefined && env[m.i].q !== quandoTxt(x);   // aqui: o horário também mudou no app desde o último envio
    if (mesmo(x, q) || x.k === 'prazo') { if (m.m) forcar.push(m.i); continue; }   // já está igual, ou é data calculada: só acerta a marca
    if (!velho && (aqui || !env[m.i]) && Date.parse(x.v) > m.u) forcar.push(m.i); else mudar.push({ i: m.i, x, q, ...(m.m ? {} : { outro: true }) });   // mudou dos dois lados: vale o mais recente. outro: a mudança foi feita no app, em outro aparelho
  }
  for (const x of l) if (env[x.i] && !env[x.i].sumiu && !la.has(x.i) && !res.has(x.i)) { novo[x.i] = { ...novo[x.i], sumiu: true }; sumidos.push(x.i); }
  return { env: novo, mudar, forcar, sumidos, velhos, salas, fora: deFora(D, l, r) };
}
// compromissos do Google que não são deste aparelho: das outras agendas, criados direto na agenda do app ou por outro aparelho
export function deFora(D, l, r) {
  const out = [], dias = (a, b) => { const x = []; for (let d = a; d < b && x.length < 31; d = G.maisDias(d, 1)) x.push(d); return x.length ? x : [a]; };
  const por = (m, c, extra = {}) => { const base = { c, t: m.t || 'Ocupado', l: m.l || '', ...(m.g ? { g: m.g } : {}), ...(m.livre ? { livre: true } : {}), ...(m.rep ? { rep: true } : {}), ...extra };
    if (m.d) dias(m.d, m.da || G.maisDias(m.d, 1)).forEach(d => out.push({ ...base, id: `g-${m.g || m.i}@${d}`, data: d, hora: '', min: 0 }));
    else { const q = quando(m); out.push({ ...base, id: `g-${m.g || m.i}@${m.de}`, ...q }); } };
  const iguais = new Set(l.map(x => `${x.t}|${x.d || x.de}`));   // a reunião que a pessoa salvou à mão na própria agenda não aparece duas vezes
  for (const m of r.fora || []) if (m.c === 'app' || !iguais.has(`${m.t}|${m.d || m.de}`)) por(m, m.c); const meus = new Set(l.map(x => x.i));
  for (const m of r.meus || []) if (!meus.has(m.i) && !dono(D, m.i).o) por(m, 'app', { outro: true });
  return out.sort((a, b) => a.data.localeCompare(b.data) || (a.hora || '').localeCompare(b.hora || ''));
}
// leva para o registro do app o horário que veio do Google. Devolve o que havia antes, para desfazer
const CAMPOS = { 'v-': ['vistoria', 'hora', 'dur'], 'e-': ['entrega'], 'a-': ['data', 'hora', 'dur'], 'd-': ['ate'], 't-': ['data', 'hora', 'dur'] };
export function levar(D, i, q) {
  const { loja, o } = dono(D, i), c = CAMPOS[i.slice(0, 2)]; if (!o || !loja || !c) return null; const antes = Object.fromEntries(c.map(k => [k, o[k]]));
  o[c[0]] = q.data; if (c[1]) { o.hora = q.hora; if (q.hora && q.min) { if (q.min !== (i[0] === 'v' ? Ag.duraServ(o) : i[0] === 't' ? Ag.duraTar(o) : +o.dur || 180)) o.dur = q.min; } }
  return { loja, o, antes };
}
export function voltarAtras(D, i, antes) { const { loja, o } = dono(D, i); if (!o || !loja) return null; for (const [k, v] of Object.entries(antes)) { if (v === undefined) delete o[k]; else o[k] = v; } return { loja, o }; }
// apagado no Google: o que o app pode tirar sozinho, se a pessoa quiser
export const podeTirar = i => ['v-', 't-'].includes(i.slice(0, 2));

// ---------- para a agenda do app ----------
// os guardados viram compromissos da agenda: aparecem na semana, no mês e no aviso de horário ocupado
export function paraAgenda(fora, E) {
  const o = ler(E), nome = c => (c === 'app' ? 'Google Agenda' : o.ver.find(v => v.id === c)?.nome || 'Google Agenda');
  return (fora || []).filter(e => e.c === 'app' || o.ver.some(v => v.id === e.c)).map(e => ({ id: e.id, k: 'google', t: e.t, s: e.outro ? 'marcado em outro aparelho' : nome(e.c), data: e.data, hora: e.hora, min: e.min, local: e.l, livre: !!e.livre || !e.hora, traz: e.c === 'app' && !e.outro && !e.rep && !!e.g, g: e.g || '', cor: o.ver.find(v => v.id === e.c)?.cor || '', quem: o.ver.find(v => v.id === e.c)?.quem || '', h: '' }));
}
// abre o dia no Google Agenda
export const linkDia = d => `https://calendar.google.com/calendar/r/day/${+d.slice(0, 4)}/${+d.slice(5, 7)}/${+d.slice(8)}`;
// "Pôr no Google Agenda" sem ligação nenhuma: abre a página do Google com o compromisso preenchido, e a pessoa salva
export function linkNovo(x) {
  const f = n => new Date(n).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', c = d => d.replace(/-/g, ''), a = x.hora ? minutos(x.hora) : 0;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: x.t, dates: x.hora ? `${f(ms(x.data, a))}/${f(ms(x.data, Math.min(1439, a + (x.min || 60))))}` : `${c(x.data)}/${c(G.maisDias(x.data, 1))}`, ctz: 'America/Sao_Paulo' });
  if (cheio(x.local)) q.set('location', x.local); if (cheio(x.obs)) q.set('details', x.obs); if (cheio(x.email)) q.set('add', x.email.trim()); if (x.meet) q.set('vcon', 'meet'); return `https://calendar.google.com/calendar/render?${q}`;
}
