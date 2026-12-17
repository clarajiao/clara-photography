const lines = document.querySelector('.background');
const translations = Object.keys(site.languages);
for (let i = 0; i < 12; i++) {
    const line = document.createElement('p');
    const index = i % translations.length;
    line.textContent = site.copy.quote[index];
    line.lang = translations[index];
    lines.append(line);
}

site.onLanguage(() => {
    const name = ['Clara’s Travel\nPhotography Journal', 'Clara 的旅行摄影日记', 'Clara의 여행 사진 일기', 'Claraの旅と写真の日記'];
    site.text('h1', name);
    site.text('.skip', ['Enter albums →', '进入相册 →', '앨범 보기 →', 'アルバムを見る →']);
    document.title = site.t(name).replace('\n', ' ');
});

const bar = document.querySelector('.loading-bar');
function pause() {
    bar.classList.add('paused');
}
// Let people choose a language or read the page without an unexpected navigation.
document.addEventListener('pointerdown', pause);
document.addEventListener('keydown', pause);
document.querySelector('.language').addEventListener('click', pause);
bar.addEventListener('animationend', () => {
    if (!bar.classList.contains('paused')) location.replace(site.url('albums.html'));
});
