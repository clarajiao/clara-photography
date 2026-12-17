const viewer = document.querySelector('.viewer');
const spread = document.querySelector('.spread');
const stopList = document.querySelector('.stops');
const archive = document.querySelector('#archive');
const backToAlbums = document.querySelector('.back-to-albums');
const locate = document.querySelector('.locate');
const picture = document.querySelector('.picture');

let currentTrip;
let series;
let current;
function renderFrame(frame) {
    current = frame;
    const { stop, photo } = frame;
    const { t } = site;
    const caption = t(photo?.caption || stop.caption || stop.trip.name);
    const name = t(stop.name);
    for (const link of stopList.children) {
        if (link.hash === '#' + stop.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    }
    locate.href = site.url('places.html#' + stop.id);
    locate.textContent = name + ' ↗';
    locate.title = t(site.copy.places);
    site.text('.caption', caption);
    picture.replaceChildren(visitArt(stop, photo));
    picture.setAttribute('aria-label', t(['Enlarge', '放大', '확대', '拡大']) + ' · ' + caption);
    const n = series.indexOf(frame) + 1;
    document.querySelectorAll('.turn').forEach(bar => {
        bar.hidden = series.length < 2;
        bar.querySelector('.counter').textContent = String(n).padStart(2, '0') + ' / ' + String(series.length).padStart(2, '0');
    });
    if (viewer.open) showLarge();
}
function showLarge() {
    site.text('.viewer-caption', site.t(current.stop.name) + ' · ' + document.querySelector('.caption').textContent);
    document.querySelector('.enlargement').replaceChildren(picture.firstChild.cloneNode(true));
}

function showTrip(trip, selected) {
    currentTrip = trip;
    series = tripFrames.filter(frame => frame.stop.trip === trip);
    site.text('#journey', trip.name);
    site.text('.when', visitDate(trip));
    const cover = document.getElementById('cover-' + trip.id);
    backToAlbums.href = cover ? '#' + cover.id : '#archive';
    const stops = visits.filter(stop => stop.trip === trip);
    stopList.replaceChildren();
    if (stops.length > 1) {
        for (const stop of stops) {
            const link = document.createElement('a');
            link.href = '#' + stop.id;
            link.textContent = site.t(stop.name);
            stopList.append(link);
        }
    } else {
        stopList.textContent = site.t(regions[trip.region].name);
    }
    renderFrame(selected || series.find(frame => frame.photo?.cover && frame.photo === frame.stop.preview) || series[0]);
}

function openRoute() {
    const frame = tripFrames.find(item => item.hash === location.hash);
    const trip = frame?.stop.trip || trips.find(item => '#' + item.id === location.hash);
    if (viewer.open) viewer.close();
    archive.hidden = Boolean(trip);
    spread.hidden = !trip;
    if (!trip) {
        // A direct cover link and browser Back both return to the album wall.
        const target = document.getElementById(location.hash.slice(1))
            || (currentTrip && document.getElementById('cover-' + currentTrip.id));
        if (target === archive) {
            window.scrollTo(0, 0);
        } else if (target && archive.contains(target)) {
            target.scrollIntoView({block: 'center'});
            if (currentTrip) target.focus({preventScroll: true});
        }
        currentTrip = current = series = null;
        return;
    }
    if (trip === currentTrip && frame) {
        renderFrame(frame);
    } else {
        showTrip(trip, frame);
        window.scrollTo(0, 0);
        document.querySelector('#journey').focus({preventScroll: true});
    }
}
window.addEventListener('hashchange', openRoute);
function turn(step) {
    const next = series[(series.indexOf(current) + step + series.length) % series.length];
    if (next === current) return;
    renderFrame(next);
    // Keep browser Back useful after flipping through multiple photos.
    try { history.replaceState(null, '', next.hash); } catch { location.hash = next.hash; }
}
document.querySelectorAll('.previous').forEach(button => button.onclick = () => turn(-1));
document.querySelectorAll('.next').forEach(button => button.onclick = () => turn(1));
picture.addEventListener('click', () => {
    viewer.showModal();
    showLarge();
});
viewer.querySelector('.close-viewer').onclick = () => viewer.close();
viewer.addEventListener('close', () => document.querySelector('.enlargement').replaceChildren());
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
// Only horizontal, single-finger swipes turn a page. Keep vertical scrolling and pinch zoom native.
for (const surface of [picture, document.querySelector('.enlargement')]) {
    let start;
    surface.addEventListener('touchstart', e => {
        start = e.touches.length === 1 ? e.touches[0] : null;
    }, { passive: true });
    surface.addEventListener('touchend', e => {
        if (!start || e.touches.length || series.length === 1) return;
        const dx = e.changedTouches[0].clientX - start.clientX;
        const dy = e.changedTouches[0].clientY - start.clientY;
        start = null;
        if (Math.abs(dx) < Math.max(45, 1.6 * Math.abs(dy))) return;
        if (e.cancelable) e.preventDefault();
        turn(dx < 0 ? 1 : -1);
    });
}
document.addEventListener('keydown', e => {
    if (!viewer.open && (!spread.contains(e.target) || e.target.tagName === 'SELECT')) return;
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowLeft') turn(-1);
    if (e.key === 'ArrowRight') turn(1);
});

site.onLanguage(() => {
    const close = site.t(['Close', '关闭', '닫기', '閉じる']);
    viewer.querySelector('.close-viewer').setAttribute('aria-label', close);
    viewer.setAttribute('aria-label', site.t(site.copy.albums));
    document.querySelectorAll('.previous').forEach(button =>
        button.setAttribute('aria-label', site.t(['Previous', '上一张', '이전', '前へ'])));
    document.querySelectorAll('.next').forEach(button =>
        button.setAttribute('aria-label', site.t(['Next', '下一张', '다음', '次へ'])));
    if (currentTrip) showTrip(currentTrip, current);
});
openRoute();
