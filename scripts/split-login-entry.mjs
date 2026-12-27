import {ensureOutputConsistency} from './output-consistency.mjs';
import fs from 'node:fs';
import {optimizeWorkspace} from './workspace-performance.mjs';
import {createHash} from 'node:crypto';
import {splitWorkspaceAssets} from './workspace-assets.mjs';
import {withBrowserInput} from './browser-input.mjs';
const appPath = 'dist/index.html';
const source = fs.readFileSync(appPath,'utf8');
const boot = 'async function boot() {\n        const b = await req("/api/bootstrap");';
const logout = 'await req("/api/logout", { method: "POST", body: "{}" });\n        location.reload();';
if (!source.includes(boot) || !source.includes(logout)) throw Error('Missing workspace auth anchors');
let workspace = source.replace(boot,`async function boot() {
        try {
          const response = await fetch("/api/me", { cache: "no-store" });
          if (response.status === 401) {
            location.replace("/" + location.search + location.hash);
            return;
          }
          if (response.ok) {
            const session = await response.json();
            if (session.user) {
              if (location.pathname === "/workspace.html") {
                history.replaceState(history.state, "", "/" + location.search + location.hash);
              }
              enter(session.user);
              return;
            }
          }
        } catch {}
        const b = await req("/api/bootstrap");`).replace(logout,`await req("/api/logout", { method: "POST", body: "{}" });
        location.replace("/");`);
const login = fs.readFileSync(new URL('../client/login.html',import.meta.url),'utf8');
// Keep execution order: later drawing code uses the traverse catalogue synchronously.
workspace = workspace.replace(/<script data-rafex-travers-table>([\s\S]+?)<\/script>/,
  (_tag, script) => {
    const hash = createHash('sha256').update(script).digest('hex').slice(0, 24);
    const asset = '/runtime-assets/traverse-' + hash + '.js';
    fs.mkdirSync('dist/runtime-assets', {recursive:true});
    fs.writeFileSync('dist' + asset, script);
    return '<script data-rafex-travers-table src="' + asset + '"></script>';
  });
const crmDemoJs = fs.readFileSync(new URL('../client/crm-work-home.js',import.meta.url),'utf8');
const crmDemoCss = fs.readFileSync(new URL('../client/crm-work-home.css',import.meta.url),'utf8');
const bodyEnd = workspace.lastIndexOf('</body>');
if (bodyEnd < 0) throw Error('Missing workspace body');
workspace = workspace.slice(0,bodyEnd) + '<style data-crm-work-demo>' + crmDemoCss +
  '</style><script type="module" data-crm-work-demo>' + crmDemoJs + '</script>' + workspace.slice(bodyEnd);
// This footer stylesheet was injected by multiple report builds. Keep its
// last identical occurrence so its precedence relative to other rules stays.
const markup = /<!--[\s\S]*?-->|<(script|template|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
const footerStyles = [...workspace.matchAll(markup)].filter(match =>
  match[1] === 'style' && !match[2] && match[3].trimStart().startsWith(
    '.m2-corporate-final{min-height:0;flex:1}.m2-corporate-copy:has(.rafex-drawing-note-footer)'
  )
);
const lastFooterByRule = new Map(footerStyles.map(match => [match[3], match.index]));
for (const match of footerStyles.reverse()) {
  if (match.index === lastFooterByRule.get(match[3])) continue;
  workspace = workspace.slice(0, match.index) + workspace.slice(match.index + match[0].length);
}
const {html,assets}=splitWorkspaceAssets(ensureOutputConsistency(optimizeWorkspace(workspace)));
for(const [path,script] of assets)fs.writeFileSync('dist'+path,script);
fs.writeFileSync('dist/workspace.html',withBrowserInput(html));
fs.writeFileSync(appPath,withBrowserInput(login));
