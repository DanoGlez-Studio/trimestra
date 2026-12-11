# Deployment

Every push to `main` deploys Trimestra to the server automatically.

## How it works

```
push to main ──► test ──► image ──► deploy
                 lint     build      POST Portainer webhook (demo)
                 typecheck push GHCR POST Portainer webhook (private)
                                       POST Portainer webhook (hosted)
                 tests
```

1. **test**: `pnpm lint`, `pnpm typecheck` and `pnpm test`. If anything fails, nothing is built or deployed.
2. **image**: builds `/Dockerfile` with Buildx (GitHub Actions cache) and pushes
   `ghcr.io/danoglez-studio/trimestra` with two tags: `latest` and the short commit SHA (7 characters, e.g. `d535f91`).
3. **deploy**: calls the Portainer webhook of each stack. Portainer pulls the new image (`pull_policy: always`) and recreates the container. A stack whose secret is empty is skipped.

The workflow is `.github/workflows/deploy.yml`. It also runs manually from the **Actions** tab (*Run workflow*). Only one deployment runs at a time (`concurrency`).

On start, the container applies database migrations; in demo mode it also loads the sample data and resets it every day at 00:00 (Europe/Madrid).

## Portainer stacks

All stacks use the same Git stack file, `deploy/docker-compose.portainer.yml`, and the same image:

| Stack | `TRIMESTRA_MODE` | Container (for Nginx Proxy Manager) |
|---|---|---|
| Demo | `demo` | `trimestra-demo:3000` |
| Private | `selfhosted` | `trimestra-selfhosted:3000` |
| Hosted | `hosted` | `trimestra-hosted:3000` |

No ports are published; Nginx Proxy Manager reaches the container through the external Docker network `edge`.

Environment variables set in each stack (values never go in the repo):

| Variable | Required | Notes |
|---|---|---|
| `TRIMESTRA_MODE` | yes | `demo`, `selfhosted` or `hosted`; also names the container |
| `DATABASE_URL` | yes, secret | `mysql://USER:PASSWORD@HOST:3306/DATABASE` |
| `BETTER_AUTH_SECRET` | yes, secret | `openssl rand -base64 32`, different per stack |
| `BETTER_AUTH_URL` | yes | exact public URL, e.g. `https://trimestra-demo.danoglez.dev` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` (secret), `SMTP_FROM` | no | without `SMTP_HOST` emails are only written to the log and new accounts do not have to confirm their address |
| `ADMIN_EMAILS` | hosted only | accounts that can open `/app/admin`, separated by commas; empty: nobody. Their own workspace is free: no subscription needed. The address must be confirmed |
| `TELEMETRY_DISABLED` | no | self-hosted only; `true` stops the anonymous daily ping |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | hosted only, secret | see [Subscriptions](#subscriptions-hosted-stack) |
| `STRIPE_AUTOMATIC_TAX` | no | default `true` (Stripe Tax); `false` charges prices without taxes |
| `ANTHROPIC_API_KEY` | no, secret | Pro: reads receipts (photos and PDFs) with Claude, up to 200 per workspace and month. Without it receipts are only stored |
| `TRUSTED_IP_HEADER` | no | default `cf-connecting-ip` (Cloudflare); header with the visitor's IP, used to limit sign-in attempts |
| `LEGAL_NAME`, `LEGAL_TAX_ID`, `LEGAL_ADDRESS`, `LEGAL_EMAIL`, `LEGAL_EMAIL_2`, `LEGAL_COURTS` | hosted only | owner shown in the legal pages; with all set, everybody must accept the terms. The texts are in `apps/web/src/lib/legal/content.ts` |
| `LEGAL_INVOICE_NOTE` | no | footer of the subscription invoices, e.g. the tax exemption |
| `SIGNUPS_CLOSED` | no | default `false`; `true` stops new accounts, existing ones keep working |
| `TZ` | no | default `Europe/Madrid` |
| `IMAGE_TAG` | no | default `latest`; set a short SHA to pin or roll back |

## Subscriptions (hosted stack)

Plans and prices live in `apps/web/src/components/billing/plans.ts`; Stripe holds the subscriptions and a copy is kept in the `subscriptions` table.

**While `STRIPE_SECRET_KEY` is empty, nothing is charged and every account has full access.** Once it is set, accounts without a subscription become read-only: they can still view and download their data. That includes accounts created before Stripe was enabled.

Set it up with **test** keys first, then repeat with live keys. Test and live customers are not interchangeable: empty the `subscriptions` table when switching.

1. In Stripe, activate **Tax** and add your tax registrations (or set `STRIPE_AUTOMATIC_TAX=false`). With automatic tax on and Stripe Tax not configured, the checkout fails instead of charging without taxes. Check with your tax adviser how VAT and IGIC apply.
2. Set `STRIPE_SECRET_KEY` in the stack and redeploy.
3. Create the products, prices and customer portal, from the container's console: `node ./scripts/stripe-setup.mjs`. Run it again whenever `plans.ts` changes; existing subscribers keep their price.
4. In **Developers › Webhooks**, add the endpoint `https://trimestra.danoglez.dev/api/stripe/webhook` with these events, and put its signing secret in `STRIPE_WEBHOOK_SECRET`:
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`, `invoice.paid`, `invoice.payment_failed`.
5. In **Settings › Billing › Subscriptions and emails**, choose to cancel the subscription when all payment retries fail. Until then the account keeps access with a warning.

### Discounts

Administrators (`ADMIN_EMAILS`) manage subscriptions and discount codes in `/app/admin`. Codes are Stripe promotion codes: there is nothing to configure, but a **restricted** `STRIPE_SECRET_KEY` also needs write access to *Coupons*, *Promotion codes* and *Subscriptions*.

- Create them in `/app/admin/codigos`, not in the Stripe dashboard: the app only accepts codes with its own mark (`metadata.app`), because the Stripe account may be shared with other products.
- The start date, "first subscription only" and one use per account are checked by the app, not by Stripe.

To test renewals and failed payments locally, forward events with `stripe listen --all-snapshot --forward-to localhost:3000/api/stripe/webhook`.

### Premium access

In `/app/admin`, open a person to give them everything for free, with or without an end date, and to take it away. It is stored in `premium_grants`, not in Stripe. Somebody with a running subscription must be cancelled first, because Stripe would keep charging them.

## GitHub secrets

Create them in **Settings › Secrets and variables › Actions › New repository secret**:

| Secret | Value |
|---|---|
| `PORTAINER_WEBHOOK_DEMO` | webhook URL of the demo stack |
| `PORTAINER_WEBHOOK_PRIVATE` | webhook URL of the private stack (leave unset until that stack exists) |
| `PORTAINER_WEBHOOK_HOSTED` | webhook URL of the hosted stack (`trimestra.danoglez.dev`) |

The image is pushed with the built-in `GITHUB_TOKEN`; no other secret is needed.

## GHCR package must be public

The first successful run creates the package `ghcr.io/danoglez-studio/trimestra` as **private**. Portainer pulls without credentials, so make it public once:
**GitHub › DanoGlez-Studio › Packages › trimestra › Package settings › Change visibility › Public**.

(Alternatively, keep it private and add a GHCR registry with a read-only token in Portainer.)

## Rolling back

1. Find the short SHA of a good version (Actions history, or the tags under the GHCR package).
2. In the Portainer stack, set `IMAGE_TAG=<sha>` (e.g. `IMAGE_TAG=d535f91`) and redeploy.
3. To go back to automatic updates, remove `IMAGE_TAG` (or set it to `latest`) and redeploy.

While `IMAGE_TAG` is pinned, pushes to `main` still build new images, but that stack keeps running the pinned version.

Database migrations only move forward: rolling back the image does not undo a migration that a newer version applied.
