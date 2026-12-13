import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { duneHome } from './config.mjs';
import { HELPERS } from './helpers.mjs';

// GitHub Copilot (VS Code agent mode, the Copilot CLI) picks a subagent's model from its agent file,
// not from the spawn call. So dune writes one agent file per agent into ~/.copilot/agents, named
// dune-<agent>, with the model from `dune models`, and spawns those. VS Code and the CLI both read it.

const PLUGIN = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const copilotHome = () => process.env.COPILOT_HOME ?? path.join(os.homedir(), '.copilot');
export const copilotAgent = (agent) => `dune-${agent}`;

function vscodeStateFiles() {
  if (process.env.DUNE_VSCODE_STATE) return [process.env.DUNE_VSCODE_STATE];
  const base =
    process.platform === 'win32' ? process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming')
    : process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Application Support')
    : process.env.XDG_CONFIG_HOME ?? path.join(os.homedir(), '.config');
  return ['Code', 'Code - Insiders'].map((app) => path.join(base, app, 'User', 'globalStorage', 'state.vscdb')).filter((f) => fs.existsSync(f));
}

function readState(file, keys) {
  // node:sqlite ships with Node 22.5+ and warns that it is experimental; the warning is noise here.
  const emit = process.emitWarning;
  process.emitWarning = (w, ...rest) => (/SQLite/i.test(String(w)) ? undefined : emit.call(process, w, ...rest));
  try {
    const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
    const db = new DatabaseSync(file, { readOnly: true });
    const get = db.prepare('select value from ItemTable where key = ?');
    const out = Object.fromEntries(keys.map((k) => [k, get.get(k)?.value]));
    db.close();
    return out;
  } finally {
    process.emitWarning = emit;
  }
}

// Picks model names out of any text: the model picker's list pasted in any shape, or the error
// Copilot's subagent tool gives for a model that doesn't exist, which lists the plan's models as
// "Name (copilot)". From tblock. VS Code lists the models that cost more than the session model after
// "Unavailable (exceeds", and refuses them as subagents until the session model costs as much.
const MODEL_NAME = /\b(?:Claude\s+(?:Opus|Sonnet|Haiku|Fable)\s+\d+(?:\.\d+)*|GPT-\d+(?:\.\d+)*(?:[- ](?:Sol|Terra|Luna|mini|nano|Codex|Max))*|Gemini\s+\d+(?:\.\d+)*\s+(?:Pro|Flash)(?:[- ]Lite)?|(?:claude-(?:opus|sonnet|haiku|fable)|gpt|gemini)-\d+(?:\.\d+)*(?:-[a-z]+)*)/gi;

export function modelsFromText(text) {
  const found = new Map();
  const overAt = text.search(/Unavailable \(exceeds/i);
  for (const { 0: match, index } of text.matchAll(MODEL_NAME)) {
    const id = match.toLowerCase().trim().replace(/\s+/g, '-');
    const named = match !== id;
    const seen = found.get(id);
    // A picker name beats a bare id, because VS Code's chat matches names.
    if (!seen || (!seen.named && named)) found.set(id, { id, label: named ? match.replace(/\s+/g, ' ') : id, named, overCost: overAt >= 0 && index > overAt });
  }
  return [...found.values()].map(({ named, ...m }) => m);
}

// The list from `dune models --from`, kept for when VS Code's state can't be read: the Copilot CLI,
// or VS Code connected to a remote machine.
const savedFile = () => path.join(duneHome(), 'copilot-models.json');

export function saveCopilotModels(text) {
  const list = modelsFromText(text);
  if (list.length) {
    fs.mkdirSync(path.dirname(savedFile()), { recursive: true });
    fs.writeFileSync(savedFile(), JSON.stringify(list, null, 2) + '\n');
  }
  return list;
}

function savedModels() {
  try {
    return JSON.parse(fs.readFileSync(savedFile(), 'utf8'));
  } catch {
    return [];
  }
}

// The models this Copilot plan offers: [{ id, label, overCost? }]. VS Code's model picker when its state
// is on this machine, else the list saved by `dune models --from`. Empty when neither exists.
export function copilotModels() {
  for (const file of vscodeStateFiles()) {
    try {
      const s = readState(file, ['chat.modelsControl', 'extensionsAssignmentFilterProvider.copilotSku']);
      const plans = JSON.parse(s['chat.modelsControl'] || '{}');
      const plan = /free/i.test(s['extensionsAssignmentFilterProvider.copilotSku'] || '') ? 'free' : 'paid';
      const list = Object.values(plans[plan] ?? plans.paid ?? plans.free ?? {}).filter((m) => m?.id && m.id !== 'auto');
      if (list.length) return list.map((m) => ({ id: m.id, label: m.label ?? m.id }));
    } catch {
      // Unreadable state: fall through to the next file.
    }
  }
  return savedModels();
}

// "Claude Sonnet 5.5" or "claude-sonnet-5.5" both name claude-sonnet-5.5.
export function copilotModelId(value, list = copilotModels()) {
  const m = list.find((x) => x.id === value || x.label.toLowerCase() === value.toLowerCase());
  return m?.id ?? value;
}

const frontmatter = (text) => text.match(/^---\n([\s\S]*?)\n---\n/);

// The agent file for one dune agent. VS Code's chat matches "Name (copilot)" and the CLI matches ids,
// so the model line lists both. model-policy: required keeps Copilot from running the agent on the
// session's model instead, which it otherwise may. It also makes Copilot refuse to start the agent when
// the model is missing, so it goes only on models the plan's list shows.
export function agentFileText(agent, model, list = []) {
  const shipped = fs.readFileSync(path.join(PLUGIN, 'agents', `${agent}.md`), 'utf8');
  const description = frontmatter(shipped)[1].match(/^description:\s*(.*)$/m)[1];
  const body = shipped.slice(frontmatter(shipped)[0].length);
  const label = list.find((m) => m.id === model)?.label;
  const front = ['---', `name: ${copilotAgent(agent)}`, `description: ${description}`];
  if (model && model !== 'inherit') front.push(`model: ${label ? `[${model}, "${label} (copilot)"]` : model}`);
  if (label) front.push('model-policy: required');
  // Copilot has no deny list: a helper that must not edit gets an allow list without edit tools.
  const tools = HELPERS[agent]?.copilotTools;
  if (tools) front.push(`tools: [${tools.join(', ')}]`);
  // A custom agent run as a subagent skips the repository's AGENTS.md and copilot-instructions.md unless it opts in.
  front.push('include-custom-instructions: true', 'user-invocable: false', '---');
  return `${front.join('\n')}\n${body}`;
}

function settings() {
  const file = path.join(copilotHome(), 'settings.json');
  if (!fs.existsSync(file)) return { file, value: {} };
  try {
    return { file, value: JSON.parse(fs.readFileSync(file, 'utf8') || '{}') };
  } catch {
    return { file, value: null };
  }
}

// Writes ~/.copilot/agents/dune-<agent>.agent.md for every agent, and the model into Copilot's
// settings.json, which outranks the agent file. Touches no other agent or setting. Returns the files it changed.
export function syncCopilotAgents(models) {
  const list = copilotModels();
  const dir = path.join(copilotHome(), 'agents');
  fs.mkdirSync(dir, { recursive: true });
  const changed = [];
  const keep = new Set(Object.keys(models).map((a) => `${copilotAgent(a)}.agent.md`));
  for (const f of fs.readdirSync(dir)) {
    if (!f.startsWith(copilotAgent('')) || !f.endsWith('.agent.md') || keep.has(f)) continue;
    fs.rmSync(path.join(dir, f));
    changed.push(path.join(dir, f));
  }
  for (const [agent, model] of Object.entries(models)) {
    const file = path.join(dir, `${copilotAgent(agent)}.agent.md`);
    const text = agentFileText(agent, model, list);
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) {
      fs.writeFileSync(file, text);
      changed.push(file);
    }
  }
  const s = settings();
  if (s.value) {
    const agents = { ...(s.value.subagents?.agents ?? {}) };
    let dirty = false;
    // Drop the models of agents dune no longer has, as their files were dropped above.
    for (const id of Object.keys(agents)) {
      if (!id.startsWith(copilotAgent('')) || Object.keys(models).some((a) => copilotAgent(a) === id) || !agents[id]?.model) continue;
      const { model: _old, ...rest } = agents[id];
      if (Object.keys(rest).length) agents[id] = rest;
      else delete agents[id];
      dirty = true;
    }
    for (const [agent, model] of Object.entries(models)) {
      const id = copilotAgent(agent);
      const want = model && model !== 'inherit' ? model : undefined;
      if (agents[id]?.model === want) continue;
      const { model: _old, ...rest } = agents[id] ?? {};
      if (want) agents[id] = { ...rest, model: want };
      else if (Object.keys(rest).length) agents[id] = rest;
      else delete agents[id];
      dirty = true;
    }
    if (dirty) {
      s.value.subagents = { ...(s.value.subagents ?? {}), agents };
      fs.writeFileSync(s.file, JSON.stringify(s.value, null, 2) + '\n');
      changed.push(s.file);
    }
  }
  return changed;
}

// The model Copilot CLI sessions start on. With Auto, subagents run on the session's model, whatever
// their agent file or settings.json say.
export function copilotSessionModel() {
  return settings().value?.model ?? null;
}
