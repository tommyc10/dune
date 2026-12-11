# Feature

New or changed behaviour, built from a named data shape. You own the design and the verdict; a helper writes it.

1. Start and orient: steps 1 and 2 of the run.
2. Trace the code the change touches: where the data comes from, who calls what, what exists to reuse.
3. Design. Small: one line for the change. Otherwise run [architect](../../architect/SKILL.md): the data shape, the owning module, and the steps, each ending in a check. Mark which steps can be written in parallel.
4. Give an agent the job **write**, with the design under **Start from**: one step at a time, or one agent per independent step when they touch different files. A one-line change you can see whole, make yourself.
5. Read and check, then deslop: steps 5 and 6 of the run.
6. [Verify](../../verify/SKILL.md), sized by the change. A change that touches dependencies, migrations, auth, new endpoints, outgoing writes or UI is risky, and gets a bounty hunt on the diff too.
7. Ship and babysit: steps 9 and 10 of the run. The merge request says what changed, the design in a few lines, and how it was verified.
