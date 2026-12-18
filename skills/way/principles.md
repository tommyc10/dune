# Principles

How dune makes decisions. [The way skill](SKILL.md#principles) says when each one applies. Parts are adapted from MIT-licensed work: see [NOTICE](../../NOTICE).

## Laziness protocol

The smallest change that solves the problem wins. Prefer deleting to adding. Make each decision in one place and pass the result along. Take a few plain lines over a clever layer.

## Foundational thinking

Get the data right and the logic gets short. Write down the core types and every way the code reads and writes them, and pick the structure that suits the common path. Ask what happens when two things change it at once. Put what helps every later step first: tests, CI, shared types.

## Redesign from first principles

Don't bolt a new requirement on the side. Ask what you'd build if it had been there from day one, and carry that through every type, caller, doc and example. Design the whole; deliver it in small steps.

## Attack the premise

When two fixes fail the same way, their shared assumption is the suspect. Write it as one sentence and make an observation that would differ if it were false, before a third fix.

## Subtract before you add

Remove dead code, unused options and needless layers first, then build on what's left. Design for how the code is used today. Leave it simpler than you found it.

## Minimize reader load

A reader should find where a value comes from, and what can change it, in under 30 seconds. Inline wrappers with one caller. Return values instead of mutating. Keep state local. State a rule once.

## Outcome-oriented execution

In a planned rewrite, aim at the end state; build no shims to keep every midpoint polished. Say up front where things may break for a while, check what you touch, and run everything at the end.

## Experience first

When easy to build and good to use disagree, pick good to use. Every option earns its place. Three things done well beat ten rough ones. The next developer is a user too.

## Exhaust the design space

With nothing to copy, the first idea is rarely the best. Build two or three throwaway versions and compare them side by side first.

## Build the lever

Do one by hand, then script the rest and prove the script on the one you did. Make it safe to run twice and as small as the job allows. A reviewer can rerun a script, not your care.

## Model the domain

Put rules in a structure, not in conditions spread over files: a state machine over several booleans, a table over a growing if/else, a typed record over loose arguments. Make wrong states impossible to write. Leave plain code alone when it's clear.

## Boundary discipline

Check data where it enters (user input, files, network, config) and turn it into your own types there. Trust them inside. Keep business logic in plain functions that know nothing of the framework.

## Type system discipline

Let the compiler reject the mistake. Give ids with different meanings different types. Parse outside data instead of casting it. When a schema owns a shape, derive the type from it.

## Make operations idempotent

Ask what happens if this runs twice or dies at any line. Read the existing state, compare it with the goal, apply the difference. Write to a temporary file and rename. A leftover lock or half-written record must be recognisable as stale.

## Migrate callers, then delete

Move every caller to the new API and delete the old one in the same change. No compatibility layer unless someone outside the repository depends on it. Tests assert the new contract.

## Separate before serializing

When two workers might write the same file, branch or record, give each its own and merge where it's read. Use a lock only when there must be one; telling them to take turns is not a lock.

## Prove it works

Check the thing itself: run the feature, read the value, open the page. A clean compile, a summary and a cached result are not proof. Script the check when you can. When a check surprises you, suspect the check first.

## Fix root causes

The cause is the first place the code did something wrong, not where the error showed. Reproduce it, then ask why until the answer is a wrong decision in the code. A guard, retry or swallowed error usually hides it. Then look for the same mistake elsewhere.

## Sequence verifiable units

Small steps, each ending in a check, none started until the last is green. Order commits so they prove themselves: failing test then fix, deletion then new shape, baseline then change.

## Test behaviour, not implementation

A good test fails when a user would notice and passes when only the insides change. Try both edits in your head. Take the expected value from the requirement, never from the code under test.

## Explain the number

Decide what result would change your mind before you measure. Name what limits the number. Rule out errors, caches, skipped work and noise. Report the runs and the spread.

## Guard the context window

Send big reads, long logs and wide searches to a helper and keep the summary. Limit how many files a step touches.

## Never block on the human

Undoable work goes ahead and gets shown afterwards; a wrong guess costs less than a stalled run. What the product should do is the human's call.

## Encode lessons in structure

A rule you've written twice should be a test, lint, type or script. Once it is, delete the prose.
