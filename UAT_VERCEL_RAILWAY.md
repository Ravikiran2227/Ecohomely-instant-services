# UAT build: console on Vercel, backend on Railway

Client UAT only. Development backend, synthetic data only, Firebase dev project. Never client or production data.

## Build variables (names and required shape only)

Set these as Vercel project environment variables (Production scope, used at build time). They are PUBLIC build-time
values: Vite copies every `VITE_*` value into the shipped files. **No secret may ever go in a `VITE_*` variable.**

| Name | Required shape |
| --- | --- |
| `VITE_API_MODE` | `hybrid` (READY endpoints real, rest mocked) or `real` |
| `VITE_API_BASE_URL` | `https://<name>.up.railway.app/api/v1` (https, default port, exactly that path; no credentials, query or fragment) |
| `VITE_API_UAT_PROFILE` | `true` |
| `VITE_STAFF_AUTH` | `firebase` |
| `VITE_FIREBASE_API_KEY` | the Firebase WEB API key of the dev project (public identifier; restrict it in the Google console) |
| `VITE_FIREBASE_PROJECT_ID` | exactly the development project id (`ecohomely-dev-4e198`) |

Do not set `VITE_API_PRODUCTION_PROFILE` (the build refuses the two profiles together). The build fails, and the app
refuses to start, on any other combination: http, a non-Railway host, another path, a port, the local staff login, mock
mode, or any other Firebase project (including the production one). Error messages never repeat a configured value.

## Vercel setup

1. Import the repository, root directory = this folder. `vercel.json` sets `npm run build`, output `dist`, the SPA
   rewrite and the security headers (nosniff, no-referrer, frame DENY, camera/microphone/geolocation denied).
2. Add the variables above, then deploy.
3. Give the project a fixed alias domain (Project > Domains) and use only that URL for UAT. The backend allows exactly
   that origin, so **preview URLs (per-deployment `*.vercel.app` addresses) are not CORS-allowed and will not work**.
4. Turn Deployment Protection on (Vercel Authentication or password) so only invited people reach the console.
5. Content-Security-Policy: `vercel.json` deliberately has no CSP header. The build injects it as a `<meta>` tag built
   from the configuration: `connect-src 'self'`, the one Railway origin, and the two Google identity hosts
   (`identitytoolkit.googleapis.com`, `securetoken.googleapis.com`). No wildcard.

## Matching Railway backend setting

`CORS_ALLOWED_ORIGINS` = the exact https origin of the console alias, for example `https://<alias>.vercel.app`: scheme and
host only, no wildcard, no trailing slash, no path. Change it whenever the alias changes.

## What is mocked in hybrid mode

Hybrid wires the READY endpoints (`src/api/real/endpointStatus.ts`) to the Railway backend with the Firebase ID token;
every other screen keeps the synthetic mock data, and real ids are refused for methods not yet on the server rather than
sent to the wrong record. A banner reading "UAT: synthetic data only, live where ready" shows in UAT builds. Use `real`
only when the backend covers the screens under test.

## Email and password only (UAT, no authenticator code)

Owner decision, 22 Dec 2026. Set both: Vercel `VITE_STAFF_PASSWORD_ONLY=true` and Railway `STAFF_PASSWORD_ONLY_ENABLED=true`.
Staff then have no second factor: a leaked password gives full access to that account. Refused in production. Remove both to turn the authenticator code back on.
