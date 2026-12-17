// These countries can be explored without implying a journal entry or a visit.
const atlasOnly = {
    AU: ['Australia', '澳大利亚', '호주', 'オーストラリア'],
    BR: ['Brazil', '巴西', '브라질', 'ブラジル'],
    IN: ['India', '印度', '인도', 'インド'],
    ID: ['Indonesia', '印度尼西亚', '인도네시아', 'インドネシア'],
    RU: ['Russia', '俄罗斯', '러시아', 'ロシア'],
    ZA: ['South Africa', '南非', '남아프리카 공화국', '南アフリカ']
};

const riverNames = {
    Mississippi: ['Mississippi River', '密西西比河', '미시시피강', 'ミシシッピ川'],
    Missouri: ['Missouri River', '密苏里河', '미주리강', 'ミズーリ川'],
    Ohio: ['Ohio River', '俄亥俄河', '오하이오강', 'オハイオ川'],
    Colorado: ['Colorado River', '科罗拉多河', '콜로라도강', 'コロラド川'],
    Columbia: ['Columbia River', '哥伦比亚河', '컬럼비아강', 'コロンビア川'],
    'Rio Grande': ['Rio Grande', '格兰德河', '리오그란데강', 'リオ・グランデ川'],
    'St. Lawrence': ['St. Lawrence River', '圣劳伦斯河', '세인트로렌스강', 'セントローレンス川'],
    Mackenzie: ['Mackenzie River', '麦肯齐河', '매켄지강', 'マッケンジー川'],
    Fraser: ['Fraser River', '弗雷泽河', '프레이저강', 'フレーザー川'],
    Yukon: ['Yukon River', '育空河', '유콘강', 'ユーコン川'],
    Ottawa: ['Ottawa River', '渥太华河', '오타와강', 'オタワ川'],
    Peace: ['Peace River', '皮斯河', '피스강', 'ピース川'],
    Saskatchewan: ['Saskatchewan River', '萨斯喀彻温河', '서스캐처원강', 'サスカチュワン川'],
    'North Saskatchewan': ['North Saskatchewan River', '北萨斯喀彻温河', '노스서스캐처원강', 'ノースサスカチュワン川'],
    'South Saskatchewan': ['South Saskatchewan River', '南萨斯喀彻温河', '사우스서스캐처원강', 'サウスサスカチュワン川'],
    Athabasca: ['Athabasca River', '阿萨巴斯卡河', '애서배스카강', 'アサバスカ川'],
    Hudson: ['Hudson River', '哈德逊河', '허드슨강', 'ハドソン川'],
    Allegheny: ['Allegheny River', '阿勒格尼河', '앨러게니강', 'アレゲニー川'],
    Potomac: ['Potomac River', '波托马克河', '포토맥강', 'ポトマック川'],
    Niagara: ['Niagara River', '尼亚加拉河', '나이아가라강', 'ナイアガラ川'],
    Arkansas: ['Arkansas River', '阿肯色河', '아칸소강', 'アーカンザス川'],
    Snake: ['Snake River', '斯内克河', '스네이크강', 'スネーク川'],
    Tennessee: ['Tennessee River', '田纳西河', '테네시강', 'テネシー川'],
    Sacramento: ['Sacramento River', '萨克拉门托河', '새크라멘토강', 'サクラメント川'],
    Yangtze: ['Yangtze River', '长江', '양쯔강', '長江'],
    Huang: ['Yellow River', '黄河', '황허강', '黄河'],
    Jinsha: ['Jinsha River', '金沙江', '진사강', '金沙江'],
    Xi: ['Xi River', '西江', '시강', '西江'],
    Amur: ['Amur River', '黑龙江', '아무르강', 'アムール川'],
    Songhua: ['Songhua River', '松花江', '쑹화강', '松花江'],
    Lancang: ['Lancang River', '澜沧江', '란창강', '瀾滄江'],
    Yarlung: ['Yarlung Tsangpo', '雅鲁藏布江', '야룽창포강', 'ヤルンツァンポ川'],
    Tarim: ['Tarim River', '塔里木河', '타림강', 'タリム川'],
    Liao: ['Liao River', '辽河', '랴오허강', '遼河'],
    Xiliao: ['West Liao River', '西辽河', '시랴오허강', '西遼河'],
    Han: ['Han River', '汉江', '한수이강', '漢江'],
    Gan: ['Gan River', '赣江', '간장강', '贛江'],
    Nu: ['Nu River', '怒江', '누장강', '怒江'],
    Dadu: ['Dadu River', '大渡河', '다두허강', '大渡河'],
    Tongtian: ['Tongtian River', '通天河', '퉁톈허강', '通天河'],
    Tuotuo: ['Tuotuo River', '沱沱河', '퉈퉈허강', '沱沱河'],
    Amazonas: ['Amazon River', '亚马孙河', '아마존강', 'アマゾン川'],
    Murray: ['Murray River', '墨累河', '머리강', 'マレー川'],
    Ganges: ['Ganges', '恒河', '갠지스강', 'ガンジス川'],
    Volga: ['Volga', '伏尔加河', '볼가강', 'ヴォルガ川'],
    Orange: ['Orange River', '奥兰治河', '오렌지강', 'オレンジ川']
};

function terrainDetails(map, layer) {
    const clip = map.querySelector('#country-clip use');
    const key = map.querySelector('.map-key');
    const note = map.querySelector('.map-note');
    let active, title;
    function describe(target) {
        const next = target.closest('[data-feature]');
        if (active === next) return;
        active?.classList.remove('inspected');
        active = next;
        active?.classList.add('inspected');
        note.textContent = title;
        if (active) {
            const feature = document.createElement('span');
            feature.textContent = ' · ' + active.dataset.feature;
            note.append(feature);
        }
    }
    layer.addEventListener('pointerover', e => {
        if (e.pointerType === 'mouse') describe(e.target);
    });
    layer.addEventListener('pointerleave', e => {
        if (e.pointerType === 'mouse') describe(layer);
    });
    map.addEventListener('pointerdown', e => describe(e.target));
    for (const type of ['border', 'river']) {
        const button = key.querySelector('.' + type + '-key');
        button.addEventListener('click', () => {
            const hidden = layer.classList.toggle('hide-' + type);
            button.setAttribute('aria-pressed', !hidden);
            describe(layer);
        });
    }

    return function show(code) {
        const detail = geography[code];
        layer.replaceChildren();
        active = null;
        key.hidden = note.hidden = !detail;
        if (!detail) return;
        title = note.textContent = site.t(regions[code].name);
        key.querySelector('.border-key').textContent = site.t(['Borders', '省州界线', '행정 경계', '行政区境']);
        key.querySelector('.river-key').textContent = site.t(['Rivers', '主要河流', '주요 하천', '主な河川']);
        clip.setAttribute('href', '#land-' + code);
        for (const state of detail.states) {
            draw(layer, 'path', {class: 'district', d: state.d, 'data-feature': site.t(state.name), 'fill-rule': 'evenodd'});
        }
        draw(layer, 'path', {class: 'borders', d: detail.borders});
        for (const river of detail.rivers) {
            const group = draw(layer, 'g', {class: 'river', 'data-feature': site.t(riverNames[river.name] || river.name)});
            draw(group, 'path', {class: river.major ? 'course major' : 'course', d: river.d});
            draw(group, 'path', {class: 'river-hit', d: river.d});
        }
        draw(layer, 'path', {class: 'reservoirs', d: detail.lakes});
        draw(layer, 'path', {class: 'inland-water', d: lakeShapes});
    };
}
