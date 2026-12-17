import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { dune, tmp, ENV } from './helpers.mjs';
import { parse, format, resolve, DEFAULTS } from '../lib/models.mjs';

const env = () => ({ ...ENV, DUNE_HOME: tmp('dune-models-'), COPILOT_HOME: tmp('copilot-') });
const agentFiles = (e) => {
  const dir = path.join(e.COPILOT_HOME, 'agents');
  return fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
};
const settings = (e) => JSON.parse(fs.readFileSync(path.join(e.COPILOT_HOME, 'settings.json'), 'utf8'));

test('with no file, writers run on sonnet, reviewers and explainers on opus', () => {
  assert.deepEqual(resolve('write'), { model: 'sonnet', source: 'default' });
  assert.deepEqual(resolve('hunt'), { model: 'opus', source: 'default' });
  assert.deepEqual(resolve('explain'), { model: 'opus', source: 'default' });
  assert.deepEqual(DEFAULTS.writers, { model: 'sonnet' });
});

test('both sections parse, and a role line beats the default', () => {
  const e = parse('# c\nwriters: haiku\nreviewers: opus @ high\n\n## copilot\nwriters: claude-opus-4.6\nreviewers: gpt-5.5 @ high\nexplainers: session\n');
  assert.deepEqual(e.claude, { writers: { model: 'haiku' }, reviewers: { model: 'opus', effort: 'high' } });
  assert.deepEqual(e.copilot, { writers: { model: 'claude-opus-4.6' }, reviewers: { model: 'gpt-5.5', effort: 'high' }, explainers: { model: 'session' } });
  assert.deepEqual(resolve('fix', e), { model: 'haiku', source: 'writers line' });
  assert.deepEqual(resolve('judge', e), { model: 'opus', effort: 'high', source: 'reviewers line' });
  assert.deepEqual(resolve('explain', e), { model: 'opus', source: 'default' });
  assert.deepEqual(parse(format(e)), e);
});

test('bad roles, models, efforts and sections name the line', () => {
  assert.throws(() => parse('writers: sonnet\nreviewrs: opus'), /line 2: "reviewrs" is not a role/);
  assert.throws(() => parse('hunt: opus'), /line 1: "hunt" is not a role/);
  assert.throws(() => parse('writers: gpt'), /line 1: "gpt" is not a model/);
  assert.throws(() => parse('writers: opus @ huge'), /line 1: "huge" is not an effort/);
  assert.throws(() => parse('nonsense'), /line 1: expected/);
  assert.throws(() => parse('## vscode\nwriters: opus'), /line 1: "vscode" is not a section/);
  assert.throws(() => parse('## copilot\nwriters: gpt 5'), /line 2: .* is not a Copilot model id/);
});

test('dune models writes the file, keeps the other section, and reads it back', () => {
  const e = env();
  const cwd = tmp();
  assert.match(dune(cwd, ['models'], undefined, e).out, /writers\s+sonnet\s+default[\s\S]*explainers\s+opus\s+default[\s\S]*explainers\s+session\s+no line/);
  assert.equal(dune(cwd, ['models', '--copilot', 'reviewers=gpt-5.5@high'], undefined, e).code, 0);
  assert.equal(dune(cwd, ['models', 'reviewers=opus@high', 'explainers=haiku'], undefined, e).code, 0);
  const file = path.join(e.DUNE_HOME, 'models.md');
  assert.match(fs.readFileSync(file, 'utf8'), /^reviewers: opus @ high\nexplainers: haiku\n\n## copilot\nreviewers: gpt-5\.5 @ high\n$/m);
  const out = dune(cwd, ['models'], undefined, e).out;
  assert.match(out, /reviewers\s+opus @ high\s+file/);
  assert.match(out, /reviewers\s+gpt-5\.5 @ high\s+file/);
  assert.ok(out.includes(file));
  dune(cwd, ['models', 'explainers=default', 'reviewers=default'], undefined, e);
  assert.equal(fs.readFileSync(file, 'utf8').includes('explainers: haiku'), false);
  assert.match(fs.readFileSync(file, 'utf8'), /## copilot\nreviewers: gpt-5\.5 @ high/);
  assert.match(dune(cwd, ['models'], undefined, e).out, /reviewers\s+opus\s+default/);
});

test('dune models rejects bad input and leaves the file alone', () => {
  const e = env();
  const r = dune(tmp(), ['models', 'writers=gpt'], undefined, e);
  assert.equal(r.code, 1);
  assert.match(r.out, /"gpt" is not a model/);
  assert.equal(dune(tmp(), ['models', 'bogus=opus'], undefined, e).code, 1);
  assert.equal(dune(tmp(), ['models', '--copilot', 'writers=a b'], undefined, e).code, 1);
  assert.equal(fs.existsSync(path.join(e.DUNE_HOME, 'models.md')), false);
});

test('copilot sync writes exactly the agent files and settings entries, pinned or not', () => {
  const e = env();
  const cwd = tmp();
  const r = dune(cwd, ['models', '--copilot', 'writers=claude-haiku-4.5', 'reviewers=gpt-6-luna@high', 'explainers=session'], undefined, e);
  assert.equal(r.code, 0);
  assert.match(r.out, /wrote .*dune-writers\.agent\.md/);
  assert.deepEqual(agentFiles(e), ['dune-explainers.agent.md', 'dune-reviewers.agent.md', 'dune-writers.agent.md']);
  const dir = path.join(e.COPILOT_HOME, 'agents');
  const w = fs.readFileSync(path.join(dir, 'dune-writers.agent.md'), 'utf8');
  assert.match(w, /^---\nname: dune-writers\ndescription: "Dune writers\. The dune helper for the write, own, fix, ship, tickets jobs\. Spawned by the dune lead, not chosen by hand\."\nmodel: claude-haiku-4\.5\nmodel-policy: required\nuser-invocable: false\n---\n/);
  assert.match(w, /You are dune's helper/);
  assert.equal(w.includes('description: "Dune agent'), false);
  const x = fs.readFileSync(path.join(dir, 'dune-explainers.agent.md'), 'utf8');
  assert.equal(/^model/m.test(x), false);
  assert.deepEqual(settings(e).subagents.agents, {
    'dune-writers': { model: 'claude-haiku-4.5' },
    'dune-reviewers': { model: 'gpt-6-luna', effortLevel: 'high' },
  });
});

test('copilot sync removes stale dune files and entries and touches nothing else', () => {
  const e = env();
  const cwd = tmp();
  const dir = path.join(e.COPILOT_HOME, 'agents');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'mine.agent.md'), 'mine\n');
  fs.writeFileSync(path.join(e.COPILOT_HOME, 'settings.json'), JSON.stringify({ theme: 'dark', subagents: { x: 1, agents: { other: { model: 'm' }, 'dune-writers': { note: 'keep' } } } }));
  dune(cwd, ['models', '--copilot', 'writers=gpt-5.5', 'reviewers=claude-opus-4.6'], undefined, e);
  const out = dune(cwd, ['models', '--copilot', 'reviewers=default'], undefined, e).out;
  assert.match(out, /removed .*dune-reviewers\.agent\.md/);
  assert.deepEqual(agentFiles(e), ['dune-writers.agent.md', 'mine.agent.md']);
  assert.equal(fs.readFileSync(path.join(dir, 'mine.agent.md'), 'utf8'), 'mine\n');
  assert.deepEqual(settings(e), { theme: 'dark', subagents: { x: 1, agents: { other: { model: 'm' }, 'dune-writers': { note: 'keep', model: 'gpt-5.5' } } } });
  dune(cwd, ['models', '--copilot', 'writers=default'], undefined, e);
  assert.deepEqual(settings(e), { theme: 'dark', subagents: { x: 1, agents: { other: { model: 'm' }, 'dune-writers': { note: 'keep' } } } });
  assert.deepEqual(agentFiles(e), ['mine.agent.md']);
});

test('copilot sync leaves a settings file that is not JSON alone', () => {
  const e = env();
  fs.writeFileSync(path.join(e.COPILOT_HOME, 'settings.json'), '{ nope');
  const r = dune(tmp(), ['models', '--copilot', 'writers=gpt-5.5'], undefined, e);
  assert.equal(r.code, 1);
  assert.match(r.out, /settings\.json is not valid JSON/);
  assert.equal(fs.readFileSync(path.join(e.COPILOT_HOME, 'settings.json'), 'utf8'), '{ nope');
});

test('doctor shows the models lines, notes a bad file, a shared model and a stale agent file', () => {
  const e = env();
  const cwd = tmp();
  assert.match(dune(cwd, ['doctor'], undefined, e).out, /OK   models: writers sonnet, reviewers opus, explainers opus \(defaults\)/);
  dune(cwd, ['models', 'reviewers=opus@high'], undefined, e);
  assert.match(dune(cwd, ['doctor'], undefined, e).out, /OK   models: writers sonnet, reviewers opus @ high, explainers opus \(.*models\.md\)/);
  dune(cwd, ['models', '--copilot', 'writers=claude-opus-4.6', 'reviewers=gpt-5.5@high'], undefined, e);
  assert.match(dune(cwd, ['doctor'], undefined, e).out, /OK   copilot models: writers claude-opus-4\.6, reviewers gpt-5\.5 @ high \(2 agent files in .*agents\)/);
  fs.rmSync(path.join(e.COPILOT_HOME, 'agents', 'dune-writers.agent.md'));
  const stale = dune(cwd, ['doctor'], undefined, e).out;
  assert.match(stale, /NOTE copilot models: dune-writers\.agent\.md missing or out of date: run `dune models --copilot`/);
  dune(cwd, ['models', '--copilot'], undefined, e);
  assert.match(dune(cwd, ['doctor'], undefined, e).out, /OK   copilot models:/);
  dune(cwd, ['models', 'reviewers=sonnet'], undefined, e);
  assert.match(dune(cwd, ['doctor'], undefined, e).out, /NOTE models: writers and reviewers run on the same model/);
  fs.writeFileSync(path.join(e.DUNE_HOME, 'models.md'), 'writers: nope\n');
  const r = dune(cwd, ['doctor'], undefined, e);
  assert.equal(r.code, 0);
  assert.match(r.out, /NOTE models: .*"nope" is not a model/);
});
