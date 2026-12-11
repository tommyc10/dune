#!/usr/bin/env node
// SessionStart hook, for Claude Code and Copilot alike. Every session gets dune's working rules. Where
// dune has run it also says where the dune CLI is. On Copilot it keeps dune's agent files in step
// with `dune models`. A hook must never break a session, so every failure exits 0 and says nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN = path.join(ROOT, 'bin', 'dune.mjs');
const copilot = Boolean(process.env.COPILOT_PLUGIN_ROOT || process.env.COPILOT_CLI || process.argv[2] === 'copilot');

// Dune is in use here when this repository has a dune folder, in the repository or in ~/.dune/repos/,
// or when this folder holds repositories dune has run in.
async function inUse(dir) {
  const { findRoot, knownRepos, paths } = await import('../lib/config.mjs');
  const here = path.resolve(dir);
  try {
    return fs.existsSync(paths(findRoot(here)).dune);
  } catch {
    return knownRepos().some((r) => r.startsWith(here + path.sep));
  }
}

// How to work in every session, dune run or not. Rules about talking can only be asked for, so they stay few.
const RULES = [
  'Dune rules for this session:',
  '- Recommend one option and carry on. Ask only when a choice is truly the user\'s.',
  '- Work that should end in a merge request goes through /dune:run. Quick questions and small edits happen here.',
  '- Prove it on the real thing before calling it done: run it, and quote what it printed.',
  '- Ask before anything outward, such as a push, merge request, ticket or comment, unless told to punch it.',
  '- Say exactly where work stands: the branch, the commit SHA and the merge request link. Write plain, short replies.',
].join('\n');

try {
  let event = {};
  try {
    event = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  } catch {}
  if (copilot) {
    process.env.DUNE_HOST ??= 'copilot';
    const { agentName } = await import('../lib/models.mjs');
    agentName('agent');
  }
  const here = (await inUse(event.cwd ?? process.cwd()))
    ? `\n\nDune runs here (a ticket in, a merge request ready to merge out). Its CLI is \`node "${BIN}"\`; the run skill says how to use it.`
    : '';
  const text = RULES + here;
  const out = copilot ? { additionalContext: text } : { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text } };
  process.stdout.write(JSON.stringify(out) + '\n');
} catch {}
process.exit(0);
