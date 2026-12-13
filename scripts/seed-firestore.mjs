#!/usr/bin/env node
/**
 * Seeds the eh-installers Firestore database from the app's own demo data.
 *
 *   node scripts/seed-firestore.mjs --password-file /tmp/admin-pass.txt
 *   node scripts/seed-firestore.mjs --dry-run            # validate payload, no network
 *   node scripts/seed-firestore.mjs --host 127.0.0.1:8080 --token owner   # emulator
 *
 * Signs in as the admin account with the Firebase Auth REST API, then writes
 * stores/eh-installers (with the members map), meta/company, meta/staff and the
 * seven collections, and finally reads every collection back and prints counts.
 * The password is only ever read from a file; it is never printed.
 */
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, all) => {
    if (cur.startsWith('--')) acc.push([cur.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true']);
    return acc;
  }, [])
);

const PROJECT = args.project || 'eh-installers';
const DATABASE = args.database || 'default';
const API_KEY = args['api-key'] || 'AIzaSyC3XACXOW1UtWXsOQqxor4s65sUXtJNR9w';
const EMAIL = args.email || 'admin@ehinstallers.app';
const STORE = args.store || 'eh-installers';
const ADMIN_UIDS = ['IRKtQdh8PuUD94oqDlbhEUzGPhy1', 'wLprvPMZsHgfIuP2k7LzUDHe8xl2'];
const DEMO_UID = 'ALlupQAylENbsWTfCKVSnQS62oo2';
const DRY = args['dry-run'] === 'true';
const HOST = args.host || '';
const BASE = HOST ? `http://${HOST}/v1/projects/${PROJECT}/databases/${DATABASE}/documents` : `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/${DATABASE}/documents`;

function loadSeed() {
  // Compile the app's own seed module so the payload can never drift from the app.
  const out = '/tmp/installers-seed-build';
  try {
    execFileSync('npx', ['tsc', '--ignoreConfig', 'src/app/core/seed.ts', '--outDir', out,
      '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck',
      '--esModuleInterop', '--ignoreDeprecations', '6.0'], { stdio: 'pipe' });
  } catch (e) {
    if (!existsSync(`${out}/seed.js`)) throw new Error('could not compile the app seed module: ' + e.message);
  }
  return JSON.parse(execFileSync('node', ['-e',
    `const m=require('${out}/seed.js');process.stdout.write(JSON.stringify(m.seedState()))`], { encoding: 'utf8' }));
}

function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } };
  if (typeof v === 'object') return { mapValue: { fields: toFields(v) } };
  throw new Error('unsupported value: ' + typeof v);
}
function toFields(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toValue(v)]));
}

const COLLECTIONS = ['clients', 'quotes', 'projects', 'invoices', 'payments', 'tickets', 'technicians'];

async function signIn() {
  if (args.token) return args.token;
  const passFile = args['password-file'];
  if (!passFile) throw new Error('need --password-file or --token');
  const password = readFileSync(passFile, 'utf8').trim();
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password, returnSecureToken: true }),
  });
  const body = await res.json();
  if (!body.idToken) throw new Error('sign-in failed: ' + (body.error?.message || res.status));
  return body.idToken;
}

async function put(token, path, data) {
  const url = `${BASE}/${path}?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ fields: toFields(data) }),
  });
  if (!res.ok) throw new Error(`write ${path} -> ${res.status} ${(await res.text()).slice(0, 200)}`);
}

async function count(token, path) {
  const res = await fetch(`${BASE}/${path}?key=${API_KEY}`, { headers: { Authorization: 'Bearer ' + token } });
  if (!res.ok) throw new Error(`read ${path} -> ${res.status}`);
  const body = await res.json();
  return (body.documents || []).length;
}

const seed = loadSeed();
const total = COLLECTIONS.reduce((t, c) => t + seed[c].length, 0) + 3;
console.log(`payload: ${COLLECTIONS.map(c => `${c}=${seed[c].length}`).join(' ')} + store + meta/company + meta/staff = ${total} docs`);

if (DRY) {
  const sample = toFields(seed.clients[0]);
  console.log('dry-run ok; sample client fields:', Object.keys(sample).join(','));
  process.exit(0);
}

const token = await signIn();
console.log('signed in as', EMAIL);

await put(token, `stores/${STORE}`, {
  name: seed.company.name,
  members: { ...Object.fromEntries(ADMIN_UIDS.map(u => [u, 'admin'])), [DEMO_UID]: 'viewer' },
  createdAt: new Date().toISOString(),
});
for (const c of COLLECTIONS) {
  for (const doc of seed[c]) await put(token, `stores/${STORE}/${c}/${doc.id}`, doc);
}
await put(token, `stores/${STORE}/meta/company`, seed.company);
await put(token, `stores/${STORE}/meta/staff`, {
  list: seed.users.map(u => ({ id: u.id, username: u.username, name: u.name, role: u.role })),
});

for (const c of COLLECTIONS) console.log(`read back ${c}: ${await count(token, `stores/${STORE}/${c}`)}`);
console.log('seed complete');
