// Build once with node tools/atlas.cjs <directory containing the three datasets>.
// See 更新指南.md for the data sources. Nothing is fetched at runtime.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.join(__dirname, '..');
const source = process.argv[2];
if (!source) throw new Error('Provide the Natural Earth and ETOPO5 source directory.');
const features = name => JSON.parse(fs.readFileSync(path.join(source, name + '.json'))).features;

// A gently bowed graticule. The exact same projection locates the journal pins.
function projectPlace(lon, lat) {
    const x = 600 + 3.29 * lon * Math.cos(lat * .61 * Math.PI / 180);
    const y = 322 - 3.48 * lat * (1 + .12 * (lon / 180) ** 2);
    return [x, y];
}

// Simplify after projection so the error is measured in map units.
function simplify(points, tolerance) {
    const keep = new Set([0, points.length - 1]);
    function visit(start, end) {
        const [x0, y0] = points[start];
        const dx = points[end][0] - x0, dy = points[end][1] - y0;
        let limit = tolerance ** 2;
        let split;
        for (let i = start + 1; i < end; i++) {
            const x = points[i][0] - x0, y = points[i][1] - y0;
            const t = Math.min(1, Math.max(0, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
            const distance = (x - t * dx) ** 2 + (y - t * dy) ** 2;
            if (distance > limit) { limit = distance; split = i; }
        }
        if (split === undefined) return;
        keep.add(split);
        visit(start, split);
        visit(split, end);
    }
    visit(0, points.length - 1);
    return points.filter((_, i) => keep.has(i));
}

function pathData(points) {
    // Relative coordinates in tenths of a unit keep the paths compact.
    let result = '', x = 0, y = 0;
    points.forEach(([px, py], index) => {
        const u = Math.round(px * 10), v = Math.round(py * 10);
        if (!index) result += 'M' + u + ',' + v + 'l';
        else result += (index > 1 ? ' ' : '') + (u - x) + ',' + (v - y);
        x = u; y = v;
    });
    return result;
}

function draw(geometry, tolerance = .18) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    let result = '';
    for (const polygon of polygons) {
        for (const ring of polygon) {
            const points = simplify(ring.map(p => projectPlace(...p)), tolerance);
            if (points.length < 4) continue;
            result += pathData(points.slice(0, -1)) + 'Z';
        }
    }
    return result;
}

// Internal boundaries, river courses and hover areas can be updated separately
// from the global relief. Web pages load only the simplified local paths.
if (process.argv.includes('--details')) {
    const details = {};
    const codes = {};
    for (const {properties: p, geometry} of features('50m_admin_1_states_provinces')) {
        codes[p.adm0_a3] = p.iso_a2;
        const country = details[p.iso_a2] ??= {
            bounds: [Infinity, Infinity, -Infinity, -Infinity], states: [], borders: '', rivers: [], lakes: ''
        };
        const en = p.iso_3166_2 === 'US-DC' ? p.name : p.name_en || p.name;
        country.states.push({name: [en, p.name_zh || en, p.name_ko || en, p.name_ja || en], d: draw(geometry)});
        // Frame the contiguous US and avoid crossing the antimeridian in Russia.
        if (['US-AK', 'US-HI'].includes(p.iso_3166_2)) continue;
        const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
        for (const ring of rings) for (const [lon, lat] of ring) {
            if (p.iso_a2 === 'RU' && lon < 0) continue;
            const [x, y] = projectPlace(lon, lat);
            const b = country.bounds;
            b[0] = Math.min(b[0], Math.floor(x)); b[1] = Math.min(b[1], Math.floor(y));
            b[2] = Math.max(b[2], Math.ceil(x)); b[3] = Math.max(b[3], Math.ceil(y));
        }
    }
    const lines = g => (g.type === 'LineString' ? [g.coordinates] : g.coordinates)
        .map(line => simplify(line.map(p => projectPlace(...p)), .09)).filter(line => line.length > 1);
    for (const {properties: p, geometry} of features('50m_admin_1_states_provinces_lines')) {
        details[codes[p.ADM0_A3]].borders += lines(geometry).map(pathData).join('');
    }
    // Lake centerlines connect the reaches on opposite sides of a reservoir.
    for (const {properties: p, geometry} of features('50m_rivers_lake_centerlines')) {
        if (!p.name || p.name.includes('Canal')) continue;
        const name = ({'Chang Jiang': 'Yangtze', 'Heilong Jiang': 'Amur'})[p.name] || p.name;
        const paths = lines(geometry);
        for (const country of Object.values(details)) {
            const [l, t, r, b] = country.bounds;
            const d = paths.filter(line => line.some(([x, y]) => l <= x && x <= r && t <= y && y <= b))
                .map(pathData).join('');
            if (!d) continue;
            const river = country.rivers.find(r => r.name === name);
            if (river) {
                river.d += d;
                river.major ||= p.scalerank <= 3;
            } else country.rivers.push({name, major: p.scalerank <= 3, d});
        }
    }
    for (const {properties: p, geometry} of features('50m_lakes')) {
        if (p.min_zoom <= 3) continue; // Already in the base map.
        const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
        for (const country of Object.values(details)) {
            const [l, t, r, b] = country.bounds;
            for (const ring of rings) {
                const [x, y] = projectPlace(...ring[0]);
                if (l <= x && x <= r && t <= y && y <= b) {
                    country.lakes += draw({type: 'Polygon', coordinates: [ring]}, .06);
                }
            }
        }
    }
    const note = '// Natural Earth 1:50m, public domain. Generated by tools/atlas.cjs --details.\n';
    fs.writeFileSync(path.join(root, 'data/geography.js'), note + 'const geography = ' + JSON.stringify(details) + ';\n');
    return;
}

const countries = {};
for (const {properties: p, geometry} of features('countries')) {
    const key = p.ISO_A2_EH === '-99' ? p.ADM0_A3 : p.ISO_A2_EH;
    if (key !== 'AQ') countries[key] = (countries[key] || '') + draw(geometry);
}
const lakes = features('lakes').filter(f => f.properties.min_zoom <= 3).map(f => draw(f.geometry)).join('');
const output = [
    '// Generated by tools/atlas.cjs from Natural Earth 1:50m, public domain.',
    projectPlace.toString(),
    'const worldShapes = ' + JSON.stringify(countries, null, 2) + ';',
    'const lakeShapes = ' + JSON.stringify(lakes) + ';'
];
fs.writeFileSync(path.join(root, 'data/world.js'), output.join('\n') + '\n');

// Convert NOAA ETOPO5 elevations (signed 16-bit metres, 5 arc-minute samples)
// to a neutral hillshade. Sea level is mid-gray for soft-light blending.
const grid = fs.readFileSync(path.join(source, 'ETOPO5.DOS'));
if (grid.length !== 4320 * 2160 * 2) throw new Error('Unexpected ETOPO5 dimensions');
function height(x, y) {
    const col = (4320 + x) % 4320;
    return Math.max(0, grid.readInt16LE(2 * (y * 4320 + col)));
}
function shade(lon, lat) {
    if (Math.abs(lon) > 180 || lat > 85 || lat < -57) return 128;
    const x = Math.round(lon * 12), y = Math.round((90 - lat) * 12);
    const h = height(x, y);
    if (!h) return 128;
    const slope = (height(x + 1, y) - height(x - 1, y)) * .65 +
        height(x, y + 1) - height(x, y - 1);
    return 128 + 112 * Math.tanh(slope / 415) + Math.min(13, h / 185);
}
const width = 2880, rows = 1344;
const pixels = Buffer.alloc(width * rows);
for (let j = 0; j < rows; j++) {
    const v = (322 - (j + .5) / 2.4) / 3.48;
    for (let i = 0; i < width; i++) {
        const u = ((i + .5) / 2.4 - 600) / 3.29;
        let lat = v, lon = u;
        for (let pass = 0; pass < 6; pass++) {
            lon = u / Math.cos(lat * .61 * Math.PI / 180);
            lat = v / (1 + .12 * (lon / 180) ** 2);
        }
        pixels[j * width + i] = shade(lon, lat);
    }
}
sharp(pixels, {raw: {width, height: rows, channels: 1}})
    .webp({ quality: 82 }).toFile(path.join(root, 'images/atlas-relief.webp'))
    .then(info => console.log(Object.keys(countries).length, 'regions,', info.size, 'bytes of relief'))
    .catch(err => { console.error(err); process.exitCode = 1; });
