import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeAppId } from './registered-app-id.mjs';
const root = path.resolve(fileURLToPath(new URL('../plugins/levelry/', import.meta.url)));
const read = async name => JSON.parse(await readFile(path.join(root, name), 'utf8'));
const manifest = await read('plugin.json');
const mcp = await read('mcp.json');
const fail = message => { throw new Error(message); };
if (manifest.$schema !== 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json') fail('Wrong manifest schema');
if (!/^[a-z0-9-]+$/.test(manifest.name) || !/^\d+\.\d+\.\d+$/.test(manifest.version)) fail('Invalid identity');
const extension = manifest.extensions?.['com.openai'];
if (!extension?.interface?.displayName) fail('Missing presentation metadata');
if (mcp.mcpServers?.levelry?.type !== 'streamable-http' || new URL(mcp.mcpServers.levelry.url).protocol !== 'https:') fail('Expected remote HTTPS MCP transport');
const connection = mcp.mcpServers.levelry;
const auth = connection.extensions?.['com.openai']?.auth;
if (auth?.type !== 'oauth' || auth.client?.mode !== 'dcr' || auth.resource !== connection.url ||
    auth.authorizationUrl !== new URL('/oauth/authorize', connection.url).href ||
    auth.tokenUrl !== new URL('/oauth/token', connection.url).href ||
    auth.registrationUrl !== new URL('/oauth/register', connection.url).href ||
    auth.defaultScopes?.join(' ') !== 'mcp:read mcp:write') fail('Check the ChatGPT OAuth resource, client, endpoints and scopes');
if (!extension.interface.logo || !extension.interface.composerIcon ||
    extension.interface.logo === extension.interface.composerIcon) fail('Keep listing artwork separate from the monochrome icon');
for (const value of [extension.interface.composerIcon, extension.interface.logo, extension.apps].filter(Boolean)) {
  if (!value.startsWith('./') || !path.resolve(root, value).startsWith(root + path.sep)) fail('Asset path escapes the plugin');
  await stat(path.resolve(root, value));
}
if (extension.apps) {
  const apps = await read(extension.apps);
  if (normalizeAppId(apps.apps?.levelry?.id) !== apps.apps.levelry.id) fail('Registered MCP ID must use its canonical form');
}
const skill = await readFile(path.join(root, 'skills/levelry-mcp/SKILL.md'), 'utf8');
if (!skill.startsWith('---\nname: levelry-mcp\n') || !skill.includes('projectId')) fail('Missing project-aware skill');
const launcher = 'openLevelryEditor';
const launchCases = extension.review?.test_cases?.positive ?? [];
if (!launchCases.some(item => item.tools_triggered === launcher) ||
    launchCases.some(item => item.tools_triggered === 'openLevelry') ||
    !skill.includes('`' + launcher + '`')) fail('Check the editor launcher in the plugin skill and review cases');
const guide = await readFile(new URL('../skills/levelry-mcp-guide/SKILL.md', import.meta.url), 'utf8');
// Only selection and session behavior vary between the two hosts.
function sharedGuidance(text, heading) {
  const start = text.indexOf('\n## ' + heading + '\n');
  const end = text.indexOf('\n## ', start + 1);
  if (start < 0 || end < 0) fail('Missing context or shared instructions for ' + heading);
  return text.slice(0, start) + text.slice(end);
}
if (sharedGuidance(skill, 'ChatGPT context') !== sharedGuidance(guide, 'Project context')) {
  fail('Shared Levelry guidance differs between MCP clients');
}
const workspace = text => text.split('## Workspace, fields and views\n')[1]?.split('\n## ')[0];
if (!workspace(skill) || workspace(skill) !== workspace(guide)) fail('Workspace guidance differs between MCP clients');
for (const field of ['fieldValues', 'updateTaskSettings', 'addToViewId', 'includeTaskCatalog', 'sourceRevision', 'workspaceViewId', 'scope="project"', 'scope="team"', 'canvasView', 'filters.spec', 'groupBy']) {
  if (!workspace(skill).includes(field)) fail(`Missing Workspace guidance for ${field}`);
}
const marketplace = JSON.parse(await readFile(new URL('../.agents/plugins/marketplace.json', import.meta.url), 'utf8'));
if (marketplace.plugins[0].source.path !== './plugins/levelry') fail('Wrong local marketplace source');
console.log('Plugin package paths, metadata, MCP transport, skill, and marketplace validated.');
if (!extension.apps) console.log('For private local testing: register the remote MCP connection and run scripts/register-chatgpt.mjs with its technical ID. Public ZIPs must omit this mapping.');
