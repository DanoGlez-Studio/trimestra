# Trimestra

Source-available dashboard for freelancers and the self-employed in Spain: invoices, quotes, expenses, quarterly taxes (VAT, IGIC and IRPF) and a client portal. Self-host it with Docker or use the hosted version.

> **Status:** in design. There is no usable release yet.

## Planned features

- **Invoices and quotes**: numbering series, VAT or IGIC (including exemptions), IRPF withholding, PDF export, partial payments and recurring invoices.
- **Expenses**: add them from a photo or PDF of the receipt, with categories, tax-deductible flags and recurring subscriptions.
- **Quarterly taxes**: income and expense summary, estimates for the quarterly tax returns and a filing calendar.
- **Social Security**: self-employed contributions, including the flat-rate period.
- **Clients and client portal**: each client can view, download and pay their invoices, and accept quotes.
- **Contracts and documents**: fillable templates and an archive organised by year, quarter and client.

## Ways to use it

| Option | For |
|---|---|
| **Demo** | Trying it out with sample data, no sign-up needed. |
| **Hosted** | [trimestra.danoglez.dev](https://trimestra.danoglez.dev): we run and maintain it. |
| **Self-hosted** | Free: install it on your own server with Docker. |

## Development

Requirements: Node.js 22+, pnpm 10 and Docker.

```bash
pnpm install
docker compose -f docker-compose.dev.yml up -d   # MySQL 8.4 on port 3307
cp apps/web/.env.example apps/web/.env.local      # then set BETTER_AUTH_SECRET
pnpm --filter @trimestra/web db:migrate
pnpm --filter @trimestra/web db:seed               # demo workspace with sample data
pnpm dev
```

`TRIMESTRA_MODE` in `.env.local` chooses the edition: `demo` (sample data, no login), `selfhosted` or `hosted` (accounts required). Without an email provider, magic links are printed in the server log.

### Product news

`/novedades` (public) and `/app/novedades` show what is new and what is coming. When a change is worth telling users about, add an entry at the top of `NEWS` in [`apps/web/src/lib/news.ts`](apps/web/src/lib/news.ts), in Spanish and without technical terms. A new `id` turns on the unread dot in the app header. Keep `ROADMAP` in the same file up to date.

### AI agents

People can connect Claude, Cursor and other AI agents to their data with a personal key. The user guide is at `/agentes`; how it works and how to extend it, in [docs/ai-agents.md](docs/ai-agents.md).

## License

Trimestra is **source-available** under the [Functional Source License, Version 1.1, ALv2 Future License (FSL-1.1-ALv2)](LICENSE.md).

- ✅ You can read the code, self-host it for free and use it to run your own business, including invoicing your clients.
- ✅ You can modify it for your own use.
- ❌ You cannot sell it, offer it as a hosted service to others, or build a competing product with it.
- 🔓 Two years after each release, that version becomes available under the Apache License 2.0.

If you are unsure whether your use is allowed, open a discussion before using it.
