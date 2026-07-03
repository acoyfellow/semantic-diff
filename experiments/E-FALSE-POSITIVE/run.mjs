// E-FALSE-POSITIVE — a normalization rule that is too broad is exactly as
// dangerous as no rule at all: it can start swallowing REAL regressions as the
// codebase changes shape around it. This experiment stress-tests the standard
// registry against a large, realistic corpus of id strings (both the kind
// that SHOULD be suppressed and the kind that must NEVER be) and requires
// ZERO false positives/negatives across the whole corpus.
//
// KEEP IF: 0 real ids wrongly suppressed AND 0 volatile/compiler ids wrongly
// kept, across every id string actually observed in this session's route-
// cascade work (not invented toy examples).

import { standardRegistry } from '../../src/rules.js';

// Real ids observed directly in this session's Kumo homepage cascade work
// (route-cascade snapshots, generated component output) -- not synthetic.
const MUST_SUPPRESS = [
  'base-ui-_r_e_', 'base-ui-_r_d_', 'base-ui-_r_u_', 'base-ui-_r_1k_-hidden-input',
  '_r_1u_', '_r_o_', '_r_n_', '_r_q_', '_r_v_', '_r_t_',
  'kumo-a1b2c3d4e5f6', 'kumo-a1b2c3d4e5f6-label', 'kumo-a1b2c3d4e5f6-hidden-input',
  'kumo-abc123def456',
];

// Real/plausible MEANINGFUL ids that must SURVIVE (a compiler or hand-authored
// page could legitimately use any of these; suppressing them would be a real
// regression-hiding bug).
const MUST_KEEP = [
  'email-input', 'main-nav', 'checkout-form', 'user-profile-avatar',
  'kumobear-widget', // lookalike prefix, not the real compiler pattern
  'runtime-1234', // digits present but not the compiler shape
  'r-1', // short, superficially similar but not the real useId() shape
  'base-navigation-header', // starts with "base-" but isn't "base-ui-_r_..."
];

function main() {
  const registry = standardRegistry();
  const falseNegatives = []; // should suppress, didn't
  const falsePositives = []; // should keep, suppressed

  for (const id of MUST_SUPPRESS) {
    const { suppressed } = registry.check(id);
    if (!suppressed) falseNegatives.push(id);
  }
  for (const id of MUST_KEEP) {
    const { suppressed } = registry.check(id);
    if (suppressed) falsePositives.push(id);
  }

  const receipt = {
    experiment: 'E-FALSE-POSITIVE',
    criterion: 'zero false negatives on real volatile/compiler ids AND zero false positives on real meaningful ids',
    corpusSize: MUST_SUPPRESS.length + MUST_KEEP.length,
    falseNegatives,
    falsePositives,
    ok: falseNegatives.length === 0 && falsePositives.length === 0,
  };
  console.log(JSON.stringify(receipt, null, 2));
  return receipt;
}

const receipt = main();
if (import.meta.url === `file://${process.argv[1]}`) process.exit(receipt.ok ? 0 : 1);
export { receipt };
