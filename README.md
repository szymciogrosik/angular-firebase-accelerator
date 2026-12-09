# Angular Firebase Accelerator

Fast Angular app with Firebase Auth + Firestore, deployed to both GitHub Pages and Firebase Hosting.

**Live:**
- GitHub Pages: https://szymciogrosik.github.io/angular-firebase-accelerator/
- Firebase Hosting: https://angular-firebase-accelerator.web.app/
- Codefromheaven Hosting: https://starter.codefromheaven.dev.web.app/

Everytime when in the following README file occur 
- APPLICATION_NAME it means "angular-firebase-accelerator"
- REPO_NAME it means "angular-firebase-accelerator"

---

## Stack

- Angular (latest CLI, Zoneless, Standalone)
- Firebase Authentication + Firestore (with multi-tab Offline Persistence)
- Cloudinary (free image hosting & CDN optimization for profile pictures)
- GitHub Actions (CI quality gates + deploy to GH Pages and Firebase)

---

## Architecture & Security Notes

- **Route Guards (`src/app/_services/guard/`)**:
  - `authenticatedGuard` — requires login and preserves `returnUrl` (validated to local paths only in `LoginComponent`).
  - `guestGuard` — redirects already logged-in users away from `/login`.
  - `emailVerifiedGuard` — blocks protected routes (attached to `/admin`) when `requireEmailVerification` is enabled and the user's email is unverified.
  - `adminPageGuard` & `adminRoleGuard([AccessRole...])` — role-based admin access (waits for auth initialization before deciding).
  - `unsavedChangesGuard` — `CanDeactivateFn` for routed form pages implementing `HasUnsavedChanges`; every routed form page should attach it, and every form `MatDialog` should be opened with `disableClose: true` to prevent accidental close via backdrop click or `Escape`.
- **Firestore Security Rules (`firestore.rules`)**:
  - `ADMIN_PAGE_ACCESS` grants read-only access to the admin panel and users list; `ADMIN_CORE_SETTINGS` is required to edit `public_settings` or create/update/delete users.
  - Self-registration checks `public_settings/general.allowForRegistering != false` and enforces `roles: []` and `isDeleted: false`.
  - **Adding new editable profile fields**: update the `keys().hasOnly([...])`, `affectedKeys().hasOnly([...])`, and `isValidUserProfileFields(...)` whitelists in `firestore.rules` or Firestore will reject user profile writes with `permission-denied`.
- **Firebase Hosting Security Headers (`firebase.json`)**:
  - Includes `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy` (CSP). When integrating new third-party APIs, fonts, or image CDNs, allowlist their domains in the CSP header.
- **Privacy & Offline Support (`src/app/app.config.ts`)**:
  - Firestore uses `persistentLocalCache` (`persistentMultipleTabManager`) for offline resilience.
  - Firebase Analytics is initialized only when `cookie_consent` is `'all'` in `localStorage` (selecting "Necessary only" stores `'essential'` and skips Analytics).
- **Component Styling (`src/styles/_variables.scss`)**:
  - Never `@use "src/styles.scss"` inside component `.scss` files (it duplicates ~180 kB of global Material styles per component). Use CSS variables (`var(--...)`) or `@use "src/styles/_variables.scss" as *;`.

---

## Quick start

> Requires **Node.js 22+** (see `.nvmrc`).

```bash
# install deps
npm install

# initialize local environment files (copies environment-example.ts if missing)
npm run setup

# run locally
ng serve
# open http://localhost:4200

# production build (default configuration)
npm run build

# code formatting (Prettier)
npm run format:check
npm run format

# run tests (interactive watch mode - Vitest)
npm test

# run lint + unit tests with coverage + build
npm run check:all

# first-time setup for Playwright E2E browsers (run once per machine)
npx playwright install chromium

# run E2E tests (auto-starts Auth & Firestore emulators + seeds default users)
npm run e2e

# run Firestore security rules unit tests (requires Firebase CLI + Java)
npm run test:rules

# run everything (lint + unit tests + build + rules tests + E2E)
npm run check:full

# local development with Firebase Emulators (without touching production)
# Terminal 1:
npm run emulators
# Terminal 2:
npm run seed:emulators
npm run start:emulator
```

---

## Use the template

Create a fresh repo from the template. **Do not** copy branches.

Pushing or merging a PR into `main` automatically builds and deploys to both Firebase Hosting (including `firestore.rules`) and GitHub Pages.

---

## Connect with template (ONLY FIRST TIME)

1. Add the template repo as a remote source named "template", execute the script:
```bash
./script_connect_with_template.sh
```
 
2. Resolve the Conflicts in IntelliJ At this exact point, Git will pause the merge and say CONFLICT. 
- Open IntelliJ IDEA. 
- IntelliJ will detect the conflicting files. You can right-click them -> Git -> Resolve Conflicts. 
- Use IntelliJ's side-by-side three-way merge tool to pick which changes you want from the template vs. what you want to keep in your original app.

3. Commit and Push: 
Once all conflicts are marked as resolved in IntelliJ, finalize the merge process: 
```bash 
git commit -m "Permanently link template history"
```
```bash 
git push origin main
```

---

## Sync with template (Do this every time you want updates from template repo)

1. Fetch the latest template data, execute the script:
```bash
./script_sync_with_template.sh
```
 
2. Resolve the Conflicts in IntelliJ At this exact point, Git will pause the merge and say CONFLICT. 
- Open IntelliJ IDEA. 
- IntelliJ will detect the conflicting files. You can right-click them -> Git -> Resolve Conflicts. 
- Use IntelliJ's side-by-side three-way merge tool to pick which changes you want from the template vs. what you want to keep in your original app.

3. Commit and Push: 
Once all conflicts are marked as resolved in IntelliJ, finalize the merge process: 
```bash 
git commit -m "Merged latest changes from template repository" 
```
```bash 
git push origin main
```

---

## Setup Overview: Manual vs. AI Agent

When creating a new project from this template, setup is split into two parts:

- **🤖 Automated by AI Agent ([`repo-init`](./.agents/skills/repo-init/SKILL.md) skill):**
  - Replaces `APPLICATION_NAME` / `REPO_NAME` / Firebase project ID across the repository (including `.firebaserc`, `CD - firebase - Build and deploy to firebase.yaml`, `package.json`, `angular.json`, `README.md`, and `src/environments/*`).
  - Updates `FIREBASE_SERVICE_ACCOUNT_*` secret references in the Firebase CD workflow.
  - Creates local `src/environments/environment.ts` and updates legal owner/contact details in `pl.json` and `en.json`.
  - Rebrands Light & Dark mode colors across the app via the [`adjust-project-colors`](./.agents/skills/adjust-project-colors/SKILL.md) skill.
  - *How to run:* Ask your AI agent: **"Run the `repo-init` skill to initialize this repository."**

- **🛠️ Manual Setup (External Consoles & CLI):**
  - Creating the Firebase project, enabling Authentication providers, creating Firestore + first admin user, and enabling Hosting.
  - Running `firebase init` (Hosting + GitHub integration) and granting **Firebase Rules Admin** (*Administrator reguł Firebase*) to the GitHub Service Account in Google Cloud IAM.
  - Creating the Cloudinary account and Unsigned Upload Preset.
  - Configuring GitHub Actions permissions, Environments (`github-pages`, `firebase`), Secrets, and Branch Protection rules.

---

## Firebase setup (Manual + AI-assisted)

Link to [Firebase](https://console.firebase.google.com/).

1) **Create a project**

2) **Authentication**

- Enable **Email/Password** and **Google** providers.
- Add your Gmail as auth user: `your-email@gmail.com`, any password. 
- Copy the generated **uid** and store somewhere. Will be needed soon.
- Authentication → Settings → **Authorized domains**: add your GitHub Pages domain, e.g. `szymciogrosik.github.io`.

3) **Firestore**
Setup firestore:
- Location: Warsaw (or closest region).
- Mode: Firestore in **production** mode.

- **Create first user:**
  - In Firestore, create collection `users`:
    - Document ID: `<copied from Authentication>` (use your Auth UID as the document ID)
      - `email` (string): `your-email@gmail.com`
      - `firstName` (string): `Adam`
      - `lastName` (string): `Abacki`
      - `roles` (array of string): `ADMIN_PAGE_ACCESS`, `ADMIN_CORE_SETTINGS`

- **Rules**: Firestore security rules are version-controlled in [`firestore.rules`](./firestore.rules) and automatically deployed during Firebase CD (once the GitHub Service Account has the **Firebase Rules Admin** role — see step 12 below). For the initial setup before your first CD run, you can also paste the contents of `firestore.rules` directly into Firebase Console → Firestore Database → Rules.

4) **Web app config**

- Project Settings → General → Your apps → Web → register and copy the config.
- Add the config to the "Environments" files listed below.
  - Add your Firebase web config (without the API key, `CLOUDINARY_CLOUD_NAME`, and `CLOUDINARY_UPLOAD_PRESET` - these are injected by GitHub Actions during deployment) to:
    - `src/environments/environment-example.ts`
    - `src/environments/firebase/environment.ts`
    - `src/environments/ftp/environment.ts`
    - `src/environments/gh-pages/environment.ts`
  - Copy `environment-example.ts` → `environment.ts` and fill in your local `apiKey`, `cloudName`, and `uploadPreset`.

5) **Hosting**
Setup hosting on Firebase, just press all default values, with your project name.
Copy the generated by Firebase domain name (usually it is [project-name]-[generated-hash]).

6) **Repo strings to update** *(🤖 Automated by `repo-init` skill)*

Replace every `APPLICATION_NAME` with your local app name except for the files:

- `.firebaserc`,
- `CD - firebase - Build and deploy to firebase.yaml` → **three places** (`sed` site name, `projectId:` in Hosting deploy, and `--project` in the `🔒 Deploy Firestore rules` step),
- `README.md` link to Firebase Hosting.

... in those files, provide the Firebase project ID / domain name copied from point **Hosting**.

7) **Firebase CLI**

```bash
npm i -g firebase-tools
firebase logout
firebase login --reauth
```

8) **Change firebase project**
```bash
firebase use --add
# Choose your project name
# Provide a alias same as repo name
```

9) **Review and commit changes**
Make a short review of changes and commit.

10) **Initialize Hosting (GitHub integration)**
   Run it. If you configure both sites separately, do it twice.

   ```bash
   firebase init
   # Choose: Hosting
   # Say no for proposition App Hosting 
   # Public directory: Enter (keep default)
   # Single-page app rewrite to /index.html: Yes
   # Set up automatic builds and deploys with GitHub: Yes
   # Provide user/repository (i.e. szymciogrosik/REPO_NAME)
   # Set up the workflow to run a build script before every deploy? No
   # Set up automatic deployment to your site's live channel when a PR is merged? No
   # Would you like to install agent skills for Firebase? No
   ```
11) **Rename the secret env var** *(🤖 Automated by `repo-init` skill)*
- `FIREBASE_SERVICE_ACCOUNT_<APPLICATION_NAME>` → use your generated secret name from GitHub (update it in both the Hosting deploy step and the `🔒 Deploy Firestore rules` step in `CD - firebase - Build and deploy to firebase.yaml`).

12) **Grant Firestore Rules deployment permission to the GitHub Service Account (first-time setup)**
- Open [Google Cloud Service Accounts](https://console.cloud.google.com/projectselector2/iam-admin/serviceaccounts?supportedpurview=project) and select your Firebase project.
- Find the GitHub Actions service account (e.g., `github-action-854832946@angular-firebase-accelerator.iam.gserviceaccount.com`) and select it.
- Open the **Permissions** (*Uprawnienia*) tab.
- Click **Manage access** (*Zarządzaj dostępem*).
- Click **Add another role** (*Dodaj kolejną rolę*) → select **Firebase Rules Admin** (*Administrator reguł Firebase*) → click **Save** (*Zapisz*).

13) **Revert unwanted changes in `firebase.json`** if init overwrote custom settings (make sure `"firestore": { "rules": "firestore.rules" }` is preserved).

14) **Update legal statements & brand colors** *(🤖 Automated by `repo-init` & `adjust-project-colors` skills)*
- Review and update the owner name and contact email in `src/assets/i18n/pl.json` and `src/assets/i18n/en.json` if deploying for a different owner.
- Run the [`repo-init`](./.agents/skills/repo-init/SKILL.md) (or [`adjust-project-colors`](./.agents/skills/adjust-project-colors/SKILL.md)) skill to rebrand the Light & Dark mode color palette.

---

## Cloudinary setup (Profile Pictures Hosting)

The application uses **Cloudinary** (free tier) with an **Unsigned Upload Preset** to host and optimize user profile pictures directly from the browser without requiring a backend server.

### 1. Create an account and get your `Cloud Name`
1. Register a free account at [cloudinary.com](https://cloudinary.com/).
2. In the main dashboard (**Dashboard** / **Programmable Media**), copy your **Cloud Name** (e.g. `dxyz123abc`).

### 2. Create a secure Unsigned Upload Preset
1. Go to **Settings** (gear icon in the bottom-left corner) → **Upload** → **Upload presets** section.
2. Click **Add upload preset** and configure the tabs as follows:

#### Tab 1: `General`
- **Upload preset name:** enter a name, e.g. `angular_accelerator_avatars` (copy it for later).
- **Signing mode:** change from *Signed* to **`Unsigned`**.
- **Asset folder:** enter `avatars` (or leave empty - the application dynamically sends the `users/{uid}` path, which groups images per user).
- **Disallow public ID:** **CHECK (Enable)**
  - *Why:* Prevents external callers from forcing a custom `public_id`, ensuring no one can intentionally overwrite another user's photo.
- **Generated public ID:** select **`Auto-generate an unguessable public ID value`** (first option)
  - *Why:* Every upload receives a random, unguessable identifier (e.g. `x8k9p2m...`), protecting against URL guessing and eliminating browser cache issues when updating avatars.
- **Generated display name:** select **`Use the last segment of the public ID as the display Name`**.

#### Tab 2: `Transform`
- **Incoming transformation:** paste this exact string:
  ```text
  c_limit,w_512,h_512/f_webp,q_auto
  ```
  - *Why:* Server-side safety net. Even if someone bypasses the frontend cropper and sends a 15 MB 8K image via Postman/cURL, Cloudinary scales it down to max `512x512`, converts it to lightweight `webp`, and compresses it (`q_auto`) before saving to disk-protecting your free storage quota.
- **Eager transformations:** leave **empty** (the Angular `StorageService` injects `f_auto,q_auto` on the fly in the delivery URL, saving your free transformation credits).

#### Tab 3: `Manage and Analyze`
- Leave everything **unchecked / empty** (*Tags, Context, Moderation, Media Analysis* consume extra free-tier credits and are unnecessary for avatars).

#### Tab 4: `Optimize and Deliver`
- **Delivery type:** `Upload` (default)
- **Access control:** leave empty / default (*Public*)
- **Format:** leave empty (already handled in *Incoming transformation*)
- **Allowed formats:** enter comma-separated formats (press Enter after each):
  ```text
  webp, jpg, jpeg, png
  ```
  - *Why:* Blocks uploading video files, PDFs, or potentially malicious SVG files at the API level.
- **Discard original file name when delivering assets as attachments:** **check (enable)**.

#### Tab 5: `Advanced` & `Addons`
- Leave everything **unchecked / default** (especially keep `Return delete token` disabled).

3. Click **Save** in the top-right corner.

### 3. (Recommended for production) Restrict settings in Security
1. In the Cloudinary console, go to **Settings** (gear icon) → **Security**.
2. Under **Allowed fetch domains**, enter your production domains (comma-separated, without `https://`):
   ```text
   angular-firebase-accelerator.web.app
   ```
   - *Why:* Leaving this empty allows anyone on the internet to use your Cloudinary account as an open proxy CDN (`/image/fetch/https://external-site.com/...`) and drain your free quota. Specifying your domain locks this down while keeping `http://localhost:4200` uploads and `<img>` delivery working normally.
3. Click **Save** at the bottom of the Security page.

### 4. Configure local `environment.ts`
Update your local `src/environments/environment.ts` file with your Cloudinary credentials:
```typescript
  cloudinary: {
    cloudName: "YOUR_CLOUD_NAME",
    uploadPreset: "YOUR_UPLOAD_PRESET"
  }
```
*(In `environment-example.ts`, `firebase/environment.ts`, `ftp/environment.ts`, and `gh-pages/environment.ts`, leave the placeholders `"CLOUDINARY_CLOUD_NAME"` and `"CLOUDINARY_UPLOAD_PRESET"` untouched - they are automatically replaced by GitHub Actions during deployment).*

---

## GitHub configuration

1) **Actions permissions**  
   Settings → Actions → General → Workflow permissions:

- Read and write permissions
- Allow GitHub Actions to create and approve pull requests

2) **GH pages environment**  
   Settings → Pages:

- Build and deployment: GitHub Actions
- Environments → `github-pages`
  - Deployment branches and tags: add `main`
  - Secrets (add all 3 required by `.github/workflows/CD - gh-pages - Build and deploy to gh-pages.yaml`):
    - `FIREBASE_API_KEY` (from the Firebase web app)
    - `CLOUDINARY_CLOUD_NAME` (your Cloud Name from Cloudinary Dashboard)
    - `CLOUDINARY_UPLOAD_PRESET` (your Unsigned Upload Preset name, e.g. `angular_accelerator_avatars`)

3) **Firebase environment**  
   Settings → Environments → `firebase`

- Secrets (add all 3 required by `.github/workflows/CD - firebase - Build and deploy to firebase.yaml`):
  - `FIREBASE_API_KEY` (same key)
  - `CLOUDINARY_CLOUD_NAME` (your Cloud Name from Cloudinary Dashboard)
  - `CLOUDINARY_UPLOAD_PRESET` (your Unsigned Upload Preset name, e.g. `angular_accelerator_avatars`)

4) **Service account secret**  
   During `firebase init` with GitHub, a repo secret like  
   `FIREBASE_SERVICE_ACCOUNT_<PROJECT_NAME>` is created. Verify if it is and keep it.

5) **Branch protection & PR Quality Gate (Block Merge on Test Failure)**  
   The project includes a GitHub Actions workflow (`.github/workflows/ci-pr-tests.yaml`) that runs all unit tests and reports coverage upon opening or updating any Pull Request targeting `main`.
   
   To enforce that a PR **cannot be merged** if tests fail:
   - Go to repository **Settings** → **Branches** (or **Rules** → **Rulesets**).
   - Click **Add branch protection rule** (for `main`, and optionally for `release/*` branches).
   - Check **Require a pull request before merging**.
   - Check **Require status checks to pass before merging**.
   - Check **Require branches to be up to date before merging**.
   - Search for and select the status checks:
     - **`🧪 Unit Tests & Code Coverage`**
     - **`🔐 Firestore Security Rules Tests`**
     - **`🎭 Playwright E2E Tests`**
   - Save changes.
   Now, any pull request with failing tests will have the merge button disabled by GitHub.

---

## Troubleshooting
- 403 when deploying to Firebase **IAM Service Account Credentials API** access missing. Verify the domain app name from firebase, provided in the configuration, probably is wrong.
- Auth popup blocked on GH Pages: add your GH Pages domain in **Authorized domains**.
- GH Action cannot push to `gh-pages`: verify **Read and write permissions** and the `github-pages` environment configuration.
- Change Angular CLI version when needed
```bash
npm uninstall -g @angular/cli
npm cache clean --force
npm cache verify
npm install -g @angular/cli@<version>
ng version
```

---

## Quality Gates, Core Utilities & License

- **Checks & Pre-commit hooks**:
  - `npm run check:all` — runs ESLint (`--max-warnings=0`), Stylelint, Prettier (`format:check`), i18n parity (`check:i18n`), CSP hash verification (`check:csp`), Vitest unit tests + coverage, and production build.
  - `npm run check:full` — adds Firestore Security Rules tests (`npm run test:rules`) and Playwright E2E tests (`npm run e2e`).
  - `husky` + `lint-staged` automatically format and lint staged files before commit (initialized on `npm install`).
- **Error Reporting (`LoggerService` & `ERROR_REPORTER`)**:
  - `LoggerService` gates `debug`/`info` logs in production and forwards `error()` calls to an optional `ERROR_REPORTER` injection token (`src/app/_services/logger/logger.service.ts`), making it trivial to plug in Sentry or Cloud Logging in `src/app/app.config.ts`:
    ```typescript
    import * as Sentry from '@sentry/angular';
    import {ERROR_REPORTER} from './_services/logger/logger.service';

    // Inside appConfig.providers:
    {
      provide: ERROR_REPORTER,
      useValue: {
        captureError: (message: string, error?: unknown, context?: Record<string, unknown>) => {
          Sentry.captureException(error ?? new Error(message), {extra: {message, ...context}});
        }
      }
    }
    ```
- **Dynamic Analytics & Cookie Consent**:
  - `AnalyticsConsentService` initializes Firebase Analytics dynamically when the user accepts cookies (no reload required) and lets users reopen cookie preferences from the footer.
- **Firebase App Check**:
  - Set `appCheckSiteKey` in your environment files; in non-production builds, `FIREBASE_APPCHECK_DEBUG_TOKEN` is enabled automatically in `src/app/app.config.ts`.
- **License**:
  - Non-Commercial License — see [`LICENSE`](./LICENSE). Commercial use is not permitted without prior written permission.

---

## Links
- Angular CLI: https://github.com/angular/angular-cli
- Firebase CLI: https://firebase.google.com/docs/cli

