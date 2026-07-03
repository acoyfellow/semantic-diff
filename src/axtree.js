// Tier X — real browser ACCESSIBILITY TREE (CDP Accessibility.getFullAXTree).
//
// axname.js computes a SIMPLIFIED accname subset from the DOM shape alone —
// good enough to be pure, fast, and unit-testable without a browser. But the
// real accessible-name/role/state computation is a browser-engine-owned
// algorithm with edge cases (implicit ARIA roles, presentational children,
// aria-owns reparenting) that a hand-rolled walk will never fully match.
//
// This tier calls the SAME pinned-Chromium CDP session visual-diff already
// uses and asks the browser engine itself what the accessibility tree is —
// the actual ground truth a real screen reader consumes. It is optional/lazy
// (only invoked when a `send()` CDP handle is supplied) so the pure tiers
// never require a browser.

/**
 * Pull the full accessibility tree for the current page via CDP.
 * @param {{send:Function}} browser  an open CDP session (from visual-diff's openBrowser())
 * @returns {Promise<Array<{nodeId:string, role:string, name:string,
 *   description:string, value:string, properties:Array<{name:string,value:Object}>}>>}
 */
export async function getAXTree(browser) {
  const res = await browser.send('Accessibility.enable', {});
  const tree = await browser.send('Accessibility.getFullAXTree', {});
  return (tree.nodes || []).map((n) => ({
    nodeId: n.nodeId,
    ignored: !!n.ignored,
    role: n.role?.value ?? null,
    name: n.name?.value ?? null,
    description: n.description?.value ?? null,
    value: n.value?.value ?? null,
    properties: (n.properties || []).map((p) => ({ name: p.name, value: p.value?.value })),
  }));
}

/** Project an AX node list down to the signal semantic.js/axname.js compare against. */
export function axSignature(axNodes) {
  return axNodes
    .filter((n) => !n.ignored)
    .map((n) => ({
      role: n.role,
      name: n.name,
      description: n.description,
      state: Object.fromEntries((n.properties || []).map((p) => [p.name, p.value])),
    }));
}

/**
 * Diff two browser-computed accessibility trees by (role, name-presence,
 * description-presence, state) multiset — the ground-truth counterpart to
 * Tier S's DOM-shape-only approximation.
 * @param {Array} axA @param {Array} axB
 */
export function diffAXTree(axA, axB) {
  const key = (n) => `${n.role}|${n.name ?? ''}|${JSON.stringify(n.state)}`;
  const countOf = (list) => {
    const m = new Map();
    for (const n of list) m.set(key(n), (m.get(key(n)) || 0) + 1);
    return m;
  };
  const a = countOf(axSignature(axA));
  const b = countOf(axSignature(axB));
  const missing = [];
  const extra = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const d = (a.get(k) || 0) - (b.get(k) || 0);
    if (d > 0) missing.push({ signature: k, count: d });
    else if (d < 0) extra.push({ signature: k, count: -d });
  }
  return { pass: missing.length === 0 && extra.length === 0, missing, extra };
}
