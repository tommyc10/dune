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
  assert.match(ok(dune(repo, ['start', '-'], '# Add a subtract function\n\nagain\n')), /already open/, 'the same ticket picks up its run');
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

test('learn and init --in-repo: lessons move into .dune/ to share with the team', () => {
  const { repo } = makeRepo();
  ok(dune(repo, ['learn'], 'Run the e2e suite with --workers=1.\n'));
  const before = ok(dune(repo, ['where'])).match(/^lessons (\S+)/m)[1];
  assert.match(read(before), /- Run the e2e suite with --workers=1\./);

  assert.match(ok(dune(repo, ['init', '--in-repo'])), /Moved lessons\.md/);
  assert.match(read(repo, '.dune/lessons.md'), /--workers=1/);
  assert.equal(read(repo, '.dune/.gitignore'), 'runs/\nworktrees/\n');
  assert.match(ok(dune(repo, ['where'])), new RegExp(`folder  ${repo}/.dune \\(in the repo\\)`));
  assert.equal(fs.existsSync(before), false);

  write(repo, '.dune/config.json', '{ "queue_allow": ["tommy"] }\n');
  const cfg = JSON.parse(ok(dune(repo, ['config'])));
  assert.deepEqual(cfg.queue_allow, ['tommy']);
  assert.equal(cfg.queue_label, 'dune', 'defaults fill the rest');
});
