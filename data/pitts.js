// The album supplies the map and cover links. The journal supplies the original writing.
// Photographs are in reading order. Album-specific layout choices stay here.
const notebook = (() => {
    function photo(entry, number, width, height, label, file = entry.photos[number - 1]) {
        return { file, width, height, label, caption: entry.captions?.[number - 1] };
    }

    return {
        album: albums.find(album => album.id === 'pitts'),
        location: ['Pennsylvania', '匹兹堡', '피츠버그', 'ピッツバーグ'],
        opening: [
            photo(entries.beige, 1, 1258, 900, "City of Bridges"),
            photo(entries.yellow, 3, 766, 1280, "Morewood Ave."),
            photo(entries.sora, 1, 1202, 902, "Duquesne Incline")
        ],
        chapters: [
            {
                id: "autumn", title: ["Yellow autumn","金色的秋天","노란 가을","黄色い秋"],
                place: "Downtown / Duquesne Incline",
                notes: [entries.yellow, entries.brown, entries.beige, entries.sora, entries.red],
                lead: {
                    en: "It seems that yellow is not just the color of autumn, but also the color of Pittsburgh!",
                    zh: "看来黄色不只是秋天的颜色，更是匹兹堡的颜色呀！"
                },
                flow: [
                    photo(entries.yellow, 1, 1280, 721, "Carnegie Mellon"),
                    photo(entries.yellow, 2, 1280, 721, "Morewood Ave."),
                    photo(entries.brown, 3, 766, 1280, "Pittsburgh"),
                    photo(entries.brown, 1, 1280, 721, "Pittsburgh"),
                    photo(entries.brown, 2, 1280, 721, "Pittsburgh"),
                    { excerpt: {
                        en: "It had been a while since I had seen towering skyscrapers, and I suddenly felt like I had 'entered the city'.",
                        zh: "许久不见高楼大厦，顿时感觉自己“进城了”。"
                    } },
                    photo(entries.red, 3, 766, 1280, "Randyland"),
                    photo(entries.red, 1, 1280, 721, "Randyland"),
                    photo(entries.red, 2, 1280, 721, "Randyland")
                ],
                feature: {
                    id: "overlook",
                    pairs: [
                        [photo(entries.beige, 2, 1602, 902, "Pittsburgh", "web/pitts_beige_2-1602.webp"), photo(entries.beige, 3, 766, 1280, "Duquesne Incline")],
                        [photo(entries.sora, 3, 766, 1280, "Duquesne Incline"), photo(entries.sora, 2, 1602, 902, "Pittsburgh", "web/pitts_sora_2-1602.webp")]
                    ]
                }
            },
            {
                id: "houses", title: ["Little houses","街边的小房子","작은 집들","小さな家々"],
                place: "Shadyside",
                notes: [entries.skyblue, entries.dark_red, entries.dark_green, entries.green, entries.navyblue],
                lead: {
                    en: "I also dream about having a house like this someday, one that I would design myself!",
                    zh: "也会幻想自己会不会有一天，也能拥有一座这样的小屋，而且一定会自己操刀设计的！"
                },
                flow: [
                    photo(entries.green, 2, 726, 969, "Shadyside"),
                    photo(entries.green, 1, 735, 970, "Bayard Rd."),
                    photo(entries.dark_red, 1, 1280, 720, "Shadyside"),
                    photo(entries.skyblue, 1, 687, 969, "Shadyside"),
                    photo(entries.skyblue, 2, 648, 970, "Shadyside"),
                    { excerpt: {
                        en: "Thinking about having a house suddenly gives me more motivation for learning and work.",
                        zh: "日记嘛，还是想一些理想主义的、开心的事情！"
                    } },
                    photo(entries.skyblue, 3, 1280, 960, "Shadyside"),
                    photo(entries.green, 3, 1280, 1051, "Shadyside"),
                    photo(entries.dark_red, 2, 1049, 1280, "Shadyside"),
                    photo(entries.dark_green, 1, 810, 969, "Shadyside"),
                    photo(entries.dark_green, 2, 1280, 960, "Shadyside"),
                    photo(entries.navyblue, 3, 1049, 1280, "Shadyside"),
                    photo(entries.navyblue, 2, 728, 970, "Shadyside"),
                    photo(entries.navyblue, 1, 726, 969, "Shadyside")
                ]
            },
            {
                id: "spring", title: ["Spring flowers","春天的花树","봄꽃","春の花"],
                place: "Morewood Ave. / CMU",
                notes: [entries.light_pink, entries.dark_blue, entries.light_purple, entries.orange, entries.light_blue],
                lead: {
                    en: "I remember a Tuesday afternoon in late March when I strolled from home to a favorite spicy hotpot restaurant near the University of Pittsburgh.",
                    zh: "我还记得三月底的一个周二的下午，我从家走路去匹兹堡大学附近喜欢的麻辣烫店吃晚饭；其实吃饭真的不是为了吃饭，是为了在日光下走走，吹吹风。"
                },
                flow: [
                    photo(entries.light_pink, 2, 955, 1273, "Morewood Ave."),
                    photo(entries.orange, 3, 1280, 825, "Shadyside"),
                    photo(entries.light_pink, 1, 885, 1273, "Shadyside"),
                    photo(entries.light_pink, 3, 810, 1077, "Carnegie Mellon"),
                    photo(entries.light_pink, 4, 807, 1077, "Carnegie Mellon"),
                    { excerpt: {
                        en: "Every time I go somewhere new, I want to sort through my photos and write about my experiences, like I did when I was younger.",
                        zh: "每去一个地方，整理照片，多少写些文字，好像年少时那样。"
                    } },
                    photo(entries.orange, 1, 286, 424, "Morewood Ave."),
                    photo(entries.orange, 2, 873, 1272, "Spring"),
                    photo(entries.light_blue, 1, 885, 1273, "Fifth Ave."),
                    photo(entries.light_blue, 2, 870, 1273, "Fifth Ave."),
                    photo(entries.light_blue, 3, 1280, 745, "Fifth Ave."),
                    photo(entries.light_purple, 3, 807, 1077, "Spring"),
                    photo(entries.light_purple, 4, 807, 1078, "Fifth Ave."),
                    photo(entries.light_purple, 1, 885, 1272, "Fifth Ave."),
                    photo(entries.dark_blue, 3, 810, 1077, "Golden hour"),
                    photo(entries.dark_blue, 4, 807, 1077, "CMU"),
                    photo(entries.dark_blue, 2, 955, 1273, "CMU"),
                    photo(entries.dark_blue, 1, 885, 1273, "CMU")
                ]
            }
        ],
        portrait: {
            id: 'people', title: ["Under the cherry tree","樱花树下的两个人","벚나무 아래 두 사람","桜の下のふたり"],
            place: 'Pittsburgh, PA',
            photo: photo(entries.light_purple, 2, 885, 1272, "Under the cherry tree")
        }
    };
})();
