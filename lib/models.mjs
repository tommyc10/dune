import fs from 'node:fs';
import path from 'node:path';
import { host, duneHome, readJson } from './config.mjs';
import { copilotAgent, copilotModelId, copilotModels, copilotSessionModel, saveCopilotModels, syncCopilotAgents } from './copilot.mjs';
import { DuneError } from './sh.mjs';

// One helper in two files: agent writes, verifier proves and hunts on another model.
export const AGENTS = ['agent', 'verifier'];
export const PRESETS = ['lean', 'balanced', 'max'];
// models.json from older dune named the slots after the old agents, newest name first.
const LEGACY = { agent: ['build', 'pilot'], verifier: ['check', 'mechanic'] };

// Claude Code takes model aliases. It only offers Claude, so no preset can put the verifier on another
// family there; balanced at least gives it a different model from the agent.
const CLAUDE_PRESETS = {
  lean: { agent: 'sonnet', verifier: 'sonnet' },
  balanced: { agent: 'sonnet', verifier: 'opus' },
  max: { agent: 'opus', verifier: 'opus' },
};

// On Copilot each slot names the models it would like, best first, matched against the plan's list.
// Balanced and max put the verifier on a different family from the agent.
// Small variants (mini, nano, luna, flash) are left out: helpers write and judge code.
const MID = [/claude-sonnet/, /^gpt-\d(?!.*(mini|nano|luna|codex))/];
const TOP = [/claude-opus/, /claude-sonnet/];
const OTHER_FAMILY = [/^gpt-\d(?!.*(mini|nano|luna|codex))/, /^gemini-(?!.*(flash|lite))/, /^o\d/, /claude-opus/];
const COPILOT_PRESETS = {
  lean: { agent: MID, verifier: MID },
  balanced: { agent: MID, verifier: OTHER_FAMILY },
  max: { agent: TOP, verifier: OTHER_FAMILY },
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

export function preset(name, h = host(), list = h === 'copilot' ? copilotModels() : []) {
  if (!PRESETS.includes(name)) throw new DuneError(`no preset "${name}". Pick one of ${PRESETS.join(', ')}.`);
  if (h === 'copilot') return Object.fromEntries(AGENTS.map((a) => [a, list.length ? pick(COPILOT_PRESETS[name][a], list) : 'inherit']));
  return { ...CLAUDE_PRESETS[name] };
}

const modelsFile = () => path.join(duneHome(), 'models.json');

export function models() {
  const mine = readJson(modelsFile())[host()] ?? {};
  const fallback = host() === 'claude-code' ? CLAUDE_PRESETS.balanced : {};
  return Object.fromEntries(AGENTS.map((a) => [a, mine[a] ?? LEGACY[a].map((old) => mine[old]).find(Boolean) ?? fallback[a] ?? 'inherit']));
}

// Saves the model list from --from text, if any, then applies a preset, then any slot=model pairs on top.
export function setModels({ presetName = null, pairs = [], from = null }) {
  if (from !== null) {
    if (host() !== 'copilot') throw new DuneError('--from reads a Copilot model list. Claude Code needs none: it takes haiku, sonnet, opus or a model id.');
    if (!saveCopilotModels(from).length) throw new DuneError('the text given with --from names no Claude, GPT or Gemini model. Pass the error from a subagent call with a made-up model, or the model picker\'s list.');
  }
  const all = readJson(modelsFile());
  const list = host() === 'copilot' ? copilotModels() : [];
  // Rewritten whole, so the old agents' names (threepio, build, check, pilot, owner, mechanic) drop out.
  const mine = (all[host()] = { ...models(), ...(presetName ? preset(presetName, host(), list) : {}) });
  for (const pair of pairs) {
    const at = pair.indexOf('=');
    const [agent, model] = [pair.slice(0, at), pair.slice(at + 1).trim()];
    if (!AGENTS.includes(agent) || !model) throw new DuneError(`expected slot=model with slot one of ${AGENTS.join(', ')}, got "${pair}"`);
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
  const list = host() === 'copilot' ? copilotModels() : [];
  const out = [`host: ${host()}`, `file: ${modelsFile()}`, ...AGENTS.map((a) => `${a.padEnd(10)}${agentName(a)} on ${m[a]}`)];
  if (m.agent !== 'inherit' && family(m.agent) === family(m.verifier))
    out.push(host() === 'copilot' ? 'verifier is on the same model family as agent. Pick one from another family for a more independent check.' : 'verifier is on the same model family as agent: Claude Code only offers Claude.');
  if (host() !== 'copilot') return out.join('\n');
  out.push(list.length ? `Models this Copilot plan offers: ${list.map((x) => x.id + (x.overCost ? ' (costs more than the session model)' : '')).join(', ')}` : 'No Copilot model list found. Run the setup skill, or pass one: dune models --from="<text that names the models>".');
  const missing = AGENTS.filter((a) => list.length && m[a] !== 'inherit' && !list.some((x) => x.id === m[a]));
  if (missing.length) out.push(`Not on this plan's list: ${missing.map((a) => `${a} (${m[a]})`).join(', ')}. Copilot runs those on the session's model.`);
  const over = AGENTS.filter((a) => list.find((x) => x.id === m[a])?.overCost);
  if (over.length) out.push(`${over.join(', ')} cost${over.length === 1 ? 's' : ''} more than the session model. VS Code's chat refuses such a subagent until the session runs on a model that costs at least as much.`);
  if (/^auto$/i.test(copilotSessionModel() ?? ''))
    out.push("Copilot's model is Auto, so every agent runs on the session's model whatever is set here. Pick a model with /model in sessions that run dune.");
  return out.join('\n');
}
