---
name: firebase-feature-generator
description: "Use this skill when generating a new Firebase/Firestore feature (model, FirestoreDataConverter, DataService, Signal Facade, Standalone Component, Firestore Security Rules, and account deletion cleanup)."
---

# Firebase Feature Workflow

When generating a new feature:
1. **Model Definition**: Create a TypeScript interface (`Readonly` / `ReadonlyArray`) and a corresponding `FirestoreDataConverter`.
2. **Infrastructure**: Create a `DataService` using `inject(Firestore)`.
3. **State Layer**: Create a `Facade` that exposes Signals. Use `toSignal` for real-time Firestore synchronization.
4. **View Layer**: Create Standalone Components using `OnPush` and Signal inputs (`input()`, `output()`), split into separate `.ts`, `.html`, and `.scss` files.
5. **Security Check**: Output and apply the required Firestore Security Rules changes for the new collection, plus unit tests in `firestore-rules-tests/firestore.rules.spec.ts`.
6. **Account Deletion Cleanup (Mandatory for Per-User Collections)**: Whenever adding a new Firestore collection (or Storage path) that stores data per user, ALWAYS update `AuthService.cleanupUserData()` (`src/app/_services/auth/auth.service.ts`) so that all of the user's documents/files in that collection are deleted when the user deletes their account.
