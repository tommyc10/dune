# Perf

**You own the numbers.** Measure first. Reading the code is not a measurement.

1. Start the run. Write one command that prints the metric on fixed input, and keep it in `bench.md` in the run's notes folder. Take the baseline with it, and vet it with [benchmark-checklist](../../benchmark-checklist/SKILL.md).
2. Profile to find the hot spot and its share of the total: a profiler, a trace, a query plan.
3. Pick the cheapest idea that reaches the target, in this order: don't do the work, do it once, do it less often, do it later, do it in the background, do it in parallel, do it faster.
4. Give an agent the job **write**: one change aimed at that hot spot, with the bench command under **Done when**. Run [architect](../../architect/SKILL.md) first if it crosses a function boundary.
5. Read the diff and measure the same way. Keep the change only if it beats the noise and the tests still pass. Otherwise revert it and go back to step 2.
6. [Open the merge request](open-an-mr.md), with the before and after numbers.

To keep pushing a number over many tries, use [hillclimb](hillclimb.md).

**Reply:** the number before, after and the difference, how many runs, what limited it, and where the results are.
