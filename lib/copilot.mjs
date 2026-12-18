import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROLES, fmt, read } from './models.mjs';
import { DuneError } from './sh.mjs';

// Copilot picks a subagent's model from its agent file, so dune writes one hidden agent file per role
// that has a line under "## copilot" in models.md, and a matching entry in Copilot's settings.json
// (a model set there outranks the file). Only files and entries named dune-* are ever touched.
const PLUGIN = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const copilotHome = () => process.env.COPILOT_HOME ?? path.join(os.homedir(), '.copilot');
const agentsDir = () => path.join(copilotHome(), 'agents');
const settingsFile = () => path.join(copilotHome(), 'settings.json');
const KEYS = ['model', 'effortLevel'];

const body = () => fs.readFileSync(path.join(PLUGIN, 'agents', 'dune-agent.md'), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');

// -> { files: { 'dune-writers.agent.md': text }, settings: { 'dune-writers': { model, effortLevel? } } }
export function expected(entries) {
  const files = {};
  const settings = {};
  for (const [role, entry] of Object.entries(entries)) {
    const front = ['---', `name: dune-${role}`, `description: "Dune ${role}. The dune helper for the ${ROLES[role].join(', ')} jobs. Spawned by the dune lead, not chosen by hand."`];
    if (entry.model !== 'session') front.push(`model: ${entry.model}`, 'model-policy: required');
    front.push('user-invocable: false', '---');
    files[`dune-${role}.agent.md`] = `${front.join('\n')}\n${body()}`;
    settings[`dune-${role}`] = {
      ...(entry.model !== 'session' && { model: entry.model }),
      ...(entry.effort && { effortLevel: entry.effort }),
    };
  }
  return { files, settings };
}

function readSettings() {
  const file = settingsFile();
  if (!fs.existsSync(file) || !fs.readFileSync(file, 'utf8').trim()) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    throw new DuneError(`${file} is not valid JSON, so dune left it alone`);
  }
}

// Makes the agent files and settings entries match models.md. Returns what it did, one line each.
export function syncCopilot(entries = read().copilot) {
  const want = expected(entries);
  const settings = readSettings();
  const done = [];
  fs.mkdirSync(agentsDir(), { recursive: true });
  for (const [name, text] of Object.entries(want.files)) {
    const file = path.join(agentsDir(), name);
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) {
      fs.writeFileSync(file, text);
      done.push(`wrote ${file}`);
    }
  }
  for (const name of fs.readdirSync(agentsDir())) {
    if (/^dune-.*\.agent\.md$/.test(name) && !(name in want.files)) {
      fs.rmSync(path.join(agentsDir(), name));
      done.push(`removed ${path.join(agentsDir(), name)}`);
    }
  }
  const agents = { ...(settings.subagents?.agents ?? {}) };
  let changed = false;
  for (const id of new Set([...Object.keys(agents).filter((k) => k.startsWith('dune-')), ...Object.keys(want.settings)])) {
    const before = agents[id] ?? {};
    const next = Object.fromEntries(Object.entries(before).filter(([k]) => !KEYS.includes(k)));
    Object.assign(next, want.settings[id]);
    if (KEYS.every((k) => before[k] === next[k])) continue;
    changed = true;
    if (Object.keys(next).length) agents[id] = next;
    else delete agents[id];
    done.push(Object.keys(next).length ? `set ${id} in ${settingsFile()}: ${JSON.stringify(want.settings[id])}` : `removed ${id} from ${settingsFile()}`);
  }
  if (changed) {
    settings.subagents = { ...(settings.subagents ?? {}), agents };
    fs.writeFileSync(settingsFile(), `${JSON.stringify(settings, null, 2)}\n`);
  }
  return done;
}

const tilde = (p) => p.replace(os.homedir(), '~');

// The Copilot doctor lines: what models.md names, and whether the agent files and settings match it.
export function copilotDoctor(entries) {
  const roles = Object.keys(entries);
  if (!roles.length) return [];
  const want = expected(entries);
  let settings = {};
  try {
    settings = readSettings();
  } catch (e) {
    return [`NOTE copilot models: ${e.message}`];
  }
  const stale = Object.entries(want.files).filter(([name, text]) => {
    const file = path.join(agentsDir(), name);
    return !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text;
  }).map(([name]) => name);
  for (const [id, v] of Object.entries(want.settings)) {
    const have = settings.subagents?.agents?.[id] ?? {};
    if (KEYS.some((k) => have[k] !== v[k]) && !stale.includes(`${id}.agent.md`)) stale.push(`${id}.agent.md`);
  }
  const present = Object.keys(want.files).length - stale.length;
  const out = [`${stale.length ? 'NOTE' : 'OK  '} copilot models: ${roles.map((r) => `${r} ${fmt(entries[r])}`).join(', ')} (${present} agent file${present === 1 ? '' : 's'} in ${tilde(agentsDir())})`];
  if (stale.length) out.push(`NOTE copilot models: ${stale.join(', ')} missing or out of date: run \`dune models --copilot\``);
  return out;
}
