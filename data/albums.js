// Translated fields are [English, 中文, 한국어, 日本語]. A single string also works.
// Locations are [longitude, latitude], in degrees. Use a city center, not private GPS data.
// Only use a reviewed scenic cover. "end" is the last year and month of the visit.
// For a year-only range leave the month unspecified. Add page only when ready.
const albums = [
    {
        id: 'pitts', end: [2024], location: [-79.996, 40.441], region: 'US', name: ['Pittsburgh', '匹兹堡', '피츠버그', 'ピッツバーグ'],
        date: '2022 – 2024', page: '01_pitts.html', cover: 'web/cover_pitts.webp',
        alt: ['Yellow bridge in Pittsburgh', '匹兹堡的黄色大桥', '피츠버그의 노란 다리', 'ピッツバーグの黄色い橋']
    },
    {
        id: 'nyc', end: [2022, 12], location: [-74.006, 40.713], region: 'US', name: ['New York City', '纽约', '뉴욕', 'ニューヨーク'],
        short: ['NYC', '纽约', '뉴욕', 'NY'],
        date: ['Dec 2022', '2022年12月', '2022년 12월', '2022年12月'], cover: 'web/cover_nyc.webp',
        alt: ['The Empire State Building at sunset', '晚霞中的帝国大厦', '노을 속 엠파이어 스테이트 빌딩', '夕焼けのエンパイア・ステート・ビル']
    },
    {
        id: 'hk', end: [2022], location: [114.169, 22.319], region: 'CN', name: ['Hong Kong', '香港', '홍콩', '香港'],
        date: '2016 – 2022', cover: 'web/cover_hk.webp',
        alt: ['Signs above a crowded street in Mong Kok', '旺角街头的人群和招牌', '몽콕의 인파와 간판들', '旺角の人混みと看板']
    },
    {
        id: 'boston', end: [2023, 1], location: [-71.059, 42.36], region: 'US', name: ['Boston', '波士顿', '보스턴', 'ボストン'],
        date: ['Jan 2023', '2023年1月', '2023년 1월', '2023年1月'], cover: 'web/cover_boston.webp',
        alt: ['Frank Gehry’s architecture at MIT', '麻省理工学院的盖里建筑', 'MIT의 프랭크 게리 건축물', 'MITのフランク・ゲーリー建築']
    },
    {
        id: 'barcelona', end: [2019, 8], location: [2.173, 41.385], region: 'ES', name: ['Barcelona', '巴塞罗那', '바르셀로나', 'バルセロナ'],
        date: ['Aug 2019', '2019年8月', '2019년 8월', '2019年8月'], cover: 'web/cover_barcelona.webp',
        alt: ['The façade of Casa Batlló', '巴特罗之家的立面', '카사 바트요의 외벽', 'カサ・バトリョのファサード']
    },
    {
        id: 'paris', end: [2019, 7], location: [2.352, 48.857], region: 'FR', name: ['Paris', '巴黎', '파리', 'パリ'],
        date: ['Jul 2019', '2019年7月', '2019년 7월', '2019年7月'], cover: 'web/cover_paris.webp',
        alt: ['Paris seen from a hotel window', '从酒店窗口看巴黎街景', '호텔 창밖의 파리', 'ホテルの窓から望むパリ']
    },
    {
        id: 'italy', end: [2019, 7], place: ['Venice', '威尼斯', '베네치아', 'ベネチア'], location: [12.315, 45.441], region: 'IT', name: ['Italy', '意大利', '이탈리아', 'イタリア'],
        date: ['Jul 2019', '2019年7月', '2019년 7월', '2019年7月'], cover: 'web/cover_italy.webp',
        alt: ['Gondola on a canal in Venice', '威尼斯运河上的贡多拉', '베네치아 운하의 곤돌라', 'ベネチアの運河をゆくゴンドラ']
    }
];

// The original hand-drawn routes also included places without albums.
// Province names use approximate regional centers, not specific cities.
// "start" picks the opening photo. "marker" keeps neighboring countries distinct on the world map.
const regions = {
    US: { name: ['United States', '美国', '미국', 'アメリカ'], location: [-98, 39], marker: 'charleston', stops: [
        { name: ['Washington, D.C.', '华盛顿特区', '워싱턴 D.C.', 'ワシントンD.C.'], short: ['D.C.', '华盛顿', '워싱턴', 'ワシントン'], location: [-77.037, 38.907] },
        { name: ['Seattle', '西雅图', '시애틀', 'シアトル'], location: [-122.332, 47.606] }
    ] },
    CA: { name: ['Canada', '加拿大', '캐나다', 'カナダ'], location: [-105, 57], start: 'toronto', marker: 'vancouver' },
    CN: { name: ['China', '中国', '중국', '中国'], location: [104, 37], stops: [
        { name: ['Beijing', '北京', '베이징', '北京'], location: [116.407, 39.904] },
        { name: ['Shanghai', '上海', '상하이', '上海'], location: [121.474, 31.23] },
        { name: ['Hainan', '海南', '하이난', '海南'], location: [109.7, 19.2] },
        { name: ['Shanxi', '山西', '산시', '山西'], location: [112.3, 37.5] },
        { name: ['Shandong', '山东', '산둥', '山東'], location: [118.1, 36.4] },
        { name: ['Henan', '河南', '허난', '河南'], location: [113.6, 33.9] },
        { name: ['Inner Mongolia', '内蒙古', '네이멍구', '内モンゴル'], location: [111.7, 42.6] },
        { name: ['Guangdong', '广东', '광둥', '広東'], location: [113.45, 23.8] },
        { name: ['Liaoning', '辽宁', '랴오닝', '遼寧'], location: [122.6, 41.3] }
    ] },
    IT: { name: ['Italy', '意大利', '이탈리아', 'イタリア'], location: [12.5, 42], stops: [
        { name: ['Florence', '佛罗伦萨', '피렌체', 'フィレンツェ'], location: [11.255, 43.77] },
        { name: ['Rome', '罗马', '로마', 'ローマ'], location: [12.496, 41.903] },
        { name: ['Siena', '锡耶纳', '시에나', 'シエナ'], location: [11.33, 43.319] }
    ] },
    FR: { name: ['France', '法国', '프랑스', 'フランス'], location: [2, 47] },
    ES: { name: ['Spain', '西班牙', '스페인', 'スペイン'], location: [-3.7, 40] },
    PT: { name: ['Portugal', '葡萄牙', '포르투갈', 'ポルトガル'], location: [-8, 39.5] },
    GR: { name: ['Greece', '希腊', '그리스', 'ギリシャ'], location: [23.7, 38] },
    JP: { name: ['Japan', '日本', '일본', '日本'], location: [138.25, 36.2] },
    TW: { name: ['Taiwan', '台湾', '대만', '台湾'], location: [120.96, 23.7] }
};
