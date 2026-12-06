const fs = require('fs');
const { chromium } = require('playwright');

const OUT = 'evidence/ui';
const NET = 'evidence/network';

async function analyze(page, label, screenshot) {
  const data = await page.evaluate(() => {
    const inputs = [...document.querySelectorAll('input, textarea, select')].map(el => ({
      tag: el.tagName,
      type: el.getAttribute('type'),
      id: el.id,
      name: el.getAttribute('name'),
      placeholder: el.getAttribute('placeholder'),
      ariaLabel: el.getAttribute('aria-label'),
      ariaLabelledby: el.getAttribute('aria-labelledby'),
      labels: [...el.labels].map(l => l.textContent.trim()),
      required: el.required,
    }));
    const images = [...document.querySelectorAll('img')].map(img => ({ src: img.getAttribute('src'), alt: img.getAttribute('alt') }));
    const headings = [...document.querySelectorAll('h1,h2,h3')].map(h => ({ tag: h.tagName, text: h.innerText.trim() }));
    const links = [...document.querySelectorAll('a')].map(a => ({ text: a.innerText.trim(), href: a.getAttribute('href'), aria: a.getAttribute('aria-label') }));
    const buttons = [...document.querySelectorAll('button')].map(b => ({ text: b.innerText.trim(), id: b.id, aria: b.getAttribute('aria-label') }));
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    return {
      title: document.title,
      viewport: { width: innerWidth, height: innerHeight },
      documentWidth: document.documentElement.scrollWidth,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      headings, links, buttons, inputs, images,
      navTiming: nav ? {
        domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
        loadEventEnd: Math.round(nav.loadEventEnd),
        responseEnd: Math.round(nav.responseEnd),
        transferSize: nav.transferSize,
      } : null,
      resourceCount: resources.length,
      resourceTransferBytes: resources.reduce((s, r) => s + (r.transferSize || 0), 0),
    };
  });
  fs.writeFileSync(`${OUT}/${label}.json`, JSON.stringify(data, null, 2));
  if (screenshot) await page.screenshot({ path: `${OUT}/${label}.png`, fullPage: true });
  return data;
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const xhr = [];
  const consoleErrors = [];
  const pageErrors = [];
  page.on('response', async r => {
    const rt = r.request().resourceType();
    if (rt === 'fetch' || rt === 'xhr') {
      let body = '';
      try { body = (await r.text()).slice(0, 2000); } catch (e) { body = '<unavailable>'; }
      xhr.push({ status: r.status(), method: r.request().method(), url: r.url(), body });
    }
  });
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto('https://automationintesting.online/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1500);
  const desktop = await analyze(page, 'home-desktop', true);
  fs.writeFileSync(`${NET}/home-xhr.json`, JSON.stringify(xhr, null, 2));
  fs.writeFileSync(`${OUT}/home-console.json`, JSON.stringify({ consoleErrors, pageErrors }, null, 2));

  // Mobile viewport check
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(1000);
  const mobile = await analyze(page, 'home-mobile', true);
  const navToggleVisible = await page.locator('.navbar-toggler').isVisible().catch(() => false);
  if (navToggleVisible) {
    await page.locator('.navbar-toggler').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/home-mobile-nav-open.png`, fullPage: true });
  }

  console.log(JSON.stringify({
    desktop: { title: desktop.title, horizontalOverflow: desktop.horizontalOverflow, navTiming: desktop.navTiming, resourceCount: desktop.resourceCount, resourceTransferBytes: desktop.resourceTransferBytes, inputCount: desktop.inputs.length, unlabelledInputs: desktop.inputs.filter(i => !i.labels.length && !i.ariaLabel && !i.ariaLabelledby && !i.placeholder).length },
    mobile: { horizontalOverflow: mobile.horizontalOverflow, documentWidth: mobile.documentWidth, viewport: mobile.viewport },
    consoleErrors, pageErrors,
    roomsInApi: xhr.filter(x => x.url.includes('/ui-api/room')).map(x => x.body.slice(0, 120)),
  }, null, 2));
  await browser.close();
})();
