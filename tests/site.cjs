const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const { stat } = require('node:fs/promises');

const file = name => pathToFileURL(path.resolve('html', name + '.html')).href;
async function checkStickyHeader(page) {
    const initial = await page.locator('main').evaluate(el => el.offsetTop);
    for (const [y, hidden] of [[80, false], [145, true], [142, true], [134, false],
        [160, false], [210, true], [0, false]]) {
        const bounds = await page.evaluate(async y => {
            scrollTo(0, y);
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const header = document.querySelector('header');
            await Promise.all(header.getAnimations().map(a => a.finished));
            const {top, bottom} = header.getBoundingClientRect();
            return {top, bottom, main: document.querySelector('main').offsetTop};
        }, y);
        assert.ok(hidden ? bounds.bottom <= 0.5 : bounds.top === 0, 'Header at scroll position ' + y);
        assert.equal(bounds.main, initial, 'Showing the header should not shift the document');
    }
    await page.evaluate(() => scrollTo(0, 240));
    await page.waitForSelector('header.is-hidden');
    await page.locator('.wordmark').focus();
    await page.waitForFunction(() => document.querySelector('header').getBoundingClientRect().top === 0);
    await page.evaluate(() => scrollTo(0, 0));
}
async function main() {
    const browser = await chromium.launch({ channel: 'chrome' });
    const errors = [];
    try {
        const page = await browser.newPage({ reducedMotion: 'reduce', viewport: {width: 1360, height: 800} });
        page.setDefaultTimeout(3500);
        page.on('pageerror', error => errors.push(error.message));
        page.on('requestfailed', request => {
            if (request.failure().errorText !== 'net::ERR_ABORTED') errors.push(request.url());
        });
        await page.route(/^https?:/, route => route.abort());
        for (const name of ['landing', 'albums', 'places', 'about', '01_pitts']) {
            await page.goto(file(name));
            for (const lang of ['zh', 'ko', 'ja', 'en']) {
                await page.selectOption('select', lang);
                assert.equal(await page.getAttribute('html','lang'), lang);
                for (const width of [320, 390, 680, 681, 768, 780, 781, 820, 1140, 1440]) {
                    await page.setViewportSize({width, height: 800});
                    const sizes = await page.evaluate(() => [
                        document.documentElement.scrollWidth - innerWidth,
                        document.querySelector('header').offsetHeight,
                        document.querySelector('footer').offsetHeight
                    ]);
                    assert.deepEqual(sizes, [0, width <= 680 ? 88 : 80, width <= 780 ? 144 : 120],
                        [name, lang, width].join(' '));
                }
            }
            assert.equal(await page.locator('a[href="#"]').count(), 0);
            console.log(name, 'header, footer and layout in 4 languages × 10 widths OK');
        }
        await checkStickyHeader(page);
        const contents = await page.evaluate(() => entries);
        for (const [name, entry] of Object.entries(contents)) {
            for (const src of entry.photos) assert((await stat(path.join('images',src))).size > 0);
            const button = page.locator('#' + name);
            await button.click();
            await page.waitForSelector('section[data-color=' + name + ']');
            const section = page.locator('section[data-color=' + name + ']');
            assert.deepEqual(await section.locator('.journal p').allTextContents(), entry.original.map(p => p.text));
            assert.deepEqual(await section.locator('img').evaluateAll(images => images.map(i => i.getAttribute('src'))), entry.photos.map(p => '../images/' + p));
            await section.locator('img').evaluateAll(images => Promise.all(images.map(i => i.decode())));
        }
        await page.evaluate(() => {
            for (const id of ['dark_blue', 'orange', 'light_pink', 'light_blue']) document.getElementById(id).click();
        });
        await page.waitForSelector('.spring[data-color=light_blue]');
        await page.selectOption('select', 'ja');
        assert.equal(await page.getAttribute('.spring .journal p', 'lang'), 'zh');
        await page.evaluate(() => { entries.light_blue.translations = { ko: '봄꽃' }; });
        await page.selectOption('select', 'ko');
        assert.equal(await page.textContent('.spring .journal p'), '봄꽃');
        await page.click('.spring .edition');
        assert.equal(await page.textContent('.spring .journal p'), contents.light_blue.original[0].text);
        console.log('All photo sets, rapid changes, translation and original fallback OK');
        await page.click('[data-copy=places]');
        await page.waitForLoadState('domcontentloaded');
        assert.equal(await page.getAttribute('html','lang'), 'ko');
        for (const code of ['PT','TW','CN','US','FR','IT','ES']) {
            await page.click('button[data-region=' + code + ']');
            assert.equal(await page.getAttribute('button[data-region=' + code + ']', 'aria-pressed'), 'true');
            assert.equal(await page.locator('path.selected').getAttribute('data-region'), code);
        }
        assert.ok((await page.getAttribute('.postcard', 'href')).endsWith('#spain/madrid'));
        await page.locator('.route li a[href$="#barcelona"]').click();
        // The deferred site script applies the language after navigation.
        await page.waitForLoadState('domcontentloaded');
        assert.equal(new URL(page.url()).searchParams.get('lang'), 'ko');
        assert.equal(new URL(page.url()).hash, '#barcelona');
        assert.equal(await page.getAttribute('html','lang'), 'ko');
        await page.click('#pitts');
        await page.waitForLoadState('domcontentloaded');
        assert.equal(await page.getAttribute('html','lang'), 'ko');
        await page.click('[data-copy=about]');
        for (const c of ['black','yellow','orange','pink','green']) {
            await page.click('#'+c);
            await page.waitForSelector('.my-photo img:last-child[src$="_' + c + '.webp"]');
        }
        await page.goto(file('landing'));
        await page.click('.enter');
        assert.match(page.url(), /albums\.html/);
        const phone = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 800 } });
        phone.setDefaultTimeout(3000);
        await phone.goto(file('albums'));
        await checkStickyHeader(phone);
        await phone.goto(file('places'));
        await phone.tap('button[data-region=CN]');
        await phone.tap('button[data-region=US]');
        await phone.tap('.postcard');
        await phone.tap('#dark_blue');
        await phone.waitForSelector('.spring[data-color=dark_blue]');
        assert.equal(await phone.locator('.custom-cursor').count(), 0);
        assert.deepEqual(errors, []);
        console.log('Navigation, all regions, portraits, touch and reduced motion OK');
    } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
