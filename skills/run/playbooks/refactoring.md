# Refactoring

**You own the contract. The structure changes and the behaviour doesn't.** A bug or a missing feature you find on the way gets its own run.

1. Start the run. Pin the behaviour first: a test or a script that captures what the code does today. Where there's no coverage, write it before you move anything. Types and lint are not a pin.
2. Name the structure that's missing, and what the code would look like if you built it today. It has to remove branches, layers or impossible states. Run [architect](../../architect/SKILL.md) if it crosses a function boundary.
3. Delete first: dead code, wrappers with one caller, checks that can't fail.
4. Give an agent the job **write** for the moves, one small step at a time, with the pin green after each. Move every caller and delete the old way in the same change. Search for old names in strings, docs and config too.
5. Prove nothing changed on the real thing: compare old and new output on the same input, or replay a recorded baseline.
6. Ask whether the code is easier to read now. If it isn't, revert it and say so.
7. [Open the merge request](open-an-mr.md), with the deletions first and the new shape after.

**Reply:** what moved, what held the behaviour in place, the proof it didn't change, and what got reverted.
