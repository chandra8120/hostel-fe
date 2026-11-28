# Hostel Manager

**Current release:** [RELEASE.md](RELEASE.md) documents the upgraded branch/role workspace, student portal, fees, complaints, public admissions and PWA. It requires the upgraded sibling backend. The API/privacy statements and verification counts below are historical notes from the previous redesign; the current router is `src/features/Workspace.jsx` and directory identity data is now omitted by the backend.

Responsive React administration workspace for students, rooms, occupancy, and PhonePe records.

## Run locally

Use Node.js with npm. On Windows PowerShell use npm.cmd if script execution policy blocks npm.ps1.

```sh
npm ci
npm run dev
npm run build
npm test
```

The development frontend runs at http://localhost:5173 and connects to the local backend at http://localhost:4000. Production builds default to https://cargo-be.onrender.com.

To use a different backend in development, copy .env.example to .env.development.local and set VITE_API_URL to its URL. Restart the dev server after environment changes. Vite exposes frontend environment values publicly, so keep secrets out of these files.

## Organization

- src/components: shared accessible controls, feedback, formatting, and error boundary.
- src/context: AuthProvider and the shared authentication context.
- src/services: authenticated API requests and the session store.
- src/hooks/useAuth.js: useContext-based authentication access for login, logout, and protected routes.
- src/hooks: cancellable collection requests and retry.
- src/Home, students, Room, login, phonepay: route features.
- src/Routing.jsx: lazy route loading and protected application layout.
- src/index.css: responsive design tokens and screen styles.

All routes load on demand. Student records have client-side search, status filtering, and pagination. Collection requests abort on navigation and check response shapes. Lists and mutations show errors and retry or recovery actions.

Existing URLs remain supported: /, /students, /add-student, /getrooms, /rooms (add), /edit-room/:id, /room-status, /phonepay, /login, /logout. The edit route now loads the selected room and PATCHes /rooms/:id. No sample records or fabricated metrics are shown.

## API contract

Existing endpoints are retained: POST /admin/login returns {token}; GET /students and /rooms return arrays; POST /students and /rooms create records; PATCH /rooms/:id updates a room; GET /rooms/status/:status and /phonepay/admin/ return arrays.

Login requires a valid administrator account on the configured backend. No credentials are bundled. API requests include the bearer token and avoid browser response caching. The frontend does not verify token signatures: the backend must verify authorization on every protected endpoint.

## Security and deployment

Tokens use sessionStorage instead of persistent localStorage. Existing localStorage tokens are discarded at sign in/sign out. This requires signing in again after the tab session ends. JavaScript can still access sessionStorage: this is not a substitute for XSS defenses. Moving to Secure, HttpOnly, SameSite cookies needs backend changes and CSRF protection; do not silently change this client to cookie auth without the matching server contract.

Aadhaar numbers are masked in the directory, but currently arrive in the API response. Server-side redaction and restricted identity-data access remain necessary. No tokens or student payloads are logged. The app does not clear unrelated browser storage.

Backend work required before claiming end-to-end security: verify JWT expiry/signatures and administrator roles, authorize all reads and writes, validate all fields, enforce capacity atomically, protect identity data at rest, rate-limit login, restrict CORS, and implement revocation/secure cookie sessions.

Host the production dist/ output over HTTPS and rewrite non-asset paths to /index.html. Set HTTP response headers at the host: X-Content-Type-Options: nosniff, Referrer-Policy: no-referrer, frame restrictions, and HSTS after HTTPS is validated. Configure and test CSP with the API origin, fonts.googleapis.com, fonts.gstatic.com, and data: images; Production and development policies differ. Do not place a universal CSP here that breaks your actual deployment.

The toolchain uses Vite, the React plugin, and Vitest. npm run build generates dist/; npm run preview serves that build locally on port 4173. Use Node.js 24.15+ (recommended), 22.22.2+, or 26+ to satisfy the complete Vite/Vitest/jsdom toolchain. npm start remains an alias for npm run dev.

Security reference: https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html

## Verification limits

Automated tests mock the backend and cover protected routes, login redirects, authorization headers, session expiry, identity masking, student search, logout isolation, and numeric room updates. Production compilation is checked separately. Live administrator login and visual browser QA require a running browser and backend credentials; they were not verified in this environment. After the Vite migration, npm audit completed with 0 reported vulnerabilities. React Router and lodash were updated within compatible ranges. The Vite build and all 11 Vitest tests passed; HTTP checks confirmed the dev entry and direct /students route.

## Vite migration

The entry HTML lives at the repository root and loads src/main.jsx. JSX modules use .jsx extensions. Public assets are served from public/. VITE_API_URL is exposed via import.meta.env; environment values are public. Rename any existing REACT_APP_API_URL overrides to VITE_API_URL. Vite does not use CRA PUBLIC_URL: configure base in vite.config.js for subpath deployments. Tests run with Vitest and jsdom using the same React transform.

Official references: https://vite.dev/guide/ and https://vitest.dev/guide/migration/jest

## Authentication context

App wraps the router in AuthProvider. Components use useAuth() to access isAuthenticated, signIn(credentials), and signOut(). The hook uses useContext(AuthContext) and requires a provider. The provider subscribes to the session store with useSyncExternalStore so API 401 responses and sign-out immediately update every consumer. Memoized context values and stable actions avoid unnecessary updates. The API service reads credentials from the same store; no window custom events or duplicated route authentication state are needed. Tokens remain in sessionStorage with the existing security limits described above.
