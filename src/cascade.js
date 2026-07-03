// The extended cascade: visual-diff's A∧B∧C plus two new fail-closed AND terms.
//
//   S = accessible name/description/state  (semantic.js)
//   R = id-reference graph SHAPE            (idgraph.js)
//
// PASS = A AND B AND C AND S AND R. Exactly visual-diff's own invariant
// ("a new tier joins the cascade as another AND term, never a soft signal")
// applied one level up. Callers who only want the visual verdict can still
// import visual-diff's `cascade()` directly — this module is additive, never
// a replacement, and never mutates visual-diff's own tiers.

import { cascade as visualCascade, sanityCheck as visualSanityCheck } from '@acoyfellow/visual-diff';
import { diffSemantic } from './semantic.js';
import { diffReferenceGraph } from './idgraph.js';

/**
 * Run the full 5-tier cascade: visual-diff's A/B/C plus semantic S and
 * reference-graph R.
 *
 * @param {Object} baseline   normalized render (visual-diff shape + elements
 *   carrying `id`/`text`/`implicitLabelText` for the semantic tiers)
 * @param {Object} candidate
 * @param {{baselinePng?, candidatePng?, style?, pixels?}} [opts]
 * @returns {{pass:boolean, A,B,C,S,R, tiers:{A,B,C,S,R}}}
 */
export function semanticCascade(baseline, candidate, opts = {}) {
  const visual = visualCascade(baseline, candidate, opts);
  const S = diffSemantic(baseline, candidate);
  const R = diffReferenceGraph(baseline.elements || [], candidate.elements || []);

  const pass = visual.pass && S.pass && R.pass;

  return {
    pass,
    A: visual.A, B: visual.B, C: visual.C, S, R,
    tiers: { ...visual.tiers, S: S.pass, R: R.pass },
  };
}

/**
 * The sanity-anchor pattern (visual-diff's own invariant), extended to the
 * 5-tier verdict. A capability that cannot pass a KNOWN-identical pair and
 * flag a KNOWN-broken pair is not trusted — enforced here exactly as
 * visual-diff enforces it for A/B/C.
 *
 * @param {Array<{name:string, expect:('pass'|'broken'), baseline, candidate,
 *   baselinePng?, candidatePng?}>} anchors
 * @param {Object} [opts]
 * @returns {{ok:boolean, results:Array, violations:Array<string>}}
 */
export function semanticSanityCheck(anchors, opts = {}) {
  const results = [];
  const violations = [];
  for (const a of anchors) {
    const r = semanticCascade(a.baseline, a.candidate, {
      ...opts,
      baselinePng: a.baselinePng,
      candidatePng: a.candidatePng,
    });
    const verdict = r.pass ? 'pass' : 'broken';
    const held = verdict === a.expect;
    if (!held) violations.push(`anchor "${a.name}" expected ${a.expect} but cascade said ${verdict}`);
    results.push({ name: a.name, expect: a.expect, verdict, held, cascade: r });
  }
  return { ok: violations.length === 0, results, violations };
}

export { visualSanityCheck };
