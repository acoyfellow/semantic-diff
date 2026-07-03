# Why a normalization-rule registry, not ad-hoc string matching

Comparing two independently-rendered trees eventually requires saying "this
literal difference doesn't matter" — a React `useId()` value, a compiler's
own hash-based id. The naive way to do this is an inline regex check buried
inside a diff function: `if (/^_r_/.test(value)) continue;`.

That pattern is how a normalization rule quietly turns into gate-gaming over
time:

- **Nobody can audit what's being ignored.** A reviewer reading the diff
  output has no way to tell "this delta was suppressed" from "this delta
  never existed."
- **A rule can silently start swallowing real defects** as the codebase
  changes shape around it — a regex written to match one specific volatile-id
  pattern can accidentally widen (or a second, unrelated rule gets bolted on
  next to it) until it hides something real.
- **There is no single place to review the full suppression policy** — it's
  scattered across every call site that happened to need normalization.

## The fix: an explicit, inspectable registry

`RuleRegistry` requires every suppression to be a named rule with a
human-readable `reason`, and `.partition()` returns BOTH the kept (real)
deltas AND the suppressed ones — with which rule claimed each suppression and
why — so a report can show both, always. See `docs/reference/rules.md` and
the shipped `renderSemanticReport()`, which renders a dedicated "Suppressed"
table alongside every result.

This mirrors `visual-diff`'s own stated principle: sanity-anchor everything,
receipts not vibes. A suppression without a recorded reason is exactly as
untrustworthy as a passing test without an assertion.
