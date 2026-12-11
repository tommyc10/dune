# Changelog

## 0.10.0

The run now follows pstack's shape: the lead designs and judges, one briefed helper writes, and checking is sized to the change.

- **One helper, briefed per job.** `agent` (write, own, fix, ship, tickets) and `verifier` (verify, hunt; no edit tools, another model) replace `build`, `check` and `threepio`. Both read `skills/run/worker.md`. Run `dune models` again after updating: it moves your 0.9 model choices over and removes the old Copilot agent files.
- **Design skill.** `/dune:architect` names the data shape, the owning module and the steps before anyone writes.
- **`/dune:verify`.** Proves one commit, sized to the change: the lead's own gates, one verifier, a verifier plus a bounty hunt for risky changes, or a swarm when asked. `verify.max_lanes` in `config.json` caps the verifiers on one commit (default 2).
- **`/dune:bounty`.** Hunts for bugs nobody has reported and keeps only the ones a command proves, re-proven by someone who didn't find them.
- **`/dune:tickets`.** Threepio's ticket drafting, as a skill any helper or the lead can follow.
- **Playbooks.** New `feature`; `spike` is now `investigation` and `poc` is now `prototype`.
- **Fixed:** runs started at the same time got the same number and port.
- **Fixed:** two different tickets with the same title were merged into one run.
- **Fixed:** on Copilot, the checking helper could edit files. The verifier's agent file now lists only read, search, execute and todo tools.
