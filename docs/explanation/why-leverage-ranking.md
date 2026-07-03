# Why leverage ranking, not first-divergence

A prefix-scan diff ("walk both lists in parallel, report the first index where
they differ, stop") is simple and was used by hand for most of a real
cross-framework porting project via a small script. It has one serious failure
mode: a SINGLE structural bug — a missing wrapper `<div>`, an absent portal —
shifts every subsequent element's index. From that point on, every remaining
element looks like a "mismatch" against its now-misaligned counterpart, even
though nothing else is actually wrong.

This happened twice in that project, on real production code:

- A Tooltip's trigger-merging bug produced roughly 1900 reported deltas across
  a homepage comparison. Fixing the ONE real bug (how the trigger's props were
  merged onto its child) collapsed the report to under 100.
- The same pattern repeated with a DropdownMenu's missing icon render — one
  compiler-source fix, hundreds of "unrelated" deltas disappeared at once.

Both times, the actual fix was found by manually re-running the comparison
after each guess and eyeballing whether the delta count dropped a lot or a
little — an expensive, unscalable way to find the highest-leverage bug.

## The fix: proper alignment + leverage-weighted bucketing

`rankByLeverage()` computes a REAL LCS edit script (insert/delete, not
prefix-only), so a single missing wrapper is correctly identified as ONE edit,
not a cascade. It then clusters adjacent same-direction edits into runs (a
multi-node subtree bug, like a missing icon `<svg><path>`, is one run) and
ranks runs by total node coverage. The top-ranked run is always the
highest-leverage next fix — the one whose repair collapses the most reported
noise in the fewest lines of investigation.

## What this does NOT claim

It does not claim to identify root CAUSE in a code sense — only structural
recurrence. Two adjacent, genuinely unrelated single-node bugs can merge into
one run (a documented, tested tradeoff — see
[Explanation: limitations](./limitations.md#leverage-ranking)). The tool
optimizes for "which fix collapses the most reported diff volume fastest," not
for perfect root-cause attribution, which would require semantic knowledge the
signature-only aligner does not have.
