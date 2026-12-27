// Um servidor de mentira para as provas da conta online: as mesmas regras do texto do banco (js/sqlonline.js), na memória, no lugar da internet.
// O texto verdadeiro é provado à parte, num Postgres; aqui está a mesma lógica, para simular vários aparelhos.
import { SO_GESTAO, DO_DINHEIRO, VALORES, VERSAO_SQL } from '../js/sqlonline.js';
const copia = x => JSON.parse(JSON.stringify(x)), ordem = x => (Array.isArray(x) ? x.map(ordem) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, ordem(x[k])])) : x), mesmo = (a, b) => JSON.stringify(ordem(a)) === JSON.stringify(ordem(b));
export const URLF = 'https://provaprovaprovaprova.supabase.co', CHAVE = 'sb_publishable_provaprovaprova';
const GAV = ['clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas', 'empresa', 'imagens', 'laudos'];
export function servidor({ gestora = 'gestora@exemplo.com' } = {}) {
  const X = { vez: 0, equipe: new Map(), reg: new Map(), chaves: {}, passes: new Map(), renova: new Map(), codigos: new Map(), pedidos: [], n: 0, falhar: null, antes: null, agenda: [], bytes: 0, deQuem: new Map(), entrada: { google: true, email: false, novos: true } };   // deQuem: de que e-mail é cada passe da agenda. entrada: o que está ligado no projeto
  X.equipe.set(gestora, { email: gestora, nome: 'Gestora', gestao: true, tudo: true, valores: true, ativo: true, eng: '', pessoa: '', agenda: {} });
  const erro = m => Object.assign(new Error(m), { fmm: true }), ficha = e => ({ email: e.email, nome: e.nome, gestao: e.gestao, tudo: e.tudo || e.gestao, valores: e.valores || e.gestao, ativo: e.ativo, eng: e.eng, entrou: e.entrou || null, visto: null });
  const quem = u => { if (!u) throw erro('fmm:entrar'); const e = [...X.equipe.values()].find(y => y.pessoa === u.uid); if (!e) throw erro('fmm:fora'); if (!e.ativo) throw erro('fmm:retirado'); return { ...e, tudo: e.tudo || e.gestao, valores: e.valores || e.gestao }; };
  const cobre = t => t.replace(/R\$[\s\u00a0]*[0-9.]+(,[0-9]+)?/g, 'R$ •••'), semValor = d => { const o = copia(d); VALORES.forEach(k => delete o[k]); if (Array.isArray(d.hist)) o.hist = d.hist.map(h => ('obs' in h ? { ...h, obs: cobre(h.obs) } : h)); return { ...o, semValor: true }; };
  const comValor = (n, v) => { const o = copia(n); VALORES.forEach(k => { delete o[k]; if (k in v) o[k] = v[k]; }); delete o.semValor; if (Array.isArray(v.hist) && Array.isArray(n.hist)) o.hist = [...v.hist, ...n.hist.slice(v.hist.length)]; return o; }, mostrar = (e, g, d) => (e.valores || g !== 'servicos' ? d : semValor(d));
  const visiveis = e => {
    const r = [...X.reg.values()].filter(x => !x.x && !['empresa', 'imagens'].includes(x.g)), meus = r.filter(x => x.criou === e.email || (e.eng && [x.d.resp, x.d.quem].includes(e.eng))), serv = new Set(meus.flatMap(m => (m.g === 'servicos' ? [m.i] : m.d.servicoId ? [m.d.servicoId] : []))), cli = new Set([...meus.filter(m => m.g === 'clientes').map(m => m.i), ...meus.map(m => m.d.clienteId).filter(Boolean), ...r.filter(x => x.g === 'servicos' && serv.has(x.i)).map(x => x.d.clienteId)]);
    return r.filter(x => (e.valores || x.g !== 'lancamentos') && (x.g === 'clientes' ? cli.has(x.i) : x.g === 'servicos' ? serv.has(x.i) : serv.has(x.d.servicoId) || meus.includes(x))).map(x => `${x.g}/${x.i}`);
  };
  const fin = (e, x) => e.valores || (x.g !== 'lancamentos' && !(x.g === 'empresa' && DO_DINHEIRO.includes(x.i))), F = {
    fmm_versao: () => ({ ok: true, versao: VERSAO_SQL }),
    fmm_eu(u, { p_nome = '' }) {
      if (!u) return { ok: false, motivo: 'entrar' }; let e = [...X.equipe.values()].find(y => y.pessoa === u.uid); if (!e) { if (u.met !== 'oauth') return { ok: false, motivo: 'google', email: u.email }; e = X.equipe.get(u.email); if (!e || e.pessoa) return { ok: false, motivo: 'fora', email: u.email }; e.pessoa = u.uid; e.entrou = new Date().toISOString(); e.nome ||= p_nome; }
      if (!e.ativo) return { ok: false, motivo: 'retirado', email: e.email }; return { ok: true, versao: VERSAO_SQL, eu: ficha(e), minha: e.agenda, empresa: { id: 'emp', nome: 'Empresa de prova', agenda: !!X.chaves.id }, equipe: e.gestao ? [...X.equipe.values()].map(ficha) : [] };
    },
    fmm_pessoa(u, { p_email, p_dados }) { const e = quem(u), m = String(p_email).trim().toLowerCase(); if (!e.gestao) throw erro('fmm:gestao'); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) throw erro('fmm:email'); const a = X.equipe.get(m), n = { pessoa: '', agenda: {}, ...(a || {}), email: m, nome: p_dados.nome || '', gestao: !!p_dados.gestao, tudo: !!p_dados.tudo, valores: !!p_dados.valores, ativo: p_dados.ativo !== false, eng: p_dados.eng || '' }; X.equipe.set(m, n); if (![...X.equipe.values()].some(y => y.gestao && y.ativo && y.pessoa)) { if (a) X.equipe.set(m, a); else X.equipe.delete(m); throw erro('fmm:ultima'); } return [...X.equipe.values()].map(ficha); },
    fmm_novidades(u, { p_desde = 0, p_marca = '', p_max = 300 }) {
      const e = quem(u), vis = e.tudo ? null : new Set(visiveis(e)), marca = vis ? [...vis].sort().join() || '-' : '', lim = Math.min(p_max, 600), l = [...X.reg.values()].filter(x => x.v > p_desde && fin(e, x) && (!vis || x.x || ['empresa', 'imagens'].includes(x.g) || vis.has(`${x.g}/${x.i}`))).sort((a, b) => a.v - b.v).slice(0, lim), mais = l.length >= lim;
      return { ok: true, versao: VERSAO_SQL, vez: mais ? l.at(-1).v : X.vez, mais, eu: ficha(e), marca, itens: l.map(x => ({ g: x.g, i: x.i, v: x.v, q: x.mudou, ...(x.x ? { x: true } : x.g === 'imagens' ? {} : { d: mostrar(e, x.g, x.d) }) })), ...(vis && marca !== p_marca ? { ids: [...vis], usados: Object.fromEntries(['servicos', 'laudos'].map(g => [g, [...new Set([...X.reg.values()].filter(x => x.g === g && !x.x && x.d.numero).map(x => x.d.numero))]])) } : {}) };
    },
    fmm_buscar(u, { p_ids }) { const e = quem(u), vis = e.tudo ? null : new Set(visiveis(e)); return [...X.reg.values()].filter(x => !x.x && p_ids.includes(`${x.g}/${x.i}`) && fin(e, x) && (!vis || ['empresa', 'imagens'].includes(x.g) || vis.has(`${x.g}/${x.i}`))).map(x => ({ g: x.g, i: x.i, v: x.v, q: x.mudou, d: mostrar(e, x.g, x.d) })); },
    fmm_guardar(u, { p_itens, p_aparelho = '' }) {
      const e = quem(u), vis = e.tudo ? null : new Set(visiveis(e)), feito = [], mudou = [], negado = []; if (!Array.isArray(p_itens) || p_itens.length > 600) throw erro('fmm:pedido');
      for (const it of p_itens) {
        const { g, i, v = 0, x = false } = it, k = `${g}/${i}`, r = X.reg.get(k); let d = it.d; if (!GAV.includes(g) || !i || (!x && (d === undefined || d === null))) { negado.push({ g, i, m: 'pedido' }); continue; }
        const pode = g === 'empresa' ? e.gestao || (e.tudo && !SO_GESTAO.includes(i)) : g === 'imagens' ? e.tudo : g === 'lancamentos' && !e.valores ? false : e.tudo || !r || r.x || r.criou === e.email || vis.has(k); if (!pode) { negado.push({ g, i, m: 'acesso' }); continue; }
        if (!r && x) { feito.push({ g, i, v: 0 }); continue; } if (r && x && r.x) { feito.push({ g, i, v: r.v }); continue; } if (r && !x && g === 'servicos' && !e.valores) d = comValor(d, r.d || {}); if (r && !x && !r.x && mesmo(r.d, d)) { feito.push({ g, i, v: r.v }); continue; }
        if (r && r.v !== v) { mudou.push({ g, i, v: r.v, q: r.mudou, ...(r.x ? { x: true } : g === 'imagens' ? {} : { d: mostrar(e, g, r.d) }) }); continue; }
        X.vez++; X.reg.set(k, { g, i, v: X.vez, d: x ? r.d : copia(d), x, criou: r?.criou || e.email, mudou: e.email, aparelho: p_aparelho }); feito.push({ g, i, v: X.vez });
      } return { ok: true, feito, mudou, negado };
    },
    fmm_lixo(u) { const e = quem(u); if (!e.gestao) throw erro('fmm:gestao'); return [...X.reg.values()].filter(x => x.x && x.d && GAV.slice(0, 6).includes(x.g)).map(x => ({ g: x.g, i: x.i, v: x.v, q: x.mudou, em: new Date().toISOString(), d: x.d })); },
    fmm_minha(u, { p_dados }) { X.equipe.get(quem(u).email).agenda = p_dados; return { ok: true }; },
    fmm_google_chaves(u, { p_id, p_segredo }) { if (!quem(u).gestao) throw erro('fmm:gestao'); X.chaves = p_id ? { id: p_id, segredo: p_segredo } : {}; return { ok: true }; },
    fmm_google(u, { p_renova }) { quem(u); if (!X.chaves.id) return { ok: false, motivo: 'chaves' }; if (p_renova !== 'renova-boa') return { ok: false, motivo: 'vencida', msg: 'Token has been expired or revoked.' }; const a = `agenda-${++X.n}`; X.deQuem.set(a, quem(u).email); return { ok: true, a, s: 3600 }; },
  };
  const R = (st, j) => new Response(j === undefined ? null : JSON.stringify(j), { status: st }), passe = p => { const a = `passe-${++X.n}`, r = `renova-${X.n}`; X.passes.set(a, p); X.renova.set(r, p); return { access_token: a, refresh_token: r, expires_in: 3600, token_type: 'bearer', user: { id: p.uid, email: p.email, user_metadata: { full_name: p.nome || '' } } }; };
  // a pessoa autoriza na tela do Google: o servidor devolve um código, que só vale com a palavra guardada no aparelho
  X.autorizar = (url, p) => { const q = new URL(url).searchParams, c = `codigo-${++X.n}`; X.codigos.set(c, { ...p, met: p.met || 'oauth', uid: p.uid || `u-${p.email}`, desafio: q.get('code_challenge') }); return `?code=${c}`; };
  X.fetch = async (url, op = {}) => {
    const u = new URL(url), corpo = op.body ? JSON.parse(op.body) : {}, cab = op.headers || {}, nome = u.pathname.split('/').at(-1); X.pedidos.push([nome + u.search, corpo]); X.bytes += (op.body || '').length; if (X.falhar) { const f = X.falhar(nome, corpo, X.pedidos.length); if (f) { if (f === 'rede') throw new TypeError('Failed to fetch'); return R(...f); } } if (X.antes) await X.antes(nome, corpo);
    if (cab.apikey !== CHAVE) return R(401, { message: 'Invalid API key' });
    if (u.pathname === '/auth/v1/token') {
      if (u.searchParams.get('grant_type') === 'pkce') { const c = X.codigos.get(corpo.auth_code); X.codigos.delete(corpo.auth_code); const h = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(corpo.code_verifier || ''))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); if (!c || c.desafio !== h) return R(400, { error_code: 'bad_code_verifier', msg: 'code challenge does not match' }); const a = `agenda-${++X.n}`; X.deQuem.set(a, c.email); return R(200, { ...passe(c), provider_token: a, provider_refresh_token: c.semRenova ? undefined : 'renova-boa' }); }
      const p = X.renova.get(corpo.refresh_token); X.renova.delete(corpo.refresh_token); return p ? R(200, passe(p)) : R(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
    }
    if (u.pathname === '/auth/v1/settings') return (op.method || 'GET') === 'GET' ? R(200, { external: { google: X.entrada.google, email: X.entrada.email }, disable_signup: !X.entrada.novos, mailer_autoconfirm: false }) : R(405, { msg: 'Method Not Allowed' });
    if (u.pathname === '/auth/v1/logout') { X.passes.delete(String(cab.Authorization).slice(7)); return R(204); }
    const m = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m || !F[m[1]] || X.semBanco) return R(404, { code: 'PGRST202', message: `Could not find the function public.${m?.[1]} in the schema cache` });
    const a = String(cab.Authorization || '').slice(7), p = a ? X.passes.get(a) : null; if (a && !p) return R(401, { code: 'PGRST303', message: 'JWT expired' }); if (!p && m[1] !== 'fmm_versao') return R(401, { code: '42501', message: `permission denied for function ${m[1]}` });
    try { return R(200, copia(F[m[1]](p, corpo))); } catch (e) { if (!e.fmm) throw e; return R(400, { code: 'P0001', message: e.message }); }
  };
  X.vencerPasses = () => X.passes.clear(); X.pessoa = (email, o) => X.equipe.set(email, { pessoa: '', agenda: {}, nome: email.split('@')[0], gestao: false, tudo: false, valores: false, ativo: true, eng: '', ...(X.equipe.get(email) || {}), ...o, email }); X.dado = k => X.reg.get(k);
  return X;
}
