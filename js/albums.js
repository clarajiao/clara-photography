const covers = document.querySelector('.covers');

// A cover and its first visible photograph use the same deep link as the viewer.
const tripFrames = visits.flatMap(stop => {
    const photos = stop.photos || [];
    const slides = !photos.length || photos[0].detailOnly ? [null, ...photos] : photos;
    return slides.map((photo, n) => ({
        stop, photo, hash: '#' + stop.id + (n ? '/' + (n + 1) : '')
    }));
});
const tripCovers = [];
for (const trip of trips) {
    const frame = tripFrames.find(f => f.stop.trip === trip && f.photo?.cover === true && f.stop.preview === f.photo);
    if (!frame) continue; // The map keeps all stops, including trips without a chosen cover.
    tripCovers.push({
        id: 'cover-' + trip.id, name: trip.name, trip, page: trip.page, hash: trip.page ? null : frame.hash,
        cover: frame.photo.file, alt: frame.photo.caption || trip.name
    });
}

// Sort by the end of the visit, independent of the display language and file order.
function lastMonth(album) {
    const [year, start = 0, end = start] = album.trip ? album.trip.date : album.end;
    return year * 100 + end;
}
const wall = [...albums, ...tripCovers].sort((a, b) => lastMonth(b) - lastMonth(a));
const cards = wall.map(album => {
    const card = document.createElement(album.page || album.hash ? 'a' : 'figure');
    card.id = album.id;
    card.className = 'album';
    if (album.trip) card.classList.add('trip-cover');
    if (album.hash) {
        card.href = album.hash;
        card.addEventListener('click', event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            // Back should land on this cover, even after browsing another trip.
            try { history.replaceState(null, '', '#' + card.id); } catch { /* Local files */ }
        });
    }
    const label = document.createElement('span');
    const image = new Image();
    image.decoding = 'async';
    image.loading = 'lazy';
    image.src = '../images/' + album.cover;
    card.append(label, image);
    covers.append(card);
    return { album, card, label, image };
});

site.onLanguage(() => {
    const separator = ['zh', 'ja'].includes(site.lang) ? '，' : ', ';
    for (const { album, card, label, image } of cards) {
        const date = album.trip ? visitDate(album.trip) : site.t(album.date);
        const when = document.createElement('span');
        when.className = 'album-date';
        when.textContent = date;
        label.replaceChildren(site.t(album.name) + separator, when);
        image.alt = site.t(album.alt);
        if (album.page) card.href = site.url(album.page);
    }
});
