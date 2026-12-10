# RIOSFARMA · Portal da Logística

- `public/index.html`: o portal (site estático publicado na Vercel).
- `docs/`: documentação por página (PRD, Prisma, fluxos, tokens, componentes). Veja [docs/README.md](docs/README.md).

## Publicação na Vercel

1. Na Vercel: **Add New → Project → Import** `riosfarma-ti/portal-logistica`.
2. Framework Preset: **Other**. Não é preciso alterar Build Command nem Output Directory: o [vercel.json](vercel.json) já define a pasta `public`.
3. Deploy. Cada push no `main` publica de novo.

## Dados

O site publicado **não contém dados**. As bases reais embutidas no protótipo (NFD, clientes, agendamentos e colaboradores) são removidas na geração do site. Os registros ficam no navegador de cada usuário (`localStorage`):

1. No protótipo antigo (arquivo aberto no computador), em cada módulo: **Backup e dados → Baixar backup / Salvar cópia**.
2. No site publicado: crie o usuário master e restaure cada backup em **Backup e dados**.

Cada navegador/computador tem a sua própria base. Para passar dados de um para outro, use o backup.

## Usuários pré-cadastrados

Sem isso, cada navegador novo abre em "Primeiro acesso". Para que o site já venha com o master (e, se quiser, os demais usuários):

1. Rode o assistente e responda às perguntas (a senha não aparece na tela):
   ```powershell
   node scripts/criar-usuarios.js
   ```
   Ele grava `scripts/usuarios.local.json` e já gera o `public/index.html`.
   Alternativa manual: copie `scripts/usuarios.exemplo.json` para `scripts/usuarios.local.json`, preencha nome, login, senha, perfil (`master` ou `operador`) e, para operadores, `modulos` (`nfd`, `cli`, `ag`, `rh`, `emb1`, `emb2`, `emb3`), e rode `node scripts/build-site.js`.
2. Faça commit e push de `public/index.html`.

- `usuarios.local.json` está no `.gitignore`: as senhas nunca vão para o GitHub. No site vai só o hash.
- Em cada navegador, o portal acrescenta os usuários do arquivo que ainda não existem ali (pelo login). Usuários já existentes não são alterados.
- Usuários criados depois em "Usuários e permissões" existem só no navegador onde foram criados. Para valerem em todos, coloque-os no arquivo e gere o site de novo.
- O hash fica público no HTML: use senhas fortes (12+ caracteres, misturando letras, números e símbolos).

## Atualizar o site a partir do protótipo

Depois de editar o HTML original em `E:\Projeto de IA`:

```powershell
node scripts/build-site.js
```

O script gera `public/index.html` sem as bases embutidas e falha se alguma sobrar. Para ver localmente, use a configuração `site` do `.claude/launch.json` (http://localhost:4175).
