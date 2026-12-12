# Feature

**You own the design. Plan, review, prove.** A helper writes the code.

1. Start the run: its branch, folder and notes. Run what CI runs once, before you change anything, so you know what was already red.
2. Trace the code the change touches: where the data comes from, who calls it, what already exists to reuse.
3. Run [architect](../../architect/SKILL.md) for the shape. For a new interaction or a design with no precedent here, [prototype](prototype.md) first.
4. Plan the work as four todo items. One that doesn't apply keeps its line with `n/a` and the reason:
   - **What has to come first.** Anything everything else waits for.
   - **What can go in parallel.** Different files or layers. Shared files go one after another.
   - **What is shared.** Split it if you can.
   - **The fewest pieces that are safe.** If one helper is best, say why.
5. Give an agent the job **write**, with the data shape, the owning module, the files and how it's proven. When several shapes could be right, run [arena](../../arena/SKILL.md) instead. A fix round goes to a fresh agent.
6. Read every line of the diff. Run the checks CI runs, then use the feature the way its user would: the page in a browser, the request with curl, the command in a shell. Follow the repository's verification skill (`verify-<app>`) when it has one. Inconclusive is not a pass.
7. If the design is disputed, or you have a doubt you can't settle, run [interrogate](../../interrogate/SKILL.md).
8. Order the work into small commits that each pass their check, then [open the merge request](open-an-mr.md).

**Reply:** what you built, what you chose and why, how you proved it, and what's still open.
