# Firebase Security & Performance

## Firestore Rules (`firestore.rules`)
- Default-deny everything (`match /{document=**} { allow read, write: if false; }`).
- Enforce `request.auth != null` for all private data, and verify ownership (`resource.data.ownerId == request.auth.uid`) or active admin roles (`isAdmin()` / `isCoreAdmin()`).
- Use `get()` and `exists()` in rules to validate cross-document relationships (e.g., active user check, registration toggles).
- Prohibit `allow write` without strict schema validation on `request.resource.data`:
  - Whitelist allowed keys with `request.resource.data.keys().hasOnly([...])` on `create` and `request.resource.data.diff(resource.data).affectedKeys().hasOnly([...])` on `update`.
  - Validate field types, maximum string lengths (e.g., `size() <= 100`), numeric bounds, and safe URL prefixes where applicable.
  - Prevent privilege escalation: never allow non-admin users to modify `roles`, `isDeleted`, `ownerId`, or `uid`.
- **Mandatory Rules Tests**: Every change to `firestore.rules` MUST include unit tests in `firestore-rules-tests/firestore.rules.spec.ts` covering allowed and denied paths, verified via `npm run test:rules`.

## App Check, Hosting & Frontend Security
- Configure `appCheckSiteKey` (reCAPTCHA v3) in production environments; `FIREBASE_APPCHECK_DEBUG_TOKEN` is enabled automatically in non-production builds in `src/app/app.config.ts`.
- Keep `firebase.json` security headers (CSP, HSTS, `X-Frame-Options`, `Permissions-Policy`) up to date whenever adding external domains.
- **CSP & Service Worker (`connect-src`)**: Every external domain fetched by the app (including Firebase APIs, Cloudinary, Google Fonts, etc.) must be allowed in `connect-src` in `firebase.json`, because Angular Service Worker (`ngsw-worker.js`) intercepts requests under `connect-src`.
- **CSP Inline Script Hashes**: Whenever editing inline `<script>` blocks in `src/index.html`, regenerate their SHA-256 hashes in `firebase.json` (`script-src`) and verify with `npm run check:csp` (included in `npm run check:all`).
- **XSS & `[innerHTML]`**: Never bind untrusted or user-supplied strings to `[innerHTML]`. Only use `[innerHTML]` with trusted static i18n keys (e.g., legal copy).
- **Open Redirect Prevention**: Always validate `returnUrl` query parameters to ensure they are relative local paths (starting with `/` and not `//`) before calling `router.navigateByUrl()`.

## Performance & Indexes
- **Queries**: Always use `query()` with specific `where()` clauses and `limit()` where appropriate. Never fetch entire collections for client-side filtering.
- **Composite Indexes**: Whenever adding a Firestore query combining `where()` + `orderBy()` or multiple `where()` clauses on different fields, declare the composite index in `firestore.indexes.json`.
- **Hydration (SSR only)**: Only if SSR is enabled in a downstream project, enable `provideClientHydration()` and ensure Firebase data is serialized to avoid double fetching on the client. Do not add hydration in pure SPA builds.
