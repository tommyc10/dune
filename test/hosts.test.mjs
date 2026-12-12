// One plugin for Claude Code and GitHub Copilot.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { BIN, ENV, ROOT, dune, makeRepo, tmp } from './helpers.mjs';

const json = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));

function copilotEnv() {
  const home = tmp('dune-host-');
  const state = path.join(home, 'state.vscdb');
  const db = new DatabaseSync(state);
  db.exec('create table ItemTable (key text unique on conflict replace, value blob)');
  const models = { paid: { 'claude-opus-5': { id: 'claude-opus-5', label: 'Claude Opus 5' }, 'claude-opus-5.5': { id: 'claude-opus-5.5', label: 'Claude Opus 5.5' }, 'claude-sonnet-5.5': { id: 'claude-sonnet-5.5', label: 'Claude Sonnet 5.5' }, 'gpt-5.5': { id: 'gpt-5.5', label: 'GPT-5.5' }, 'gpt-5.5-mini': { id: 'gpt-5.5-mini', label: 'GPT-5.5 mini' } } };
  db.prepare('insert into ItemTable values (?, ?)').run('chat.modelsControl', JSON.stringify(models));
  db.close();
  fs.mkdirSync(path.join(home, 'copilot'), { recursive: true });
  fs.writeFileSync(path.join(home, 'copilot/settings.json'), JSON.stringify({ theme: 'dark' }));
  return { ...ENV, DUNE_HOME: path.join(home, 'dune'), DUNE_HOST: 'copilot', COPILOT_HOME: path.join(home, 'copilot'), DUNE_VSCODE_STATE: state };
}

test('one version across both plugin manifests, the marketplace and package.json', () => {
  const v = json('plugin.json').version;
  assert.equal(json('.claude-plugin/plugin.json').version, v);
  assert.equal(json('.claude-plugin/marketplace.json').plugins[0].version, v);
  assert.deepEqual(json('.github/plugin/marketplace.json'), json('.claude-plugin/marketplace.json'));
  assert.equal(json('package.json').version, v);
});

test('Copilot runs the same hook from its own file', () => {
  assert.equal(json('plugin.json').hooks, 'hooks/copilot.json');
  const claude = JSON.stringify(json('hooks/hooks.json')).replace(/"description":"[^"]*"/, '');
  const copilot = JSON.stringify(json('hooks/copilot.json')).replace(/"description":"[^"]*"/, '');
  assert.equal(copilot.replaceAll('${PLUGIN_ROOT}', '${CLAUDE_PLUGIN_ROOT}').replace('session.mjs\\" copilot', 'session.mjs\\"'), claude);
});

test('on Copilot, a preset puts the verifier on another family, and each helper gets its own file', () => {
  const env = copilotEnv();
  const { repo } = makeRepo();
  fs.mkdirSync(path.join(env.COPILOT_HOME, 'agents'), { recursive: true });
  fs.writeFileSync(path.join(env.COPILOT_HOME, 'agents/dune-pilot.agent.md'), 'from 0.8.0\n');
  fs.writeFileSync(path.join(env.COPILOT_HOME, 'agents/dune-check.agent.md'), 'from 0.9.0\n');
  fs.writeFileSync(path.join(env.COPILOT_HOME, 'agents/mine.agent.md'), 'not dune\n');
  fs.writeFileSync(path.join(env.COPILOT_HOME, 'settings.json'), JSON.stringify({ theme: 'dark', subagents: { agents: { 'dune-pilot': { model: 'gpt-5.5' }, 'dune-owner': { model: 'gpt-5.5', effortLevel: 'high' }, mine: { model: 'gpt-5.5' } } } }));
  const set = dune(repo, ['models', '--preset=balanced', 'agent=Claude Opus 5.5'], undefined, env);
  assert.equal(set.code, 0, set.out);
  assert.match(set.out, /agent\s+dune-agent on claude-opus-5\.5/);
  assert.match(set.out, /verifier\s+dune-verifier on gpt-5\.5/);
  assert.doesNotMatch(set.out, /same model family|Not on this plan/);
  const agent = fs.readFileSync(path.join(env.COPILOT_HOME, 'agents/dune-agent.agent.md'), 'utf8');
  assert.match(agent, /^---\nname: dune-agent\ndescription: "Dune agent\./);
  assert.match(agent, /\nmodel: \[claude-opus-5\.5, "Claude Opus 5\.5 \(copilot\)"\]\nmodel-policy: required\ninclude-custom-instructions: true\n/);
  assert.match(agent, /The lead owns the run/, 'the worker rules are the body');
  assert.doesNotMatch(agent, /^tools:/m, 'the agent keeps every tool');
  const verifier = fs.readFileSync(path.join(env.COPILOT_HOME, 'agents/dune-verifier.agent.md'), 'utf8');
  assert.match(verifier, /\ntools: \[read, search, execute, todo\]\n/, 'the verifier has no edit tool on Copilot either');
  for (const a of ['agent', 'verifier']) assert.ok(fs.existsSync(path.join(env.COPILOT_HOME, `agents/dune-${a}.agent.md`)), a);
  assert.equal(fs.existsSync(path.join(env.COPILOT_HOME, 'agents/dune-pilot.agent.md')), false, 'an agent dune no longer has is removed');
  assert.equal(fs.existsSync(path.join(env.COPILOT_HOME, 'agents/dune-check.agent.md')), false, "0.9's check file is removed");
  assert.ok(fs.existsSync(path.join(env.COPILOT_HOME, 'agents/mine.agent.md')), 'other agents are left alone');
  const settings = JSON.parse(fs.readFileSync(path.join(env.COPILOT_HOME, 'settings.json'), 'utf8'));
  assert.equal(settings.theme, 'dark');
  assert.equal(settings.subagents.agents['dune-verifier'].model, 'gpt-5.5');
  assert.equal(settings.subagents.agents['dune-pilot'], undefined, "an old agent's model goes with its file");
  assert.deepEqual(settings.subagents.agents['dune-owner'], { effortLevel: 'high' }, 'only the model is taken, not what the user set');
  assert.equal(settings.subagents.agents.mine.model, 'gpt-5.5');
});

test('on Copilot without VS Code, --from reads the plan from pasted text and presets pick the newest of each family', () => {
  const env = { ...copilotEnv(), DUNE_VSCODE_STATE: path.join(tmp(), 'missing.vscdb') };
  const { repo } = makeRepo();
  assert.match(dune(repo, ['models', '--preset=balanced'], undefined, env).out, /No Copilot model list found/);
  const error = 'Model "dune-list-models" is not available. Available models: Claude Sonnet 5.5 (copilot), Claude Opus 4.8 (copilot), GPT-6.2 Sol (copilot), GPT-5.6 Sol (copilot), GPT-6 Luna (copilot), gpt-5.3-codex. Unavailable (exceeds session cost): Claude Opus 5.5 (copilot)';
  const set = dune(repo, ['models', '--preset=balanced', `--from=${error}`], undefined, env);
  assert.equal(set.code, 0, set.out);
  assert.match(set.out, /agent\s+dune-agent on claude-sonnet-5\.5/);
  assert.match(set.out, /verifier\s+dune-verifier on gpt-6\.2-sol/);
  assert.match(set.out, /claude-opus-5\.5 \(costs more than the session model\)/);
  const max = dune(repo, ['models', '--preset=max'], undefined, env).out;
  assert.match(max, /agent\s+dune-agent on claude-opus-5\.5/, 'the saved list is used without --from');
  assert.match(max, /agent costs more than the session model/);
  assert.match(dune(repo, ['models', 'verifier=gemini-9'], undefined, env).out, /Not on this plan's list: verifier \(gemini-9\)/);
  assert.doesNotMatch(fs.readFileSync(path.join(env.COPILOT_HOME, 'agents/dune-verifier.agent.md'), 'utf8'), /model-policy/, 'a model not on the list must not refuse to start');
  assert.equal(dune(repo, ['models', '--from=nothing here'], undefined, env).code, 1);
  fs.writeFileSync(path.join(env.COPILOT_HOME, 'settings.json'), JSON.stringify({ model: 'auto' }));
  assert.match(dune(repo, ['models'], undefined, env).out, /Copilot's model is Auto/);
});

test('on Claude Code, presets set every slot, one can be overridden, and older settings carry over', () => {
  const { repo } = makeRepo();
  const env = { ...ENV, DUNE_HOME: tmp('dune-home-') };
  assert.match(dune(repo, ['models'], undefined, env).out, /verifier\s+dune:verifier on opus/, 'balanced is the default');
  const lean = dune(repo, ['models', '--preset', 'lean', 'agent=opus'], undefined, env).out;
  assert.match(lean, /agent\s+dune:agent on opus/);
  assert.match(lean, /verifier\s+dune:verifier on sonnet/);
  assert.equal(dune(repo, ['models', '--preset=huge'], undefined, env).code, 1);
  assert.equal(dune(repo, ['models', 'pilot=opus'], undefined, env).code, 1);
  fs.writeFileSync(path.join(env.DUNE_HOME, 'models.json'), JSON.stringify({ 'claude-code': { pilot: 'haiku', mechanic: 'sonnet', owner: 'opus' } }));
  const old = dune(repo, ['models'], undefined, env).out;
  assert.match(old, /agent\s+dune:agent on haiku/);
  assert.match(old, /verifier\s+dune:verifier on sonnet/);
  fs.writeFileSync(path.join(env.DUNE_HOME, 'models.json'), JSON.stringify({ 'claude-code': { threepio: 'haiku', build: 'opus', check: 'sonnet' } }));
  dune(repo, ['models', 'verifier=opus'], undefined, env);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(env.DUNE_HOME, 'models.json'), 'utf8'))['claude-code'], { agent: 'opus', verifier: 'opus' }, '0.9 names carry over and drop out');
});

test('the helper agent files are written from skills/run/worker.md', async () => {
  const { HELPERS, helperAgentText } = await import('../lib/helpers.mjs');
  for (const slot of Object.keys(HELPERS)) assert.equal(fs.readFileSync(path.join(ROOT, `agents/${slot}.md`), 'utf8'), helperAgentText(slot), `agents/${slot}.md is stale: run node scripts/build-agents.mjs`);
  assert.match(helperAgentText('verifier'), /\ndisallowedTools: Edit, Write, NotebookEdit\n/);
});

test('the session hook gives every session the rules, and Claude Code the model for each helper', () => {
  const run = (args, env) => JSON.parse(spawnSync('node', [path.join(ROOT, 'hooks/session.mjs'), ...args], { input: '{}', cwd: tmp(), env, encoding: 'utf8' }).stdout);
  const env = { ...ENV, DUNE_HOME: tmp('dune-home-') };
  const claude = run([], env).hookSpecificOutput.additionalContext;
  assert.match(claude, /^Dune rules for this session/);
  assert.match(claude, /Dune's helpers: dune:agent on sonnet, dune:verifier on opus\./);
  fs.writeFileSync(path.join(env.DUNE_HOME, 'models.json'), 'not json');
  assert.match(run([], env).hookSpecificOutput.additionalContext, /^Dune rules for this session/, 'a broken models.json never costs the rules');
  const onCopilot = run(['copilot'], copilotEnv()).additionalContext;
  assert.match(onCopilot, /Dune rules/);
  assert.doesNotMatch(onCopilot, /Dune's helpers/, "Copilot reads the model from dune's agent files");
});

test("doctor finds the verification skill in any host's skill folder, and works outside a repository", () => {
  const { repo } = makeRepo();
  assert.match(dune(repo, ['doctor']).out, /NOTE no verification skill[\s\S]*\/dune:verify-setup/);
  const skill = path.join(repo, '.github/skills/verify-calc/SKILL.md');
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  fs.writeFileSync(skill, '---\nname: verify-calc\n---\n');
  assert.match(dune(repo, ['doctor']).out, new RegExp(`OK   verification skill: ${skill}`));
  assert.match(dune(tmp(), ['doctor']).out, /Not inside a git repository/);
});

test('dune permissions --write grants Claude Code what dune needs, keeping other settings', () => {
  const dir = tmp('dune-host-');
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ theme: 'dark', permissions: { allow: ['Bash(ls:*)'] } }));
  const env = { ...ENV, CLAUDE_CONFIG_DIR: dir };
  assert.equal(dune(dir, ['permissions', '--write'], undefined, env).code, 0);
  const s = JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'));
  assert.equal(s.theme, 'dark');
  assert.ok(s.permissions.allow.includes(`Bash(node ${BIN} *)`));
  assert.match(dune(dir, ['permissions', '--write'], undefined, env).out, /already has dune's rules/);
});
