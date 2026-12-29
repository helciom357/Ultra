-- Thoth Ultra App: banco inicial.
-- Ninguém acessa estas tabelas direto. Só o servidor (service_role), e só pelas funções abaixo.

create table equipe (
  id uuid primary key references auth.users(id),
  nome text not null check (length(nome) between 2 and 60),
  email text not null unique,
  papel text not null default 'consulta' check (papel in ('admin', 'aprova', 'consulta')),
  nome_ibis text,                          -- nome da pessoa na tabela ps_equipe do n8n, se for diferente
  trocar_senha boolean not null default true,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Um documento por item. dados nulo = item tirado da tela (o registro e as versões anteriores ficam).
create table docs (
  col text not null check (col in ('app', 'tcard', 'ses', 'cron')),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,120}$'),
  dados jsonb,
  rev integer not null default 1,
  em timestamptz not null default now(),
  por text,
  primary key (col, id)
);
create index docs_em on docs (em);
create index docs_cron on docs ((dados->>'c')) where col = 'cron';

-- Toda versão anterior de um item fica guardada aqui, com quem mudou e quando.
create table docs_versoes (
  n bigint generated always as identity primary key,
  col text not null, id text not null, rev integer not null, dados jsonb, em timestamptz not null, por text,
  guardado_em timestamptz not null default now()
);
create index docs_versoes_i on docs_versoes (col, id, rev);
create function guarda_versao() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.col <> 'ses' then insert into docs_versoes (col, id, rev, dados, em, por) values (old.col, old.id, old.rev, old.dados, old.em, old.por); end if;
  return new;
end $$;
create trigger docs_guarda before update on docs for each row execute function guarda_versao();

create table links (
  token text primary key check (token ~ '^[A-Za-z0-9_-]{22,64}$'),
  cron text not null,
  cliente text not null,
  mes text not null default '',
  criado_em timestamptz not null default now(),
  criado_por text,
  vence_em timestamptz not null,
  cancelado_em timestamptz
);
create index links_cron on links (cron);

-- Quem fez o quê. O cliente também aparece aqui.
create table historico (
  n bigint generated always as identity primary key,
  em timestamptz not null default now(),
  quem text, acao text not null, alvo text, extra jsonb
);

create table tentativas (chave text primary key, n integer not null default 0, desde timestamptz not null default now());

alter table equipe enable row level security;
alter table docs enable row level security;
alter table docs_versoes enable row level security;
alter table links enable row level security;
alter table historico enable row level security;
alter table tentativas enable row level security;
-- Nem o servidor mexe nas tabelas direto. Ele só tem as funções, e nenhuma delas apaga registros.
revoke all on equipe, docs, docs_versoes, links, historico, tentativas from public, anon, authenticated, service_role;

-- ---------- equipe ----------
create function quem(p_id uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('id', id, 'nome', nome, 'email', email, 'papel', papel, 'nome_ibis', coalesce(nullif(nome_ibis, ''), nome), 'trocar_senha', trocar_senha)
  from equipe where id = p_id and ativo;
$$;

create function equipe_lista() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nome', nome, 'email', email, 'papel', papel, 'nome_ibis', nome_ibis, 'ativo', ativo) order by ativo desc, nome), '[]') from equipe;
$$;

create function equipe_salva(p_id uuid, p_nome text, p_email text, p_papel text, p_nome_ibis text, p_ativo boolean, p_por text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(hashtext('equipe'));
  insert into equipe (id, nome, email, papel, nome_ibis, ativo) values (p_id, p_nome, lower(p_email), p_papel, p_nome_ibis, p_ativo)
  on conflict (id) do update set nome = excluded.nome, papel = excluded.papel, nome_ibis = excluded.nome_ibis, ativo = excluded.ativo;
  if not exists (select 1 from equipe where papel = 'admin' and ativo) then
    raise exception 'precisa sobrar um administrador ativo' using errcode = 'P0001';
  end if;
  insert into historico (quem, acao, alvo, extra) values (p_por, 'equipe', p_email, jsonb_build_object('papel', p_papel, 'ativo', p_ativo));
  return jsonb_build_object('ok', true);
end $$;

create function senha_trocada(p_id uuid, p_trocar boolean) returns jsonb language sql security definer set search_path = public, pg_temp as $$
  update equipe set trocar_senha = p_trocar where id = p_id returning jsonb_build_object('ok', true);
$$;

-- Rodar uma vez, depois de criar o primeiro usuário em Authentication: select primeiro_admin('email', 'Nome');
create function primeiro_admin(p_email text, p_nome text) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid;
begin
  if exists (select 1 from equipe where papel = 'admin') then return 'Já existe um administrador.'; end if;
  select id into u from auth.users where lower(email) = lower(p_email);
  if u is null then return 'Crie antes o usuário com este e-mail em Authentication.'; end if;
  insert into equipe (id, nome, email, papel, trocar_senha) values (u, p_nome, lower(p_email), 'admin', false);
  return 'Pronto.';
end $$;

-- ---------- limite de tentativas ----------
create function pode_tentar(p_chave text, p_max integer, p_seg integer) returns boolean language sql security definer set search_path = public, pg_temp as $$
  insert into tentativas as t (chave, n) values (p_chave, 1)
  on conflict (chave) do update set
    n = case when t.desde < now() - make_interval(secs => p_seg) then 1 else t.n + 1 end,
    desde = case when t.desde < now() - make_interval(secs => p_seg) then now() else t.desde end
  returning n <= p_max;
$$;
create function limpa_tentativas(p_chave text) returns void language sql security definer set search_path = public, pg_temp as $$ update tentativas set n = 0 where chave = p_chave; $$;

-- ---------- documentos ----------
-- Sem p_desde: tudo que existe. Com p_desde: o que mudou, com folga de 15 s para gravações que terminaram fora de ordem.
create function docs_le(p_desde timestamptz default null) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('agora', now(), 'docs', coalesce(jsonb_agg(jsonb_build_object('col', col, 'id', id, 'rev', rev, 'dados', dados)), '[]'))
  from docs where case when p_desde is null then dados is not null else em > p_desde - interval '15 seconds' end;
$$;

-- p_rev é a versão que a tela conhecia (0 = item novo). Se alguém mudou no meio, não grava e devolve a versão atual.
create function docs_grava(p_col text, p_id text, p_dados jsonb, p_rev integer, p_por text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare a docs;
begin
  if length(p_dados::text) > 200000 then raise exception 'item grande demais' using errcode = 'P0001'; end if;
  insert into docs (col, id, dados, por) values (p_col, p_id, p_dados, p_por) on conflict do nothing returning * into a;
  if found then return jsonb_build_object('ok', true, 'rev', a.rev); end if;
  select * into a from docs where col = p_col and id = p_id for update;
  if a.rev <> p_rev and a.dados is not null then return jsonb_build_object('ok', false, 'rev', a.rev, 'dados', a.dados); end if;
  update docs set dados = p_dados, rev = rev + 1, em = clock_timestamp(), por = p_por where col = p_col and id = p_id returning * into a;
  return jsonb_build_object('ok', true, 'rev', a.rev);
end $$;

-- Cópia completa para o administrador baixar.
create function copia() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('feita_em', now(),
    'docs', (select coalesce(jsonb_agg(to_jsonb(d)), '[]') from docs d where col <> 'ses'),
    'versoes', (select coalesce(jsonb_agg(to_jsonb(v) order by n), '[]') from docs_versoes v),
    'links', (select coalesce(jsonb_agg(to_jsonb(l) - 'token'), '[]') from links l),
    'equipe', (select coalesce(jsonb_agg(to_jsonb(e)), '[]') from equipe e),
    'historico', (select coalesce(jsonb_agg(to_jsonb(h) order by n), '[]') from historico h));
$$;

-- ---------- link do cliente ----------
create function link_cria(p_token text, p_cron text, p_cliente text, p_mes text, p_dias integer, p_por text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from docs where col = 'cron' and dados->>'c' = p_cron and dados ? 'n') then raise exception 'este cronograma ainda não tem posts' using errcode = 'P0001'; end if;
  update links set cancelado_em = now() where cron = p_cron and cancelado_em is null;
  insert into links (token, cron, cliente, mes, vence_em, criado_por) values (p_token, p_cron, p_cliente, p_mes, now() + make_interval(days => p_dias), p_por);
  insert into historico (quem, acao, alvo) values (p_por, 'link criado', p_cron);
  return link_atual(p_cron);
end $$;
create function link_atual(p_cron text) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('token', token, 'cliente', cliente, 'criado_em', criado_em, 'criado_por', criado_por, 'vence_em', vence_em)
  from links where cron = p_cron and cancelado_em is null and vence_em > now() order by criado_em desc limit 1;
$$;
create function link_cancela(p_cron text, p_por text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update links set cancelado_em = now() where cron = p_cron and cancelado_em is null;
  insert into historico (quem, acao, alvo) values (p_por, 'link cancelado', p_cron);
  return jsonb_build_object('ok', true);
end $$;

create function link_vale(p_token text) returns links language sql stable security definer set search_path = public, pg_temp as $$
  select * from links where token = p_token and cancelado_em is null and vence_em > now();
$$;

create function cliente_le(p_token text) returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare l links;
begin
  l := link_vale(p_token);
  if l.token is null then return null; end if;
  return jsonb_build_object('cliente', l.cliente, 'mes', l.mes,
    'fim', (select jsonb_build_object('quem', dados->>'quem', 'em', dados->>'em') from docs where col = 'cron' and id = l.cron || '-fim' and dados is not null),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('n', (dados->>'n')::int, 'rev', rev, 'tipo', dados->>'tipo', 'data', dados->>'data', 'hora', dados->>'hora',
        'leg', dados->>'leg', 'video', dados->>'video', 'artes', coalesce(dados->'artes', '[]'), 'com', coalesce(dados->'com', '[]'), 'st', dados->>'st') order by (dados->>'n')::int)
      from docs where col = 'cron' and dados->>'c' = l.cron and dados ? 'n'), '[]'));
end $$;

-- O cliente só consegue aprovar ou pedir ajuste em um post do próprio cronograma, e só na versão que ele viu.
create function cliente_responde(p_token text, p_n integer, p_rev integer, p_acao text, p_nome text, p_texto text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare l links; d docs; agora text := to_char(clock_timestamp() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'); nome text := btrim(coalesce(p_nome, '')); texto text := btrim(coalesce(p_texto, ''));
begin
  l := link_vale(p_token);
  if l.token is null then return jsonb_build_object('erro', 'link'); end if;
  if length(nome) not between 2 and 60 then return jsonb_build_object('erro', 'nome'); end if;
  select * into d from docs where col = 'cron' and dados->>'c' = l.cron and dados ? 'n' and (dados->>'n')::int = p_n for update;
  if not found then return jsonb_build_object('erro', 'post'); end if;
  if d.rev <> p_rev then return jsonb_build_object('erro', 'mudou'); end if;
  if p_acao = 'aprova' then
    d.dados := d.dados || jsonb_build_object('st', 'ok', 'por', nome, 'em', agora);
  elsif p_acao = 'ajuste' then
    if length(texto) not between 1 and 1000 then return jsonb_build_object('erro', 'texto'); end if;
    if jsonb_array_length(coalesce(d.dados->'com', '[]')) >= 60 then return jsonb_build_object('erro', 'muitos'); end if;
    d.dados := d.dados || jsonb_build_object('st', 'aj', 'por', nome, 'em', agora, 'com', coalesce(d.dados->'com', '[]') || jsonb_build_array(jsonb_build_object('q', nome, 'p', 'cliente', 't', texto, 'em', agora)));
  else return jsonb_build_object('erro', 'acao'); end if;
  update docs set dados = d.dados, rev = rev + 1, em = clock_timestamp(), por = 'cliente: ' || nome where col = 'cron' and id = d.id;
  insert into historico (quem, acao, alvo, extra) values ('cliente: ' || nome, p_acao, d.id, jsonb_build_object('rev', d.rev, 'texto', nullif(texto, '')));
  return jsonb_build_object('ok', true);
end $$;

create function cliente_conclui(p_token text, p_nome text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare l links; nome text := btrim(coalesce(p_nome, ''));
begin
  l := link_vale(p_token);
  if l.token is null then return jsonb_build_object('erro', 'link'); end if;
  if length(nome) not between 2 and 60 then return jsonb_build_object('erro', 'nome'); end if;
  if exists (select 1 from docs where col = 'cron' and dados->>'c' = l.cron and dados ? 'n' and dados->>'st' in ('pend', 'feito')) then return jsonb_build_object('erro', 'falta'); end if;
  insert into docs (col, id, dados, por) values ('cron', l.cron || '-fim', jsonb_build_object('c', l.cron, 'quem', nome, 'em', to_char(clock_timestamp() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')), 'cliente: ' || nome)
  on conflict (col, id) do update set dados = excluded.dados, rev = docs.rev + 1, em = clock_timestamp(), por = excluded.por;
  insert into historico (quem, acao, alvo) values ('cliente: ' || nome, 'concluiu', l.cron);
  return jsonb_build_object('ok', true);
end $$;

create function cliente_arte(p_token text, p_arte text) returns boolean language plpgsql stable security definer set search_path = public, pg_temp as $$
declare l links;
begin
  l := link_vale(p_token);
  return l.token is not null and exists (select 1 from docs where col = 'cron' and dados->>'c' = l.cron and dados->'artes' @> jsonb_build_array(jsonb_build_object('id', p_arte)));
end $$;

-- Só o servidor chama as funções.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Imagens dos posts: pasta privada, entregue só pelo servidor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artes', 'artes', false, 6291456, array['image/jpeg', 'image/png', 'image/webp']) on conflict (id) do nothing;
