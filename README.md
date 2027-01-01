# Trimestra

Source-available dashboard for freelancers and the self-employed in Spain: invoices, quotes, expenses and quarterly taxes (VAT, IGIC and IRPF). Self-host it with Docker or use the hosted version.

> **Status:** early release. You can use it today, and new features are added often. It does **not** send invoice records to the Spanish Tax Agency (Verifactu): check whether that is mandatory for you before invoicing with it.

## Features

- **Invoices and quotes**: VAT or IGIC, IRPF withholding, PDF export, and quotes that turn into invoices.
- **Email and payments**: send invoices by email with the PDF attached, and record full or partial payments.
- **Clients and expenses**: keep them in one place and search across everything.
- **Import from Excel or CSV**: bring in existing invoices, quotes, expenses and clients, and review them before saving.
- **Quarterly taxes**: income and expense summary, estimates for the quarterly returns (VAT, IGIC and IRPF) and a filing calendar. The estimates are a guide; Trimestra does not file returns.
- **AI agents**: connect Claude, Cursor and others with a personal key, read-only or with permission to prepare drafts.
- **Client portal**: clients open it from the invoice email, see and download their invoices and quotes, and accept or reject quotes. Part of the Pro plan in the hosted version.
- **Receipts**: add an expense from a photo or PDF of the receipt, which is kept with the expense. With an Anthropic API key, Trimestra also reads the supplier, date and amounts. Part of the Pro plan in the hosted version.
- **Contracts**: start from a template, pick a client and their details fill themselves in. Download the PDF, email it and keep the signed copy. You can write your own templates.
- **Account security**: two-step verification by email.

What is new is listed at [trimestra.danoglez.dev/novedades](https://trimestra.danoglez.dev/novedades) (in Spanish).

## Ways to use it

| Option | For |
|---|---|
| **Demo** | [trimestra-demo.danoglez.dev](https://trimestra-demo.danoglez.dev): try it with sample data, no sign-up needed. It resets every day. |
| **Hosted** | [trimestra.danoglez.dev](https://trimestra.danoglez.dev): we run and maintain it. Paid, with a 14-day free trial. |
| **Self-hosted** | Free: [install it on your own server](https://trimestra.danoglez.dev/instalar) with Docker. |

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

### Importing spreadsheets

Settings → Import reads `.xlsx` and `.csv` files in the browser and saves only what the person reviews. The formats it recognises are in [`apps/web/src/lib/import`](apps/web/src/lib/import): one sheet per invoice or quote (`document-sheet.ts`), yearly expense summaries by month (`monthly-sheet.ts`) and lists (`table-sheet.ts`).

### AI agents

People can connect Claude, Cursor and other AI agents to their data with a personal key. The user guide is at `/agentes`; how it works and how to extend it, in [docs/ai-agents.md](docs/ai-agents.md).

## License

Trimestra is **source-available** under the [Functional Source License, Version 1.1, ALv2 Future License (FSL-1.1-ALv2)](LICENSE.md).

- ✅ You can read the code, self-host it for free and use it to run your own business, including invoicing your clients.
- ✅ You can modify it for your own use.
- ❌ You cannot sell it, offer it as a hosted service to others, or build a competing product with it.
- 🔓 Two years after each release, that version becomes available under the Apache License 2.0.

If you are unsure whether your use is allowed, open a discussion before using it.
