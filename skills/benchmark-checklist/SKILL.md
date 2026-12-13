---
name: benchmark-checklist
description: "Check a performance number before you trust or report it: what limits it, whether it was a fair run, whether it repeats, and whether the work really happened. Use for /dune:benchmark-checklist, or when a dune run measures a speedup or a regression."
---

# Dune benchmark checklist

First write the sentence you expect to ship, such as "export is 30% faster on 60,000 rows". Every question tests that sentence, and the answer comes from a run.

1. **Why isn't it twice as fast?** Name what limits it, from a profile. Profile in a separate run, because profilers slow things down.
2. **Was it fair?** Both sides ran the way production does: the same build type, data, cache state and settings.
3. **Is it possible?** Do the arithmetic. Removing something that takes 10% of the time can't save more than about 10%.
4. **Did anything fail?** Count errors and check the output is right. Failures are often fast.
5. **Does it repeat?** At least five runs a side, taking turns (A, B, A, B). Give the median and the range. A gap smaller than the range is no difference.
6. **Does it matter?** Measure what the user waits for, with real sizes, not only the small piece.
7. **Did the work happen?** The rows were written, the response was used, and nothing came from a cache you forgot.

For a rough figure the user asked for, one run and questions 4 and 7 are enough. Say it's one run.

**Reply:** faster, slower, no difference or inconclusive. Then the number, the runs, the range and the limit. Call it inconclusive when you can't answer 4 or 7, or can't name the limit.
