import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
const n = await p.locator('.work-card').count();
for (let i = 0; i < n; i++) {
  await p.locator('.work-card').nth(i).focus();
  await p.keyboard.press('Enter');
  await p.waitForTimeout(5000);
  const r = await p.evaluate(() => ({ iframe: !!document.querySelector('#videoModalFrame iframe'), fallback: !!document.querySelector('.video-fallback') }));
  console.log(`clip ${i + 1}:`, r.fallback ? 'BLOQUEADO no embed -> mostra "Assistir no YouTube"' : r.iframe ? 'player OK' : 'carregando?');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
}
await b.close();
