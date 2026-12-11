import fs from 'node:fs';
import path from 'node:path';
import { host, duneHome, readJson } from './config.mjs';
import { copilotAgent, copilotModelId, copilotModels, copilotSessionModel, syncCopilotAgents } from './copilot.mjs';
import { DuneError } from './sh.mjs';

// The crew. Each has its own model per host.
export const AGENTS = ['threepio', 'owner', 'pilot', 'mechanic'];
export const PRESETS = ['lean', 'balanced', 'max'];

// Claude Code takes model aliases. It only offers Claude, so no preset can put the mechanic on another
// family there; balanced at least gives it a different model from the pilot.
const CLAUDE_PRESETS = {
  lean: { threepio: 'haiku', owner: 'sonnet', pilot: 'sonnet', mechanic: 'sonnet' },
  balanced: { threepio: 'sonnet', owner: 'opus', pilot: 'sonnet', mechanic: 'opus' },
  max: { threepio: 'opus', owner: 'opus', pilot: 'opus', mechanic: 'opus' },
};

// On Copilot each agent names the models it would like, best first, matched against the plan's list.
// Balanced and max put the mechanic on a different family from the pilot.
// Small variants (mini, nano, luna, flash) are for cheap work only.
const CHEAP = [/claude-haiku/, /mini|flash|luna/, /claude-sonnet/];
const MID = [/claude-sonnet/, /^gpt-\d(?!.*(mini|nano|luna|codex))/];
const TOP = [/claude-opus/, /claude-sonnet/];
const OTHER_FAMILY = [/^gpt-\d(?!.*(mini|nano|luna|codex))/, /^gemini-(?!.*(flash|lite))/, /^o\d/, /claude-opus/];
const COPILOT_PRESETS = {
  lean: { threepio: CHEAP, owner: MID, pilot: MID, mechanic: MID },
  balanced: { threepio: MID, owner: TOP, pilot: MID, mechanic: OTHER_FAMILY },
  max: { threepio: TOP, owner: TOP, pilot: TOP, mechanic: OTHER_FAMILY },
};

export const family = (model) =>
  /claude|^(haiku|sonnet|opus|fable)$/.test(model) ? 'claude'
  : /^gpt|^o\d/.test(model) ? 'openai'
  : /gemini/.test(model) ? 'google'
  : model;

// Newest first: claude-opus-5.5 before claude-opus-5.
const version = (id) => (id.match(/\d+(\.\d+)?/g) ?? ['0']).map(Number);
const newer = (a, b) => {
  const [x, y] = [version(a.id), version(b.id)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((y[i] ?? 0) !== (x[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0);
  return 0;
};

function pick(wants, list) {
  for (const re of wants) {
    const hits = list.filter((m) => re.test(m.id)).sort(newer);
    if (hits.length) return hits[0].id;
  }
  return 'inherit';
}

export function preset(name, h = host(), list = h === 'copilot' ? copilotModels({ cli: true }) : []) {
  if (!PRESETS.includes(name)) throw new DuneError(`no preset "${name}". Pick one of ${PRESETS.join(', ')}.`);
  if (h === 'copilot') return Object.fromEntries(AGENTS.map((a) => [a, list.length ? pick(COPILOT_PRESETS[name][a], list) : 'inherit']));
  return { ...CLAUDE_PRESETS[name] };
}

const modelsFile = () => path.join(duneHome(), 'models.json');

export function models() {
  const mine = readJson(modelsFile())[host()] ?? {};
  const fallback = host() === 'claude-code' ? CLAUDE_PRESETS.balanced : {};
  return Object.fromEntries(AGENTS.map((a) => [a, mine[a] ?? fallback[a] ?? 'inherit']));
}

// Applies a preset, then any agent=model pairs on top of it.
export function setModels({ presetName = null, pairs = [] }) {
  const all = readJson(modelsFile());
  const list = host() === 'copilot' ? copilotModels({ cli: true }) : [];
  const mine = (all[host()] = { ...(all[host()] ?? {}), ...(presetName ? preset(presetName, host(), list) : {}) });
  for (const pair of pairs) {
    const at = pair.indexOf('=');
    const [agent, model] = [pair.slice(0, at), pair.slice(at + 1).trim()];
    if (!AGENTS.includes(agent) || !model) throw new DuneError(`expected agent=model with agent one of ${AGENTS.join(', ')}, got "${pair}"`);
    mine[agent] = list.length ? copilotModelId(model, list) : model;
  }
  fs.mkdirSync(duneHome(), { recursive: true });
  fs.writeFileSync(modelsFile(), JSON.stringify(all, null, 2) + '\n');
  if (host() === 'copilot') syncCopilotAgents(models());
}

// The name to spawn an agent by. Copilot spawns the agent files dune writes, which carry the model.
export function agentName(agent) {
  if (host() !== 'copilot') return `dune:${agent}`;
  syncCopilotAgents(models());
  return copilotAgent(agent);
}

export function modelsReport() {
  const m = models();
  const out = [`host: ${host()}`, `file: ${modelsFile()}`, ...AGENTS.map((a) => `${a.padEnd(10)}${agentName(a)} on ${m[a]}`)];
  if (m.pilot !== 'inherit' && family(m.pilot) === family(m.mechanic))
    out.push(host() === 'copilot' ? 'The mechanic is on the same model family as the pilot. Pick one from another family for a more independent check.' : 'The mechanic is on the same model family as the pilot: Claude Code only offers Claude.');
  if (host() === 'copilot') {
    const list = copilotModels({ cli: true });
    out.push(list.length ? `Models Copilot offers: ${list.map((x) => x.id).join(', ')}` : "Neither VS Code's model list nor the copilot CLI was found. Use the model ids your Copilot picker shows.");
    if (/^auto$/i.test(copilotSessionModel() ?? ''))
      out.push("Copilot's model is Auto, so every agent runs on the session's model whatever is set here. Pick a model with /model in sessions that run dune.");
  }
  return out.join('\n');
}
