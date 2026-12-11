import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The crew is one helper with two slots. Both agent files carry the same instructions,
// skills/run/crew.md, so they can't drift apart; they differ in model and in what they may do.
// scripts/build-agents.mjs writes them, and a test fails when they're out of date.

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export const CREW = {
  build: {
    description: 'Dune build. The crew helper that writes: builds one change, carries a whole run when several run at once, fixes findings, and ships when told. Spawned by the dune lead with a brief.',
    front: [],
    role: "You are dune's **build** helper: you take the build, carry, fix and ship jobs.",
  },
  check: {
    description: 'Dune check. The crew helper that judges: proves and reviews a commit someone else wrote, on another model from the one that wrote it. Never edits. Spawned by the dune lead with a brief.',
    front: ['disallowedTools: Edit, Write, NotebookEdit'],
    role: "You are dune's **check** helper: you take the check job only, and you have no tools that edit files.",
  },
};

export function crewAgentText(slot) {
  const { description, front, role } = CREW[slot];
  const body = fs.readFileSync(path.join(ROOT, 'skills/run/crew.md'), 'utf8').replace(/^# .*\n\n/, '');
  return [
    '---',
    `name: ${slot}`,
    `description: "${description}"`,
    ...front,
    '---',
    '',
    '<!-- Written by scripts/build-agents.mjs from skills/run/crew.md. Edit that file, then run the script. -->',
    '',
    role,
    '',
    body,
  ].join('\n');
}
