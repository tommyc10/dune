#!/usr/bin/env node
import fs from 'node:fs';
import { context, contextFor, forge, initInRepo, knownRepos, verifySkills } from '../lib/config.mjs';
import { modelsReport, setModels } from '../lib/models.mjs';
import { permissionsReport } from '../lib/permissions.mjs';
import { STATES, clean, log, start, status } from '../lib/run.mjs';
import { DuneError, run } from '../lib/sh.mjs';

const USAGE = `dune: the small CLI behind the dune lead. It makes a run folder, a branch and a port, keeps the
log, and cleans up. The skills do the rest, and the lead's own tools talk to sites. A person merges.

  dune start <ticket.md|ticket.json|-> [--worktree] [--on <branch>]
                                 a run folder, branch dune/<id> and a port, in your checkout.
                                 --worktree gives the run its own worktree. --on works on an existing
                                 branch and only adds commits to it. - reads the ticket from stdin
  dune log <id> <state> [detail] append a row to the run's log.tsv; the last row is where it stands.
                                 states: ${STATES.join(', ')}
  dune log <id> mr <url>         record the merge request
  dune status                    open runs and where each stands; outside a repo, every repo's
  dune clean <id> [--force]      remove the run's worktree, or switch your checkout back to the base
  dune config                    this repo's config, with defaults filled in
  dune where                     this repo's dune folder, and its verification skill
  dune init --in-repo            move this repo's dune folder into .dune/ to share with the team
  dune models [--preset=lean|balanced|max] [slot=model ...] [--from=<text>|-]
                                 the model for each agent on this host
  dune doctor                    check this machine and repo, including its verification skill
  dune permissions [--write]     grant what dune needs so it does not prompt`;

const stdin = () => (process.stdin.isTTY ? '' : fs.readFileSync(0, 'utf8'));

function doctor() {
  const out = [];
  const line = (ok, text) => out.push(`${ok ? 'OK  ' : 'FAIL'} ${text}`);
  line(Number(process.versions.node.split('.')[0]) >= 20, `node ${process.versions.node} (20+)`);
  line(run('git', ['--version']).code === 0, 'git');
  let ctx = null;
  try {
    ctx = context();
  } catch {
    out.push('Not inside a git repository: checking this machine only.');
  }
  if (ctx) {
    out.push(`OK   dune folder: ${ctx.paths.dune}${ctx.paths.inRepo ? ' (in the repo)' : ''}`);
    const skills = verifySkills(ctx.root);
    out.push(skills.length ? `OK   verification skill: ${skills.join(', ')}` : 'NOTE no verification skill in this repository: run /dune:verify-setup so agents know how to start and drive the app.');
    const kind = forge(ctx.root);
    if (kind) {
      const tool = kind === 'github' ? 'gh' : 'glab';
      const auth = run(tool, ['auth', 'status'], { cwd: ctx.root });
      out.push(`${auth.code === 0 ? 'OK  ' : 'NOTE'} ${kind}: ${tool} ${auth.code === 0 ? 'is logged in' : 'is not logged in or missing'}. The lead reaches the site with ${tool} or an MCP server; dune never does.`);
    } else out.push('NOTE no GitHub or GitLab origin: the lead uses whatever tools reach your site.');
  }
  out.push('', modelsReport());
  return out.join('\n');
}

const inGitRepo = () => {
  try {
    context();
    return true;
  } catch {
    return false;
  }
};

function statusEverywhere() {
  const groups = knownRepos()
    .map((root) => ({ root, text: status(contextFor(root)) }))
    .filter((g) => g.text !== 'No open runs.')
    .map((g) => `${g.root}\n${g.text}`);
  return groups.length ? groups.join('\n\n') : 'No open runs.';
}

function main(argv) {
  const VALUED = ['--on', '--preset', '--from'];
  const flag = (name) => {
    const eq = argv.find((a) => a.startsWith(`${name}=`));
    if (eq) return eq.slice(name.length + 1);
    return argv.includes(name) ? argv[argv.indexOf(name) + 1] ?? null : null;
  };
  const args = argv.filter((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
  const [cmd, id] = args;
  if (!cmd || cmd === 'help') return console.log(USAGE);
  if (cmd === 'models') {
    const from = flag('--from') === '-' ? stdin() : flag('--from');
    if (args.length > 1 || flag('--preset') || from !== null) setModels({ presetName: flag('--preset'), pairs: args.slice(1), from });
    return console.log(modelsReport());
  }
  if (cmd === 'permissions') return console.log(permissionsReport({ write: argv.includes('--write') }));
  if (cmd === 'doctor') return console.log(doctor());
  if (cmd === 'status' && !inGitRepo()) return console.log(knownRepos().length ? statusEverywhere() : 'No runs yet.');

  const ctx = context();
  switch (cmd) {
    case 'start': {
      const s = start(ctx, id, { text: id === '-' ? stdin() : null, on: flag('--on'), worktree: argv.includes('--worktree') });
      const r = s.run;
      return console.log(
        [
          `${r.id}: ${s.resumed ? 'already open' : 'started'}. Branch ${r.branch}${r.on ? ' (adds commits, never rewrites)' : ''}.`,
          `code     ${r.dir}${r.worktree ? '' : ' (your checkout)'}`,
          `run      ${ctx.paths.runs}/${r.id}/`,
          `port     ${r.port}`,
        ].join('\n'),
      );
    }
    case 'log':
      return console.log(log(ctx, id, args[2], args.slice(3).join(' ')));
    case 'status':
      return console.log(status(ctx));
    case 'clean':
      return console.log(clean(ctx, id, { force: argv.includes('--force') }));
    case 'config':
      return console.log(JSON.stringify(ctx.cfg, null, 2));
    case 'where':
      return console.log([`folder  ${ctx.paths.dune}${ctx.paths.inRepo ? ' (in the repo)' : ''}`, `config  ${ctx.paths.config}`, `runs    ${ctx.paths.runs}`, `verify  ${verifySkills(ctx.root).join(', ') || 'none yet: /dune:verify-setup writes one'}`].join('\n'));
    case 'init':
      if (!argv.includes('--in-repo')) throw new DuneError('dune init --in-repo moves this repo\'s dune folder into .dune/. Without it, nothing needs setting up.');
      return console.log(initInRepo(ctx));
    default:
      throw new DuneError(`unknown command "${cmd}"\n\n${USAGE}`);
  }
}

try {
  main(process.argv.slice(2));
} catch (e) {
  if (!(e instanceof DuneError)) throw e;
  console.error(`dune: ${e.message}`);
  process.exit(1);
}
