import {createHash} from 'node:crypto';

// Only stable, independent classic script tags. The parser still executes each
// script in its original position, including declarations used by later patches.
export function splitWorkspaceAssets(source) {
  const assets = new Map();
  const names = new Set();
  const markup = /<!--[\s\S]*?-->|<(script|template|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  const html = source.replace(markup, (tag, kind, attrs, body) => {
    if (kind !== 'script' || /\b(src|async|defer|type)\s*(?:=|$)/i.test(attrs)) return tag;
    const code = body.trimStart();
    const name = !attrs && code.startsWith('let appLanguage = localStorage.getItem(') ? 'editor'
      : !attrs && code.startsWith('/* site-localization-v202 */') ? 'languages'
      : attrs.includes('data-daily-motivation=') ? 'quotes'
      : attrs.trim() === 'data-rafex-top-plan-import' ? 'plan-import' : '';
    if (!name) return tag;
    if (names.has(name) || !body || /document\.currentScript/.test(body)) throw Error('Unexpected workspace asset '+name);
    names.add(name);
    const hash = createHash('sha256').update(body).digest('hex').slice(0,24);
    const path = '/runtime-assets/'+name+'-'+hash+'.js';
    assets.set(path, body);
    return '<script'+attrs+' src="'+path+'"></script>';
  });
  if (names.size !== 4) throw Error('Incomplete workspace assets: '+[...names].join(', '));
  // Guard against accidental attribute loss, reordering and inline source edits.
  let roundtrip=html;
  for (const [path, code] of assets) {
    roundtrip=roundtrip.replace(' src="'+path+'"></script>',()=>'>'+code+'</script>');
  }
  if (roundtrip!==source) throw Error('Workspace script order or content changed');
  return {html,assets};
}
