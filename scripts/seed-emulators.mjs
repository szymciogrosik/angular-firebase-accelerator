import fs from 'node:fs';
import path from 'node:path';

const AUTH_HOST = 'http://127.0.0.1:9099';
const FIRESTORE_HOST = 'http://127.0.0.1:8080';

function getProjectId() {
  try {
    const firebasercPath = path.resolve(process.cwd(), '.firebaserc');
    const rc = JSON.parse(fs.readFileSync(firebasercPath, 'utf8'));
    const projects = rc.projects || {};
    return projects.default || Object.values(projects)[0] || 'angular-firebase-accelerator';
  } catch {
    return 'angular-firebase-accelerator';
  }
}

const PROJECT_ID = getProjectId();

const DEFAULT_USERS = [
  {
    email: 'admin@local.test',
    password: 'Admin123!',
    firstName: 'Admin',
    lastName: 'Local',
    roles: ['ADMIN_PAGE_ACCESS', 'ADMIN_CORE_SETTINGS'],
    emailVerified: true
  },
  {
    email: 'user@local.test',
    password: 'User123!',
    firstName: 'Jan',
    lastName: 'Kowalski',
    roles: [],
    emailVerified: true
  }
];

async function createOrGetAuthUser(user) {
  const signUpRes = await fetch(
    `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        password: user.password,
        returnSecureToken: true
      })
    }
  );

  const signUpData = await signUpRes.json();

  if (signUpRes.ok && signUpData.localId) {
    if (user.emailVerified) {
      await fetch(
        `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:update?key=fake-api-key`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
          body: JSON.stringify({
            localId: signUpData.localId,
            emailVerified: true
          })
        }
      );
    }
    return signUpData.localId;
  }

  if (signUpData?.error?.message === 'EMAIL_EXISTS') {
    const signInRes = await fetch(
      `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          password: user.password,
          returnSecureToken: true
        })
      }
    );
    const signInData = await signInRes.json();
    if (!signInRes.ok || !signInData.localId) {
      throw new Error(`User ${user.email} exists but sign-in failed: ${JSON.stringify(signInData)}`);
    }
    return signInData.localId;
  }

  throw new Error(`Failed to create user ${user.email}: ${JSON.stringify(signUpData)}`);
}

async function setFirestoreDoc(collection, docId, fields) {
  const url = `${FIRESTORE_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collection}/${docId}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer owner'
    },
    body: JSON.stringify({ fields })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to write ${collection}/${docId}: ${res.status} ${text}`);
  }
}

async function main() {
  console.log(`Seeding Firebase Emulators for project "${PROJECT_ID}"...`);

  for (const user of DEFAULT_USERS) {
    const uid = await createOrGetAuthUser(user);
    await setFirestoreDoc('users', uid, {
      uid: { stringValue: uid },
      email: { stringValue: user.email },
      firstName: { stringValue: user.firstName },
      lastName: { stringValue: user.lastName },
      roles: {
        arrayValue: {
          values: user.roles.map((r) => ({ stringValue: r }))
        }
      },
      isDeleted: { booleanValue: false }
    });
    console.log(`  ✓ ${user.email} (password: ${user.password}, uid: ${uid}, roles: [${user.roles.join(', ')}])`);
  }

  await setFirestoreDoc('public_settings', 'general', {
    allowForRegistering: { booleanValue: true },
    allowForProfilePictureChange: { booleanValue: true },
    allowDarkMode: { booleanValue: true },
    allowPwa: { booleanValue: false },
    requireEmailVerification: { booleanValue: false },
    maintenanceMode: { booleanValue: false }
  });
  console.log('  ✓ public_settings/general');

  console.log('\nDone! You can inspect data at http://localhost:4000');
}

main().catch((err) => {
  console.error('\nSeed failed. Make sure emulators are running (`npm run emulators`).');
  console.error(err.message || err);
  process.exit(1);
});
