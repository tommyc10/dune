// One plugin for Claude Code and GitHub Copilot.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { BIN, ENV, ROOT, dune, makeRepo, tmp } from './helpers.mjs';

const json = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));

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

test('the session hook gives every session the rules, and no helper line', () => {
  const run = (args, env) => JSON.parse(spawnSync('node', [path.join(ROOT, 'hooks/session.mjs'), ...args], { input: '{}', cwd: tmp(), env, encoding: 'utf8' }).stdout);
  const claude = run([], ENV).hookSpecificOutput.additionalContext;
  assert.match(claude, /^Dune rules for this session/);
  assert.doesNotMatch(claude, /Dune's helpers/);
  const onCopilot = run(['copilot'], ENV).additionalContext;
  assert.match(onCopilot, /Dune rules/);
  assert.doesNotMatch(onCopilot, /Dune's helpers/);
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
