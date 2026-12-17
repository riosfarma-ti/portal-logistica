-- Portal da Logística · módulo "Estoque e Pulmão" (pul)
-- Duas chaves novas: configurações/cadastros do módulo e o estoque do último relatório aplicado.

create or replace function private.modulo_da_chave(p_chave text)
returns text language sql immutable set search_path = '' as $$
  select case p_chave
    when 'riosfarma.nfd.v2'            then 'nfd'
    when 'riosfarma.cli.v2'            then 'cli'
    when 'riosfarma.cli.mail'          then 'cli'
    when 'riosfarma.cli.goods.v1'      then 'cli'
    when 'riosfarma.agenda.v2'         then 'ag'
    when 'riosfarma.pessoas.v1'        then 'rh'
    when 'riosfarma.emb.v1'            then 'emb1'
    when 'riosfarma.emb.c2.v1'         then 'emb2'
    when 'riosfarma.emb.c3.v1'         then 'emb3'
    when 'riosfarma.emb.names.v3'      then 'emb'
    when 'riosfarma.pulmao.v1'         then 'pul'
    when 'riosfarma.pulmao.estoque.v1' then 'pul'
  end
$$;

alter table public.perfis drop constraint perfis_modulos_check;
alter table public.perfis add constraint perfis_modulos_check
  check (modulos <@ array['nfd','cli','ag','rh','emb1','emb2','emb3','pul']);
