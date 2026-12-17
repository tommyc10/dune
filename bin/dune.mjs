#!/usr/bin/env node
import { findRoot, forge, host, verifySkills } from '../lib/config.mjs';
import { doctorLines, report, set } from '../lib/models.mjs';
import { permissionsReport } from '../lib/permissions.mjs';
import { DuneError, run } from '../lib/sh.mjs';

const USAGE = `dune: sets dune up on this machine. /dune:setup runs it; a run itself needs only git and your own tools.

  dune doctor                    check this machine and repo, including its verification skill
  dune permissions [--write]     grant what dune needs so it does not prompt
  dune models [key=model[@effort]]  show or set the helper model per group or job (key=default removes a line)`;

function doctor() {
  const out = [];
  const line = (ok, text) => out.push(`${ok ? 'OK  ' : 'FAIL'} ${text}`);
  line(Number(process.versions.node.split('.')[0]) >= 20, `node ${process.versions.node} (20+)`);
  line(run('git', ['--version']).code === 0, 'git');
  const root = findRoot();
  if (root) {
    const skills = verifySkills(root);
    out.push(skills.length ? `OK   verification skill: ${skills.join(', ')}` : 'NOTE no verification skill in this repository: run /dune:verify-setup so agents know how to start and drive the app.');
    const kind = forge(root);
    if (kind) {
      const tool = kind === 'github' ? 'gh' : 'glab';
      const auth = run(tool, ['auth', 'status'], { cwd: root });
      out.push(`${auth.code === 0 ? 'OK  ' : 'NOTE'} ${kind}: ${tool} ${auth.code === 0 ? 'is logged in' : 'is not logged in or missing'}. The lead reaches the site with ${tool} or an MCP server; dune never does.`);
    } else out.push('NOTE no GitHub or GitLab origin: the lead uses whatever tools reach your site.');
  } else out.push('Not inside a git repository: checking this machine only.');
  out.push(...doctorLines());
  return out.join('\n');
}

function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'));
  switch (args[0]) {
    case undefined:
    case 'help':
      return console.log(USAGE);
    case 'doctor':
      return console.log(doctor());
    case 'permissions':
      return console.log(permissionsReport({ write: argv.includes('--write') }));
    case 'models':
      if (args.length > 1) set(args.slice(1));
      return console.log(report({ copilot: host() === 'copilot' }));
    default:
      throw new DuneError(`unknown command "${args[0]}"\n\n${USAGE}`);
  }
}

try {
  main(process.argv.slice(2));
} catch (e) {
  if (!(e instanceof DuneError)) throw e;
  console.error(`dune: ${e.message}`);
  process.exit(1);
}
