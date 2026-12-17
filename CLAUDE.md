# ourkin — app

> Part of the **ourkin stack** at `/home/stephen/Documents/ourkin/`.
> Siblings: `api`, `db`, `workers`, `workshop`, `deploy`. Read the root
> [`../CLAUDE.md`](../CLAUDE.md) for stack-wide conventions and
> [`../CLAUDE.index.md`](../CLAUDE.index.md) for the full repo map.

React frontend for the ourkin family archive.

## GitHub

https://github.com/OurKinFamily/app

## Running

```bash
npm install
npm run dev       # dev server at http://localhost:5173
npm run build     # production build

# NOT localhost:3000 — that is the `ourkin-app` prod container, and 3001 is
# `ourkin-app-staging`. Loading those while developing shows the last DEPLOYED
# build and none of your local work, which reads exactly like "the app isn't
# loading". The port lives in vite.config.js.
```

## Depth

Current reference: the docs site (`../docs/`, `python3 ../docs/build.py`, open
`../docs/site/index.html`) — pages **App** (`components/app-deep.md`),
**Gallery & viewer** (`components/app-gallery.md`) and **Accounts, permissions
& undo** (`components/auth-and-history.md`). Update them when the app changes.

## Stack

- React 19, Vite 8, React Router 7
- Tailwind CSS 4 — `src/index.css` has `@source not "../tests";`. Without it the
  Tailwind Vite plugin full-reloads the page whenever *any* scanned file changes,
  tests included, wiping in-flight state.
- shadcn/ui (components added as needed)
- **Light theme** (since the 2026-09 reskin). The old dark app is gone. The
  design-system page is `/design/components` (+ `/design/grid`); its examples
  use frozen fixtures so demos don't shift when data changes.

## Structure

```
src/
  App.jsx        # every route, and the redirects from the old ones
  index.css      # Tailwind import + base styles
  layouts/       # Layout — header, rail, main. The only shell.
  pages/         # one file per route
  ui/            # everything the pages are built from
  lib/           # api.js, hooks, and pure helpers — one concern each
  contexts/      # MeContext (who is signed in, and what they may see)
  components/    # the last pieces written for the old app and still used:
                 # the toast, the route guards, the dialogs, the photo map
```

`components/` is the only folder with any history left in it — three of its
files are exempted by name in `eslint.config.js` because they predate the
current rules. Everything else is held to them. New shared UI goes in `ui/`.

## Routes

Everything is at the root. The reskin used to live under `/v2`, and before it
the app was split across `/gallery` and `/manage` — all three shapes redirect,
so old bookmarks still land (`src/App.jsx`, `MOVED` and `Moved`).

**Who sees what — entitlements, not roles.** Identity is the session cookie;
`MeContext` loads `/auth/me`, which returns the user's effective entitlements
(`CAN_*` flags). With a session:

- `Layout` gates every page by **one `CAN_OPEN_*` flag per sidebar entry**
  (sub-pages follow their parent) and the rail shows only what's open. Gotcha:
  the flag is derived from the sidebar label, so **renaming a nav item creates a
  new, ungranted flag** — add the catalogue row/migration in the api.
- Individual routes and controls check finer flags with `<Can flag="…">` /
  `can(me, KEY)` (`src/lib/can.js`) and per-area `use*Permissions` hooks — e.g.
  the gallery needs `CAN_VIEW_PHOTOS`, places `CAN_VIEW_MAP`, upload
  `CAN_UPLOAD`. Default deny. Never check a role name.
- `GalleryOnly` / `AdminOnly` / `isAdmin` / `can_see_gallery` are the
  pre-session (email-list) rules. They only apply when there's no session (local
  dev without a users DB); with a session they pass through to the entitlement
  gate. Don't build new features on them.
- Hiding is a courtesy; the api refuses anyway.
- Photo editing (rotate/crop/tone/repair/upload/delete) also needs
  `me.can_edit_media`, which is false on staging/prod (`/photos` is mounted
  read-only). It only works against the local dev api.

Main routes (`src/App.jsx`): gallery `/` (`/photo/*` lightbox), `/people/:id`
(their pages are listed in the sidebar, `layouts/SideNav.jsx`: overview —
labelled Gallery — biography, circles, timeline, ancestry, scrapbook, travel,
favorites), `/biographies`, `/scrapbook`, `/family`, `/albums[/:id]`,
`/together/:id`, `/favorites`, `/places`, `/upload`, `/faces/*`, `/circles`,
`/suggestions`, `/admin/{overview,analytics,health,mosaic,jobs,trash,hidden,users,roles}`,
`/auth/*` sign-in pages, `/design/*`.

**Local dev hits real data.** The dev api (`:8000`) reads and writes the one
live graph and users DB. There's no sandbox.

## API

All requests go through the Vite dev proxy at `/api` → `http://localhost:8000`.
No hardcoded URLs in components — everything through `src/lib/api.js`.

## Testing — non-negotiable

### When to write tests — timing matters

**Bug fixes:** write the regression test in the same change as the fix.
The fix is locked in; the test ratchet keeps it that way.

**New UI features / iterative design work:** DO NOT jump straight to
writing tests. Work in small slices: build one visible piece, end with
numbered click-by-click steps to test it at http://localhost:5173, let Stephen look at it, iterate
(layout, copy, colour, behaviour) until he confirms he likes it, *then*
write tests against the stabilised shape. Writing tests in the same
turn as a first-pass UI burns cycles because the tests get rewritten
with every iteration.

The signal to start writing tests is Stephen saying "looks good",
"ship it", "great", or moving onto a different feature.

### What to test

- New helper / pure function → unit test in `tests/unit/`.
- New component or prop → unit test that asserts the behavior the prop
  unlocks.
- Bug fix → **regression test** in `tests/unit/regression/<kebab-symptom>.spec.js`
  (one file per bug; filename names the symptom).
- New user flow that spans pages / routes / network → e2e in
  `tests/e2e/`.

**Always** run the suite locally before pushing:

```bash
npm test             # vitest unit suite
npm run e2e          # playwright e2e (requires api on :8000)
npm run lint         # eslint
```

CI runs `npm test` on every PR (`protect-main.yml`) and on push
(`deploy.yml`). Pushing red is a waste of everyone's time — catch it on
your machine.

**100% coverage is enforced.** `vitest.config.js` sets thresholds at 100
for statements/branches/functions/lines on `src/lib/**` +
`src/components/**`. Husky `pre-push` hook runs `npm run test:coverage`
— any drop below 100 blocks the push locally before it hits the remote.
See `tests/unit/CLAUDE.md` for the rules.

See `tests/unit/CLAUDE.md` for the unit-test rules (mirror src/, no
class-name queries, no mock-to-dodge-setup, BDD describes, single
setup with `setupX(args)` factory, every bug gets a test).

## Tone & wording — family-archive context

This app is a *family* archive — many of the people in it have passed
away, and family members will read these pages about their loved ones.
Default to **warm, human language over clinical/database wording**.

| Clinical | Warmer (use this) |
|---|---|
| Died | Passed |
| Place of death | Last home |
| Buried | Laid to rest |
| Immigrated | Arrived |
| Naturalized | Became citizen |
| DECEASED / status flag | (don't show; let dates speak) |
| GEDCOM id / row id / db id | hide from UI; keep on node |

When you add a new field that's a life event or biographical fact,
pick a label that sounds like something a family member would say out
loud, not what a database admin would say. If unsure, ask before
shipping a clinical default. Identifier / plumbing fields stay
hidden from the user.
