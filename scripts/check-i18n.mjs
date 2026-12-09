import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const enPath = resolve('src/assets/i18n/en.json');
const plPath = resolve('src/assets/i18n/pl.json');

const en = JSON.parse(readFileSync(enPath, 'utf8'));
const pl = JSON.parse(readFileSync(plPath, 'utf8'));

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, fullKey));
    } else {
      keys.push([fullKey, String(v ?? '')]);
    }
  }
  return keys;
}

const enEntries = new Map(flattenKeys(en));
const plEntries = new Map(flattenKeys(pl));

const missingInPl = [...enEntries.keys()].filter(k => !plEntries.has(k));
const missingInEn = [...plEntries.keys()].filter(k => !enEntries.has(k));

const emDashViolations = [];
for (const [k, v] of enEntries) {
  if (v.includes('—')) emDashViolations.push(`en.json -> ${k}`);
}
for (const [k, v] of plEntries) {
  if (v.includes('—')) emDashViolations.push(`pl.json -> ${k}`);
}

let hasErrors = false;
if (missingInPl.length > 0) {
  hasErrors = true;
  console.error('❌ Missing keys in pl.json:', missingInPl.join(', '));
}
if (missingInEn.length > 0) {
  hasErrors = true;
  console.error('❌ Missing keys in en.json:', missingInEn.join(', '));
}
if (emDashViolations.length > 0) {
  hasErrors = true;
  console.error('❌ Forbidden em-dash (—) found in i18n copy:', emDashViolations.join(', '));
}

if (hasErrors) {
  process.exit(1);
}

console.log(`✅ i18n check passed (${enEntries.size} keys synchronized, 0 em-dash violations).`);
