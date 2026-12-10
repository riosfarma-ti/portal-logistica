-- Portal da Logística · dados na nuvem (fase 1)
-- Cada módulo continua guardando seus dados como um bloco (o mesmo conteúdo que
-- o portal gravava no navegador); o banco guarda esse bloco por chave, com versão.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- perfis
create table public.perfis (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  nome          text not null check (char_length(nome) between 1 and 80),
  login         text not null unique check (login ~ '^[a-z0-9._-]{3,40}$'),
  perfil        text not null check (perfil in ('master', 'operador')),
  modulos       text[] not null default '{}'
                check (modulos <@ array['nfd','cli','ag','rh','emb1','emb2','emb3']),
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table public.perfis is 'Usuários do portal: perfil (master/operador) e módulos liberados. Alterado só pela Edge Function "usuarios".';
alter table public.perfis enable row level security;

-- ---------------------------------------------------------------- funções auxiliares (schema privado, não exposto na API)
create function private.modulo_da_chave(p_chave text)
returns text language sql immutable set search_path = '' as $$
  select case p_chave
    when 'riosfarma.nfd.v2'       then 'nfd'
    when 'riosfarma.cli.v2'       then 'cli'
    when 'riosfarma.cli.mail'     then 'cli'
    when 'riosfarma.cli.goods.v1' then 'cli'
    when 'riosfarma.agenda.v2'    then 'ag'
    when 'riosfarma.pessoas.v1'   then 'rh'
    when 'riosfarma.emb.v1'       then 'emb1'
    when 'riosfarma.emb.c2.v1'    then 'emb2'
    when 'riosfarma.emb.c3.v1'    then 'emb3'
    when 'riosfarma.emb.names.v3' then 'emb'
  end
$$;

-- security definer: lê o perfil do próprio usuário sem depender das políticas de perfis
create function private.pode_acessar(p_modulo text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.user_id = (select auth.uid())
      and p.ativo
      and (p.perfil = 'master'
           or p_modulo = any (p.modulos)
           or (p_modulo = 'emb' and p.modulos && array['emb1','emb2','emb3']))
  )
$$;

create function private.eh_master()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.user_id = (select auth.uid()) and p.ativo and p.perfil = 'master'
  )
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

create policy "perfis: o próprio usuário ou master lê"
  on public.perfis for select to authenticated
  using (user_id = (select auth.uid()) or (select private.eh_master()));

revoke all on public.perfis from anon, authenticated;
grant select on public.perfis to authenticated;

-- ---------------------------------------------------------------- dados
create table public.dados (
  chave          text primary key check (private.modulo_da_chave(chave) is not null),
  modulo         text generated always as (private.modulo_da_chave(chave)) stored,
  conteudo       text not null,
  versao         integer not null default 1 check (versao >= 1),
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null
);
comment on table public.dados is 'Bloco de dados de cada módulo do portal (mesmo conteúdo que o navegador guardava), com versão para detectar edição simultânea.';
create index dados_atualizado_por_idx on public.dados (atualizado_por);
alter table public.dados enable row level security;

create policy "dados: lê quem tem o módulo"
  on public.dados for select to authenticated
  using (private.pode_acessar(modulo));
create policy "dados: cria quem tem o módulo"
  on public.dados for insert to authenticated
  with check (private.pode_acessar(modulo));
create policy "dados: altera quem tem o módulo"
  on public.dados for update to authenticated
  using (private.pode_acessar(modulo))
  with check (private.pode_acessar(modulo));

revoke all on public.dados from anon, authenticated;
grant select, insert, update on public.dados to authenticated;

-- autor e data sempre definidos pelo servidor
create function private.carimbar_dados()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_por := (select auth.uid());
  new.atualizado_em  := now();
  return new;
end
$$;
create trigger dados_carimbo before insert or update on public.dados
  for each row execute function private.carimbar_dados();

create function private.carimbar_perfis()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end
$$;
create trigger perfis_carimbo before update on public.perfis
  for each row execute function private.carimbar_perfis();

-- ---------------------------------------------------------------- salvar com controle de versão
-- p_versao = versão que o navegador carregou (0 quando ainda não existe no banco).
-- Devolve a nova versão; erro "conflito" se outra pessoa salvou antes.
create function public.salvar_dado(p_chave text, p_conteudo text, p_versao integer)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  v_mod  text := private.modulo_da_chave(p_chave);
  v_nova integer;
begin
  if v_mod is null then
    raise exception 'chave_invalida' using errcode = '22023';
  end if;
  if not private.pode_acessar(v_mod) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;

  if p_versao = 0 then
    insert into public.dados (chave, conteudo, versao)
    values (p_chave, p_conteudo, 1)
    on conflict (chave) do nothing
    returning versao into v_nova;
  else
    update public.dados
       set conteudo = p_conteudo, versao = versao + 1
     where chave = p_chave and versao = p_versao
    returning versao into v_nova;
  end if;

  if v_nova is null then
    raise exception 'conflito' using errcode = 'P0001';
  end if;
  return v_nova;
end
$$;
revoke all on function public.salvar_dado(text, text, integer) from public, anon;
grant execute on function public.salvar_dado(text, text, integer) to authenticated;

-- A Edge Function "usuarios" usa a chave secreta (papel service_role), que não
-- recebe permissão automática em tabelas novas neste projeto.
grant select, insert, update, delete on public.perfis to service_role;
grant select on public.dados to service_role;
