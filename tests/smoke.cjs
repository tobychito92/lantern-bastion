const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const url = process.env.LANTERN_URL || 'http://127.0.0.1:8918/';
const out = 'test-output';

fs.mkdirSync(out, { recursive: true });

async function main() {
  const server = process.env.LANTERN_URL ? null : spawn('python3', ['-m', 'http.server', '8918', '--bind', '127.0.0.1'], { stdio: 'ignore' });
  let browser;
  try {
    const custom = process.env.LANTERN_CHROMIUM_HELPER && require(process.env.LANTERN_CHROMIUM_HELPER);
    const launch = async () => chromium.launch({
      headless: true,
      executablePath: custom ? await custom.executablePath() : process.env.LANTERN_CHROMIUM,
      args: [...(custom ? custom.args : []), '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    browser = await launch();
    const observedErrors = [];
    async function open(options) {
      const page = await browser.newPage(options);
      page.on('pageerror', err => observedErrors.push(err.message));
      page.on('response', res => { if (res.status() >= 400) observedErrors.push(res.status() + ' ' + res.url()); });
      await page.goto(url);
      await page.waitForFunction(() => window.game?.state.screen === 'title', null, {timeout:60_000});
      await page.evaluate(()=>document.querySelectorAll('#title-stage-grid img').forEach(x=>x.loading='eager'));
      await page.waitForFunction(() => [...document.querySelectorAll('#title-stage-grid img')].length === 10 &&
        [...document.querySelectorAll('#title-stage-grid img')].every(img => img.complete && img.naturalWidth > 0));
      return page;
    }
    async function preview(page, stage) {
      await page.locator('#title-stage-grid [data-stage-id="'+stage+'"]').click();
      await page.locator('#btn-start-game').click();
      await page.waitForFunction(() => window.game.state.screen === 'preview');
      assert.equal(await page.evaluate(() => window.game.state.stageId), stage);
      assert.equal(await page.evaluate(() => window.game.state.enemiesAlive), 0);
      assert.equal(await page.locator('#ui-layer').isVisible(), false);
      assert.equal(await page.locator('#battle-preview').isVisible(), true);
    }
    if (!process.env.LANTERN_MOBILE_ONLY) {
      const desktop = await open({viewport:{width:1440,height:900}, reducedMotion:'reduce'});
      await desktop.screenshot({path:out+'/01-menu.png'});
      for (const stage of ['snow_bastion','mirror_lake','plum_pass']) {
        await preview(desktop, stage);
        if (stage !== 'plum_pass') await desktop.locator('#btn-preview-back').click();
      }
      const state = () => desktop.evaluate(() => ({...window.game.state}));
      await desktop.evaluate(() => window.game.sim(30));
      assert.equal((await state()).screen, 'preview');
      assert.equal((await state()).waveActive, false);
      assert.equal((await state()).prepRemaining, 0);
      await desktop.screenshot({path:out+'/02-preview.png'});
      await desktop.locator('#btn-deploy').click();
      assert.ok((await state()).prepRemaining > 12);
      await desktop.locator('#btn-low-fx').click();
      await desktop.locator('#btn-pause').click();
      const paused = (await state()).prepRemaining;
      await desktop.evaluate(() => window.game.sim(16));
      assert.equal((await state()).prepRemaining,paused);
      await desktop.evaluate(() => window.game.selectSocket(0));
      await desktop.locator('.tower-card').filter({hasText:'穿雲箭樓'}).click();
      assert.equal((await state()).gold,140);
      assert.equal((await state()).towersBuilt,1);
      await desktop.evaluate(() => {
        window.game.buildTower(1,'arrow');
        window.game.buildTower(2,'arrow');
        window.game.selectSocket(null);
      });
      assert.equal((await state()).towersBuilt,3);
      await desktop.locator('#btn-pause').click();
      await desktop.locator('#btn-guide').click();
      const modal = (await state()).prepRemaining;
      await desktop.evaluate(() => window.game.sim(16));
      assert.equal((await state()).prepRemaining,modal);
      await desktop.locator('#btn-close-guide').click();
      await desktop.locator('#btn-speed').click();
      await desktop.screenshot({path:out+'/03-prep.png'});
      const speedBefore = (await state()).prepRemaining;
      await desktop.evaluate(() => window.game.sim(1));
      assert.ok(speedBefore - (await state()).prepRemaining < 2.25);
      await desktop.waitForFunction(() => window.game.state.waveActive && window.game.state.enemiesAlive > 0, null, {timeout:35_000});
      assert.equal((await state()).wave,1);
      for (let i = 0; i < 25 && (await state()).waveActive; i++) await desktop.evaluate(() => window.game.sim(1));
      assert.equal((await state()).waveActive,false);
      assert.equal((await state()).kills,9);
      assert.equal((await state()).lives,20);
      assert.ok((await state()).prepRemaining > 7);
      assert.match(await desktop.locator('#wave-status-copy').textContent(), /下波/);
      await desktop.evaluate(() => window.game.sim(10));
      assert.equal((await state()).waveActive,true);
      assert.equal((await state()).wave,2);
      await desktop.locator('#btn-stage-select').click();
      await desktop.locator('#modal-stage-grid [data-stage-id="mirror_lake"]').click();
      assert.equal((await state()).screen,'preview');
      assert.equal((await state()).towersBuilt,0);
      assert.equal((await state()).prepRemaining,0);
      console.log('PASS desktop: 3 previews, 2 auto waves, 9 kills, full gate, pause, 2× and stage reset');
      await browser.close();
      browser = await launch();
    }

    const mobile = await open({...devices['iPhone 13'], reducedMotion:'reduce', deviceScaleFactor:1.25});
    await mobile.screenshot({path:out+'/04-mobile-menu.png'});
    await preview(mobile, 'mirror_lake');
    await mobile.screenshot({path:out+'/05-mobile-preview.png'});
    await mobile.locator('#btn-deploy').tap();
    await mobile.locator('#btn-low-fx').tap();
    assert.equal(await mobile.evaluate(() => window.game.state.lowFx),true);
    await mobile.evaluate(() => window.game.selectSocket(0));
    await mobile.locator('.tower-card').filter({hasText:'穿雲箭樓'}).tap();
    assert.equal(await mobile.evaluate(() => window.game.state.towersBuilt),1);
    assert.equal(await mobile.locator('#socket-menu').evaluate(el => el.getBoundingClientRect().right <= innerWidth),true);
    await mobile.screenshot({path:out+'/06-mobile-build.png'});
    await mobile.close();
    assert.deepEqual(observedErrors, []);
    console.log(process.env.LANTERN_MOBILE_ONLY
      ? 'PASS: mobile live preview + touch deployment/build, no missing assets or page errors'
      : 'PASS: 3 live previews, desktop 2 auto waves, first clear 9 kills & full gate, pause/guide/2×, stage reset, mobile touch build, no missing assets or page errors');
  } finally {
    await browser?.close();
    server?.kill();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
