# Principles

How dune makes decisions. [The run skill](SKILL.md#principles) says when each one applies. Adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack), MIT licensed: see [NOTICE](../../NOTICE).

## Laziness protocol

The smallest change that solves the problem wins. Prefer deleting to adding. Make each decision in one place and pass the result along. Between a clever layer and a few plain lines, take the lines.

## Foundational thinking

Get the data right and the logic gets short. Write down the core types, then every way the code reads and writes them, and pick the structure that suits the common path. Ask what happens when two things change it at once. Put what helps every later step first: tests, CI, shared types.

## Redesign from first principles

Don't bolt a new requirement on the side. Ask what you'd build if it had been there from day one, then carry that through every type, caller, doc and example. Think about the whole design, and deliver it in small steps.

## Attack the premise

When two fixes fail the same way, the thing they both assumed is the suspect. Write that assumption as one sentence. Find an observation that would come out differently if it were false, and make it, before a third fix.

## Subtract before you add

Remove dead code, unused options and needless layers first, then build on what's left. Design for how the code is used today. Leave it a little simpler than you found it.

## Minimize reader load

A reader should find where a value comes from, and what can change it, in under 30 seconds. Inline wrappers with one caller. Return values instead of mutating. Keep state as local as it will go. State a rule once.

## Outcome-oriented execution

In a planned rewrite, aim at the end state. Don't build shims to keep every midpoint polished. Say up front where things may break for a while, keep checks on what you're touching, and run everything at the end.

## Experience first

When what's easy to build and what's good to use disagree, pick good to use. Every option has to earn its place. Three things done well beat ten rough ones. The next developer is a user too.

## Exhaust the design space

With nothing to copy from, the first idea is rarely the best one. Build two or three throwaway versions and compare them side by side before you commit to one.

## Build the lever

Do one by hand, then write the script that does the rest, and prove it on the one you did. Make it safe to run twice. A reviewer can rerun a script. They can't rerun your care. Keep it the smallest thing that does the job.

## Model the domain

Put the rules in a structure, not in conditions spread over files: a state machine over several booleans, a table over a growing if/else, a typed record over loose arguments. The right one makes wrong states impossible to write. Leave plain code alone when it's already clear.

## Boundary discipline

Check data where it enters: user input, files, the network, config. Turn it into your own types there and trust them inside. Keep business logic in plain functions that know nothing about the framework.

## Type system discipline

Let the compiler reject the mistake. Give two ids with different meanings different types. Parse outside data instead of casting it. When a schema owns a shape, derive the type from it.

## Make operations idempotent

Ask what happens if this runs twice, or dies at any line. Read the state that exists, compare it with the goal, and apply the difference. Write to a temporary file and rename it. A leftover lock or half-written record must be recognisable as stale.

## Migrate callers, then delete

Move every caller to the new API and delete the old one in the same change. No compatibility layer unless someone outside the repository depends on it. Tests assert the new contract.

## Separate before serializing

When two workers might write the same file, branch or record, give each its own and merge where it's read. Use a lock only when there truly has to be one. Telling them to take turns is not a lock.

## Prove it works

Check the thing itself: run the feature, read the value, open the page. A clean compile, a summary and a cached result are not proof. Script the check when you can. When a check surprises you, suspect the check first.

## Fix root causes

The cause is the first place the code did something wrong, not where the error showed. Reproduce it, then ask why until the answer is a wrong decision in the code. A guard, a retry or a swallowed error usually hides it. Then look for the same mistake elsewhere.

## Sequence verifiable units

Small steps, each ending in a check, and no next step until this one is green. Order commits so they prove themselves: the failing test and then the fix, the deletion and then the new shape, the baseline and then the change.

## Test behaviour, not implementation

A good test fails when a user would notice, and passes when only the insides change. Try both edits in your head. Take the expected value from the requirement, never from the code under test.

## Explain the number

Decide what result would change your mind before you measure. Name what limits the number. Rule out errors, caches, skipped work and noise. Report the runs and the spread with it.

## Guard the context window

Send big reads, long logs and wide searches to a helper and keep the summary. Limit how many files a step touches.

## Never block on the human

Undoable work goes ahead and gets shown afterwards. A wrong guess costs less than a stalled run. What the product should do is the human's call.

## Encode lessons in structure

A rule you've written twice should be a test, a lint, a type or a script. Once it is, delete the prose.
