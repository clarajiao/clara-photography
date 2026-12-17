// Render the same artwork in the album and its smaller atlas preview.
function visitArt(stop, photo) {
    if (photo?.files) {
        const sheet = document.createElement('span');
        sheet.className = 'tile-sheet';
        sheet.setAttribute('role', 'img');
        sheet.setAttribute('aria-label', site.t(photo.caption));
        for (const file of photo.files) {
            const tile = new Image();
            tile.src = '../images/' + file;
            tile.alt = '';
            sheet.append(tile);
        }
        return sheet;
    }
    if (photo) {
        const img = new Image();
        img.src = '../images/' + photo.file;
        img.alt = site.t(photo.caption);
        return img;
    }
    const [lon, lat] = stop.location;
    const [x, y] = projectPlace(lon, lat);
    const scale = { US: 6.6, JP: 10, IT: 12, ES: 15, PT: 15 }[stop.region] || 9;
    const point = (a, b) => {
        const [u, v] = projectPlace(a, b);
        return [Math.round(450 + (u - x) * scale), Math.round(310 + (v - y) * scale)].join(',');
    };
    let lines = '';
    for (let a = -180; a <= 180; a += 5) {
        if (Math.abs(a - lon) >= 55) continue;
        for (let d = -24; d <= 24; d += 3) lines += (d === -24 ? 'M' : 'L') + point(a, lat + d);
    }
    for (let b = -60; b <= 90; b += 5) {
        if (Math.abs(b - lat) >= 22) continue;
        for (let d = -45; d <= 45; d += 3) lines += (d === -45 ? 'M' : 'L') + point(lon + d, b);
    }
    const coord = Math.abs(lat).toFixed(2) + '° ' + (lat >= 0 ? 'N' : 'S') + '   ' +
        Math.abs(lon).toFixed(2) + '° ' + (lon >= 0 ? 'E' : 'W');
    const sheet = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sheet.setAttribute('viewBox', '0 0 900 620');
    sheet.setAttribute('class', 'locator');
    sheet.setAttribute('role', 'img');
    sheet.setAttribute('aria-label', site.t(site.copy.places) + ' · ' + site.t(stop.name));
    // Only locally generated SVG path data and numbers enter this template.
    sheet.innerHTML = `
        <svg width="900" height="620" overflow="hidden">
        <rect width="900" height="620" fill="#843b32"/>
        <g transform="translate(450 310) scale(${scale}) translate(${-x} ${-y})">
            <g transform="scale(.1)" fill="#d4a084" stroke="#7f4234" stroke-width="1.25" fill-rule="evenodd">
                <path d="${Object.values(worldShapes).join('')}"/>
                <path fill="#f5d9ae" d="${worldShapes[stop.region]}"/>
                <path fill="#843b32" d="${lakeShapes}"/>
            </g>
            <image href="../images/atlas-relief.webp" width="1200" height="560" style="mix-blend-mode:soft-light"/>
        </g>
        <path d="${lines}" stroke="#54201b" opacity=".24" fill="none" stroke-width="1.5"/>
        <g transform="translate(450 310)" stroke="#581611" fill="none" stroke-width="2">
            <circle r="41" stroke-dasharray="1 5.44" stroke-width="5"/>
            <circle r="28"/>
            <path d="M-58 0H-18M18 0H58M0 -58V-18M0 18V58"/>
            <circle r="10" fill="#5c1715" stroke="#ffedcc" stroke-width="3"/>
        </g>
        <rect x="19" y="19" width="862" height="582" stroke="#fff1cd" stroke-width="2" opacity=".7" fill="none"/>
        <g fill="#fff1cd" text-anchor="middle" font-family="Georgia, serif">
            <rect x="274" y="537" width="352" height="47" fill="#621d18" opacity=".92"/>
            <text y="568" x="450" font-size="22" letter-spacing="2" xml:space="preserve">${coord}</text>
        </g>
        </svg>`;
    return sheet;
}
