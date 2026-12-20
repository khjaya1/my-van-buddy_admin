# My Van Buddy admin portal: plan and status

Last updated: 2026-12-20

## Dark theme (built on `feature/portal-dark-theme`, 2026-12-20)

Matches the app's "settings and dark theme". A **Theme** button in the toolbar cycles Follow system, Light and Dark; the choice is kept in this browser (localStorage) and set as `html[data-theme]`. The dark `--app-*` tokens in `src/styles.scss` use the app's dark palette; the bar and table headings keep the deep blue (`--app-brand`), the accent turns light blue, and the login logo turns white. Map pins keep fixed colours. Build clean, 65 tests pass. Looked at in a browser: login, Reports, Passwords, Messages in dark; Reports in light. **Not looked at:** the admin-only pages (Vans, Organisations, Broadcast, payments), because the dev admin password is not known to me; check them in both themes.

## Broadcast and the Messages bell (built on `feature/portal-broadcast`, 2026-12-19)

Matches the app's "Story: admin broadcast". **Admins** get a **Broadcast** page (`/broadcast`): kind (Update, Offer, Notice), who it is for (Vans, Passengers or Both), optional organisation or van, title (60), message (300), optional https link, a live "This will reach N people" count, and a confirmation before sending. Below it the last 30 broadcasts, with people and phones reached. **Managers** get a bell in the toolbar with an unread count, opening **Messages** (`/messages`), where opening a message marks it read; a link is a real https link. Admins never receive broadcasts. Sending is a single write to `broadcasts/{id}`; the app's Cloud Function does the rest, so the rules and functions must be published first (QA not yet). Build clean, 59 tests pass. **Not yet tried in a browser against QA.**

## Payments: portal views (planned, stage 5, 2026-12-19)

The app side is built and in QA (see `../my_van_buddy_app/docs/PLAN.md`, "owner payments", and the Payments section of its `DATA_MODEL.md`). The rules already let these roles confirm, reject or record cash with `decidedBy` set to themselves, so the portal needs **no rules change**.

| Role | In the portal |
|---|---|
| Admin (super admin) | Payments for every van; confirm, do not accept (with reason), record cash; set a van's fee day and bank details; later the **Archive** page (retrieve and restore archived slips and trips). Only admins can retrieve archives |
| Organisation manager | The same payment actions, limited to their organisation's vans (query by `orgId`, as for Reports) |
| Owner / driver | Do this in the app. They do not sign in to the portal yet; owner portal views come after this stage |

Screens to build:
1. **Payments** page: month arrows, van filter (admin) or own organisation (manager), expected and collected totals, a row per rider with status; open a row to see the slip image and Confirm, Do not accept (reason) or Record cash. Reads `payments/{vanId}/{month}` and `slips/...`.
2. **Van page**: fee day (1 to 28), bank name, account name and number, hold-when-unpaid switch (`vans/{vanId}/payInfo`); a fee-day field when a van is created. The portal already sets each rider's monthly fee.
3. **Overdue and held** list: families past the fee day with unpaid riders; held accounts.
4. Later: expenses and profit (app stage 6), the Archive page (admin only), owner sign-in.

Same rules as the app: a family never types an amount (it is the rider's fee); a confirmed payment cannot be changed by the family. Open: tighten who can change `monthlyFee` (drivers and owners can today).

## Modern UI (2026-12-17)

A bold, deep-blue look, shared with the app: tokens and shared classes in `src/styles.scss`; see the app's `docs/DESIGN.md`. Applied to every page. Only the sign-in page has been looked at in a browser; the pages behind sign-in still need a check by eye.

## Forgot password (2026-12-17)

- Sign-in has "Forgot password?", which says to contact the transport manager.
- **Passwords** page: admins reset anyone, managers their organisation's drivers, owners and passengers. It calls `resetPassword` in the app repo's `functions/`, which needs the Blaze plan and `firebase deploy --only functions --project <project>`.
- Build and tests pass. The function is not published yet.

## Managers and reports (2026-12-17)

- **Add manager** on the Organisations page (admin only). A manager signs in to the portal and sees Reports for their organisation's vans, nothing else yet.
- **Reports** page: date range and van filter, completed trips and passenger counts, riders per trip, Download CSV. It reads `trips/{vanId}` (see the app's DATA_MODEL.md), so it shows only trips run with the new app build.
- Build and tests pass. Rules are published to dev only. The full story is in `../my_van_buddy_app/docs/PLAN.md`.

## Pick up here: test the QA branch (2026-12-16)

- `develop` is merged into `qa`, not tested. The checklist is at the top of `../my_van_buddy_app/docs/PLAN.md`.
- Run with `git switch qa`, `git pull`, `npm install`, `npm run start:qa`.

## Google Maps (2026-12-16)

- The portal moved from OpenStreetMap to Google Maps, with pins in the app's colours. The key is restricted to `http://localhost:4200/*`.
- Before publishing: add the hosting address to the key, and replace `DEMO_MAP_ID` with our own map ID.

## Environments and branches (2026-12-16)

- The portal now has dev, QA and production Firebase projects (see CLAUDE.md). Dev and QA hold a copy of the production accounts and data, and the current rules.
- Branches are `develop`, `qa` and `master`. Work happens on `develop`.

## Where we stopped (2026-12-14)

- The Passengers section on a van's page works: adding two children to one parent was tried against the live database.
- Adult passengers ("An adult (own account)" on the form) are built and tried (35 tests pass, build clean).
- Drivers and owners can now add passengers in the app too (no portal or rules change). Editing and removing are still done here.
- Start with `npm start`, then open http://localhost:4200.
- Full status, next steps and open payment questions are in `../my_van_buddy_app/docs/PLAN.md`.
- **Monthly fee** (2026-12-14): asked when a passenger is added, in the app and the portal. It records the van fee only; nothing is collected. The rule that checks it was published on 2026-12-14 (the rules before it are in commit `c22f940`). Not tried on a device. Drivers and owners can change a fee under the rules: tighten before step 5.

## Done

- Folder, git repository, project rules.
- Angular 22 app with Angular Material, `firebase` and Leaflet. Web app registered in Firebase; config in `src/app/shared/firebase/`. Needs Node 24.15 or newer.
- Admin sign-in: phone and password, forced password change, staff roles only. Tried by hand.
- Vans, organisations, and owner and driver accounts. A single owner's van gets a hidden `independent` organisation. Tried by hand.
- Van page: start point, schools and offices on a map, morning and afternoon order, maximum passengers. Tried by hand.

## Next

**Start here:** try the Passengers section on a van.

1. Passengers (admin): built and tried. Then adult passengers: the form asks whether a child or an adult is riding, and the list shows "Self" for an adult. See the app plan's story "adults who ride for themselves".
2. Organisation managers: accounts, and portal views limited to their organisation's vans, including registering passengers. They can only read by `orgId` query.
3. Payments: see "Payments: portal views" at the top. The app side is built; the hold itself is enforced by the database rules.
4. Replace or disable a driver.
5. Van owner views, then publish on Firebase Hosting.

- Code review fix (2026-12-15): the fee box refuses decimals such as `2500,00` instead of reading them as 250000. Committed 2026-12-16.

## What a van holds

From the app's `DATA_MODEL.md`.

| Property | Set in the portal |
|---|---|
| Plate, name | Yes |
| Organisation (hidden one for a single owner) | Yes, when the van is added |
| Owner and driver (`driverUid`) | Yes, from the van's page |
| Start point | Yes |
| Schools and offices, with morning and afternoon order | Yes |
| Maximum passengers | Yes |
| Passengers, stored under `passengers/{vanId}` | Not yet |

Create accounts on a second `FirebaseApp` instance, or the signed-in staff member is replaced by the new user.
