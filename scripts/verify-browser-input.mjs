import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {customerViewHtml} from './customer-view-page.mjs';

const pages = [
  fs.readFileSync(process.argv[2] || 'dist/index.html', 'utf8'),
  fs.readFileSync(process.argv[3] || 'dist/workspace.html', 'utf8'),
  customerViewHtml()
];
for (const html of pages) {
  const scripts = [...html.matchAll(/<script data-rafex-browser-input>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  assert.ok(scripts[0].index < html.indexOf('<body'));
  const window = new EventTarget();
  vm.runInNewContext(scripts[0][1], {window});
  function check(type, fields, prevented) {
    const event = Object.assign(new Event(type, {cancelable:true}), fields);
    let delivered = false;
    window.addEventListener(type, () => { delivered = true; }, {once:true});
    window.dispatchEvent(event);
    assert.equal(delivered, true);
    assert.equal(event.defaultPrevented, prevented, type);
  }
  check('contextmenu', {button:2}, true);
  check('keydown', {key:'F12'}, true);
  check('keydown', {code:'F12'}, true);
  check('keydown', {key:'q', ctrlKey:true}, false);
  check('keydown', {key:'Enter'}, false);
  check('pointerdown', {button:2}, false);
  check('wheel', {buttons:2}, false);
}
console.log('PASS login, workspace and customer input defaults and propagation');
