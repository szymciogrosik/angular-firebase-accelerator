import { execSync } from 'node:child_process';

async function isEmulatorRunning(): Promise<boolean> {
  try {
    const res = await fetch('http://127.0.0.1:9099/');
    return res.ok || res.status < 500;
  } catch {
    return false;
  }
}

export default async function globalSetup(): Promise<void> {
  const ready = await isEmulatorRunning();
  if (!ready) {
    console.warn(
      '\n[Playwright globalSetup] Firebase Emulators not detected on 127.0.0.1:9099. ' +
        'Authenticated E2E tests will be skipped. Run `npm run emulators` to include them.\n'
    );
    process.env['E2E_EMULATORS_READY'] = 'false';
    return;
  }

  console.log('\n[Playwright globalSetup] Emulators detected — seeding default users...');
  execSync('node scripts/seed-emulators.mjs', { stdio: 'inherit' });
  process.env['E2E_EMULATORS_READY'] = 'true';
}
