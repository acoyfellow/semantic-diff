// Accessible-name / accessible-description computation — pure, DOM-shape input.
//
// This is a SIMPLIFIED but real subset of the W3C accname algorithm
// (https://www.w3.org/TR/accname-1.2/), applied to the precedence order that
// actually matters for the defects this tool exists to catch:
//
//   1. aria-labelledby   (space-separated id refs, resolved + concatenated)
//   2. aria-label
//   3. native <label>    (for= or wrapping) — the "self-label" case
//   4. element text content (buttons, links)
//   5. title attribute   (last resort; many teams misuse this as if it were a
//      first-class label — accname correctly ranks it last, and that
//      misranking IS a real defect class this tool should be able to name)
//
// Input contract: a plain node object as produced by extract.js's walk —
// { id, tag, attrs: {...}, text, labelRefs: string[] (ids this label targets) }
// plus a `byId` lookup map built once per tree. No live DOM required — this
// keeps the algorithm unit-testable without a browser.

/** Resolve a space-separated id-ref list against a byId map, concatenated. */
function resolveIdRefs(value, byId) {
  if (!value) return null;
  const parts = String(value).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return null;
  const texts = parts.map((id) => byId.get(id)?.text?.trim()).filter(Boolean);
  return texts.length ? texts.join(' ') : null;
}

/**
 * Compute an element's accessible name and the SOURCE that produced it (the
 * source is itself diagnostic: two trees can have the same literal name from
 * different sources, which is a real semantic difference worth flagging).
 *
 * @param {{attrs?:Object, text?:string, tag?:string}} node
 * @param {Map<string,Object>} byId
 * @returns {{name:(string|null), source:(string|null)}}
 */
export function accessibleName(node, byId) {
  const attrs = node.attrs || {};
  const byLabelledby = resolveIdRefs(attrs['aria-labelledby'], byId);
  if (byLabelledby) return { name: byLabelledby, source: 'aria-labelledby' };

  if (attrs['aria-label']) return { name: attrs['aria-label'], source: 'aria-label' };

  // Self-label: a <label for=this.id> elsewhere in the tree, OR this element
  // is itself a <label> wrapping the control (handled by the extractor
  // attaching `implicitLabelText` when it walks a <label>'s text content).
  if (node.implicitLabelText) return { name: node.implicitLabelText, source: 'native-label' };

  if (node.tag && ['button', 'a'].includes(node.tag) && node.text) {
    return { name: node.text.trim(), source: 'text-content' };
  }

  if (attrs.title) return { name: attrs.title, source: 'title-attribute' };

  return { name: null, source: null };
}

/** Accessible description: aria-describedby only (accname's description algorithm). */
export function accessibleDescription(node, byId) {
  const attrs = node.attrs || {};
  const byDescribedby = resolveIdRefs(attrs['aria-describedby'], byId);
  if (byDescribedby) return { description: byDescribedby, source: 'aria-describedby' };
  return { description: null, source: null };
}

/**
 * ARIA/native STATE relevant to a11y (not styling, not layout) — the exact
 * class of attribute this project's session repeatedly found silently dropped
 * (aria-expanded on a Dialog/DropdownMenu trigger, aria-checked on a Checkbox).
 */
export const STATE_ATTRS = [
  'aria-checked', 'aria-expanded', 'aria-selected', 'aria-pressed',
  'aria-current', 'aria-disabled', 'aria-hidden', 'aria-invalid',
  'aria-required', 'aria-readonly', 'aria-busy',
];

export function accessibleState(node) {
  const attrs = node.attrs || {};
  const state = {};
  for (const key of STATE_ATTRS) {
    if (attrs[key] !== undefined) state[key] = attrs[key];
  }
  return state;
}
