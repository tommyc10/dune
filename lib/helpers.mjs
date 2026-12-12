import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Dune has one helper, briefed for each job like pstack's delegate, in two files: agent writes, verifier
// proves and hunts with no edit tools. Both carry the same instructions, skills/run/worker.md, so they
// can't drift apart; they differ in model and in tools. Two files, because Copilot takes a helper's model
// from its agent file, not from the spawn call. scripts/build-agents.mjs writes them, and a test fails
// when they're out of date.

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export const HELPERS = {
  agent: {
    description: 'Dune agent. The helper the dune lead briefs for one job: write a change, own a whole run, fix findings, ship when told, or draft tickets. Spawned by the dune lead with a brief.',
    claude: [],
    copilotTools: null,
    role: "You are dune's **agent**: you take the write, own, fix, ship and tickets jobs, and attack when asked.",
  },
  verifier: {
    description: 'Dune verifier. The helper that proves a commit someone else wrote, tries to break it, judges rival versions, or explains code, on another model from the one that wrote it. Never edits. Spawned by the dune lead with a brief.',
    claude: ['disallowedTools: Edit, Write, NotebookEdit'],
    // Copilot has no deny list, only an allow list. No edit tool: the shell stays, to run the gates.
    copilotTools: ['read', 'search', 'execute', 'todo'],
    role: "You are dune's **verifier**: you take the verify, hunt, attack, judge and explain jobs only, and you have no tools that edit files.",
  },
};

export function helperBody(slot) {
  const body = fs.readFileSync(path.join(ROOT, 'skills/run/worker.md'), 'utf8').replace(/^# .*\n\n/, '');
  return `<!-- Written by scripts/build-agents.mjs from skills/run/worker.md. Edit that file, then run the script. -->\n\n${HELPERS[slot].role}\n\n${body}`;
}

export function helperAgentText(slot) {
  const { description, claude } = HELPERS[slot];
  return ['---', `name: ${slot}`, `description: "${description}"`, ...claude, '---', '', helperBody(slot)].join('\n');
}
