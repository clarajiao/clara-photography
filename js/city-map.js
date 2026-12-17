// The pins share the terrain's transform. Names stay at reading size in the
// overlay, with their own hit areas even when two pins are only pixels apart.
function cityMap(layer, stops, preview) {
    const items = stops.map(stop => {
        const [x, y] = projectPlace(...stop.location);
        const name = site.t(stop.place || stop.name);
        const node = draw(layer, stop.id ? 'a' : 'g', {class: 'city', 'aria-label': name});
        if (stop.id) {
            node.setAttribute('href', albumLink(stop));
            preview(node, stop);
        } else node.setAttribute('role', 'img');
        const pin = draw(node, 'circle', {r: 3.5});
        const hit = draw(node, 'rect', {class: 'hit', rx: 2, fill: 'transparent'});
        const text = draw(node, 'text', {'text-anchor': 'middle'});
        return {stop, x, y, name, node, text, pin, hit};
    });
    const halo = draw(layer, 'circle', {class: 'city-halo', r: 7.5});

    function select(stop) {
        halo.style.display = 'none';
        for (const item of items) {
            if (item.stop === stop) {
                item.node.setAttribute('aria-current', 'location');
                halo.style.display = '';
                halo.setAttribute('cx', item.cx);
                halo.setAttribute('cy', item.cy);
            } else item.node.removeAttribute('aria-current');
        }
    }

    function layout(w, h, selected, bounds) {
        const small = w <= 700;
        const top = !small && bounds ? 53 : 10;
        const bottom = h - (small ? 10 : 54);
        const xs = items.map(p => p.x), ys = items.map(p => p.y);
        if (bounds) {
            xs.push(bounds[0], bounds[2]);
            ys.push(bounds[1], bounds[3]);
        }
        const x0 = Math.min(...xs), x1 = Math.max(...xs);
        const y0 = Math.min(...ys), y1 = Math.max(...ys);
        const k = bounds
            ? Math.min(w * .89 / (x1 - x0), h * .83 / (y1 - y0))
            : Math.min(w * .66 / (x1 - x0), (bottom - top) * .71 / (y1 - y0), w / 70);
        const dx = (w - (x0 + x1) * k) / 2;
        const dy = (bounds ? h * .49 : (top + bottom) / 2) - (y0 + y1) * k / 2;

        for (const p of items) {
            const name = w < 740 && p.stop.short ? site.t(p.stop.short) : p.name;
            if (p.text.textContent !== name) p.text.textContent = name;
            p.cx = dx + p.x * k;
            p.cy = dy + p.y * k;
        }
        for (const p of items) {
            const box = p.text.getBBox();
            p.width = box.width;
            p.height = box.height;
            p.baseline = Number(p.text.getAttribute('y')) - box.y - box.height / 2;
            p.nearest = Math.min(...items.filter(q => p !== q).map(q => Math.hypot(q.cx - p.cx, q.cy - p.cy)));
        }
        const terrain = layer.parentNode.querySelector('.land .selected');
        const lakes = layer.parentNode.querySelector('.land .lakes');
        function onLand(x, y) {
            const point = new DOMPoint((x - dx) * 10 / k, (y - dy) * 10 / k);
            return terrain.isPointInFill(point) && !lakes.isPointInFill(point);
        }
        const pins = items.map(p => ({x: p.cx, y: p.cy, w: 7, h: 7, pin: true}));
        // Reserve space for the closest pairs first. On phones also try sweeping
        // across the map, so the last name in a cluster isn't pushed far away.
        let bestCost = Infinity;
        function arrange(compare) {
            const order = [...items].sort(compare);
            const placed = [...pins];
            let cost = 0;
            for (const p of order) {
                const box = placeName(p, placed, w, top, bottom, onLand);
                cost += box.cost ** 2;
                if (cost >= bestCost) return;
                placed.push(box);
            }
            bestCost = cost;
            order.forEach((p, i) => p.box = placed[pins.length + i]);
        }
        arrange((a, b) => a.nearest - b.nearest || b.width - a.width);
        if (small && items.some(p => p.nearest < 24)) {
            arrange((a, b) => a.cx - b.cx);
            arrange((a, b) => a.cy - b.cy);
            arrange((a, b) => b.cy - a.cy);
            arrange((a, b) => b.cx - a.cx);
        }
        for (const {node, text, pin, hit, cx, cy, box, nearest, baseline} of items) {
            node.classList.toggle('crowded', nearest < 8);
            node.classList.toggle('inland', box.inland);
            node.style.transformOrigin = cx + 'px ' + cy + 'px';
            pin.setAttribute('cx', cx);
            pin.setAttribute('cy', cy);
            text.setAttribute('x', box.x);
            text.setAttribute('y', box.y + baseline);
            hit.setAttribute('x', box.x - box.w);
            hit.setAttribute('y', box.y - box.h);
            hit.setAttribute('width', 2 * box.w);
            hit.setAttribute('height', 2 * box.h);
        }
        select(selected);
        return {dx, dy, k};
    }
    return {select, layout};
}

// For each natural text alignment try the height of the pin, then the nearest
// free space above or below a neighbouring name. Bounds use half extents.
function placeName(p, obstacles, width, top, bottom, onLand) {
    const w = p.width / 2 + 6, h = Math.max(12, p.height / 2 + 3);
    const margin = w + 5;
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    let best, cost = Infinity;
    function tryColumn(x) {
        const edges = obstacles.filter(b => Math.abs(x - b.x) < w + b.w);
        const levels = [p.cy, p.cy - h, p.cy + h];
        for (const b of edges) levels.push(b.y - b.h - h, b.y + b.h + h);
        for (const level of levels) {
            const y = clamp(level, top + h, bottom - h);
            if (edges.some(b => Math.abs(y - b.y) < h + b.h - .01)) continue;
            const dx = Math.abs(x - p.cx), dy = Math.abs(y - p.cy);
            const distance = Math.hypot(Math.max(0, dx - w), Math.max(0, dy - h));
            let base = distance + dy * .22 + dx * .04;
            if (base >= cost) continue;
            // In a cluster, prefer the side facing away from nearby pins.
            for (const b of obstacles) {
                if (!b.pin) continue;
                const sx = b.x - p.cx, sy = b.y - p.cy;
                const gap = Math.hypot(sx, sy);
                if (gap > 0 && gap < 44) {
                    const toward = (sx * (x - p.cx) + sy * (y - p.cy)) / gap;
                    base += Math.min(8, Math.max(0, toward - gap / 2) * .7);
                } else if (gap >= 44 && Math.abs(b.x - x) < w + 15 && Math.abs(b.y - y) < h + 7) {
                    base += 5;
                }
            }
            if (base >= cost) continue;
            // Prefer a clear patch of land or water to straddling the coast.
            const edge = p.width * .45;
            const samples = [onLand(x - edge, y), onLand(x, y), onLand(x + edge, y)];
            if (width >= 600) samples.push(onLand(x - edge, y - 5), onLand(x + edge, y + 5));
            const land = samples.filter(Boolean).length;
            const coast = land > 0 && land < samples.length;
            const score = base + (coast ? (width < 600 ? 3 : 14) : 0);
            if (score < cost) {
                best = {x, y, w, h, cost: score, inland: land > samples.length / 2};
                cost = score;
            }
        }
    }
    for (const delta of [w + 7, -w - 7, 0, w - 8, 8 - w, w + 14, -w - 14]) {
        tryColumn(clamp(p.cx + delta, margin, width - margin));
    }
    if (cost > 17) {
        for (const b of obstacles) {
            tryColumn(clamp(b.x + b.w + w, margin, width - margin));
            tryColumn(clamp(b.x - b.w - w, margin, width - margin));
        }
    }
    return best || {x: clamp(p.cx, margin, width - margin), y: clamp(p.cy + h + 8, top + h, bottom - h), w, h, cost: 1000};
}
