import { test, expect } from '@playwright/test';
const article='/blog/成為自己/正念的意義就在手中/';
test('like errors are visible, retry works, and duplicate clicks stay pending',async({page})=>{
  await page.route('**/stats?*',route=>route.fulfill({json:{views:2,likes:0}}));
  await page.route('**/view',route=>route.fulfill({json:{views:3,likes:0}}));
  let attempts=0;
  await page.route('**/like',async route=>{
    attempts++;
    if(attempts===1) await route.fulfill({status:503,json:{error:'unavailable'}});
    else { await new Promise(resolve=>setTimeout(resolve,300)); await route.fulfill({json:{views:3,likes:1}}); }
  });
  await page.goto(article);
  const button=page.locator('[data-post-like-button]');
  await button.click();
  await expect(page.locator('[data-post-interactions-status]')).toContainText('請再按一次重試');
  await expect(button).not.toHaveClass(/is-liked/);
  await expect(page.locator('.post-rabbit-burst')).toHaveCount(0,{timeout:2000});
  await page.addStyleTag({content:'.post-rabbit-burst { animation-play-state: paused; }'});
  await button.dblclick();
  await expect(page.locator('[data-post-interactions-status]')).toBeHidden();
  await expect(button).toHaveClass(/is-liked/);
  await expect(button).not.toHaveAttribute('aria-busy','true');
  expect(attempts).toBe(2);
  await expect.poll(()=>page.locator('.post-rabbit-burst').count()).toBeGreaterThanOrEqual(6);
  await expect(page.locator('.post-rabbit-burst')).toHaveCount(0,{timeout:2000});
});
for (const width of [320,390,1440]) for (const theme of ['light','dark']) test(`rabbit celebration at ${width}px in ${theme}`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.addInitScript(theme=>localStorage.setItem('pref-theme',theme),theme);
  await page.route('**/stats?*',route=>route.fulfill({json:{views:2,likes:0}}));
  await page.route('**/view',route=>route.fulfill({json:{views:3,likes:0}}));
  let releaseLike;
  await page.route('**/like',async route=>{
    await new Promise(resolve=>{releaseLike=resolve;});
    await route.fulfill({json:{views:3,likes:1}});
  });
  await page.goto(article);
  const button=page.locator('[data-post-like-button]');
  await button.focus();
  await expect.poll(()=>page.evaluate(()=>performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/images/post-rabbit.webp')))).toBe(true);
  // Inspect the immediate feedback while the API response is held indefinitely.
  await page.addStyleTag({content:'.post-rabbit-burst { animation-play-state: paused; animation-delay: -0.2s; }'});
  await button.evaluate(button => {
    const start = performance.now();
    window.rabbitFeedback = new Promise(resolve => {
      const observer = new MutationObserver(() => {
        if (!document.querySelector('.post-rabbit-burst')) return;
        observer.disconnect();
        resolve(performance.now() - start);
      });
      observer.observe(document.body, { childList: true });
    });
    button.click();
  });
  await expect(button).toHaveAttribute('aria-busy','true');
  await expect(page.locator('[data-post-likes]').first()).not.toHaveText('1');
  await expect(page.locator('.post-rabbit-burst')).toHaveCount(6);
  // Timing is measured separately; this test proves feedback precedes the response.
  await page.evaluate(() => window.rabbitFeedback);
  await expect.poll(()=>typeof releaseLike).toBe('function');
  releaseLike();
  const rabbits=page.locator('.post-rabbit-burst');
  await expect(rabbits).toHaveCount(6);
  await expect(page.locator('[data-post-likes]').first()).toHaveText('1');
  expect(await rabbits.first().locator('img').evaluate(image=>image.complete && image.naturalWidth>0)).toBe(true);
  await page.screenshot({path:`.tmp/rabbit-${width}-${theme}.png`});
  await expect(rabbits).toHaveCount(0,{timeout:3000});
});

test('rapid successful likes accumulate rabbits, clean up, and reduced motion fades',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/stats?*',route=>route.fulfill({json:{views:2,likes:0}}));
  await page.route('**/view',route=>route.fulfill({json:{views:3,likes:0}}));
  let likes=0;
  await page.route('**/like',route=>route.fulfill({json:{views:3,likes:++likes}}));
  await page.goto(article);
  await page.addStyleTag({content:'.post-rabbit-burst { animation-play-state: paused; }'});
  const button=page.locator('[data-post-like-button]');
  await button.click();
  await expect(page.locator('.post-rabbit-burst')).toHaveCount(6);
  for(let index=2;index<=4;index++) {
    await button.click();
    await expect(page.locator('[data-post-likes]').first()).toHaveText(String(index));
    await expect(page.locator('.post-rabbit-burst')).toHaveCount(index*6);
  }
  await expect(page.locator('.post-rabbit-burst')).toHaveCount(0,{timeout:3000});
  await page.emulateMedia({reducedMotion:'reduce'});
  await button.click();
  await expect(page.locator('.post-rabbit-burst--reduced')).toHaveCount(1);
  await expect(page.locator('.post-rabbit-burst--reduced')).toHaveCSS('animation-name','post-rabbit-fade');
  await expect(page.locator('.post-rabbit-burst')).toHaveCount(0,{timeout:3000});
});
for(const width of [320,390,1440]) test(`gallery targets and 404 recovery at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  const dots=page.locator('[data-gallery-dot]');
  for(const dot of await dots.all()) {
    const rect=await dot.boundingBox();expect(rect.width).toBeGreaterThanOrEqual(24);expect(rect.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  await page.goto('/404.html');
  await expect(page).toHaveTitle(/^找不到這一頁/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');
  await expect(page.getByRole('heading',{name:'找不到這一頁'})).toBeVisible();
  await page.getByLabel('搜尋文章',{exact:true}).fill('工作手冊 05');
  await page.locator('.missing-page button').click();
  await expect(page.locator('.pagefind-ui__result').first()).toBeVisible();
  await expect(page.locator('.pagefind-ui__result-title').first()).toContainText('工作手冊 05');
});
test('paused motion stays paused after leaving focus and returning to the page',async({page})=>{
  await page.goto('/');
  const toggle=page.locator('[data-feature-toggle]');
  await toggle.click();
  await page.locator('[data-feature-next]').click();
  await page.getByRole('link',{name:'認識文揚'}).click();
  await page.goBack();
  await expect(page.locator('body')).toHaveAttribute('data-river-motion','paused');
  await expect(page.locator('.river-lead')).toHaveAttribute('data-feature-paused','true');
  await expect(toggle).toContainText('繼續動態');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-river-motion','paused');
  await expect(page.locator('.river-brand-ribbon:visible')).toHaveCSS('animation-name','none');
  await expect(page.locator('.river-brand-ribbon:visible')).toHaveCSS('clip-path','inset(0px)');
});
