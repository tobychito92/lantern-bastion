const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const exported = { exports: {} };
new Function('module', 'exports', 'require', buildSync({
  stdin: { contents: "export { STAGES } from './src/config'; export { getApproachPreview } from './src/waveRoutes';", resolveDir: process.cwd() },
  bundle: true, platform: 'node', write: false,
}).outputFiles[0].text)(exported, exported.exports, require);
const { STAGES, getApproachPreview } = exported.exports;

test('upcoming markers match actual scheduled lanes and enemy types in all 61 waves', () => {
  for (const [stageId, stage] of Object.entries(STAGES)) {
    const seen = new Set();
    for (const [index, wave] of stage.waves.entries()) {
      const expected = [...new Set(wave.groups.filter(g => g.count > 0).map(g => g.lane ?? 0))].sort();
      const lanes = getApproachPreview(stage.waves, index);
      assert.deepEqual(lanes.map(route => route.lane), expected, stageId);
      for (const route of lanes) {
        const groups = wave.groups.filter(g => (g.lane ?? 0) === route.lane && g.count > 0);
        assert.equal(route.firstUse, !seen.has(route.lane));
        assert.equal(route.gliders, groups.some(g => g.role === 'glider'));
        assert.equal(route.ground, groups.some(g => g.role !== 'glider'));
        seen.add(route.lane);
      }
    }
    assert.deepEqual(getApproachPreview(stage.waves, stage.waves.length), []);
  }
});

test('Red Plum Pass opens its West lane at wave three and Cloud Temple distinguishes gliders', () => {
  const lanes = index => getApproachPreview(STAGES.plum_pass.waves, index);
  assert.deepEqual(lanes(1).map(route => route.lane), [0]);
  assert.deepEqual(lanes(2).map(({lane, firstUse}) => [lane, firstUse]), [[0, false], [1, true]]);
  const airOnly = getApproachPreview(STAGES.cloud_temple.waves, 1).find(route => route.lane === 0);
  assert.equal(airOnly.gliders, true);
  assert.equal(airOnly.ground, false);
});
