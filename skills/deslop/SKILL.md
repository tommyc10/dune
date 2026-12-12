---
name: deslop
description: "Strip the slop from a diff before review: comments that restate code, defensive code for things that can't happen, dodged types, dead code and needless layers. Behaviour stays the same. Use for /dune:deslop, \"deslop this\", or as the deslop step of a dune run."
---

# Dune deslop

Read the whole diff: `git diff <base>...HEAD`, or the run's diff. Look for each of these in lines the diff adds. Leave code the diff didn't touch alone.

- **Comments.** They go by default. Keep a licence header, a public API's doc comment, an issue link that explains a constraint, or a warning about something outside this code that you can't change. When a comment explains surprising code of ours, fix the code and delete the comment. A silenced lint or type error that guards correctness is a bug to fix, not a comment to keep.
- **Defence against the impossible.** try/catch around code that can't throw, null checks on values that can't be null, fallbacks nobody reaches. Keep checks at real boundaries: user input, the network, files.
- **Dodged types.** `any`, casts and `!` that silence the type checker instead of fixing the type.
- **Nesting** that an early return removes.
- **Dead code.** Unused variables, imports, parameters, options and branches. Commented-out code.
- **Needless layers.** A wrapper, helper, interface or config option with one caller and no reason to exist. Inline it.
- **Copies.** Logic the codebase already has. Reuse the existing one.
- **Leftovers.** Debug prints, TODOs from this change, stray files, unrelated reformatting.
- **Names** with filler (`data`, `info`, `helper`, `manager`, `handleThing2`) when a plain name says what it is.

Fix them: small ones yourself, a larger batch through an agent (the job **write**) with this list in its brief. Behaviour must not change, so run the same checks before and after and compare.

Report how many lines the diff lost, and one line per kind of slop you removed.
