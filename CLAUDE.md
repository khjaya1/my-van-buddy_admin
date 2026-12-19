# Project rules: My Van Buddy admin portal

The web portal for the My Van Buddy Android app. Admins, transport managers and van owners use it to register organisations, vans, drivers and passengers.

The app is a sibling project at `../my_van_buddy_app` (GitHub `khjaya1/my-van-buddy_app`). Both use the Firebase project `pocrealtimemapupdate` (Auth and Realtime Database, free plan, no Cloud Functions).

The data contract the portal must follow:

@../my_van_buddy_app/docs/DATA_MODEL.md

**At the start of every session, read [docs/PLAN.md](docs/PLAN.md) and `../my_van_buddy_app/docs/PLAN.md`. Update this project's plan when you finish a task.**

## Environments

| Run | Build | Firebase project |
|---|---|---|
| `npm start` | | `myvanbuddy-dev` |
| `npm run start:qa` | `npm run build:qa` | `myvanbuddy-qa` |
| `npm run start:prod` | `npm run build` | `pocrealtimemapupdate` |

## Stack

- Angular with TypeScript (strict), Angular Material.
- Google's `firebase` SDK, used directly.
- Google Maps (`@googlemaps/js-api-loader`). The web key is in `src/app/shared/map/maps-key.ts`, which is not in git; copy `maps-key.example.ts`.

## Workflow

- Before changing code, briefly state the plan and which files you will touch. Wait for approval on changes touching more than 3 files.
- Make small, focused changes. No unrelated refactors.
- After every change, run `npm run build` and `npm test`. Fix all warnings before saying you're done.
- Add or update tests for new logic.
- Do not edit the app project from here. `database.rules.json` and `DATA_MODEL.md` live there and are changed there.
- **Keep the portal and the app matched.** When the app gains a feature that staff manage (payments, fees, archive and so on), the portal gets its part on a `feature/portal-<name>` branch, and both `docs/PLAN.md` files say what is done and what is open. Use the same roles, words and rules as the app; the database rules decide access, not the screens.
- Ask before writing to the live database or publishing anything.

## Branches

- `develop`: daily work. Commit here, or on a short feature branch merged into it.
- `qa`: what is being tested. Changes arrive only by pull request from `develop`.
- `master`: released. Changes arrive only by pull request from `qa`, after QA passes.
- Never commit or push straight to `qa` or `master`.
- A fix found in QA is made on `develop` and raised to `qa` again.

## Architecture

- Feature folders under `src/app/features/`, shared code under `src/app/shared/`.
- Firebase calls go in services, never in components.
- Parse database values into typed models. No `any` without a comment saying why.
- No new package without asking first.

## Security and privacy

- Never commit secrets: passwords, tokens, service-account keys. The Firebase web config is not a secret; access is controlled by the database rules.
- Never put a service-account key in the web app.
- Location data includes children's homes. Never commit real home or driver locations, and never log them.
- Validate user input. Never show raw errors or stack traces to users.
- Hiding a screen is not a permission check: the database rules are what protect data.
