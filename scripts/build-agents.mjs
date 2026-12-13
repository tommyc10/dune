#!/usr/bin/env node
// Writes agents/agent.md and agents/verifier.md from skills/run/worker.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HELPERS, helperAgentText } from '../lib/helpers.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const slot of Object.keys(HELPERS)) {
  const file = path.join(ROOT, 'agents', `${slot}.md`);
  fs.writeFileSync(file, helperAgentText(slot));
  console.log(`wrote ${path.relative(ROOT, file)}`);
}
