import fs from 'node:fs';
import {createHash} from 'node:crypto';
const appPath = 'dist/index.html';
const source = fs.readFileSync(appPath,'utf8');
const boot = 'async function boot() {\n        const b = await req("/api/bootstrap");';
const logout = 'await req("/api/logout", { method: "POST", body: "{}" });\n        location.reload();';
if (!source.includes(boot) || !source.includes(logout)) throw Error('Missing workspace auth anchors');
let workspace = source.replace(boot,`async function boot() {
        try {
          const response = await fetch("/api/me", { cache: "no-store" });
          if (response.status === 401) {
            const login = new URL(location.href);
            login.pathname = "/";
            login.searchParams.set("giris", "1");
            location.replace(login.pathname + login.search + login.hash);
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
fs.writeFileSync('dist/workspace.html',workspace);
fs.writeFileSync(appPath,login);
