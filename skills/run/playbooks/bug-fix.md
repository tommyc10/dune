# Bug fix

Every line that ships traces to evidence. A change that "might help" is a guess, and guesses don't ship.

1. Reproduce it yourself on the surface where it was reported: the request, the page, the command. If it won't reproduce, tighten the conditions or add logging until it does. Ask the user only when you can name why you can't reach it.
2. Find the cause. List the candidate explanations, then rule them out with evidence, cheapest test first. Confirm the mechanism before you plan the fix.
3. Write a check that fails because of the bug: a test, or a command that exits non-zero. Run it on the base and keep the failing output.
4. Give an agent the job **write**: the smallest fix that removes the cause, with the cause and the failing check in its brief. A one-line fix you can see whole, make yourself.
5. Verify on the same surface as step 1: the original repro now passes, and so does the check. Then the rest of the run: read and check, deslop, [verify](../../verify/SKILL.md) sized to the change, ship.
6. The merge request says what was broken, the root cause, and the failing-then-passing output.
