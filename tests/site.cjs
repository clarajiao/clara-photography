const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const chooseLanguage = require('./language.cjs');
const { stat } = require('node:fs/promises');

const file = name => pathToFileURL(path.resolve('html', name + '.html')).href;
async function checkLanguageMenu(page) {
    const toggle = page.locator('.language-toggle');
    const menu = page.getByRole('menu');
    const focused = () => page.evaluate(() => document.activeElement.lang);
    await page.goto(file('albums') + '?lang=en');
    assert.equal(await page.locator('header select').count(), 0);
    await toggle.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.deepEqual(await menu.getByRole('menuitemradio').allTextContents(), ['English', '中文', '한국어', '日本語']);
    assert.equal(await focused(), 'en');
    await page.keyboard.press('ArrowUp');
    assert.equal(await focused(), 'ja');
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'zh');
    await page.keyboard.press('Enter');
    assert.equal(await toggle.textContent(), '中文');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.ok(await toggle.evaluate(el => el === document.activeElement));
    await toggle.click();
    assert.equal(await menu.getByRole('menuitemradio', {checked: true}).textContent(), '中文');
    await page.keyboard.press('Escape');
    assert.ok(await toggle.evaluate(el => el === document.activeElement));
    await toggle.press('ArrowDown');
    await page.keyboard.press('Tab');
    assert.ok(await menu.isHidden());
    assert.ok(await page.locator('#cover-spain').evaluate(el => el === document.activeElement));
    await toggle.click();
    await page.mouse.click(5, 5);
    assert.ok(await menu.isHidden());
    await toggle.click();
    await page.evaluate(() => scrollTo(0, 250));
    await page.waitForSelector('header.is-hidden');
    assert.ok(await menu.isHidden());
}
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
async function checkNotebook(page) {
    const contents = await page.evaluate(() => entries);
    const source = Object.values(contents).flatMap(entry => entry.photos);
    const originals = Object.values(contents).flatMap(entry => entry.original.map(p => p.text));
    const images = page.locator('main img');
    assert.equal(await page.locator('.bubble, #proofs').count(), 0);
    assert.equal(await page.locator('.poster img').count(), 3);
    assert.equal(await page.locator('#people, .contents a[href="#people"]').count(), 0);
    assert.deepEqual(await page.locator('.contents a').evaluateAll(links => links.map(link => link.hash)),
        ['#autumn', '#houses', '#spring']);
    const cherryTree = page.locator('#spring .flow img[src$="pitts_light_purple_2.webp"]');
    assert.equal(await cherryTree.count(), 1);
    assert.equal(await cherryTree.getAttribute('alt'), contents.light_purple.captions[1]);
    assert.equal(await page.locator('#overlook .vista').count(), 2);
    for (const file of source) assert.ok((await stat(path.join('images', file))).size);
    const paths = await images.evaluateAll(async nodes => Promise.all(nodes.map(async img => {
        img.loading = 'eager';
        await img.decode();
        return img.getAttribute('src').replace('../images/', '').replace('-1602.webp', '.webp');
    })));
    assert.deepEqual(paths.sort(), source.sort());
    assert.deepEqual((await page.locator('.journal p').allTextContents()).sort(), originals.sort());

    for (const mode of ['compact', 'roomy']) {
        await page.click(`button[data-density=${mode}]`);
        assert.equal(await page.getAttribute('main', 'data-density'), mode);
        assert.equal(new URL(page.url()).searchParams.get('density'), mode);
        for (const [width, height] of [[390, 844], [590, 360], [820, 390], [768, 1024], [1420, 830]]) {
            await page.setViewportSize({ width, height });
            const problems = await page.evaluate(async () => {
                await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                const box = node => node.getBoundingClientRect();
                const issues = [];
                for (const img of document.querySelectorAll('main img')) {
                    const r = box(img);
                    const expected = r.width * img.naturalHeight / img.naturalWidth;
                    if (Math.abs(r.height - expected) > 0.6 || r.width < 1 || r.height > innerHeight ||
                        r.width > img.naturalWidth || r.left < 0 || r.right > innerWidth) issues.push(img.src);
                }
                for (const flow of document.querySelectorAll('.flow, .feature')) {
                    const cells = [...flow.querySelectorAll('.picture, .fragment')].map(box);
                    cells.forEach((a, i) => {
                        if (a.bottom > box(flow).bottom + 1 || cells.slice(i + 1).some(b =>
                            a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)) {
                            issues.push('Overlapping photographs in ' + flow.parentElement.id);
                        }
                    });
                }
                const column = box(document.querySelector('.flow img')).width;
                for (const wide of document.querySelectorAll('#overlook .vista img')) {
                    if (wide.naturalWidth !== 1602 || box(wide).width < column * 1.65) issues.push('Small panorama');
                }
                return issues;
            });
            assert.deepEqual(problems, [], [mode, width, height].join(' '));
        }
    }
    await page.locator('#overlook .vista button').first().click();
    assert.equal(await page.getAttribute('#print[open] img', 'src'), await page.locator('#overlook img').first().getAttribute('src'));
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('#print'), false);
    await cherryTree.click();
    assert.ok((await page.textContent('#print[open] figcaption')).includes(contents.light_purple.captions[1]));
    await page.keyboard.press('Escape');
    await page.click('#spring summary');
    await chooseLanguage(page, 'ja');
    assert.ok(await page.isVisible('#spring .journal'));
    assert.deepEqual((await page.locator('.journal p').allTextContents()).sort(), originals);
    await page.evaluate(() => { entries.light_blue.translations = { ko: '봄꽃' }; });
    await chooseLanguage(page, 'ko');
    assert.equal(await page.textContent('#spring .journal p[lang=ko]'), '봄꽃');
    await page.click('#spring .edition');
    assert.deepEqual((await page.locator('.journal p').allTextContents()).sort(), originals);
    assert.match(await page.getAttribute('.map-link', 'href'), /places\.html\?lang=ko#zoom\/pitts$/);
    assert.match(await page.locator('.end a').first().getAttribute('href'), /albums\.html\?lang=ko#pitts$/);
    console.log('Notebook photos, original aspect ratios, featured views, reading, translations and lightbox OK');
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
        await checkLanguageMenu(page);
        for (const name of ['landing', 'albums', 'places', 'about', '01_pitts']) {
            await page.goto(file(name));
            for (const lang of ['zh', 'ko', 'ja', 'en']) {
                await chooseLanguage(page, lang);
                assert.equal(await page.getAttribute('html','lang'), lang);
                assert.ok(await page.evaluate(() => {
                    const font = getComputedStyle(document.querySelector('.nav')).font;
                    return [...document.querySelectorAll('.language button')].every(el => getComputedStyle(el).font === font);
                }), name + ' language controls must match the navigation font');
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
        await checkNotebook(page);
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
        await phone.tap('.language-toggle');
        await phone.getByRole('menu').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
        const panel = await phone.getByRole('menu').boundingBox();
        assert.ok(panel.x >= 0 && panel.x + panel.width <= 375 && panel.y >= 87);
        await phone.tap('.language-toggle');
        await phone.evaluate(() => scrollTo(0, 750));
        await phone.waitForSelector('header.is-hidden');
        await phone.evaluate(() => scrollTo(0, 690));
        await phone.waitForFunction(() => document.querySelector('header').getBoundingClientRect().top === 0);
        const button = await phone.locator('.language-toggle').boundingBox();
        await phone.touchscreen.tap(button.x + 15, button.y + 20);
        await phone.getByRole('menu').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
        assert.equal(await phone.evaluate(() => scrollY), 690, 'Opening the menu should not scroll the album');
        // Tap actual screen coordinates so Playwright won't scroll the sticky header into view.
        const japanese = await phone.locator('.language-menu [lang=ja]').boundingBox();
        await phone.touchscreen.tap(japanese.x + 25, japanese.y + 20);
        assert.equal(await phone.getAttribute('html', 'lang'), 'ja');
        assert.ok(await phone.getByRole('menu').isHidden());
        await phone.evaluate(() => scrollTo(0, 0));
        await checkStickyHeader(phone);
        await phone.goto(file('places'));
        await phone.tap('button[data-region=CN]');
        await phone.tap('button[data-region=US]');
        await phone.tap('.postcard');
        await phone.tap('.contents a[href="#spring"]');
        await phone.locator('#spring .picture button').first().tap();
        await phone.waitForSelector('#print[open]');
        await phone.tap('#print .close');
        await phone.tap('#spring summary');
        assert.ok(await phone.isVisible('#spring .manuscript'));
        assert.equal(await phone.locator('.custom-cursor').count(), 0);
        assert.deepEqual(errors, []);
        console.log('Navigation, all regions, portraits, touch and reduced motion OK');
    } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
