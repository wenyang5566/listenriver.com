import { test, expect } from '@playwright/test';
const article = '/blog/成為自己/正念的意義就在手中/';
const rabbit = '.post-rabbit-burst';

async function mockStats(page) {
  await page.route('**/stats?*', route => route.fulfill({ json: { views: 2, likes: 0 } }));
  await page.route('**/view', route => route.fulfill({ json: { views: 3, likes: 0 } }));
}

for (const imageOutcome of ['late', 'failed']) test(`cold ${imageOutcome} image gives feedback without delayed rabbits`, async ({ page }) => {
  await mockStats(page);
  // Keep idle preloading from hiding the cold-image path.
  await page.addInitScript(() => { window.requestIdleCallback = () => 0; });
  let releaseImage;
  await page.route('**/images/post-rabbit.webp', async route => {
    await new Promise(resolve => { releaseImage = resolve; });
    if (imageOutcome === 'failed') await route.abort(); else await route.continue();
  });
  let likes = 0;
  await page.route('**/like', route => route.fulfill({ json: { views: 3, likes: ++likes } }));
  await page.goto(article);
  const button = page.locator('[data-post-like-button]').first();
  await button.scrollIntoViewIfNeeded();
  // Do not hover/focus first: reproduce an immediate touch/keyboard click.
  const feedback = await button.evaluate(button => {
    button.click();
    return button.querySelector('.post-like-button__icon').getAnimations()
      .some(animation => animation.effect.getTiming().duration === 180);
  });
  expect(feedback).toBe(true);
  await expect.poll(() => typeof releaseImage).toBe('function');
  await expect(page.locator('[data-post-likes]').first()).toHaveText('1');
  await page.waitForTimeout(250);
  releaseImage();
  await page.waitForTimeout(400);
  await expect(page.locator(rabbit)).toHaveCount(0);
  if (imageOutcome === 'late') {
    await page.addStyleTag({ content: `${rabbit} { animation-play-state: paused; }` });
    await button.click();
    await expect(page.locator(rabbit)).toHaveCount(6);
  }
});

test('rapid success bounds rabbits and cleans them on pagehide', async ({ page }) => {
  await mockStats(page);
  let likes = 0;
  await page.route('**/like', route => route.fulfill({ json: { views: 3, likes: ++likes } }));
  await page.goto(article);
  const button = page.locator('[data-post-like-button]').first();
  await button.focus();
  await page.evaluate(async () => { const image = new Image(); image.src = '/images/post-rabbit.webp'; await image.decode(); });
  await page.addStyleTag({ content: `${rabbit} { animation-play-state: paused; }` });
  for (let index = 1; index <= 8; index++) {
    await button.evaluate(button => button.click());
    await expect(page.locator('[data-post-likes]').first()).toHaveText(String(index));
    expect(await page.locator(rabbit).count()).toBeLessThanOrEqual(48);
  }
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await expect(page.locator(rabbit)).toHaveCount(0);
});

for (const endpoint of ['stats', 'view']) test(`late ${endpoint} cannot overwrite a successful like`, async ({ page }) => {
  await mockStats(page);
  let release;
  await page.route(endpoint === 'stats' ? '**/stats?*' : '**/view', async route => {
    await new Promise(resolve => { release = resolve; });
    await route.fulfill({ json: { views: 3, likes: 0 } });
  });
  await page.route('**/like', route => route.fulfill({ json: { views: 3, likes: 1 } }));
  await page.goto(article);
  await expect.poll(() => typeof release).toBe('function');
  await page.locator('[data-post-like-button]').first().click();
  await expect(page.locator('[data-post-likes]').first()).toHaveText('1');
  const response = page.waitForResponse(response => new URL(response.url()).pathname.endsWith('/' + endpoint));
  release();
  await response;
  await page.waitForTimeout(100);
  await expect(page.locator('[data-post-likes]').first()).toHaveText('1');
});

test('leaving before image decode prevents a late celebration on return', async ({ page }) => {
  await mockStats(page);
  await page.addInitScript(() => { window.requestIdleCallback = () => 0; });
  let release;
  await page.route('**/images/post-rabbit.webp', async route => {
    await new Promise(resolve => { release = resolve; });
    await route.continue();
  });
  await page.route('**/like', route => route.fulfill({ json: { views: 3, likes: 1 } }));
  await page.goto(article);
  await page.locator('[data-post-like-button]').first().evaluate(button => button.click());
  await expect.poll(() => typeof release).toBe('function');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  release();
  await page.waitForTimeout(300);
  await expect(page.locator(rabbit)).toHaveCount(0);
});

for (const input of ['keyboard', 'touch']) test(`${input} starts feedback before the API responds`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: input === 'touch' });
  const page = await context.newPage();
  try {
    await mockStats(page);
    let release;
    await page.route('**/like', async route => {
      await new Promise(resolve => { release = resolve; });
      await route.fulfill({ json: { views: 3, likes: 1 } });
    });
    await page.goto(article);
    const button = page.locator('[data-post-like-button]').first();
    await button.focus();
    await page.evaluate(async () => { const image = new Image(); image.src = '/images/post-rabbit.webp'; await image.decode(); });
    await page.addStyleTag({ content: `${rabbit} { animation-play-state: paused; }` });
    if (input === 'touch') await button.tap(); else await button.press('Enter');
    await expect(page.locator(rabbit)).toHaveCount(6);
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect.poll(() => typeof release).toBe('function');
    release();
    await expect(page.locator('[data-post-likes]').first()).toHaveText('1');
  } finally { await context.close(); }
});

for (const width of [390, 1440]) test(`C bursts on every pending click at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await mockStats(page);
  let release, requests = 0;
  await page.route('**/like', async route => {
    requests++;
    await new Promise(resolve => { release = resolve; });
    await route.fulfill({ json: { views: 3, likes: 1 } });
  });
  await page.goto(article);
  const button = page.locator('[data-post-like-button]').first();
  await button.scrollIntoViewIfNeeded();
  await page.evaluate(async () => { const image = new Image(); image.src = '/images/post-rabbit.webp'; await image.decode(); });
  const observed = await button.evaluate(async button => {
    let batches = 0, peak = 0, duration, initialOpacity;
    const observer = new MutationObserver(records => {
      const added = records.flatMap(record => [...record.addedNodes]).filter(node => node.nodeType === 1 && node.matches('.post-rabbit-burst'));
      if (added.length) {
        batches++;
        duration = getComputedStyle(added[0]).animationDuration;
        initialOpacity = Number(getComputedStyle(added[0]).opacity);
      }
      peak = Math.max(peak, document.querySelectorAll('.post-rabbit-burst').length);
    });
    observer.observe(document.body, { childList: true });
    for (let index = 0; index < 30; index++) {
      button.click();
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    await new Promise(resolve => setTimeout(resolve, 500));
    observer.disconnect();
    return { batches, peak, duration, initialOpacity, remaining: document.querySelectorAll('.post-rabbit-burst').length };
  });
  expect(observed.batches).toBe(30);
  expect(observed.peak).toBeLessThanOrEqual(48);
  expect(observed.remaining).toBe(0);
  expect(observed.duration).toBe('0.35s');
  expect(observed.initialOpacity).toBeGreaterThan(0.8);
  expect(requests).toBe(1);
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('[data-post-likes]').first()).toHaveText('0');
  release();
  await expect(page.locator('[data-post-likes]').first()).toHaveText('1');
  await expect(page.locator(rabbit)).toHaveCount(0);
});

test('overload preserves existing rabbits and same-frame input does not queue bursts', async ({ page }) => {
  await mockStats(page);
  let release;
  await page.route('**/like', async route => {
    await new Promise(resolve => { release = resolve; });
    await route.fulfill({ json: { views: 3, likes: 1 } });
  });
  await page.goto(article);
  const button = page.locator('[data-post-like-button]').first();
  await button.scrollIntoViewIfNeeded();
  await page.evaluate(async () => { const image = new Image(); image.src = '/images/post-rabbit.webp'; await image.decode(); });
  await page.addStyleTag({ content: `${rabbit} { animation-play-state: paused; }` });
  await button.evaluate(button => { for (let index = 0; index < 100; index++) button.click(); });
  await expect(page.locator(rabbit)).toHaveCount(6);
  const first = await page.locator(rabbit).first().elementHandle();
  for (let index = 2; index <= 8; index++) {
    await button.evaluate(button => new Promise(resolve => requestAnimationFrame(() => {
      button.click();
      resolve();
    })));
    await expect(page.locator(rabbit)).toHaveCount(index * 6);
  }
  await button.evaluate(button => new Promise(resolve => requestAnimationFrame(() => {
    button.click();
    resolve();
  })));
  await page.waitForTimeout(80);
  await expect(page.locator(rabbit)).toHaveCount(48);
  expect(await first.evaluate(node => node.isConnected)).toBe(true);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await expect(page.locator(rabbit)).toHaveCount(0);
  release();
  await page.waitForTimeout(200);
  await expect(page.locator(rabbit)).toHaveCount(0);
});

test('mouse down bursts before release and click does not duplicate feedback', async ({ page }) => {
  await mockStats(page);
  let requests = 0;
  await page.route('**/like', route => {
    requests++;
    return route.fulfill({ json: { views: 3, likes: requests } });
  });
  await page.goto(article);
  const button = page.locator('[data-post-like-button]').first();
  await button.focus();
  await expect(page.locator('[data-post-likes]').first()).toHaveText('0');
  await page.evaluate(async () => { const image = new Image(); image.src = '/images/post-rabbit.webp'; await image.decode(); });
  await page.addStyleTag({ content: `${rabbit} { animation-play-state: paused; }` });
  const rect = await button.boundingBox();
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await expect(page.locator(rabbit)).toHaveCount(6);
  expect(requests).toBe(0);
  await expect(page.locator('[data-post-likes]').first()).toHaveText('0');
  await page.mouse.up();
  await expect(page.locator('[data-post-likes]').first()).toHaveText('1');
  expect(requests).toBe(1);
  await expect(page.locator(rabbit)).toHaveCount(6);
});

test('touch cancellation does not submit a like', async ({ page }) => {
  await mockStats(page);
  let requests = 0;
  await page.route('**/like', route => { requests++; return route.fulfill({ json: { views: 3, likes: 1 } }); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(article);
  const button = page.locator('[data-post-like-button]').first();
  await button.focus();
  await expect(page.locator('[data-post-likes]').first()).toHaveText('0');
  await page.evaluate(async () => { const image = new Image(); image.src = '/images/post-rabbit.webp'; await image.decode(); });
  const rect = await button.boundingBox();
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }] });
  await expect(page.locator(rabbit)).toHaveCount(6);
  expect(requests).toBe(0);
  await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await page.waitForTimeout(450);
  expect(requests).toBe(0);
  await expect(page.locator('[data-post-likes]').first()).toHaveText('0');
  await expect(button).not.toHaveClass(/is-liked/);
  await button.press('Enter');
  await expect(page.locator('[data-post-likes]').first()).toHaveText('1');
});

test('cancelled cold press does not burst after the image becomes ready', async ({ page }) => {
  await mockStats(page);
  let requests = 0;
  await page.route('**/like', route => { requests++; return route.fulfill({ json: { views: 3, likes: 1 } }); });
  await page.addInitScript(() => { window.requestIdleCallback = () => 0; });
  let release;
  await page.route('**/images/post-rabbit.webp', async route => {
    await new Promise(resolve => { release = resolve; });
    await route.continue();
  });
  await page.goto(article);
  await page.locator('[data-post-like-button]').first().evaluate(button => {
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, button: 0, pointerType: 'touch' }));
    button.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, isPrimary: true, pointerType: 'touch' }));
  });
  await expect.poll(() => typeof release).toBe('function');
  release();
  await page.waitForTimeout(300);
  await expect(page.locator(rabbit)).toHaveCount(0);
  expect(requests).toBe(0);
});
