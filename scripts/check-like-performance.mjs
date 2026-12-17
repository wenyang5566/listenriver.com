// Local controlled benchmark: all interaction requests are mocked.
// rAF/computed-style samples are rendering opportunities, not proof of display paint.
import { chromium } from '@playwright/test';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { serveSite } from './site-review-server.mjs';

const output = resolve(process.env.LIKE_OUTPUT || '.tmp/like-performance');
await mkdir(output, { recursive: true });
const site = await serveSite(resolve(process.argv[2] || 'public-build-check'));
const browser = await chromium.launch(process.platform === 'win32' ? { channel: 'msedge' } : {});
const baseline = execFileSync('git', ['show', '9793cc2d:static/js/custom.js'], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
const current = await readFile('static/js/custom.js', 'utf8');
const celebration = baseline.match(/          preparedRabbit\.then\(\(image\) => \{[\s\S]*?\n          \}\);/)[0];
const immediate = baseline.replace(celebration, '').replace(
  "        try {\n          const payload = await postJson(apiBase + '/like'",
  celebration + "\n        try {\n          const payload = await postJson(apiBase + '/like'");
const sources = { baseline, immediate, current };
const variants = process.env.LIKE_VARIANT ? [[process.env.LIKE_VARIANT, sources[process.env.LIKE_VARIANT]]]
  : [['baseline', baseline], ['current', current]];
if (variants.some(([, source]) => !source)) throw new Error('Unknown LIKE_VARIANT');
await writeFile(resolve(output, 'environment.json'), JSON.stringify({
  browser: browser.version(), platform: process.platform, repeats: 5, apiDelay: 1500,
  observationMs: 3200, visibleOpacityThreshold: 0.2,
  note: 'rAF samples are rendering opportunities; trace screenshots support visual inspection. Not physical display paint or real-device FPS.',
}, null, 2));
const cases = [
  { name: 'mobile-light-warm', width: 390, theme: 'light', warm: true },
  { name: 'mobile-dark-warm', width: 390, theme: 'dark', warm: true },
  { name: 'desktop-light-warm', width: 1440, theme: 'light', warm: true },
  { name: 'desktop-dark-warm', width: 1440, theme: 'dark', warm: true },
  { name: 'mobile-cold', width: 390, theme: 'light' },
  { name: 'mobile-slow-image', width: 390, theme: 'light', imageDelay: 2000 },
  { name: 'mobile-cpu4', width: 390, theme: 'light', warm: true, cpu: 4 },
];
const rows = [];
try {
  for (const [variant, source] of variants) for (const scenario of cases) {
    if (process.env.LIKE_CASE && !scenario.name.includes(process.env.LIKE_CASE)) continue;
    for (let repeat = 0; repeat < 5; repeat++) {
      const context = await browser.newContext({ viewport: { width: scenario.width, height: 900 } });
      const page = await context.newPage();
      await page.addInitScript(theme => localStorage.setItem('pref-theme', theme), scenario.theme);
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/__like-source.js') return route.fulfill({ contentType: 'text/javascript', body: source });
        if (url.pathname.endsWith('/like')) {
          await new Promise(r => setTimeout(r, 1500));
          return route.fulfill({ json: { views: 3, likes: 1 } });
        }
        if (url.pathname.endsWith('/stats') || url.pathname.endsWith('/view')) return route.fulfill({ json: { views: 2, likes: 0 } });
        if (url.origin !== site.origin) return route.abort();
        if (url.pathname.endsWith('/post-rabbit.webp') && scenario.imageDelay) await new Promise(r => setTimeout(r, scenario.imageDelay));
        if (route.request().isNavigationRequest()) {
          const response = await route.fetch();
          const html = (await response.text()).replace(/<script\b[^>]*src="[^\"]*\/custom\.[^\"]*"[^>]*><\/script>/g,
            '<script src="/__like-source.js" defer></script>');
          return route.fulfill({ response, body: html });
        }
        return route.continue();
      });
      // Hold scheduled idle preloads in cold scenarios, and decode explicitly in warm ones.
      await page.addInitScript(() => {
        window.requestIdleCallback = () => 0;
        window.rabbitDecodedAt = [];
        const decode = HTMLImageElement.prototype.decode;
        HTMLImageElement.prototype.decode = async function() {
          await decode.call(this);
          if (this.src.endsWith('/images/post-rabbit.webp')) window.rabbitDecodedAt.push(performance.now());
        };
      });
      await page.goto(site.origin + '/blog/成為自己/正念的意義就在手中/', { waitUntil: 'load' });
      if (variant !== 'current') await page.addStyleTag({ content: `
        .post-rabbit-burst { animation: post-rabbit-burst .85s cubic-bezier(.2,.7,.2,1) forwards; }
        @keyframes post-rabbit-burst {
          0% { opacity: 0; transform: translate3d(0,0,0) scale(.9); }
          15% { opacity: 1; }
          100% { opacity: 0; transform: translate3d(var(--burst-x),var(--burst-y),0) scale(1.45); }
        }
        .post-like-button.is-busy .post-like-button__icon { animation: post-like-pulse .28s ease; }
        @keyframes post-like-pulse { 0%,100% { transform:scale(1); } 35% { transform:scale(.84); } 65% { transform:scale(1.24); } }
      ` });
      const button = page.locator('[data-post-like-button]').first();
      await button.scrollIntoViewIfNeeded();
      if (scenario.warm) {
        await button.focus();
        await page.evaluate(async () => { const img = new Image(); img.src = '/images/post-rabbit.webp'; await img.decode(); });
      }
      if (scenario.cpu) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: scenario.cpu });
      if (repeat === 0) await context.tracing.start({ screenshots: true, snapshots: true });
      const metrics = await button.evaluate(async button => {
        const samples = [], longTasks = [];
        const observer = new PerformanceObserver(list => longTasks.push(...list.getEntries().map(e => ({ start: e.startTime, duration: e.duration }))));
        observer.observe({ type: 'longtask' });
        const start = performance.now();
        let created = null, visible = null, feedback = null, ended = null, maxNodes = 0, previous = null;
        button.click();
        await new Promise(resolve => {
          const sample = now => {
            const rabbits = document.querySelectorAll('.post-rabbit-burst');
            // rAF's supplied timestamp can predate this click under CPU contention.
            // Use actual callback time for latency, frame timestamps only for cadence.
            const elapsed = performance.now() - start;
            if (rabbits.length && created === null) created = elapsed;
            if (rabbits.length && visible === null && Number(getComputedStyle(rabbits[0]).opacity) >= 0.2) visible = elapsed;
            const icon = button.querySelector('.post-like-button__icon');
            if (feedback === null && icon && getComputedStyle(icon).transform !== 'none' && getComputedStyle(icon).transform !== 'matrix(1, 0, 0, 1, 0, 0)') feedback = elapsed;
            if (created !== null && !rabbits.length && ended === null) ended = elapsed;
            if (rabbits.length && previous !== null) samples.push(now - previous);
            maxNodes = Math.max(maxNodes, rabbits.length);
            previous = now;
            if (elapsed < 3200) requestAnimationFrame(sample); else resolve();
          };
          requestAnimationFrame(sample);
        });
        observer.disconnect();
        const sorted = samples.slice().sort((a,b) => a-b);
        return { created, visible, feedback, ended, maxNodes,
          decodedAfterClick: window.rabbitDecodedAt.length ? window.rabbitDecodedAt.at(-1) - start : null,
          frameMedian: sorted[Math.floor(sorted.length * 0.5)] ?? null,
          frameP95: sorted[Math.floor(sorted.length * 0.95)] ?? null,
          over33Ratio: samples.length ? samples.filter(n => n > 33).length / samples.length : null,
          longTasks: longTasks.filter(e => e.start >= start), remaining: document.querySelectorAll('.post-rabbit-burst').length };
      });
      if (repeat === 0) await context.tracing.stop({ path: resolve(output, `${variant}-${scenario.name}.zip`) });
      const row = { variant, scenario: scenario.name, repeat, ...metrics };
      rows.push(row);
      await context.close();
    }
    console.log(`${variant}: ${scenario.name} complete`);
    await writeFile(resolve(output, 'results.json'), JSON.stringify(rows, null, 2));
  }
} finally { await browser.close(); await site.close(); }
console.log(`Saved ${rows.length} samples to ${output}`);
