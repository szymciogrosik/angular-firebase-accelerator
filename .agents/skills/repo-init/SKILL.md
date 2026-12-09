---
name: repo-init
description: "Use this skill when initializing a new project repository created from the angular-firebase-accelerator template. Interviews the user for project details (names, Firebase config, Cloudinary, legal owner, brand colors) and automatically updates all configuration files, CI/CD workflows, environments, legal info, and theme colors."
---

# Repository Initialization Skill (`repo-init`)

Use this skill when setting up a brand-new downstream repository created from the `angular-firebase-accelerator` template. It guides the user through a short questionnaire and automates every code and configuration change that does not require clicking in external web consoles.

---

## Phase 1: Gather Project Information

Before editing any files, ask the user for the following details (group them into one concise message; mark optional fields clearly so the user can skip what they don't have yet):

1. **Project & Repository Identity**
   - **Application Name** (display name & slug, e.g. `My Awesome App` / `my-awesome-app`)
   - **GitHub Repository** (`owner/repo-name`, e.g. `szymciogrosik/my-awesome-app`)
   - **Firebase Project ID / Hosting Domain** (from Firebase Console, e.g. `my-awesome-app-12345`)
   - **Production Base URL** *(for SEO `robots.txt` & `sitemap.xml`)* — e.g. `https://myapp.com` (defaults to `https://<FIREBASE_PROJECT_ID>.web.app` if no custom domain)
   - **GitHub Service Account Secret Name** *(optional if `firebase init` hasn't been run yet)* — e.g. `FIREBASE_SERVICE_ACCOUNT_MY_AWESOME_APP_12345`

2. **Firebase Web Config** *(from Firebase Console → Project Settings → General → Your apps → Web)*
   - `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`
   - *(Optional, local only)* `apiKey` — will ONLY be written to gitignored `src/environments/environment.ts`, never to committed environment files.

3. **Cloudinary Config** *(optional, local only)*
   - `cloudName` and `uploadPreset` (only for local `src/environments/environment.ts`; CI files keep placeholders).

4. **Legal, Contact & Social Links**
   - App owner / administrator name and contact email (for Privacy Policy / Terms of Service in `pl.json` and `en.json`).
   - *(Optional)* Social links (`environment.socialLinks` for Footer) and Firebase `appCheckSiteKey` (reCAPTCHA v3 site key).

5. **Branding & Colors**
   - Desired **Primary Brand Color** (hex code or color description, e.g. `#1e3a5f` deep navy) and optional **Accent Color** — or confirm if they want to keep the template's default palette for now.

---

## Phase 2: Automated Configuration & String Replacement

Once the user provides the details, perform the following updates systematically:

### 1. Firebase & Hosting Configuration
- **`.firebaserc`**:
  - Update `"default"` to `<FIREBASE_PROJECT_ID>`.
- **`firebase.json`**:
  - Ensure `"firestore": { "rules": "firestore.rules" }` is present and `"hosting.site"` remains `"SITE_NAME"` (replaced dynamically during CD).

### 2. GitHub Actions CD Workflows
- **`.github/workflows/CD - firebase - Build and deploy to firebase.yaml`**:
  - Replace `angular-firebase-accelerator` with `<FIREBASE_PROJECT_ID>` in **all 3 places**:
    1. `sed -i "s/SITE_NAME/<FIREBASE_PROJECT_ID>/g" firebase.json`
    2. `projectId: <FIREBASE_PROJECT_ID>` in the `FirebaseExtended/action-hosting-deploy@v0` step
    3. `--project <FIREBASE_PROJECT_ID>` in the `🔒 Deploy Firestore rules` step
  - If the user provided a new `FIREBASE_SERVICE_ACCOUNT_*` secret name, update it in **both** the Hosting deploy step and the Firestore rules deploy step.
- **`.github/workflows/CD - gh-pages - Build and deploy to gh-pages.yaml`** (and `package.json` `build-gh-pages` / `base-href` if applicable):
  - Replace `angular-firebase-accelerator` with `<REPO_NAME>`.

### 3. Application Metadata & README
- Search the repository (excluding `node_modules`, `.git`, `.angular`, `docs`) for remaining occurrences of `angular-firebase-accelerator` and update them appropriately:
  - `package.json` (`name`, build scripts if they reference the repo name)
  - `angular.json` (project name / output paths if needed — be careful not to break `firebase.json` `public` path `./docs/browser/`)
  - `src/index.html` (`<title>`, `canonical`, `og:url`, `og:image`, `twitter:image`, and meta tags)
  - `src/robots.txt` and `src/sitemap.xml` (replace `https://starter.codefromheaven.dev` with the project's `<PRODUCTION_BASE_URL>`)
  - `README.md` (title, Live links to GitHub Pages and Firebase Hosting, `APPLICATION_NAME` / `REPO_NAME` notes)

### 4. Environment Files
- Update the Firebase web config (`authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) in:
  - `src/environments/environment-example.ts`
  - `src/environments/firebase/environment.ts`
  - `src/environments/ftp/environment.ts`
  - `src/environments/gh-pages/environment.ts`
- **CRITICAL**: In all 4 committed files above, **KEEP** the placeholders `FIREBASE_API_KEY`, `CLOUDINARY_CLOUD_NAME`, and `CLOUDINARY_UPLOAD_PRESET` untouched (they are injected by GitHub Actions secrets).
- Create or update local `src/environments/environment.ts` (copying from `environment-example.ts`) and fill in local `apiKey`, `cloudName`, and `uploadPreset` if the user provided them.

### 5. Legal Statements & App Name in i18n
- Update the application name, owner name, and contact email in:
  - `src/assets/i18n/pl.json`
  - `src/assets/i18n/en.json`
- *(For deeper GDPR/RODO legal audits later, refer to the [`legal-compliance`](../legal-compliance/SKILL.md) skill.)*

---

## Phase 3: Rebranding & Theme Colors

If the user requested custom brand colors:
1. Read and follow [`adjust-project-colors`](../adjust-project-colors/SKILL.md) together with [`ui-guidelines`](../ui-guidelines/SKILL.md).
2. Update `src/styles.scss` (Layer 1 SCSS variables, Layer 2 Material palettes, Layer 3 `:root` & `.dark-theme` CSS custom properties) and any environment-specific `variables.scss` files.
3. Ensure WCAG AA contrast in both Standard (Light) Mode and Dark Mode.

---

## Phase 4: Verification & Handoff

1. Run `npm run check:all` and `npm run check:i18n` to confirm linting, formatting, i18n parity, unit tests, and production build all pass cleanly without errors.
2. Summarize all files updated.
3. Give the user a short checklist of the **manual steps** still required in external consoles (referencing `README.md`):
   - Running `firebase init` (Hosting + GitHub integration) if not yet done.
   - Granting **Firebase Rules Admin** (*Administrator reguł Firebase*) to the GitHub Service Account in Google Cloud IAM so CD can deploy `firestore.rules`.
   - Adding GitHub Environment secrets (`FIREBASE_API_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`) and ensuring `main` is allowed in the `github-pages` (and `firebase`) Environment deployment branches.
