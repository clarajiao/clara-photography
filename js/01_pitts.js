const chapters = [
    {
        id: 'spring', title: ['Spring Flowers', '春花', '봄꽃', '春の花'],
        palette: [
            ['light_pink', '#d9b1b7', 12], ['light_blue', '#d3dadc', 9],
            ['dark_blue', '#0e3060', 8], ['orange', '#c08673', 7], ['light_purple', '#b5b6cb', 10]
        ]
    },
    {
        id: 'architecture', title: ['Architecture in Shadyside', '夏迪赛德的建筑', '셰이디사이드의 건축', 'シェイディサイドの建築'],
        palette: [
            ['green', '#9daf5b', 14], ['skyblue', '#c5d6ec', 8], ['dark_red', '#a57d80', 10],
            ['navyblue', '#5872a3', 8], ['dark_green', '#2b5743', 10]
        ]
    },
    {
        id: 'autumn', title: ['Yellow Autumn', '金色的秋天', '노란 가을', '黄色い秋'],
        palette: [
            ['yellow', '#fac057', 25], ['brown', '#87715d', 16], ['beige', '#e2cebd', 13],
            ['sora', '#9eb3cf', 22], ['red', '#940b0a', 13]
        ]
    }
];

function renderJournal(container, entry, showOriginal = false) {
    const translation = entry.translations?.[site.lang];
    const paragraphs = translation && !showOriginal
        ? [{ lang: site.lang, text: translation }] : entry.original;
    const languages = [...new Set(entry.original.map(p => site.languages[p.lang] || p.lang))];
    const badge = document.createElement(translation ? 'button' : 'span');
    badge.className = 'edition';
    badge.textContent = translation && showOriginal ? site.languages[site.lang]
        : site.t(site.copy.original) + ' · ' + languages.join(' / ');
    if (translation) badge.onclick = () => renderJournal(container, entry, !showOriginal);
    container.replaceChildren(badge);
    for (const { lang, text } of paragraphs) {
        const paragraph = document.createElement('p');
        paragraph.lang = lang;
        paragraph.textContent = text;
        container.append(paragraph);
    }
}

function chapter({ id, title, palette }) {
    const section = document.createElement('section');
    section.className = id;
    section.innerHTML = `
        <div class="bubbles" role="group"></div>
        <div class="photos"></div>
        <div class="note"><h2></h2><div class="journal"></div></div>`;
    const gallery = section.querySelector('.photos');
    const note = section.querySelector('.journal');
    const swatches = section.querySelector('.bubbles');
    const heading = section.querySelector('h2');
    const items = palette.map(([id, color, size], i) => ({
        id, color, size, label: title.map(name => name + ' · ' + (i + 1))
    }));
    let active = items[0].id;
    let version = 0;
    function describe() {
        const name = site.t(title);
        heading.textContent = name;
        swatches.setAttribute('aria-label', name);
        renderJournal(note, entries[active]);
        gallery.querySelectorAll('img').forEach((img, i) => {
            const caption = entries[active].captions?.[i];
            img.alt = caption || name + ' · ' + site.t(site.copy.photo) + ' ' + (i + 1);
            img.lang = caption ? 'en' : site.lang;
        });
    }
    async function show(nextId, first = false) {
        const request = ++version;
        const entry = entries[nextId];
        const nodes = entry.photos.map((src, i) => {
            const figure = document.createElement('figure');
            const img = new Image();
            img.decoding = 'async';
            if (first && id !== 'spring') img.loading = 'lazy';
            img.src = '../images/' + src;
            figure.append(img);
            if (entry.captions?.[i]) {
                figure.tabIndex = 0;
                const caption = document.createElement('figcaption');
                caption.lang = 'en';
                caption.textContent = entry.captions[i];
                figure.append(caption);
            }
            return figure;
        });
        // Decode the whole plate before replacing it. A quick sweep must never
        // let an older, slower request replace the most recent selection.
        if (!first) {
            await Promise.all(nodes.map(node => node.firstElementChild.decode().catch(() => {})));
            if (request !== version) return;
        }
        const sides = [document.createElement('div'), document.createElement('div')];
        sides[0].className = 'first';
        sides[1].className = 'second';
        const split = id === 'architecture' ? nodes.length - 1 : 2;
        nodes.forEach((node, i) => sides[Number(i >= split)].append(node));
        active = nextId;
        section.dataset.color = active;
        gallery.replaceChildren(...sides);
        describe();
    }

    document.querySelector('.chapters').append(section);
    site.swatches(swatches, items, show);
    show(active, true);
    site.onLanguage(describe);
}

chapters.forEach(chapter);
site.onLanguage(() => {
    const city = albums.find(a => a.id === 'pitts');
    document.title = site.t(city.name) + ' · Clara’s Photographs';
    site.text('h1', site.t(city.date) + (['zh', 'ja'].includes(site.lang) ? '，' : ', ') + site.t(city.name));
});
