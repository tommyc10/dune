# Talk to a run

The user asks about a run ("where's 004 at?", "why did you change the parser?") or wants to steer it ("skip the UI part", "use the existing client").

1. Find the run with `dune status`, or the id the user names.
2. Answer from the evidence: `log.tsv`, `ticket.md`, `pickup.md`, the diff, the commits, the merge request and its pipeline. Quote what you looked at. Don't answer from memory when the run folder says otherwise.
3. Steering becomes a step in the run. Restate what changes in one line, `dune log <id> note <the change>`, and carry on from the step it affects. When a build helper carries the run, send it the steer: the carrier does the work. A change that grows the ticket's scope becomes a follow-up ticket instead, unless the user says otherwise.
4. Outward steps still need a yes, unless the run is in punch it mode.
