const bios = {
    green: [
        "I’m Clara, a product designer who cares about people and beauty.",
        '我是 Clara，一名关心人、也在意美的产品设计师。',
        '저는 사람과 아름다움을 소중히 여기는 프로덕트 디자이너 Clara예요.',
        '人と美しさを大切にするプロダクトデザイナーのClaraです。'
    ],
    black: [
        "I must confess that I’m an introvert. An INTJ, to be exact.",
        '我得承认，我是个内向的人。准确地说，是 INTJ。',
        '사실 저는 내향적이에요. 정확히 말하면 INTJ예요.',
        '実は私、内向的なんです。正確に言うとINTJです。'
    ],
    orange: [
        "I find joy in sunshine, trees, and flowers, and of course, a simple smile can always brighten up my day :)",
        '阳光、树和花都让我开心。当然，一个简单的微笑也能点亮我的一天 :)',
        '햇살과 나무와 꽃을 좋아해요. 작은 미소 하나에도 하루가 환해지죠 :)',
        '日差しも、木も、花も大好き。ちょっとした笑顔だけで、一日が明るくなります :)'
    ],
    pink: [
        "Books are my lifetime. I can’t imagine living without them.",
        '书是一辈子的陪伴。我无法想象没有书的生活。',
        '책은 제 평생의 친구예요. 책이 없는 삶은 상상할 수 없어요.',
        '本は一生の友。 本のない暮らしは想像できません。'
    ],
    yellow: [
        "Despite not pursuing a career in architecture, my passion for it still burns strong, as I found myself captivated by Carlo Scarpa’s yard.",
        '虽然没有继续做建筑，但站在卡洛·斯卡帕设计的庭院里，我知道自己依然热爱建筑。',
        '건축을 직업으로 삼지는 않았지만, 카를로 스카르파의 정원에 서니 여전히 건축을 사랑한다는 걸 알았어요.',
        '建築の仕事には進まなかったけれど、カルロ・スカルパの中庭に立つと、今でも建築が好きだと感じます。'
    ]
};
let active = 'green';
let version = 0;
site.swatches(document.querySelector('.bubbles'), [
    ['green', '#a9b285', 19], ['black', '#110303', 12], ['orange', '#cd6f3d', 16],
    ['pink', '#e4b4b8', 14], ['yellow', '#ffdc9d', 10]
].map(([id, color, size]) => ({ id, color, size, label: bios[id] })), async id => {
    const request = ++version;
    const next = new Image();
    next.alt = 'Clara';
    next.src = '../images/web/about_' + id + '.webp';
    try { await next.decode(); } catch { return; }
    if (request !== version) return;
    active = id;
    const stack = document.querySelector('.my-photo');
    stack.append(next);
    while (stack.childElementCount > 2) stack.firstElementChild.remove();
    site.text('h1', bios[id]);
});

site.onLanguage(() => {
    site.text('h1', bios[active]);
    site.text('.my-selfintro p:first-child', [
        "As a travel enthusiast, avid photographer, and passionate writer, my love for exploring new places, capturing beautiful moments, and sharing my experiences with others has led me to create this personal travel photography journal website. I'm excited to take you on a journey through my lens and share with you the wonders of the world.",
        '我喜欢旅行、拍照，也爱写字。每到一个陌生的地方，总想把那些打动我的瞬间拍下来，再把一路的见闻写给别人看。于是有了这本旅行摄影日记。我想带你透过我的镜头，看看这个世界的奇妙之处。',
        '저는 여행과 사진, 글쓰기를 좋아해요. 새로운 곳을 찾아다니고, 아름다운 순간을 사진에 담고, 그곳에서 겪은 일을 나누고 싶어 이 여행 사진 일기를 만들었어요. 제 렌즈 너머로 만난 세상의 멋진 모습을 함께 보고 싶어요.',
        '旅をして、写真を撮って、文章を書くのが好きです。知らない場所を歩き、心に残った瞬間を写真に収め、旅の話を誰かに伝えたい。そんな気持ちから、この写真日記を作りました。レンズ越しに出会った世界を、一緒に眺めてみませんか。'
    ]);
    site.text('.my-selfintro p:last-child', [
        'So come along and join me on this adventure!', '一起出发吧！', '저와 함께 떠나 볼까요?', 'さあ、一緒に旅に出ましょう！'
    ]);
});
