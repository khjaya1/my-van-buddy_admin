# My Van Buddy admin portal: plan and status

Last updated: 2026-12-13

## Done

- Folder, git repository, project rules.

## Next

**Start here:** item 1. Show the plan and wait for approval before changing code.

1. Create the Angular app in this folder (`npx @angular/cli@latest new`, keeping `CLAUDE.md` and `docs/`), add Angular Material, `firebase` and Leaflet, register a Web app in Firebase.
2. Admin sign-in. The first admin account is created by hand in the Firebase console. Phone numbers must be normalised exactly as in `../poc_realtime_map/lib/features/auth/domain/phone.dart`, tested with the same examples.
3. Organisations, vans and drivers.
4. Passengers: home pin on a map, destination, pickup order.
5. Manager and van owner views, then publish on Firebase Hosting.

Create accounts on a second `FirebaseApp` instance, or the signed-in staff member is replaced by the new user.
