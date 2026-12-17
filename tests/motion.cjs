// From the site root, with Playwright available: node tests/motion.cjs
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

async function checkCovers(page) {
    // Exercise both a linked trip and an original cover with no detail page yet.
    const sample = () => page.evaluate(async () => {
        const nodes = [document.querySelector('.album:hover'), document.querySelector('.cursor-dot'),
            document.querySelector('.cursor-dot-outline')].filter(Boolean);
        await Promise.all(nodes.flatMap(n => n.getAnimations().map(a => a.finished)));
        return nodes.map(n => {
            const style = getComputedStyle(n);
            return [Number(style.opacity), style.scale === 'none' ? 1 : Number(style.scale)];
        });
    });
    for (const id of ['cover-spain', 'nyc']) {
        const card = page.locator('#' + id);
        await page.mouse.move(12, 165);
        await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
        const opacity = () => card.evaluate(el => getComputedStyle(el).opacity);
        assert.equal(await opacity(), '0.7');
        await card.locator('img').evaluate(image => image.decode());
        const before = await card.boundingBox();
        await card.locator('img').hover();
        assert.equal(await card.evaluate(el => getComputedStyle(el).transitionDuration), '0.5s');
        assert.deepEqual(await sample(), [[1, 1], [1, 1.5], [0.4, 1.5]]);
        const after = await card.boundingBox();
        for (const field of ['x', 'y', 'width', 'height']) {
            assert.ok(Math.abs(after[field] - before[field]) < .5, id + ' moved on hover');
        }
        await page.mouse.move(12, 165);
        await card.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
        assert.equal(await opacity(), '0.7');
        assert.deepEqual(await sample(), [[1, 1], [0.4, 1]]);
    }
    console.log('Original and new covers brighten, recover and enlarge both cursor layers without shifting');
}

async function main() {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
        for (const name of ['albums', 'places', '01_pitts', 'about']) {
            const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await page.route(/^https?:/, route => route.abort());
            await page.goto(pathToFileURL(path.resolve('html', name + '.html')).href);
            if (name === 'albums') await checkCovers(page);
            const cdp = await page.context().newCDPSession(page);
            await cdp.send('Performance.enable');
            const layouts = async () => (await cdp.send('Performance.getMetrics')).metrics
                .find(metric => metric.name === 'LayoutCount').value;
            const start = await layouts();
            await page.mouse.move(460, 250, {steps: 15});
            const stats = await page.evaluate(async () => {
                const ring = document.querySelector('.cursor-dot-outline');
                if (!ring) throw new Error('Cursor missing');
                const frames = async n => {
                    for (let i=0; i<n; i++) await new Promise(requestAnimationFrame);
                };
                await frames(65);
                const observer = new MutationObserver(entries => { writes += entries.length });
                let writes = 0;
                observer.observe(ring, { attributes: true, attributeFilter: ['style'] });
                await frames(15);
                observer.disconnect();
                return { idleWrites: writes };
            });
            const pointerLayouts = (await layouts()) - start;
            console.log(name, 'layouts during pointer test', pointerLayouts);
            assert.ok(pointerLayouts < 10, 'Moving the cursor should not trigger layout on every frame');
            const map = name === 'places' ? await page.locator('svg path').count() : undefined;
            console.log(name, { ...stats, mapPaths: map, errors });
            if (stats.idleWrites || errors.length || map === 0) process.exitCode = 1;
            await page.close();
        }
    } finally { await browser.close(); }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
