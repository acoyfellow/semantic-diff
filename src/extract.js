// Extraction ADDENDUM — visual-diff's walkExpression() already produces a
// normalized render; this module adds the fields Tier S (semantic.js) and
// Tier R (idgraph.js) need that visual-diff's own extractor has no reason to
// collect (`id`, `text`, `implicitLabelText`, `parentTag`). It does not
// replace visual-diff's extractor — it is a drop-in DECORATOR you run in the
// SAME page evaluation, so a caller gets one render object with both visual-
// diff's and semantic-diff's fields.

/**
 * The in-page DOM walk, extending visual-diff's walkExpression() shape.
 * Returns the SAME visual-diff render shape plus semantic-diff's extra
 * per-element fields on every entry in `elements`.
 *
 * @param {string} [mountSelector]
 */
export function semanticWalkExpression(mountSelector = '#mount') {
  return `(() => {
  const REFERENCE_ATTRS = ['for','aria-labelledby','aria-describedby','aria-controls','aria-owns'];
  const NAME_ATTRS = ['aria-label','aria-labelledby','aria-describedby','title','role',
    'aria-checked','aria-expanded','aria-selected','aria-pressed','aria-current',
    'aria-disabled','aria-hidden','aria-invalid','aria-required','aria-readonly','aria-busy'];
  function isContents(el){return getComputedStyle(el).display==='contents';}
  function flatChildren(el){
    const out=[];
    for(const c of Array.from(el.children)){
      if(c.nodeType===1 && isContents(c)) out.push(...flatChildren(c));
      else out.push(c);
    }
    return out;
  }
  function ownTextOf(el){
    let t = '';
    for (const node of el.childNodes) if (node.nodeType === 3) t += node.textContent;
    return t.trim() || null;
  }
  function attrsOf(el){
    const o={};
    for(const a of REFERENCE_ATTRS) if(el.hasAttribute && el.hasAttribute(a)) o[a]=el.getAttribute(a);
    for(const a of NAME_ATTRS) if(el.hasAttribute && el.hasAttribute(a)) o[a]=el.getAttribute(a);
    return o;
  }
  function roleOf(el){
    const r = el.getAttribute && el.getAttribute('role'); if (r) return r;
    const t = el.tagName.toLowerCase();
    if (t==='input'){const ty=(el.getAttribute('type')||'text').toLowerCase();return ty==='checkbox'?'checkbox':ty==='radio'?'radio':'textbox';}
    const IMP={button:'button',a:'link',label:'(label)',svg:'(graphic)',img:'img',select:'listbox',textarea:'textbox'};
    return IMP[t]||null;
  }
  const flatList = [];
  function walk(el, parentTag) {
    const kids = flatChildren(el);
    const node = {
      tag: el.tagName.toLowerCase(),
      role: roleOf(el),
      id: el.id || undefined,
      attrs: attrsOf(el),
      text: el.tagName.toLowerCase() === 'label' ? (el.textContent || '').trim() : ownTextOf(el),
      parentTag,
    };
    // A <label> wrapping a control: give the control node its implicit label
    // text directly (the accname "self-label" case), since the extractor
    // walks depth-first and the control needs this at diff-time, not via a
    // second DOM query.
    if (el.tagName.toLowerCase() === 'label') {
      for (const c of kids) c.__implicitLabelText = node.text;
    }
    if (el.__implicitLabelText) node.implicitLabelText = el.__implicitLabelText;
    flatList.push(node);
    for (const c of kids) walk(c, node.tag);
    return node;
  }
  const mount = document.querySelector(${JSON.stringify(mountSelector)}) || document.body;
  let root = mount && mount.firstElementChild;
  while (root && isContents(root)) { const fc = flatChildren(root); root = fc[0] || null; if (fc.length !== 1) break; }
  if (!root) return { error: 'no-root' };
  walk(root, null);
  return { elements: flatList };
})()`;
}
