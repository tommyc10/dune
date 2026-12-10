---
name: sharpen
description: "Sharpen a prompt or request before acting on it: ask what a top professional would do, start from, use and accept as proof, then rewrite it to ask for exactly that. Use for /dune:sharpen, \"sharpen this\", or \"make this prompt better\"."
---

# Dune sharpen

Answer these four briefly, citing the code or files you looked at:

1. What would a top professional do here that the request leaves out? The step an expert never skips, such as reproducing the bug first or checking the callers before renaming.
2. What raw material would they start from? The screenshot, the CI log, the real response, the failing input. Not a summary of it.
3. What methods and tools would they use? The test runner, the browser, the profiler, the logs.
4. What would show the result is right, other than someone saying so? A command that fails now and passes after, a page that renders, a number that moves.

Then rewrite the request to ask for exactly that. Show the four answers, one line each, then the rewrite. When the work should end in a merge request, write the rewrite as a ticket in [threepio's format](../../agents/threepio.md), with answer 4 as the acceptance criteria, and offer to run it with `/dune:run`.
