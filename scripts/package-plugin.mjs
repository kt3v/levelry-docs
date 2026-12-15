import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { normalizeAppId } from './registered-app-id.mjs';

const mode = process.argv[2];
if (!['--private', '--draft', '--submission'].includes(mode)) throw new Error('Use --private for the registered personal plugin, --draft for a public upload draft, or --submission after live QA and review materials are ready.');
const isPrivate = mode === '--private';
const root = fileURLToPath(new URL('../plugins/levelry/', import.meta.url));
const manifest = JSON.parse(await readFile(path.join(root, 'plugin.json'), 'utf8'));
// A personal MCP connection is created with a host-generated package name.
// Preserve that identity when updating it, without renaming the public source.
const privateName = process.argv[3];
const privateVersion = process.argv[4];
const currentSource = process.argv[5];
if (privateName || privateVersion) {
  if (!isPrivate || !/^dev-[a-f0-9]{32}$/.test(privateName ?? '') || !/^\d+\.\d+\.\d+$/.test(privateVersion ?? '')) {
    throw new Error('Personal update: --private dev-<32 hex characters> <version>. Use the identity downloaded from the existing plugin.');
  }
  manifest.name = privateName;
  manifest.version = privateVersion;
  if (!currentSource) throw new Error('Supply the current personal plugin source directory to preserve its app and presentation.');
}
const extension = manifest.extensions['com.openai'];
const presentation = extension.interface;
const missing = [];
for (const key of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
  if (!presentation[key] || new URL(presentation[key]).protocol !== 'https:') missing.push(key);
}
if (!extension.review?.demo_recording_url) missing.push('review.demo_recording_url');
if (extension.review?.test_cases?.positive?.length !== 5 || extension.review?.test_cases?.negative?.length !== 3) missing.push('five positive and three negative review cases');
if (presentation.shortDescription.length > 30) throw new Error('Public shortDescription must be at most 30 characters.');
if (mode === '--submission' && missing.length) throw new Error(`Submission materials missing: ${missing.join(', ')}`);
if (isPrivate) {
  if (extension.apps !== './.app.json') throw new Error('Register the ChatGPT MCP app before creating a private package.');
  const apps = JSON.parse(await readFile(path.join(root, '.app.json'), 'utf8'));
  if (normalizeAppId(apps.apps?.levelry?.id) !== apps.apps.levelry.id) throw new Error('Expected a canonical registered app ID.');
}

// Registered ChatGPT app references are for local testing and are rejected by
// the public upload flow. Keep the private source intact and sanitize a copy.
if (!isPrivate) delete extension.apps;
const staging = await mkdtemp(path.join(tmpdir(), 'levelry-plugin-'));
const outputDir = fileURLToPath(new URL('../releases/', import.meta.url));
const archive = path.join(outputDir, `levelry-plugin-${manifest.version}${privateName ? '-personal-update' : isPrivate ? '-private' : mode === '--draft' ? '-draft' : ''}.zip`);
try {
  if (privateName) {
    // Plugin Creator overlays the changed files onto the existing personal release.
    // Keep App-owned settings and assets independent of the public listing.
    const read = async file => JSON.parse(await readFile(path.join(currentSource, file), 'utf8'));
    const mapped = await read('.app.json');
    const local = JSON.parse(await readFile(path.join(root, '.app.json'), 'utf8'));
    // Manage app may key the very same connection by its generated package name.
    const entries = Object.values(mapped.apps ?? {});
    if (entries.length !== 1 || entries[0]?.id !== local.apps.levelry.id) throw new Error('Unexpected personal app mapping');
    const overlay = '.codex-plugin/plugin.json';
    const legacy = await read(overlay).catch(err => {
      if (err.code !== 'ENOENT') throw err;
    });
    let portable = await read('plugin.json').catch(err => {
      if (err.code !== 'ENOENT') throw err;
    });
    if (!portable && legacy) {
      const { interface: ui, apps, ...identity } = legacy;
      if (Object.keys(identity).some(k => !['name','version','author','description','keywords','homepage','repository','license'].includes(k))) {
        throw new Error('Review legacy declarations before migration');
      }
      portable = { $schema: manifest.$schema, ...identity, extensions: { 'com.openai': { interface: ui, apps } } };
    }
    if (portable?.name !== privateName || portable.$schema !== manifest.$schema ||
        portable.extensions?.['com.openai']?.apps !== './.app.json' ||
        (legacy && (legacy.name !== privateName || legacy.apps !== './.app.json' ||
          !isDeepStrictEqual(legacy.interface, portable.extensions['com.openai'].interface)))) {
      throw new Error('Unexpected personal manifest or inconsistent overlay');
    }
    const write = async (file, data) => writeFile(path.join(staging, file),
      JSON.stringify({ ...data, version: privateVersion }, null, 2) + '\n');
    await write('plugin.json', portable);
    if (legacy) {
      await mkdir(path.join(staging, '.codex-plugin'));
      await write(overlay, legacy);
    }
    await cp(path.join(root, 'skills/levelry-mcp'), path.join(staging, 'skills/levelry-mcp'),
      { recursive: true, filter: source => path.basename(source) !== '.DS_Store' });
  } else {
    await cp(root, staging, { recursive: true, filter: source => path.basename(source) !== '.DS_Store' && (isPrivate || path.basename(source) !== '.app.json') });
    await writeFile(path.join(staging, 'plugin.json'), JSON.stringify(manifest, null, 2) + '\n');
  }
  await mkdir(outputDir, { recursive: true });
  await rm(archive, { force: true });
  const result = spawnSync('zip', ['-qr', archive, ...(await readdir(staging)).sort()], { cwd: staging, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || 'ZIP creation failed');
  console.log(archive);
  if (privateName) console.log('Partial personal update for Plugin Creator. Existing assets and app mapping stay in the installed release.');
  else if (isPrivate) console.log('Private package includes the registered ChatGPT app mapping; use it for personal/workspace testing.');
  else {
    if (missing.length) console.log(`Draft only; complete before review: ${missing.join(', ')}`);
    console.log('Live ChatGPT QA, reviewer account, domain verification, and policy attestations must be completed separately.');
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
