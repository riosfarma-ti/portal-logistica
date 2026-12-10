# Ícones · Lucide

O protótipo usa glifos Unicode (▦ ＋ ☷ …). Na versão de produção eles viram ícones Lucide, com traço de 2px, tamanho 16px no menu e nas ações e 20–24px em cards.

```bash
npm i lucide-react          # React
# ou SVG estático: npm i lucide-static  →  node_modules/lucide-static/icons/<nome>.svg
```

```tsx
import { LayoutDashboard } from "lucide-react";
<LayoutDashboard className="size-4" strokeWidth={2} aria-hidden />
```

SVG base de todo ícone Lucide (o conteúdo interno vem de `lucide-static/icons/<nome-kebab>.svg`):

```html
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
     fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
     class="lucide lucide-<nome-kebab>" aria-hidden="true"><!-- paths --></svg>
```

## Mapa glifo → Lucide

| Glifo | Uso no protótipo | Lucide (React) | kebab (SVG) |
|---|---|---|---|
| ▦ | Dashboard / Painel / Agenda / Estoque | `LayoutDashboard` | `layout-dashboard` |
| ＋ | Nova ocorrência / Novo / Entradas | `Plus` / `CirclePlus` | `plus` / `circle-plus` |
| − | Saídas | `Minus` / `CircleMinus` | `circle-minus` |
| ☷ | Acompanhamento / listas / cadastros | `ListChecks` | `list-checks` |
| ▥ | Gráficos e indicadores | `ChartColumn` | `chart-column` |
| ◔ | KPIs | `ChartPie` | `chart-pie` |
| ⚙ | Motivos e status (cadastros) | `Settings2` | `settings-2` |
| ⇄ | Backup e dados | `DatabaseBackup` | `database-backup` |
| ⇆ | Mercadorias com vendedores | `ArrowLeftRight` | `arrow-left-right` |
| ⚑ | Fornecedores / Lotações | `Building2` / `Flag` | `building-2` / `flag` |
| ◇ | Funções | `BriefcaseBusiness` | `briefcase-business` |
| ⌬ | Organograma | `Network` | `network` |
| ▤ | Quadro de lotação | `TableProperties` | `table-properties` |
| ✦ | Aniversariantes | `Cake` | `cake` |
| ☀ | Controle de férias | `TreePalm` | `tree-palm` |
| ⏲ | Controle de jornada | `Clock` | `clock` |
| ％ | Reajuste anual | `Percent` | `percent` |
| ❄ | Embalagens · Isopor | `Snowflake` | `snowflake` |
| ▣ | Embalagens · Caixa | `Package` | `package` |
| — | Embalagens · Fita/Etiqueta | `Tag` | `tag` |
| — | Devolução a fornecedores | `PackageX` | `package-x` |
| — | Devolução de clientes | `Undo2` | `undo-2` |
| — | Agendamento de recebimento | `CalendarClock` | `calendar-clock` |
| — | Gestão de pessoas | `Users` | `users` |
| — | Acesso master | `ShieldCheck` | `shield-check` |
| ↓ / ⇩ | Exportar / baixar | `Download` | `download` |
| ↑ / ⇪ | Importar / restaurar | `Upload` | `upload` |
| ▤ | Arquivo CSV / Excel | `FileSpreadsheet` | `file-spreadsheet` |
| — | Arquivo JSON | `FileJson` | `file-json` |
| ⚠ | Apagar dados / alerta | `TriangleAlert` | `triangle-alert` |
| ✕ | Fechar dialog | `X` | `x` |
| → | Ver todas / navegar | `ArrowRight` | `arrow-right` |
| ✎ | Editar / renomear | `Pencil` | `pencil` |
| — | Excluir | `Trash2` | `trash-2` |
| — | Pesquisar | `Search` | `search` |
| — | Limpar filtros | `FilterX` | `filter-x` |
| — | Histórico | `History` | `history` |
| — | E-mail ao fiscal | `Mail` | `mail` |
| — | Anexo | `Paperclip` | `paperclip` |
| — | Caminhão / transportadora | `Truck` | `truck` |
| — | Laboratório | `FlaskConical` | `flask-conical` |
| — | Usuário / sair | `UserRound` / `LogOut` | `user-round` / `log-out` |
| — | Mostrar senha | `Eye` / `EyeOff` | `eye` / `eye-off` |
| — | Ocultar salário | `EyeOff` | `eye-off` |
| ★ | Avaliação de nível | `Star` | `star` |
| — | Médico / atestado | `Stethoscope` | `stethoscope` |
| ● | Dados locais / online | `CircleDot` | `circle-dot` |
| — | Sucesso | `CircleCheck` | `circle-check` |
| — | Erro | `CircleAlert` | `circle-alert` |
| — | Calendário | `CalendarDays` | `calendar-days` |
