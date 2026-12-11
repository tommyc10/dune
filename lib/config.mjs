import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { DuneError, git, tryGit } from './sh.mjs';

// What a repository can set in its config.json. The lead reads it with `dune config`; no code acts on
// most of it, the skills do.
export const DEFAULTS = {
  base_branch: null,
  ports: { base: 5100, step: 10 },
  // Punch it picks up tickets carrying this label, but only when someone in queue_allow added it.
  queue_label: 'dune',
  queue_allow: [],
  // The verify skill sizes checking to the change. A swarm runs only when asked for, or when a verifier
  // found a problem it couldn't pin down, and never with more than max_lanes verifiers on one commit.
  verify: { max_lanes: 2 },
};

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

function merge(base, over) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over ?? base;
  const out = { ...base };
  for (const [k, v] of Object.entries(over ?? {})) out[k] = typeof v === 'object' && v !== null && !Array.isArray(v) ? merge(base[k] ?? {}, v) : v;
  return out;
}

// The main checkout, even when called from inside a worktree.
export function findRoot(cwd = process.cwd()) {
  const r = tryGit(cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  if (r.code !== 0) throw new DuneError('not inside a git repository');
  return path.dirname(r.stdout.trim());
}

// A repository's dune folder is ~/.dune/repos/<name>-<hash>/, unless `dune init --in-repo` moved it
// to .dune/ in the repository to share with the team.
export const inRepo = (root) => fs.existsSync(path.join(root, '.dune', 'config.json'));
export const profileDir = (root) => path.join(duneHome(), 'repos', `${path.basename(root)}-${crypto.createHash('sha256').update(path.resolve(root)).digest('hex').slice(0, 8)}`);

export function paths(root) {
  const k = inRepo(root) ? path.join(root, '.dune') : profileDir(root);
  const at = (f) => path.join(k, f);
  return { dune: k, inRepo: inRepo(root), config: at('config.json'), runs: at('runs'), worktrees: at('worktrees'), tickets: at('tickets') };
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

// What an in-repo .dune/ keeps out of git: each person's runs, worktrees and draft tickets.
export const IN_REPO_IGNORE = 'runs/\nworktrees/\ntickets/\n';

export const loadConfig = (root) => merge(DEFAULTS, readJson(paths(root).config));

export const contextFor = (root) => ({ root, name: path.basename(root), cfg: loadConfig(root), paths: paths(root) });

export function context(cwd = process.cwd()) {
  return contextFor(findRoot(cwd));
}

// Moves this repository's dune folder into .dune/ so the team shares its config. Runs and
// worktrees stay out of git.
export function initInRepo(ctx) {
  const dest = path.join(ctx.root, '.dune');
  if (ctx.paths.inRepo) return `${dest} is already this repository's dune folder.`;
  const src = ctx.paths.dune;
  fs.mkdirSync(dest, { recursive: true });
  const moved = [];
  for (const f of ['config.json']) {
    if (!fs.existsSync(path.join(src, f))) continue;
    fs.renameSync(path.join(src, f), path.join(dest, f));
    moved.push(f);
  }
  const busy = fs.existsSync(path.join(src, 'worktrees')) && fs.readdirSync(path.join(src, 'worktrees')).length;
  if (!busy && fs.existsSync(path.join(src, 'runs'))) {
    fs.renameSync(path.join(src, 'runs'), path.join(dest, 'runs'));
    moved.push('runs/');
  }
  if (!fs.existsSync(path.join(dest, 'config.json'))) fs.writeFileSync(path.join(dest, 'config.json'), '{}\n');
  fs.writeFileSync(path.join(dest, '.gitignore'), IN_REPO_IGNORE);
  if (!busy) fs.rmSync(src, { recursive: true, force: true });
  return [
    `${dest} is now this repository's dune folder.${moved.length ? ` Moved ${moved.join(', ')} from ${src}.` : ''}`,
    ...(busy ? [`Runs with worktrees stay in ${src} until \`dune clean\`.`] : []),
    'Commit .dune/ to share config.json. runs/, worktrees/ and tickets/ are ignored.',
  ].join('\n');
}

// Every repository dune has run in, so `dune status` works from any folder.
const registryFile = () => path.join(duneHome(), 'repos.json');
export const knownRepos = () => (readJson(registryFile()).roots ?? []).filter((r) => fs.existsSync(r));
export function register(root) {
  const roots = knownRepos();
  if (roots.includes(root)) return;
  fs.mkdirSync(duneHome(), { recursive: true });
  // Written to a temporary file and renamed, so a start running at the same time never reads half a file.
  const temp = `${registryFile()}.${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ roots: [...roots, root].sort() }, null, 2) + '\n');
  fs.renameSync(temp, registryFile());
}

export function originUrl(root) {
  const r = tryGit(root, 'remote', 'get-url', 'origin');
  return r.code === 0 ? r.stdout.trim() : null;
}

// github, gitlab, or null. Only doctor uses it, to say which tool the lead will reach the site with.
export function forge(root) {
  const url = originUrl(root);
  if (!url || url.startsWith('/') || url.startsWith('file:') || url.startsWith('.')) return null;
  if (/github/i.test(url)) return 'github';
  if (/gitlab/i.test(url)) return 'gitlab';
  return null;
}

export function baseBranch(root, cfg) {
  if (cfg.base_branch) return cfg.base_branch;
  const r = tryGit(root, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD');
  if (r.code === 0) return r.stdout.trim().replace(/^origin\//, '');
  for (const b of ['main', 'master']) if (tryGit(root, 'rev-parse', '--verify', '--quiet', b).code === 0) return b;
  return git(root, 'branch', '--show-current') || 'main';
}
