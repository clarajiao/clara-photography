// Country view and close-ups have independent projections. Keep both mounted
// for reversible transitions; the inactive surface never takes taps or focus.
function localViews(frame, change) {
    const surface = frame.querySelector('.country-surface');
    const scenes = frame.querySelector('.local-scenes');
    const choices = frame.querySelector('.local-choices');
    const borderKey = frame.querySelector('.border-key');
    const waterKey = frame.querySelector('.river-key');
    const names = {
        bay: ['Bay Area', '旧金山湾区', '베이 에어리어', 'ベイエリア'],
        nc: ['North Carolina', '北卡罗来纳', '노스캐롤라이나', 'ノースカロライナ']
    };
    let views = [];
    let current;
    const t = site.t;
    const viewport = surface.parentElement;
    const magnifier = {key:'detail'};
    const factor = 2.2;
    let pan = [0, 0], drag, tap, lastTouch = -Infinity;

    // A second, free zoom works anywhere on a country map. The normalized
    // translation remains valid when the viewport rotates or goes fullscreen.
    function move(x, y) {
        const limit = (factor-1)/2;
        pan = [x, y].map(v => Math.min(limit, Math.max(-limit, v)));
        magnifier.away = 'translate(' + pan[0]*100 + '%,' + pan[1]*100 + '%) scale(' + factor + ')';
        if (current === magnifier) surface.style.transform = magnifier.away;
    }
    function magnify(x, y) {
        const r = viewport.getBoundingClientRect();
        move((.5 - (x-r.left)/r.width)*factor, (.5 - (y-r.top)/r.height)*factor);
        change(magnifier.key);
    }
    const background = e => frame.classList.contains('mapped') && !e.target.closest('button,a');
    viewport.addEventListener('dblclick', e => {
        if (!background(e) || e.timeStamp-lastTouch < 500) return;
        if (current) change('');
        else magnify(e.clientX, e.clientY);
    });
    viewport.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0 || !background(e)) { tap = null; return; }
        drag = {id:e.pointerId, x:e.clientX, y:e.clientY, pan};
    });
    viewport.addEventListener('pointermove', e => {
        if (drag?.id !== e.pointerId) return;
        const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
        if (Math.hypot(dx,dy) < 6 && !drag.moving) return;
        drag.moving = true;
        if (current !== magnifier) return;
        if (!viewport.hasPointerCapture(e.pointerId)) {
            viewport.setPointerCapture(e.pointerId);
            surface.classList.add('dragging');
        }
        move(drag.pan[0]+dx/viewport.clientWidth, drag.pan[1]+dy/viewport.clientHeight);
    });
    function endDrag(e) {
        if (drag?.id !== e.pointerId) return;
        const touch = !drag.moving && e.pointerType === 'touch' && e.type === 'pointerup';
        drag = null;
        surface.classList.remove('dragging');
        if (!touch) { tap = null; return; }
        lastTouch = e.timeStamp;
        if (tap && e.timeStamp-tap.timeStamp < 320 && Math.hypot(e.clientX-tap.clientX, e.clientY-tap.clientY)<28) {
            tap = null;
            if (current) change('');
            else magnify(e.clientX,e.clientY);
        } else tap = e;
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('lostpointercapture', endDrag);
    frame.addEventListener('keydown', e => {
        if (!frame.classList.contains('mapped') || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === '-' && current) change('');
        else if (e.key === '+' && !current) {
            const pin = document.activeElement.closest('.city')?.querySelector('circle');
            const r = (pin || viewport).getBoundingClientRect();
            magnify(r.left+r.width/2, r.top+r.height/2);
        } else if (current === magnifier && e.key.startsWith('Arrow')) {
            e.preventDefault();
            const [dx,dy] = {ArrowLeft:[1,0], ArrowRight:[-1,0], ArrowDown:[0,-1], ArrowUp:[0,1]}[e.key];
            move(pan[0]+dx*.18,pan[1]+dy*.18);
        }
    });
    surface.addEventListener('focusin', e => {
        if (current !== magnifier || !e.target.matches(':focus-visible')) return;
        const box = (e.target.querySelector('text') || e.target).getBoundingClientRect();
        const r = viewport.getBoundingClientRect();
        if (box.left<r.left || box.right>r.right || box.top<r.top+45 || box.bottom>r.bottom-45) {
            move(pan[0]+.5-((box.left+box.right)/2-r.left)/r.width,pan[1]+.5-((box.top+box.bottom)/2-r.top)/r.height);
        }
    });

    function makeButton(parent, className, label, key) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        button.dataset.area = key;
        button.setAttribute('aria-controls', 'local-' + key);
        button.setAttribute('aria-label', label);
        button.addEventListener('click', () => change(current?.key === key ? '' : key));
        parent.append(button);
        return button;
    }

    function build(key, stops) {
        const data = localAtlas[key];
        const {lon, lat, width, height, W, H} = data;
        const name = t(names[key]);
        const label = t(['Zoom in', '局部放大', '확대', '拡大']) + ' · ' + name;
        const group = stops.filter(s => s.id && Math.abs(s.location[0]-lon) < width*.32 &&
            Math.abs(s.location[1]-lat) < height*.32);
        if (group.length < 2) return;
        const choice = makeButton(choices, 'local-choice', label, key);
        choice.textContent = name;
        const pin = makeButton(surface, 'local-pin', label, key);
        // The two buttons perform the same action. Keep one tab stop per group.
        pin.tabIndex = -1;
        choice.addEventListener('pointerenter', () => pin.classList.add('hint'));
        choice.addEventListener('pointerleave', () => pin.classList.remove('hint'));
        const scene = document.createElement('section');
        scene.className = 'local-scene';
        scene.id = 'local-' + key;
        scene.setAttribute('aria-label', name);
        scene.inert = true;
        const plate = document.createElement('div');
        plate.className = 'local-plate';
        plate.style.aspectRatio = W + '/' + H;
        for (const layer of ['land', 'borders', 'water']) {
            const image = new Image();
            image.alt = '';
            image.draggable = false;
            image.className = 'local-' + layer;
            image.src = '../images/atlas-' + key + '-' + layer + '.webp';
            // Start decoding at country scale so the first zoom doesn't block
            // on several large transparent layers.
            image.decode().catch(() => {});
            plate.append(image);
        }
        const links = new Map();
        for (const stop of group) {
            const a = document.createElement('a');
            a.href = albumLink(stop);
            a.className = 'local-stop';
            a.style.left = 100 * (.5 + (stop.location[0]-lon)/width) + '%';
            a.style.top = 100 * (.5 - (stop.location[1]-lat)/height) + '%';
            const caption = document.createElement('span');
            caption.textContent = t(stop.place || stop.name);
            a.append(caption);
            a.classList.toggle('north', stop.location[1] >= lat);
            bindPreview(a, stop);
            links.set(stop, a);
            plate.append(a);
        }
        const scale = document.createElement('span');
        scale.className = 'local-scale';
        const km = key === 'bay' ? 5 : 20;
        scale.style.width = 100 * km / (width*111.32*Math.cos(lat*Math.PI/180)) + '%';
        scale.textContent = km + t([' km', ' 公里', ' km', ' km']);
        plate.append(scale);
        scene.append(plate);
        scenes.append(scene);
        const points = group.map(s => projectPlace(...s.location));
        const mean = axis => points.reduce((n, pt) => n + pt[axis], 0) / points.length;
        return {key, name, label, scene, choice, pin, links, group, x:mean(0), y:mean(1)};
    }

    function prepare(code, stops) {
        // Language switches rebuild the label nodes. Don't replay a flight.
        if (current) {
            frame.classList.add('setting-view');
            requestAnimationFrame(() => frame.classList.remove('setting-view'));
        }
        current = null;
        surface.style.transform = '';
        surface.inert = false;
        frame.classList.remove('local-open', 'magnified');
        tap = drag = null;
        surface.classList.remove('dragging');
        surface.querySelectorAll('.local-pin').forEach(pin => pin.remove());
        scenes.replaceChildren();
        choices.replaceChildren();
        views = code === 'US' ? Object.keys(localAtlas).map(key => build(key, stops)).filter(Boolean) : [];
        choices.hidden = !views.length;
        choices.setAttribute('aria-label', t(['Local maps','局部地图','지역 지도','地域地図']));
    }

    function fit({dx, dy, k}, w, h) {
        for (const v of views) {
            const x = dx + v.x*k, y = dy + v.y*k;
            v.pin.style.left = x + 'px';
            v.pin.style.top = y + 'px';
            // The country pin and the incoming detail move along the same axis.
            const offset = 'translate(' + (x-w/2) + 'px,' + (y-h/2) + 'px)';
            v.scene.style.setProperty('--origin', offset);
            v.away = 'translate(' + (w/2-x)*2.6 + 'px,' + (h/2-y)*2.6 + 'px) scale(2.6)';
            if (current === v) surface.style.transform = v.away;
        }
    }

    function show(key, selected) {
        if (key === 'detail' && !magnifier.away) move(0,0);
        const next = key === magnifier.key ? magnifier : views.find(v => v.key === key);
        if (surface.contains(document.activeElement)) next?.choice?.focus({preventScroll:true});
        if (current?.scene?.contains(document.activeElement)) current.choice.focus({preventScroll:true});
        current = next;
        surface.inert = !!next?.scene;
        surface.style.transform = next?.away || '';
        frame.classList.toggle('local-open', !!next?.scene);
        frame.classList.toggle('magnified', next === magnifier);
        borderKey.textContent = next?.scene ? t(['Counties','县界','카운티','郡界']) : t(['Borders','省州界线','행정 경계','行政区境']);
        waterKey.textContent = next?.scene ? t(['Water','水系','수계','水系']) : t(['Rivers','主要河流','주요 하천','主な河川']);
        for (const v of views) {
            const open = v === next;
            v.choice.setAttribute('aria-pressed', open);
            v.choice.setAttribute('aria-label', open ? t(['Zoom out','缩小','축소','縮小']) + ' · ' + v.name : v.label);
            v.scene.inert = !open;
            v.scene.classList.toggle('open', open);
        }
        if (next?.scene && !next.links.has(selected)) showPreview(next.group.find(s => s.preview) || next.group[0], true);
        else select(selected);
    }

    function select(stop) {
        for (const v of views) {
            v.pin.classList.toggle('selected', v.links.has(stop));
            for (const [s, link] of v.links) {
                if (s === stop) link.setAttribute('aria-current','location');
                else link.removeAttribute('aria-current');
            }
        }
        if (current?.links?.has(stop)) rememberView();
    }
    return {prepare, fit, show, select, get active() { return current?.key || ''; }};
}
