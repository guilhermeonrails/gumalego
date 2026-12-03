// uso: node shots.mjs <prefixo>  — capturas em pontos do scroll, desktop e celular
import { chromium } from 'playwright-core';
const out = process.argv[2] || 'shot';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const viewports = { desk: { width: 1440, height: 900 }, mob: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
for (const [name, vp] of Object.entries(viewports)) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor || 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => {
    const r = (s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top + scrollY), h: Math.round(el.offsetHeight) }; };
    return { total: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth > innerWidth, hero: r('#inicio'), statement: r('.statement'), style: r('#estilo'), gallery: r('#trabalhos'), bento: r('#ferramentas'), sobre: r('#sobre'), contato: r('#contato'), cards: document.querySelectorAll('.work-card').length, phoneImgs: document.querySelectorAll('#phoneScreen img').length, classes: document.documentElement.className };
  });
  console.log(name, JSON.stringify(info));
  const at = (sel, frac) => { const s = info[sel]; return s ? Math.round(s.top + Math.max(0, s.h - vp.height) * frac) : 0; };
  const points = [
    ['01-hero-0', 0], ['02-hero-40', at('hero', 0.4)], ['03-hero-end', at('hero', 0.85)],
    ['04-statement-50', at('statement', 0.5)], ['05-style-10', at('style', 0.1)], ['06-style-60', at('style', 0.6)],
    ['07-gallery-0', at('gallery', 0.02)], ['08-gallery-70', at('gallery', 0.7)],
    ['09-bento', info.bento?.top], ['10-sobre', info.sobre?.top], ['11-contato', info.contato?.top],
  ];
  for (const [label, y] of points) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `${out}-${name}-${label}.png` });
  }
  console.log(name, 'errors:', errors.length ? errors : 'none');
  await ctx.close();
}
await browser.close();
