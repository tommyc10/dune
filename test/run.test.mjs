// A run is plain git, so the commands the run skill gives are the product. These tests read them out of
// skills/run/, fill in the names, and run them on a throwaway repo with a bare origin.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, makeRepo, sh, tmp, tryRun, write } from './helpers.mjs';

const skill = ['SKILL.md', 'playbooks/open-an-mr.md'].map((f) => fs.readFileSync(path.join(ROOT, 'skills/run', f), 'utf8')).join('\n');
const command = (start) => {
  const line = skill.split('\n').find((l) => l.trim().startsWith(start));
  assert.ok(line, `the run skill gives a "${start}" command`);
  return line.trim().replace(/\s+#.*$/, '');
};
const fill = (cmd, { run, home }) => cmd.replaceAll('~/.dune', home).replaceAll('<repo>', 'repo').replaceAll('<run>', run).replaceAll('<base>', 'main').replaceAll('<branch>', `dune/${run}`);

test('start: a branch off the latest base, in your checkout, that does not track the base', () => {
  const { repo, dir, origin } = makeRepo();
  sh(dir, `git clone -q ${origin} other && cd other && echo new > new.txt && git add -A && git commit -qm newer && git push -q origin main`);
  sh(repo, 'git fetch origin');
  sh(repo, fill(command('git switch -c'), { run: '12-export-dates' }));
  assert.equal(sh(repo, 'git branch --show-current'), 'dune/12-export-dates');
  assert.ok(fs.existsSync(path.join(repo, 'new.txt')), 'it starts from the base on origin, not a stale local one');
  assert.notEqual(tryRun(repo, 'git rev-parse --abbrev-ref @{u}').code, 0);
});

test('start: several runs each get a worktree, and your checkout stays as it was', () => {
  const { repo } = makeRepo();
  const home = tmp('dune-home-');
  write(repo, 'notes.txt', 'mine\n');
  for (const run of ['1-export', '2-search', '3-login']) sh(repo, fill(command('git worktree add --no-track'), { run, home }));
  for (const run of ['1-export', '2-search', '3-login']) assert.equal(sh(path.join(home, 'worktrees/repo', run), 'git branch --show-current'), `dune/${run}`);
  assert.equal(sh(repo, 'git branch --show-current'), 'main');
  assert.equal(sh(repo, 'git status --short'), '?? notes.txt');
  const again = tryRun(repo, fill(command('git worktree add --no-track'), { run: '1-export', home }));
  assert.notEqual(again.code, 0, 'git refuses a second run with the same name');

  write(path.join(home, 'worktrees/repo/2-search'), 'wip.txt', 'x\n');
  assert.notEqual(tryRun(repo, `git worktree remove ${home}/worktrees/repo/2-search`).code, 0, 'a worktree with uncommitted work is not removed without --force');
  sh(repo, `git worktree remove ${home}/worktrees/repo/3-login`);
});

test('ship: the closing checks tell shipped from uncommitted, unpushed and out of date', () => {
  const { repo, dir, origin } = makeRepo();
  const names = { run: '12-export-dates' };
  sh(repo, 'git fetch origin');
  sh(repo, fill(command('git switch -c'), names));
  const checks = () => {
    tryRun(repo, 'git fetch origin');
    const [head, pushed] = tryRun(repo, fill(command('git rev-parse HEAD origin/'), names)).out.split('\n');
    return { committed: sh(repo, command('git status --short')) === '', pushed: head === pushed, current: sh(repo, fill(command('git log --oneline HEAD..'), names)) === '' };
  };
  write(repo, 'fix.txt', 'x\n');
  assert.deepEqual(checks(), { committed: false, pushed: false, current: true });
  sh(repo, 'git add -A && git commit -qm fix');
  assert.deepEqual(checks(), { committed: true, pushed: false, current: true });
  sh(repo, 'git push -q -u origin dune/12-export-dates');
  assert.deepEqual(checks(), { committed: true, pushed: true, current: true });
  sh(dir, `git clone -q ${origin} other && cd other && git checkout -q main && echo new > new.txt && git add -A && git commit -qm newer && git push -q origin main`);
  assert.deepEqual(checks(), { committed: true, pushed: true, current: false });
});
