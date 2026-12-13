# My Van Buddy admin portal: plan and status

Last updated: 2026-12-13

## Done

- Folder, git repository, project rules.
- Angular 22 app with Angular Material, `firebase` and Leaflet. Web app registered in Firebase; config in `src/app/shared/firebase/`. Needs Node 24.15 or newer.
- Admin sign-in: phone and password, forced password change, staff roles only. Checked with the live admin account.

## Next

**Start here:** organisations, vans and drivers. Show the plan and wait for approval before changing code.

1. Organisations, vans and drivers.
2. Passengers: home pin on a map, destination, pickup order.
3. Manager and van owner views, then publish on Firebase Hosting.

Create accounts on a second `FirebaseApp` instance, or the signed-in staff member is replaced by the new user.
