-- Portal da Logística · módulo "Conferência de devolução" (dev)
-- O portal deixa aqui os códigos dos produtos; o serviço do computador da logística consulta o Sistema Rios
-- (somente leitura) e responde. Cada usuário só vê os próprios pedidos. Nenhum XML ou PDF vem para cá.

alter table public.perfis drop constraint perfis_modulos_check;
alter table public.perfis add constraint perfis_modulos_check
  check (modulos <@ array['nfd','cli','ag','rh','emb1','emb2','emb3','pul','col','dev']);

create table public.devolucao_consulta (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  codigos    bigint[]    not null check (
    array_ndims(codigos) = 1 and cardinality(codigos) between 1 and 30 and array_position(codigos, null) is null
    and 0 < all (codigos) and 9999999999 >= all (codigos)),
  estado     text        not null default 'pendente' check (estado in ('pendente', 'fazendo', 'ok', 'erro')),
  resposta   jsonb,
  mensagem   text        not null default '',
  criado_em  timestamptz not null default now()
);
comment on table public.devolucao_consulta is 'Pedidos de tributação de devolução ao Sistema Rios. Apagados depois de 1 hora.';
create index devolucao_consulta_user_idx on public.devolucao_consulta (user_id);
create index devolucao_consulta_criado_idx on public.devolucao_consulta (criado_em);
alter table public.devolucao_consulta enable row level security;

create policy "devolucao: lê os próprios pedidos"
  on public.devolucao_consulta for select to authenticated
  using (user_id = (select auth.uid()) and (select private.pode_acessar('dev')));
create policy "devolucao: pede quem tem o módulo"
  on public.devolucao_consulta for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.pode_acessar('dev')));

-- só os códigos são informados por quem pede; o resto é do servidor
revoke all on public.devolucao_consulta from public, anon, authenticated;
grant select, insert (codigos) on public.devolucao_consulta to authenticated;

-- Serviço: dá sinal de vida, apaga os pedidos antigos e pega o próximo (nulo se não houver).
-- Usa a mesma chave do serviço do WMS (private.conferir_servico_wms).
alter table private.wms_servico add column devolucao_visto_em timestamptz not null default '-infinity';

create function public.devolucao_servico_consultar(p_chave text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v jsonb;
begin
  perform private.conferir_servico_wms(p_chave);
  update private.wms_servico set devolucao_visto_em = now() where devolucao_visto_em < now() - interval '10 seconds';
  delete from public.devolucao_consulta where criado_em < now() - interval '1 hour';
  update public.devolucao_consulta c set estado = 'fazendo'
   where c.id = (select d.id from public.devolucao_consulta d
                  where d.estado = 'pendente' and d.criado_em > now() - interval '2 minutes'
                  order by d.criado_em limit 1 for update skip locked)
  returning jsonb_build_object('id', c.id, 'codigos', c.codigos) into v;
  return v;
end
$$;

create function public.devolucao_servico_responder(p_chave text, p_id uuid, p_resposta jsonb, p_mensagem text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_ok boolean := coalesce(jsonb_typeof(p_resposta -> 'produtos') = 'array', false);
begin
  perform private.conferir_servico_wms(p_chave);
  update public.devolucao_consulta
     set estado = case when v_ok then 'ok' else 'erro' end,
         resposta = case when v_ok then p_resposta end,
         mensagem = left(coalesce(p_mensagem, ''), 300)
   where id = p_id and estado = 'fazendo';
end
$$;
revoke all on function public.devolucao_servico_consultar(text) from public, anon, authenticated;
revoke all on function public.devolucao_servico_responder(text, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.devolucao_servico_consultar(text) to anon;
grant execute on function public.devolucao_servico_responder(text, uuid, jsonb, text) to anon;

-- O portal pergunta se o serviço está ligado, para avisar na hora em vez de esperar.
create function private.servico_devolucao_ligado()
returns boolean language sql stable security definer set search_path = '' as $$
  select (select private.pode_acessar('dev'))
     and exists (select 1 from private.wms_servico s where s.devolucao_visto_em > now() - interval '40 seconds')
$$;
revoke all on function private.servico_devolucao_ligado() from public, anon;
grant execute on function private.servico_devolucao_ligado() to authenticated;

create function public.devolucao_servico_ligado()
returns boolean language sql stable security invoker set search_path = '' as $$
  select private.servico_devolucao_ligado()
$$;
revoke all on function public.devolucao_servico_ligado() from public, anon;
grant execute on function public.devolucao_servico_ligado() to authenticated;
