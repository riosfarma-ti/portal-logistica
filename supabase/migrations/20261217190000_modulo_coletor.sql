-- Portal da Logística · módulo "Coletor" (col)
-- O Coletor lê o estoque do Estoque e Pulmão (sem poder alterar) e grava só as marcas de "Feito",
-- uma linha por sugestão e dia, para vários aparelhos marcarem ao mesmo tempo.

alter table public.perfis drop constraint perfis_modulos_check;
alter table public.perfis add constraint perfis_modulos_check
  check (modulos <@ array['nfd','cli','ag','rh','emb1','emb2','emb3','pul','col']);

-- leitura do estoque por quem só tem o Coletor; criar e alterar continuam exigindo 'pul'
create policy "dados: coletor lê o estoque"
  on public.dados for select to authenticated
  using (modulo = 'pul' and (select private.pode_acessar('col')));

create table public.coletor_feitos (
  dia   date        not null,
  chave text        not null check (char_length(chave) between 1 and 300),
  feito boolean     not null,
  em    timestamptz not null default now(),
  por   text        not null default '',
  primary key (dia, chave)
);
comment on table public.coletor_feitos is 'Sugestões marcadas como feitas no Coletor, por dia do estoque.';
alter table public.coletor_feitos enable row level security;

create policy "coletor: lê quem tem o módulo"
  on public.coletor_feitos for select to authenticated
  using ((select private.pode_acessar('col')));
create policy "coletor: marca quem tem o módulo"
  on public.coletor_feitos for insert to authenticated
  with check ((select private.pode_acessar('col')));
create policy "coletor: altera quem tem o módulo"
  on public.coletor_feitos for update to authenticated
  using ((select private.pode_acessar('col')))
  with check ((select private.pode_acessar('col')));

revoke all on public.coletor_feitos from anon, authenticated;
grant select, insert, update on public.coletor_feitos to authenticated;

-- quem marcou é definido pelo servidor; relógio adiantado do aparelho não vale
create function private.carimbar_coletor()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.por := coalesce((select p.nome from public.perfis p where p.user_id = (select auth.uid())), '');
  new.em  := least(coalesce(new.em, now()), now());
  return new;
end
$$;
revoke all on function private.carimbar_coletor() from public, anon;
grant execute on function private.carimbar_coletor() to authenticated;
create trigger coletor_feitos_carimbo before insert or update on public.coletor_feitos
  for each row execute function private.carimbar_coletor();
