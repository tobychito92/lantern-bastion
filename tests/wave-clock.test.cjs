const test = require('node:test');
const assert = require('node:assert/strict');
const { WaveClock, FIRST_WAVE_SECONDS, INTERMISSION_SECONDS } = require('../src/waveClock.ts');

test('first preparation expires once, never before its full 14 seconds', () => {
  const clock = new WaveClock();
  clock.prepare(FIRST_WAVE_SECONDS);
  assert.equal(clock.advance(13), false);
  assert.equal(clock.remaining, 1);
  assert.equal(clock.advance(1), true);
  assert.equal(clock.advance(1), false);
});

test('intermission lasts nine seconds and a restart drops the old countdown', () => {
  const clock = new WaveClock();
  clock.prepare(INTERMISSION_SECONDS);
  assert.equal(clock.duration, 9);
  assert.equal(clock.advance(8.5), false);
  clock.clear();
  assert.equal(clock.advance(20), false);
  assert.equal(clock.remaining, 0);
  clock.prepare(INTERMISSION_SECONDS);
  assert.equal(clock.advance(10), true);
});

test('zero, negative and non-finite input cannot change the countdown', () => {
  const clock = new WaveClock();
  clock.prepare(5);
  for (const value of [0, -1, NaN, Infinity]) assert.equal(clock.advance(value), false);
  assert.equal(clock.remaining, 5);
});
