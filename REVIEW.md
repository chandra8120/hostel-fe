# Frontend review and redesign

Historical baseline review. See [RELEASE.md](RELEASE.md) for the current release, active router, new screens and verification boundaries. The sibling backend is now integrated in this workspace.

Reviewed the React entry point, all routes/screens, API calls, authentication/storage, forms, styles, and existing tests.

## Resolved findings

| Finding | Change |
| --- | --- |
| Private student/room/payment screens had no route gate | Shared protected layout redirects to sign in; API 401 ends the local session |
| PhonePe screen logged the bearer token and response | Removed credential and personal-data logging |
| Navigation read authentication only on initial mount | Central session lifecycle notifies the application when credentials change |
| Logout cleared all localStorage | Remove only application credentials |
| Raw Aadhaar numbers shown in student cards | Display only the last four digits in the directory |
| GET requests handled errors inconsistently | Shared authenticated API client checks HTTP status and handles network/non-JSON errors |
| Route changes could leave stale requests updating screens | AbortController cleanup with response shape checks and retry controls |
| Edit URL rendered a generic room list | Dedicated form loads the selected room and PATCHes numeric fields to /rooms/:id |
| Student payload parsed an absent pendingAmount into NaN | Removed that undefined field; convert only declared fee fields |
| Floors with value 0 displayed as missing | Nullish fallback preserves valid zero values |
| Forms relied on placeholders with no stable labels | Visible labels, input constraints, inline notices, and busy states |
| Inconsistent full-screen styles and navigation | Responsive shared sidebar, typography, design tokens, reusable cards and tables |
| Initial bundle eagerly imported some screens | Lazy-load all route features with loading and error boundaries |
| Student directory rendered all records at once | Memoized search/filter and ten-row pagination |
| Existing test asserted the removed CRA starter link | Tests exercise real authentication, privacy, search, editing, and error behavior |

## Design coverage

Redesigned sign in, overview, student directory, student registration, room directory, room creation/editing, occupancy, payment records, and missing-page/loading/error/empty states. Desktop and mobile layouts share the same data flows. Branding and page metadata replace starter assets. Old screen styles were removed to prevent conflicting global selectors.

## Remaining boundaries

This checkout has no backend. Client route gates do not authorize API access. The server must validate every token and role, protect all reads/writes, enforce bed capacity, validate submitted fields, and restrict access to identity information.

SessionStorage reduces persistence compared with the previous localStorage implementation, but tokens remain accessible to JavaScript. HttpOnly cookie sessions require a coordinated backend change. Identity masking changes the visible directory, not the API response: server-side minimization remains required.

No bulk mutations, production deployment, or changes to backend data were performed. Tests use mocked requests. Live credentials, browser rendering, and server authorization were not verified. The CRA toolchain was replaced with Vite and Vitest. The final build and 11 tests pass; npm audit reports 0 vulnerabilities after compatible React Router and lodash updates. See README.md for commands and remaining verification limits.

See README.md for environment setup, API contracts, and deployment requirements.
