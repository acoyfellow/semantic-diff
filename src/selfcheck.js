// Self-check — SSR vs hydrated, and warm-navigation stability.
//
// Twice in the session this tool formalizes, a framework's own
// `renderToStaticMarkup` (or equivalent SSR snapshot) disagreed with its real,
// post-hydration, live-browser DOM — and trusting the SSR snapshot as ground
// truth produced a wrong verdict about a CROSS-framework comparison. The fix
// was always "go look at the live hydrated DOM instead", but that lesson was
// re-learned by hand each time.
//
// This module makes that check a REUSABLE, RUNNABLE gate: given two renders of
// the SAME framework (one from an SSR string, one from the live post-hydration
// DOM), diff them with the SAME semantic/structure tiers used cross-framework.
// A non-empty diff here means "do not trust this framework's SSR output as an
// oracle for anything" BEFORE you even start comparing it to another
// framework — a real, fail-closed precondition check.

import { diffStructure } from '@acoyfellow/visual-diff';
import { diffSemantic } from './semantic.js';
import { diffReferenceGraph } from './idgraph.js';

/**
 * @param {{ssr:Object, hydrated:Object}} pair  two renders of the SAME
 *   component/page/framework: one captured from SSR/static markup, one from
 *   the live post-hydration DOM.
 * @returns {{pass:boolean, structure:Object, semantic:Object, reference:Object,
 *   verdict:'trustworthy-ssr'|'ssr-diverges-from-hydration'}}
 */
export function selfCheckHydration(pair) {
  const structure = diffStructure(pair.ssr, pair.hydrated);
  const semantic = diffSemantic(pair.ssr, pair.hydrated);
  // The exact defect class this check formalizes (React/Base-UI useId()
  // attributes committed to the DOM only AFTER the SSR snapshot is taken) is
  // an id-REFERENCE gap, not necessarily a resolved-name gap -- include Tier
  // R so a linkage that appears only post-hydration is caught here, before it
  // is ever trusted as ground truth for a cross-framework comparison.
  const reference = diffReferenceGraph(pair.ssr.elements || [], pair.hydrated.elements || []);
  const pass = structure.pass && semantic.pass && reference.pass;
  return {
    pass,
    structure,
    semantic,
    reference,
    verdict: pass ? 'trustworthy-ssr' : 'ssr-diverges-from-hydration',
  };
}
