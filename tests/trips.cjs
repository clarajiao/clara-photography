const assert = require('node:assert/strict');
const chooseLanguage = require('./language.cjs');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const sharp = require('sharp');
const fs = require('node:fs');
const url = (file, hash = '') => pathToFileURL(path.resolve('html/' + file + '.html')).href + '?lang=zh' + hash;

async function checkAlbumWall(page) {
    await page.waitForSelector('#archive .album');
    assert.equal(await page.locator('.spread').isVisible(), false);
    assert.equal(await page.locator('.recent,.journeys').count(), 0);
    const ids = await page.locator('.album').evaluateAll(nodes => nodes.map(n => n.id));
    assert.deepEqual(ids, [
        'cover-spain', 'cover-charleston', 'cover-japan', 'cover-las-vegas', 'cover-north-carolina',
        'cover-portugal', 'cover-san-jose', 'cover-quebec-city', 'cover-toronto',
        'cover-sicily', 'cover-greece', 'cover-chicago', 'cover-vancouver', 'cover-montreal',
        'pitts', 'boston', 'nyc', 'hk', 'barcelona', 'paris', 'italy'
    ]);
    const tripIds = ids.filter(id => id.startsWith('cover-'));
    const covers = await page.locator('.trip-cover img').evaluateAll(images =>
        images.map(img => img.getAttribute('src').split('/').pop()));
    assert.deepEqual(covers, ['madrid-tower.webp', 'charleston.webp', 'hitoyoshi-torii.webp',
        'page-glen-canyon.webp', 'durham-chapel.webp', 'rossio.webp',
        'south-bay.webp', 'quebec-umbrellas.webp', 'toronto-high-park.webp', 'taormina.webp', 'santorini.webp',
        'chicago-sunset.webp', 'vancouver-steam-clock.webp', 'montreal-flowers.webp']);
    const previews = await page.evaluate(() => visits.filter(s => s.preview).map(s => s.cover.split('/').pop()));
    assert.deepEqual(previews.sort(), [...covers, 'seville-vault.webp', 'malaga.webp', 'granada.webp',
        'kumamoto.webp', 'kyoto.webp', 'sintra.webp', 'porto-altar.webp', 'stanford.webp', 'athens-portico.webp'].sort());
    await page.locator('.album img').evaluateAll(images => Promise.all(images.map(img => {
        img.loading = 'eager';
        return img.decode();
    })));
    for (const width of [320, 390, 700, 701, 820, 1001, 1173, 1440]) {
        await page.setViewportSize({width, height: 800});
        for (const lang of ['en','zh','ko','ja']) {
            await chooseLanguage(page, lang);
            const layout = await page.evaluate(() => {
                const items = [...document.querySelectorAll('blockquote, .album')];
                const boxes = items.map(n => n.getBoundingClientRect());
                const bad = [];
                boxes.forEach((r, i) => {
                    if (!r.width || r.left < 0 || r.right > innerWidth) bad.push('bounds ' + i);
                    if (i && r.top <= boxes[i-1].top) bad.push('order ' + i);
                    boxes.slice(0, i).forEach((prev, j) => {
                        if (r.left < prev.right && r.right > prev.left && r.top < prev.bottom) bad.push([i,j]);
                    });
                });
                const [quote, first, second] = boxes;
                if (innerWidth > 700 && (quote.left <= first.right || second.left <= first.right
                    || first.top >= second.top || second.top >= first.bottom)) bad.push('opening');
                if (new Set(boxes.slice(8).map(b => Math.round(b.width))).size < 3) bad.push('uniform widths');
                return bad;
            });
            assert.deepEqual(layout, [], lang + ' at ' + width + 'px ' + JSON.stringify(layout));
        }
    }
    await page.setViewportSize({width:1280, height:830});
    await chooseLanguage(page, 'zh');
    for (const [index, id] of tripIds.entries()) {
        const cover = page.locator('#' + id);
        const src = await cover.locator('img').getAttribute('src');
        await cover.click();
        await page.waitForSelector('.picture img');
        assert.ok(!(await page.isVisible('#archive')));
        assert.equal(await page.getAttribute('.picture img','src'), src);
        assert.equal(await page.evaluate(() => currentTrip.id), id.slice(6));
        if (index % 2) await page.goBack();
        else await page.click('.back-to-albums');
        await page.waitForSelector('#archive:not([hidden])');
        const r = await cover.boundingBox();
        assert.ok(r.y >= 0 && r.y + r.height <= 830, id + ' should be in view after returning');
    }
    console.log(ids.length, 'covers newest first, scenic images, layout, links and return positions OK');
}

async function main() {
    const browser = await chromium.launch({channel:'chrome'});
    try {
        const errors = [];
        const page = await browser.newPage({ reducedMotion: 'reduce', viewport: {width: 1280, height: 830} });
        page.setDefaultTimeout(4000);
        page.on('pageerror', error => errors.push(error.message));
        await page.route(/^https?:/, r => { errors.push(r.request().url()); return r.abort(); });
        await page.goto(url('albums'));
        await checkAlbumWall(page);
        const stops = await page.evaluate(() => visits);
        assert.equal(new Set(stops.map(s => s.id)).size, stops.length);
        const photos = stops.flatMap(stop => stop.photos || []).flatMap(photo =>
            photo.files ? photo.files.map(file => ({ file, caption: photo.caption })) : [photo]);
        for (const {file, caption} of photos) {
            const m = await sharp('images/' + file).metadata();
            assert(!m.exif && !m.xmp && !m.iptc, file);
            assert.ok(caption && (typeof caption === 'string' || caption.length === 4));
        }
        for (const file of fs.readdirSync('images/trips')) {
            if (file.endsWith('.webp')) assert.ok(photos.some(p => p.file === 'trips/' + file), 'Unreferenced ' + file);
        }
        for (const stop of stops) {
            await page.goto(url('places', '#' + stop.id));
            await page.waitForFunction(id => featured?.id === id, stop.id);
            assert.equal(await page.locator('.callout text').textContent(), stop.name[1]);
            if (stop.preview) {
                assert.equal(await page.getAttribute('.postcard img', 'src'), '../images/' + stop.preview.file);
            } else {
                assert.equal(await page.locator('.postcard img').count(), 0, 'Unselected preview for ' + stop.id);
                assert.ok(await page.isVisible('.postcard .locator'));
            }
            await page.click('.postcard');
            await page.waitForSelector('.locate[href]');
            assert.equal(await page.getAttribute('.locate','href'), 'places.html?lang=zh#' + stop.id);
            const title = await page.textContent('h1');
            assert.equal(title, stop.trip.name[1]);
            if (stop.photos) {
                if (stop.photos[0].detailOnly) {
                    assert.ok(await page.isVisible('.picture .locator'));
                    assert.equal(await page.locator('.picture img').count(), 0);
                    await page.click('.spread .next');
                }
                for (const [n, photo] of stop.photos.entries()) {
                    if (n) await page.click('.spread .next');
                    const sources = (photo.files || [photo.file]).map(file => '../images/' + file);
                    const images = page.locator('.picture img');
                    assert.deepEqual(await images.evaluateAll(list => list.map(img => img.getAttribute('src'))), sources);
                    await images.evaluateAll(list => Promise.all(list.map(img => img.decode())));
                    if (photo.files) {
                        await page.click('.picture');
                        const sheet = await page.locator('dialog .tile-sheet').boundingBox();
                        assert.ok(Math.abs(sheet.width - sheet.height) <= 1 && sheet.width > 300);
                        assert.equal(await page.locator('dialog .tile-sheet img').count(), 9);
                        await page.keyboard.press('Escape');
                    }
                }
            } else assert.ok(await page.locator('.picture .locator').isVisible());
        }
        console.log(stops.length, 'map and album links,', photos.length, 'decoded photos with metadata removed');
        for (const width of [320, 390, 820, 861, 1280]) {
            await page.setViewportSize({width,height:820});
            for (const lang of ['en','zh','ko','ja']) {
                await chooseLanguage(page, lang);
                const results = await page.evaluate(() => {
                    const failed = [];
                    for (const trip of trips) {
                        showTrip(trip);
                        if (document.documentElement.scrollWidth > innerWidth || picture.offsetHeight < 100) failed.push(trip.id);
                    }
                    return failed;
                });
                assert.deepEqual(results, [], lang + ' at ' + width + 'px');
            }
        }
        await page.goto(url('albums', '#las-vegas'));
        await page.click('.back-to-albums');
        await page.waitForSelector('#archive:not([hidden])');
        assert.equal(await page.evaluate(() => location.hash), '#cover-las-vegas');
        for (const [id, route] of [['japan', 'japan/hitoyoshi'], ['las-vegas', 'las-vegas/page'], ['north-carolina', 'north-carolina/durham'], ['chicago', 'chicago']]) {
            assert.equal(await page.getAttribute('#cover-' + id, 'href'), '#' + route);
        }
        await page.goto(url('albums','#portugal/lisbon/2'));
        await page.click('.picture');
        await page.keyboard.press('ArrowRight');
        assert.match(await page.getAttribute('dialog img','src'), /lisbon-arch/);
        await page.keyboard.press('Escape');
        await chooseLanguage(page, 'ko');
        assert.equal(await page.textContent('.caption'), photos.find(p => p.file.includes('lisbon-arch')).caption[2]);
        await page.click('.stops a[href="#portugal/porto"]');
        await page.click('.locate[href$="#portugal/porto"]');
        await page.waitForSelector('.postcard[href$="#portugal/porto"]');
        assert.equal(await page.textContent('.callout text'), '포르투');
        assert.equal(await page.getAttribute('.postcard', 'href'), 'albums.html?lang=ko#portugal/porto');
        await page.click('.postcard');
        await page.waitForSelector('.picture img[src$="porto-tiles.webp"]');
        assert.equal(await page.getAttribute('html','lang'),'ko');
        assert.equal(await page.textContent('h1'), '포르투갈');
        const phone = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:750}});
        await phone.goto(url('albums'));
        await phone.tap('#cover-charleston');
        await phone.waitForFunction(() => currentTrip?.id === 'charleston');
        await phone.tap('.picture');
        const dev = await phone.context().newCDPSession(phone);
        for (const [type,x] of [['touchStart',300], ['touchMove',180], ['touchMove',90], ['touchEnd',0]]) {
            await dev.send('Input.dispatchTouchEvent', {type,touchPoints:x ? [{x,y:370}] : []});
        }
        await phone.waitForFunction(() => current.photo.file.endsWith('charleston-street.webp'), null, {timeout:3500});
        await phone.tap('.close-viewer');
        assert.ok(!await phone.locator('dialog').isVisible());
        assert.deepEqual(errors, []);
        console.log('Trip details in four languages, lightbox, keyboard, mobile swipes and map return OK');
    } finally { await browser.close(); }
}
main().catch(e => {console.error(e);process.exitCode = 1;});
