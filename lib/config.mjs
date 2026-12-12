import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DuneError, tryGit } from './sh.mjs';

// Where dune keeps what isn't the repository's: models.json here, and the notes and worktrees the skills make.
export const duneHome = () => process.env.DUNE_HOME ?? path.join(os.homedir(), '.dune');

// The assistant running dune. Copilot comes first because a Copilot session started from a Claude Code
// terminal inherits CLAUDECODE.
export function host() {
  const env = process.env;
  if (env.DUNE_HOST) return env.DUNE_HOST;
  if (env.COPILOT_CLI || env.COPILOT_PLUGIN_ROOT) return 'copilot';
  if (env.CLAUDECODE) return 'claude-code';
  if (env.TERM_PROGRAM === 'vscode' || env.VSCODE_PID) return 'copilot';
  return 'other';
}

export function readJson(file) {
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new DuneError(`${file} is not valid JSON: ${e.message}`);
  }
}

// The main checkout, even when called from inside a worktree. Null outside a repository.
export function findRoot(cwd = process.cwd()) {
  const r = tryGit(cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  return r.code === 0 ? path.dirname(r.stdout.trim()) : null;
}

// The project skill folders Copilot and Claude Code read. /dune:verify-setup saves the repository's
// verification skill as <one of these>/verify-<app>/SKILL.md, committed with the code.
export const SKILL_DIRS = ['.github/skills', '.claude/skills', '.agents/skills'];
export function verifySkills(root) {
  return SKILL_DIRS.flatMap((d) => {
    const dir = path.join(root, d);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((n) => n.startsWith('verify-') && fs.existsSync(path.join(dir, n, 'SKILL.md'))).map((n) => path.join(dir, n, 'SKILL.md'));
  });
}

// github, gitlab, or null. Only doctor uses it, to say which tool the lead will reach the site with.
export function forge(root) {
  const url = tryGit(root, 'remote', 'get-url', 'origin').stdout.trim();
  if (!url || url.startsWith('/') || url.startsWith('file:') || url.startsWith('.')) return null;
  if (/github/i.test(url)) return 'github';
  if (/gitlab/i.test(url)) return 'gitlab';
  return null;
}
