# Rules for agents

Trimestra is a pnpm monorepo: `apps/web` (Next.js) and `packages/core`. Setup is in [README.md](README.md); deployment is in [deploy/README.md](deploy/README.md).

**This repository is public.** Never commit secrets, server IPs, server paths, usernames or customer data.

## Before pushing

```bash
pnpm lint && pnpm typecheck && pnpm test
```

Also read the files in `.claude/rules/`, if there are any: they apply to every agent.

## Deployment

**Every push to `main` deploys to production.** Ask the maintainer before pushing.

`push to main` → GitHub Actions (checks → image on GHCR) → Portainer webhooks → containers restarted.

| Stack | URL | `TRIMESTRA_MODE` |
|---|---|---|
| `trimestra-demo` | https://trimestra-demo.danoglez.dev | `demo` (data resets daily) |
| `trimestra-hosted` | https://trimestra.danoglez.dev | `hosted` (real accounts) |

- If a check fails, nothing is deployed. Follow a run with `gh run watch`.
- Migrations run when the container starts and only move forward. Make them compatible with the previous version, and never edit one that is already applied.
- A new environment variable must be added in three places: `apps/web/.env.example`, `deploy/docker-compose.portainer.yml` and the Portainer stack. Set it in Portainer **before** pushing code that requires it.
- Do not add `ports:` to the Portainer compose file, or a GitHub push webhook straight to Portainer (it would deploy before the image exists).
- Docker builds from a clean clone: git does not keep empty folders or ignored files.

## Server access (maintainer's computer only)

The `infra` command already has access, so do not ask for passwords. Its full guide is the `danoglez-infra` skill (`~/.claude/skills/danoglez-infra/SKILL.md`).

```bash
infra status
infra logs trimestra-hosted -n 100
infra env trimestra-hosted                       # variable names only
infra env-set trimestra-hosted --file vars.env   # prints the plan; needs --yes
```

Run anything with `--yes` only after the maintainer agrees. If `infra` is not installed, you are not on that computer: work on the code and leave the server to the maintainer.
