// O texto que a empresa cola uma vez no SQL Editor do Supabase. Cria as gavetas da conta online e as funções que o app chama.
// As tabelas ficam num esquema fechado ("privado"): ninguém lê nem grava nelas direto. Tudo passa pelas funções fmm_*, que conferem quem é a pessoa e o que ela pode ver.
// Rodar de novo atualiza as funções e não apaga nada. Ao mudar o texto, somar 1 a VERSAO_SQL.
export const VERSAO_SQL = 1;
// dados da empresa que só quem é da gestão muda, e os que são da parte financeira
export const SO_GESTAO = ['nome', 'razao', 'cnpj', 'site', 'email', 'telefone', 'endereco', 'cidade', 'nota', 'pix', 'pixNome', 'banco', 'agencia', 'conta', 'linkTag', 'simples', 'meta', 'horasDia', 'linkAval', 'posApr', 'posArt', 'posAval', 'posVolta', 'apresentacao', 'resp', 'rtId', 'engenheiros', 'cadPref', 'cor', 'cor2', 'logoId', 'layoutPadrao', 'precos', 'propostas', 'revisao'];
export const DO_DINHEIRO = ['pix', 'pixNome', 'nota', 'banco', 'agencia', 'conta', 'linkTag', 'simples', 'meta', 'precos', 'propostas'];
// o que some do serviço para quem não vê a parte financeira
export const VALORES = ['valor', 'calc', 'prop', 'enviado', 'txEmb', 'txEmbV', 'cond', 'revs', 'aceite'];   // aceite: a mensagem do cliente pode trazer o valor
const q = t => `'${String(t ?? '').replace(/'/g, "''")}'`, lista = l => `array[${l.map(q).join(', ')}]::text[]`;

export const textoSQL = ({ empresa = '', nome = '', email = '' }) => String.raw`-- FMM Vistorias: conta online da empresa (texto ${VERSAO_SQL})
-- Cole tudo no SQL Editor do Supabase e toque em Run. Pode rodar de novo: nada é apagado.

create schema if not exists privado;
do $$ begin create extension if not exists http with schema extensions; exception when others then raise notice 'extensão http: %', sqlerrm; end $$;

create table if not exists privado.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null default '',
  vez bigint not null default 0,
  chaves jsonb not null default '{}'::jsonb,
  criada timestamptz not null default now()
);
create table if not exists privado.equipe (
  email text primary key,
  empresa uuid not null references privado.empresas (id) on delete cascade,
  pessoa uuid unique references auth.users (id) on delete set null,
  nome text not null default '',
  gestao boolean not null default false,
  tudo boolean not null default false,
  valores boolean not null default false,
  ativo boolean not null default true,
  eng text not null default '',
  agenda jsonb not null default '{}'::jsonb,
  entrou timestamptz,
  visto timestamptz
);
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
alter table privado.empresas enable row level security;
alter table privado.equipe enable row level security;
alter table privado.registros enable row level security;

-- quem está pedindo. Sem login, fora da equipe ou sem acesso: para aqui
create or replace function privado.quem() returns privado.equipe
language plpgsql stable security definer set search_path = '' as $$
declare r privado.equipe;
begin
  if auth.uid() is null then raise exception 'fmm:entrar'; end if;
  select * into r from privado.equipe e where e.pessoa = auth.uid();
  if not found then raise exception 'fmm:fora'; end if;
  if not r.ativo then raise exception 'fmm:retirado'; end if;
  if r.gestao then r.tudo := true; r.valores := true; end if;
  return r;
end $$;

create or replace function privado.ficha(e privado.equipe) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('email', e.email, 'nome', e.nome, 'gestao', e.gestao, 'tudo', e.tudo or e.gestao, 'valores', e.valores or e.gestao, 'ativo', e.ativo, 'eng', e.eng, 'entrou', e.entrou, 'visto', e.visto)
$$;
create or replace function privado.lista_equipe(p_empresa uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(privado.ficha(e) order by e.gestao desc, e.nome, e.email), '[]'::jsonb) from privado.equipe e where e.empresa = p_empresa
$$;

-- o serviço sem os valores, para quem não vê a parte financeira. O histórico fica, com os números cobertos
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
language sql immutable set search_path = '' as $$ select case when e.valores or g <> 'servicos' then d else privado.sem_valor(d) end $$;

-- o que vê quem não vê o trabalho de todos: o que criou, o que está no nome dela, e o serviço, o cliente e as tarefas ligados a isso
create or replace function privado.visiveis(e privado.equipe) returns setof text
language sql stable security definer set search_path = '' as $$
  with r as materialized (
    select x.gaveta g, x.id i, x.dados d, x.criou c from privado.registros x
    where x.empresa = e.empresa and not x.apagado and x.gaveta in ('clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas', 'laudos')
  ), meus as materialized (
    select * from r where r.c = e.email or (e.eng <> '' and (r.d->>'resp' = e.eng or r.d->>'quem' = e.eng))
  ), serv as materialized (
    select m.i from meus m where m.g = 'servicos'
    union select m.d->>'servicoId' from meus m where m.g <> 'servicos' and coalesce(m.d->>'servicoId', '') <> ''
  ), cli as materialized (
    select m.i from meus m where m.g = 'clientes'
    union select m.d->>'clienteId' from meus m where coalesce(m.d->>'clienteId', '') <> ''
    union select r.d->>'clienteId' from r where r.g = 'servicos' and r.i in (select s.i from serv s)
  )
  select r.g || '/' || r.i from r where (e.valores or r.g <> 'lancamentos') and (
    (r.g = 'clientes' and r.i in (select c.i from cli c))
    or (r.g = 'servicos' and r.i in (select s.i from serv s))
    or (r.g not in ('clientes', 'servicos') and (r.d->>'servicoId' in (select s.i from serv s) or exists (select 1 from meus m where m.g = r.g and m.i = r.i))))
$$;

-- ---------- o que o app chama ----------
create or replace function public.fmm_versao() returns jsonb
language sql stable set search_path = '' as $$ select '{"ok": true, "versao": ${VERSAO_SQL}}'::jsonb $$;

-- quem sou eu. No primeiro acesso, liga a pessoa à equipe pelo e-mail que o Google confirmou (senha e link por e-mail não valem)
create or replace function public.fmm_eu(p_nome text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); j jsonb := auth.jwt(); m text; r privado.equipe;
begin
  if u is null then return '{"ok": false, "motivo": "entrar"}'::jsonb; end if;
  m := lower(coalesce(j->>'email', ''));
  select * into r from privado.equipe e where e.pessoa = u;
  if not found then
    if not coalesce(j->'app_metadata'->'providers' ? 'google', false) or coalesce(j->'amr' @> '[{"method": "password"}]'::jsonb or j->'amr' @> '[{"method": "otp"}]'::jsonb or j->'amr' @> '[{"method": "magiclink"}]'::jsonb, false)
      then return jsonb_build_object('ok', false, 'motivo', 'google', 'email', m); end if;
    update privado.equipe e set pessoa = u, entrou = now(), nome = case when e.nome = '' then left(coalesce(p_nome, ''), 80) else e.nome end
      where e.email = m and e.pessoa is null returning * into r;
    if not found then return jsonb_build_object('ok', false, 'motivo', 'fora', 'email', m); end if;
  end if;
  if not r.ativo then return jsonb_build_object('ok', false, 'motivo', 'retirado', 'email', r.email); end if;
  update privado.equipe e set visto = now() where e.email = r.email;
  return jsonb_build_object('ok', true, 'versao', ${VERSAO_SQL}, 'eu', privado.ficha(r), 'minha', r.agenda,
    'empresa', (select jsonb_build_object('id', x.id, 'nome', x.nome, 'agenda', coalesce(x.chaves->>'id', '') <> '') from privado.empresas x where x.id = r.empresa),
    'equipe', case when r.gestao then privado.lista_equipe(r.empresa) else '[]'::jsonb end);
end $$;

-- incluir uma pessoa ou mudar o que ela pode. Só a gestão, e sempre sobra uma pessoa da gestão que já entrou
create or replace function public.fmm_pessoa(p_email text, p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu privado.equipe := privado.quem(); m text := lower(btrim(coalesce(p_email, '')));
begin
  if not eu.gestao then raise exception 'fmm:gestao'; end if;
  if m !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(m) > 200 then raise exception 'fmm:email'; end if;
  if exists (select 1 from privado.equipe e where e.email = m and e.empresa <> eu.empresa) then raise exception 'fmm:outra'; end if;
  perform 1 from privado.empresas x where x.id = eu.empresa for update;
  insert into privado.equipe as e (email, empresa, nome, gestao, tudo, valores, ativo, eng)
    values (m, eu.empresa, left(coalesce(p_dados->>'nome', ''), 80), coalesce((p_dados->>'gestao')::boolean, false), coalesce((p_dados->>'tudo')::boolean, false), coalesce((p_dados->>'valores')::boolean, false), coalesce((p_dados->>'ativo')::boolean, true), left(coalesce(p_dados->>'eng', ''), 60))
    on conflict (email) do update set nome = excluded.nome, gestao = excluded.gestao, tudo = excluded.tudo, valores = excluded.valores, ativo = excluded.ativo, eng = excluded.eng;
  if not exists (select 1 from privado.equipe e where e.empresa = eu.empresa and e.gestao and e.ativo and e.pessoa is not null) then raise exception 'fmm:ultima'; end if;
  return privado.lista_equipe(eu.empresa);
end $$;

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
        and (e.valores or (r.gaveta <> 'lancamentos' and not (r.gaveta = 'empresa' and r.id = any (${lista(DO_DINHEIRO)}))))
        and (e.tudo or r.apagado or r.gaveta in ('empresa', 'imagens') or (r.gaveta || '/' || r.id) = any (vis))
      order by r.vez limit lim) t;
  update privado.equipe x set visto = now() where x.email = e.email and (x.visto is null or x.visto < now() - interval '10 minutes');
  saida := jsonb_build_object('ok', true, 'versao', ${VERSAO_SQL}, 'vez', case when qt >= lim then ate else n end, 'mais', qt >= lim, 'itens', l, 'eu', privado.ficha(e), 'marca', mar);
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
      and (e.valores or (r.gaveta <> 'lancamentos' and not (r.gaveta = 'empresa' and r.id = any (${lista(DO_DINHEIRO)}))))
      and (e.tudo or r.gaveta in ('empresa', 'imagens') or (r.gaveta || '/' || r.id) = any (vis)));
end $$;

-- grava o que mudou no aparelho. Cada item diz que versão conhecia (v): se outra pessoa gravou depois, nada é trocado, e o app recebe o que está lá para juntar os dois
create or replace function public.fmm_guardar(p_itens jsonb, p_aparelho text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem(); n bigint; it jsonb; g text; i text; v bigint; x boolean; d jsonb; r privado.registros; tem boolean; pode boolean; vis text[];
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
    pode := case when g = 'empresa' then e.gestao or (e.tudo and not (i = any (${lista(SO_GESTAO)}))) when g = 'imagens' then e.tudo when g = 'lancamentos' and not e.valores then false
      else e.tudo or not tem or r.apagado or r.criou = e.email or (g || '/' || i) = any (vis) end;
    if not pode then negado := negado || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'm', 'acesso')); continue; end if;
    if not tem and x then feito := feito || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', 0)); continue; end if;
    if tem and x and r.apagado then feito := feito || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', r.vez)); continue; end if;
    if tem and not x and g = 'servicos' and not e.valores then d := privado.com_valor(d, coalesce(r.dados, '{}'::jsonb)); end if;
    if tem and not x and not r.apagado and r.dados = d then feito := feito || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', r.vez)); continue; end if;
    if tem and r.vez <> v then
      mudou := mudou || jsonb_build_array(jsonb_build_object('g', g, 'i', i, 'v', r.vez, 'q', r.mudou) || case when r.apagado then '{"x": true}'::jsonb when g = 'imagens' then '{}'::jsonb else jsonb_build_object('d', privado.mostrar(e, g, r.dados)) end); continue;
    end if;
    n := n + 1;
    insert into privado.registros as y (empresa, gaveta, id, dados, apagado, vez, criou, mudou, aparelho) values (e.empresa, g, i, case when x then null else d end, x, n, e.email, e.email, left(coalesce(p_aparelho, ''), 60))
      on conflict (empresa, gaveta, id) do update set dados = case when x then y.dados else excluded.dados end, apagado = x, vez = n, mudou = e.email, aparelho = excluded.aparelho, em = now();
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
    from (select * from privado.registros r where r.empresa = e.empresa and r.apagado and r.dados is not null and r.gaveta in ('clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas') order by r.em desc limit 100) t);
end $$;

-- o que é só da própria pessoa e acompanha os aparelhos dela (as escolhas da agenda)
create or replace function public.fmm_minha(p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem();
begin
  if p_dados is null or octet_length(p_dados::text) > 20000 then raise exception 'fmm:pedido'; end if;
  update privado.equipe x set agenda = p_dados where x.email = e.email; return '{"ok": true}'::jsonb;
end $$;

-- a agenda do Google vence de hora em hora. Com o ID e o segredo guardados aqui, o app renova sozinho, sem a pessoa entrar de novo
create or replace function public.fmm_google_chaves(p_id text, p_segredo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem();
begin
  if not e.gestao then raise exception 'fmm:gestao'; end if;
  update privado.empresas x set chaves = case when btrim(coalesce(p_id, '')) = '' then '{}'::jsonb else jsonb_build_object('id', left(btrim(p_id), 300), 'segredo', left(btrim(coalesce(p_segredo, '')), 300)) end where x.id = e.empresa;
  return '{"ok": true}'::jsonb;
end $$;
create or replace function privado.url(t text) returns text
language sql immutable set search_path = '' as $$ select coalesce(string_agg(case when c ~ '[A-Za-z0-9_.~-]' then c else '%' || upper(encode(convert_to(c, 'UTF8'), 'hex')) end, '' order by n), '') from regexp_split_to_table(t, '') with ordinality x (c, n) $$;
create or replace function public.fmm_google(p_renova text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e privado.equipe := privado.quem(); k jsonb; st int; ct text; j jsonb := '{}'::jsonb;
begin
  select x.chaves into k from privado.empresas x where x.id = e.empresa;
  if coalesce(k->>'id', '') = '' then return '{"ok": false, "motivo": "chaves"}'::jsonb; end if;
  if length(coalesce(p_renova, '')) not between 10 and 2000 then raise exception 'fmm:pedido'; end if;
  begin
    select h.status, h.content into st, ct from extensions.http_post('https://oauth2.googleapis.com/token', 'grant_type=refresh_token&client_id=' || privado.url(k->>'id') || '&client_secret=' || privado.url(k->>'segredo') || '&refresh_token=' || privado.url(p_renova), 'application/x-www-form-urlencoded') h;
  exception when others then return jsonb_build_object('ok', false, 'motivo', 'falha', 'msg', left(sqlerrm, 200)); end;
  begin j := ct::jsonb; exception when others then j := '{}'::jsonb; end;
  if st = 200 and j ? 'access_token' then return jsonb_build_object('ok', true, 'a', j->>'access_token', 's', coalesce((j->>'expires_in')::int, 3600)); end if;
  return jsonb_build_object('ok', false, 'motivo', case when j->>'error' = 'invalid_grant' then 'vencida' when j->>'error' = 'invalid_client' then 'chaves' else 'falha' end, 'msg', left(coalesce(j->>'error_description', j->>'error', st::text, ''), 200));
end $$;

-- ninguém usa o esquema fechado direto, e só quem entrou chama as funções
revoke all on schema privado from public;
revoke all on all tables in schema privado from public;
revoke all on all functions in schema privado from public;
do $$ declare f record; p text; begin
  foreach p in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = p) then
      execute format('revoke all on schema privado from %I', p); execute format('revoke all on all tables in schema privado from %I', p); execute format('revoke all on all functions in schema privado from %I', p);
    end if;
  end loop;
  for f in select o.oid::regprocedure::text s, o.proname n from pg_proc o join pg_namespace e on e.oid = o.pronamespace where e.nspname = 'public' and o.proname like 'fmm\_%' loop
    execute format('revoke all on function %s from public, anon', f.s); execute format('grant execute on function %s to authenticated', f.s);
    if f.n = 'fmm_versao' then execute format('grant execute on function %s to anon', f.s); end if;
  end loop;
end $$;

-- a empresa e a primeira pessoa da gestão
do $$ declare c uuid; begin
  select x.id into c from privado.empresas x order by x.criada limit 1;
  if c is null then insert into privado.empresas (nome) values (${q(empresa)}) returning id into c; end if;
  insert into privado.equipe as e (email, empresa, nome, gestao, tudo, valores) values (${q(email.trim().toLowerCase())}, c, ${q(nome)}, true, true, true)
    on conflict (email) do update set gestao = true, tudo = true, valores = true, ativo = true;
end $$;
notify pgrst, 'reload schema';
select 'Pronto. Volte ao aplicativo e toque em Conferir o banco.' as resposta;
`;
