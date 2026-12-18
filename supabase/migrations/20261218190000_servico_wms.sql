-- Portal da Logística · o serviço do WMS atende os pedidos dos coletores sem navegador aberto.
-- O serviço se identifica por uma chave própria (aqui só fica o hash). Com ela consegue apenas: ver o pedido,
-- ler e gravar os dados do Estoque e Pulmão e responder. Para cancelar: delete from private.wms_servico.

create table private.wms_servico (
  id         smallint    primary key default 1 check (id = 1),
  chave_hash text        not null,
  visto_em   timestamptz not null default '-infinity'
);
comment on table private.wms_servico is 'Hash da chave do serviço local do WMS e a última vez que ele deu sinal.';
alter table private.wms_servico enable row level security;
revoke all on private.wms_servico from public, anon, authenticated;

create function private.conferir_servico_wms(p_chave text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_chave is null or not exists (
    select 1 from private.wms_servico s
    where s.chave_hash = encode(sha256(convert_to(p_chave, 'UTF8')), 'hex')
  ) then
    raise exception 'chave_invalida' using errcode = '42501';
  end if;
end
$$;
revoke all on function private.conferir_servico_wms(text) from public, anon, authenticated;

-- Dá sinal de vida e pega o pedido que estiver esperando. O estoque só volta se a versão for outra.
create function public.wms_servico_consultar(p_chave text, p_versao integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_por text;
begin
  perform private.conferir_servico_wms(p_chave);
  update private.wms_servico set visto_em = now() where visto_em < now() - interval '10 seconds';

  if not exists (select 1 from public.wms_pedido where estado = 'pendente' and pedido_em > now() - interval '2 minutes') then
    return jsonb_build_object('pedido', false);
  end if;
  update public.wms_pedido set estado = 'fazendo' where id = 1 and estado = 'pendente' returning pedido_por into v_por;
  if not found then return jsonb_build_object('pedido', false); end if;

  return jsonb_build_object('pedido', true, 'por', v_por, 'dados', (
    select coalesce(jsonb_object_agg(d.chave, jsonb_build_object('versao', d.versao,
      'conteudo', case when d.chave = 'riosfarma.pulmao.estoque.v1' and d.versao = p_versao then null else d.conteudo end)), '{}'::jsonb)
    from public.dados d where d.chave in ('riosfarma.pulmao.v1', 'riosfarma.pulmao.estoque.v1')));
end
$$;

-- Grava um dos dois blocos do Estoque e Pulmão, com controle de versão. Devolve a versão nova.
create function public.wms_servico_gravar(p_chave text, p_bloco text, p_conteudo text, p_versao integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_nova integer;
begin
  perform private.conferir_servico_wms(p_chave);
  if p_bloco not in ('riosfarma.pulmao.v1', 'riosfarma.pulmao.estoque.v1') or p_bloco is null then
    raise exception 'bloco_invalido' using errcode = '22023';
  end if;
  if p_conteudo is null or length(p_conteudo) > 10000000 or (p_conteudo::jsonb ->> 'app') is distinct from 'RIOSFARMA-PULMAO' then
    raise exception 'conteudo_invalido' using errcode = '22023';
  end if;
  if p_versao = 0 then
    insert into public.dados (chave, conteudo, versao) values (p_bloco, p_conteudo, 1)
    on conflict (chave) do nothing returning versao into v_nova;
  else
    update public.dados set conteudo = p_conteudo, versao = versao + 1
    where chave = p_bloco and versao = p_versao returning versao into v_nova;
  end if;
  if v_nova is null then raise exception 'conflito' using errcode = 'P0001'; end if;
  return v_nova;
end
$$;

create function public.wms_servico_responder(p_chave text, p_ok boolean, p_mensagem text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.conferir_servico_wms(p_chave);
  update public.wms_pedido
     set estado = case when p_ok then 'ok' else 'erro' end, mensagem = left(coalesce(p_mensagem, ''), 300)
   where id = 1 and estado = 'fazendo';
end
$$;

revoke all on function public.wms_servico_consultar(text, integer) from public, anon, authenticated;
revoke all on function public.wms_servico_gravar(text, text, text, integer) from public, anon, authenticated;
revoke all on function public.wms_servico_responder(text, boolean, text) from public, anon, authenticated;
grant execute on function public.wms_servico_consultar(text, integer) to anon;
grant execute on function public.wms_servico_gravar(text, text, text, integer) to anon;
grant execute on function public.wms_servico_responder(text, boolean, text) to anon;

-- O coletor pergunta se o serviço está ligado, para avisar na hora em vez de esperar.
create function private.servico_wms_ligado()
returns boolean language sql stable security definer set search_path = '' as $$
  select ((select private.pode_acessar('pul')) or (select private.pode_acessar('col')))
     and exists (select 1 from private.wms_servico s where s.visto_em > now() - interval '40 seconds')
$$;
revoke all on function private.servico_wms_ligado() from public, anon;
grant execute on function private.servico_wms_ligado() to authenticated;

create function public.wms_servico_ligado()
returns boolean language sql stable security invoker set search_path = '' as $$
  select private.servico_wms_ligado()
$$;
revoke all on function public.wms_servico_ligado() from public, anon;
grant execute on function public.wms_servico_ligado() to authenticated;
