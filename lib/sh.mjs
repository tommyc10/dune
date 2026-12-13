import { spawnSync } from 'node:child_process';

export class DuneError extends Error {}

export function run(cmd, args, { cwd } = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  return { code: r.status ?? 1, stdout: r.stdout ?? '' };
}

export const tryGit = (cwd, ...args) => run('git', args, { cwd });
