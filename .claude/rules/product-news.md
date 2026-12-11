# Product news

Trimestra tells its users what is new and what is coming. Keep it true: whoever ships a change users will notice also publishes the news, **in the same pull request**.

## How it works

- All the content is in `apps/web/src/lib/news.ts`: `NEWS` (already available) and `ROADMAP` (what we are working on).
- `components/news/news-feed.tsx` renders it in two places: `/novedades` (public website) and `/app/novedades` (inside the app). Never write news in the pages themselves.
- The megaphone in the app header shows a dot while the `id` of the first `NEWS` entry differs from the last one that browser opened (`localStorage`, key `trimestra-news-seen`). Opening either page clears it.
- The content ships with the code on purpose: a self-hosted install only announces what its version has. Do not move it to the database or fetch it from a server.

## When to publish

Publish when a user can do something new, something works noticeably better, or a bug they could have suffered is fixed.

Do not publish refactors, tests, dependencies, CI, deployments, or screens that still use sample data or do nothing when pressed. If it does not work for a real account, it belongs in `ROADMAP`, not in `NEWS`.

Security fixes: say that the problem is fixed, without details that help to exploit it.

## Adding an entry

1. Add it at the **top** of `NEWS`. Newest first.
2. `id`: `YYYY-MM-DD-short-slug`, unique. `date`: the day it reaches `main`.
3. `title` and `summary`: what the user gains, in one short sentence each.
4. `changes`: one per line, with its `kind`: `new` (did not exist), `improved` (existed and is better) or `fixed` (was broken).
5. If it was in `ROADMAP`, remove it from there in the same change.
6. If it only exists in one edition (for example, subscriptions in the hosted one), say so in the text: every edition shows the same news.

Group the changes of one pull request in a single entry: each new entry turns the dot on for everybody.

## Editing what is published

- Typos and clarifications: edit the text and **keep the `id`**. Changing the first `id` turns the dot on again for everybody.
- Something new on the same day: add a new entry. Adding lines to an existing one notifies nobody.

## Roadmap

- `in_progress`: somebody is working on it now. `next`: decided, not started.
- No dates and no promises. Add or reorder items only when the product owner has decided it; if in doubt, ask.
- Remove what is cancelled.

## Writing style

In Spanish, addressing the reader as "tú", for a freelancer who is not technical. Say what they can do, not how it was built.

- Good: "Descarga tus facturas y presupuestos en PDF."
- Bad: "Añadido endpoint de renderizado de PDF con react-pdf."

Never include real client names, amounts or other personal data.

## Before finishing

Run `pnpm --filter @trimestra/web test`: `news.test.ts` checks unique ids, valid dates and order. Then open `/novedades` and read the entry as a user would.
