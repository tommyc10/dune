#!/usr/bin/env node
// Writes agents/build.md and agents/check.md from skills/run/crew.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CREW, crewAgentText } from '../lib/crew.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const slot of Object.keys(CREW)) {
  const file = path.join(ROOT, 'agents', `${slot}.md`);
  fs.writeFileSync(file, crewAgentText(slot));
  console.log(`wrote ${path.relative(ROOT, file)}`);
}
