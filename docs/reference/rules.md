# Reference: `rules.js`

## `class RuleRegistry`

- `.add(kind, test, reason)` — register a normalization rule. `test(value,
  context)` returns `true` if the value should be suppressed from the
  pass/fail verdict.
- `.check(value, context?)` → `{ suppressed: boolean, rule: Object|null }`
- `.partition(deltas, valueOf)` → `{ kept: Array, suppressed: Array<{ delta,
  kind, reason }> }` — splits raw deltas into real (kept) vs normalized
  (suppressed), with the exact rule and human-readable reason attached to
  every suppression. **Nothing is ever dropped without a recorded reason.**

## `isVolatileReactId(value)`

Matches React/Base-UI's `useId()` output shape: `^(base-ui-)?_r_[0-9a-z]+_(-hidden-input)?$`.

## `makeCompilerIdMatcher(prefixes = ['kumo-'])`

Returns a matcher for a deterministic compiler-emitted id shape:
`^(prefix)[0-9a-f]{6,}(-[a-z-]+)?$`, generalized over any set of prefixes you
supply.

## `standardRegistry(opts?)`

The built-in registry this project needed in practice: suppresses both
`isVolatileReactId` and a compiler-instance-id matcher (configurable via
`opts.idPrefixes`), each with its reason recorded. Use this as a starting
point; add your own rules via `.add()` for project-specific normalization —
every addition should carry a real, auditable reason, following the same
pattern.

## Why a registry, not inline string matching

Ad-hoc, un-tracked normalization inside a tier's own code is how a
suppression rule quietly turns into gate-gaming: nobody can audit what's being
ignored, why, or whether the rule has started swallowing real defects as the
codebase changes shape around it. See
[Explanation: normalization registry](../explanation/normalization-registry.md).
