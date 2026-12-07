---
name: guest-demo-showcase
description: "Use this skill ONLY when the user explicitly asks to create, update, or generate a demo/showcase page for non-logged-in (guest) users. Never invoke this skill automatically during general feature development unless explicitly requested."
---

# Guest Demo & Standard User Business Showcase Skill

This skill guides the generation and customization of an interactive demo/showcase page (like `StarterShowcaseComponent` inside `HomeComponent`) for **non-logged-in (guest) users**.

Its core goal is to explain **what the service/application is**, clearly compare **what users can do without logging in vs. after logging in**, and provide an interactive preview of the **real business functionality available to standard logged-in users** — strictly excluding internal Admin/Settings tabs.

---

## 1. Activation & Invocation Rule (CRITICAL)

- **Explicit Invocation Only**: This skill MUST ONLY be invoked when the user **explicitly asks** to create, generate, or update the guest demo / showcase page.
- Do **NOT** trigger this skill automatically when adding regular features, services, or components unless the user explicitly asks to showcase them on the demo page.

---

## 2. Content & Business Focus Rules

1. **Focus on Standard User Business Cases (NO Admin/Settings Tabs)**:
   - The showcase must highlight the **actual post-login business workflows and features meant for standard users** (e.g., creating/managing domain items, calculators, dashboards, trackers, personal profile & workflows, interactive tools).
   - **NEVER** showcase or expose Admin Panel tabs, global system settings (`global-settings`, `public-settings`), user management tables, or internal administrative configuration.
   - Do not include "Live Theme & Locale Studio" or feature-flag admin toggles as business features—focus purely on what value the product delivers to a regular end-user.
2. **Clear Service Overview & "Without Login vs. With Login" Comparison**:
   - Explicitly explain **what the service is**, who it is for, and what problem it solves.
   - Present a dedicated, visually scannable comparison (aligned with [`ui-guidelines`](../ui-guidelines/SKILL.md) Bento cards) showing:
     - **Without Login (Guest Mode)**: What users can explore, calculate, preview, or test right now in the interactive demo without an account.
     - **With Login (Standard User Account)**: What unlocks after signing in (e.g., saving data to the cloud, full business workflows, personal history/dashboard, profile customization, real-time synchronization across devices).
3. **Interactive Business Examples**:
   - Let non-logged-in users actively click through realistic business scenarios with pre-populated sample data (e.g., interactive steppers, sample domain calculations, simulated item creation/filtering, or before/after results) so they immediately understand how the app works after login.

---

## 3. Strict Architectural Boundaries (Zero Service Pollution)

The demo page exists to demonstrate standard user capabilities without polluting core business services or databases:

1. **Services May Be Consumed, NEVER Polluted**:
   - The demo component **CAN** inject and use existing application services, domain calculation helpers, pipes, and utilities (e.g., `AuthService`, `CustomTranslateService`, `SnackbarService`, `DialogService`, or pure calculation/formatting methods from domain services).
   - **NEVER** put demo-only state, mock datasets, simulation steps, or showcase-specific logic inside any shared service (`src/app/_services/**` or `src/app/_database/**`).
2. **Component-Local Simulation State**:
   - All mock business examples, sample domain records, interactive sandbox states, and preview toggles MUST reside strictly inside the demo component folder (e.g., `src/app/home/starter-showcase/`) using local Angular `signal()` and `computed()` properties.
3. **Safe Guest Execution**:
   - Interactive examples on the demo page must work seamlessly for unauthenticated (`!isLoggedIn()`) visitors without triggering unauthorized Firestore reads/writes or permission-denied errors.

---

## 4. Visual Structure & Anti-Slop Design (Aligned with `ui-guidelines`)

Follow [`ui-guidelines`](../ui-guidelines/SKILL.md) in **Persuade / Showcase** mode (§0) and **strictly obey §15 (Avoiding AI Slop)**. Do **NOT** generate a generic SaaS landing template.

### Forbidden Showcase Clichés (NEVER generate):
- **No eyebrow pill badges above the hero headline** (e.g., `"✨ Preview mode"`, `"Powered by AI"`, `"Guest Mode"`).
- **No accented/colored single words** inside headlines, no gradient text, no em-dash split taglines, and no superlative marketing fluff (*"Monumental"*, *"Supercharge"*, *"Seamless"*, *"Next-gen"*).
- **No generic "3 Value Pillars / 3 Metric Cards" strip** (`.hero-metrics-strip` with 3 identical icon+title+text boxes) and **no fake metrics** (`"10x faster"`, `"99.9% uptime"`).
- **No repetitive card grids** stacking identical Bento boxes section after section. Vary layout rhythm between consecutive sections.

### Recommended Compositional Rhythm:
Wrap the page in `<div class="app-page-container">` using `styles.scss` spacing tokens (`--app-page-block`, `--app-section-gap`, `--app-card-padding`) and alternate section geometry:

1. **Product-First Hero (Asymmetric Split or Focused Statement + Live Signature Element)**:
   - Left-aligned, concrete headline (`Inter`, weight 700–800, tight tracking `-0.02em`) stating clearly **what the app does** — no filler.
   - Short, plain 1–2 sentence description (`max-width: 65ch`).
   - **One primary CTA + at most one secondary CTA**:
     - When `!isLoggedIn()`: Primary CTA to `rp.SEP + rp.LOGIN` + secondary action scrolling smoothly to `#demo-sandbox` (with `scroll-margin-top: 32px`).
     - When `isLoggedIn()`: Primary CTA to the main user workspace / `rp.SEP + rp.PROFILE`.
   - **Signature Element**: Pair the hero with a **real, interactive miniature preview of the actual product** (real UI, real sample data, clickable controls) instead of abstract illustrations or 3 metric boxes.

2. **Interactive Domain Sandbox (`#demo-sandbox`)**:
   - One focused, realistic interactive scenario where guests can actually use the core business logic (e.g., live calculator, interactive filterable list/table, or real workflow preview) powered by component-local `signal()` / `computed()` state.
   - Avoid generic "Step 1 → Step 2 → Step 3" filler if a direct interactive workspace communicates the product better.
   - May trigger real `DialogService` or `SnackbarService` feedback to show how the app behaves after login.

3. **Guest vs. Signed-In Access Comparison**:
   - A clean, scannable **two-column comparison or compact feature table** (not a wall of icon cards or status-chip soup) contrasting:
     - **Without Login (Guest)**: What works right now in the interactive preview.
     - **With Account (Standard User)**: Concrete unlocked capabilities (cloud persistence, personal history, saved settings, cross-device sync) + a single clear sign-in CTA.

4. **Legal & Trust Links (Optional, only if not already in the global footer)**:
   - Clean, understated links to Privacy Policy (`rp.PRIVACY_POLICY`), Terms of Service (`rp.TERMS`), and Cookie Policy (`rp.COOKIES`).

---

## 5. Implementation Checklist & Standards

1. **Strict [`ui-guidelines`](../ui-guidelines/SKILL.md) Compliance (Single Source of Truth)**:
   - **Page & Card Tokens (§14)**: Use `.app-page-container`, `.app-card-wide` (or appropriate width class), `var(--app-card-padding)`, and `var(--app-section-gap)` on the 8pt grid. Do **NOT** hardcode `28px` padding or custom page gutters.
   - **Unified Permanent Borders (§1, §3)**: All main Bento containers and structured sub-elements use `1px solid var(--app-primary-color)` permanently across all viewports (desktop, tablet, mobile). Do **NOT** use `--separator-line` switching to `--app-accent-color` on hover.
   - **Interactive Selected Sub-Elements (§5)**: Active toggles/tabs/selectors use the unified selected styling (`font-weight: 800`, `var(--app-accent-selected-bg)`, `2px solid var(--app-accent-color)`, accent halo & icon color).
   - **CSS Variables Only (§4, §7)**: Never hardcode HEX/RGB colors in component SCSS. Verify contrast in both Light and Dark modes.
   - **Calm Motion (§5, §15)**: Never use `translateY` on card hover; respect `prefers-reduced-motion`.
   - **Mobile-First Overflow Protection (§8, §16)**: Set `margin: 0 !important;` on `mat-card` inside grids/wrappers, wrap flex text cleanly (`word-break: break-word; white-space: normal;`), and ensure `0` horizontal scroll at `360px`.
   - **No Hardcoded Template Texts (§10)**: Provide full Polish (`pl`) and English (`en`) translations in `src/assets/i18n/` (`TranslatePipe`).
2. **Angular 21+ Zoneless Clean Code**:
   - Separate `.ts`, `.html`, and `.scss` files with `standalone: true` and `ChangeDetectionStrategy.OnPush`.
   - Inject services exclusively via `inject()`.
   - Use modern control flow (`@if`, `@for` with `track`).
3. **Verification (§17 Pre-Delivery Audit Gate)**:
   - Update/write unit tests (`*.spec.ts`) and run `npm run test:ci` and `npx ng build --configuration=local` to ensure 0 errors.
   - Run the **§17 Visual Browser Verification** on desktop (`1280px`) and mobile (`360px`) in both Light and Dark modes, fixing any visual, spacing, or contrast issues before finishing.
