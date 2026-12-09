# Starter Architecture & Feature Consistency Rules

Follow these conventions whenever adding or modifying features in this repository so all parts of the starter stay consistent:

## 1. Routing, Guards & SEO
- Define all routes in `src/app/app.routes.ts` using **lazy loading** (`loadComponent` / `loadChildren`) — never eagerly import feature components into the root routes file.
- Every route must define a `title: 'page.titles.<key>'` key, and the matching flat key must be added to both `src/assets/i18n/en.json` and `src/assets/i18n/pl.json` (used by `LocalizedTitleStrategy`, which also updates `og:title`, `og:url`, `<link rel="canonical">`, and `<html lang>`).
- Unauthorized admin route access must redirect to `RedirectionEnum.ACCESS_DENIED` (403); unknown routes fall through to `NotFoundComponent` (404).
- New public indexable pages should be added to `src/sitemap.xml`; private pages should be disallowed in `src/robots.txt`.

## 2. i18n (`@ngx-translate/core` v18)
- Always import `TranslatePipe` in standalone components (never `TranslateModule`, which was removed in v18).
- Add new keys as **flat dotted keys** (or matching the existing section convention) in **both** `src/assets/i18n/pl.json` and `src/assets/i18n/en.json`.

## 3. Circular DI Prevention (`NG0200`)
- Never eagerly `inject()` `SnackbarService` or `CustomTranslateService` inside `HttpInterceptorFn` or `ErrorHandler`. Because `TranslateHttpLoader` uses `HttpClient`, eager injection creates a circular dependency during bootstrap (`NG0200`).
- Always inject `Injector` and resolve `SnackbarService` / `CustomTranslateService` lazily inside the error/catch callback wrapped in `try/catch`.

## 4. Auth, Re-authentication & Modals
- For sensitive Firebase Auth operations that can throw `auth/requires-recent-login`, open `ReauthenticateDialogComponent` and retry on confirmation.
- Never stack a visible modal on top of another modal: when opening a secondary dialog from inside an existing dialog, temporarily hide the underlying dialog via `dialogRef.addPanelClass('dialog-temporarily-hidden')` and open the secondary dialog with `hasBackdrop: false`.

## 5. Global Settings (`PublicSettings`) & Emulators
- When adding a new flag to `PublicSettings`, update all 5 places together:
  1. `src/app/_models/settings/public-settings.ts`
  2. `src/app/_database/settings/public-settings.converter.ts`
  3. `src/app/_database/settings/public-settings.facade.ts`
  4. `src/app/admin/settings/global-settings/public-settings/public-settings.component.{ts,html,spec.ts}`
  5. `scripts/seed-emulators.mjs` (default value for local emulators & E2E)
- Keep all string properties in `src/environments/**/environment*.ts` using double quotes `""`, and keep `src/environments/emulator/environment.ts` in sync for `npm run start:emulator` and Playwright E2E.

## 6. Error Handling & Logging
- Never use raw `console.log`, `console.warn`, or `console.error` in application code — always inject and use `LoggerService` (`src/app/_services/logger/logger.service.ts`).
- `LoggerService.error()` automatically forwards to the optional `ERROR_REPORTER` `InjectionToken` (e.g., Sentry / Cloud Logging) when provided in `src/app/app.config.ts`.
- Map Firebase Auth error codes to localized i18n keys using `getFirebaseAuthErrorKey()` (`src/app/_services/auth/firebase-auth-error.util.ts`) rather than displaying raw Firebase error messages to users.
- Unhandled runtime errors are caught by `GlobalErrorHandler` (`src/app/_services/error/global-error-handler.ts`), which throttles user-facing snackbars and handles one-shot reload on `ChunkLoadError`.

## 7. Forms & Unsaved Changes
- Use **Typed Reactive Forms** (`NonNullableFormBuilder` / typed `FormGroup<...>`) for all non-trivial forms.
- Protect edit screens with `HasUnsavedChanges` + `unsavedChangesGuard` (`src/app/_services/guard/unsaved-changes.guard.ts`) so users cannot accidentally lose dirty form state on navigation.
- Open form/edit dialogs with `disableClose: true` to prevent accidental dismissal on backdrop click.
