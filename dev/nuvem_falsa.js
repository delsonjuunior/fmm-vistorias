// Um servidor de mentira para as provas da conta online: as mesmas regras do texto do banco (js/sqlonline.js) e da entrada com senha do Supabase, na memória, no lugar da internet.
// O texto verdadeiro é provado à parte, num Postgres; aqui está a mesma lógica, para simular várias pessoas, empresas e aparelhos.
// guarda: o nome de uma chave do localStorage. Com ela, o estado continua depois de recarregar a página: é o que as provas da tela de entrada pedem.
import { SO_GESTAO, DO_DINHEIRO, DO_CAIXA, LANC_CAIXA, VALORES, VERSAO_SQL } from '../js/sqlonline.js';
import { TODAS, GAVETA_F, DINHEIRO } from '../js/funcoes.js';
import { cifrar } from '../js/nuvem.js';

const copia = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x))), ordem = x => (Array.isArray(x) ? x.map(ordem) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, ordem(x[k])])) : x), mesmo = (a, b) => JSON.stringify(ordem(a ?? null)) === JSON.stringify(ordem(b ?? null));
export const URLF = 'https://provaprovaprovaprova.supabase.co', CHAVE = 'sb_publishable_provaprovaprova', SENHAP = 'Prova-2026!', SEM_VALOR = TODAS.filter(k => !DINHEIRO.includes(k));
const GAV = ['clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas', 'empresa', 'imagens', 'laudos'], LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', DOC = /^([0-9]{11}|[0-9A-Z]{12}[0-9]{2})$/, MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, DIA = 864e5;
const limpaDoc = t => String(t ?? '').toUpperCase().replace(/[^0-9A-Z]/g, ''), docVisto = d => (/^\d{11}$/.test(d) ? `•••.${d.slice(3, 6)}.${d.slice(6, 9)}-••` : d.length === 14 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}` : '');
const erro = m => Object.assign(new Error(`fmm:${m}`), { fmm: true }), sorteia = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => LET[n % 32]).join(''), sopa = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(16); };
const cruza = (a, b) => a.some(k => b.includes(k)), corta = (t, n) => String(t ?? '').slice(0, n);

// vazio: o projeto acabou de ser criado, e o texto do banco ainda não foi rodado
export function servidor({ guarda = '', vazio = false, gestora = 'gestora@exemplo.com' } = {}) {
  let S = { n: 0, salto: 0, versao: VERSAO_SQL, semBanco: vazio, auth: { email: true, direto: true, novos: true }, empresas: [], equipe: [], usuarios: [], passes: {}, renova: {}, pagamentos: [], historico: [], codigos: {}, deQuem: {} };
  const X = { pedidos: [], falhar: null, antes: null, bytes: 0 };
  // ---------- guardar e reler ----------
  const poe = () => { if (guarda) localStorage.setItem(guarda, JSON.stringify({ ...S, empresas: S.empresas.map(x => ({ ...x, reg: [...x.reg] })) })); }, le = () => { const t = guarda && localStorage.getItem(guarda); if (t) { S = JSON.parse(t); S.empresas.forEach(x => { x.reg = new Map(x.reg); }); } };
  const agora = () => Date.now() + S.salto, iso = (d = 0) => new Date(agora() + d * DIA).toISOString(), hoje = () => new Date(agora()).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const emp = id => S.empresas.find(x => x.id === id), novoId = p => `${p}-${(++S.n).toString(36).padStart(4, '0')}`, novaPorta = () => `${Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')}@acesso.invalid`;
  const empresaNova = (x = {}) => ({ id: novoId('e'), nome: '', doc: null, docv: '', email: null, telefone: '', casa: false, ativo: true, ate: null, plano: '', funcoes: null, pessoas: null, obs: '', criada: iso(), chaves: {}, vez: 0, reg: new Map(), ...x });
  const pessoaNova = (empresa, x = {}) => ({ id: novoId('p'), empresa, nome: '', email: null, doc: null, docv: '', geral: false, gestao: false, tudo: false, funcoes: [], ativo: true, ate: null, eng: '', pessoa: null, porta: novaPorta(), codigo: null, codigo_ate: null, erros: 0, trava: null, agenda: {}, entrou: null, visto: null, criada: iso(), saiu: null, texto: false, ...x });

  // ---------- quem é e o que pode ----------
  const valendo = (r0, x) => { const r = { ...r0 }; r.gestao = r.gestao || r.geral; r.tudo = r.tudo || r.gestao; r.funcoes = r.gestao ? [...(x.funcoes || TODAS)] : r.funcoes.filter(f => !x.funcoes || x.funcoes.includes(f) || f.startsWith('t-')); r.ate = [r.ate, x.ate].filter(Boolean).sort()[0] || null; return r; };
  const motivo = (r, x) => (!r.ativo || r.saiu ? 'retirado' : !x.ativo ? 'suspensa' : r.ate && r.ate < hoje() ? 'venceu' : '');
  const quem = u => { const e = u && S.equipe.find(y => y.pessoa === u.uid); if (!e) throw erro('entrar'); const x = emp(e.empresa), r = valendo(e, x), m = motivo(r, x); if (m) throw erro(m); return r; };
  const ficha = e => ({ id: e.id, nome: e.nome, email: e.email || '', docv: e.docv, geral: e.geral, gestao: e.gestao || e.geral, tudo: e.tudo || e.gestao || e.geral, funcoes: e.funcoes, ativo: e.ativo, ate: e.ate, eng: e.eng, tem: !!e.pessoa, convite: e.pessoa ? null : e.codigo_ate, entrou: e.entrou, visto: e.visto, criada: e.criada, saiu: e.saiu });
  const fichaEmp = x => ({ id: x.id, nome: x.nome, docv: x.docv, email: x.email || '', telefone: x.telefone, casa: x.casa, ativo: x.ativo, ate: x.ate, plano: x.plano, funcoes: x.funcoes, pessoas: x.pessoas, obs: x.obs, criada: x.criada });
  const lista = c => S.equipe.filter(e => e.empresa === c).sort((a, b) => b.geral - a.geral || b.gestao - a.gestao || (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0) || (a.criada < b.criada ? -1 : 1)).map(ficha);
  const sem = (o, l) => Object.fromEntries(Object.entries(o).filter(([k]) => !l.includes(k))), difere = (a, b) => Object.fromEntries(Object.keys(a).filter(k => !['id', 'tem', 'convite', 'entrou', 'visto', 'criada', 'saiu'].includes(k) && !mesmo(a[k], b[k])).map(k => [k, [a[k], b[k] ?? null]]));
  const anota = (eu, empresa, alvo, nome, acao, det = {}) => { S.historico.push({ id: ++S.n, empresa, em: iso(), quem: (eu?.nome || '') + (eu && eu.empresa !== empresa ? ' (gestão do aplicativo)' : ''), alvo: alvo || '', nome: nome || '', acao, det: copia(det) }); };
  const chaves = c => { const l = S.empresas.filter(y => (y.id === c || y.casa) && y.chaves?.id); return (l.find(y => y.id === c) || l[0])?.chaves || null; };

  // ---------- o que cada função deixa ver ----------
  const deixa = (f, g, i, d) => (g === 'imagens' ? true : g === 'empresa' ? (DO_CAIXA.includes(i) ? f.includes('caixa') : DO_DINHEIRO.includes(i) ? cruza(f, DINHEIRO) : true) : g === 'lancamentos' && LANC_CAIXA.includes(d?.tipo) ? f.includes('caixa') : g === 'lancamentos' && d && !d.servicoId ? f.includes('financeiro') : cruza(f, GAVETA_F[g] || []));
  const cobre = t => String(t ?? '').replace(/R\$[\s\u00a0]*[0-9.]+(,[0-9]+)?/g, 'R$ •••'), semValor = d => { const o = copia(d); VALORES.forEach(k => delete o[k]); if (Array.isArray(d.hist)) o.hist = d.hist.map(h => ('obs' in h ? { ...h, obs: cobre(h.obs) } : h)); return { ...o, semValor: true }; };
  const comValor = (n, v) => { const o = copia(n); VALORES.forEach(k => { delete o[k]; if (k in v) o[k] = v[k]; }); delete o.semValor; if (Array.isArray(v.hist) && Array.isArray(n.hist)) o.hist = [...v.hist, ...n.hist.slice(v.hist.length)]; return o; }, mostrar = (e, g, d) => (g !== 'servicos' || cruza(e.funcoes, DINHEIRO) ? d : semValor(d));
  const visiveis = e => {
    const r = [...emp(e.empresa).reg.values()].filter(x => !x.x && !['empresa', 'imagens'].includes(x.g)), meus = r.filter(x => x.criou === e.id || (e.eng && [x.d.resp, x.d.quem].includes(e.eng))), serv = new Set(meus.flatMap(m => (m.g === 'servicos' ? [m.i] : m.d.servicoId ? [m.d.servicoId] : []))), cli = new Set([...meus.filter(m => m.g === 'clientes').map(m => m.i), ...meus.map(m => m.d.clienteId).filter(Boolean), ...r.filter(x => x.g === 'servicos' && serv.has(x.i)).map(x => x.d.clienteId)]);
    return r.filter(x => deixa(e.funcoes, x.g, x.i, x.d) && (x.g === 'clientes' ? cli.has(x.i) : x.g === 'servicos' ? serv.has(x.i) : serv.has(x.d.servicoId) || meus.includes(x))).map(x => `${x.g}/${x.i}`);
  };

  // ---------- entrar ----------
  const deQuem = q => {
    const t = String(q ?? '').trim().toLowerCase(), d = limpaDoc(q); if (!t || t.length > 200) return null; let m = null, r = null;
    if (t.includes('@')) r = S.equipe.find(e => e.email === t)?.id ?? null; else if (DOC.test(d)) { m = d; r = S.equipe.find(e => e.doc === m)?.id ?? null; }
    if (r === null) { const l = S.equipe.filter(e => { const x = emp(e.empresa); return e.ativo && (e.gestao || e.geral) && ((x.email && x.email === t) || (m && x.doc === m)); }); r = l.length > 1 ? 'varios' : l[0]?.id ?? null; } return r;
  };
  const vale = (r, c, h) => !!r.codigo && (r.codigo === c || r.codigo === h);   // o código que nasce aqui fica como é; o que veio no texto do banco está cifrado
  const criarSenha = (e, senha) => { const uid = novoId('u'); S.usuarios.push({ id: uid, email: e.porta, senha }); Object.assign(e, { pessoa: uid, entrou: e.entrou || iso(), visto: iso(), codigo: null, codigo_ate: null, erros: 0, trava: null }); anota(e, e.empresa, e.id, e.nome, 'entrou'); return uid; };
  const apagaUsuario = uid => { if (!uid) return; S.usuarios = S.usuarios.filter(u => u.id !== uid); for (const k of Object.keys(S.renova)) if (S.renova[k].uid === uid) delete S.renova[k]; };
  const loginDe = (r0, p) => {
    const r = { ...r0 }; if ('nome' in p) r.nome = corta(String(p.nome ?? '').trim(), 80); if (!r.nome) throw erro('nome');
    if ('email' in p) { r.email = String(p.email ?? '').trim().toLowerCase() || null; if (r.email && (!MAIL.test(r.email) || r.email.length > 200)) throw erro('email'); }
    if ('doc' in p) { const d = limpaDoc(p.doc); if (d && !DOC.test(d)) throw erro('doc'); r.doc = d || null; r.docv = docVisto(d); }
    if (!r.email && !r.doc) throw erro('login'); if (S.equipe.some(e => e.id !== r.id && ((r.email && e.email === r.email) || (r.doc && e.doc === r.doc)))) throw erro('usado'); return r;
  };
  const veEquipe = (eu, c) => { if (!eu.gestao || (c !== eu.empresa && !eu.geral)) throw erro('gestao'); }, cuida = (eu, c) => { veEquipe(eu, c); const x = emp(c); if (!x) throw erro('empresa'); return x; };
  const google = c => { const k = chaves(c); return k ? null : { ok: false, motivo: 'chaves' }; };

  const F = {
    fmm_versao: () => ({ ok: true, versao: S.versao }),
    fmm_porta(u, { p_quem }) { const r = deQuem(p_quem); return r === 'varios' ? { ok: true, varios: true } : { ok: true, porta: S.equipe.find(e => e.id === r)?.porta || `${sopa(String(p_quem)).padStart(32, '0')}@acesso.invalid` }; },
    fmm_codigo(u, { p_quem, h, p_codigo }) {
      const i = deQuem(p_quem); if (i === 'varios') return { ok: false, motivo: 'varios' }; const r = S.equipe.find(e => e.id === i), tem = !!r && !!r.codigo && !r.pessoa; if (tem && r.trava && r.trava > agora()) return { ok: false, motivo: 'espera' };
      if (!tem || !vale(r, limpaDoc(p_codigo), h)) { if (tem) { const n = r.erros >= 4; r.trava = n ? agora() + 6e5 : null; r.erros = n ? 0 : r.erros + 1; } return { ok: false, motivo: 'codigo' }; }
      if (r.codigo_ate < iso()) return { ok: false, motivo: 'vencido' }; const x = emp(r.empresa), v = valendo(r, x), m = motivo(v, x); return m ? { ok: false, motivo: m } : { ok: true, porta: r.porta, nome: r.nome, empresa: x.nome, eu: ficha(v), limite: x.funcoes };
    },
    fmm_eu(u) {
      const e = u && S.equipe.find(y => y.pessoa === u.uid); if (!e) return { ok: false, motivo: 'entrar' }; const x = emp(e.empresa), r = valendo(e, x), m = motivo(r, x), c = S.empresas.find(y => y.casa), g = S.equipe.filter(y => y.empresa === x.id && y.ativo && (y.gestao || y.geral)).sort((a, b) => (a.criada < b.criada ? -1 : 1));
      const j = { versao: S.versao, agora: iso(), hoje: hoje(), eu: ficha(r), empresa: { ...sem(fichaEmp(x), ['obs']), agenda: chaves(x.id)?.id || '', chaves: !!x.chaves?.id }, fala: r.gestao ? { nome: c.nome, email: c.email || '', telefone: c.telefone } : { nome: g.map(y => y.nome).join(', '), email: g.map(y => y.email).filter(Boolean).sort()[0] || '', telefone: '' } };
      if (m) return { ...j, ok: false, motivo: m }; e.visto = iso(); return { ...j, ok: true, minha: e.agenda, nomes: Object.fromEntries(S.equipe.filter(y => y.empresa === x.id).map(y => [y.id, y.nome])), equipe: r.gestao ? lista(x.id) : [] };
    },
    fmm_meus_dados(u, { p_dados }) { const eu = quem(u), a = S.equipe.find(e => e.id === eu.id), r = loginDe(a, p_dados), d = difere(ficha(a), ficha(r)); Object.assign(a, { nome: r.nome, email: r.email, doc: r.doc, docv: r.docv }); if (Object.keys(d).length) anota(eu, eu.empresa, a.id, a.nome, 'dados', d); return { ok: true, eu: ficha(quem(u)) }; },
    fmm_equipe(u, { p_empresa = null }) { const eu = quem(u), c = p_empresa || eu.empresa; veEquipe(eu, c); const x = emp(c); return x ? { ok: true, hoje: hoje(), empresa: eu.geral ? fichaEmp(x) : sem(fichaEmp(x), ['obs']), equipe: lista(c) } : null; },
    fmm_pessoa(u, { p_id = null, p_dados, p_empresa = null }) {
      const eu = quem(u); if (!p_dados || typeof p_dados !== 'object' || Array.isArray(p_dados)) throw erro('pedido'); const a = p_id ? S.equipe.find(e => e.id === p_id && !e.saiu) : null; if (p_id && !a) throw erro('pessoa');
      const x = cuida(eu, a?.empresa || p_empresa || eu.empresa), era = a ? { ...a } : pessoaNova(x.id), r = loginDe(era, p_dados); ['geral', 'gestao', 'tudo', 'ativo'].forEach(k => { if (k in p_dados) r[k] = !!p_dados[k]; });
      if ('eng' in p_dados) r.eng = corta(p_dados.eng, 60); if ('ate' in p_dados) r.ate = p_dados.ate || null; if ('funcoes' in p_dados) r.funcoes = [...new Set(p_dados.funcoes)].sort().slice(0, 80);
      if (((r.geral || era.geral) && !eu.geral) || (r.geral && !x.casa)) throw erro('geral'); if (r.geral) { r.gestao = true; r.ate = null; } if (r.id === eu.id && ['ativo', 'geral', 'gestao', 'ate'].some(k => (r[k] ?? null) !== (era[k] ?? null))) throw erro('si');
      if (r.ativo && (!a || !era.ativo) && x.pessoas && S.equipe.filter(e => e.empresa === x.id && e.ativo && !e.saiu && e.id !== r.id).length >= x.pessoas) throw erro('limite'); let cod = ''; if (!a) { cod = sorteia(); r.codigo = cod; r.codigo_ate = iso(7); }
      const resto = S.equipe.filter(e => e.id !== r.id); if (x.id === eu.empresa && ![...resto, r].some(e => e.empresa === x.id && e.ativo && e.pessoa && (e.geral || (e.gestao && !x.casa)))) throw erro('ultima'); if (a) Object.assign(a, r); else S.equipe.push(r);
      const d = difere(ficha(era), ficha(r)); if (!a) anota(eu, x.id, r.id, r.nome, 'incluiu', sem(ficha(r), ['id', 'tem', 'convite', 'entrou', 'visto', 'criada', 'saiu', 'ativo'])); else if (Object.keys(d).length) anota(eu, x.id, r.id, r.nome, era.ativo && !r.ativo ? 'bloqueou' : r.ativo && !era.ativo ? 'liberou' : Object.keys(d).join() === 'ate' ? 'prazo' : 'mudou', d);
      return { ok: true, id: r.id, equipe: lista(x.id), ...(cod ? { codigo: cod } : {}) };
    },
    fmm_codigo_novo(u, { p_id }) { const eu = quem(u), a = S.equipe.find(e => e.id === p_id && !e.saiu), cod = sorteia(); if (!a) throw erro('pessoa'); cuida(eu, a.empresa); if (a.id === eu.id) throw erro('si'); if (a.geral && !eu.geral) throw erro('geral'); const v = a.pessoa; Object.assign(a, { porta: novaPorta(), codigo: cod, codigo_ate: iso(7), erros: 0, trava: null, pessoa: null }); apagaUsuario(v); anota(eu, a.empresa, a.id, a.nome, v ? 'senha' : 'convite'); return { ok: true, codigo: cod, equipe: lista(a.empresa) }; },
    fmm_tirar(u, { p_id }) { const eu = quem(u), a = S.equipe.find(e => e.id === p_id && !e.saiu); if (!a) throw erro('pessoa'); cuida(eu, a.empresa); if (a.id === eu.id) throw erro('si'); if (a.geral && !eu.geral) throw erro('geral'); const v = a.pessoa; Object.assign(a, { saiu: iso(), ativo: false, email: null, doc: null, docv: '', codigo: null, codigo_ate: null, pessoa: null, geral: false, gestao: false, agenda: {} }); apagaUsuario(v); anota(eu, a.empresa, a.id, a.nome, 'tirou'); return { ok: true, equipe: lista(a.empresa) }; },
    fmm_historico(u, { p_empresa = null }) { const eu = quem(u), c = p_empresa || eu.empresa; veEquipe(eu, c); return S.historico.filter(h => h.empresa === c).sort((a, b) => b.id - a.id).slice(0, 300).map(h => sem(h, ['id', 'empresa'])); },
    fmm_empresas(u) {
      const eu = quem(u); if (!eu.geral) throw erro('geral'); const pf = x => S.equipe.filter(e => e.empresa === x.id);
      return { ok: true, hoje: hoje(), banco: 12e6, empresas: [...S.empresas].sort((a, b) => b.casa - a.casa || (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0)).map(x => { const l = pf(x), r = [...x.reg.values()].filter(y => !y.x), n = g => r.filter(y => y.g === g).length; return { ...fichaEmp(x), n: l.filter(e => e.ativo && !e.saiu).length, entraram: l.filter(e => e.ativo && e.pessoa).length, visto: l.map(e => e.visto).filter(Boolean).sort().at(-1) || null, gestores: l.filter(e => e.ativo && (e.gestao || e.geral)).map(e => ({ id: e.id, nome: e.nome, email: e.email || '', tem: !!e.pessoa, convite: e.pessoa ? null : e.codigo_ate })), uso: { clientes: n('clientes'), servicos: n('servicos'), laudos: n('laudos'), mudou: r.map(y => y.em).filter(Boolean).sort().at(-1) || null, bytes: JSON.stringify(r).length }, pagamentos: S.pagamentos.filter(p => p.empresa === x.id).sort((a, b) => (a.em === b.em ? b.n - a.n : a.em < b.em ? 1 : -1)).map(p => sem(p, ['empresa', 'n'])) }; }) };
    },
    fmm_empresa(u, { p_id = null, p_dados: p }) {
      const eu = quem(u); if (!eu.geral) throw erro('geral'); if (!p || typeof p !== 'object') throw erro('pedido'); const a = p_id ? cuida(eu, p_id) : empresaNova(), x = { ...a }; if ('nome' in p) x.nome = corta(String(p.nome ?? '').trim(), 120); if (!x.nome) throw erro('nome');
      if ('doc' in p) { const d = limpaDoc(p.doc); if (d && !DOC.test(d)) throw erro('doc'); x.doc = d || null; x.docv = docVisto(d); } if ('email' in p) { x.email = String(p.email ?? '').trim().toLowerCase() || null; if (x.email && !MAIL.test(x.email)) throw erro('email'); } if ('telefone' in p) x.telefone = corta(p.telefone, 40); if ('obs' in p) x.obs = corta(p.obs, 2000);
      if (!x.casa) { if ('ativo' in p) x.ativo = !!p.ativo; if ('ate' in p) x.ate = p.ate || null; if ('plano' in p) x.plano = corta(p.plano, 40); if ('pessoas' in p) { x.pessoas = p.pessoas === '' || p.pessoas === null ? null : Number(p.pessoas); if (x.pessoas !== null && !(x.pessoas >= 1)) throw erro('pedido'); } if ('funcoes' in p) x.funcoes = Array.isArray(p.funcoes) ? [...new Set(p.funcoes)].sort() : null; }
      let r = null, cod = ''; if (!p_id) { if (!p.gestor || typeof p.gestor !== 'object') throw erro('login'); r = loginDe(pessoaNova(x.id), p.gestor); cod = sorteia(); Object.assign(r, { gestao: true, tudo: true, codigo: cod, codigo_ate: iso(7) }); }
      const d = sem(difere(fichaEmp(a), fichaEmp(x)), ['obs']); if (p_id) { Object.assign(a, x); if (Object.keys(d).length) anota(eu, x.id, '', x.nome, d.ativo && !x.ativo ? 'suspendeu' : d.ativo && x.ativo ? 'reativou' : Object.keys(d).every(k => ['ate', 'plano'].includes(k)) ? 'renovou' : 'mudou', d); }
      else { S.empresas.push(x); anota(eu, x.id, '', x.nome, 'criou', sem(fichaEmp(x), ['id', 'obs', 'criada', 'casa', 'ativo'])); S.equipe.push(r); anota(eu, x.id, r.id, r.nome, 'incluiu', { gestao: true }); } return { ok: true, id: x.id, ...(cod ? { codigo: cod, pessoa: r.id } : {}) };
    },
    fmm_empresa_apagar(u, { p_id, p_nome }) { const eu = quem(u); if (!eu.geral) throw erro('geral'); const x = cuida(eu, p_id); if (x.casa || x.ativo || String(p_nome ?? '').trim().toLowerCase() !== x.nome.trim().toLowerCase()) throw erro('apagar'); S.equipe.filter(e => e.empresa === x.id).forEach(e => apagaUsuario(e.pessoa)); S.equipe = S.equipe.filter(e => e.empresa !== x.id); S.pagamentos = S.pagamentos.filter(p => p.empresa !== x.id); S.historico = S.historico.filter(h => h.empresa !== x.id); S.empresas = S.empresas.filter(y => y.id !== x.id); anota(eu, eu.empresa, '', x.nome, 'apagou'); return { ok: true }; },
    fmm_pagamento(u, { p_empresa, p_dados: p }) { const eu = quem(u); if (!eu.geral) throw erro('geral'); const x = cuida(eu, p_empresa); if (x.casa) throw erro('pedido'); if ('tira' in p) { S.pagamentos = S.pagamentos.filter(y => !(y.empresa === x.id && y.id === p.tira)); return { ok: true }; } const n = p.ate || null; S.pagamentos.push({ id: novoId('g'), n: S.n, empresa: x.id, em: p.em || hoje(), valor: Number(p.valor) || 0, forma: corta(p.forma, 40), ate: n, obs: corta(p.obs, 500), quem: eu.nome }); if (n) { const era = x.ate; x.ate = n; if ('plano' in p) x.plano = corta(p.plano, 40); anota(eu, x.id, '', x.nome, 'renovou', { ate: [era, n] }); } return { ok: true }; },

    fmm_novidades(u, { p_desde = 0, p_marca = '', p_max = 300 }) {
      const e = quem(u), c = emp(e.empresa), vis = e.tudo ? null : new Set(visiveis(e)), marca = vis ? `m${sopa([...vis].sort().join())}` : '', lim = Math.max(1, Math.min(p_max ?? 300, 600)), l = [...c.reg.values()].filter(x => x.v > (p_desde ?? 0) && deixa(e.funcoes, x.g, x.i, x.d) && (!vis || x.x || ['empresa', 'imagens'].includes(x.g) || vis.has(`${x.g}/${x.i}`))).sort((a, b) => a.v - b.v).slice(0, lim), mais = l.length >= lim, eu = S.equipe.find(y => y.id === e.id); if (!eu.visto || agora() - Date.parse(eu.visto) > 6e5) eu.visto = iso();
      return { ok: true, versao: S.versao, agora: iso(), hoje: hoje(), vez: mais ? l.at(-1).v : c.vez, mais, eu: ficha(e), marca, itens: l.map(x => ({ g: x.g, i: x.i, v: x.v, q: x.mudou, ...(x.x ? { x: true } : x.g === 'imagens' ? {} : { d: mostrar(e, x.g, x.d) }) })), ...(vis && marca !== p_marca ? { ids: [...vis], usados: Object.fromEntries(['servicos', 'laudos'].map(g => [g, [...new Set([...c.reg.values()].filter(x => x.g === g && !x.x && x.d.numero).map(x => x.d.numero))]])) } : {}) };
    },
    fmm_buscar(u, { p_ids }) { const e = quem(u), vis = e.tudo ? null : new Set(visiveis(e)); return [...emp(e.empresa).reg.values()].filter(x => !x.x && p_ids.slice(0, 300).includes(`${x.g}/${x.i}`) && deixa(e.funcoes, x.g, x.i, x.d) && (!vis || ['empresa', 'imagens'].includes(x.g) || vis.has(`${x.g}/${x.i}`))).sort((a, b) => a.v - b.v).map(x => ({ g: x.g, i: x.i, v: x.v, q: x.mudou, d: mostrar(e, x.g, x.d) })); },
    fmm_guardar(u, { p_itens, p_aparelho = '' }) {
      const e = quem(u), c = emp(e.empresa), vis = e.tudo ? null : new Set(visiveis(e)), dono = e.funcoes.includes('empresa'), feito = [], mudou = [], negado = []; if (!Array.isArray(p_itens) || p_itens.length > 600) throw erro('pedido');
      for (const it of p_itens) {
        const { g, i, v = 0, x = false } = it, k = `${g}/${i}`, r = c.reg.get(k); let d = it.d; if (!GAV.includes(g) || !i || i.length > 200 || (!x && (d === undefined || d === null))) { negado.push({ g, i, m: 'pedido' }); continue; }
        const pode = deixa(e.funcoes, g, i, x ? null : d) && (!r || r.x || deixa(e.funcoes, g, i, r.d)) && (g === 'empresa' ? e.gestao || (dono && !SO_GESTAO.includes(i)) : g === 'imagens' ? e.gestao || dono : e.tudo || !r || r.x || r.criou === e.id || vis.has(k)); if (!pode) { negado.push({ g, i, m: 'acesso' }); continue; }
        if (!r && x) { feito.push({ g, i, v: 0 }); continue; } if (r && x && r.x) { feito.push({ g, i, v: r.v }); continue; } if (r && !x && g === 'servicos' && !cruza(e.funcoes, DINHEIRO)) d = comValor(d, r.d || {}); if (r && !x && !r.x && mesmo(r.d, d)) { feito.push({ g, i, v: r.v }); continue; }
        if (r && r.v !== v) { mudou.push({ g, i, v: r.v, q: r.mudou, ...(r.x ? { x: true } : g === 'imagens' ? {} : { d: mostrar(e, g, r.d) }) }); continue; }
        c.vez++; c.reg.set(k, { g, i, v: c.vez, d: x ? r.d : copia(d), x, criou: r?.criou || e.id, mudou: e.id, aparelho: corta(p_aparelho, 60), em: iso() }); feito.push({ g, i, v: c.vez });
      } return { ok: true, feito, mudou, negado };
    },
    fmm_lixo(u) { const e = quem(u); if (!e.gestao) throw erro('gestao'); return [...emp(e.empresa).reg.values()].filter(x => x.x && x.d && GAV.slice(0, 6).includes(x.g) && deixa(e.funcoes, x.g, x.i, x.d)).map(x => ({ g: x.g, i: x.i, v: x.v, q: x.mudou, em: x.em || iso(), d: x.d })); },
    fmm_minha(u, { p_dados }) { const e = quem(u); S.equipe.find(y => y.id === e.id).agenda = copia(p_dados); return { ok: true }; },
    fmm_google_chaves(u, { p_id, p_segredo }) { const e = quem(u); if (!e.gestao) throw erro('gestao'); emp(e.empresa).chaves = String(p_id ?? '').trim() ? { id: String(p_id).trim(), segredo: String(p_segredo ?? '').trim() } : {}; return { ok: true, agenda: chaves(e.empresa)?.id || '' }; },
    fmm_google_codigo(u, { p_codigo, p_volta }) { const e = quem(u); if (!(String(p_codigo ?? '').length >= 10) || !(String(p_volta ?? '').length >= 10)) throw erro('pedido'); const n = google(e.empresa), c = S.codigos[p_codigo]; delete S.codigos[p_codigo]; if (n) return n; if (!c) return { ok: false, motivo: 'vencida', msg: 'Bad Request' }; if (c.volta !== p_volta) return { ok: false, motivo: 'volta', msg: 'redirect_uri_mismatch' }; const a = `agenda-${++S.n}`; S.deQuem[a] = c.email; return { ok: true, a, s: 3600, r: c.semRenova ? '' : `renova-boa:${c.email}`, e: '' }; },
    fmm_google(u, { p_renova }) { const e = quem(u); if (!(String(p_renova ?? '').length >= 10)) throw erro('pedido'); const n = google(e.empresa), m = String(p_renova).match(/^renova-boa:(.+)$/); if (n) return n; if (!m || S.revogadas?.includes(m[1])) return { ok: false, motivo: 'vencida', msg: 'Token has been expired or revoked.' }; const a = `agenda-${++S.n}`; S.deQuem[a] = m[1]; return { ok: true, a, s: 3600, r: '', e: '' }; },
  };

  // ---------- a entrada do Supabase e o caminho até as funções ----------
  const R = (st, j) => new Response(j === undefined ? null : JSON.stringify(j), { status: st }), passe = (uid, ses = `s${++S.n}`) => { const a = `passe-${++S.n}`, r = `renova-${S.n}`; S.passes[a] = { uid, ses }; S.renova[r] = { uid, ses }; return { access_token: a, refresh_token: r, expires_in: 3600, token_type: 'bearer', user: { id: uid } }; };
  const ANON = ['fmm_versao', 'fmm_porta', 'fmm_codigo'];
  async function responde(u, corpo, cab, met) {
    if (cab.apikey !== CHAVE) return R(401, { message: 'Invalid API key' }); const tk = String(cab.Authorization || '').slice(7), dono = tk ? S.passes[tk] : null;
    if (u.pathname === '/auth/v1/settings') return R(200, { external: { google: false, email: S.auth.email }, disable_signup: !S.auth.novos, mailer_autoconfirm: S.auth.direto });
    if (u.pathname === '/auth/v1/signup') {
      if (!S.auth.novos) return R(422, { error_code: 'signup_disabled', msg: 'Signups not allowed for this instance' }); if (!S.auth.email) return R(422, { error_code: 'email_provider_disabled', msg: 'Email signups are disabled' }); if (String(corpo.password).length < 6) return R(422, { error_code: 'weak_password', msg: 'Password should be at least 6 characters.' });
      if (S.usuarios.some(y => y.email === corpo.email)) return R(422, { error_code: 'user_already_exists', msg: 'User already registered' }); if (!S.auth.direto) return R(400, { error_code: 'email_address_invalid', msg: `Email address "${corpo.email}" is invalid` });
      const e = S.equipe.find(y => y.porta === corpo.email), c = limpaDoc(corpo.data?.codigo); if (!e || e.pessoa || !e.ativo || e.saiu || !e.codigo || e.codigo_ate < iso() || e.trava > agora() || !vale(e, c, await cifrar(c))) return R(500, { code: 500, error_code: 'unexpected_failure', msg: 'Database error saving new user' }); return R(200, passe(criarSenha(e, corpo.password)));
    }
    if (u.pathname === '/auth/v1/token') {
      if (u.searchParams.get('grant_type') === 'password') { if (!S.auth.email) return R(422, { error_code: 'email_provider_disabled', msg: 'Email logins are disabled' }); const y = S.usuarios.find(z => z.email === corpo.email); return y && y.senha === corpo.password ? R(200, passe(y.id)) : R(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' }); }
      const p = S.renova[corpo.refresh_token]; delete S.renova[corpo.refresh_token]; return p ? R(200, passe(p.uid, p.ses)) : R(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' });
    }
    if (u.pathname === '/auth/v1/user' && met === 'PUT') { const y = S.usuarios.find(z => z.id === dono?.uid); if (!y) return R(401, { error_code: 'bad_jwt', msg: 'invalid JWT' }); if (y.senha === corpo.password) return R(422, { error_code: 'same_password', msg: 'New password should be different from the old password.' }); y.senha = corpo.password; for (const k of Object.keys(S.renova)) if (S.renova[k].uid === y.id && S.renova[k].ses !== dono.ses) delete S.renova[k]; return R(200, { id: y.id }); }
    if (u.pathname === '/auth/v1/logout') { for (const k of Object.keys(S.renova)) if (S.renova[k].ses === dono?.ses) delete S.renova[k]; return R(204); }
    const m = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m || !F[m[1]] || S.semBanco || X.semBanco) return R(404, { code: 'PGRST202', message: `Could not find the function public.${m?.[1]} in the schema cache` });
    if (tk && !dono) return R(401, { code: 'PGRST303', message: 'JWT expired' }); if (!dono && !ANON.includes(m[1])) return R(401, { code: '42501', message: `permission denied for function ${m[1]}` });
    if (m[1] === 'fmm_codigo') corpo.h = await cifrar(limpaDoc(corpo.p_codigo)); try { return R(200, copia(F[m[1]](dono, corpo)) ?? null); } catch (e) { if (!e.fmm) throw e; return R(400, { code: 'P0001', message: e.message }); }
  }
  let vez = Promise.resolve();   // um pedido de cada vez, como as travas do banco
  const naVez = f => { const p = vez.then(f, f); vez = p.catch(() => {}); return p; };
  X.fetch = async (url, op = {}) => {
    const u = new URL(url), corpo = op.body ? JSON.parse(op.body) : {}, nome = u.pathname.split('/').at(-1); X.pedidos.push([nome + u.search, corpo]); X.bytes += (op.body || '').length; if (X.falhar) { const f = X.falhar(nome, corpo, X.pedidos.length); if (f) { if (f === 'rede') throw new TypeError('Failed to fetch'); return R(...f); } } if (X.antes) await X.antes(nome, corpo);
    return naVez(async () => { le(); const r = await responde(u, corpo, op.headers || {}, op.method || 'GET'); poe(); return r; });
  };

  // ---------- o que as provas usam ----------
  // o texto que o app montou, "rodado" aqui: o que cadastra a empresa da casa e as pessoas da gestão geral, ou só o que atualiza as funções
  X.rodar = texto => {
    const t = s => (s === undefined || s === 'null' ? '' : s.slice(1, -1).replace(/''/g, "'")), T = "('(?:[^']|'')*')", v = texto.match(/create or replace function public\.fmm_versao\(\)[\s\S]*?"versao": (\d+)/); if (!v || !/notify pgrst/.test(texto)) throw new Error('não é o texto do banco'); le(); S.semBanco = false; S.versao = +v[1];
    const m = texto.match(new RegExp(`set casa = true, ativo = true, ate = null, funcoes = null, pessoas = null, nome = ${T}, doc = (?:null|privado\\.marca\\(privado\\.limpa_doc\\(${T}\\)\\)), docv = privado\\.doc_visto\\(privado\\.limpa_doc\\(${T}\\)\\), email = nullif\\(lower\\(btrim\\(${T}\\)\\), ''\\), telefone = ${T} `)), ids = [];
    if (m) {
      let c = S.empresas.find(x => x.casa) || S.empresas[0]; if (!c) { c = empresaNova(); S.empresas.push(c); } const d = limpaDoc(t(m[2])); Object.assign(c, { casa: true, ativo: true, ate: null, funcoes: null, pessoas: null, nome: t(m[1]), doc: d || null, docv: docVisto(limpaDoc(t(m[3]))), email: t(m[4]).trim().toLowerCase() || null, telefone: t(m[5]) });
      for (const p of texto.matchAll(new RegExp(`ids := ids \\|\\| privado\\.primeira\\(c, ${T}, ${T}, ${T}, ${T}\\);`, 'g'))) {
        const [nome, doc, email, cod] = p.slice(1).map(t), dc = limpaDoc(doc), ml = email.trim().toLowerCase() || null; let r = S.equipe.find(e => e.empresa === c.id && dc && e.doc === dc) || S.equipe.find(e => e.empresa === c.id && ml && e.email === ml); if (!r) { r = pessoaNova(c.id); S.equipe.push(r); }
        if (!r.pessoa) Object.assign(r, { nome, doc: dc || r.doc, docv: dc ? docVisto(dc) : r.docv, email: ml || r.email, codigo: cod, codigo_ate: iso(7), erros: 0, trava: null, texto: true }); Object.assign(r, { geral: true, gestao: true, tudo: true, ativo: true, ate: null }); ids.push(r.id);
      }
      S.equipe = S.equipe.filter(e => !(e.empresa === c.id && e.texto && !e.pessoa && !e.entrou && !ids.includes(e.id)));
    } poe(); return ids.length;
  };
  // muda o estado direto, como faria outra pessoa em outro aparelho
  X.mudar = f => { le(); const r = f(S, { emp, pessoaNova, empresaNova, criarSenha, iso, hoje, lista }); poe(); return r; };
  X.casa = () => S.empresas.find(x => x.casa); X.dado = k => X.casa().reg.get(k); X.de = q => { le(); return S.equipe.find(e => e.email === q || e.id === q || (limpaDoc(q) && e.doc === limpaDoc(q))); };
  Object.defineProperties(X, { S: { get: () => { le(); return S; } }, reg: { get: () => X.casa().reg }, vez: { get: () => X.casa().vez, set: v => { X.casa().vez = v; } }, chaves: { get: () => X.casa().chaves, set: v => { X.casa().chaves = v; } } });
  X.vencerPasses = () => X.mudar(s => { s.passes = {}; }); X.encerrar = () => X.mudar(s => { s.renova = {}; });
  // cria ou muda uma pessoa da casa, já com a senha das provas. valores: atalho para as funções de dinheiro
  X.pessoa = (email, { valores, tem = true, ...o } = {}) => X.mudar(s => { let e = s.equipe.find(y => y.email === email); if (!e) { e = pessoaNova(o.empresa || X.casa().id, { email, nome: email.split('@')[0] }); s.equipe.push(e); } if (valores !== undefined || (!e.funcoes.length && !o.funcoes)) e.funcoes = valores ? [...TODAS] : [...SEM_VALOR]; Object.assign(e, o); if (tem && !e.pessoa) criarSenha(e, SENHAP); return e; });
  // a pessoa autoriza na tela do Google: ele devolve um código, que vale uma vez e só com o mesmo endereço de volta
  X.autorizar = (url, p) => X.mudar(s => { const q = new URL(url).searchParams, c = `4/0codigo-de-prova-${++s.n}`; s.codigos[c] = { ...p, volta: q.get('redirect_uri') }; return `?${new URLSearchParams({ state: q.get('state'), code: c, scope: q.get('scope') })}`; });
  le(); if (!vazio && !S.empresas.length) { const c = empresaNova({ casa: true, nome: 'Empresa de Prova', doc: '11222333000181', docv: '11.222.333/0001-81', email: 'contato@exemplo.com', telefone: '13 99999-0000' }); S.empresas.push(c); const e = pessoaNova(c.id, { nome: 'Ana Prado', email: gestora, geral: true, gestao: true, tudo: true, eng: '' }); S.equipe.push(e); criarSenha(e, SENHAP); poe(); }
  return X;
}
