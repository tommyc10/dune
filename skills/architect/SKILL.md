---
name: architect
description: "Design a change before anyone writes it: trace it, sketch two shapes, pick one, and break it into steps that each end in a check. Use for /dune:architect, \"design this\", or when a dune run's change crosses a function boundary, adds state, or touches more than one module."
---

# Dune architect

A brief that says "add X" gets whatever shape the writer reached first. Settle the shape here, from the code, and cite the files you read. Keep each answer to a few lines.

1. **Trace.** Where the data comes from, who calls the code you'll change, and who reads what it returns.
2. **Two shapes.** Sketch two that really differ: the types, the signatures, and which module owns what. Pick the one where each piece of state has one owner, each task has one way to do it, and callers need to know least. Say in a line why the other lost. When the code already has the obvious shape, use it and say so.
3. **Smallest change.** What you'd leave out, and why the goal is still met.
4. **Steps.** Small units in order, each ending in a check that proves it. Mark which can be written in parallel and which must wait.
5. **What it could break.** The callers, stored data, API or config outside the diff that depend on this.

When workarounds keep piling up, redesign instead of patching. When both shapes look right and reading doesn't settle it, [prototype](../run/playbooks/prototype.md) the question. For a large design, or one people will disagree about, run [arena](../arena/SKILL.md).

In a run, write the answers into `design.md` in the run's notes folder and put the shape, the owning module and the steps in the writer's brief. Stay with it while the code is written: if the shape turns out wrong, come back here.
