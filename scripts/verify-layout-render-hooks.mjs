import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const portal = readFileSync(new URL('../portal.html', import.meta.url), 'utf8');
const hooks = portal.match(/const m2LayoutRenderTails = new WeakMap\(\);[\s\S]*?(?=function m2RenderLayout\()/)?.[0];
assert.ok(hooks);

const [append, inspect] = runInNewContext(`${hooks}\n[m2AppendLayoutRenderHook, run => m2LayoutRenderTails.get(run)]`);
const order = [];
const receiver = {
  render(label) {
    assert.equal(this, receiver);
    order.push(label);
    return 42;
  },
};
const first = append(receiver.render, () => order.push('first'));
const second = append(first, () => order.push('second'));
assert.equal(inspect(second).render, receiver.render);
assert.equal(second.call(receiver, 'render'), 42);
assert.deepEqual(order.splice(0), ['render', 'first', 'second']);
first.call(receiver, 'render');
assert.deepEqual(order.splice(0), ['render', 'first']);

function guarded(...args) {
  order.push('before guard');
  const result = second.apply(this, args);
  order.push('after guard');
  return result;
}
const guardedWithHook = append(guarded, () => order.push('last'));
guardedWithHook.call(receiver, 'render');
assert.deepEqual(order.splice(0), ['before guard', 'render', 'first', 'second', 'after guard', 'last']);

function fail() { throw new Error('renderer failed'); }
assert.throws(append(fail, () => assert.fail('hook ran after failed render')), /renderer failed/);
const brokenHook = append(receiver.render, () => { throw new Error('hook failed'); });
assert.throws(() => append(brokenHook, () => assert.fail('hook ran after failed hook')).call(receiver, 'render'), /hook failed/);
console.log('PASS: layout render hook ordering, reference isolation, wrapper boundaries and errors');
