---
name: ui-guidelines
description: "Use this skill ALWAYS when creating or modifying ANY visual element, component, or layout on the page."
---

# UI Design System Guidelines

This document serves as the single source of truth for the frontend styling of this application. The application follows a premium aesthetic inspired by Apple's clean minimalism with vibrant, professional color palettes.

## 0. Pre-Code Design Intent (Think Before Coding)
Before writing HTML/SCSS for any new page, section, or non-trivial component, commit to these design decisions so the result feels **purpose-built, not template-generated**:
1. **Surface Mode:**
   - **Operate / Read** (dashboards, admin panels, forms, tables, settings): prioritize precision, scannable density, familiar patterns, and restraint.
   - **Persuade / Showcase** (landing, guest demo, onboarding): allow bolder typographic hierarchy, asymmetric Bento layouts, and strong visual storytelling.
2. **Domain Concept & Signature Element:** Name **one distinctive, product-real focal point** rooted in the feature's domain (e.g., an interactive live preview, event timeline rail, key-value inspector panel, or before/after switcher) instead of describing features with generic text+icon cards. Build real domain micro-artifacts (compact data previews, progress bars, live status indicators, keyboard hints) rather than abstract illustrations.
3. **Anti-Monotony & Scale Contrast:** Never repeat the same layout geometry in two consecutive sections (e.g., alternate between asymmetric `70/30` Bento, full-width interactive tables/previews, split layouts, and compact lists). Pair **one dominant focal element** (bold display headline, oversized `tabular-nums` KPI, or primary workspace) with intentionally quiet supporting metadata - avoid making every element medium-sized and equal.
4. **Hierarchy & 1-to-3 Rule:** Every screen zone has **one clear primary action** and at most **three secondary actions**. Consolidate repeated controls (e.g., one page-level filter/toolbar instead of duplicating dropdowns inside every card).
5. **Viewport Scalability Plan:** Design fluidly from `360px` mobile to `1440px+` desktop using `clamp()`, CSS Grid (`minmax()`), and flex wrapping - never assume a single desktop width.

## 1. Core Principles
- **Extreme Cleanliness:** Whitespace is your best friend. Do not clutter interfaces. Use generous padding (e.g., `24px` or `32px` inside cards).
- **Soft Geometry:** Hard edges are forbidden. Everything uses a generous `border-radius`.
- **Soft Shadows & Unified Primary Color Borders:** **Top-level content containers (cards, Bento tiles, highlight tab content) AND standalone structured sub-elements** (e.g. pills, chips, spec boxes, selector nodes, inspector panels, metric containers, switch wrappers) MUST use a single, unified border color matching the project's primary brand theme (`border: 1px solid var(--app-primary-color);`) across all screen sizes (desktop and mobile alike), not only on hover. Avoid double/competing borders on directly nested cards (per §15, use subtle background tint `var(--app-nested-surface-color)` or spacing instead of wrapping a bordered card inside another bordered card). Prefer clean selector specificity or CSS `@layer` instead of `!important` so downstream projects can override styles cleanly. Keep borders clean and thin (`1px`). Popups and floating modals (such as the cookie banner) must NOT have card borders. Special status banners (such as non-production admin warning alerts) must maintain their dedicated semantic styling (e.g. amber alert border and accent bar) rather than being overridden by standard card borders.
- **Vibrant Call-to-Actions (CTAs):** Primary actions should pop against the clean white/dark background.
- **Calm Motion:** We avoid jerky layout shifts or jumping elements (e.g., no `translateY` on hover for cards). We prefer subtle shadow highlights instead.

## 2. Typography
- **Primary Font:** `Inter` (Google Fonts). Never use Roboto.
- **Hierarchy:** 
  - Main titles (h1, h2) should be bold (weight 700 or 800) and large.
  - Body text should be readable, often with a slightly muted color (use CSS variables for secondary text) rather than pure black or pure white.

## 3. The "Bento" Card System
All content must live inside premium cards. When creating new components, structure them as "Bento boxes".
- **Border Radius:** Use global CSS variables for standard cards.
- **Shadow (Light Mode):** Use global CSS elevation variables/classes.
- **Backgrounds:** Use global CSS variables for surface and nested backgrounds.
- **Unified Primary Color Borders:** Every main container (`mat-card`, `.bento-card`, `.hero-bento-card`, `.bento-role-card`, `.highlight-tab-content`, custom tiles) as well as structured sub-elements inside them must have a unified 1px border matching the primary brand color (`var(--app-primary-color)`) permanently applied at all times across all viewports (desktop, tablet, mobile). Floating banners/popups like cookie consent should not have container borders.
- **Alert & Status Card Exceptions:** Special semantic alert cards (`.app-alert-warning`, error banners) retain their dedicated alert border colors (`border: 2px solid $alert-warning-border; border-left: 6px solid $alert-warning-accent;` via higher selector specificity, without `!important`) and must not receive the generic card border.

*Use the global SCSS classes and variables defined in `styles.scss` rather than hardcoding these values.*

## 4. Color Palette
The exact colors are defined and can be changed by the developer in `styles.scss` (when rebranding or adjusting application colors across Light and Dark modes, follow the [`adjust-project-colors`](../adjust-project-colors/SKILL.md) skill). Always use CSS variables (`var(--name)`) instead of raw HEX values.
- **Strict 4-Role Color Budget (Whole-System Consistency):** Never invent ad-hoc colors or mix multiple accent hues. Every visual element in the entire application must use one of these 4 roles:
  1. **Neutrals:** `var(--app-background-color)`, `var(--app-surface-color)`, `var(--app-nested-surface-color)`, `var(--app-text-primary)`, `var(--app-text-secondary)`.
  2. **Primary Brand (`var(--app-primary-color)`):** Structural identity only - navbar, footer, primary buttons, and unified `1px` borders.
  3. **Single Interactive Accent (`var(--app-accent-color)`):** Unified across **every** interactive control and highlight in the app - selected tabs/toggles, checkboxes, radio buttons, slide-toggles, dialog icons, links, and `:focus-visible` rings. Must be **refined, restrained, and harmonized with `$app-primary-color`** - never default to generic AI purple (`#4f46e5`) or overly bright/neon shades, and always include a calm, WCAG AA override in `.dark-theme`.
  4. **Semantic Status Only:** Success (`$app-green-color`), Error/Destructive (`$app-red-color` / `var(--app-warn-color)`), and Warning alerts (`--alert-warning-*`) - reserved strictly for status feedback, never decoration.
- **Light Mode (Default):**
  - Background & Surface: Use `var(--app-background-color)` and `var(--app-surface-color)`
  - Text: Use `var(--app-text-primary)` and `var(--app-text-secondary)`
  - Accents & Primary: Use `var(--app-primary-color)` (used for unified element borders, navbar/footer, highlights), `var(--app-accent-color)`, `var(--app-warn-color)`
- **Dark Mode:**
  - Background & Surface: Use `var(--app-background-color)` and `var(--app-surface-color)`
  - Nested Cards: Use `var(--app-nested-surface-color)`
  - Text: Use `var(--app-text-primary)` and `var(--app-text-secondary)`

## 5. Micro-interactions
- **Hover States:** Buttons and interactive cards must have a transition.
  - Cards & Sub-elements: The unified border (`var(--app-primary-color)`) is already applied permanently at all times. On hover (on desktop), intensify the `box-shadow` (`0 15px 35px -5px rgba(0,0,0,0.12)`). **ABSOLUTELY NO BOUNCING**: do NOT use `translateY` or any position-shifting transforms on hover for cards.
- **Active States:** Buttons scale down subtly (`transform: scale(0.98)`).
- **Toggle Controls & Selected State Standard:**
  - **All toggles, segmented switches, tabs, and interactive selectable items** (theme toggle: Jasny / Ciemny, auth mode switch, showcase stage tabs, section navigation links in popovers and mobile bottom sheets) **MUST be styled identically when selected** — matching `.sheet-seg-btn.active` in `navbar.component.scss`:
    1. **Bold Label Text:** `font-weight: 800;`
    2. **Subtle Background Tint:** `background-color: var(--app-accent-selected-bg);`
    3. **Clean Accent Border:** `border: 2px solid var(--app-accent-color);`
    4. **Accent-Themed Nested Icons & Text:** `color: var(--app-accent-color);`
    5. **Avoid `!important`:** Use clean selector specificity or CSS `@layer` instead of `!important` so downstream projects can override styles without specificity wars.
    6. **NO Extra Halo / Outer Ring Shadows:** NEVER add `box-shadow: 0 0 0 1px var(--app-accent-color)` or drop-shadow halos on selected items — that visually doubles the border thickness and makes controls look clunky and heavy. Keep selection crisp, flat, and consistent across the entire app.

## 6. Loading States (Skeletons)
- **No Disappearing Content:** When loading data (e.g. fetching user details or waiting for a server response), do not use full-page spinning loaders (`mat-spinner`) or completely hide/re-render the container. Compact inline `<mat-spinner [diameter]="20">` inside a disabled submit button during form submission is the only permitted exception.
- **Always Use Skeletons:** Use a blurred layout skeleton (`<app-skeleton>`) that mirrors the shape of the incoming content. Reference the animation on the `login` page for the expected behavior. This prevents layout shifts and gives a premium, seamless feel.

## 7. Theming and Colors (CSS Variables & SCSS Imports)
- **NEVER `@use "src/styles.scss"` in Component Stylesheets:** Importing `src/styles.scss` inside a component `.scss` file duplicates the entire global stylesheet and Angular Material theme (~180 kB) into that component's bundle!
  - Prefer CSS custom properties (`var(--name)`) directly in component SCSS (no import needed at all).
  - If you need SCSS variables (`$app-primary-color`, `$dark-*`, `$navbar-font-size`, etc.), import ONLY the zero-CSS-output partial: `@use "src/styles/_variables.scss" as *;`.
  - Keep `src/styles/_variables.scss` strictly free of CSS rules (variables/mixins/forwards only).
- **No Hardcoded Colors in Components:** Never hardcode colors (HEX, RGB, etc.) in component SCSS files (e.g. `login.component.scss`).
- **Use Global Variables:** All colors must be defined as CSS custom properties (`var(--name)`) in `styles.scss` (inside `:root` and `.dark-theme`). Components should only consume these variables.
- **Bind CSS Variables to SCSS Variables:** Do not hardcode HEX values directly into CSS variables (e.g. `--color: #ffffff;`). Instead, define them as SCSS variables in `src/styles/_variables.scss` (e.g. `$app-surface-color: #ffffff;`) and bind them using interpolation in `styles.scss`: `--app-surface-color: #{$app-surface-color};`. This ensures a single source of truth for the entire application palette.

## 8. Responsiveness and Overflow (Mobile First)
- **Unified Permanent Borders on Main & Sub-Elements:** All cards/Bento tiles, tables, and structured sub-elements must display their unified primary theme border (`1px solid var(--app-primary-color);`) permanently across all viewports (desktop, tablet, mobile).
- **Selected vs. Unselected Clarity:** In layouts where sub-elements or toggles are selectable (theme switch, language toggle, tabs, step selectors), ensure the active item is distinguished by bold font (`font-weight: 800;`), background tint (`var(--app-accent-selected-bg)`), accent border, and colored icons.
- **Prevent Text Overflow:** ALWAYS assume that text (especially warning notes, banners, or long user-generated content) might be too long for mobile screens.
- **Flexbox & Wraps:** When placing text inside a `display: flex;` container, always ensure it can wrap. Apply `word-break: break-word;` and `white-space: normal;` to `<span>` or text elements inside flex containers to prevent horizontal scrolling or cut-off text on phones.
- **Card Width Overflow (100% vs Margins):** `mat-card` components have a global responsive margin (`margin: clamp(...)` in `styles.scss`). If you set `width: 100%` on a `mat-card`, it will exceed the viewport and get cut off on mobile devices. To fix this, use a layout width class (`.app-card-wide` / `.app-card-medium` / `.app-card-narrow`) or reset `margin: 0;` via clean selector specificity (avoiding `!important`) when forcing `width: 100%`, and use `padding` on the parent container instead.
- **Responsive Equal-Width Action Button Rows (Desktop → Tablet → Mobile):** When placing multiple action buttons in a horizontal row (CTAs, form actions, toolbar button groups), use `display: flex; flex-wrap: wrap; gap: 12px;` on the container and `flex: 1 1 200px;` on each button so that:
  - on **desktop**, all buttons share equal width and fill 100% of the row,
  - on **tablets**, if e.g. 3 buttons no longer fit in one row, 2 share the first row equally (50%/50%) and the 3rd wraps to fill 100% of the next row,
  - on **mobile (`< 768px`)**, all buttons stack vertically at `width: 100%` for easy thumb reach and visual consistency.

## 9. Angular Material Integration
When using Angular Material components:
- **Buttons (`mat-mdc-button`):** Must be rounded. The global `styles.scss` forces a `border-radius: 12px`. Do not override this to make them sharp.
- **Icons (`mat-icon`) Inside Buttons & Compact Controls:** Angular Material sets `overflow: hidden` on `.mat-icon` and constrains button icons to a tight `1.125rem` box, which can clip icon glyphs at 100% browser zoom due to subpixel rounding. Always ensure `mat-icon` inside buttons or custom-sized icon containers uses `overflow: visible; display: inline-flex; align-items: center; justify-content: center; line-height: 1; flex-shrink: 0;` and matching integer `font-size`, `width`, and `height` (e.g., `20px`).
- **Form Actions:** Primary action buttons in forms (e.g. "Save", "Cancel", "Send reset link") must be identically sized. Use the `.app-action-button` class to enforce `width: 100%` and a consistent `48px` height.
- **Inputs (`mat-form-field`):** Use the `appearance="outline"` style exclusively. The outlines should be subtle, with soft focus rings.
- **Elevation:** Do not use `mat-elevation-z*` classes. They look outdated. Use our custom soft shadow classes.

## 10. Internationalization (i18n)
- **No Hardcoded Texts:** Never hardcode user-facing texts (like "Continue with Google" or "Premium Accelerator") directly into HTML templates.
- **Always Use Translation Pipes:** Always define keys in `src/assets/i18n/pl.json` and `en.json`, and use the `translate` pipe (e.g., `{{ 'login.promo.title' | translate }}`).

## 11. Security and Admin Panel
- **Role Security:** EVERY single page, tab, or section within the "Admin Panel" MUST be secured by a specific access role (e.g. `ADMIN_PAGE_ACCESS`, `ADMIN_CORE_SETTINGS`). Do not create globally accessible sections in the admin panel. Use the `AccessRoleService` and `@if` blocks or route guards to protect all features.

## 12. Dialogs, Popups & Feedback
- **Always Use the Generic Popup:** Whenever a new confirmation, warning, error, or informational popup is required, do NOT create a new component. You MUST use the existing `DialogComponent` via the `DialogService` (`openConfirmDialogWithData`).
- **Customization:** The generic popup supports title, message, cancel/confirm button texts, built-in types (CONFIRMATION, WARNING, ERROR), as well as custom Material icons (`icon`, `iconColor`, `iconSize`) that automatically scale responsively.
- **Consistent Popup Button Colors:** In every dialog/popup, the **Cancel** button MUST use `mat-raised-button color="warn" class="app-action-button"` (red) and the primary confirm/submit button MUST use `mat-raised-button color="primary" class="app-action-button"`.
- **Semantic Toasts & Firebase Errors:** Prefer `SnackbarService` semantic methods (`success()`, `error()`, `warning()`, `info()`) for proper styling and screen-reader politeness. Never pass raw `FirebaseError` / `Error` objects to `SnackbarService` — always map auth errors through `getFirebaseAuthErrorKey()` (`src/app/_services/auth/firebase-error.util.ts`). Ensure both semantic and default snackbar action buttons (e.g. PWA update `openForeverSnackBar`) have WCAG AA contrast in `.dark-theme`.
- **Mobile Virtual Keyboard Avoidance (All Input Popups):** Every dialog/popup with form inputs (`<input>`, `<textarea>`, `<select>`) MUST keep focused inputs visible above the mobile virtual keyboard: preserve `interactive-widget=resizes-content` in `index.html`, `MobileKeyboardService` (`--keyboard-inset` + `scrollIntoView`), and scrollable `mat-dialog-content`. Never override `.cdk-global-overlay-wrapper` `padding-bottom` or `.mat-mdc-dialog-panel` `max-height` in ways that defeat `--keyboard-inset`. Keep `e2e/mobile-dialog-keyboard.spec.ts` green.
- **Unsaved Changes Protection (Routed Forms & Form Popups):**
  - **Routed form pages:** Every routed page containing an editable form MUST implement `HasUnsavedChanges` (`hasUnsavedChanges(): boolean`) and attach `canDeactivate: [unsavedChangesGuard]` (`src/app/_services/guard/unsavedChangesGuard.ts`) in `app.routes.ts` so users are prompted before accidentally navigating away with unsaved edits.
  - **Form dialogs/popups:** Every `MatDialog` containing a form or user-input flow MUST be opened with `disableClose: true` so clicking the backdrop or pressing `Escape` cannot accidentally close the dialog and discard input (only read-only preview modals like `ImagePreviewDialogComponent` may allow backdrop/Esc close).

## 13. Scrolling to Elements
- **Always Include Visual Padding (Offset):** When programmatically or declaratively scrolling to a specific element (e.g., via `scrollIntoView()`, `window.scrollTo()`, or anchor navigation), never scroll so the element sits flush against the very top edge of the viewport or sticky header.
- **Keep Breathing Room:** Always maintain comfortable visual padding (e.g., `24px`–`32px` of extra space, or `80px`–`100px` when accounting for a sticky top bar). Prefer setting `scroll-margin-top` in CSS on target elements or calculating a top offset with `behavior: 'smooth'` so the scrolled-to element looks balanced and well-framed.


## 14. Page Layout & Spacing System (Consistency Rule)
Inspired by Apple's Human Interface Guidelines: consistent margins, a predictable rhythm and an 8pt grid make an interface feel calm and "designed". Spacing must be **identical on every page** - users should never notice the content jumping when navigating between routes.

- **Single Source of Truth:** All page-level spacing comes from CSS tokens defined in `styles.scss` (`:root`):
  | Token | Value | Purpose |
  |---|---|---|
  | `--app-page-gutter` | `clamp(16px, 4vw, 32px)` | Left/right edge of the page |
  | `--app-page-block` | `clamp(24px, 4vw, 48px)` | Gap between navbar ↔ main element and main element ↔ footer |
  | `--app-section-gap` | `clamp(16px, 2.5vw, 24px)` | Vertical gap between stacked cards/sections |
  | `--app-card-padding` | `clamp(20px, 3vw, 32px)` | Inner padding of main page cards and `.highlight-tab-content` |
  | `--app-tab-content-gap` | `24px` | Gap between a tab header and the tab content (applied globally to `.mat-mdc-tab-body-content`) |
- **Every routed page MUST start with `<div class="app-page-container">`** and place its main element(s) inside, using a width class (`.app-card-wide` 1200px, `.app-card-medium` 800px, `.app-card-narrow` 500px). Do not add your own outer `margin`/`padding`/`calc(100% - Xpx)` widths on page wrappers - the container already handles gutters and top/bottom spacing. Pages with a custom root (e.g. login) must use the same tokens: `padding: var(--app-page-block) var(--app-page-gutter);`.
- **Main cards** get `margin: 0` and `padding: var(--app-card-padding)` (handled by the width classes). Never hardcode `20px`, `40px`, `clamp(5px, 5cqi, 20px)` etc. for page-level spacing.
- **Tabs:** Content under tabs (Profile → "Twoje dane" / "Twoje role", Admin → Settings → Users...) must NOT add its own top padding. The global `--app-tab-content-gap` provides it. **Nested tab groups** (e.g. Admin → Ustawienia → Ustawienia globalne) must stack directly under each other with NO gap between tab headers - the gap appears only once, above the final (innermost) content (handled globally via `:not(:has(.mat-mdc-tab-group))`). Inner grids inside tabs use `padding: 0` and `gap: var(--app-section-gap)` (or `20px`/`24px` on the 8pt grid).
- **8pt Grid:** Any other spacing value should be a multiple of 4/8 (`4, 8, 12, 16, 24, 32, 48, 64`). Avoid odd values like `10px`, `18px`, `30px`, `40px` vs `48px` mixed randomly.
- **Group by proximity:** Related elements sit closer together (8–16px) than unrelated groups (24–48px). Space communicates structure better than extra borders or dividers.

## 15. Avoiding "AI Slop" (Make it Look Designed, Not Generated)
"AI slop" is the recognizable fingerprint of interfaces generated from statistical averages of templates: glowing purple gradients, three identical icon cards, emoji bullets, vague marketing copy. It instantly signals low effort. Every new page/section must pass this checklist.

**Forbidden patterns (do NOT generate):**
- **Mesh/blob gradient backdrops, radial glows, floating "orbs"** and purple-to-indigo/violet-to-blue gradients behind heroes. Use solid surfaces from the palette; depth comes from contrast, typography and spacing.
- **Glassmorphism everywhere** (`backdrop-filter: blur` on regular cards). Reserve blur for genuinely floating layers (sticky navbar, overlays).
- **The generic "3 identical feature cards"** row (icon + bold title + 2 lines of text) repeated section after section. If a grid is needed, vary sizes intentionally (one dominant tile + supporting tiles) or use a list/table.
- **Emojis as UI decoration** in headings, buttons, bullets or labels (🚀 ✨ 🔥 ⚡). Use Material icons sparingly and only when they add meaning. Exception: functional flags in the language switcher.
- **Icon in every heading / every list item.** An icon must earn its place (recognition, scanning), not fill space.
- **Gradient text, glowing borders, "shine" sweeps, pulsing badges, and decorative animated elements** with no function.
- **Pill badges above every heading** ("✨ New", "Powered by AI", "Premium") and eyebrow labels on every section.
- **Vague, superlative copy:** "Supercharge your workflow", "Seamless", "Next-generation", "Unleash", "Elevate", "Blazing fast", "Monumental", "Revolutionary". Copy must be specific: say what the feature does, with real names, numbers and constraints.
- **Fake metrics & fake social proof** ("10x faster", "99.9% uptime", "Trusted by 10,000+ teams") that are not real data.
- **No Em-Dashes (`—`) in UI Copy:** Never use long typographic em-dashes (`—`) in headings, descriptions, dialogs, or labels, as they are a recognizable AI-generated text cliché. Use a regular hyphen (`-`), colon (`:`), or separate sentences instead.
- **Overly long hero headings split with colored spans and em dashes**, accented single words in headings, ALL-CAPS eyebrow labels above every section, and text centered everywhere. Left-align body content; center only short headings/hero statements.
- **Shadow + border + gradient + blur on the same element**, **cards nested inside cards** with competing borders, and **"status-chip soup"** (more than 1–2 badges/chips per card or table row). Pick one primary means of separation (here: the unified 1px border, see §1) and keep shadows subtle.
- **Predictable staggered entrance animations** on every scroll or section load.

**Do instead (Apple / Linear / Stripe level craft):**
- **Show the real product:** real screens, real data tables, real settings, real code snippets - not abstract illustrations of "features".
- **Strong typographic hierarchy** carries the design: one clear headline, tight letter-spacing on large text (`-0.02em`), comfortable body line-height (1.5–1.6), max line length ~65–75 characters (`max-width: 65ch`), and `font-variant-numeric: tabular-nums` on numbers, counters, prices, and table columns.
- **Distill before adding ("Less, but better"):** If a layout feels heavy or noisy, remove competing borders, redundant dividers, or extra metadata before adding new styling.
- **Restraint with color:** neutral surfaces, the brand color for structure (borders, navbar), and the accent color **only** for primary actions and selected states. One accent per view.
- **Purposeful whitespace and rhythm** (§14) instead of decoration. Vary section density deliberately - not every section is a card grid.
- **Consistent, functional motion:** 150–300ms ease transitions for state changes only (hover, focus, selection, expansion). Respect `@media (prefers-reduced-motion: reduce)`.
- **Concrete microcopy:** short, human, task-oriented labels ("Zapisz zmiany", "Dodaj użytkownika") - never filler.
- **Self-review before finishing:** Ask "Could this section belong to any random SaaS template?" If yes, remove decoration and make it specific to this application.

## 16. Complete States, Accessibility & Scalability Floor
Every interactive component and view must handle real-world edge cases cleanly:
- **Full State Coverage:** Never ship only the "happy path". Account for:
  - **Loading:** `<app-skeleton>` matching final layout shape (§6).
  - **Empty:** Clear, concise explanation + direct next action (never an unexplained blank box).
  - **Error:** Inline, human-readable error message with a recovery/retry action (never silent failure).
  - **Disabled:** Visually distinct (`opacity` / muted token) with `disabled` or `aria-disabled="true"`.
  - **Keyboard Focus (`:focus-visible`):** Every interactive element must have a clear, high-contrast focus ring. Never set `outline: none` without a visible `:focus-visible` replacement.
- **Contrast & Semantics (WCAG AA):** Maintain at least `4.5:1` contrast for normal text and `3:1` for large text, icons, and interactive borders in **both Light and Dark modes** (watch out for muted gray-on-gray text AND dark `$app-primary-color` icons/text on dark surfaces - never use static SCSS `$app-primary-color` / `$app-accent-color` for foregrounds in components; always use CSS variables and ensure `.dark-theme .mat-icon.mat-primary` resolves to a high-contrast light tint like `var(--app-accent-color)`). Use semantic `<button>` vs `<a>`, sequential headings (`h1` → `h2` → `h3`), and `aria-label` on icon-only buttons.
- **Touch Targets & Alignment:** Interactive controls must be at least `44×44px` on mobile (min `36–40px` on desktop). Sibling buttons, inputs, chips, and badges in the same row must share consistent heights and vertical alignment.
- **Scalable Tables & Long Strings:** Wrap data tables in a responsive scroll container (`overflow-x: auto`) or provide a mobile card layout so tables never trigger page-level horizontal scroll. Assume Polish/translated strings and user emails can be 2× longer than English - handle via clean wrapping or `text-overflow: ellipsis` + tooltip.

## 17. Mandatory Pre-Delivery Audit Gate (Audit → Distill → Polish)
Before finishing ANY UI task, run this pass/fail self-audit on your changes and fix any failures immediately:
1. **Viewport & Overflow (`360px` / `768px` / `1280px+`):** Zero horizontal page scroll; `mat-card` with `width: 100%` has `margin: 0` (via layout class or clean selector specificity); flex text wraps cleanly; sibling buttons/badges have equal heights.
2. **Layout & Tokens:** Page uses `.app-page-container` and `styles.scss` spacing tokens (§14) on the 8pt grid; zero hardcoded HEX/RGB colors in component SCSS; looks balanced in **both Light and Dark modes**.
3. **States & Accessibility:** Loading skeleton, empty, error, disabled, and `:focus-visible` states are covered; icon-only buttons have `aria-label`; numbers use `tabular-nums`; contrast passes WCAG AA.
4. **i18n & Project Standards:** Zero hardcoded user-facing strings (keys added to `pl.json` and `en.json`); generic `DialogService` used for popups; Admin sections guarded by `AccessRoleService`.
5. **Anti-Slop, Originality & Distill:** No forbidden AI clichés (§15), no redundant borders/nested cards/chip soup, no vague marketing copy. Consecutive sections vary in layout rhythm, and the view has a clear, domain-specific focal point (§0). Every element earns its space.
6. **Visual Browser Verification (New Pages & Major Layout Changes):** For new views, landing/demo pages, or significant layout refactors, verify the rendered page in the browser at desktop (`1280px`) and mobile (`360px`) in both Light and Dark modes (skip for minor copy or single-property tweaks). Fix any visual misalignment, overflow, or contrast issues before finishing.
7. **Mobile Keyboard, Overlays & Production Parity (Always Check on UI/Feature Changes):**
   - **Input popups on mobile:** Focused inputs inside dialogs must stay above the virtual keyboard (`MobileKeyboardService` + `--keyboard-inset` + scrollable `mat-dialog-content`).
   - **Overlays & native modals:** Blur focused descendants before hiding an overlay with `inert`, and call `ChangeDetectorRef.detectChanges()` before opening native browser modals (e.g. `beforeinstallprompt.prompt()`) so backdrops never freeze on screen.
   - **Dark mode overlays & snackbars:** Verify default and semantic snackbar action buttons, dialogs, and `<app-brand-icon>` have WCAG AA contrast in `.dark-theme`.
   - **Production CSP + Service Worker:** Any new external URL (font, script, image, API) must be added to both its specific CSP directive **and** `connect-src` in `firebase.json` so `ngsw-worker.js` `fetch()` is not blocked in production.

## 18. Navigation Bar & Mobile Bottom Sheet
- **Add New Links in Both Places:** Every new navigation link in `NavbarComponent` MUST be added to both `<!-- Add new link here part 1/2 -->` (desktop `.full-menu`) and `<!-- Add new link here part 2/2 -->` (mobile `.sheet-nav-list` inside the Bottom Sheet) and must call `closeMobileMenu()` on navigation.
- **Mobile Bottom Sheet Conventions:**
  - Navigation items use `.sheet-nav-item` (`min-height: 48px`) with **monochromatic `<mat-icon>` in `var(--app-text-secondary)`** (never colorful icons or emojis).
  - The middle `.sheet-scroll-body` scrolls vertically (`max-height: 85dvh`), keeping the top handle and bottom auth footer pinned.
  - Keep preferences ordered **Language (expandable vertical list, scalable to many languages) → Theme (2-state segmented switch)**.
  - Keep the footer action centered: filled `var(--app-primary-color)` for **Login**, and borderless transparent `$app-warn-color` for **Logout**.
