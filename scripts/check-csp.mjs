import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const indexHtmlPath = resolve('src/index.html');
const firebaseJsonPath = resolve('firebase.json');

const indexHtml = readFileSync(indexHtmlPath, 'utf8').replace(/\r\n/g, '\n');
const firebaseJson = JSON.parse(readFileSync(firebaseJsonPath, 'utf8'));

const scriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
const inlineScriptHashes = [];
let match;

while ((match = scriptRegex.exec(indexHtml)) !== null) {
  const scriptContent = match[1];
  const hash = createHash('sha256').update(scriptContent, 'utf8').digest('base64');
  inlineScriptHashes.push(`'sha256-${hash}'`);
}

const headers = firebaseJson?.hosting?.headers ?? [];
const cspHeader = headers
  .flatMap(rule => rule.headers ?? [])
  .find(h => h.key?.toLowerCase() === 'content-security-policy');

if (!cspHeader?.value) {
  console.error('❌ Content-Security-Policy header not found in firebase.json');
  process.exit(1);
}

const scriptSrcMatch = cspHeader.value.match(/script-src\s+([^;]+)/i);
if (!scriptSrcMatch) {
  console.error('❌ script-src directive not found in Content-Security-Policy header in firebase.json');
  process.exit(1);
}

const cspHashes = scriptSrcMatch[1].match(/'sha256-[A-Za-z0-9+/=]+'/g) ?? [];

const missingInCsp = inlineScriptHashes.filter(h => !cspHashes.includes(h));
const staleInCsp = cspHashes.filter(h => !inlineScriptHashes.includes(h));

if (missingInCsp.length > 0 || staleInCsp.length > 0) {
  console.error('❌ CSP inline script hash mismatch between src/index.html and firebase.json!');
  if (missingInCsp.length > 0) {
    console.error('\nMissing in firebase.json script-src:');
    for (const h of missingInCsp) {
      console.error(`  ${h}`);
    }
  }
  if (staleInCsp.length > 0) {
    console.error('\nStale (unused) in firebase.json script-src:');
    for (const h of staleInCsp) {
      console.error(`  ${h}`);
    }
  }
  console.error('\nExpected hashes for current src/index.html inline scripts:');
  for (const h of inlineScriptHashes) {
    console.error(`  ${h}`);
  }
  process.exit(1);
}

console.log(`✅ CSP inline script hashes verified (${inlineScriptHashes.length} script(s) match firebase.json).`);
