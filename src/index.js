// semantic-diff — a framework-agnostic 4th-tier accessibility/semantic cascade,
// built to extend @acoyfellow/visual-diff (the 3-tier structure/style/pixel
// cascade) without ever touching its pure tiers.
//
// Compare any two rendered DOM trees and get a fail-closed "means the same
// thing" verdict from two additional independent tiers on top of visual-diff's
// A/B/C:
//   S = accessible name / description / state (does this control PRESENT the
//       same information to assistive technology?)
//   R = id-reference graph SHAPE (does a label link to its control at all,
//       regardless of the literal, framework-generated id string?)
//
// See README.md for the methodology.

// Tier S
export { diffSemantic } from './semantic.js';
export { accessibleName, accessibleDescription, accessibleState, STATE_ATTRS } from './axname.js';
// Tier R
export { diffReferenceGraph, buildReferenceGraph, REFERENCE_ATTRS } from './idgraph.js';
// Leverage-ranked structural diff (which fix collapses the most noise)
export { editScript, rankByLeverage } from './leverage.js';
// SSR-vs-hydration self-check
export { selfCheckHydration } from './selfcheck.js';
// Normalization-rule registry (every suppression logged, never silent)
export { RuleRegistry, standardRegistry, isVolatileReactId, makeCompilerIdMatcher } from './rules.js';
// Real browser accessibility tree (CDP; optional/lazy)
export { getAXTree, axSignature, diffAXTree } from './axtree.js';
// Cascade + sanity anchors (extends visual-diff's A∧B∧C with S∧R)
export { semanticCascade, semanticSanityCheck } from './cascade.js';
// Extraction addendum (id/text/implicitLabelText on top of visual-diff's walk)
export { semanticWalkExpression } from './extract.js';
// Reporting
export { renderSemanticReport } from './report.js';

// Re-export visual-diff's own primitives so a caller can depend on ONE package
// for the full 5-tier verdict without also importing visual-diff directly.
export {
  diffStructure, multisetDiff,
  diffStyle, alignLCS, numClose, STYLE_PROPS, SIGNIFICANT,
  diffPixels, contentBBox, PIXEL_FLAG_PCT,
  cascade, sanityCheck,
  openBrowser, loadAndExtract, page, walkExpression,
  resolveChromium,
  renderReport,
} from '@acoyfellow/visual-diff';
