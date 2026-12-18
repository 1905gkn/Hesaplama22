import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const output = path.resolve(process.argv[2] || 'dist');
const workerFile = path.join(output, 'server/index.js');
const source = await fs.readFile(workerFile, 'utf8');
const entry = source.lastIndexOf('export default {');
if (entry < 0) throw Error('Generated worker entry is missing.');

// Static deployment files take precedence. Export any legacy fallback URLs
// that only existed inside the worker so older drawings can still load them.
const routes = [...source.slice(entry).matchAll(/\bpath\s*===\s*"\/(.*?)"/g)]
  .map(match => match[1].split(/[?#]/, 1)[0])
  .filter(route => route && route !== 'index.html' && !route.startsWith('api/'));
if (!routes.includes('manifest.webmanifest') || !routes.includes('b2b-ayak.glb')) {
  throw Error('Generated worker static routes are missing.');
}
for (const file of ['index.html', 'workspace.html']) {
  if (!(await fs.stat(path.join(output, file))).size) throw Error('Missing static page: ' + file);
}

const missing = [];
for (const route of new Set(routes)) {
  if (!/^[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)*$/i.test(route) || route.split('/').some(part => part === '.' || part === '..')) {
    throw Error('Unexpected static route: ' + route);
  }
  const file = path.join(output, route);
  const existing = await fs.stat(file).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (!existing) missing.push({ route, file });
  else if (!existing.isFile() || !existing.size) throw Error('Invalid static file: ' + route);
}

if (missing.length) {
  const { default: worker } = await import(pathToFileURL(workerFile).href);
  for (const { route, file } of missing) {
    const response = await worker.fetch(new Request('https://rafex.invalid/' + route), {});
    let bytes = Buffer.from(await response.arrayBuffer());
    if (!response.ok || !bytes.length) throw Error('Could not export static fallback: ' + route);
    // Calling worker.fetch directly returns the encoded body. A static file
    // does not inherit the worker's Content-Encoding response header.
    const encoding = response.headers.get('content-encoding')?.trim().toLowerCase();
    if (encoding === 'gzip') bytes = gunzipSync(bytes);
    else if (encoding && encoding !== 'identity') throw Error('Unsupported static encoding for ' + route + ': ' + encoding);
    if (!bytes.length) throw Error('Empty static fallback: ' + route);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, bytes);
  }
}

// Check the actual deliverables, including files already present in dist.
for (const part of ['ayak', 'travers', 'palet', 'reference']) {
  const route = 'mekik-front-' + part + '.glb';
  const bytes = await fs.readFile(path.join(output, route));
  if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'glTF' ||
      bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) {
    throw Error('Invalid Mekik GLB in static output: ' + route);
  }
}

const { size } = await fs.stat(workerFile);
const palletStop = path.join(output, 'b2b-palet-dayama-tek.glb');
const canonicalPalletStop = path.join(output, 'accessories/b2b-palet-dayama.glb');
const [rootPalletStop, accessoryPalletStop] = await Promise.all([
  fs.readFile(palletStop), fs.readFile(canonicalPalletStop)
]);
if (!rootPalletStop.equals(accessoryPalletStop)) throw Error('The pallet-stop alias no longer matches its canonical file.');
await fs.unlink(palletStop);
await fs.unlink(workerFile);
console.log(`Vercel: excluded ${size} bytes of legacy worker, exported ${missing.length} static fallback URLs, and removed ${rootPalletStop.length} duplicate asset bytes.`);
