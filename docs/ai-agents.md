# AI agent access

People can connect an AI agent (Claude, Cursor, Codex…) to their workspace with a personal key. The agent talks to a remote [MCP](https://modelcontextprotocol.io) server at `/api/mcp`.

The user guide, in Spanish, is the public page `/agentes` (`apps/web/src/components/web/agents-guide.tsx`).

## Availability

| Edition | Keys |
|---|---|
| `demo` | None. The settings tab is visible, but no key can be created and `/api/mcp` answers 403. |
| `selfhosted` | Every account. |
| `hosted` | Every plan. Without an active subscription the agent can read but not write, as on the web. |

No environment variables are needed. The address shown to people is `BETTER_AUTH_URL` + `/api/mcp`.

## How a request is served

All paths are in `apps/web/src/`.

1. `lib/agents/authenticate.ts` checks the key **on every request**: it exists, has not expired, its person is still a member of its workspace and has accepted the current terms.
2. `lib/agents/server.ts` applies the request limit and runs the rest as that person.
3. `lib/agents/identity.ts` keeps the identity on the server (`AsyncLocalStorage`) for the length of the request. `getCurrentWorkspace` returns it, so every query and write is limited to that workspace without any agent-specific code.
4. Read tools call `lib/data`. Write tools call the same server actions as the web, which check the key's permission, the person's role and the subscription.

The server is stateless: no MCP sessions, no streams left open, no cookies. It is built with the official SDK and serves both the 2026-07-28 protocol and the earlier ones.

## Keys

- Format: `trimestra_` followed by 256 random bits in base64url. Table: `agent_tokens`.
- Only the SHA-256 is stored, plus the last four characters to tell keys apart. The key is returned once, when it is created.
- Every key has a name, a scope (`read` or `write`) and an expiry (30, 90 or 365 days). `last_used_at` is updated at most once a minute.
- Revoking deletes the row. It takes effect on the next request.
- Up to 20 keys per person and workspace. Each person sees and revokes only their own.
- A password reset signs out every session but **does not** revoke keys.

## Tools

Amounts are euros with up to two decimals; dates are `YYYY-MM-DD`. Unknown arguments are rejected.

| Tool | Scope | What it does |
|---|---|---|
| `get_profile` | read | Fiscal profile, today's date, tax rates, expense categories, whether it can write |
| `list_clients` | read | Clients, with search |
| `list_invoices`, `get_invoice` | read | Invoices with status and pending amount; one invoice in full |
| `list_quotes` | read | Quotes with lines and totals |
| `list_expenses` | read | Expenses, with totals |
| `get_tax_estimate` | read | Quarterly estimate (VAT or IGIC, and model 130) |
| `create_client`, `update_client` | write | Clients |
| `create_expense`, `update_expense` | write | Expenses |
| `create_quote` | write | Quote, as a draft |
| `create_invoice_draft`, `update_invoice_draft` | write | Draft invoice, without a number |

Not available on purpose: issuing, emailing, voiding, deleting, recording payments, the fiscal profile, keys, account security and the subscription. The actions that manage the account (`requirePerson`, `requireOwner`, billing) also refuse agents by themselves, in case a tool ever calls them by mistake.

## Limits and errors

| Case | Answer |
|---|---|
| Missing, unknown, revoked or expired key | HTTP 401 with `WWW-Authenticate: Bearer` |
| Demo edition; new terms not accepted yet | HTTP 403 |
| More than 120 requests a minute with one key | HTTP 429 with `Retry-After` |
| Body over 256 KB | HTTP 413 |
| More than 60 tool calls a minute with one key | Tool error that says how long to wait |
| No permission, no subscription, invalid data | Tool error that the agent can explain |
| Unexpected error | Generic tool error; the details only go to the server log |

The counters live in memory, so they are per process. Each installation runs one; with several replicas, move them to the database or Redis.

## Adding a tool

1. Register it with `addTool` in `read-tools.ts` or `write-tools.ts` (with `writes: true`). Titles and descriptions are in Spanish: some clients show them to the person.
2. Read through `lib/data` and write through a server action. Never query the database from a tool.
3. Choose the returned fields one by one in `views.ts`.
4. Add it to the list in `agents.test.ts`, to the table above and, if people should know, to the guide.

Anything final or that reaches a third party needs a decision from the product owner first.

## Trying it

```bash
claude mcp add --transport http trimestra http://localhost:3000/api/mcp --header "Authorization: Bearer $TRIMESTRA_KEY"
```

```bash
curl -s http://localhost:3000/api/mcp \
  -H "Authorization: Bearer $TRIMESTRA_KEY" \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_profile","arguments":{}}}'
```

The tests in `agents.test.ts` always run. Those in `agents.db.test.ts` need an empty, disposable MySQL and are skipped without it:

```bash
TEST_DATABASE_URL=mysql://USER:PASSWORD@127.0.0.1:PORT/DATABASE pnpm --filter @trimestra/web test
```

## Not supported yet

- **OAuth.** The ChatGPT website cannot use a key: it only connects with OAuth. Better Auth has an OAuth provider for MCP that could reuse the same tools and identity, with a consent page. Once the server announces OAuth, some clients may ignore a configured key, so check the existing connections then.
- **REST API.** The tools are thin, so it could share `lib/data` and the server actions.

## In production

AI services call `/api/mcp` from their own servers, without a browser. If a proxy or firewall in front of Trimestra challenges bots (for example Cloudflare's bot protection), exclude that path; the key is what protects it.
