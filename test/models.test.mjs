import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { dune, tmp, ENV } from './helpers.mjs';
import { parse, format, resolve, DEFAULTS } from '../lib/models.mjs';

const env = () => ({ ...ENV, DUNE_HOME: tmp('dune-models-') });

test('with no file, writers run on sonnet and reviewers on opus', () => {
  assert.deepEqual(resolve('write'), { model: 'sonnet', source: 'default' });
  assert.deepEqual(resolve('hunt'), { model: 'opus', source: 'default' });
  assert.deepEqual(DEFAULTS.writers, { model: 'sonnet' });
});

test('a job line beats its group line, which beats the default', () => {
  const e = parse('# c\nwriters: haiku\nreviewers: opus @ high\nexplain: fable\n');
  assert.deepEqual(resolve('fix', e), { model: 'haiku', source: 'writers line' });
  assert.deepEqual(resolve('attack', e), { model: 'opus', effort: 'high', source: 'reviewers line' });
  assert.deepEqual(resolve('explain', e), { model: 'fable', source: 'explain line' });
  assert.deepEqual(parse(format(e)), e);
});

test('bad keys, models and efforts name the line', () => {
  assert.throws(() => parse('writers: sonnet\nreviewrs: opus'), /line 2: "reviewrs" is not a group or job/);
  assert.throws(() => parse('writers: gpt'), /line 1: "gpt" is not a model/);
  assert.throws(() => parse('writers: opus @ huge'), /line 1: "huge" is not an effort/);
  assert.throws(() => parse('nonsense'), /line 1: expected/);
});

test('dune models writes the file, keeps other lines, and reads it back', () => {
  const e = env();
  const cwd = tmp();
  assert.match(dune(cwd, ['models'], undefined, e).out, /writers\s+sonnet\s+default[\s\S]*reviewers\s+opus\s+default/);
  assert.equal(dune(cwd, ['models', 'reviewers=opus@high', 'explain=haiku'], undefined, e).code, 0);
  const file = path.join(e.DUNE_HOME, 'models.md');
  assert.match(fs.readFileSync(file, 'utf8'), /^reviewers: opus @ high\nexplain: haiku\n/m);
  dune(cwd, ['models', 'writers=session'], undefined, e);
  const out = dune(cwd, ['models'], undefined, e).out;
  assert.match(out, /writers\s+session\s+file/);
  assert.match(out, /reviewers\s+opus @ high\s+file/);
  assert.match(out, /explain\s+haiku\s+file\s+\(job override\)/);
  assert.ok(out.includes(file));
  dune(cwd, ['models', 'explain=default', 'writers=default'], undefined, e);
  assert.equal(fs.readFileSync(file, 'utf8').includes('explain'), false);
  assert.match(dune(cwd, ['models'], undefined, e).out, /writers\s+sonnet\s+default/);
});

test('dune models rejects bad input and leaves the file alone', () => {
  const e = env();
  const r = dune(tmp(), ['models', 'writers=gpt'], undefined, e);
  assert.equal(r.code, 1);
  assert.match(r.out, /"gpt" is not a model/);
  assert.equal(dune(tmp(), ['models', 'bogus=opus'], undefined, e).code, 1);
  assert.equal(fs.existsSync(path.join(e.DUNE_HOME, 'models.md')), false);
});

test('on Copilot, dune models says the session model is used', () => {
  assert.match(dune(tmp(), ['models'], undefined, { ...env(), DUNE_HOST: 'copilot' }).out, /Copilot: the helper runs on the session model/);
});

test('doctor shows the models line, notes a bad file, and notes a shared model', () => {
  const e = env();
  const cwd = tmp();
  assert.match(dune(cwd, ['doctor'], undefined, e).out, /OK   models: writers sonnet, reviewers opus \(defaults\)/);
  dune(cwd, ['models', 'reviewers=opus@high'], undefined, e);
  assert.match(dune(cwd, ['doctor'], undefined, e).out, /OK   models: writers sonnet, reviewers opus @ high \(.*models\.md\)/);
  dune(cwd, ['models', 'reviewers=sonnet'], undefined, e);
  assert.match(dune(cwd, ['doctor'], undefined, e).out, /NOTE models: writers and reviewers run on the same model/);
  fs.writeFileSync(path.join(e.DUNE_HOME, 'models.md'), 'writers: nope\n');
  const r = dune(cwd, ['doctor'], undefined, e);
  assert.equal(r.code, 0);
  assert.match(r.out, /NOTE models: .*"nope" is not a model/);
});
