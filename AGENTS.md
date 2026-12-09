# AI Agent Guide (`angular-firebase-accelerator`)

This repository is an Angular 21 (Zoneless, Standalone, Signals) + Firebase (Auth, Firestore, Hosting) starter template.
Before making any changes, read the applicable rules and skills below.

## Mandatory Rules (`.agents/rules/`)
- [`angular-clean-code-strict.md`](./.agents/rules/angular-clean-code-strict.md) — `inject()`, Signal component API (`input()`, `output()`, `viewChild()`), `@if`/`@for`/`@switch`, `Readonly` models, `RedirectionEnum`, mandatory self-review.
- [`angular-fire-architecture.md`](./.agents/rules/angular-fire-architecture.md) — Zoneless change detection, modular `@angular/fire/firestore`, `FirestoreDataConverter`, `DataService` vs `Facade` separation.
- [`dependency-inversion.md`](./.agents/rules/dependency-inversion.md) — `InjectionToken` (`APP_CONFIG`), provider scoping.
- [`firebase-security.md`](./.agents/rules/firebase-security.md) — `firestore.rules` schema validation (`hasOnly`, length bounds), `firestore.indexes.json`, App Check, mandatory rules unit tests.
- [`rxjs-strict-boundaries.md`](./.agents/rules/rxjs-strict-boundaries.md) — No `.subscribe()` in components; use `toSignal()` and higher-order operators.
- [`starter-conventions.md`](./.agents/rules/starter-conventions.md) — Lazy-loaded routes, `LocalizedTitleStrategy`, `@ngx-translate/core` v18 (`TranslatePipe`), `NG0200` circular DI prevention, re-authentication & modal stacking, `PublicSettings` 5-place checklist.
- [`testing-mandatory.md`](./.agents/rules/testing-mandatory.md) — Vitest (no Jasmine/fakeAsync), Firestore rules tests, Playwright E2E, and mandatory `npm run check:all` before finishing.

## Project Skills (`.agents/skills/`)
- [`ui-guidelines`](./.agents/skills/ui-guidelines/SKILL.md) — **Always read before any visual/HTML/SCSS change.** Design system, Bento layout, 4-role color budget, spacing tokens, anti-slop checklist, WCAG AA, mobile keyboard & overlays.
- [`firebase-feature-generator`](./.agents/skills/firebase-feature-generator/SKILL.md) — Step-by-step workflow for new Firestore features (Model → Converter → DataService → Signal Facade → Component → Rules → Account Deletion Cleanup).
- [`adjust-project-colors`](./.agents/skills/adjust-project-colors/SKILL.md) — Rebranding Light & Dark mode palettes across the app.
- [`repo-init`](./.agents/skills/repo-init/SKILL.md) — Initializing a new downstream repository from this template.
- [`sync-with-template`](./.agents/skills/sync-with-template/SKILL.md) — Syncing downstream projects with upstream template changes without overwriting app branding.
- [`legal-compliance`](./.agents/skills/legal-compliance/SKILL.md) — Auditing and updating GDPR/RODO Privacy Policy, Terms of Service, and Cookie Policy.
- [`guest-demo-showcase`](./.agents/skills/guest-demo-showcase/SKILL.md) — Creating/updating the guest demo showcase (only when explicitly requested).

## Quality Gate Commands
- `npm run check:all` — ESLint + Stylelint + Prettier + i18n parity + Vitest coverage + Angular production build.
- `npm run check:full` — Everything in `check:all` plus Firestore Security Rules tests (`npm run test:rules`) and Playwright E2E (`npm run e2e`).
