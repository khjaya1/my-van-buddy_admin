# My Van Buddy admin portal: plan and status

Last updated: 2026-12-13

## Done

- Folder, git repository, project rules.
- Angular 22 app with Angular Material, `firebase` and Leaflet. Web app registered in Firebase; config in `src/app/shared/firebase/`. Needs Node 24.15 or newer.
- Admin sign-in: phone and password, forced password change, staff roles only. Tried by hand.
- Vans, organisations, and owner and driver accounts. A single owner's van gets a hidden `independent` organisation. Tried by hand.
- Van page: start point, schools and offices on a map, morning and afternoon order, maximum passengers. Tried by hand.

## Next

**Start here:** passengers. The data layout is ready in the app project but its rules are not published. The story and build order are in `../my_van_buddy_app/docs/PLAN.md`. Show the plan and wait for approval before changing code.

1. Passengers (admin): choose the van, find or create the parent's account by phone number, link it in `access/{uid}/{vanId}`, add each child with home pin, school or office, pickup order, and morning, afternoon or both. Show seats per trip and block a full one.
2. Organisation managers: accounts, and portal views limited to their organisation's vans, including registering passengers. They can only read by `orgId` query.
3. Payments: fees, record a payment, show who is overdue or held. The hold itself is enforced by the database rules.
4. Replace or disable a driver.
5. Van owner views, then publish on Firebase Hosting.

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
