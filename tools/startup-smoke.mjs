import assert from 'node:assert/strict';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const server = await preview({
  preview: { host: '127.0.0.1', port: 4179, strictPort: true },
});
const url = 'http://127.0.0.1:4179/';
const browserOptions = process.env.ARENA_CHROMIUM_BINARY
  ? { executablePath: process.env.ARENA_CHROMIUM_BINARY }
  : { channel: 'chrome' };
const browsers = [];

try {
  const blocked = await chromium.launch({
    ...browserOptions,
    args: ['--disable-webgl'],
  });
  browsers.push(blocked);
  const unsupported = await blocked.newPage();
  await unsupported.goto(url);
  const retry = unsupported.getByRole('link', { name: 'Попробовать снова' });
  await retry.waitFor({ timeout: 20000 });
  assert.match(await unsupported.getByRole('status').textContent(), /WebGL 2/);
  assert.equal(await unsupported.locator('#full-hud').count(), 0);
  await blocked.close();
  browsers.pop();

  const supported = await chromium.launch({
    ...browserOptions,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  browsers.push(supported);
  const page = await supported.newPage({ viewport: { width: 390, height: 844 } });
  // Hold the first real model request to verify the loader remains readable
  // on a slow start, then serve the untouched production asset.
  let proceed;
  const gate = new Promise(resolve => { proceed = resolve; });
  let seen;
  const request = new Promise(resolve => { seen = resolve; });
  await page.route('**/golf6_red_v2_wheels.glb', async route => {
    seen();
    await gate;
    await route.continue();
  });
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await Promise.race([
      request,
      page.getByText('Не удалось запустить 3D.', { exact: false })
        .waitFor({ timeout: 25000 }).then(() => assert.fail('WebGL unavailable in the test browser')),
    ]);
    assert.match(await page.getByRole('status').textContent(), /Загружаем/);
  } finally {
    proceed();
  }
  await page.locator('#startup-panel').waitFor({ state: 'hidden', timeout: 40000 });
  await page.locator('#full-hud').waitFor();
  const credits = page.getByRole('link', { name: 'Авторы 3D-моделей' });
  assert(await credits.isVisible());
  const href = await credits.getAttribute('href');
  assert.match(await (await fetch(new URL(href, url))).text(), /Nieve5677/);
  console.log('PASS: WebGL fallback, slow-load status, playable HUD and model credits.');
} finally {
  await Promise.all(browsers.map(browser => browser.close()));
  await new Promise(resolve => server.httpServer.close(resolve));
}
