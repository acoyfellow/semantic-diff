// The normalization-rule registry — every suppressed diff is LOGGED, never
// silently swallowed.
//
// This project's session repeatedly needed to say "this literal difference
// doesn't matter" (a volatile React useId(), Base-UI's non-deterministic
// hydration id) — but doing that by ad-hoc string-matching inline, un-tracked,
// is exactly how a normalization rule quietly turns into gate-gaming: nobody
// can audit what's being ignored or why, and a rule can silently start
// swallowing REAL defects as the codebase changes shape around it.
//
// A Rule is: (kind, test(value, context) -> boolean, reason). Every value a
// tier is about to treat as a "diff" is first offered to the registry; if a
// rule claims it, the value is excluded from the pass/fail verdict AND
// recorded in `suppressed` with which rule claimed it and why — visible in
// every report, forever auditable, never invisible.

export class RuleRegistry {
  constructor() {
    /** @type {Array<{kind:string, test:Function, reason:string}>} */
    this.rules = [];
  }

  /**
   * Register a normalization rule.
   * @param {string} kind     a label for what class of value this rule targets
   *   (e.g. "volatile-id", "framework-internal-attr")
   * @param {(value:any, context:Object) => boolean} test
   * @param {string} reason   human-readable justification, shown in reports
   */
  add(kind, test, reason) {
    this.rules.push({ kind, test, reason });
    return this;
  }

  /**
   * Check a candidate diff value against every registered rule.
   * @returns {{suppressed:boolean, rule:(Object|null)}}
   */
  check(value, context = {}) {
    for (const rule of this.rules) {
      if (rule.test(value, context)) return { suppressed: true, rule };
    }
    return { suppressed: false, rule: null };
  }

  /**
   * Filter an array of raw deltas, splitting into kept (real) vs suppressed
   * (with the exact rule + reason attached — never dropped silently).
   * @param {Array} deltas   objects with at least one value to test (caller
   *   supplies `valueOf(delta)` to extract it)
   * @param {(delta:Object) => any} valueOf
   * @returns {{kept:Array, suppressed:Array<{delta:Object, kind:string, reason:string}>}}
   */
  partition(deltas, valueOf) {
    const kept = [];
    const suppressed = [];
    for (const d of deltas) {
      const { suppressed: isSuppressed, rule } = this.check(valueOf(d), d);
      if (isSuppressed) suppressed.push({ delta: d, kind: rule.kind, reason: rule.reason });
      else kept.push(d);
    }
    return { kept, suppressed };
  }
}

// --- Built-in rules, ported from this project's hand-derived, field-proven logic ---

/**
 * A framework's non-deterministic per-render id, from any of the four
 * generators observed in this project. All are minted fresh per render and can
 * never match a counterpart tree's literal id string; only reference SHAPE
 * (Tier R) is a fair signal. Each may carry a compiler-appended structural
 * suffix (`-legend`, `-label`, `-item-0`, `-hidden-input`):
 *   - React / Base-UI useId(): `_r_<base36>_` (optionally `base-ui-` prefixed).
 *   - Svelte 5 $props.id():   `c<digits>`  (e.g. c1).
 *   - Vue useId():            `v-<digits>` (e.g. v-0).
 *   - Solid createUniqueId(): `cl-<digits>` (e.g. cl-0).
 */
export const isVolatileReactId = (v) => typeof v === 'string'
  && (/^(base-ui-)?_r_[0-9a-z]+_(-[a-z0-9-]+)?$/.test(v) || /^(c|v-|cl-)[0-9]+(-[a-z0-9-]+)?$/.test(v));

/**
 * A compiler-emitted, architecturally-incomparable id under one of `prefixes`
 * (default `kumo-`). Two shapes both qualify, because both are minted by the
 * compiler and can NEVER match golden's non-deterministic Base-UI `useId()`
 * counterpart by literal string — only their reference SHAPE (Tier R) is a
 * fair signal:
 *   1. per-instance hash ids  — `kumo-<hex>[-suffix]`  (e.g. kumo-a1b2c3d4-checkbox-label)
 *   2. static structural ids   — `kumo-<slug>`          (e.g. kumo-dropdown-trigger, kumo-dropdown-menu)
 * A static slug is still 100% compiler-owned and never appears verbatim in the
 * golden tree; suppressing it from LITERAL comparison (never from Tier R) is
 * consistent with the volatile-id philosophy, not gate-gaming.
 */
export function makeCompilerIdMatcher(prefixes = ['kumo-']) {
  const alt = prefixes.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const pattern = new RegExp(`^(${alt})([0-9a-f]{6,}(-[a-z-]+)?|[a-z][a-z0-9-]*)$`);
  return (v) => typeof v === 'string' && pattern.test(v);
}

/**
 * Build the STANDARD registry this project needed: volatile framework ids and
 * compiler-instance ids are non-comparable literal strings by construction
 * (one is regenerated per render, the other is a compile-time hash) — only
 * their PRESENCE (see idgraph.js Tier R, which compares edge SHAPE, not the
 * literal value) is a fair signal. Any id-shaped value matching either pattern
 * is suppressed from LITERAL string comparison, with the reason recorded.
 * @param {{idPrefixes?:string[]}} [opts]
 */
export function standardRegistry(opts = {}) {
  const isCompilerId = makeCompilerIdMatcher(opts.idPrefixes);
  return new RuleRegistry()
    .add(
      'volatile-framework-id',
      (v) => isVolatileReactId(v),
      'React/Base-UI useId() mints a fresh non-deterministic id per render; ' +
      'literal comparison is architecturally impossible and not a real fidelity signal. ' +
      'Reference SHAPE (does something link to it) is checked separately by Tier R.',
    )
    .add(
      'compiler-instance-id',
      (v) => isCompilerId(v),
      'A compile-time deterministic per-instance hash id has no literal counterpart ' +
      'in a framework using non-deterministic ids; fabricating a matching string ' +
      'would be gaming the comparison, not fixing the UI.',
    );
}
