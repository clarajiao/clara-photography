// Project once per destination. The coast, leader lines and pins share one
// transform, while text stays at reading size even when the map is zoomed.
function cityMap(layer, stops, preview) {
    const items = stops.map(stop => {
        const [lon, lat] = stop.location;
        const [x, y] = projectPlace(lon, lat);
        const name = site.t(stop.place || stop.name);
        const node = draw(layer, stop.id ? 'a' : 'g', {class: 'city'});
        if (stop.id) {
            node.setAttribute('href', albumLink(stop));
            preview(node, stop);
        } else {
            node.setAttribute('role', 'img');
            node.setAttribute('aria-label', name);
        }
        const line = draw(node, 'path', {});
        const pin = draw(node, 'circle', {r: 3.6});
        const hit = draw(node, 'rect', {fill: 'transparent'});
        const text = draw(node, 'text', {dy: '.32em'});
        text.textContent = name;
        return {stop, x, y, node, text, line, pin, hit, name};
    });
    const halo = draw(layer, 'circle', {class: 'city-halo', r: 8});
    const xs = items.map(p => p.x), ys = items.map(p => p.y);
    if (!items.length) {
        return {
            select,
            layout(w, h, selected, [x0, y0, x1, y1]) {
                const k = Math.min(w * .89 / (x1 - x0), h * .83 / (y1 - y0));
                return {k, dx: w / 2 - (x0 + x1) * k / 2, dy: h * .49 - (y0 + y1) * k / 2};
            }
        };
    }
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
    const spanX = Math.max(...xs) - Math.min(...xs);
    const spanY = Math.max(...ys) - Math.min(...ys);
    const left = items.filter(p => p.x < midX);
    const right = items.filter(p => p.x >= midX);

    function select(stop) {
        halo.style.display = 'none';
        for (const item of items) {
            if (item.stop === stop) {
                item.node.setAttribute('aria-current', 'location');
                halo.style.display = '';
                halo.setAttribute('cx', item.pin.getAttribute('cx'));
                halo.setAttribute('cy', item.pin.getAttribute('cy'));
            } else item.node.removeAttribute('aria-current');
        }
    }

    function layout(w, h, selected, bounds) {
        const compact = w < 600;
        const pad = compact ? 9 : 18;
        const room = compact ? 18 : 40;
        const bottom = h - (w <= 700 ? 24 : 78);
        const top = w <= 700 ? 18 : bounds ? 56 : 25;
        for (const p of items) {
            const label = compact && p.stop.short ? site.t(p.stop.short) : p.name;
            if (p.text.textContent !== label) p.text.textContent = label;
        }
        for (const p of items) p.width = p.text.getComputedTextLength();
        // Routes entirely in the eastern half can share one outer label column.
        const eastern = bounds && items.length >= 5 && Math.min(...xs) > (bounds[0] + bounds[2]) / 2;
        const margin = group => Math.max(w * (bounds ? .135 : .195), pad + room + Math.max(0, ...group.map(p => p.width)));
        const west = margin(eastern ? [] : left), east = margin(eastern ? items : right);
        const gapX = Math.min(...right.map(p => p.x)) - Math.max(...left.map(p => p.x));
        // On a wide itinerary with two dense coasts, use the empty inland space.
        const coasts = left.length >= 3 && right.length >= 6 && gapX > spanX * .42;
        const wrap = (coasts || eastern) && compact;
        // On a narrow map, put a short southern itinerary below the land.
        const southern = compact && bounds && items.length <= 4 &&
            Math.min(...ys) > (bounds[1] + bounds[3]) / 2;
        const usable = wrap ? w * .59 : Math.max(.25 * w, w - west - east);
        let k = Math.min(usable / spanX, h * (wrap ? .29 : .56) / spanY, w / 70);
        let dx = (wrap ? w / 2 : (west + w - east) / 2) - midX * k;
        let dy = h * (wrap ? .49 : .47) - midY * k;
        // Include the whole country, even if the journey only covers one coast.
        if (bounds) {
            const x0 = Math.min(bounds[0], ...xs), x1 = Math.max(bounds[2], ...xs);
            const y0 = Math.min(bounds[1], ...ys), y1 = Math.max(bounds[3], ...ys);
            const space = compact ? w * .78 : usable;
            const height = wrap ? (eastern ? .54 : .38) : .83;
            const mapHeight = southern ? h - 82 : h;
            k = Math.min(space / (x1 - x0), mapHeight * height / (y1 - y0));
            dx = (w + (compact ? 0 : west - east)) / 2 - (x0 + x1) * k / 2;
            dy = mapHeight * .49 - (y0 + y1) * k / 2;
        }
        for (const p of items) {
            p.cx = dx + p.x * k;
            p.cy = dy + p.y * k;
            p.pin.setAttribute('cx', p.cx);
            p.pin.setAttribute('cy', p.cy);
            p.node.classList.remove('inland');
        }
        // Neighboring stops may be a pixel apart. Keep both precise locations
        // but let the separate names be the targets instead of a shared dot.
        for (const p of items) {
            const crowded = items.some(q => p !== q && Math.hypot(q.cx - p.cx, q.cy - p.cy) < 8);
            p.node.classList.toggle('crowded', crowded);
        }
        if (southern) {
            const ordered = [...items].sort((a, b) => a.cx - b.cx);
            const y = Math.min(bottom - 42, Math.max(...ys) * k + dy + 49);
            ordered.forEach((p, i) => {
                const row = Math.min(i, items.length - 1 - i);
                const margin = Math.max(p.width + pad, w * (.27 + row * .13));
                const dir = i < items.length / 2 ? -1 : 1;
                placeLabel(p, dir, dir < 0 ? margin : w - margin, y + row * 42, 42);
            });
        } else if (wrap) {
            const sorted = [...items].sort((a, b) => a.x - b.x);
            const half = Math.ceil(items.length / 2);
            wrapLabels(sorted.slice(0, half), -1, w, h);
            wrapLabels(sorted.slice(half), 1, w, h);
        } else {
            function column(group, dir, inland = false) {
                if (!group.length) return;
                const edge = Math.max(...group.map(p => dir * p.cx));
                const limit = dir > 0 ? w - east : -west;
                const end = inland ? w * .49 : dir * Math.min(limit + room, edge + w * .13);
                const gap = Math.min(compact ? 34 : Math.max(34, w * .04), (bottom - top) / Math.max(1, group.length - 1));
                spreadLabels(group, top, bottom, gap);
                for (const p of group) {
                    if (inland) p.node.classList.add('inland');
                    placeLabel(p, dir, end, p.labelY, gap);
                }
            }
            if (!eastern) column(left, -1);
            const coast = [...(eastern ? items : right)].sort((a,b) => a.stop.location[0] - b.stop.location[0]);
            if (coasts && !bounds) column(coast.splice(0, Math.floor(coast.length / 2)), -1, true);
            column(coast, 1);
        }
        select(selected);
        return {dx, dy, k};
    }
    return { select, layout };
}

function placeLabel(p, dir, end, y, gap) {
    const {cx, cy, width, line, text, hit} = p;
    const stub = Math.min(15, Math.max(8, Math.abs(cx - end) * .29));
    line.setAttribute('d', 'M' + cx + ',' + cy + ' L' + (end - dir * stub) + ',' + y + 'H' + (end - dir * 5));
    text.setAttribute('x', end);
    text.setAttribute('y', y);
    text.setAttribute('text-anchor', dir > 0 ? 'start' : 'end');
    const height = Math.min(36, gap);
    hit.setAttribute('x', end - (dir > 0 ? 5 : width + 5));
    hit.setAttribute('y', y - height / 2);
    hit.setAttribute('width', width + 10);
    hit.setAttribute('height', height);
}

// On phones, fan the names out above and below the two coasts.
function wrapLabels(group, dir, w, h) {
    group.sort((a, b) => a.cy - b.cy);
    const rows = Math.ceil(group.length / 2);
    const gap = (h * .31 - 22) / (rows - 1);
    function stack(points, top) {
        points.sort((a, b) => dir * (a.x - b.x));
        points.forEach((p, i) => {
            // Make room for the next name where this line passes its row.
            const neighbor = points[i + 1]?.width || 0;
            const margin = Math.max(p.width + 7, w * (.42 - .106 * i), neighbor + w * .11);
            const y = top ? 20 + gap * i : h - 26 - gap * i;
            placeLabel(p, dir, dir < 0 ? margin : w - margin, y, gap);
        });
    }
    stack(group.slice(0, rows), true);
    stack(group.slice(rows), false);
}

// Center each run of overlapping names on its points, preserving north–south order.
function spreadLabels(group, top, bottom, gap) {
    group.sort((a, b) => a.cy - b.cy);
    const rows = [];
    for (const [i, p] of group.entries()) {
        let start = p.cy - gap * i, count = 1;
        while (rows.length && rows.at(-1).start > start) {
            const prev = rows.pop();
            start = (prev.start * prev.count + start * count) / (prev.count + count);
            count += prev.count;
        }
        rows.push({start, count});
    }
    let i = 0;
    for (const row of rows) {
        const y = Math.max(top, Math.min(row.start, bottom - gap * (group.length - 1)));
        for (let j = 0; j < row.count; j++, i++) group[i].labelY = y + i * gap;
    }
}
