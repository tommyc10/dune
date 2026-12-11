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

test('on Copilot, a preset puts the mechanic on another family, and each agent gets its own file', () => {
  const env = copilotEnv();
  const { repo } = makeRepo();
  fs.mkdirSync(path.join(env.COPILOT_HOME, 'agents'), { recursive: true });
  fs.writeFileSync(path.join(env.COPILOT_HOME, 'agents/dune-coder.agent.md'), 'from 0.6.0\n');
  fs.writeFileSync(path.join(env.COPILOT_HOME, 'agents/mine.agent.md'), 'not dune\n');
  const set = dune(repo, ['models', '--preset=balanced', 'pilot=Claude Sonnet 5.5'], undefined, env);
  assert.equal(set.code, 0, set.out);
  assert.match(set.out, /pilot\s+dune-pilot on claude-sonnet-5\.5/);
  assert.match(set.out, /mechanic\s+dune-mechanic on gpt-5\.5/);
  assert.match(set.out, /threepio\s+dune-threepio on claude-sonnet-5\.5/);
  assert.match(set.out, /owner\s+dune-owner on claude-opus/);
  assert.doesNotMatch(set.out, /same model family/);
  const pilot = fs.readFileSync(path.join(env.COPILOT_HOME, 'agents/dune-pilot.agent.md'), 'utf8');
  assert.match(pilot, /^---\nname: dune-pilot\ndescription: "Dune pilot\./);
  assert.match(pilot, /\nmodel: \[claude-sonnet-5\.5, "Claude Sonnet 5\.5 \(copilot\)"\]\ninclude-custom-instructions: true\n/);
  assert.doesNotMatch(pilot, /model-policy: required/, 'a model the plan lacks must fall back, not refuse to start');
  for (const a of ['threepio', 'owner', 'pilot', 'mechanic']) assert.ok(fs.existsSync(path.join(env.COPILOT_HOME, `agents/dune-${a}.agent.md`)), a);
  assert.equal(fs.existsSync(path.join(env.COPILOT_HOME, 'agents/dune-coder.agent.md')), false, "an agent dune no longer has is removed");
  assert.ok(fs.existsSync(path.join(env.COPILOT_HOME, 'agents/mine.agent.md')), "other agents are left alone");
  const settings = JSON.parse(fs.readFileSync(path.join(env.COPILOT_HOME, 'settings.json'), 'utf8'));
  assert.equal(settings.theme, 'dark');
  assert.equal(settings.subagents.agents['dune-mechanic'].model, 'gpt-5.5');
});

test('on Copilot without VS Code, presets read the copilot CLI and pick the newest of each family', () => {
  const env = { ...copilotEnv(), DUNE_VSCODE_STATE: path.join(tmp(), 'missing.vscdb') };
  const bin = tmp('dune-bin-');
  const list = ['claude-sonnet-5.5', 'claude-opus-5.5', 'claude-opus-4.8', 'gpt-6.2-sol', 'gpt-5.6-sol', 'gpt-6-luna', 'gpt-5.3-codex', 'gemini-4-neon'];
  fs.writeFileSync(path.join(bin, 'copilot'), `#!/bin/sh\nprintf '%s\\n' '  \`model\`: AI model to use' ${list.map((m) => `'    - "${m}"'`).join(' ')} '  \`next\`: something else'\n`, { mode: 0o755 });
  env.PATH = `${bin}:${env.PATH}`;
  const { repo } = makeRepo();
  const set = dune(repo, ['models', '--preset=balanced'], undefined, env);
  assert.equal(set.code, 0, set.out);
  assert.match(set.out, /owner\s+dune-owner on claude-opus-5\.5/);
  assert.match(set.out, /pilot\s+dune-pilot on claude-sonnet-5\.5/);
  assert.match(set.out, /mechanic\s+dune-mechanic on gpt-6\.2-sol/);
  fs.writeFileSync(path.join(env.COPILOT_HOME, 'settings.json'), JSON.stringify({ model: 'auto' }));
  assert.match(dune(repo, ['models'], undefined, env).out, /Copilot's model is Auto/);
});

test('on Claude Code, presets set every agent, and one agent can be overridden', () => {
  const { repo } = makeRepo();
  const env = { ...ENV, DUNE_HOME: tmp('dune-home-') };
  assert.match(dune(repo, ['models'], undefined, env).out, /mechanic\s+dune:mechanic on opus/, 'balanced is the default');
  const lean = dune(repo, ['models', '--preset', 'lean', 'pilot=opus'], undefined, env).out;
  assert.match(lean, /threepio\s+dune:threepio on haiku/);
  assert.match(lean, /pilot\s+dune:pilot on opus/);
  assert.match(lean, /owner\s+dune:owner on sonnet/);
  assert.equal(dune(repo, ['models', '--preset=huge'], undefined, env).code, 1);
});

test('the session hook gives every session the rules, and the CLI where dune has run', () => {
  const hook = path.join(ROOT, 'hooks/session.mjs');
  const { repo } = makeRepo();
  dune(repo, ['start', '-'], '# A ticket\n');
  const run = (args, cwd, env = ENV) => JSON.parse(spawnSync('node', [hook, ...args], { input: JSON.stringify({ cwd }), env, encoding: 'utf8' }).stdout);
  assert.match(run([], repo).hookSpecificOutput.additionalContext, new RegExp(`node "${BIN.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}"`));
  const elsewhere = run([], tmp()).hookSpecificOutput.additionalContext;
  assert.match(elsewhere, /Dune rules for this session/);
  assert.doesNotMatch(elsewhere, /Dune runs here/);
  assert.match(run(['copilot'], repo, copilotEnv()).additionalContext, /Dune rules/);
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
