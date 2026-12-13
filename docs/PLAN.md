# My Van Buddy admin portal: plan and status

Last updated: 2026-12-13

## Done

- Folder, git repository, project rules.
- Angular 22 app with Angular Material, `firebase` and Leaflet. Web app registered in Firebase; config in `src/app/shared/firebase/`. Needs Node 24.15 or newer.

## Next

**Start here:** admin sign-in. Show the plan and wait for approval before changing code.

1. Admin sign-in. The first admin account is created by hand in the Firebase console. Phone numbers must be normalised exactly as in `../my_van_buddy_app/lib/features/auth/domain/phone.dart`, tested with the same examples.
2. Organisations, vans and drivers.
3. Passengers: home pin on a map, destination, pickup order.
4. Manager and van owner views, then publish on Firebase Hosting.

Create accounts on a second `FirebaseApp` instance, or the signed-in staff member is replaced by the new user.
