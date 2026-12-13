#!/usr/bin/env node
// SessionStart hook, for Claude Code and Copilot alike. Every session gets dune's working rules. In Claude
// Code it also names the model for each helper, which the lead passes when it spawns one. On Copilot the
// model is in dune's agent files, and the hook keeps those in step with `dune models`. A hook must never
// break a session, so a failure is never reported.
const copilot = Boolean(process.env.COPILOT_PLUGIN_ROOT || process.env.COPILOT_CLI || process.argv[2] === 'copilot');

// How to work in every session, dune run or not. Rules about talking can only be asked for, so they stay few.
const RULES = [
  'Dune rules for this session:',
  '- Recommend one option and carry on. Ask only when a choice is truly the user\'s.',
  '- Fixing a bug or building or changing a feature goes through the dune:run skill, however small it looks and even when the user doesn\'t name it. Load it before you read the code. Questions, and edits the user spells out word for word, happen here.',
  '- Prove it on the real thing before calling it done: run it, and quote what it printed.',
  '- Ask before anything outward, such as a push, merge request, ticket or comment, unless told to punch it.',
  '- Say exactly where work stands: the branch, the commit SHA and the merge request link. Write plain, short replies.',
].join('\n');

// A broken models.json loses the models line, not the rules.
let helpers = '';
try {
  if (copilot) process.env.DUNE_HOST ??= 'copilot';
  const { AGENTS, agentName, models } = await import('../lib/models.mjs');
  const names = AGENTS.map((a) => `${agentName(a)} on ${models()[a]}`);
  if (!copilot) helpers = `\n- Dune's helpers: ${names.join(', ')}.`;
} catch {}

const additionalContext = RULES + helpers;
process.stdout.write(JSON.stringify(copilot ? { additionalContext } : { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } }) + '\n');
