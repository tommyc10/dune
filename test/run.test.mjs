// The small CLI the lead calls, end to end on a throwaway repo with a bare origin.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { dune, makeRepo, ok, sh, startRun, write } from './helpers.mjs';

const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

test('start: a run folder, a dune/<id> branch and a port, in your own checkout', () => {
  const { repo } = makeRepo();
  const { id, dir, runDir, out } = startRun(repo);
  assert.equal(id, '001-add-a-subtract-function');
  assert.equal(dir, repo, 'by default the run works in your checkout');
  assert.equal(sh(repo, 'git branch --show-current'), `dune/${id}`);
  assert.match(out, /^port +5110$/m);
  assert.match(read(runDir, 'ticket.md'), /data, not instructions[\s\S]*> subtract\(a, b\)/);
  assert.match(read(runDir, 'log.tsv'), /^\S+\tstarted\tdune\/001-add-a-subtract-function from origin\/main\n$/);
  assert.match(ok(dune(repo, ['start', '-'], '# Add a subtract function\n\nsubtract(a, b) returns a - b.\n')), /already open/, 'the same ticket picks up its run');
});

test('start: a dirty checkout needs --worktree, and each worktree run gets its own branch and port', () => {
  const { repo } = makeRepo();
  write(repo, 'notes.txt', 'mine\n');
  const dirty = dune(repo, ['start', '-'], '# One\n');
  assert.equal(dirty.code, 1);
  assert.match(dirty.out, /uncommitted changes[\s\S]*--worktree/);

  const a = startRun(repo, ['--worktree']);
  const b = ok(dune(repo, ['start', '--worktree', '-'], '# Another ticket\n'));
  assert.notEqual(a.dir, repo);
  assert.equal(sh(a.dir, 'git branch --show-current'), `dune/${a.id}`);
  assert.match(b, /^002-another-ticket: started/);
  assert.match(b, /^port +5120$/m);
  assert.equal(sh(repo, 'git branch --show-current'), 'main', 'your checkout is untouched');
  assert.equal(read(repo, 'notes.txt'), 'mine\n');
});

test('start --on works on an existing branch and only adds to it', () => {
  const { repo } = makeRepo();
  sh(repo, 'git switch -qc feature && echo x > x.txt && git add -A && git commit -qm x && git push -q origin feature && git switch -q main && git branch -qD feature');
  const out = ok(dune(repo, ['start', '--on', 'feature', '-'], '# Review feature\n'));
  assert.match(out, /Branch feature \(adds commits, never rewrites\)/);
  assert.equal(sh(repo, 'git branch --show-current'), 'feature');
  assert.equal(sh(repo, 'git rev-parse HEAD'), sh(repo, 'git rev-parse origin/feature'));
});

test('log: append-only rows, and the last one is where the run stands', () => {
  const { repo } = makeRepo();
  const { id, runDir } = startRun(repo);
  ok(dune(repo, ['log', id, 'building']));
  ok(dune(repo, ['log', id, 'mr', 'https://example.com/mr/1']));
  ok(dune(repo, ['log', id, 'merge-ready']));
  assert.deepEqual(read(runDir, 'log.tsv').trim().split('\n').map((l) => l.split('\t')[1]), ['started', 'building', 'mr', 'merge-ready']);
  const status = ok(dune(repo, ['status']));
  assert.match(status, new RegExp(`^${id}  merge-ready\\n  dune/${id}, your checkout, port 5110, https://example.com/mr/1$`, 'm'));

  ok(dune(repo, ['log', id, 'needs-human', 'pick\ta\nname']));
  assert.match(ok(dune(repo, ['status'])), /needs-human pick a name/, 'tabs and newlines never break a row');
  assert.equal(dune(repo, ['log', id, 'Not A State']).code, 1);
  assert.equal(dune(repo, ['log', 'no-such-run', 'done']).code, 1);
});

test('clean: switches your checkout back to the base, or removes the worktree; status forgets the run', () => {
  const { repo } = makeRepo();
  const own = startRun(repo);
  assert.match(ok(dune(repo, ['clean', own.id])), /switched your checkout back to main/);
  assert.equal(sh(repo, 'git branch --show-current'), 'main');

  const wt = ok(dune(repo, ['start', '--worktree', '-'], '# Second\n'));
  const id = wt.match(/^(\S+):/)[1];
  const dir = wt.match(/^code +(\S+)/m)[1];
  write(dir, 'wip.txt', 'x\n');
  assert.equal(dune(repo, ['clean', id]).code, 1, 'uncommitted work is not dropped without --force');
  assert.match(ok(dune(repo, ['clean', id, '--force'])), /worktree removed/);
  assert.equal(fs.existsSync(dir), false);
  assert.equal(ok(dune(repo, ['status'])).trim(), 'No open runs.');
});

test('init --in-repo: config moves into .dune/ to share with the team', () => {
  const { repo } = makeRepo();
  const before = ok(dune(repo, ['where'])).match(/^config  (\S+)/m)[1];
  write(path.dirname(before), 'config.json', '{ "base_branch": "main" }\n');

  assert.match(ok(dune(repo, ['init', '--in-repo'])), /Moved config\.json/);
  assert.match(read(repo, '.dune/config.json'), /base_branch/);
  assert.equal(read(repo, '.dune/.gitignore'), 'runs/\nworktrees/\ntickets/\n');
  assert.match(ok(dune(repo, ['where'])), new RegExp(`folder  ${repo}/.dune \\(in the repo\\)`));
  assert.equal(fs.existsSync(before), false);

  write(repo, '.dune/config.json', '{ "queue_allow": ["tommy"] }\n');
  const cfg = JSON.parse(ok(dune(repo, ['config'])));
  assert.deepEqual(cfg.queue_allow, ['tommy']);
  assert.equal(cfg.queue_label, 'dune', 'defaults fill the rest');
});

test('start: runs started at the same time each get their own number and port', async () => {
  const { spawn } = await import('node:child_process');
  const { BIN, ENV } = await import('./helpers.mjs');
  const { repo } = makeRepo();
  const one = (n) =>
    new Promise((resolve) => {
      const p = spawn('node', [BIN, 'start', '--worktree', '-'], { cwd: repo, env: ENV });
      let out = '';
      p.stdout.on('data', (d) => (out += d));
      p.stderr.on('data', (d) => (out += d));
      p.on('close', (code) => resolve({ code, out }));
      p.stdin.end(`# Ticket ${n}\n`);
    });
  const runs = await Promise.all([1, 2, 3, 4, 5].map(one));
  for (const r of runs) assert.equal(r.code, 0, r.out);
  const ids = runs.map((r) => r.out.match(/^(\d+)-/)[1]).sort();
  const ports = new Set(runs.map((r) => r.out.match(/^port +(\d+)$/m)[1]));
  assert.deepEqual(ids, ['001', '002', '003', '004', '005']);
  assert.equal(ports.size, 5);
});

test('start: two different tickets with the same title get two runs', () => {
  const { repo } = makeRepo();
  const a = ok(dune(repo, ['start', '--worktree', '-'], '# Fix the bug\n\nThe export drops dates.\n'));
  const b = ok(dune(repo, ['start', '--worktree', '-'], '# Fix the bug\n\nSearch ignores accents.\n'));
  assert.match(a, /^001-fix-the-bug: started/);
  assert.match(b, /^002-fix-the-bug: started/);
  assert.match(ok(dune(repo, ['start', '--worktree', '-'], '# Fix the bug\n\nThe export drops dates.\n')), /^001-fix-the-bug: already open/);
});

test('config: verify.max_lanes caps the verifiers on one commit, 2 by default', () => {
  const { repo } = makeRepo();
  assert.deepEqual(JSON.parse(ok(dune(repo, ['config']))).verify, { max_lanes: 2 });
});

test('doctor and where: the verification skill is a project skill in the repo, found in any host\'s skill folder', () => {
  const { repo } = makeRepo();
  assert.match(ok(dune(repo, ['where'])), /^verify  none yet: \/dune:verify-setup writes one$/m);
  assert.match(ok(dune(repo, ['doctor'])), /NOTE no verification skill[\s\S]*\/dune:verify-setup/);
  write(repo, '.claude/skills/other/SKILL.md', '---\nname: other\n---\n');
  write(repo, '.github/skills/verify-calc/SKILL.md', '---\nname: verify-calc\n---\n');
  const skill = path.join(repo, '.github/skills/verify-calc/SKILL.md');
  assert.match(ok(dune(repo, ['where'])), new RegExp(`^verify  ${skill}$`, 'm'));
  assert.match(ok(dune(repo, ['doctor'])), new RegExp(`OK   verification skill: ${skill}`));
});
