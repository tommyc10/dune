import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const ROOT = new URL('..', import.meta.url).pathname;
export const BIN = path.join(ROOT, 'bin/dune.mjs');
const { NODE_TEST_CONTEXT, ...PARENT_ENV } = process.env;
export const tmp = (p = 'dune-') => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), p)));
export const HOME = tmp('dune-home-');
export const ENV = {
  ...PARENT_ENV,
  DUNE_HOME: HOME,
  DUNE_HOST: 'claude-code',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};

export function sh(cwd, cmd, input) {
  const r = spawnSync('bash', ['-c', cmd], { cwd, input, encoding: 'utf8', env: ENV });
  if (r.status !== 0) throw new Error(`${cmd} failed:\n${r.stdout}${r.stderr}`);
  return r.stdout.trim();
}

export const tryRun = (cwd, cmd) => {
  const r = spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8', env: ENV });
  return { code: r.status, out: r.stdout + r.stderr };
};

export function write(dir, file, text) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
}

// A tiny calculator repo with a bare origin and a passing test.
export function makeRepo({ name = 'repo' } = {}) {
  const dir = tmp();
  const origin = path.join(dir, `${name}.git`);
  const repo = path.join(dir, name);
  sh(dir, `git init -q --bare -b main ${origin} && git clone -q ${origin} ${name} 2>/dev/null`);
  write(repo, 'src/calc.js', 'export const add = (a, b) => a + b;\n');
  write(repo, 'tests/add.test.js', "import test from 'node:test';\nimport assert from 'node:assert';\nimport { add } from '../src/calc.js';\ntest('add', () => assert.equal(add(2, 3), 5));\n");
  write(repo, 'package.json', '{ "type": "module" }\n');
  sh(repo, 'git checkout -q -b main 2>/dev/null || true; git add -A && git commit -qm base && git push -q origin main');
  return { dir, repo, origin };
}

export function dune(cwd, args, input, env = ENV) {
  const r = spawnSync('node', [BIN, ...args], { cwd, input, encoding: 'utf8', env });
  return { code: r.status, out: r.stdout + r.stderr };
}

export const ok = (res) => {
  if (res.code !== 0) throw new Error(res.out);
  return res.out;
};

// Starts a run for "add a subtract function" and returns its id and run folder.
export function startRun(repo, flags = []) {
  const out = ok(dune(repo, ['start', ...flags, '-'], '# Add a subtract function\n\nsubtract(a, b) returns a - b.\n'));
  const id = out.match(/^(\S+): started/)[1];
  const dir = out.match(/^code +(\S+)/m)[1];
  const runDir = out.match(/^run +(\S+)/m)[1];
  return { id, dir, runDir, out };
}
