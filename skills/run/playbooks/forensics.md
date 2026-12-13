# Forensics

**You own the diagnosis, not a fix.** Read the evidence. Don't explain the problem from the source code.

1. Get the evidence. From a running process, capture it: a CPU profile for a spin, a heap snapshot for a leak, a browser trace for a glitch, the logs for a stall. From a file the user gave you, that file is the evidence, so read it and don't run things again.
2. Make it searchable. Turn a big trace or snapshot into rows you can query, in a helper, and keep the finding here.
3. Narrow it down: the function that holds the time, what keeps the leaked object alive, the loop that fires with no input, what the stuck thread waits for.
4. Prove how it happens. On a live process, add logging or change one thing and watch the effect. With only a file, compare it with a good capture. With neither, call it the strongest explanation the evidence supports, not the cause.
5. Map it to the source: the file, the function, the line. If the capture can't say, say that.

**Reply:** what you captured, what it shows, how you proved it, where it is in the code, and where the files are. Then offer [bug-fix](bug-fix.md) or [perf](perf.md).
