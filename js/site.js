// Classic scripts keep the original HTML files usable directly from Finder.
const site = (() => {
    const languages = { en: 'English', zh: '中文', ko: '한국어', ja: '日本語' };
    const copy = {
        albums: ['Albums', '相册', '앨범', 'アルバム'],
        places: ['Places', '足迹', '여행 지도', '旅の地図'],
        about: ['About', '关于我', '소개', '自己紹介'],
        language: ['Language', '语言', '언어', '言語'],
        email: ['Email', '邮箱', '이메일', 'メール'],
        thanks: ['Thanks for joining my journey.', '谢谢你陪我走过这一程。', '제 여정에 함께해 주셔서 고마워요.', '旅にお付き合いいただき、ありがとうございます。'],
        more: ['There are more to come!', '下一站见！', '다음 여행에서 만나요!', '次の旅でまた会いましょう！'],
        chat: ["Let’s chat!", '来聊聊吧！', '이야기 나눠요!', 'お話ししましょう！'],
        quote: [
            "Travel is fatal to prejudice, bigotry, and narrow-mindedness. Broad, wholesome, charitable views of men and things cannot be acquired by vegetating in one little corner of the earth all one's lifetime.",
            '旅行是偏见、偏执和狭隘的克星。若一辈子只待在世界的小小一隅，就难以用开阔、健全而宽厚的眼光看待人和事。',
            '여행은 편견과 아집, 편협함을 없애 준다. 평생 세상 한구석에만 머물러서는 사람과 사물을 너그럽고 올바르게 바라보는 넓은 시야를 얻을 수 없다.',
            '旅は偏見や独善、狭い心を打ち砕く。世界の片隅で一生を過ごしていては、人や物事を広く、健やかに、寛大な心で見ることはできない。'
        ],
        author: ['Mark Twain', '马克·吐温', '마크 트웨인', 'マーク・トウェイン'],
        bubbles: ['Hover or tap the colors to explore.', '悬停或轻点彩色气泡，翻看照片和日记。', '색깔을 가리키거나 눌러 사진과 일기를 둘러보세요.', '色の丸にカーソルを合わせるか、タップして写真と日記をめくってください。'],
        original: ['Original', '原文', '원문', '原文'],
        photo: ['Photo', '照片', '사진', '写真'],
        cover: ['View cover', '查看封面', '표지 보기', '表紙を見る'],
        open: ['Open album', '打开相册', '앨범 열기', 'アルバムを開く']
    };
    const key = 'clara-photography.language';
    const page = document.body.dataset.page;
    const query = new URLSearchParams(location.search);
    let saved;
    try { saved = localStorage.getItem(key); } catch { /* Storage can be disabled. */ }
    let lang = [query.get('lang'), saved, 'en'].find(value => Object.hasOwn(languages, value));
    const listeners = [];
    function t(value) {
        if (typeof value === 'string') return value;
        return value[Object.keys(languages).indexOf(lang)] ?? value[0];
    }
    function url(href) {
        const [file, anchor] = href.split('#');
        return file + '?lang=' + lang + (anchor ? '#' + anchor : '');
    }
    function text(selector, value) {
        document.querySelector(selector).textContent = t(value);
    }
    function refresh() {
        document.documentElement.lang = lang;
        document.querySelectorAll('[data-copy]').forEach(el => el.textContent = t(copy[el.dataset.copy]));
        document.querySelectorAll('[data-link]').forEach(el => el.href = url(el.dataset.link));
        toggle.textContent = languages[lang];
        toggle.setAttribute('aria-label', t(copy.language) + ' · ' + languages[lang]);
        menu.setAttribute('aria-label', t(copy.language));
        choices.forEach(item => item.setAttribute('aria-checked', item.lang === lang));
        document.title = t(copy[page] || copy.albums) + ' · Clara’s Photographs';
        listeners.forEach(fn => fn());
    }
    const header = document.querySelector('header');
    header.innerHTML = `
        <a class="wordmark" data-link="landing.html" lang="en">Clara’s Photographs</a>
        <nav class="menu">
            ${['albums','places','about'].map(name => `<a class="nav" data-link="${name}.html"
                data-copy="${name}" ${(page === name || (page === 'journal' && name === 'albums')) ? 'aria-current="page"' : ''}></a>`).join('')}
            <div class="language">
                <button type="button" class="language-toggle" aria-haspopup="menu"
                    aria-expanded="false" aria-controls="language-menu"></button>
                <div class="language-menu" id="language-menu" role="menu" hidden>
                    ${Object.entries(languages).map(([code, label]) =>
                        `<button type="button" role="menuitemradio" lang="${code}" tabindex="-1">${label}</button>`).join('')}
                </div>
            </div>
        </nav>`;
    const footer = document.querySelector('footer');
    footer.innerHTML = `
        <div class="texts">
            <span data-copy="thanks"></span>
            <span data-copy="${page === 'about' ? 'chat' : 'more'}"></span>
        </div>
        <div class="external-links">
            <a href="https://www.linkedin.com/in/keqing-jiao-6976b4157/" target="_blank" rel="noopener">LinkedIn</a>
            <a href="https://www.instagram.com/claudia_de_stuart/" target="_blank" rel="noopener">Instagram</a>
            <a href="mailto:kjiao@andrew.cmu.edu" data-copy="email"></a>
        </div>`;
    const picker = header.querySelector('.language');
    const toggle = picker.querySelector('.language-toggle');
    const menu = picker.querySelector('.language-menu');
    const choices = [...menu.querySelectorAll('button')];
    function openMenu(item) {
        menu.hidden = false;
        toggle.setAttribute('aria-expanded', 'true');
        // Focusing a sticky element can scroll the album underneath the menu.
        item.focus({ preventScroll: true });
        if (menu.scrollHeight > menu.clientHeight) {
            menu.scrollTop = item.offsetTop - (menu.clientHeight - item.offsetHeight) / 2;
        }
    }
    function closeMenu(restoreFocus = false) {
        menu.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        if (restoreFocus) toggle.focus({ preventScroll: true });
    }
    toggle.addEventListener('click', () => {
        if (menu.hidden) openMenu(choices.find(item => item.lang === lang));
        else closeMenu(true);
    });
    picker.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const step = e.key === 'ArrowDown' ? 1 : -1;
            const index = menu.hidden ? (step === 1 ? 0 : -1) : choices.indexOf(e.target) + step;
            openMenu(choices.at(index % choices.length));
        } else if (!menu.hidden && (e.key === 'Home' || e.key === 'End')) {
            e.preventDefault();
            openMenu(choices.at(e.key === 'Home' ? 0 : -1));
        } else if (!menu.hidden && e.key === 'Escape') {
            e.stopPropagation(); // Leave the map at its current zoom.
            closeMenu(true);
        } else if (!menu.hidden && e.key === 'Tab') {
            closeMenu(true);
        }
    });
    function dismissOutside(e) {
        if (!menu.hidden && !picker.contains(e.target)) closeMenu();
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    menu.addEventListener('click', e => {
        const item = e.target.closest('button');
        if (!item) return;
        closeMenu(true);
        if (lang === item.lang) return;
        lang = item.lang;
        try { localStorage.setItem(key, lang); } catch { /* Links carry the language too. */ }
        try {
            const here = new URL(location.href);
            here.searchParams.set('lang', lang);
            history.replaceState(null, '', here);
        } catch { /* Some browsers restrict history for file URLs. */ }
        refresh();
    });
    refresh();

    // Measure travel from the last turn, not the size of a single trackpad event.
    // A short reversal reveals the menu, but a longer downward gesture hides it.
    const hideAfter = 120, downDistance = 64, upDistance = 6;
    let edge = 0;
    function revealHeader(y) {
        edge = y;
        header.classList.remove('is-hidden');
    }
    function followScroll() {
        const root = document.documentElement;
        // Clamp the elastic overscroll on Safari so it does not reverse direction.
        const y = Math.max(0, Math.min(window.scrollY, root.scrollHeight - root.clientHeight));
        if (header.classList.contains('is-hidden')) {
            edge = Math.max(edge, y);
            if (edge - y >= upDistance || y === 0) revealHeader(y);
        } else {
            edge = Math.min(edge, y);
            if (y >= hideAfter && y - edge >= downDistance) {
                edge = y;
                if (!menu.hidden) closeMenu();
                header.classList.add('is-hidden');
            }
        }
    }
    window.addEventListener('scroll', followScroll, { passive: true });
    header.addEventListener('focusin', () => revealHeader(window.scrollY));

    // Delay hover just enough to skip colors the pointer crosses on its way.
    function swatches(parent, items, activate) {
        let timer;
        items.forEach(({ id, color, size, label }, i) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'bubble';
            button.id = id;
            button.setAttribute('aria-pressed', i === 0);
            button.style.setProperty('--color', color);
            button.style.setProperty('--diameter', size + '%');
            const rename = () => button.setAttribute('aria-label', t(label));
            listeners.push(rename);
            rename();
            const select = () => {
                clearTimeout(timer);
                if (button.matches('[aria-pressed=true]')) return;
                parent.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', false);
                button.setAttribute('aria-pressed', true);
                activate(id);
            };
            button.addEventListener('pointerenter', e => {
                if (e.pointerType === 'mouse') timer = setTimeout(select, 55);
            });
            button.addEventListener('pointerleave', () => clearTimeout(timer));
            button.addEventListener('click', select);
            parent.append(button);
        });
    }

    // Show the original dot and halo only on precise pointers. Never poll at rest.
    if (page !== 'landing') {
        const media = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
        const dot = document.createElement('div');
        const halo = document.createElement('div');
        dot.className = 'cursor-dot';
        halo.className = 'cursor-dot-outline';
        document.body.append(dot, halo);
        let x, y, cx, cy, frame, previous;
        function paint(time) {
            const amount = 1 - Math.exp(-Math.min(64, time - previous || 16) / 46);
            previous = time;
            cx += (x - cx) * amount;
            cy += (y - cy) * amount;
            const done = Math.abs(x - cx) + Math.abs(y - cy) < 0.25;
            if (done) { cx = x; cy = y; }
            dot.style.translate = x + 'px ' + y + 'px';
            halo.style.translate = cx + 'px ' + cy + 'px';
            frame = done ? 0 : requestAnimationFrame(paint);
        }
        const hide = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            cx = undefined;
            document.body.classList.remove('custom-cursor');
        };
        document.addEventListener('pointermove', e => {
            if (!media.matches || e.pointerType !== 'mouse') return;
            x = e.clientX;
            y = e.clientY;
            if (cx === undefined) {
                cx = x; cy = y;
                document.body.classList.add('custom-cursor');
            }
            if (!frame) { previous = performance.now(); frame = requestAnimationFrame(paint); }
        }, { passive: true });
        document.addEventListener('pointerover', e => {
            if (!media.matches) return;
            halo.classList.toggle('large', !!e.target.closest('button, a, figure[tabindex], [data-region]'));
            const dark = page === 'journal' && !!e.target.closest('main');
            halo.classList.toggle('dark', dark);
            dot.classList.toggle('dark', dark);
        });
        document.documentElement.addEventListener('pointerleave', hide);
        window.addEventListener('blur', hide);
        media.addEventListener('change', hide);
    }

    return { t, url, text, swatches, copy, languages, get lang() { return lang; },
        onLanguage(fn) { listeners.push(fn); fn(); } };
})();
