import {spawnSync} from 'node:child_process';

const includeFull = process.argv.includes('--full');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const steps = [
  {name: 'ESLint', args: ['run', 'lint']},
  {name: 'Stylelint (SCSS)', args: ['run', 'lint:styles']},
  {name: 'Prettier Format Check', args: ['run', 'format:check']},
  {name: 'i18n Parity & Copy Check', args: ['run', 'check:i18n']},
  {name: 'CSP Inline Script Hash Check', args: ['run', 'check:csp']},
  {name: 'Unit Tests & Coverage (Vitest)', args: ['run', 'test:ci']},
  {name: 'Angular Build', args: ['run', 'build']}
];

if (includeFull) {
  steps.push(
    {name: 'Firestore Rules Tests', args: ['run', 'test:rules']},
    {name: 'Playwright E2E Smoke Tests', args: ['run', 'e2e']}
  );
}

const results = [];

for (const step of steps) {
  console.log(`\n========================================`);
  console.log(`▶ Running: ${step.name} (${npmCmd} ${step.args.join(' ')})`);
  console.log(`========================================\n`);

  const start = Date.now();
  const res = spawnSync(npmCmd, step.args, {
    stdio: 'inherit',
    shell: process.platform === 'win32'
  });
  const durationSec = ((Date.now() - start) / 1000).toFixed(1);
  const ok = res.status === 0;

  results.push({name: step.name, ok, durationSec});

  if (!ok) {
    console.error(`\n❌ FAILED: ${step.name} (exit code ${res.status ?? 1}) after ${durationSec}s`);
    printSummary(results);
    process.exit(res.status || 1);
  }

  console.log(`\n✅ PASSED: ${step.name} (${durationSec}s)`);
}

printSummary(results);
console.log('\n🎉 All checks passed!');

function printSummary(items) {
  console.log('\n================ SUMMARY ================');
  for (const item of items) {
    console.log(`${item.ok ? '✅' : '❌'} ${item.name} (${item.durationSec}s)`);
  }
  console.log('=========================================');
}
