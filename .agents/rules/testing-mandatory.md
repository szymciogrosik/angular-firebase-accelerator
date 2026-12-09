# Mandatory Testing & Quality Gate Standards

## Core Requirement
Every time you modify existing code, add new features, refactor components/services, or fix bugs, you **MUST** write or update comprehensive automated tests covering:
1. **Happy paths**: Standard user flows and expected operational outputs.
2. **Error paths**: Handling failed promises, HTTP/Firebase network failures, thrown errors, and validation rejections.
3. **Edge cases**: Empty strings, `null`, `undefined`, boundary numeric values, special characters, whitespace, unauthorized access, and unexpected inputs.

**Never finish a task without running `npm run check:all` (ESLint + Stylelint + Prettier + i18n parity + CSP hashes + Vitest + Build) and ensuring 100% of checks pass.**

---

## Testing Principles in this Repository

### 1. Zoneless Angular + Vitest Architecture
- This application uses `provideZonelessChangeDetection()` and **Vitest** (`@angular/build:unit-test`).
- **DO NOT** use Jasmine APIs (`jasmine.createSpyObj`, `jasmine.clock()`, `expectAsync`, `.toBeTrue()`, `.toBeFalse()`) or `fakeAsync()` / `tick()`.
- Use Vitest APIs instead:
  - Mocks & spies: `vi.fn()`, `vi.spyOn(obj, 'method')`
  - Timers: `vi.useFakeTimers()`, `vi.setSystemTime(...)`, `vi.advanceTimersByTime(...)`, `vi.useRealTimers()`
  - Async rejections: `await expect(promise).rejects.toThrow(...)`
- Trigger change detection explicitly when testing DOM updates: `fixture.detectChanges()`.

### 2. Angular Signals & Facades
- When testing Signals and `computed()` values, mutate the underlying signal state and assert on the computed signal value:
  ```typescript
  expect(facade.myComputedSignal()).toEqual(expectedValue);
  ```

### 3. Mocking Dependencies
- Mock Firebase services (`Auth`, `Firestore`, `Storage`) and routing (`Router`, `ActivatedRoute`) with plain objects + `vi.fn()`:
  ```typescript
  const authMock = { signOut: vi.fn().mockResolvedValue(undefined) };
  TestBed.configureTestingModule({
    providers: [
      { provide: Auth, useValue: authMock },
      provideZonelessChangeDetection()
    ]
  });
  ```
- For `@ngx-translate/core`, provide `provideTranslateService()` and import `TranslatePipe` (not `TranslateModule`) in standalone components.

### 4. Firestore Rules, E2E & Accessibility Tests
- Whenever you add or modify collections in `firestore.rules`, add corresponding tests in `firestore-rules-tests/firestore.rules.spec.ts` (`npm run test:rules`).
- For critical user journeys, add Playwright E2E tests in `e2e/` (`npm run e2e`, which auto-starts Firebase Emulators and seeds default users via `scripts/seed-emulators.mjs`).
- **Accessibility (`@axe-core/playwright`)**: Keep `e2e/a11y.spec.ts` green across Light and Dark modes (WCAG 2.1 AA) whenever adding new routes or major UI components.

### 5. Linters, Formatting, i18n & CSP Checks
- **Stylelint** (`npm run lint:styles`): Enforces SCSS rules including `color-no-hex` and `app/no-global-styles-import` (components must never `@use "src/styles.scss"`).
- **Prettier** (`npm run format:check`): Enforces consistent formatting across `.ts`, `.html`, `.scss`, and `scripts/**/*.mjs`.
- **i18n Parity & Copy** (`npm run check:i18n`): Verifies key parity between `pl.json` and `en.json` and checks copy hygiene.
- **CSP Hash Integrity** (`npm run check:csp`): Verifies that every inline `<script>` in `src/index.html` has a matching SHA-256 hash in `firebase.json`.

### 6. Continuous Integration Verification
- Always execute:
  ```bash
  npm run check:all
  ```
- ESLint (`npm run lint`), Stylelint (`npm run lint:styles`), Prettier (`npm run format:check`), i18n (`npm run check:i18n`), CSP (`npm run check:csp`), Vitest (`npm run test:ci`), and `npm run build` must all exit with code 0 and 0 failures. The CI pipeline (`.github/workflows/ci-pr-tests.yaml`) blocks merging into `main` if checks fail.
