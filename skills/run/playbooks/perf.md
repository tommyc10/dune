# Perf

Faster, proven by a number that moved more than its noise.

1. Name the metric and how it's measured: one command that prints it (latency of a request, time of a job, memory at peak), on fixed input. Write the command into `bench.md` in the run's notes folder.
2. Baseline: run it at least five times on the base. Record the median and the spread. A change smaller than the spread is noise.
3. Profile before you guess: a profiler, a trace, query plans, timings around the suspect code. Name the hot spot and how much of the total it takes.
4. Give an agent the job **write**: one change aimed at that hot spot, with the bench command under **Done when**.
5. Measure the same way, same input, same machine. Record it in `bench.md`. Keep the change only if it beats the noise, and only if the tests still pass. Otherwise revert it and go back to step 3.
6. Ship as a normal run. The merge request has the before and after table, how many runs each, and what the profile showed.
