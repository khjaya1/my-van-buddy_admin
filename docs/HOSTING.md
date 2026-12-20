# Hosting the portal

One Firebase Hosting site per environment. Each build bakes in its own Firebase project (see `angular.json`), so a site can only reach its own data.

| Environment | Address | Firebase project | Build and deploy |
|---|---|---|---|
| Production | `www.myvanbuddy.com` | `pocrealtimemapupdate` | `npm run deploy:prod` |
| QA | `qa.myvanbuddy.com` | `myvanbuddy-qa` | `npm run deploy:qa` |
| Dev | `dev.myvanbuddy.com` | `myvanbuddy-dev` | `npm run deploy:dev` |

Until a domain is connected, each site is at `https://<project>.web.app`.

## Connect a domain (once per environment)

1. Firebase console, that project, Hosting, Add custom domain. Enter the address.
2. Firebase shows the DNS records. Add them in Namecheap, Domain List, Manage, Advanced DNS. Subdomains take a CNAME (or the A and TXT records Firebase shows); wait until the console says Connected. HTTPS is issued automatically.
3. `myvanbuddy.com` without `www`: a Namecheap "URL Redirect Record" to `https://www.myvanbuddy.com`.
4. Firebase console, that project, Authentication, Settings, Authorized domains: add the address.
5. Google Cloud console, that project, APIs and Services, Credentials, the portal's Maps key: add `https://<address>/*` to the allowed websites. The key is in the bundle, so this restriction is what protects it.

## Notes

- `firebase.json` serves the build with a catch-all to `index.html` (the portal is a single-page app), security headers, and long caching only for hashed `js`, `css` and `woff2` files.
- The Maps key is in the gitignored `src/app/shared/map/maps-key.ts`, so deploy from a machine that has it.
- Deploy production only after QA passes, and ask the owner first.
