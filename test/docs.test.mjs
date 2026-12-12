// Dune is prompt-driven, so the skills and agent files are the product. They must only name commands,
// agents and files that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AGENTS } from '../lib/models.mjs';
import { ROOT, dune, tmp } from './helpers.mjs';

const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const docs = ['README.md', ...walk('skills'), ...walk('agents')].filter((f) => f.endsWith('.md'));
const usage = dune(tmp(), ['help']).out;
const COMMANDS = [...usage.matchAll(/^ {2}dune (\w+)/gm)].map((m) => m[1]);

test('every dune command the docs name is a real one', () => {
  assert.deepEqual(COMMANDS, ['doctor', 'models', 'permissions']);
  for (const file of docs) {
    for (const [, cmd] of fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/`dune (\w[\w-]*)/g)) assert.ok(COMMANDS.includes(cmd), `${file} names \`dune ${cmd}\``);
  }
});

test('every agent has a file, and every agent the docs spawn exists', () => {
  for (const a of AGENTS) assert.match(fs.readFileSync(path.join(ROOT, 'agents', `${a}.md`), 'utf8'), new RegExp(`^---\\nname: ${a}\\ndescription: "Dune ${a}\\.`));
  for (const file of docs) {
    for (const [, a] of fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/dune[:-](\w+)`/g)) {
      const skill = fs.existsSync(path.join(ROOT, 'skills', a, 'SKILL.md'));
      assert.ok(AGENTS.includes(a) || skill, `${file} names dune:${a}`);
    }
  }
});

test('every relative link in the skills resolves', () => {
  for (const file of docs) {
    for (const [, link] of fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/\]\((?!https?:)([^)#]+)\)/g)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(file), link)), `${file} links ${link}`);
  }
});

test('every skill has a name matching its folder and a description', () => {
  for (const dir of fs.readdirSync(path.join(ROOT, 'skills'))) {
    const text = fs.readFileSync(path.join(ROOT, 'skills', dir, 'SKILL.md'), 'utf8');
    assert.match(text, new RegExp(`^---\\nname: ${dir}\\ndescription: ".+"\\n---\\n`), dir);
  }
});

test('only setup calls the dune CLI: a run needs git and the lead\'s own tools', () => {
  for (const file of docs.filter((f) => f !== 'README.md' && !f.startsWith('skills/setup/'))) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, file), 'utf8'), /dune\.mjs/, file);
});
