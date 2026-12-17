/* upright-paint-v276 */
(() => {
  const scope = '#m2LayoutSvg,.rafex-drag-scene-v248,#m2ReportFloor,#m2A4PrintSheet,#m2A4PrintArea,#m2CorporatePreview,#m2CorporatePrint,#m2CorporatePrintArea';
  const upright = '.m2-b2b-plan-upright';
  const styles = new Map(['#00679d','#aeb8bd'].map(color => [color, Object.entries({
    fill: color, stroke: color, 'stroke-width': '0.8px', 'stroke-opacity': '1', 'fill-opacity': '1',
    opacity: '1', 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'miter',
    transform: 'none', filter: 'none', 'shape-rendering': 'geometricPrecision'
  })]));
  function paintOne(node) {
    const blue = node.classList.contains('rafex-ral5010-upright') || /5010/.test(node.getAttribute('data-upright-finish') || '');
    for (const [key, value] of styles.get(blue ? '#00679d' : '#aeb8bd')) {
      if (node.style.getPropertyValue(key) !== value || node.style.getPropertyPriority(key) !== 'important') node.style.setProperty(key, value, 'important');
    }
  }
  function collect(root, nodes) {
    if (root.matches?.(upright)) nodes.add(root);
    root.querySelectorAll(upright).forEach(node => nodes.add(node));
  }
  function paint(root = document) {
    const nodes = new Set();
    collect(root, nodes);
    for (const node of nodes) if (node.closest(scope)) paintOne(node);
  }
  // Selection outlines and measure labels contain no uprights. Never repaint the
  // whole floor on these changes. Keep synchronous full paint for print/export.
  let frame = 0;
  const pending = new Set();
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') {
        if (record.target.matches(upright)) pending.add(record.target);
      } else {
        for (const node of record.addedNodes) if (node.nodeType === 1) collect(node, pending);
      }
    }
    if (pending.size && !frame) frame = requestAnimationFrame(() => {
      frame = 0;
      for (const node of pending) if (node.isConnected && node.closest(scope)) paintOne(node);
      pending.clear();
    });
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-upright-finish'] });
  window.addEventListener('beforeprint', () => paint());
  window.rafexPaintUprights = paint;
  paint();
})();
