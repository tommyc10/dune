# Bug fix

**You own the cause. Plan, review, prove.** Every line that ships traces to evidence. A change that "might help" is a guess, and a guess gets reverted.

1. Start the run. Reproduce the bug yourself where it was reported: the page, the request, the command. If it won't reproduce, tighten the conditions or add logging until it does. Ask the user only when you can name why you can't reach it.
2. Find the cause. List what it could be, then run the test that rules out the most, and repeat until one is left. Ask [why](../../why/SKILL.md) the code is like that, in case an earlier change broke it. Confirm how it breaks with evidence from a run before you plan a fix.
3. Plan the smallest fix that removes the cause. Run [architect](../../architect/SKILL.md) if it crosses a function boundary.
4. Give an agent the job **write**, with the cause, the files and the repro. When a cheap local test can show the bug, the failing test comes first, in its own commit, and then the fix. When a test would need heavy setup or mocks, use the repro command as the check and say so.
5. Read the diff. Run the original repro again on the same surface: it passes now. Then run the rest of the checks. A passing unit test alone doesn't show the bug is gone.
6. Look for the same mistake elsewhere. Fix it here when it's the same cause, and note it when it isn't.
7. [Open the merge request](open-an-mr.md).

**Reply:** what was broken, the root cause, the fix, and the repro's output failing and then passing, as it printed.
