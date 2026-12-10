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
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` (secret), `SMTP_FROM` | no | without `SMTP_HOST` emails are only written to the log |
| `TZ` | no | default `Europe/Madrid` |
| `IMAGE_TAG` | no | default `latest`; set a short SHA to pin or roll back |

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
