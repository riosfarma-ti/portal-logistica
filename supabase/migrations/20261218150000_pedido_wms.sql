-- Portal da Logística · pedido de atualização do estoque feito pelo coletor
-- O aparelho não alcança o serviço do WMS; ele deixa o pedido aqui e um computador com o portal aberto
-- consulta o WMS (só leitura), salva o estoque e responde. Uma única linha: vale o último pedido.

create table public.wms_pedido (
  id          smallint    primary key default 1 check (id = 1),
  estado      text        not null check (estado in ('pendente', 'fazendo', 'ok', 'erro')),
  mensagem    text        not null default '' check (char_length(mensagem) <= 300),
  pedido_em   timestamptz not null default now(),
  pedido_por  text        not null default '',
  mudou_em    timestamptz not null default now()
);
comment on table public.wms_pedido is 'Último pedido de atualização do estoque do WMS e a resposta do computador que consulta.';
alter table public.wms_pedido enable row level security;

create policy "wms_pedido: lê quem usa o estoque"
  on public.wms_pedido for select to authenticated
  using ((select private.pode_acessar('pul')) or (select private.pode_acessar('col')));
create policy "wms_pedido: pede quem usa o estoque"
  on public.wms_pedido for insert to authenticated
  with check ((select private.pode_acessar('pul')) or (select private.pode_acessar('col')));
create policy "wms_pedido: pede ou responde quem usa o estoque"
  on public.wms_pedido for update to authenticated
  using ((select private.pode_acessar('pul')) or (select private.pode_acessar('col')))
  with check ((select private.pode_acessar('pul')) or (select private.pode_acessar('col')));

revoke all on public.wms_pedido from anon, authenticated;
grant select, insert, update on public.wms_pedido to authenticated;

-- horários e nome sempre definidos pelo servidor
create function private.carimbar_wms_pedido()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.mudou_em := now();
  if new.estado = 'pendente' then
    new.pedido_em  := now();
    new.mensagem   := '';
    new.pedido_por := coalesce((select p.nome from public.perfis p where p.user_id = (select auth.uid())), '');
  elsif tg_op = 'UPDATE' then
    new.pedido_em  := old.pedido_em;
    new.pedido_por := old.pedido_por;
  end if;
  return new;
end
$$;
revoke all on function private.carimbar_wms_pedido() from public, anon;
grant execute on function private.carimbar_wms_pedido() to authenticated;
create trigger wms_pedido_carimbo before insert or update on public.wms_pedido
  for each row execute function private.carimbar_wms_pedido();
