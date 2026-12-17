// The wall sorts trips by their last month. File order only breaks ties.
// Opt in only after checking the image is scenery. cover: true selects the
// album cover and map preview. preview: true selects a map preview only.
// A detailOnly first photo stays behind a locator on direct visits, too.
// Each stop can have photos, or just a map and an optional caption. Coordinates are public city centers.
const trips = [
    {
        id: 'spain', region: 'ES', date: [2026, 10],
        name: ['Spain', '西班牙', '스페인', 'スペイン'],
        stops: [
            { id: 'madrid', name: ['Madrid', '马德里', '마드리드', 'マドリード'], location: [-3.704, 40.417],
                photos: [
                    { file: 'trips/madrid.webp', caption: ['The Madrid skyline in the last light of day', '夕阳下的马德里天际线', '저녁 햇살에 물든 마드리드', '夕日に照らされるマドリードの街並み'] },
                    { file: 'trips/madrid-tower.webp', cover: true, caption: ['Looking up from a street corner', '在街角仰望塔尖', '길모퉁이에서 올려다본 첨탑', '街角から見上げた尖塔'] },
                    { file: 'trips/madrid-view.webp', caption: ["Madrid through the trees", "树影间的马德里", "나무 사이로 본 마드리드", "木々の間から見たマドリード"] }
                ] },
            { id: 'seville', name: ['Seville', '塞维利亚', '세비야', 'セビリア'], location: [-5.984, 37.389],
                photos: [
                    { file: 'trips/seville-vault.webp', preview: true, caption: ["The vaulted nave of Seville Cathedral", "塞维利亚大教堂的穹顶", "세비야 대성당의 아치 천장", "セビリア大聖堂のヴォールト天井"] },
                    { file: 'trips/seville-tiles.webp', caption: ['A wall of glazed tiles', '一面彩釉砖墙', '색색의 유약 타일 벽', '色とりどりのタイルの壁'] },
                    { file: 'trips/seville-arches.webp', caption: ["Two views of Seville, beneath the canopy and above the rooftops", "塞维利亚的两个视角，木穹顶下与屋顶之上", "세비야의 두 풍경, 나무 지붕 아래와 옥상 위", "木の屋根の下と街を見下ろす屋上から、セビリアの二つの眺め"] },
                    { file: 'trips/seville-altarpiece.webp', caption: ["The gilded altarpiece of Seville Cathedral", "塞维利亚大教堂的金色祭坛屏", "세비야 대성당의 황금빛 제단 장식", "セビリア大聖堂の黄金の祭壇画"] },
                    { file: 'trips/seville-sculptures.webp', caption: ["Four faces in gold and lace", "金饰与蕾丝，四幅圣像", "금빛 장식과 레이스 속 네 얼굴", "金の飾りとレースに包まれた四つの顔"] },
                    { file: 'trips/seville.webp', caption: ['The gardens of the Royal Alcázar', '塞维利亚王宫的花园', '세비야 알카사르의 정원', 'セビリアのアルカサルの庭園'] },
                    { file: 'trips/seville-arcade.webp', caption: ["Under the arches of Plaza de España", "西班牙广场的拱廊下", "스페인 광장의 아치 아래", "スペイン広場のアーチの下で"] },
                    { file: 'trips/seville-plaza.webp', caption: ["Plaza de España, framed by a tiled bridge", "从瓷砖桥上看西班牙广场", "타일 다리 위에서 바라본 스페인 광장", "タイルの橋から眺めるスペイン広場"] }
                ] },
            { id: 'malaga', name: ['Málaga', '马拉加', '말라가', 'マラガ'], location: [-4.421, 36.722],
                photos: [
                    { file: 'trips/malaga.webp', preview: true, caption: ['The harbour from the hillside', '从山坡俯瞰马拉加港', '언덕에서 바라본 말라가 항구', '丘から見渡すマラガ港'] },
                    { file: 'trips/malaga-cafe.webp', caption: ['Checked tablecloths under an orange awning', '橙色遮阳棚下的格子桌布', '주황색 차양 아래 체크무늬 식탁보', 'オレンジ色の日よけと格子柄のテーブルクロス'] },
                    { file: 'trips/malaga-cube.webp', caption: ["A cube of colour by the water", "海边的彩色方块", "바닷가의 알록달록한 입방체", "海辺のカラフルなキューブ"] },
                    { file: 'trips/malaga-overlook.webp', caption: ["The port and the open sea", "港口和远处的海平面", "항구와 수평선", "港と水平線"] },
                    { file: 'trips/malaga-bay.webp', caption: ["Looking out over the bay", "眺望海湾", "만을 바라보며", "湾を見渡して"] },
                    { file: 'trips/malaga-fort.webp', caption: ["Among the old stone walls", "古堡的石墙之间", "오래된 성벽 사이에서", "古い城壁の間で"] },
                    { file: 'trips/malaga-balcony.webp', caption: ["A glimpse of the sea from the balcony", "从阳台望出去的一角海", "발코니에서 살짝 보이는 바다", "バルコニーからのぞく海"] },
                    { file: 'trips/malaga-tree.webp', caption: ["In the shade of an old tree", "古树下的阴凉", "오래된 나무 그늘 아래", "大樹の木陰で"] },
                    { file: 'trips/malaga-arch.webp', caption: ["An arch opening onto the garden", "通往花园的拱门", "정원으로 이어지는 아치", "庭園へ続くアーチ"] },
                    { file: 'trips/malaga-terrace.webp', caption: ["At a table under the orange awning", "橙色遮阳棚下的午后", "주황색 차양 아래의 오후", "オレンジ色の日よけの下で"] },
                    { file: 'trips/malaga-cypress.webp', caption: ["Cypresses and a sunlit path", "柏树与洒满阳光的小径", "사이프러스와 햇살 가득한 길", "糸杉と日の当たる小道"] },
                    { file: 'trips/malaga-window.webp', caption: ["A view framed by brickwork", "砖砌拱窗里的风景", "벽돌 아치 너머로 보이는 풍경", "れんがのアーチ越しの景色"] }
                ] },
            { id: 'granada', name: ['Granada', '格拉纳达', '그라나다', 'グラナダ'], location: [-3.599, 37.178],
                photos: [
                    { file: 'trips/granada.webp', preview: true, caption: ['The Alhambra above the rooftops', '屋顶之上的阿尔罕布拉宫', '지붕 너머로 보이는 알람브라 궁전', '屋根の向こうに見えるアルハンブラ宮殿'] },
                    { file: 'trips/granada-arches.webp', caption: ['Light through the palace arches', '穿过宫殿拱门的光', '궁전의 아치 사이로 드는 빛', '宮殿のアーチから差し込む光'] },
                    { file: 'trips/granada-rooftops.webp', caption: ["Rooftops across the hillside", "铺满山坡的屋顶", "언덕을 뒤덮은 지붕들", "丘を埋め尽くす屋根"] }
                ] }
        ]
    },
    {
        id: 'charleston', region: 'US', date: [2026, 9],
        name: ['Charleston', '查尔斯顿', '찰스턴', 'チャールストン'],
        stops: [
            { id: 'charleston', location: [-79.931, 32.776],
                photos: [
                    { file: 'trips/charleston.webp', cover: true, caption: ['The Pineapple Fountain at night, South Carolina', '南卡罗来纳州，夜色里的菠萝喷泉', '사우스캐롤라이나의 밤과 파인애플 분수', 'サウスカロライナの夜とパイナップル噴水'] },
                    { file: 'trips/charleston-street.webp', caption: ['Palm trees along a Charleston street', '查尔斯顿街边的棕榈树', '찰스턴 거리를 따라 늘어선 야자수', 'チャールストンの通りに並ぶヤシの木'] },
                    { file: 'trips/charleston-pond.webp', caption: ["A straw hat by the pond", "池塘边的草帽", "연못가의 밀짚모자", "池のほとりの麦わら帽子"] },
                    { file: 'trips/charleston-waterfront.webp', caption: ["Red stripes against the harbour", "港湾边的红白条纹", "항구 앞의 빨간 줄무늬", "港を背に赤いボーダー"] },
                    { file: 'trips/charleston-garden.webp', caption: ["Walking beneath the hanging moss", "垂落的松萝下，一条花园小径", "늘어진 이끼 아래 정원 산책길", "垂れ下がる苔の下の散歩道"] }
                ] }
        ]
    },
    {
        id: 'japan', region: 'JP', date: [2026, 4],
        name: ['Japan', '日本', '일본', '日本'],
        stops: [
            { id: 'fukuoka', name: ['Fukuoka', '福冈', '후쿠오카', '福岡'], location: [130.402, 33.59] },
            { id: 'hitoyoshi', name: ['Hitoyoshi', '人吉', '히토요시', '人吉'], location: [130.762, 32.21],
                photos: [
                    { file: 'trips/hitoyoshi-torii.webp', cover: true, caption: ['The red bridge and torii at Aoi Aso Shrine in the rain', '雨中，青井阿苏神社的红桥与鸟居', '비 내리는 아오이 아소 신사의 붉은 다리와 도리이', '雨の青井阿蘇神社、赤い禊橋と鳥居'] }
                ] },
            { id: 'kumamoto', name: ['Kumamoto', '熊本', '구마모토', '熊本'], location: [130.707, 32.803],
                photos: [
                    { file: 'trips/kumamoto.webp', preview: true, caption: ['Kumamoto Castle under a grey sky', '阴天下的熊本城', '흐린 하늘 아래 구마모토성', '曇り空の下の熊本城'] }
                ] },
            { id: 'osaka', name: ['Osaka', '大阪', '오사카', '大阪'], location: [135.502, 34.694] },
            { id: 'kyoto', name: ['Kyoto', '京都', '교토', '京都'], location: [135.768, 35.012],
                photos: [
                    { file: 'trips/kyoto.webp', preview: true, caption: ['Kinkaku-ji across the pond', '隔着池水看金阁寺', '연못 너머의 금각사', '池越しに見る金閣寺'] }
                ] }
        ]
    },
    {
        id: 'las-vegas', region: 'US', date: [2025, 12],
        name: ['Las Vegas & Page', '拉斯维加斯与佩吉', '라스베이거스와 페이지', 'ラスベガスとペイジ'],
        stops: [
            { id: 'las-vegas', name: ['Las Vegas', '拉斯维加斯', '라스베이거스', 'ラスベガス'], location: [-115.14, 36.17],
                photos: [
                    { file: 'trips/las-vegas.webp', detailOnly: true, caption: ['A bridge at the Venetian, Las Vegas', '拉斯维加斯威尼斯人酒店的桥', '라스베이거스 베네시안의 다리', 'ラスベガス、ベネチアンの橋'] }
                ] },
            { id: 'page', name: ['Page', '佩吉', '페이지', 'ペイジ'], location: [-111.456, 36.915],
                photos: [
                    { file: 'trips/page-glen-canyon.webp', cover: true, caption: ['Last light on Glen Canyon Dam, Page, Arizona', '亚利桑那州佩吉，夕照下的格伦峡谷大坝', '애리조나주 페이지, 해 질 녘의 글렌 캐니언 댐', 'アリゾナ州ペイジ、夕日に染まるグレンキャニオンダム'] }
                ] }
        ]
    },
    {
        id: 'north-carolina', region: 'US', date: [2025, 11],
        name: ['North Carolina', '北卡罗来纳州', '노스캐롤라이나', 'ノースカロライナ州'],
        stops: [
            { id: 'raleigh', name: ['Raleigh', '罗利', '롤리', 'ローリー'], location: [-78.639, 35.78],
                photos: [
                    { file: 'trips/raleigh.webp', caption: ['A welcome mural in Raleigh', '罗利的欢迎壁画', '롤리의 환영 벽화', 'ローリーの歓迎の壁画'] }
                ] },
            { id: 'durham', name: ['Durham', '达勒姆', '더럼', 'ダーラム'], location: [-78.899, 35.994],
                photos: [
                    { file: 'trips/durham-chapel.webp', cover: true, caption: ['The stone tower of Duke Chapel, Durham', '达勒姆，杜克大学教堂的石塔', '더럼, 듀크 대학교 예배당의 석탑', 'ダーラム、デューク大学礼拝堂の石塔'] }
                ] },
            { id: 'greensboro', name: ['Greensboro', '格林斯伯勒', '그린즈버러', 'グリーンズボロ'], location: [-79.792, 36.073] }
        ]
    },
    {
        id: 'portugal', region: 'PT', date: [2025, 11],
        name: ['Portugal', '葡萄牙', '포르투갈', 'ポルトガル'],
        stops: [
            { id: 'lisbon', name: ['Lisbon', '里斯本', '리스본', 'リスボン'], location: [-9.139, 38.722],
                photos: [
                    { file: 'trips/lisbon.webp', caption: ['Red tiles and white towers above Lisbon', '里斯本的红瓦与白色钟楼', '리스본의 붉은 지붕과 하얀 종탑', 'リスボンの赤い屋根と白い鐘楼'] },
                    { file: 'trips/lisbon-street.webp', caption: ['A street sloping down to the water', '沿着坡道望向河面', '물가로 내려가는 언덕길', '水辺へと下る坂道'] },
                    { file: 'trips/lisbon-arch.webp', caption: ['Rua Augusta Arch beneath dark clouds', '乌云下的奥古斯塔街凯旋门', '먹구름 아래 아우구스타 거리의 개선문', '黒い雲とアウグスタ通りの凱旋門'] },
                    { file: 'trips/rossio.webp', cover: true, caption: ['Rossio Square from above', '俯瞰罗西奥广场', '위에서 본 호시우 광장', '上から眺めるロシオ広場'] },
                    {
                        files: [1, 4, 3, 6, 9, 5, 2, 7, 8].map(n => 'trips/lisbon-tile-' + n + '.webp'),
                        caption: ['Nine tile patterns from the streets of Lisbon', '沿途收集的里斯本瓷砖九宫格', '리스본 거리에서 만난 아홉 가지 타일 무늬', 'リスボンの街角で集めた九つのタイル模様']
                    }
                ] },
            { id: 'sintra', name: ['Sintra', '辛特拉', '신트라', 'シントラ'], location: [-9.381, 38.798],
                photos: [
                    { file: 'trips/sintra.webp', preview: true, caption: ['The stone turrets of Quinta da Regaleira', '雷加莱拉庄园的石塔', '헤갈레이라 별장의 석탑', 'レガレイラ宮殿の石造りの塔'] }
                ] },
            { id: 'cabo-da-roca', name: ['Cabo da Roca', '罗卡角', '호카곶', 'ロカ岬'], location: [-9.499, 38.781] },
            { id: 'porto', name: ['Porto', '波尔图', '포르투', 'ポルト'], location: [-8.611, 41.149],
                photos: [
                    { file: 'trips/porto-tiles.webp', caption: ['Blue and white tiles in Porto', '波尔图的蓝白瓷砖', '포르투의 파란색과 흰색 타일', 'ポルトの青と白のタイル'] },
                    { file: 'trips/porto.webp', caption: ['A courtyard between white walls', '白墙之间的庭院', '흰 벽 사이의 안뜰', '白い壁に囲まれた中庭'] },
                    { file: 'trips/porto-river.webp', caption: ["The Douro from above", "俯瞰杜罗河", "위에서 내려다본 도루강", "ドウロ川を見下ろして"] },
                    { file: 'trips/porto-ceiling.webp', caption: ["A carved ceiling and a crowded staircase", "雕花天花板和熙攘的楼梯", "조각 천장과 붐비는 계단", "彫刻の天井とにぎやかな階段"] },
                    { file: 'trips/porto-facade.webp', caption: ["Blue tiles around the windows", "窗边的蓝白瓷砖", "창가의 푸른 타일", "窓を囲む青と白のタイル"] },
                    { file: 'trips/porto-bridge.webp', caption: ["Above the riverside houses", "河畔街屋之上", "강변의 집들 너머로", "川沿いの家並みを見下ろして"] },
                    { file: 'trips/porto-mural.webp', caption: ["Stories painted in blue", "画在瓷砖上的蓝色故事", "푸른 타일에 그린 이야기", "青いタイルに描かれた物語"] },
                    { file: 'trips/porto-cafe.webp', caption: ["Mirrors and warm café lights", "咖啡馆的镜子与暖光", "카페의 거울과 따스한 조명", "カフェの鏡と暖かな明かり"] },
                    { file: 'trips/porto-panel.webp', caption: ["Along the tiled wall", "沿着瓷砖长墙", "타일 벽을 따라서", "タイルの壁に沿って"] },
                    { file: 'trips/porto-altar.webp', preview: true, caption: ["Gold beneath an arched ceiling", "拱顶下的金色祭坛", "아치 천장 아래 금빛 제단", "アーチの天井と黄金の祭壇"] },
                    { file: 'trips/porto-square.webp', caption: ["Looking back toward the square", "回望广场", "광장을 돌아보며", "広場を振り返って"] }
                ] }
        ]
    },
    {
        id: 'san-jose', region: 'US', date: [2025, 7],
        name: ['San José', '圣何塞', '산호세', 'サンノゼ'],
        stops: [
            { id: 'san-jose', location: [-121.886, 37.338],
                photos: [
                    { file: 'trips/south-bay.webp', cover: true, caption: ['A boardwalk in the South Bay, California', '加州南湾，夕阳下的栈道', '캘리포니아 사우스베이의 나무 데크 길', 'カリフォルニア州サウスベイの木道'] }
                ] },
            { id: 'stanford', name: ['Stanford', '斯坦福', '스탠퍼드', 'スタンフォード'], location: [-122.17, 37.427],
                photos: [
                    { file: 'trips/stanford.webp', preview: true, caption: ['The colonnade at the Cantor Arts Center', '坎托艺术中心的柱廊', '캔터 아트센터의 열주', 'カンター・アーツ・センターの列柱'] }
                ] }
        ]
    },
    {
        id: 'quebec-city', region: 'CA', date: [2025, 6],
        name: ['Québec City', '魁北克城', '퀘벡시티', 'ケベック・シティ'],
        stops: [
            { id: 'quebec-city', location: [-71.208, 46.814],
                photos: [
                    { file: 'trips/quebec-umbrellas.webp', cover: true, caption: ['Château Frontenac above a canopy of umbrellas', '彩伞上方，芳堤娜城堡露出屋顶', '알록달록한 우산 너머로 보이는 샤토 프롱트낙', '色とりどりの傘の向こうにシャトー・フロントナック'] },
                    { file: 'trips/quebec-frontenac.webp', caption: ['Copper roofs and brickwork in Old Québec', '魁北克老城的铜屋顶和砖墙', '퀘벡 구시가지의 구리 지붕과 벽돌담', 'ケベック旧市街の銅屋根とレンガの壁'] }
                ] }
        ]
    },
    {
        id: 'toronto', region: 'CA', date: [2025, 5],
        name: ['Toronto', '多伦多', '토론토', 'トロント'],
        stops: [
            { id: 'toronto', location: [-79.383, 43.653],
                photos: [
                    { file: 'trips/toronto-high-park.webp', cover: true, caption: ['The last cherry blossoms of spring in High Park', '海柏公园，春末的最后一拨樱花', '하이 파크에 남은 봄의 마지막 벚꽃', 'ハイパーク、春の終わりに咲く桜'] },
                    { file: 'trips/toronto-pink-tulips.webp', caption: ['Pink tulips and the shadows of branches', '粉色郁金香和路面上的树影', '분홍 튤립과 길 위에 드리운 나뭇가지 그림자', 'ピンクのチューリップと道に落ちる枝の影'] },
                    { file: 'trips/toronto-orange-tulips.webp', caption: ['A flame of orange against the stone wall', '石墙边的一片橙红', '돌담을 따라 피어난 주황빛 튤립', '石垣に沿って咲くオレンジ色のチューリップ'] }
                ] }
        ]
    },
    {
        id: 'sicily', region: 'IT', date: [2025, 4],
        name: ['Sicily', '西西里', '시칠리아', 'シチリア'],
        stops: [
            { id: 'sicily', location: [14.015, 37.59],
                photos: [
                    { file: 'trips/sicily-market.webp', caption: ['Lemons and oranges at a Sicilian market', '西西里集市上的柠檬和橙子', '시칠리아 시장의 레몬과 오렌지', 'シチリアの市場に並ぶレモンとオレンジ'] }
                ] },
            { id: 'taormina', name: ['Taormina', '陶尔米纳', '타오르미나', 'タオルミーナ'], location: [15.286, 37.852],
                photos: [
                    { file: 'trips/taormina.webp', cover: true, caption: ['The narrow beach at Isola Bella', '贝拉岛旁狭长的海滩', '이솔라 벨라의 좁은 해변', 'イゾラ・ベッラへ続く細い砂浜'] },
                    { file: 'trips/taormina-stairs.webp', caption: ['Stone steps between flowering branches', '花枝间的石阶', '꽃가지 사이로 난 돌계단', '花の間を下る石段'] },
                    { file: 'trips/taormina-flowers.webp', caption: ["Red flowers along the stone steps", "石阶边的红花", "돌계단 옆의 붉은 꽃", "石段に咲く赤い花"] },
                    { file: 'trips/taormina-street.webp', caption: ["Balconies above a narrow street", "小巷上方的阳台", "골목 위로 늘어선 발코니", "路地に張り出すバルコニー"] },
                    { file: 'trips/taormina-bay.webp', caption: ["The bay below Taormina", "陶尔米纳山下的海湾", "타오르미나 아래 펼쳐진 만", "タオルミーナの丘の下の入り江"] },
                    { file: 'trips/taormina-wall.webp', caption: ["On the wall above Isola Bella", "坐在俯瞰贝拉岛的石墙上", "이솔라 벨라를 내려다보는 돌담에 앉아", "イゾラ・ベッラを見下ろす石垣に座って"] },
                    { file: 'trips/taormina-terrace.webp', caption: ["The coastline from the terrace", "在露台远眺海岸线", "테라스에서 본 해안선", "テラスから眺めた海岸線"] },
                    { file: 'trips/taormina-gardens.webp', caption: ["A brick pavilion in the gardens", "花园里的砖砌小楼", "정원의 벽돌 정자", "庭園のれんが造りの小塔"] },
                    { file: 'trips/taormina-theatre.webp', caption: ["The ancient theatre in Taormina", "陶尔米纳古剧场", "타오르미나의 고대 극장", "タオルミーナの古代劇場"] },
                    { file: 'trips/taormina-arches.webp', caption: ["Along the brick arches", "红砖拱廊下", "붉은 벽돌 아치 아래", "赤れんがのアーチの下で"] },
                    { file: 'trips/taormina-pink.webp', caption: ["Afternoon light on a pink façade", "粉色外墙上的午后光影", "분홍빛 외벽에 비친 오후의 햇살", "ピンクの壁に差す午後の光"] }
                ] },
            { id: 'catania', name: ['Catania', '卡塔尼亚', '카타니아', 'カターニア'], location: [15.087, 37.503] }
        ]
    },
    {
        id: 'greece', region: 'GR', date: [2025, 3, 4],
        name: ['Greece', '希腊', '그리스', 'ギリシャ'],
        stops: [
            { id: 'athens', name: ['Athens', '雅典', '아테네', 'アテネ'], location: [23.728, 37.984],
                photos: [
                    { file: 'trips/athens-portico.webp', preview: true, caption: ['The Caryatid Porch on the Acropolis', '雅典卫城的女像柱廊', '아크로폴리스의 여인상 기둥', 'アクロポリスの少女像の柱廊'] }
                ] },
            { id: 'santorini', name: ['Santorini', '圣托里尼', '산토리니', 'サントリーニ'], location: [25.46, 36.394],
                photos: [
                    { file: 'trips/santorini.webp', cover: true, caption: ['Blue domes in the evening light', '暮色中的蓝顶教堂', '저녁빛 속의 푸른 돔', '夕暮れの青いドーム'] },
                    { file: 'trips/oia.webp', caption: ['White terraces above the sea in Oia', '伊亚海边的白色露台', '이아의 바다 위 하얀 테라스', 'イアの海を見下ろす白いテラス'] },
                    { file: 'trips/santorini-blue.webp', caption: ['A cross against the blue sky', '蓝天下的十字架', '푸른 하늘을 배경으로 한 십자가', '青空に浮かぶ十字架'] }
                ] }
        ]
    },
    {
        id: 'chicago', region: 'US', date: [2025, 3],
        name: ['Chicago', '芝加哥', '시카고', 'シカゴ'],
        stops: [
            { id: 'chicago', location: [-87.63, 41.878],
                photos: [
                    { file: 'trips/chicago-sunset.webp', cover: true, caption: ['Sunset over the Chicago skyline and Lake Michigan', '晚霞下的芝加哥天际线与密歇根湖', '노을이 물든 시카고의 스카이라인과 미시간호', '夕焼けに染まるシカゴの街並みとミシガン湖'] },
                    { file: 'trips/chicago.webp', detailOnly: true, caption: ['Chicago from above, with Lake Michigan beyond', '从高处眺望芝加哥和远处的密歇根湖', '시카고 도심 너머로 보이는 미시간호', '眼下のシカゴと遠くに見えるミシガン湖'] }
                ] }
        ]
    },
    {
        id: 'vancouver', region: 'CA', date: [2024, 11],
        name: ['Vancouver', '温哥华', '밴쿠버', 'バンクーバー'],
        stops: [
            { id: 'vancouver', location: [-123.121, 49.283],
                photos: [
                    { file: 'trips/vancouver-steam-clock.webp', cover: true, caption: ['Steam drifting past the streetlamps in Gastown', '煤气镇，蒸汽钟旁的灯光', '개스타운 가로등을 스치는 증기시계의 수증기', 'ギャスタウンの街灯をかすめる蒸気時計の煙'] },
                    { file: 'trips/vancouver-lions-gate.webp', caption: ['The road through Stanley Park to Lions Gate Bridge', '穿过斯坦利公园，通往狮门桥', '스탠리 파크를 지나 라이언스 게이트 브리지로 가는 길', 'スタンレーパークからライオンズゲートブリッジへ続く道'] },
                    { file: 'trips/vancouver-lights.webp', caption: ['A row of trees lit up after dark', '入夜后，树梢亮起一排灯', '어둠이 내리자 불이 켜진 가로수', '日暮れの後、明かりがともる並木'] }
                ] }
        ]
    },
    {
        id: 'montreal', region: 'CA', date: [2024, 9],
        name: ['Montréal', '蒙特利尔', '몬트리올', 'モントリオール'],
        stops: [
            { id: 'montreal', location: [-73.567, 45.502],
                photos: [
                    { file: 'trips/montreal-flowers.webp', cover: true, caption: ['An arch of red flowers in Old Montréal', '蒙特利尔老城，巷口的红花拱门', '올드 몬트리올 골목의 붉은 꽃 아치', 'モントリオール旧市街、路地を彩る赤い花のアーチ'] },
                    { file: 'trips/montreal-rain.webp', caption: ['A steeple in the rain beyond Rue Saint-Vincent', '雨中的圣文森特街口，远处的尖塔', '비 내리는 생뱅상 거리 너머의 첨탑', '雨のサンヴァンサン通りの向こうに見える尖塔'] }
                ] }
        ]
    }
];

function visitDate(trip) {
    const [year, start, end] = trip.date;
    const month = n => new Intl.DateTimeFormat(site.lang, { month: 'short' }).format(new Date(year, n - 1, 1));
    const range = month(start) + (end ? '–' + month(end) : '');
    return site.t([range + ' ' + year, year + '年' + range, year + '년 ' + range, year + '年' + range]);
}

// A stop has a stable URL even when more photos are added or reordered.
const visits = trips.flatMap(trip => trip.stops.map(stop => {
    const id = trip.id === stop.id ? trip.id : trip.id + '/' + stop.id;
    const name = stop.name || trip.name;
    const scenic = stop.photos?.filter(p => p.file && !p.detailOnly);
    const preview = scenic?.find(p => p.cover === true) || scenic?.find(p => p.preview === true);
    return { ...stop, id, name, trip, region: trip.region, page: stop.page || trip.page || 'albums.html#' + id,
        preview, cover: preview?.file, alt: preview?.caption || name };
}));
