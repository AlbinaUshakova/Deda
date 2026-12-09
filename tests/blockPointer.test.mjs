import test from 'node:test';
import assert from 'node:assert/strict';
import { blockPointerAnchor } from '../lib/blockPointer.ts';

test('a touch lift keeps the figure above the finger and places it in the previewed cells', () => {
  assert.deepEqual(blockPointerAnchor(140,330,20,100,40,2,2,70), {row:3,col:2});
});
test('mouse placement uses the same board anchor without a touch lift', () => {
  assert.deepEqual(blockPointerAnchor(140,260,20,100,40,2,2), {row:3,col:2});
});
test('a tall figure is anchored by its full footprint at fractional cell sizes', () => {
  assert.deepEqual(blockPointerAnchor(85,250,20,100,32.5,2,4,20), {row:2,col:1});
});
