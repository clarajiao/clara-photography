// Shared album detail page. Each album loads its own notebook data before this script.
(() => {
    const { album, location: area, opening, chapters, portrait } = notebook;
    const root = document.querySelector('main');
    const viewer = document.querySelector('#print');
    const { t } = site;
    const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
    const pad = n => String(n).padStart(2, '0');
    const people = ['Portraits', '人像', '인물', '人物'];
    const stops = portrait ? [...chapters, portrait] : chapters;
    let density = new URL(location.href).searchParams.get('density') === 'compact' ? 'compact' : 'roomy';
    let count = 0;

    function shot(photo, eager = false) {
        const { file, width, height, label, caption, lang = 'en' } = photo;
        const number = pad(++count);
        const action = t(['Enlarge', '放大照片', '사진 확대', '写真を拡大']);
        return `<figure class="picture ${width > height ? 'vista' : ''}"
                    style="--original-width:${width}px;--ratio:${width / height}">
            <button type="button" data-shot="${number}" aria-label="${action} ${number} · ${escape(label)}">
                <img width="${width}" height="${height}" src="../images/${escape(file)}"
                     lang="${escape(lang)}" alt="${escape(caption || label)}"
                     decoding="async" loading="${eager ? 'eager' : 'lazy'}">
            </button>
            <figcaption><i>${number}</i> ${escape(label)}</figcaption>
        </figure>`;
    }

    function quote(text) {
        if (!text) return '';
        const lang = text[site.lang] ? site.lang : text.en ? 'en' : Object.keys(text)[0];
        return `<p class="aside" lang="${escape(lang)}">${escape(text[lang])}</p>`;
    }

    function chapter(item) {
        const type = item === portrait ? people : ['Places', '景色', '풍경', '風景'];
        return `<div class="chapter">
            <div class="meta">${pad(stops.indexOf(item) + 1)} &nbsp; / &nbsp; ${t(type)}</div>
            <h2>${escape(t(item.title))}</h2><em>${escape(item.place)}</em>
        </div>`;
    }

    function poster() {
        const links = stops.map((item, index) => `
            <a href="#${escape(item.id)}"><small>${pad(index + 1)}</small>${escape(t(item === portrait ? people : item.title))} <span>↓</span></a>
        `).join('');
        const [wide, tall, inset] = opening;
        const date = album.stops ? visitDate(album) : t(album.date);
        const first = chapters[0];
        const name = typeof album.name === 'string' ? album.name : album.name[0];
        return `<div class="opening"><div>
            <div class="meta">${t(['Travel notebook', '旅行手记', '여행 노트', '旅の記録'])}
                &nbsp; / &nbsp; ${escape(t(area))} &nbsp; &nbsp; ${escape(date)}</div>
            <div class="mast"><h1 lang="en">${escape(name)}</h1>
                <nav class="contents" aria-label="${t(['Contents', '目录', '목차', '目次'])}">${links}</nav>
            </div>
            <div class="poster">
                ${shot(wide, true)}
                <div class="preamble">${chapter(first)}${quote(first.lead)}</div>
                ${shot(tall, true)}${shot(inset, true)}
            </div>
        </div></div>`;
    }

    function spacing() {
        const labels = { roomy: ['Roomy', '舒展', '여유롭게', 'ゆったり'], compact: ['Compact', '紧凑', '촘촘하게', 'コンパクト'] };
        const buttons = Object.entries(labels).map(([value, label]) => `
            <button type="button" data-density="${value}" aria-pressed="${density === value}">
                <span aria-hidden="true">${'<i></i>'.repeat(value === 'roomy' ? 3 : 4)}</span>${t(label)}
            </button>`).join('');
        return `<div class="density" role="group" aria-label="${t(['Photo spacing', '照片疏密', '사진 간격', '写真の間隔'])}">${buttons}</div>`;
    }

    // Use translations only when supplied by the author. Keep every other paragraph in its original language.
    function manuscript(notes, original = false) {
        const groups = new Map();
        for (const note of notes) {
            const translation = !original && note.translations?.[site.lang];
            const paragraphs = translation ? [{ lang: site.lang, text: translation }] : note.original;
            for (const { lang, text } of paragraphs) {
                if (!groups.has(lang)) groups.set(lang, []);
                groups.get(lang).push(`<p lang="${escape(lang)}">${escape(text)}</p>`);
            }
        }
        const languages = [...groups.keys()].sort((a, b) => Number(b === site.lang) - Number(a === site.lang));
        return languages.map(lang => `<div class="manuscript" lang="${escape(lang)}">
            <h3>${escape(site.languages[lang] || lang)}</h3>${groups.get(lang).join('')}</div>`).join('');
    }

    function reading({ notes }, index) {
        if (!notes?.length) return '';
        const translated = notes.some(note => note.translations?.[site.lang]);
        const toggle = translated ? `<button type="button" class="edition" data-index="${index}"
            aria-pressed="false">${t(site.copy.original)}</button>` : '';
        return `<details class="reading"><summary>${t(['Read the journal', '展开日记原文', '일기 원문 읽기', '日記の原文を読む'])}</summary>
            ${toggle}<div class="journal">${manuscript(notes)}</div></details>`;
    }

    function feature({ id, pairs }) {
        const rows = pairs.map(pair => `<div class="view-pair">${pair.map(photo => shot(photo)).join('')}</div>`);
        return `<div class="feature" id="${escape(id)}">${rows.join('')}</div>`;
    }

    function story(item, index) {
        const prints = item.flow.map(photo => photo.excerpt
            ? `<div class="fragment">${quote(photo.excerpt)}</div>` : shot(photo));
        return `<section class="story" id="${escape(item.id)}">
            <div class="folio-head">${chapter(item)}${index === 0 ? spacing() : quote(item.lead)}</div>
            <div class="flow">${prints.join('')}</div>
            ${item.feature ? feature(item.feature) : ''}${reading(item, index)}
        </section>`;
    }

    function ending() {
        const cover = album.stops ? 'cover-' + album.id : album.id;
        const marker = album.stops ? visits.find(stop => stop.trip === album).id : album.id;
        const last = portrait ? `<section class="people" id="${escape(portrait.id)}">
            ${shot(portrait.photo)}<div>${chapter(portrait)}
            ${quote(portrait.lead || { [portrait.photo.lang || 'en']: portrait.photo.caption || portrait.photo.label })}</div>
        </section>` : '';
        return `${last}<nav class="end">
            <a href="${site.url('albums.html#' + cover)}">← ${t(site.copy.albums)}</a>
            <a class="map-link" href="${site.url('places.html#zoom/' + marker)}">${t(['View map', '在地图上看', '지도 보기', '地図を見る'])} ↗</a>
            <a href="#top">${t(['Back to top', '回到页首', '맨 위로', '先頭へ'])} ↑</a>
        </nav>`;
    }

    // Keep reading order in the DOM. Reserve image proportions before lazy images load.
    function arrange(flow) {
        const style = getComputedStyle(flow);
        const columns = Number(style.getPropertyValue('--cols'));
        const gap = parseFloat(style.columnGap);
        const step = (flow.getBoundingClientRect().width + gap) / columns;
        const heights = Array(columns).fill(0);
        const items = [...flow.children];
        const sizes = items.map(node => node.getBoundingClientRect().height);
        items.forEach((node, i) => {
            const col = heights.indexOf(Math.min(...heights));
            node.style.left = col * step + 'px';
            node.style.top = heights[col] + 'px';
            heights[col] += sizes[i] + gap;
        });
        flow.style.height = Math.max(0, Math.max(...heights) - gap) + 'px';
    }

    const resize = new ResizeObserver(changes => {
        const flows = new Set(changes.map(({ target }) => target.parentElement));
        for (const flow of flows) if (flow?.isConnected) arrange(flow);
    });

    function render() {
        const expanded = [...root.querySelectorAll('details[open]')].map(el => el.closest('section').id);
        const current = [...root.querySelectorAll('section')].find(el => el.getBoundingClientRect().bottom > 0);
        const offset = current?.getBoundingClientRect().top;
        resize.disconnect();
        count = 0;
        root.dataset.density = density;
        root.innerHTML = poster() + chapters.map(story).join('') + ending();
        for (const id of expanded) document.getElementById(id).querySelector('details').open = true;
        for (const flow of root.querySelectorAll('.flow')) {
            for (const item of flow.children) resize.observe(item);
            arrange(flow);
        }
        if (offset < 0) window.scrollBy(0, document.getElementById(current.id).getBoundingClientRect().top - offset);
        document.title = t(album.name) + ' · Clara’s Photographs';
        viewer.querySelector('.close').setAttribute('aria-label', t(['Close', '关闭', '닫기', '閉じる']));
    }

    root.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.density) {
            density = button.dataset.density;
            root.dataset.density = density;
            root.querySelectorAll('.density button').forEach(item => item.setAttribute('aria-pressed', item === button));
            root.querySelectorAll('.flow').forEach(arrange);
            const url = new URL(location.href);
            url.searchParams.set('density', density);
            try { history.replaceState(null, '', url); } catch { /* Some file URLs restrict history. */ }
        } else if (button.classList.contains('edition')) {
            const showOriginal = button.getAttribute('aria-pressed') !== 'true';
            button.setAttribute('aria-pressed', showOriginal);
            button.textContent = showOriginal ? site.languages[site.lang] : t(site.copy.original);
            button.nextElementSibling.innerHTML = manuscript(chapters[button.dataset.index].notes, showOriginal);
        } else if (button.dataset.shot) {
            const copy = button.querySelector('img').cloneNode();
            copy.loading = 'eager';
            viewer.querySelector('img').replaceWith(copy);
            const caption = viewer.querySelector('figcaption');
            caption.lang = copy.lang;
            caption.textContent = button.dataset.shot + '   /   ' + copy.alt;
            viewer.showModal();
        }
    });
    viewer.addEventListener('click', event => {
        if (!event.target.closest('figcaption')) viewer.close();
    });
    site.onLanguage(render);
})();
