---
name: architect
description: "Design a change before anyone writes it: the data shape, where the logic lives, who calls it, and the smallest set of steps that each end in a check. Use for /dune:architect, \"design this\", or when a dune run's change crosses a function boundary, adds state, or touches more than one module."
---

# Dune architect

The lead designs; a helper writes. A brief that names the shape gets the change you meant. A brief that says "add X" gets whatever shape the writer reached first.

Answer each of these from the code, citing the files you read. Keep each to a few lines.

1. **Trace.** Where does the data come from, who calls the code you'll change, and who reads what it returns? Name the files and functions.
2. **Data shape.** The types, records or tables the change adds or changes, written out. Prefer one structure that makes wrong states impossible (a state machine, a typed record, a lookup table) to flags and branches spread across files.
3. **Where it lives.** The one module that owns the new logic. What existing code it reuses. What it must not touch.
4. **Smallest change.** What you'd leave out, and why the change still meets the goal without it.
5. **Steps.** The change as small units, in order, each ending in a check that proves it: a test, a command, a request. Mark which units can be written in parallel (different files) and which must wait.
6. **Risk.** Whether it touches dependencies, migrations, auth, new endpoints, outgoing writes or UI. That sizes the [verify](../verify/SKILL.md) step.

When two shapes both look right and reading the code doesn't settle it, prototype the smaller one for a few minutes rather than ask, following [prototype](../run/playbooks/prototype.md). Say which you chose and why.

In a run, write the answers into `design.md` in the run's notes folder, and put the data shape, the owning module and the steps into the writer's brief under **Start from**.
