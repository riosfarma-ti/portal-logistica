# RIOSFARMA · Portal da Logística

- `public/index.html`: o portal (site estático publicado na Vercel).
- `docs/`: documentação por página (PRD, Prisma, fluxos, tokens, componentes). Veja [docs/README.md](docs/README.md).

## Publicação na Vercel

1. Na Vercel: **Add New → Project → Import** `riosfarma-ti/portal-logistica`.
2. Framework Preset: **Other**. Não é preciso alterar Build Command nem Output Directory: o [vercel.json](vercel.json) já define a pasta `public`.
3. Deploy. Cada push no `main` publica de novo.

## Dados e usuários (Supabase)

O portal guarda login e registros no Supabase (projeto `portal-logistica`). Configuração pública em [scripts/nuvem.json](scripts/nuvem.json) (URL e chave **publicável**; a chave secreta nunca entra no site).

- **Banco:** [supabase/migrations](supabase/migrations). Tabela `perfis` (perfil e módulos de cada usuário) e `dados` (um bloco por módulo, com versão). As regras (RLS) só deixam cada usuário ler e gravar os módulos liberados para ele.
- **Usuários:** o master cadastra em **Acesso Master → Usuários e permissões**, que chama a Edge Function [usuarios](supabase/functions/usuarios/index.ts). O login vira um e-mail interno `<login>@portal.riosfarma.com.br` (nenhum e-mail é enviado).
- **Salvamento:** cada alteração vai para o banco em menos de 1 segundo (selo no cabeçalho). Se duas pessoas alterarem o mesmo módulo ao mesmo tempo, quem salvar depois recebe um aviso para escolher entre carregar a versão da nuvem ou manter a sua. A cada minuto o portal avisa se outra pessoa alterou algo.
- **Migração:** no protótipo antigo, em cada módulo, **Backup e dados → Baixar backup**; no site, entre como master e restaure cada backup em **Backup e dados**. Se um navegador já tinha dados neste site e a nuvem ainda está vazia para aquele módulo, ele os envia ao entrar.
- **Anexos do agendamento** continuam guardados só no navegador onde foram anexados (fase 2: Supabase Storage).

Modo antigo (tudo no navegador, sem login no servidor): `$env:MODO='local'; node scripts/build-site.js`. Só nesse modo valem os usuários pré-cadastrados de `scripts/usuarios.local.json` (`node scripts/criar-usuarios.js`).

## Atualizar o site a partir do protótipo

Depois de editar o HTML original em `E:\Projeto de IA`:

```powershell
node scripts/build-site.js
```

O script gera `public/index.html` sem as bases embutidas (falha se alguma sobrar) e, no modo nuvem, coloca a camada de login e salvamento ([scripts/nuvem](scripts/nuvem)). Para ver localmente, use a configuração `site` do `.claude/launch.json` (http://localhost:4175).
