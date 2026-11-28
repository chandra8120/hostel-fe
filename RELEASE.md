# Hostel Manager frontend release

This frontend must be deployed with the upgraded sibling `hostel-backend`. See `../hostel-backend/RELEASE.md` for backend deployment, migration, security and billing rules.

## Start

Use Node 24.15+ and run `npm ci`, `npm run dev`. The development frontend runs on port 5173. Development and production default to `https://cargo-be.onrender.com`. Set `VITE_API_URL` to your own backend before `npm run build`; never put secrets in Vite variables. Production must use HTTPS and the API must allow that exact frontend origin in `CORS_ORIGINS`.

The owner account is created by the backend CLI, not a public signup screen. Existing accounts require the backend's organization migration. An owner with no branches goes directly to Settings to create a branch.

## Screens

- `/`: monthly collections, dues, expenses and occupancy (manager/owner); operational welcome for staff.
- `/students`, `/add-student`, `/students/:id`: directory, admission, profile/transfer, portal-password setup, notice and checkout.
- `/getrooms`, `/rooms`, `/edit-room/:id`, `/beds`: rooms and named bed allocation.
- `/fees`, `/payments`, `/reports`, `/expenses`, `/reminders`: billing, partial payments, printable receipts, CSV exports, expenses and SMTP outbox.
- `/complaints`, `/notices`, `/meals`, `/visitors`, `/leaves`, `/admissions`: daily operations and public enquiry follow-up.
- `/settings`: owner-only branches, public pages, staff roles/branch assignments and staff credential resets.
- `/account`: change your own administrator password.
- `/student`: separate student login and self-service portal.
- `/hostel/:slug`: published hostel page with enquiry form. Unpublished branches have no public page.

Legacy `/room-status` opens the bed map; `/phonepay` redirects to the payment ledger. Old PhonePe attachment records are archived in the database, not relabeled as payment transactions. `src/features/Workspace.jsx` is the active router; earlier route/screen files retained in the repository are no longer mounted.

## Privacy and permissions

Administrator and student tokens use separate sessionStorage entries. API 401 ends the relevant session; role denials preserve it. Every business request uses the selected branch header, and the server independently checks branch/role access. Directory responses omit identity/address/photo fields. A detailed student profile requires owner/manager access. Browser storage remains accessible to JavaScript; HttpOnly-cookie sessions are not part of this release.

The language selector translates navigation, standard form labels and common values between English and Telugu. Descriptive help text, custom resident content and server errors remain English/original text.

PWA installation needs HTTPS (or localhost). A service worker caches only public application assets and an offline connection page; it never caches API responses or private records. Real data requires an internet connection. Hosting needs SPA fallback rewrites; Netlify-style `_redirects` and `vercel.json` are supplied. Keep `sw.js` revalidating rather than immutable.

## Accounting boundaries

The registration total is a one-time admission/opening fee; monthly rent is billed separately from the room rent. Deposits are tracked for checkout quotes. Checkout does not send a refund, collect money or clear outstanding balances. Online payments are manually confirmed records; no gateway is active. Collections and net cash flow exclude unrecorded deposit/refund movements. Receipts acknowledge office-recorded payments and can be printed/saved as PDF.

Email delivery needs SMTP configuration on the backend. WhatsApp/SMS and online payment gateways require separate provider integrations. Reminder send is explicit, with queued/sent/failed statuses.

## Validate

`npm test` runs DOM/API regression tests; `npm run build` creates `dist`. Scripts use native Vite config loading to avoid temporary config bundles under read-only node_modules. Test coverage includes role gates, branch switching, active/vacated filtering, optional photos, separate student sessions, complaints, public enquiries, Telugu labels and existing login/room-edit regressions.

For production, also verify a real owner/student login, mobile layout, installability, SMTP delivery and a representative checkout/payment against your staging backend. Those checks require the intended deployment environment.
