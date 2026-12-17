// From the site root, with Playwright and Chrome: node tests/places.cjs
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const chooseLanguage = require('./language.cjs');

const file = pathToFileURL(path.resolve('html/places.html')).href;

async function checkTerrain(page) {
    await page.setViewportSize({ width: 1512, height: 832 });
    await page.goto(file + '?lang=en');
    const atlas = page.locator('.atlas');
    const world = await page.locator('.world').boundingBox();
    assert.ok(world.width > page.viewportSize().width * .95, 'Overview fills the page');
    const projected = coords => page.evaluate(point => {
        const p = new DOMPoint(...projectPlace(...point)).matrixTransform(document.querySelector('.world').getScreenCTM());
        return [p.x, p.y];
    }, coords);
    const note = page.locator('.map-note');
    for (const [code, count, point, name, river] of [
        ['US', 51, [-100, 39], 'Kansas', 'Mississippi River'],
        ['CA', 13, [-114, 54], 'Alberta', 'Mackenzie River'],
        ['CN', 31, [90, 41], 'Xinjiang', 'Yangtze River']
    ]) {
        assert.equal(await page.locator('.geography path').count(), 0);
        await page.mouse.click(...await projected(point));
        assert.equal(await page.locator('.district').count(), count);
        assert.ok((await page.locator('.borders').getAttribute('d')).length > 500);
        assert.equal(await page.locator('#country-clip use').getAttribute('href'), '#land-' + code);
        await page.mouse.move(...await projected(point));
        assert.ok((await note.textContent()).endsWith(name));
        const water = page.locator('.river[data-feature="' + river + '"] .river-hit');
        const riverPoint = await water.evaluate(path => {
            for (let t = 1; t < 100; t++) {
                const p = path.getPointAtLength(path.getTotalLength() * t / 100).matrixTransform(path.getScreenCTM());
                if (document.elementFromPoint(p.x, p.y) === path) return [p.x, p.y];
            }
        });
        assert.ok(riverPoint, river + ' is on visible land');
        await page.mouse.move(...riverPoint);
        assert.ok((await note.textContent()).endsWith(river));
        if (code === 'CA') {
            assert.ok(await page.locator('.route').isVisible());
            assert.equal(await page.locator('.markers [data-region=CA]').count(), 1);
            assert.deepEqual((await page.locator('.city text').allTextContents()).sort(),
                ['Montréal', 'Québec City', 'Toronto', 'Vancouver']);
            assert.equal(await page.textContent('.city[aria-current] text'), 'Toronto');
            assert.deepEqual(await page.evaluate(checkCities), []);
        }
        await page.click('.zoom');
    }
    await page.click('button[data-region=US]');
    await page.click('.expand');
    assert.deepEqual(await atlas.boundingBox(), {x: 0, y: 0, ...page.viewportSize()});
    await page.setViewportSize({width: 667, height: 375});
    await page.waitForFunction(() => fittedWidth === innerWidth && fittedHeight === mapWindow.getBoundingClientRect().height);
    assert.deepEqual(await page.evaluate(checkCities, true), []);
    await page.keyboard.press('Escape');
    assert.equal(await page.getAttribute('.expand', 'aria-pressed'), 'false');
    assert.equal(await page.getAttribute('.zoom', 'aria-pressed'), 'true');
    console.log('Full-width atlas, US, Canadian and Chinese borders, river hit testing and landscape mode OK');
}

async function checkLocal(page, phone) {
    await page.goto(file + '?lang=en#zoom/pitts');
    const frame = page.locator('.map-frame');
    const city = page.locator('.local-scene.open [aria-current]');
    const layer = page.locator('.local-scene.open');
    const expand = page.locator('.expand');
    const back = page.locator('.zoom');
    await page.locator('.local-pin[data-area=bay]').click();
    assert.equal(await city.textContent(), 'San José');
    assert.equal(await layer.locator('a').count(), 2);
    await layer.locator('a[href$="/stanford"]').hover();
    await page.waitForSelector('.local-scene.open [aria-current][href$="/stanford"]');
    assert.equal(new URL(page.url()).hash, '#local/bay/san-jose/stanford');
    await page.reload();
    assert.equal(await city.textContent(), 'Stanford');
    await chooseLanguage(page, 'zh');
    assert.equal(await city.textContent(), '斯坦福');
    await page.click('.local-choice[data-area=nc]');
    assert.deepEqual((await layer.locator('a').allTextContents()).sort(), ['罗利','达勒姆','格林斯伯勒'].sort());
    for (const key of ['river','border']) {
        await page.click('.' + key + '-key');
        const img = layer.locator(key === 'river' ? '.local-water' : '.local-borders');
        assert.equal(await img.evaluate(el => getComputedStyle(el).opacity), '0');
        await page.click('.' + key + '-key');
        await img.evaluate(el => el.decode());
        assert.ok(await img.evaluate(el => +getComputedStyle(el).opacity > 0 && el.naturalWidth > 1000));
    }
    await expand.click();
    await page.setViewportSize({width:667, height:375});
    await page.waitForFunction(() => fittedWidth === innerWidth && fittedHeight === mapWindow.getBoundingClientRect().height);
    await page.keyboard.press('Escape');
    assert.equal(await expand.getAttribute('aria-pressed'), 'true');
    assert.equal(await layer.count(), 0);
    assert.deepEqual(await page.evaluate(checkCities), []);
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:1200,height:800});
    await page.goto(file + '?lang=en#zoom/CA');
    const area = page.locator('.map-window');
    const rect = await area.boundingBox();
    const x = rect.x+rect.width*.45, y = rect.y+rect.height*.48;
    await page.mouse.dblclick(x,y);
    assert.ok(await frame.evaluate(el => el.classList.contains('magnified')));
    const before = await page.locator('.country-surface').boundingBox();
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+135,y,{steps:5});
    await page.mouse.up();
    assert.ok((await page.locator('.country-surface').boundingBox()).x > before.x + 100);
    await back.click();
    assert.deepEqual(await page.evaluate(checkCities), []);
    assert.equal(await back.getAttribute('aria-pressed'),'true');
    await phone.goto(file + '?lang=ja#zoom/US');
    await phone.tap('.local-pin[data-area=nc]');
    await phone.tap('.local-scene.open a[href$="/durham"] span');
    await phone.waitForURL(url => url.href.endsWith('albums.html?lang=ja#north-carolina/durham'));
    await phone.goBack();
    await phone.waitForSelector('#local-nc.open');
    await phone.tap('.zoom');
    assert.equal(await phone.locator('.city').count(), 14);
    await phone.goto(file + '?lang=ko#zoom/CA');
    for (const zoomed of [true,false]) {
        await phone.touchscreen.tap(180,310);
        await phone.touchscreen.tap(180,310);
        assert.equal(await phone.locator('.magnified').count(), Number(zoomed));
    }
    console.log('Local map shortcuts, water, boundaries, language, rotation, keyboard, double click, pan and touch OK');
}

// Check the actual SVG text boxes and projected coordinates after layout.
function checkCities(sweep) {
    if (sweep) {
        const issues = [];
        for (const lang of ['en','zh','ja','ko']) {
            document.querySelector('.language-toggle').click();
            document.querySelector('.language-menu button[lang=' + lang + ']').click();
            for (const code of ['US','CA','CN','IT','ES','PT','GR','JP']) {
                document.querySelector('button[data-region=' + code + ']').click();
                for (const issue of checkCities()) issues.push([lang, code, issue]);
            }
        }
        return issues;
    }
    const map = document.querySelector('.map-window').getBoundingClientRect();
    const matrix = document.querySelector('.world').getScreenCTM();
    const zoom = document.querySelector('.zoom').getBoundingClientRect();
    const stops = [...document.querySelectorAll('.route li > *')];
    const items = [...document.querySelectorAll('.city')];
    const errors = [];
    const overlap = (a,b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    if (!items.length || items.length !== stops.length) errors.push('Missing places');
    const boxes = [];
    const targets = [];
    for (const [i, item] of items.entries()) {
        const text = item.querySelector('text');
        const label = text.textContent;
        const bounds = text.getBoundingClientRect();
        if (bounds.width < 1 || bounds.left < map.left || bounds.right > map.right ||
            bounds.top < map.top || bounds.bottom > map.bottom) errors.push(label + ' outside map');
        if (overlap(bounds, zoom)) errors.push(label + ' under zoom');
        for (const [prev, name] of boxes) if (overlap(bounds, prev)) errors.push(name + ' overlaps ' + label);
        boxes.push([bounds, label]);
        if (item.querySelector('path, line, polyline')) errors.push(label + ' has a leader line');
        if (items.some(city => overlap(bounds, city.querySelector('circle').getBoundingClientRect()))) {
            errors.push(label + ' covering a city marker');
        }
        const target = item.querySelector('.hit').getBoundingClientRect();
        if (target.height < 23.99) errors.push(label + ' tap area too small');
        for (const [prev, name] of targets) {
            const dx = Math.min(prev.right, target.right) - Math.max(prev.left, target.left);
            const dy = Math.min(prev.bottom, target.bottom) - Math.max(prev.top, target.top);
            if (dx > .01 && dy > .01) errors.push(name + ' shares a tap area with ' + label);
        }
        targets.push([target, label]);
        if (item.getAttribute('href') !== stops[i].getAttribute('href')) errors.push('Wrong album for ' + label);
        const stop = stopsFor(activeRegion)[i];
        const point = new DOMPoint(...projectPlace(...stop.location)).matrixTransform(matrix);
        const dot = item.querySelector('circle').getBoundingClientRect();
        if (Math.hypot(dot.x + dot.width/2 - point.x, dot.y + dot.height/2 - point.y) > 1) {
            errors.push(label + ' not aligned to terrain');
        }
        if (dot.x < map.left || dot.right > map.right || dot.y < map.top || dot.bottom > map.bottom) {
            errors.push(label + ' pin outside map');
        }
    }
    return errors;
}

(async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
        const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.setDefaultTimeout(4000);
        await page.route(/^https?:/, r => r.abort());
        await page.goto(file);
        const us = page.locator('path[data-region="US"]');
        const region = code => page.locator('button[data-region="' + code + '"]').click();
        const zoom = page.locator('button.zoom');
        const settle = () => page.locator('.world').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
        assert.equal(await us.count(), 1);
        const pin = page.locator('.callout text');
        assert.equal(await pin.textContent(), 'Pittsburgh');
        await page.locator('.route li a').nth(1).hover();
        await page.waitForFunction(() => document.querySelector('.callout text').textContent === 'New York City');
        assert.ok((await page.locator('.postcard').getAttribute('href')).endsWith('#nyc'));

        // Select a new country by clicking the actual US mainland in the overview.
        await region('FR');
        const point = await us.evaluate(path => {
            const p = new DOMPoint(...projectPlace(-98, 39)).matrixTransform(path.ownerSVGElement.getScreenCTM());
            return { x: p.x, y: p.y };
        });
        await page.mouse.click(point.x, point.y);
        await page.mouse.move(10, 10);
        assert.equal(await us.evaluate(el => el.classList.contains('selected')), true);
        await settle();
        assert.equal(await page.locator('.city text').count(), 14);
        assert.equal(await page.locator('g.city').count(), 2);
        assert.deepEqual(await page.evaluate(checkCities), []);
        const transform = () => page.locator('.world').evaluate(el => el.style.transform);
        const before = await transform();
        const current = page.locator('.city[aria-current] text');
        const nyc = page.locator('.city[href$="#nyc"]');
        await nyc.locator('text').hover();
        await page.waitForSelector('.postcard[href$="#nyc"]');
        assert.equal(await current.textContent(), 'New York City');
        await page.locator('.route li a[href$="#san-jose"]').hover();
        await page.waitForSelector('.city[aria-current][href$="#san-jose"]');
        assert.equal(await transform(), before, 'Changing previews must not move the map');
        await nyc.focus();
        await page.waitForSelector('.city[aria-current][href$="#nyc"]');
        await page.keyboard.press('Escape');
        assert.equal(await zoom.getAttribute('aria-pressed'), 'false');
        assert.ok(await zoom.evaluate(el => document.activeElement === el));
        await zoom.click();
        await settle();
        const top = async () => (await page.locator('.map-window').boundingBox()).y;
        const usTop = await top();
        await region('CN');
        assert.equal(await top(), usTop, 'Switching regions should not move the atlas');
        await settle();
        assert.ok(await page.locator('.world').evaluate(el => el.getBoundingClientRect().width > 2 * el.clientWidth));
        assert.deepEqual(await page.evaluate(checkCities), []);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await region('FR');
        const aligned = () => page.evaluate(() => {
            const dot = document.querySelector('.center').getBoundingClientRect();
            const bounds = document.querySelector('.map-window').getBoundingClientRect();
            return Math.abs(dot.x + dot.width/2 - (bounds.x + bounds.width/2)) < 1
                && Math.abs(dot.y + dot.height/2 - (bounds.y + bounds.height/2)) < 1;
        });
        assert.ok(await aligned(), 'Zoom centers a single destination');
        await page.setViewportSize({ width: 375, height: 760 });
        assert.ok(await aligned(), 'Single destination remains centered on a phone');
        await zoom.click();
        for (const lang of ['zh', 'ja', 'ko', 'en']) {
            await chooseLanguage(page, lang);
            for (const code of ['FR','US','CA','CN','IT','ES','PT','TW']) {
                await region(code);
                if (await zoom.getAttribute('aria-pressed') === 'true') await zoom.click();
                const label = await pin.boundingBox();
                const bounds = await page.locator('.map-window').boundingBox();
                assert.ok(label.x >= bounds.x && label.x + label.width <= bounds.x + bounds.width, lang + ' ' + code + ' overview label');
            }
        }
        await region('US');
        for (const width of [320, 375, 390, 600, 768, 861, 1173, 1440, 1512]) {
            await page.setViewportSize({ width, height: 800 });
            // Reselecting the active language no longer redraws the map. Wait for its ResizeObserver.
            await page.waitForFunction(() => fittedWidth === document.querySelector('.map-window').getBoundingClientRect().width);
            const findings = await page.evaluate(checkCities, true);
            assert.deepEqual(findings, [], width + 'px ' + JSON.stringify(findings));
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        }
        await page.goto(file + '?lang=zh#zoom/spain/granada');
        assert.equal(await current.textContent(), '格拉纳达');
        await page.click('.language-toggle');
        await page.keyboard.press('Escape');
        assert.equal(await zoom.getAttribute('aria-pressed'), 'true');
        await chooseLanguage(page, 'en');
        assert.equal(await current.textContent(), 'Granada');
        assert.equal(new URL(page.url()).hash, '#zoom/spain/granada');
        await chooseLanguage(page, 'zh');
        await page.locator('.city[href$="#spain/madrid"] text').click();
        await page.waitForURL(url => url.href.endsWith('albums.html?lang=zh#spain/madrid'));
        await page.goBack();
        assert.equal(await page.locator('.city').count(), 5);
        await checkTerrain(page);
        const phone = await browser.newPage({ viewport: {width:375,height:780}, isMobile:true, hasTouch:true, reducedMotion:'reduce' });
        await phone.goto(file);
        await phone.tap('.zoom');
        await phone.tap('.city[href$="#san-jose/stanford"] text');
        await phone.waitForURL(url => url.href.endsWith('albums.html?lang=en#san-jose/stanford'), {timeout: 4000});
        await phone.goto(file + '?lang=zh#zoom/CA');
        await phone.tap('.river-key');
        assert.equal(await phone.getAttribute('.river-key', 'aria-pressed'), 'false');
        assert.ok(await phone.locator('.river-hit').first().isHidden());
        const province = await phone.evaluate(() => {
            const p = new DOMPoint(...projectPlace(-114, 54)).matrixTransform(document.querySelector('.world').getScreenCTM());
            return [p.x, p.y];
        });
        await phone.touchscreen.tap(...province);
        assert.match(await phone.textContent('.map-note'), /阿尔伯塔/);
        await phone.tap('.river-key');
        await phone.tap('.border-key');
        assert.ok(await phone.locator('.borders').isHidden());
        assert.ok(await phone.locator('.course').first().isVisible());
        assert.equal(await phone.textContent('.city[aria-current] text'), '多伦多');
        await phone.tap('.city[href$="#montreal"] text');
        await phone.waitForURL(url => url.href.endsWith('albums.html?lang=zh#montreal'), {timeout: 4000});
        await checkLocal(page, phone);
        assert.deepEqual(errors, []);
        console.log('Offline map, previews, zoom, touch, 8 multi-stop regions × 4 languages × 9 widths OK');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
