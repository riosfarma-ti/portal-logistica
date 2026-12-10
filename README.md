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

## Atualizar o site a partir do protótipo

Depois de editar o HTML original em `E:\Projeto de IA`:

```powershell
node scripts/build-site.js
```

O script gera `public/index.html` sem as bases embutidas e falha se alguma sobrar. Para ver localmente, use a configuração `site` do `.claude/launch.json` (http://localhost:4175).
