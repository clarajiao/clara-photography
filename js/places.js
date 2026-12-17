const svg = document.querySelector('.world');
const frame = document.querySelector('.map-frame');
const zoom = frame.querySelector('.zoom');
const controls = document.querySelector('.regions');
const detail = document.querySelector('.route');
const callout = document.querySelector('.callout');
const mapWindow = frame.querySelector('.map-window');
const cityLayer = frame.querySelector('.cities');
const showDetails = terrainDetails(frame, svg.querySelector('.geography'));
const atlas = frame.closest('.atlas');
const expand = frame.querySelector('.expand');
const annotation = frame.querySelector('.annotation');
const local = localViews(frame, changeArea);
let requestedArea = '';
for (const [code, name] of Object.entries(atlasOnly)) regions[code] ??= { name };
let cities;
let showPreview;
const buttons = new Map();
const paths = new Map();
const pins = new Map();
let activeRegion = 'US';
let closeUp = false;
let featured;

function draw(parent, tag, attrs) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    parent.append(node);
    return node;
}

// Project the reference lines and photographs with the same function as the coast.
const grid = svg.querySelector('.grid');
function meridian(start, end, point) {
    const line = [];
    for (let degrees = start; degrees <= end; degrees += 2) {
        line.push(projectPlace(...point(degrees)).map(n => n.toFixed(1)).join(','));
    }
    draw(grid, 'polyline', {points: line.join(' ')});
}
for (let lon = -180; lon <= 180; lon += 20) meridian(-60, 90, lat => [lon, lat]);
for (let lat = -60; lat <= 80; lat += 20) meridian(-180, 180, lon => [lon, lat]);

const land = svg.querySelector('.land');
for (const [code, d] of Object.entries(worldShapes)) {
    if (!d) continue;
    const path = draw(land, 'path', {d, 'fill-rule': 'evenodd'});
    if (regions[code]) {
        path.id = 'land-' + code;
        if (geography[code] && !groupFor(code).length) path.classList.add('geographic-only');
        path.dataset.region = code;
        paths.set(code, path);
    }
}
draw(land, 'path', {class: 'lakes', d: lakeShapes});
const oceans = [
    [176, 303, ['Pacific Ocean', '太平洋', '태평양', '太平洋']],
    [552, 416, ['Atlantic Ocean', '大西洋', '대서양', '大西洋']],
    [848, 413, ['Indian Ocean', '印度洋', '인도양', 'インド洋']]
].map(([x, y, name]) => ({ name, node: draw(svg.querySelector('.seas'), 'text', {x, y}) }));

function groupFor(code) {
    return [...albums, ...visits].filter(a => a.region === code);
}
function stopsFor(code) {
    return [...groupFor(code), ...(regions[code].stops || [])];
}
function firstAlbum(code, preferred = regions[code].start) {
    const group = groupFor(code);
    return group.find(a => a.id === preferred) || group.find(a => a.page && a.cover) || group[0];
}
function position(code, album) {
    return projectPlace(...(album?.location || regions[code].location));
}

const markers = svg.querySelector('.markers');
for (const code of Object.keys(regions)) {
    const album = firstAlbum(code, regions[code].marker);
    if (album || !geography[code]) {
        const [cx, cy] = position(code, album);
        pins.set(code, draw(markers, 'circle', {cx, cy, r: 5, 'data-region': code}));
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.region = code;
    button.setAttribute('aria-controls', 'route');
    if (!atlasOnly[code] || album) controls.append(button);
    buttons.set(code, button);
    for (const el of [button, pins.get(code), paths.get(code)].filter(Boolean)) {
        el.addEventListener('click', () => {
            if (!atlas.classList.contains('expanded') && scrollY > 0) window.scrollTo(0, 0);
            const showCities = stopsFor(code).length > 1 || !!geography[code];
            if (activeRegion === code) {
                if (local.active && el === button) changeArea('');
                else if (!closeUp && showCities) toggleZoom();
                return;
            }
            requestedArea = '';
            activeRegion = code;
            closeUp ||= showCities;
            renderRoute();
            rememberView();
        });
        el.addEventListener('pointerenter', () => highlight(code, true));
        el.addEventListener('pointerleave', () => highlight(code, false));
        el.addEventListener('focus', () => highlight(code, true));
        el.addEventListener('blur', () => highlight(code, false));
    }
}

function highlight(code, enabled) {
    paths.get(code)?.classList.toggle('preview', enabled);
    buttons.get(code).classList.toggle('preview', enabled);
}

function rememberView() {
    const id = featured?.id || activeRegion;
    const prefix = local.active && local.active !== 'detail' ? 'local/' + local.active + '/' : closeUp ? 'zoom/' : '';
    try { history.replaceState(null, '', '#' + prefix + id); } catch { /* Local files */ }
}

function bindPreview(node, stop) {
    node.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showPreview(stop); });
    node.addEventListener('focus', () => showPreview(stop));
}

let fittedWidth, fittedHeight;
function fitCities() {
    const {width, height} = mapWindow.getBoundingClientRect();
    // Measure the layout box, not the animated country transform. Rotation or
    // fullscreen may change the viewport while a local scene is open.
    const base = getComputedStyle(annotation);
    const baseWidth = parseFloat(base.width), baseHeight = parseFloat(base.height);
    fittedWidth = width;
    fittedHeight = height;
    const {dx, dy, k} = cities.layout(width, height, featured, geography[activeRegion]?.bounds);
    local.fit({dx, dy, k}, width, height);
    svg.style.setProperty('--map-unit', 1 / k);
    svg.style.transform = 'translate(' + (dx + (baseWidth-width)/2) + 'px,' + (dy + (baseHeight-height)/2) +
        'px) scale(' + k * 1200 / baseWidth + ')';
}
function resizeCities() {
    svg.classList.add('resizing');
    fitCities();
    requestAnimationFrame(() => svg.classList.remove('resizing'));
}
new ResizeObserver(([entry]) => {
    const {width, height} = entry.contentRect;
    if (cities && (width !== fittedWidth || height !== fittedHeight)) resizeCities();
}).observe(mapWindow);

function focusMap(zooming = false) {
    const stops = stopsFor(activeRegion).filter(stop => stop.location);
    const multiple = stops.length > 1;
    const detail = closeUp && geography[activeRegion];
    local.prepare(closeUp ? activeRegion : null, stops);
    frame.classList.toggle('close', closeUp);
    frame.classList.toggle('mapped', closeUp && (multiple || !!detail));
    frame.classList.toggle('detailed', !!detail);
    showDetails(detail ? activeRegion : null);
    zoom.setAttribute('aria-pressed', closeUp);
    zoom.querySelector('span').textContent = site.t(closeUp
        ? ['World map', '世界地图', '세계 지도', '世界地図']
        : multiple ? ['View cities', '查看城市', '도시 보기', '都市を表示']
        : ['Zoom in', '放大地图', '확대', '拡大する']);
    const leavingCities = Boolean(cities) && !closeUp;
    cityLayer.replaceChildren();
    cities = null;
    if (closeUp && (multiple || detail)) {
        cityLayer.setAttribute('aria-label', site.t(regions[activeRegion].name));
        cities = cityMap(cityLayer, stops, bindPreview);
        fitCities();
        local.show(requestedArea, featured);
        if (local.active) zoom.querySelector('span').textContent = site.t(regions[activeRegion].name);
        return;
    }
    const region = regions[activeRegion];
    if (!featured && geography[activeRegion]) {
        svg.style.transform = 'none';
        callout.replaceChildren();
        return;
    }
    const [x, y] = position(activeRegion, featured);
    const scale = closeUp ? (region.zoom || 4.8) : 1;
    const dx = closeUp ? 600 - scale * x : 0;
    const dy = closeUp ? 280 - scale * y : 0;
    svg.style.transform = 'translate(' + (dx / 12) + '%, ' + (dy / 5.6) + '%) scale(' + scale + ')';
    const label = site.t(featured?.place || featured?.name || region.name);
    // In the overview tuck the name into open water, away from the European pins.
    const pacific = activeRegion === 'CA' && featured?.location[0] < -110;
    const left = !closeUp && (pacific || ['ES', 'PT', 'FR'].includes(activeRegion) || x > 990);
    const dir = left ? -1 : 1;
    const end = closeUp ? 55 : ({ FR: -12, US: 70, CA: pacific ? 48 : -42, CN: 40, ES: 80, TW: 22 }[activeRegion] ?? 55);
    const arm = closeUp ? 44 : ({ CN: 27, US: 26, CA: pacific ? 17 : 56, ES: 65, FR: 45 }[activeRegion] ?? 42);
    callout.classList.toggle('tracking', zooming && !leavingCities);
    callout.style.transform = 'translate(' + (x * scale + dx) + 'px,' + (y * scale + dy) + 'px)';
    const target = document.createElementNS(svg.namespaceURI, 'g');
    if (leavingCities || (closeUp && !zooming)) target.classList.add('wait-for-map');
    draw(target, 'path', {d: 'M0,0 l' + (dir * arm) + ',' + end + 'h' + (dir * 20)});
    draw(target, 'circle', {class: 'halo', r: 14});
    draw(target, 'circle', {class: 'center', r: 5});
    const text = draw(target, 'text', {x: dir * (arm + 30), y: end + 6, 'text-anchor': left ? 'end' : 'start'});
    text.textContent = label;
    callout.replaceChildren(target);
}
function changeArea(key) {
    requestedArea = key;
    local.show(key, featured);
    zoom.querySelector('span').textContent = local.active
        ? site.t(regions[activeRegion].name) : site.t(['World map', '世界地图', '세계 지도', '世界地図']);
    rememberView();
}
function toggleZoom() {
    if (local.active) return changeArea('');
    if (cityLayer.contains(document.activeElement)) zoom.focus({preventScroll: true});
    closeUp = !closeUp;
    focusMap(true);
    rememberView();
}
zoom.addEventListener('click', toggleZoom);
function nameExpand() {
    expand.title = site.t(atlas.classList.contains('expanded')
        ? ['Exit full screen', '退出全屏', '전체 화면 종료', '全画面を終了']
        : ['Full screen', '全屏地图', '전체 화면', '全画面']);
    expand.setAttribute('aria-label', expand.title);
}
function toggleExpanded() {
    const on = atlas.classList.toggle('expanded');
    if (cities) resizeCities();
    expand.setAttribute('aria-pressed', on);
    for (const el of document.querySelectorAll('header, footer, .route, .local-credit')) el.inert = on;
    nameExpand();
    if (!on) expand.focus({preventScroll: true});
}
expand.addEventListener('click', toggleExpanded);
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (local.active) changeArea('');
    else if (atlas.classList.contains('expanded')) toggleExpanded();
    else if (closeUp) toggleZoom();
});

function albumLink(album) {
    return site.url(album.page || 'albums.html#' + album.id);
}

function renderRoute() {
    const { t, copy } = site;
    const region = regions[activeRegion];
    for (const [code, button] of buttons) {
        const selected = code === activeRegion;
        button.setAttribute('aria-pressed', selected);
        paths.get(code)?.classList.toggle('selected', selected);
        pins.get(code)?.classList.toggle('selected', selected);
    }
    if (featured?.region !== activeRegion) featured = firstAlbum(activeRegion);
    const content = document.createElement('div');
    content.className = 'route-content';
    const title = document.createElement('h1');
    title.textContent = t(region.name);
    content.append(title);
    const postcard = document.createElement('a');
    postcard.className = 'postcard';
    const links = new Map();
    let request = 0;
    async function showAlbum(album, immediate) {
        const ticket = ++request;
        let img;
        if (album.trip) img = visitArt(album, album.preview);
        else {
            img = new Image();
            img.alt = t(album.alt);
            img.src = '../images/' + album.cover;
        }
        if (!immediate && postcard.isConnected && img.decode) {
            try { await img.decode(); } catch { return; }
            if (request !== ticket || !postcard.isConnected) return;
        }
        featured = album;
        for (const [entry, link] of links) {
            if (entry === album) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        }
        postcard.href = albumLink(album);
        const caption = document.createElement('span');
        if (album.trip) {
            const date = document.createElement('small');
            date.textContent = visitDate(album.trip);
            caption.append(date);
        }
        caption.append(t(album.page ? copy.open : copy.cover) + ' ↗');
        postcard.replaceChildren(img, caption);
        if (cities) {
            cities.select(album);
            local.select(album);
        }
        else if (postcard.isConnected) focusMap();
    }
    showPreview = (stop, immediate = false) => {
        if (stop === featured) request++;
        else showAlbum(stop, immediate);
    };
    const list = document.createElement('ul');
    for (const stop of stopsFor(activeRegion)) {
        const row = document.createElement('li');
        const label = document.createElement(stop.id ? 'a' : 'span');
        label.textContent = t(stop.place || stop.name);
        if (stop.id) {
            links.set(stop, label);
            label.href = albumLink(stop);
            label.title = t(stop.page ? copy.open : copy.cover);
            bindPreview(label, stop);
        }
        row.append(label);
        list.append(row);
    }
    if (featured) {
        showAlbum(featured);
        content.append(postcard);
    }
    focusMap();
    if (list.children.length > 6) list.className = 'long-route';
    if (list.children.length) content.append(list);
    detail.hidden = !featured && !list.children.length && !!geography[activeRegion];
    if (!detail.hidden && !featured && !list.children.length) {
        const pending = document.createElement('p');
        pending.textContent = t(['Photos to come.', '照片整理中。', '사진을 정리하고 있어요.', '写真を整理中です。']);
        content.append(pending);
    }
    detail.replaceChildren(content);
}

function readSelection() {
    const hash = location.hash.slice(1);
    const area = hash.match(/^local\/(bay|nc)\//);
    requestedArea = area?.[1] || '';
    closeUp = !!area || hash.startsWith('zoom/');
    const id = area ? hash.slice(area[0].length) : closeUp ? hash.slice(5) : hash;
    featured = [...albums, ...visits].find(album => album.id === id);
    activeRegion = featured?.region || (Object.hasOwn(regions, id) ? id : 'US');
}
readSelection();
window.addEventListener('hashchange', () => {
    readSelection();
    renderRoute();
});

site.onLanguage(() => {
    nameExpand();
    controls.setAttribute('aria-label', site.t(site.copy.places));
    for (const [code, button] of buttons) button.textContent = site.t(regions[code].name);
    for (const {node, name} of oceans) node.textContent = site.t(name);
    renderRoute();
});
