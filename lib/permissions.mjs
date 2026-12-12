import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { host, duneHome } from './config.mjs';
import { DuneError } from './sh.mjs';

// Runs keep their notes and worktrees in ~/.dune/, outside the repository the session started in, and start
// with a fetch and a new branch or worktree. In normal permission mode each of those prompts. Setup grants
// them once per machine, so no repository needs setting up.

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const claudeDir = () => process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), '.claude');
export const claudeSettings = () => path.join(claudeDir(), 'settings.json');

// The CLI's path. Under Claude Code's plugin cache the version folder is a wildcard, so an update keeps the rule.
function binPattern(root = ROOT) {
  const cache = path.join(claudeDir(), 'plugins', 'cache');
  if (path.resolve(root).startsWith(cache + path.sep)) return path.join(cache, '*', 'dune', '*', 'bin', 'dune.mjs');
  return path.join(path.resolve(root), 'bin', 'dune.mjs');
}

export function claudeRules(root = ROOT) {
  const kh = path.resolve(duneHome());
  const bin = binPattern(root);
  return {
    // An absolute path in a Read or Edit rule starts with //.
    // Nothing that can drop work is here: removing a worktree still asks.
    allow: [`Read(/${kh}/**)`, `Edit(/${kh}/**)`, `Bash(node ${bin} *)`, `Bash(node "${bin}" *)`, 'Bash(git fetch origin)', 'Bash(git switch -c *)', 'Bash(git worktree add *)', 'Bash(git worktree list *)'],
    additionalDirectories: [kh],
  };
}

// Adds dune's rules to Claude Code's user settings, keeping everything already there. Returns what it added.
export function grantClaude(root = ROOT) {
  const file = claudeSettings();
  let settings = {};
  if (fs.existsSync(file)) {
    try {
      settings = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      throw new DuneError(`${file} is not valid JSON, so dune left it alone: ${e.message}`);
    }
  }
  const want = claudeRules(root);
  const perms = (settings.permissions ??= {});
  const added = [];
  for (const key of ['allow', 'additionalDirectories']) {
    const have = (perms[key] ??= []);
    for (const rule of want[key]) {
      if (have.includes(rule)) continue;
      have.push(rule);
      added.push(rule);
    }
  }
  if (added.length) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(settings, null, 2) + '\n');
  }
  return added;
}

export function permissionsReport({ write = false } = {}) {
  const kh = path.resolve(duneHome());
  if (host() === 'claude-code') {
    if (write) {
      const added = grantClaude();
      return added.length ? `Added to ${claudeSettings()}:\n${added.map((r) => `  ${r}`).join('\n')}` : `${claudeSettings()} already has dune's rules.`;
    }
    const want = claudeRules();
    return [
      `Claude Code asks before reading or editing ${kh}, where notes and worktrees live, and before each git command that starts a run.`,
      `\`dune permissions --write\` adds these to ${claudeSettings()}:`,
      ...want.allow.map((r) => `  allow ${r}`),
      ...want.additionalDirectories.map((d) => `  additionalDirectories ${d}`),
    ].join('\n');
  }
  return [
    `Copilot only lets tools reach the working folder, so dune's files in ${kh} prompt.`,
    `- Copilot CLI: start it with \`copilot --add-dir ${kh}\`, or answer the first prompt with "Yes, and don't ask again".`,
    `- VS Code agent mode: approve the first read of ${kh} and the first git command for this workspace when asked.`,
  ].join('\n');
}
