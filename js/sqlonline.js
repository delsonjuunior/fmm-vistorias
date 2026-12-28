// O texto que a gestão geral cola uma vez no SQL Editor do Supabase. Cria as gavetas da conta online e as funções que o app chama.
// As tabelas ficam num esquema fechado ("privado"): ninguém lê nem grava nelas direto. Tudo passa pelas funções fmm_*, que conferem quem é a pessoa, até quando ela entra e o que pode ver.
// Um banco só atende várias empresas: a da casa (dona do app) e as clientes. Cada uma só enxerga o que é dela.
// Rodar de novo atualiza as funções, não apaga nada e não muda a senha de ninguém. Ao mudar o texto, somar 1 a VERSAO_SQL.
import { TODAS, GAVETA_F, DINHEIRO } from './funcoes.js';

export const VERSAO_SQL = 2;
// dados da empresa que só quem é da gestão muda, e os que são da parte financeira
export const SO_GESTAO = ['nome', 'razao', 'cnpj', 'site', 'email', 'telefone', 'endereco', 'cidade', 'nota', 'pix', 'pixNome', 'banco', 'agencia', 'conta', 'linkTag', 'simples', 'meta', 'horasDia', 'linkAval', 'posApr', 'posArt', 'posAval', 'posVolta', 'apresentacao', 'resp', 'rtId', 'engenheiros', 'cadPref', 'cor', 'cor2', 'logoId', 'layoutPadrao', 'precos', 'propostas', 'revisao'];
export const DO_DINHEIRO = ['pix', 'pixNome', 'nota', 'banco', 'agencia', 'conta', 'linkTag', 'simples', 'meta', 'precos', 'propostas'];
// só para quem tem Caixa e decisões: dados da empresa e tipos de lançamento
export const DO_CAIXA = ['simples', 'meta'], LANC_CAIXA = ['saldo', 'mes', 'fixa', 'pulo'];
// o que some do serviço para quem não vê valores
export const VALORES = ['valor', 'calc', 'prop', 'enviado', 'txEmb', 'txEmbV', 'cond', 'revs', 'aceite'];   // aceite: a mensagem do cliente pode trazer o valor
const q = t => `'${String(t ?? '').replace(/'/g, "''")}'`, lista = l => `array[${l.map(q).join(', ')}]::text[]`;
const DOC = '^([0-9]{11}|[0-9A-Z]{12}[0-9]{2})$';   // CPF, ou CNPJ (os novos podem ter letras)

// empresa: { nome, doc, email, telefone } da dona do app. pessoas: [{ nome, doc, email, cod }] da gestão geral. cod: o código do convite, já cifrado no aparelho
// sem pessoas: o texto que só atualiza as funções de uma conta que já existe
export const textoSQL = ({ empresa = {}, pessoas = [] } = {}) => String.raw`-- FMM Engenharia: conta online (texto ${VERSAO_SQL})
-- Cole tudo no SQL Editor do Supabase e toque em Run. Pode rodar de novo: nada é apagado e nenhuma senha muda.
${pessoas.length ? '-- Este texto tem dados pessoais de quem cuida do aplicativo: não mande para ninguém.' : '-- Atualiza as funções. O cadastro das empresas e das pessoas continua como está.'}

create schema if not exists privado;
do $$ begin create extension if not exists http with schema extensions; exception when others then raise notice 'extensão http: %', sqlerrm; end $$;

-- no primeiro texto, a entrada era pelo Google. As pessoas passam para a lista nova (no fim) e criam a senha com um convite
do $$ declare f record; begin
  if to_regclass('privado.equipe') is not null and not exists (select 1 from pg_attribute a where a.attrelid = to_regclass('privado.equipe') and a.attname = 'porta' and not a.attisdropped) then
    for f in select o.oid::regprocedure::text s from pg_proc o join pg_namespace e on e.oid = o.pronamespace where e.nspname = 'privado' or (e.nspname = 'public' and o.proname like 'fmm\_%') loop execute format('drop function if exists %s cascade', f.s); end loop;
    alter table privado.equipe rename to equipe_v1;
  end if;
end $$;

-- ---------- gavetas ----------
create or replace function privado.nova_porta() returns text
language sql volatile set search_path = '' as $$ select md5(gen_random_uuid()::text || gen_random_uuid()::text) || '@acesso.invalid' $$;

create table if not exists privado.sal (um boolean primary key default true check (um), sal text not null);
insert into privado.sal (sal) values (md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text)) on conflict do nothing;

create table if not exists privado.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null default '',
  vez bigint not null default 0,
  chaves jsonb not null default '{}'::jsonb,
  criada timestamptz not null default now()
);
alter table privado.empresas
  add column if not exists doc text, add column if not exists docv text not null default '',
  add column if not exists email text, add column if not exists telefone text not null default '',
  add column if not exists casa boolean not null default false, add column if not exists ativo boolean not null default true,
  add column if not exists ate date, add column if not exists plano text not null default '',
  add column if not exists funcoes text[], add column if not exists pessoas int, add column if not exists obs text not null default '';

create table if not exists privado.equipe (
  id uuid primary key default gen_random_uuid(),
  empresa uuid not null references privado.empresas (id) on delete cascade,
  pessoa uuid unique references auth.users (id) on delete set null,
  porta text not null unique default privado.nova_porta(),
  nome text not null default '',
  email text unique,
  doc text unique,
  docv text not null default '',
  codigo text,
  codigo_ate timestamptz,
  erros int not null default 0,
  trava timestamptz,
  geral boolean not null default false,
  gestao boolean not null default false,
  tudo boolean not null default false,
  funcoes text[] not null default '{}'::text[],
  ativo boolean not null default true,
  ate date,
  eng text not null default '',
  agenda jsonb not null default '{}'::jsonb,
  texto boolean not null default false,
  entrou timestamptz,
  visto timestamptz,
  saiu timestamptz,
  criada timestamptz not null default now()
);
create index if not exists equipe_empresa on privado.equipe (empresa);

create table if not exists privado.registros (
  empresa uuid not null references privado.empresas (id) on delete cascade,
  gaveta text not null,
  id text not null,
  dados jsonb,
  apagado boolean not null default false,
  vez bigint not null,
  criou text not null default '',
  mudou text not null default '',
  aparelho text not null default '',
  em timestamptz not null default now(),
  primary key (empresa, gaveta, id)
);
create index if not exists registros_vez on privado.registros (empresa, vez);

create table if not exists privado.pagamentos (
  id uuid primary key default gen_random_uuid(),
  empresa uuid not null references privado.empresas (id) on delete cascade,
  em date not null,
  valor numeric(12, 2) not null default 0,
  forma text not null default '',
  ate date,
  obs text not null default '',
  quem text not null default '',
  criado timestamptz not null default now()
);
create table if not exists privado.historico (
  id bigint generated always as identity primary key,
  empresa uuid not null references privado.empresas (id) on delete cascade,
  em timestamptz not null default now(),
  quem text not null default '',
  alvo text not null default '',
  nome text not null default '',
  acao text not null,
  det jsonb not null default '{}'::jsonb
);
create index if not exists historico_empresa on privado.historico (empresa, id);

alter table privado.sal enable row level security;
alter table privado.empresas enable row level security;
alter table privado.equipe enable row level security;
alter table privado.registros enable row level security;
alter table privado.pagamentos enable row level security;
alter table privado.historico enable row level security;

-- ---------- peças ----------
create or replace function privado.hoje() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
-- o CPF não fica escrito: o banco guarda uma marca dele, que serve para conferir, e o pedaço do meio, que serve para a pessoa reconhecer
create or replace function privado.limpa_doc(t text) returns text
language sql immutable set search_path = '' as $$ select regexp_replace(upper(coalesce(t, '')), '[^0-9A-Z]', '', 'g') $$;
create or replace function privado.marca(t text) returns text
language sql stable set search_path = '' as $$ select encode(sha256(convert_to(s.sal || ':' || t, 'UTF8')), 'hex') from privado.sal s $$;
create or replace function privado.doc_visto(d text) returns text
language sql immutable set search_path = '' as $$
  select case when d ~ '^[0-9]{11}$' then '•••.' || substr(d, 4, 3) || '.' || substr(d, 7, 3) || '-••'
    when length(d) = 14 then substr(d, 1, 2) || '.' || substr(d, 3, 3) || '.' || substr(d, 6, 3) || '/' || substr(d, 9, 4) || '-' || substr(d, 13, 2) else '' end
$$;
-- o código do convite: oito letras e números, usado uma vez. O banco guarda só a cifra dele
create or replace function privado.sorteia() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(x.b, t.i) % 32, 1), '' order by t.n)
  from (select decode(md5(gen_random_uuid()::text || gen_random_uuid()::text), 'hex') b) x, unnest(array[0, 1, 2, 3, 4, 5, 6, 7]) with ordinality t (i, n)
$$;
create or replace function privado.cifra(c text) returns text
language sql immutable set search_path = '' as $$ select encode(sha256(convert_to('fmm:' || privado.limpa_doc(c), 'UTF8')), 'hex') $$;

-- o que vale de verdade: quem é da gestão tem tudo o que a empresa tem; os outros, o que foi liberado e a empresa tem. O prazo é o que vencer primeiro
create or replace function privado.valendo(r privado.equipe, x privado.empresas) returns privado.equipe
language plpgsql stable set search_path = '' as $$
begin
  r.gestao := r.gestao or r.geral; r.tudo := r.tudo or r.gestao;
  r.funcoes := case when r.gestao then coalesce(x.funcoes, ${lista(TODAS)}) else array(select f from unnest(r.funcoes) f where x.funcoes is null or f = any (x.funcoes) or f like 't-%') end;
  r.ate := least(r.ate, x.ate);
  return r;
end $$;
create or replace function privado.motivo(r privado.equipe, x privado.empresas) returns text
language sql stable set search_path = '' as $$ select case when not r.ativo or r.saiu is not null then 'retirado' when not x.ativo then 'suspensa' when r.ate < privado.hoje() then 'venceu' else '' end $$;
-- quem está pedindo. Sem login, sem acesso ou vencido: para aqui
create or replace function privado.quem() returns privado.equipe
language plpgsql stable set search_path = '' as $$
declare r privado.equipe; x privado.empresas; m text;
begin
  if auth.uid() is null then raise exception 'fmm:entrar'; end if;
  select * into r from privado.equipe e where e.pessoa = auth.uid(); if not found then raise exception 'fmm:entrar'; end if;
  select * into x from privado.empresas y where y.id = r.empresa;
  r := privado.valendo(r, x); m := privado.motivo(r, x); if m <> '' then raise exception 'fmm:%', m; end if;
  return r;
end $$;

create or replace function privado.ficha(e privado.equipe) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'nome', e.nome, 'email', coalesce(e.email, ''), 'docv', e.docv, 'geral', e.geral, 'gestao', e.gestao or e.geral, 'tudo', e.tudo or e.gestao or e.geral, 'funcoes', to_jsonb(e.funcoes),
    'ativo', e.ativo, 'ate', e.ate, 'eng', e.eng, 'tem', e.pessoa is not null, 'convite', case when e.pessoa is null then e.codigo_ate end, 'entrou', e.entrou, 'visto', e.visto, 'criada', e.criada, 'saiu', e.saiu)
$$;
create or replace function privado.ficha_empresa(x privado.empresas) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', x.id, 'nome', x.nome, 'docv', x.docv, 'email', coalesce(x.email, ''), 'telefone', x.telefone, 'casa', x.casa, 'ativo', x.ativo, 'ate', x.ate, 'plano', x.plano, 'funcoes', to_jsonb(x.funcoes), 'pessoas', x.pessoas, 'obs', x.obs, 'criada', x.criada)
$$;
create or replace function privado.lista_equipe(p_empresa uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(privado.ficha(e) order by e.geral desc, e.gestao desc, e.nome, e.criada), '[]'::jsonb) from privado.equipe e where e.empresa = p_empresa
$$;
-- o que mudou de uma ficha para a outra, para o histórico: { campo: [era, ficou] }
create or replace function privado.difere(a jsonb, b jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(x.k, jsonb_build_array(x.v, b->x.k)), '{}'::jsonb) from jsonb_each(a) x (k, v) where x.v is distinct from b->x.k and x.k not in ('id', 'tem', 'convite', 'entrou', 'visto', 'criada', 'saiu')
$$;
create or replace function privado.anota(eu privado.equipe, p_empresa uuid, p_alvo uuid, p_nome text, p_acao text, p_det jsonb default '{}'::jsonb) returns void
language sql volatile set search_path = '' as $$
  insert into privado.historico (empresa, quem, alvo, nome, acao, det) values (p_empresa, coalesce(eu.nome, '') || case when eu.empresa <> p_empresa then ' (gestão do aplicativo)' else '' end, coalesce(p_alvo::text, ''), coalesce(p_nome, ''), p_acao, coalesce(p_det, '{}'::jsonb))
$$;

-- ---------- o que cada função do app deixa ver ----------
create or replace function privado.deixa(f text[], g text, i text, d jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when g = 'imagens' then true
    when g = 'empresa' then case when i = any (${lista(DO_CAIXA)}) then f && ${lista(['caixa'])} when i = any (${lista(DO_DINHEIRO)}) then f && ${lista(DINHEIRO)} else true end
    when g = 'lancamentos' and d->>'tipo' = any (${lista(LANC_CAIXA)}) then f && ${lista(['caixa'])}
    when g = 'lancamentos' and d is not null and coalesce(d->>'servicoId', '') = '' then f && ${lista(['financeiro'])}
    else case g ${Object.entries(GAVETA_F).map(([g, l]) => `when ${q(g)} then f && ${lista(l)}`).join(' ')} else false end end
$$;
-- o serviço sem os valores, para quem não vê dinheiro. O histórico fica, com os números cobertos
create or replace function privado.sem_valor(d jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select (d - ${lista(VALORES)}) || '{"semValor": true}'::jsonb
    || case when jsonb_typeof(d->'hist') = 'array' then jsonb_build_object('hist', (
      select coalesce(jsonb_agg(case when h ? 'obs' then h || jsonb_build_object('obs', regexp_replace(h->>'obs', 'R\$[\s\u00a0]*[0-9.]+(,[0-9]+)?', 'R$ •••', 'g')) else h end order by n), '[]'::jsonb)
      from jsonb_array_elements(d->'hist') with ordinality t (h, n))) else '{}'::jsonb end
$$;
-- o caminho de volta: quem não vê os valores grava o resto, e os valores que estavam lá continuam
create or replace function privado.com_valor(novo jsonb, velho jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select (novo - ${lista(VALORES)} - 'semValor')
    || coalesce((select jsonb_object_agg(k, v) from jsonb_each(velho) x (k, v) where k = any (${lista(VALORES)})), '{}'::jsonb)
    || case when jsonb_typeof(velho->'hist') = 'array' and jsonb_typeof(novo->'hist') = 'array' then jsonb_build_object('hist', (velho->'hist') || coalesce((
      select jsonb_agg(h order by n) from jsonb_array_elements(novo->'hist') with ordinality t (h, n) where n > jsonb_array_length(velho->'hist')), '[]'::jsonb)) else '{}'::jsonb end
$$;
create or replace function privado.mostrar(e privado.equipe, g text, d jsonb) returns jsonb
language sql immutable set search_path = '' as $$ select case when g <> 'servicos' or e.funcoes && ${lista(DINHEIRO)} then d else privado.sem_valor(d) end $$;

-- o que vê quem não vê o trabalho de todos: o que criou, o que está no nome dela, e o serviço, o cliente e as tarefas ligados a isso
create or replace function privado.visiveis(e privado.equipe) returns setof text
language sql stable set search_path = '' as $$
  with r as materialized (
    select x.gaveta g, x.id i, x.dados d, x.criou c from privado.registros x
    where x.empresa = e.empresa and not x.apagado and x.gaveta not in ('empresa', 'imagens')
  ), meus as materialized (
    select * from r where r.c = e.id::text or (e.eng <> '' and (r.d->>'resp' = e.eng or r.d->>'quem' = e.eng))
  ), serv as materialized (
    select m.i from meus m where m.g = 'servicos'
    union select m.d->>'servicoId' from meus m where m.g <> 'servicos' and coalesce(m.d->>'servicoId', '') <> ''
  ), cli as materialized (
    select m.i from meus m where m.g = 'clientes'
    union select m.d->>'clienteId' from meus m where coalesce(m.d->>'clienteId', '') <> ''
    union select r.d->>'clienteId' from r where r.g = 'servicos' and r.i in (select s.i from serv s)
  )
  select r.g || '/' || r.i from r where privado.deixa(e.funcoes, r.g, r.i, r.d) and (
    (r.g = 'clientes' and r.i in (select c.i from cli c))
    or (r.g = 'servicos' and r.i in (select s.i from serv s))
    or (r.g not in ('clientes', 'servicos') and (r.d->>'servicoId' in (select s.i from serv s) or exists (select 1 from meus m where m.g = r.g and m.i = r.i))))
$$;

-- ---------- entrar ----------
create or replace function public.fmm_versao() returns jsonb
language sql stable set search_path = '' as $$ select '{"ok": true, "versao": ${VERSAO_SQL}}'::jsonb $$;

-- de quem é o e-mail, o CPF ou o CNPJ digitado. O da empresa vale quando só uma pessoa cuida dela; com mais de uma, cada uma entra com o seu
create or replace function privado.de_quem(p_quem text) returns text
language plpgsql stable set search_path = '' as $$
declare t text := lower(btrim(coalesce(p_quem, ''))); d text := privado.limpa_doc(p_quem); m text; r text; n int;
begin
  if t = '' or length(t) > 200 then return null; end if;
  if position('@' in t) > 0 then select e.id::text into r from privado.equipe e where e.email = t;
  elsif d ~ '${DOC}' then m := privado.marca(d); select e.id::text into r from privado.equipe e where e.doc = m; end if;
  if r is null then
    select min(e.id::text), count(*) into r, n from privado.empresas x join privado.equipe e on e.empresa = x.id and e.ativo and (e.gestao or e.geral) where x.email = t or x.doc = m;
    if n > 1 then r := 'varios'; end if;
  end if;
  return r;
end $$;
-- o endereço interno com que o Supabase guarda a senha da pessoa. Para quem não existe, a resposta tem a mesma cara: ninguém descobre por aqui quem tem login
create or replace function public.fmm_porta(p_quem text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r text := privado.de_quem(p_quem);
begin
  if r = 'varios' then return '{"ok": true, "varios": true}'::jsonb; end if;
  return jsonb_build_object('ok', true, 'porta', coalesce((select e.porta from privado.equipe e where e.id::text = r), left(privado.marca('porta:' || lower(btrim(coalesce(p_quem, '')))), 32) || '@acesso.invalid'));
end $$;
-- primeiro acesso: confere o convite antes de a pessoa criar a senha. Cinco códigos errados fazem esperar dez minutos
create or replace function public.fmm_codigo(p_quem text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i text := privado.de_quem(p_quem); r privado.equipe; x privado.empresas; tem boolean;
begin
  if i = 'varios' then return '{"ok": false, "motivo": "varios"}'::jsonb; end if;
  select * into r from privado.equipe e where e.id::text = i for update; tem := found and r.codigo is not null and r.pessoa is null;
  if tem and r.trava > now() then return '{"ok": false, "motivo": "espera"}'::jsonb; end if;
  if not tem or r.codigo <> privado.cifra(p_codigo) then
    if tem then update privado.equipe e set erros = case when r.erros >= 4 then 0 else r.erros + 1 end, trava = case when r.erros >= 4 then now() + interval '10 minutes' end where e.id = r.id; end if;
    return '{"ok": false, "motivo": "codigo"}'::jsonb;
  end if;
  if r.codigo_ate < now() then return '{"ok": false, "motivo": "vencido"}'::jsonb; end if;
  select * into x from privado.empresas y where y.id = r.empresa; r := privado.valendo(r, x);
  if privado.motivo(r, x) <> '' then return jsonb_build_object('ok', false, 'motivo', privado.motivo(r, x)); end if;
  return jsonb_build_object('ok', true, 'porta', r.porta, 'nome', r.nome, 'empresa', x.nome, 'eu', privado.ficha(r), 'limite', to_jsonb(x.funcoes));
end $$;
-- o Supabase só cria a senha de quem tem convite: a conferência é aqui dentro, e não só no aplicativo
create or replace function privado.antes_do_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r privado.equipe;
begin
  select * into r from privado.equipe e where e.porta = lower(new.email) for update;
  if not found or r.pessoa is not null or not r.ativo or r.saiu is not null or r.codigo is null or r.codigo_ate < now() or r.trava > now() or r.codigo <> privado.cifra(new.raw_user_meta_data->>'codigo') then raise exception 'fmm:convite'; end if;
  new.raw_user_meta_data := new.raw_user_meta_data - 'codigo'; return new;
end $$;
create or replace function privado.depois_do_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r privado.equipe;
begin
  update privado.equipe e set pessoa = new.id, entrou = coalesce(e.entrou, now()), visto = now(), codigo = null, codigo_ate = null, erros = 0, trava = null where e.porta = lower(new.email) returning * into r;
  perform privado.anota(r, r.empresa, r.id, r.nome, 'entrou'); return new;
end $$;
create or replace function privado.endereco_fixo() returns trigger
language plpgsql security definer set search_path = '' as $$ begin raise exception 'fmm:convite'; end $$;
create or replace trigger fmm_antes before insert on auth.users for each row execute function privado.antes_do_usuario();
create or replace trigger fmm_depois after insert on auth.users for each row execute function privado.depois_do_usuario();
create or replace trigger fmm_endereco before update of email on auth.users for each row when (old.email is distinct from new.email and old.email like '%@acesso.invalid') execute function privado.endereco_fixo();
create or replace function privado.apaga_usuario(u uuid) returns void
language plpgsql set search_path = '' as $$ begin delete from auth.users x where x.id = u; exception when others then null; end $$;

create or replace function privado.chaves(p_empresa uuid) returns jsonb
language sql stable set search_path = '' as $$ select y.chaves from privado.empresas y where (y.id = p_empresa or y.casa) and coalesce(y.chaves->>'id', '') <> '' order by (y.id = p_empresa) desc limit 1 $$;
-- quem sou eu, até quando entro e o que posso abrir. Vencido ou sem acesso, diz com quem falar
create or replace function public.fmm_eu() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r privado.equipe; x privado.empresas; m text; j jsonb;
begin
  select * into r from privado.equipe e where e.pessoa = auth.uid(); if auth.uid() is null or not found then return '{"ok": false, "motivo": "entrar"}'::jsonb; end if;
  select * into x from privado.empresas y where y.id = r.empresa; r := privado.valendo(r, x); m := privado.motivo(r, x);
  j := jsonb_build_object('versao', ${VERSAO_SQL}, 'agora', now(), 'hoje', privado.hoje(), 'eu', privado.ficha(r), 'empresa', (privado.ficha_empresa(x) - 'obs') || jsonb_build_object('agenda', coalesce(privado.chaves(x.id)->>'id', ''), 'chaves', coalesce(x.chaves->>'id', '') <> ''),
    'fala', case when r.gestao then (select jsonb_build_object('nome', c.nome, 'email', coalesce(c.email, ''), 'telefone', c.telefone) from privado.empresas c where c.casa limit 1)
      else (select jsonb_build_object('nome', string_agg(e.nome, ', ' order by e.criada), 'email', coalesce(min(e.email), ''), 'telefone', '') from privado.equipe e where e.empresa = x.id and e.ativo and (e.gestao or e.geral)) end);
  if m <> '' then return j || jsonb_build_object('ok', false, 'motivo', m); end if;
  update privado.equipe e set visto = now() where e.id = r.id;
  return j || jsonb_build_object('ok', true, 'minha', r.agenda, 'nomes', (select coalesce(jsonb_object_agg(e.id, e.nome), '{}'::jsonb) from privado.equipe e where e.empresa = x.id), 'equipe', case when r.gestao then privado.lista_equipe(x.id) else '[]'::jsonb end);
end $$;
-- a própria pessoa muda com que e-mail e CPF entra
create or replace function privado.login_de(r privado.equipe, p jsonb) returns privado.equipe
language plpgsql stable set search_path = '' as $$
declare d text;
begin
  if p ? 'nome' then r.nome := left(btrim(coalesce(p->>'nome', '')), 80); end if; if r.nome = '' then raise exception 'fmm:nome'; end if;
  if p ? 'email' then r.email := nullif(lower(btrim(coalesce(p->>'email', ''))), ''); if r.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(r.email) > 200 then raise exception 'fmm:email'; end if; end if;
  if p ? 'doc' then d := privado.limpa_doc(p->>'doc'); if d <> '' and d !~ '${DOC}' then raise exception 'fmm:doc'; end if; r.doc := case when d <> '' then privado.marca(d) end; r.docv := privado.doc_visto(d); end if;
  if r.email is null and r.doc is null then raise exception 'fmm:login'; end if;
  if exists (select 1 from privado.equipe e where e.id <> r.id and (e.email = r.email or e.doc = r.doc)) then raise exception 'fmm:usado'; end if;
  return r;
end $$;
create or replace function public.fmm_meus_dados(p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); a privado.equipe; r privado.equipe;
begin
  select * into a from privado.equipe e where e.id = eu.id for update; r := privado.login_de(a, p_dados);
  update privado.equipe e set nome = r.nome, email = r.email, doc = r.doc, docv = r.docv where e.id = r.id;
  if a is distinct from r then perform privado.anota(eu, eu.empresa, r.id, r.nome, 'dados', privado.difere(privado.ficha(a), privado.ficha(r))); end if;
  return jsonb_build_object('ok', true, 'eu', privado.ficha(privado.quem()));
end $$;

-- ---------- usuários ----------
-- quem cuida: a gestão da empresa ou a gestão geral. Uma mudança espera a outra terminar
create or replace function privado.ve_equipe(eu privado.equipe, p_empresa uuid) returns void
language plpgsql stable set search_path = '' as $$ begin if not eu.gestao or (p_empresa <> eu.empresa and not eu.geral) then raise exception 'fmm:gestao'; end if; end $$;
create or replace function privado.cuida(eu privado.equipe, p_empresa uuid) returns privado.empresas
language plpgsql volatile set search_path = '' as $$
declare x privado.empresas;
begin
  perform privado.ve_equipe(eu, p_empresa);
  select * into x from privado.empresas y where y.id = p_empresa for update; if not found then raise exception 'fmm:empresa'; end if;
  if not exists (select 1 from privado.equipe e where e.id = eu.id and e.ativo and (e.gestao or e.geral)) then raise exception 'fmm:gestao'; end if;
  return x;
end $$;
create or replace function public.fmm_equipe(p_empresa uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); c uuid := coalesce(p_empresa, eu.empresa);
begin
  perform privado.ve_equipe(eu, c);
  return (select jsonb_build_object('ok', true, 'hoje', privado.hoje(), 'empresa', privado.ficha_empresa(x) - case when eu.geral then '' else 'obs' end, 'equipe', privado.lista_equipe(c)) from privado.empresas x where x.id = c);
end $$;
-- incluir alguém (p_id vazio) ou mudar o que a pessoa pode. Só muda o que veio em p_dados. Ao incluir, devolve o código do convite
create or replace function public.fmm_pessoa(p_id uuid, p_dados jsonb, p_empresa uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); x privado.empresas; a privado.equipe; r privado.equipe; cod text; dif jsonb;
begin
  if jsonb_typeof(p_dados) is distinct from 'object' or octet_length(p_dados::text) > 8000 then raise exception 'fmm:pedido'; end if;
  if p_id is not null and not exists (select 1 from privado.equipe e where e.id = p_id and e.saiu is null) then raise exception 'fmm:pessoa'; end if;
  x := privado.cuida(eu, coalesce((select e.empresa from privado.equipe e where e.id = p_id), p_empresa, eu.empresa));
  if p_id is null then insert into privado.equipe (empresa) values (x.id) returning * into a; else select * into a from privado.equipe e where e.id = p_id for update; end if;
  r := privado.login_de(a, p_dados);
  if p_dados ? 'geral' then r.geral := coalesce((p_dados->>'geral')::boolean, false); end if;
  if p_dados ? 'gestao' then r.gestao := coalesce((p_dados->>'gestao')::boolean, false); end if;
  if p_dados ? 'tudo' then r.tudo := coalesce((p_dados->>'tudo')::boolean, false); end if;
  if p_dados ? 'ativo' then r.ativo := coalesce((p_dados->>'ativo')::boolean, false); end if;
  if p_dados ? 'eng' then r.eng := left(coalesce(p_dados->>'eng', ''), 60); end if;
  if p_dados ? 'ate' then r.ate := nullif(p_dados->>'ate', '')::date; end if;
  if p_dados ? 'funcoes' then r.funcoes := array(select distinct left(t.f, 40) from jsonb_array_elements_text(p_dados->'funcoes') t (f) order by 1 limit 80); end if;
  if ((r.geral or a.geral) and not eu.geral) or (r.geral and not x.casa) then raise exception 'fmm:geral'; end if;
  if r.geral then r.gestao := true; r.ate := null; end if;   -- a gestão geral não vence: ninguém fica trancado para fora
  if r.id = eu.id and (r.ativo is distinct from a.ativo or r.geral is distinct from a.geral or r.gestao is distinct from a.gestao or r.ate is distinct from a.ate) then raise exception 'fmm:si'; end if;
  if r.ativo and (p_id is null or not a.ativo) and (select count(*) from privado.equipe e where e.empresa = x.id and e.ativo and e.saiu is null and e.id <> r.id) >= x.pessoas then raise exception 'fmm:limite'; end if;
  if p_id is null then cod := privado.sorteia(); r.codigo := privado.cifra(cod); r.codigo_ate := now() + interval '7 days'; end if;
  update privado.equipe e set nome = r.nome, email = r.email, doc = r.doc, docv = r.docv, geral = r.geral, gestao = r.gestao, tudo = r.tudo, funcoes = r.funcoes, ativo = r.ativo, ate = r.ate, eng = r.eng, codigo = r.codigo, codigo_ate = r.codigo_ate where e.id = r.id;
  if x.id = eu.empresa and not exists (select 1 from privado.equipe e where e.empresa = x.id and e.ativo and e.pessoa is not null and (e.geral or (e.gestao and not x.casa))) then raise exception 'fmm:ultima'; end if;
  dif := privado.difere(privado.ficha(a), privado.ficha(r));
  if p_id is null then perform privado.anota(eu, x.id, r.id, r.nome, 'incluiu', privado.ficha(r) - array['id', 'tem', 'convite', 'entrou', 'visto', 'criada', 'saiu', 'ativo']);
  elsif dif <> '{}'::jsonb then perform privado.anota(eu, x.id, r.id, r.nome, case when a.ativo and not r.ativo then 'bloqueou' when r.ativo and not a.ativo then 'liberou' when dif - 'ate' = '{}'::jsonb then 'prazo' else 'mudou' end, dif); end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'equipe', privado.lista_equipe(x.id)) || case when cod is null then '{}'::jsonb else jsonb_build_object('codigo', cod) end;
end $$;
-- convite novo ou senha esquecida: o endereço interno muda, a senha antiga deixa de valer e sai um código novo
create or replace function public.fmm_codigo_novo(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); a privado.equipe; cod text := privado.sorteia();
begin
  select * into a from privado.equipe e where e.id = p_id and e.saiu is null; if not found then raise exception 'fmm:pessoa'; end if;
  perform privado.cuida(eu, a.empresa); if a.id = eu.id then raise exception 'fmm:si'; end if; if a.geral and not eu.geral then raise exception 'fmm:geral'; end if;
  update privado.equipe e set porta = privado.nova_porta(), codigo = privado.cifra(cod), codigo_ate = now() + interval '7 days', erros = 0, trava = null, pessoa = null where e.id = a.id;
  perform privado.apaga_usuario(a.pessoa); perform privado.anota(eu, a.empresa, a.id, a.nome, case when a.pessoa is null then 'convite' else 'senha' end);
  return jsonb_build_object('ok', true, 'codigo', cod, 'equipe', privado.lista_equipe(a.empresa));
end $$;
-- tirar de vez: o e-mail e o CPF ficam livres. O nome continua, para o histórico dizer quem fez o quê
create or replace function public.fmm_tirar(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); a privado.equipe;
begin
  select * into a from privado.equipe e where e.id = p_id and e.saiu is null; if not found then raise exception 'fmm:pessoa'; end if;
  perform privado.cuida(eu, a.empresa); if a.id = eu.id then raise exception 'fmm:si'; end if; if a.geral and not eu.geral then raise exception 'fmm:geral'; end if;
  update privado.equipe e set saiu = now(), ativo = false, email = null, doc = null, docv = '', codigo = null, codigo_ate = null, pessoa = null, geral = false, gestao = false, agenda = '{}'::jsonb where e.id = a.id;
  perform privado.apaga_usuario(a.pessoa); perform privado.anota(eu, a.empresa, a.id, a.nome, 'tirou');
  return jsonb_build_object('ok', true, 'equipe', privado.lista_equipe(a.empresa));
end $$;
create or replace function public.fmm_historico(p_empresa uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); c uuid := coalesce(p_empresa, eu.empresa);
begin
  perform privado.ve_equipe(eu, c);
  return (select coalesce(jsonb_agg(jsonb_build_object('em', t.em, 'quem', t.quem, 'alvo', t.alvo, 'nome', t.nome, 'acao', t.acao, 'det', t.det) order by t.id desc), '[]'::jsonb) from (select * from privado.historico h where h.empresa = c order by h.id desc limit 300) t);
end $$;
-- só no SQL Editor: quem é da gestão geral esqueceu a senha e não há outra pessoa para mandar um convite.  select privado.recomecar('e-mail ou CPF');
create or replace function privado.recomecar(p_quem text) returns text
language plpgsql set search_path = '' as $$
declare i text := privado.de_quem(p_quem); cod text := privado.sorteia(); a privado.equipe;
begin
  select * into a from privado.equipe e where e.id::text = i; if not found then return 'Não achei essa pessoa. Confira o e-mail ou o CPF.'; end if;
  update privado.equipe e set porta = privado.nova_porta(), codigo = privado.cifra(cod), codigo_ate = now() + interval '7 days', erros = 0, trava = null, pessoa = null, ativo = true where e.id = a.id;
  perform privado.apaga_usuario(a.pessoa); return a.nome || ': o código para criar a senha é ' || left(cod, 4) || '-' || right(cod, 4) || ' e vale por 7 dias. No aplicativo, toque em Primeiro acesso.';
end $$;

-- ---------- empresas clientes (só a gestão geral) ----------
create or replace function public.fmm_empresas() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem();
begin
  if not eu.geral then raise exception 'fmm:geral'; end if;
  return jsonb_build_object('ok', true, 'hoje', privado.hoje(), 'banco', pg_database_size(current_database()), 'empresas', (
    select coalesce(jsonb_agg(privado.ficha_empresa(x) || (
        select jsonb_build_object('n', count(*) filter (where e.ativo and e.saiu is null), 'entraram', count(*) filter (where e.ativo and e.pessoa is not null), 'visto', max(e.visto),
          'gestores', coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'nome', e.nome, 'email', coalesce(e.email, ''), 'tem', e.pessoa is not null, 'convite', case when e.pessoa is null then e.codigo_ate end) order by e.criada) filter (where e.ativo and (e.gestao or e.geral)), '[]'::jsonb)) from privado.equipe e where e.empresa = x.id
      ) || jsonb_build_object('uso', (
        select jsonb_build_object('clientes', count(*) filter (where r.gaveta = 'clientes'), 'servicos', count(*) filter (where r.gaveta = 'servicos'), 'laudos', count(*) filter (where r.gaveta = 'laudos'), 'mudou', max(r.em), 'bytes', coalesce(sum(pg_column_size(r.dados)), 0)) from privado.registros r where r.empresa = x.id and not r.apagado
      ), 'pagamentos', (
        select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'em', p.em, 'valor', p.valor, 'forma', p.forma, 'ate', p.ate, 'obs', p.obs, 'quem', p.quem) order by p.em desc, p.criado desc), '[]'::jsonb) from privado.pagamentos p where p.empresa = x.id
      )) order by x.casa desc, x.nome, x.criada), '[]'::jsonb) from privado.empresas x));
end $$;
-- incluir uma empresa (com a primeira pessoa da gestão dela) ou mudar plano, prazo e funções. A empresa da casa não vence, não é suspensa e tem tudo
create or replace function public.fmm_empresa(p_id uuid, p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); a privado.empresas; x privado.empresas; d text; g jsonb := p_dados->'gestor'; r privado.equipe; cod text; dif jsonb;
begin
  if not eu.geral then raise exception 'fmm:geral'; end if; if jsonb_typeof(p_dados) is distinct from 'object' or octet_length(p_dados::text) > 12000 then raise exception 'fmm:pedido'; end if;
  if p_id is null then insert into privado.empresas (nome) values ('') returning * into a; else a := privado.cuida(eu, p_id); end if; x := a;
  if p_dados ? 'nome' then x.nome := left(btrim(coalesce(p_dados->>'nome', '')), 120); end if; if x.nome = '' then raise exception 'fmm:nome'; end if;
  if p_dados ? 'doc' then d := privado.limpa_doc(p_dados->>'doc'); if d <> '' and d !~ '${DOC}' then raise exception 'fmm:doc'; end if; x.doc := case when d <> '' then privado.marca(d) end; x.docv := privado.doc_visto(d); end if;
  if p_dados ? 'email' then x.email := nullif(lower(btrim(coalesce(p_dados->>'email', ''))), ''); if x.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(x.email) > 200 then raise exception 'fmm:email'; end if; end if;
  if p_dados ? 'telefone' then x.telefone := left(coalesce(p_dados->>'telefone', ''), 40); end if;
  if p_dados ? 'obs' then x.obs := left(coalesce(p_dados->>'obs', ''), 2000); end if;
  if not x.casa then
    if p_dados ? 'ativo' then x.ativo := coalesce((p_dados->>'ativo')::boolean, false); end if;
    if p_dados ? 'ate' then x.ate := nullif(p_dados->>'ate', '')::date; end if;
    if p_dados ? 'plano' then x.plano := left(coalesce(p_dados->>'plano', ''), 40); end if;
    if p_dados ? 'pessoas' then x.pessoas := nullif(p_dados->>'pessoas', '')::int; if x.pessoas < 1 then raise exception 'fmm:pedido'; end if; end if;
    if p_dados ? 'funcoes' then x.funcoes := case when jsonb_typeof(p_dados->'funcoes') = 'array' then array(select distinct left(t.f, 40) from jsonb_array_elements_text(p_dados->'funcoes') t (f) order by 1 limit 80) end; end if;
  end if;
  update privado.empresas y set nome = x.nome, doc = x.doc, docv = x.docv, email = x.email, telefone = x.telefone, obs = x.obs, ativo = x.ativo, ate = x.ate, plano = x.plano, pessoas = x.pessoas, funcoes = x.funcoes where y.id = x.id;
  dif := privado.difere(privado.ficha_empresa(a), privado.ficha_empresa(x)) - 'obs';
  if p_id is null then perform privado.anota(eu, x.id, null, x.nome, 'criou', (privado.ficha_empresa(x) - array['id', 'obs', 'criada', 'casa', 'ativo']));
  elsif dif <> '{}'::jsonb then perform privado.anota(eu, x.id, null, x.nome, case when a.ativo and not x.ativo then 'suspendeu' when x.ativo and not a.ativo then 'reativou' when dif - array['ate', 'plano'] = '{}'::jsonb then 'renovou' else 'mudou' end, dif); end if;
  if p_id is null then
    if jsonb_typeof(g) is distinct from 'object' then raise exception 'fmm:login'; end if;
    insert into privado.equipe (empresa) values (x.id) returning * into r; r := privado.login_de(r, g); cod := privado.sorteia();
    update privado.equipe e set nome = r.nome, email = r.email, doc = r.doc, docv = r.docv, gestao = true, tudo = true, codigo = privado.cifra(cod), codigo_ate = now() + interval '7 days' where e.id = r.id;
    perform privado.anota(eu, x.id, r.id, r.nome, 'incluiu', '{"gestao": true}'::jsonb);
  end if;
  return jsonb_build_object('ok', true, 'id', x.id) || case when cod is null then '{}'::jsonb else jsonb_build_object('codigo', cod, 'pessoa', r.id) end;
end $$;
-- apagar de vez uma empresa cliente, com tudo o que é dela. Precisa estar suspensa, e o nome vem escrito
create or replace function public.fmm_empresa_apagar(p_id uuid, p_nome text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); x privado.empresas; u uuid;
begin
  if not eu.geral then raise exception 'fmm:geral'; end if; x := privado.cuida(eu, p_id);
  if x.casa or x.ativo or lower(btrim(coalesce(p_nome, ''))) <> lower(btrim(x.nome)) then raise exception 'fmm:apagar'; end if;
  for u in select e.pessoa from privado.equipe e where e.empresa = x.id and e.pessoa is not null loop perform privado.apaga_usuario(u); end loop;
  delete from privado.empresas y where y.id = x.id; perform privado.anota(eu, eu.empresa, null, x.nome, 'apagou'); return '{"ok": true}'::jsonb;
end $$;
-- anota um pagamento do cliente (o aplicativo não cobra nem recebe). Com data nova, já renova o acesso
create or replace function public.fmm_pagamento(p_empresa uuid, p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); x privado.empresas; n date := nullif(p_dados->>'ate', '')::date;
begin
  if not eu.geral then raise exception 'fmm:geral'; end if; x := privado.cuida(eu, p_empresa); if x.casa then raise exception 'fmm:pedido'; end if;
  if p_dados ? 'tira' then delete from privado.pagamentos p where p.empresa = x.id and p.id::text = p_dados->>'tira'; return '{"ok": true}'::jsonb; end if;
  insert into privado.pagamentos (empresa, em, valor, forma, ate, obs, quem) values (x.id, coalesce(nullif(p_dados->>'em', '')::date, privado.hoje()), coalesce((p_dados->>'valor')::numeric, 0), left(coalesce(p_dados->>'forma', ''), 40), n, left(coalesce(p_dados->>'obs', ''), 500), eu.nome);
  if n is not null then update privado.empresas y set ate = n, plano = left(coalesce(p_dados->>'plano', y.plano), 40) where y.id = x.id; perform privado.anota(eu, x.id, null, x.nome, 'renovou', jsonb_build_object('ate', jsonb_build_array(x.ate, n))); end if;
  return '{"ok": true}'::jsonb;
end $$;

-- ---------- os dados ----------
-- o que mudou desde a última conversa. As imagens vão só com o nome: cada uma é buscada à parte
create or replace function public.fmm_novidades(p_desde bigint default 0, p_marca text default '', p_max int default 300) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem(); n bigint; ate bigint; qt int; l jsonb; vis text[]; mar text := ''; lim int := greatest(1, least(coalesce(p_max, 300), 600)); saida jsonb;
begin
  select x.vez into n from privado.empresas x where x.id = e.empresa;
  if not e.tudo then
    vis := array(select privado.visiveis(e));
    mar := md5(coalesce((select string_agg(v, ',' order by v) from unnest(vis) t (v)), ''));
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('g', t.gaveta, 'i', t.id, 'v', t.vez, 'q', t.mudou)
      || case when t.apagado then '{"x": true}'::jsonb when t.gaveta = 'imagens' then '{}'::jsonb else jsonb_build_object('d', privado.mostrar(e, t.gaveta, t.dados)) end order by t.vez), '[]'::jsonb), max(t.vez), count(*)
    into l, ate, qt from (
      select * from privado.registros r where r.empresa = e.empresa and r.vez > coalesce(p_desde, 0) and r.vez <= n
        and privado.deixa(e.funcoes, r.gaveta, r.id, r.dados)
        and (e.tudo or r.apagado or r.gaveta in ('empresa', 'imagens') or (r.gaveta || '/' || r.id) = any (vis))
      order by r.vez limit lim) t;
  update privado.equipe x set visto = now() where x.id = e.id and (x.visto is null or x.visto < now() - interval '10 minutes');
  saida := jsonb_build_object('ok', true, 'versao', ${VERSAO_SQL}, 'agora', now(), 'hoje', privado.hoje(), 'vez', case when qt >= lim then ate else n end, 'mais', qt >= lim, 'itens', l, 'eu', privado.ficha(e), 'marca', mar);
  if not e.tudo and mar is distinct from p_marca then
    saida := saida || jsonb_build_object('ids', to_jsonb(vis), 'usados', (
      select jsonb_build_object('servicos', coalesce(jsonb_agg(distinct x.dados->>'numero') filter (where x.gaveta = 'servicos'), '[]'::jsonb), 'laudos', coalesce(jsonb_agg(distinct x.dados->>'numero') filter (where x.gaveta = 'laudos'), '[]'::jsonb))
      from privado.registros x where x.empresa = e.empresa and not x.apagado and x.gaveta in ('servicos', 'laudos') and coalesce(x.dados->>'numero', '') <> ''));
  end if;
  return saida;
end $$;

-- registros pelo nome: uma imagem, ou o que a pessoa passou a poder ver
create or replace function public.fmm_buscar(p_ids text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem(); vis text[];
begin
  if not e.tudo then vis := array(select privado.visiveis(e)); end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('g', r.gaveta, 'i', r.id, 'v', r.vez, 'q', r.mudou, 'd', privado.mostrar(e, r.gaveta, r.dados)) order by r.vez), '[]'::jsonb)
    from privado.registros r where r.empresa = e.empresa and not r.apagado and (r.gaveta || '/' || r.id) = any (p_ids[1:300])
      and privado.deixa(e.funcoes, r.gaveta, r.id, r.dados)
      and (e.tudo or r.gaveta in ('empresa', 'imagens') or (r.gaveta || '/' || r.id) = any (vis)));
end $$;

-- grava o que mudou no aparelho. Cada item diz que versão conhecia (v): se outra pessoa gravou depois, nada é trocado, e o app recebe o que está lá para juntar os dois
create or replace function public.fmm_guardar(p_itens jsonb, p_aparelho text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem(); n bigint; it jsonb; g text; i text; v bigint; x boolean; d jsonb; r privado.registros; tem boolean; pode boolean; vis text[]; dono boolean := 'empresa' = any (e.funcoes);
  feito jsonb := '[]'::jsonb; mudou jsonb := '[]'::jsonb; negado jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) > 600 then raise exception 'fmm:pedido'; end if;
  select y.vez into n from privado.empresas y where y.id = e.empresa for update;
  if not e.tudo then vis := array(select privado.visiveis(e)); end if;
  for it in select t.j from jsonb_array_elements(p_itens) t (j) loop
    g := it->>'g'; i := it->>'i'; v := coalesce((it->>'v')::bigint, 0); x := coalesce((it->>'x')::boolean, false); d := it->'d';
    if g is null or i is null or length(i) > 200 or g not in ('clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas', 'empresa', 'imagens', 'laudos')
      or (not x and (d is null or jsonb_typeof(d) = 'null' or octet_length(d::text) > 4000000)) then negado := negado || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'm', 'pedido')); continue; end if;
    select * into r from privado.registros y where y.empresa = e.empresa and y.gaveta = g and y.id = i; tem := found;
    pode := privado.deixa(e.funcoes, g, i, case when x then null else d end) and (not tem or r.apagado or privado.deixa(e.funcoes, g, i, r.dados))
      and case when g = 'empresa' then e.gestao or (dono and not (i = any (${lista(SO_GESTAO)}))) when g = 'imagens' then e.gestao or dono
        else e.tudo or not tem or r.apagado or r.criou = e.id::text or (g || '/' || i) = any (vis) end;
    if not pode then negado := negado || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'm', 'acesso')); continue; end if;
    if not tem and x then feito := feito || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', 0)); continue; end if;
    if tem and x and r.apagado then feito := feito || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', r.vez)); continue; end if;
    if tem and not x and g = 'servicos' and not (e.funcoes && ${lista(DINHEIRO)}) then d := privado.com_valor(d, coalesce(r.dados, '{}'::jsonb)); end if;
    if tem and not x and not r.apagado and r.dados = d then feito := feito || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', r.vez)); continue; end if;
    if tem and r.vez <> v then
      mudou := mudou || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', r.vez, 'q', r.mudou) || case when r.apagado then '{"x": true}'::jsonb when g = 'imagens' then '{}'::jsonb else jsonb_build_object('d', privado.mostrar(e, g, r.dados)) end); continue;
    end if;
    n := n + 1;
    insert into privado.registros as y (empresa, gaveta, id, dados, apagado, vez, criou, mudou, aparelho) values (e.empresa, g, i, case when x then null else d end, x, n, e.id::text, e.id::text, left(coalesce(p_aparelho, ''), 60))
      on conflict (empresa, gaveta, id) do update set dados = case when x then y.dados else excluded.dados end, apagado = x, vez = n, mudou = excluded.mudou, aparelho = excluded.aparelho, em = now();
    feito := feito || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', n));
  end loop;
  update privado.empresas y set vez = n where y.id = e.empresa;
  -- o que foi excluído há mais de 90 dias sai de vez
  update privado.registros y set dados = null where y.empresa = e.empresa and y.apagado and y.dados is not null and y.em < now() - interval '90 days';
  return jsonb_build_object('ok', true, 'feito', feito, 'mudou', mudou, 'negado', negado);
end $$;

-- o que foi excluído nos últimos 90 dias, para a gestão poder trazer de volta
create or replace function public.fmm_lixo() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem();
begin
  if not e.gestao then raise exception 'fmm:gestao'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('g', t.gaveta, 'i', t.id, 'v', t.vez, 'q', t.mudou, 'em', t.em, 'd', t.dados) order by t.em desc), '[]'::jsonb)
    from (select * from privado.registros r where r.empresa = e.empresa and r.apagado and r.dados is not null and r.gaveta in ('clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas') and privado.deixa(e.funcoes, r.gaveta, r.id, r.dados) order by r.em desc limit 100) t);
end $$;

-- o que é só da própria pessoa e acompanha os aparelhos dela (as escolhas da agenda)
create or replace function public.fmm_minha(p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem();
begin
  if p_dados is null or octet_length(p_dados::text) > 20000 then raise exception 'fmm:pedido'; end if;
  update privado.equipe x set agenda = p_dados where x.id = e.id; return '{"ok": true}'::jsonb;
end $$;

-- ---------- agenda do Google ----------
-- com o ID e o segredo guardados aqui, o app liga a agenda e renova sozinho a permissão, que vence de hora em hora. A empresa cliente usa os da casa, se não tiver os seus
create or replace function public.fmm_google_chaves(p_id text, p_segredo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem();
begin
  if not e.gestao then raise exception 'fmm:gestao'; end if;
  update privado.empresas x set chaves = case when btrim(coalesce(p_id, '')) = '' then '{}'::jsonb else jsonb_build_object('id', left(btrim(p_id), 300), 'segredo', left(btrim(coalesce(p_segredo, '')), 300)) end where x.id = e.empresa;
  return jsonb_build_object('ok', true, 'agenda', coalesce(privado.chaves(e.empresa)->>'id', ''));
end $$;
create or replace function privado.url(t text) returns text
language sql immutable set search_path = '' as $$ select coalesce(string_agg(case when c ~ '[A-Za-z0-9_.~-]' then c else '%' || upper(encode(convert_to(c, 'UTF8'), 'hex')) end, '' order by n), '') from regexp_split_to_table(t, '') with ordinality x (c, n) $$;
create or replace function privado.google(p_empresa uuid, p_corpo text) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare k jsonb := privado.chaves(p_empresa); st int; ct text; j jsonb := '{}'::jsonb;
begin
  if k is null then return '{"ok": false, "motivo": "chaves"}'::jsonb; end if;
  begin
    select h.status, h.content into st, ct from extensions.http_post('https://oauth2.googleapis.com/token', p_corpo || '&client_id=' || privado.url(k->>'id') || '&client_secret=' || privado.url(k->>'segredo'), 'application/x-www-form-urlencoded') h;
  exception when others then return jsonb_build_object('ok', false, 'motivo', 'falha', 'msg', left(sqlerrm, 200)); end;
  begin j := ct::jsonb; exception when others then j := '{}'::jsonb; end;
  if st = 200 and j ? 'access_token' then return jsonb_build_object('ok', true, 'a', j->>'access_token', 's', coalesce((j->>'expires_in')::int, 3600), 'r', coalesce(j->>'refresh_token', ''), 'e', coalesce(j->>'scope', '')); end if;
  return jsonb_build_object('ok', false, 'motivo', case j->>'error' when 'invalid_grant' then 'vencida' when 'invalid_client' then 'chaves' when 'unauthorized_client' then 'chaves' when 'redirect_uri_mismatch' then 'volta' else 'falha' end, 'msg', left(coalesce(j->>'error_description', j->>'error', st::text, ''), 200));
end $$;
create or replace function public.fmm_google_codigo(p_codigo text, p_volta text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem();
begin
  if length(coalesce(p_codigo, '')) not between 10 and 2000 or length(coalesce(p_volta, '')) not between 10 and 500 then raise exception 'fmm:pedido'; end if;
  return privado.google(e.empresa, 'grant_type=authorization_code&code=' || privado.url(p_codigo) || '&redirect_uri=' || privado.url(p_volta));
end $$;
create or replace function public.fmm_google(p_renova text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem();
begin
  if length(coalesce(p_renova, '')) not between 10 and 2000 then raise exception 'fmm:pedido'; end if;
  return privado.google(e.empresa, 'grant_type=refresh_token&refresh_token=' || privado.url(p_renova));
end $$;

-- ---------- quem chama o quê ----------
-- ninguém usa o esquema fechado direto. Sem entrar, só dá para perguntar a versão, entrar e usar um convite
revoke all on schema privado from public;
revoke all on all tables in schema privado from public;
revoke all on all sequences in schema privado from public;
revoke all on all functions in schema privado from public;
do $$ declare f record; p text; begin
  foreach p in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = p) then
      execute format('revoke all on schema privado from %I', p); execute format('revoke all on all tables in schema privado from %I', p); execute format('revoke all on all sequences in schema privado from %I', p); execute format('revoke all on all functions in schema privado from %I', p);
    end if;
  end loop;
  for f in select o.oid::regprocedure::text s, o.proname n from pg_proc o join pg_namespace e on e.oid = o.pronamespace where e.nspname = 'public' and o.proname like 'fmm\_%' loop
    execute format('revoke all on function %s from public, anon', f.s); execute format('grant execute on function %s to authenticated', f.s);
    if f.n in ('fmm_versao', 'fmm_porta', 'fmm_codigo') then execute format('grant execute on function %s to anon', f.s); end if;
  end loop;
end $$;

${pessoas.length ? daCasa(empresa, pessoas) : ''}notify pgrst, 'reload schema';
select 'Pronto. Volte ao aplicativo e toque em Conferir.' as resposta;
`;
const daCasa = (empresa, pessoas) => String.raw`-- ---------- a empresa da casa e a gestão geral ----------
create or replace function privado.primeira(c uuid, p_nome text, p_doc text, p_email text, p_cod text) returns uuid
language plpgsql set search_path = '' as $$
declare r privado.equipe; d text := privado.limpa_doc(p_doc); m text := nullif(lower(btrim(p_email)), '');
begin
  select * into r from privado.equipe e where e.empresa = c and e.doc = privado.marca(d); if not found then select * into r from privado.equipe e where e.empresa = c and e.email = m; end if;
  if r.id is null then insert into privado.equipe (empresa) values (c) returning * into r; end if;
  if r.pessoa is null then
    update privado.equipe e set nome = p_nome, doc = case when d <> '' then privado.marca(d) else e.doc end, docv = case when d <> '' then privado.doc_visto(d) else e.docv end, email = coalesce(m, e.email), codigo = p_cod, codigo_ate = now() + interval '7 days', erros = 0, trava = null, texto = true where e.id = r.id;
  end if;
  update privado.equipe e set geral = true, gestao = true, tudo = true, ativo = true, ate = null where e.id = r.id; return r.id;
end $$;
revoke all on function privado.primeira(uuid, text, text, text, text) from public;
do $$ declare c uuid; ids uuid[] := '{}'; begin
  select x.id into c from privado.empresas x order by x.casa desc, x.criada limit 1;
  if c is null then insert into privado.empresas (nome) values (${q(empresa.nome)}) returning id into c; end if;
  update privado.empresas x set casa = true, ativo = true, ate = null, funcoes = null, pessoas = null, nome = ${q(empresa.nome)}, doc = ${empresa.doc ? `privado.marca(privado.limpa_doc(${q(empresa.doc)}))` : 'null'}, docv = privado.doc_visto(privado.limpa_doc(${q(empresa.doc)})), email = nullif(lower(btrim(${q(empresa.email)})), ''), telefone = ${q(empresa.telefone)} where x.id = c;
  if to_regclass('privado.equipe_v1') is not null and not exists (select 1 from privado.equipe) then
    insert into privado.equipe (empresa, nome, email, gestao, tudo, funcoes, ativo, eng, agenda) select v.empresa, coalesce(nullif(v.nome, ''), v.email), v.email, v.gestao, v.tudo, case when v.valores then ${lista(TODAS)} else ${lista(TODAS.filter(k => !DINHEIRO.includes(k)))} end, v.ativo, v.eng, v.agenda from privado.equipe_v1 v;
    update privado.registros r set criou = coalesce((select e.id::text from privado.equipe e where e.email = r.criou), r.criou), mudou = coalesce((select e.id::text from privado.equipe e where e.email = r.mudou), r.mudou);
  end if;
${pessoas.map(p => `  ids := ids || privado.primeira(c, ${q(p.nome)}, ${q(p.doc)}, ${q(p.email)}, ${q(p.cod)});`).join('\n')}
  -- quem saiu deste texto sem nunca ter criado a senha (um CPF digitado errado, por exemplo) sai da lista
  delete from privado.equipe e where e.empresa = c and e.texto and e.pessoa is null and e.entrou is null and not (e.id = any (ids));
end $$;
`;
