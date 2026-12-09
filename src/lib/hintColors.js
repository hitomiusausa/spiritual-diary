// 今日のヒントの色：日本の伝統色（D-55）。五行ごと・明るさの段（bright／mid／dark）ごとに 6 色。
// 色名・読み・ローマ字・カラーコードは伝統色の辞典（irocore.com「伝統色のいろは」の一覧）を参考にした。
// note（由来のひとこと）は「◯◯は、<note>のこと。」と文の頭に入るので、色の名詞で終える。辞典の文を写さず、事実だけを Kiri が自分の言葉で書いたもの（12-09 に校正で書き直し）。
// en は英語版のための英語の色名（定着した英名があればそれ、なければ見た目を短く）。
// 金は白・灰しかないので、明るい順に段を分けた。dark は背景 #171522 とのコントラスト比がおよそ 1.9 以上（3:1 には届かないものもある。色の玉はランプの枠の中に出るので、形は枠で見える）。
export const TRADITIONAL_COLORS = Object.freeze({
  '木': {
    bright: [
      { name: '白緑', kana: 'びゃくろく', romaji: 'Byakuroku', en: 'Opal green', hex: '#DAEAD0', note: '孔雀石を細かく砕いた岩絵具の、やさしく淡い緑' },
      { name: '薄柳', kana: 'うすやなぎ', romaji: 'Usuyanagi', en: 'Pale willow', hex: '#E0E7AA', note: '芽吹いたばかりの柳の葉を思わせる、ほのかな黄緑' },
      { name: '浅緑', kana: 'あさみどり', romaji: 'Asamidori', en: 'Pale leaf green', hex: '#9BCF97', note: '春先の若葉のように、ごく薄く明るい緑' },
      { name: '若葉色', kana: 'わかばいろ', romaji: 'Wakaba-iro', en: 'Young leaf green', hex: '#A4CA68', note: '初夏の手前、草木にそろう若葉のやわらかな黄緑' },
      { name: '山葵色', kana: 'わさびいろ', romaji: 'Wasabi-iro', en: 'Wasabi green', hex: '#8EC298', note: 'すりおろした山葵を思わせる、白っぽい黄緑' },
      { name: '青磁色', kana: 'せいじいろ', romaji: 'Seiji-iro', en: 'Celadon', hex: '#7EBEA5', note: '青磁の器の肌のような、澄んだ浅い緑' },
    ],
    mid: [
      { name: '萌黄色', kana: 'もえぎいろ', romaji: 'Moegi-iro', en: 'Sprout green', hex: '#86B81B', note: '春に萌え出る芽のような、さえた黄緑' },
      { name: '青柳', kana: 'あおやぎ', romaji: 'Aoyagi', en: 'Willow green', hex: '#7BAA17', note: '春の柳が青みを深めたころの、力強い黄緑' },
      { name: '緑青', kana: 'ろくしょう', romaji: 'Rokusho', en: 'Verdigris', hex: '#5BAD92', note: '銅にできる錆や、孔雀石の顔料に見られる青緑' },
      { name: '山藍摺', kana: 'やまあいずり', romaji: 'Yamaaizuri', en: 'Muted teal', hex: '#67A2A0', note: '山藍の葉で布を摺り染めた、落ちついた青緑' },
      { name: '草色', kana: 'くさいろ', romaji: 'Kusa-iro', en: 'Grass green', hex: '#7B8D42', note: '夏の草が色濃くなったような、落ちついた黄緑' },
      { name: '鶯色', kana: 'うぐいすいろ', romaji: 'Uguisu-iro', en: 'Olive green', hex: '#838B0D', note: '鶯の羽を思わせる、暗くくすんだ黄緑' },
    ],
    dark: [
      { name: '木賊色', kana: 'とくさいろ', romaji: 'Tokusa-iro', en: 'Horsetail green', hex: '#22825D', note: '木賊という草の茎のような、青みのある濃い緑' },
      { name: '翠色', kana: 'すいしょく', romaji: 'Suishoku', en: 'Kingfisher green', hex: '#007E66', note: 'カワセミの羽の色にたとえられる、あざやかな緑' },
      { name: '松葉色', kana: 'まつばいろ', romaji: 'Matsuba-iro', en: 'Pine green', hex: '#3F7735', note: '松の葉のような、渋い青緑' },
      { name: '柚葉色', kana: 'ゆずはいろ', romaji: 'Yuzuha-iro', en: 'Yuzu leaf green', hex: '#006543', note: '柚子の葉のような、濃く暗い緑' },
      { name: '常磐色', kana: 'ときわいろ', romaji: 'Tokiwa-iro', en: 'Evergreen', hex: '#006428', note: '松や杉など、一年じゅう緑の木の葉の濃い緑' },
      { name: '千歳緑', kana: 'ちとせみどり', romaji: 'Chitosemidori', en: 'Deep pine green', hex: '#335719', note: '千年も緑を保つ松にたとえた、濃く暗い緑' },
    ],
  },
  '火': {
    bright: [
      { name: '赤香', kana: 'あかこう', romaji: 'Akakou', en: 'Peach', hex: '#F6B894', note: '香色に赤みをさした、淡くやわらかな橙' },
      { name: '朱華', kana: 'はねず', romaji: 'Hanezu', en: 'Pale vermilion', hex: '#F4A57A', note: '万葉集にも名が見える、黄みのある薄い赤' },
      { name: '曙色', kana: 'あけぼのいろ', romaji: 'Akebono-iro', en: 'Dawn orange', hex: '#F9A383', note: '夜明けの空を思わせる、淡い黄赤' },
      { name: '鴇色', kana: 'ときいろ', romaji: 'Toki-iro', en: 'Ibis pink', hex: '#F3A696', note: 'トキが飛ぶとき見える羽の裏の、やさしい桃色' },
      { name: '照柿', kana: 'てりがき', romaji: 'Terigaki', en: 'Ripe persimmon', hex: '#F89264', note: 'よく熟れて照りのある柿のような、濃い橙' },
      { name: '一重梅', kana: 'ひとえうめ', romaji: 'Hitoeume', en: 'Plum blossom', hex: '#F29C9F', note: '一重咲きの梅の花のような、明るい紅' },
    ],
    mid: [
      { name: '珊瑚色', kana: 'さんごいろ', romaji: 'Sango-iro', en: 'Coral', hex: '#EF8468', note: '赤い珊瑚を砕いた顔料の、明るく黄みのある赤' },
      { name: '柿色', kana: 'かきいろ', romaji: 'Kaki-iro', en: 'Persimmon orange', hex: '#DE6A1C', note: '柿の実のような、あざやかで濃い橙' },
      { name: '丹色', kana: 'にいろ', romaji: 'Ni-iro', en: 'Red ochre', hex: '#CD622C', note: '丹という古い赤の顔料にちなむ、赤土のような赤' },
      { name: '朱色', kana: 'しゅいろ', romaji: 'Shu-iro', en: 'Vermilion', hex: '#E94709', note: '朱肉でおなじみの、黄みのあるあざやかな赤' },
      { name: '紅葉色', kana: 'もみじいろ', romaji: 'Momiji-iro', en: 'Maple red', hex: '#E2421F', note: '秋の終わりに色づくカエデのような、あざやかな赤' },
      { name: '紅色', kana: 'べにいろ', romaji: 'Beni-iro', en: 'Safflower red', hex: '#E1344C', note: '紅花で濃く染めて生まれる、あざやかな赤' },
    ],
    dark: [
      { name: '真朱', kana: 'しんしゅ', romaji: 'Shinshu', en: 'Cinnabar', hex: '#D9341D', note: '天然の朱の顔料にちなむ、少し黒みのある赤' },
      { name: '柘榴色', kana: 'ざくろいろ', romaji: 'Zakuro-iro', en: 'Pomegranate', hex: '#C92E36', note: '熟した柘榴の実のような、深い赤' },
      { name: '紅樺', kana: 'べにかば', romaji: 'Benikaba', en: 'Russet', hex: '#B63D1B', note: '樺色に紅をさしたような、赤みの茶' },
      { name: '小豆色', kana: 'あずきいろ', romaji: 'Azuki-iro', en: 'Adzuki red', hex: '#A04940', note: '小豆の粒のような、暗みのある赤紫' },
      { name: '茜色', kana: 'あかねいろ', romaji: 'Akane-iro', en: 'Madder red', hex: '#B7282E', note: '茜という草の根で染めた、夕空にたとえられる赤' },
      { name: '臙脂色', kana: 'えんじいろ', romaji: 'Enji-iro', en: 'Carmine', hex: '#9B003F', note: '黒みを帯びた、深くつややかな紅' },
    ],
  },
  '土': {
    bright: [
      { name: '鳥の子色', kana: 'とりのこいろ', romaji: 'Torinoko-iro', en: 'Eggshell', hex: '#F8EED1', note: '卵の殻を鳥の子と呼んだことにちなむ、ごく淡い黄' },
      { name: '菜の花色', kana: 'なのはないろ', romaji: 'Nanohana-iro', en: 'Canola yellow', hex: '#FCD900', note: '春の菜の花畑のような、明るい黄色' },
      { name: '梔子色', kana: 'くちなしいろ', romaji: 'Kuchinashi-iro', en: 'Gardenia yellow', hex: '#FFD768', note: 'クチナシの実で染める、赤みのさした黄色' },
      { name: '麦藁色', kana: 'むぎわらいろ', romaji: 'Mugiwara-iro', en: 'Straw', hex: '#E3C576', note: '麦わら帽子を思わせる、くすんだ黄色' },
      { name: '山吹色', kana: 'やまぶきいろ', romaji: 'Yamabuki-iro', en: 'Golden yellow', hex: '#F8B400', note: '山吹の花のような、赤みのあるあざやかな黄' },
      { name: '杏色', kana: 'あんずいろ', romaji: 'Anzu-iro', en: 'Apricot', hex: '#F4A466', note: '熟した杏の実のような、やわらかな橙' },
    ],
    mid: [
      { name: '小麦色', kana: 'こむぎいろ', romaji: 'Komugi-iro', en: 'Wheat', hex: '#E4A343', note: '実った小麦の粒のような、赤みのある黄色' },
      { name: '伽羅色', kana: 'きゃらいろ', romaji: 'Kyara-iro', en: 'Tan', hex: '#D8A373', note: '香木の伽羅にちなむ、落ちついた黄褐色' },
      { name: '琥珀色', kana: 'こはくいろ', romaji: 'Kohaku-iro', en: 'Amber', hex: '#EA930A', note: '琥珀の石のように、透きとおった黄褐色' },
      { name: '黄土色', kana: 'おうどいろ', romaji: 'Oudo-iro', en: 'Ochre', hex: '#CE9B0E', note: '黄色い土からとった顔料の、赤みのある黄' },
      { name: '飴色', kana: 'あめいろ', romaji: 'Ame-iro', en: 'Caramel', hex: '#CD6118', note: '昔ながらの水飴のような、深みのある橙' },
      { name: '胡桃色', kana: 'くるみいろ', romaji: 'Kurumi-iro', en: 'Walnut', hex: '#A86F4C', note: '胡桃の木の皮や実の外皮で染める、やさしい黄褐色' },
    ],
    dark: [
      { name: '煉瓦色', kana: 'れんがいろ', romaji: 'Renga-iro', en: 'Brick red', hex: '#AA5C3F', note: '赤煉瓦の壁のような、くすんだ赤茶' },
      { name: '唐茶', kana: 'からちゃ', romaji: 'Karacha', en: 'Golden brown', hex: '#A06705', note: '黄みを帯びた、あたたかく落ちついた茶色' },
      { name: '檜皮色', kana: 'ひはだいろ', romaji: 'Hihada-iro', en: 'Cypress bark', hex: '#7B4334', note: '檜の皮のような、黒みのある深い赤茶' },
      { name: '鳶色', kana: 'とびいろ', romaji: 'Tobi-iro', en: 'Auburn', hex: '#7A380F', note: '空を舞うトビの羽のような、暗い赤茶' },
      { name: '栗皮色', kana: 'くりかわいろ', romaji: 'Kurikawa-iro', en: 'Chestnut', hex: '#6A4028', note: '栗の皮のような、黒みのある赤茶' },
      { name: '羊羹色', kana: 'ようかんいろ', romaji: 'Youkan-iro', en: 'Dark chocolate', hex: '#6D3C14', note: 'お菓子の羊羹のような、赤みのある濃い茶' },
    ],
  },
  '金': {
    bright: [
      { name: '月白', kana: 'げっぱく', romaji: 'Geppaku', en: 'Moonlight white', hex: '#F6F7F8', note: '月の光にたとえられる、ほんのり青みのある白' },
      { name: '卯の花色', kana: 'うのはないろ', romaji: 'Unohana-iro', en: 'Blossom white', hex: '#FBFBF6', note: '初夏に咲く卯の花のような、少し黄みのある白' },
      { name: '白練', kana: 'しろねり', romaji: 'Shironeri', en: 'Silk white', hex: '#FCFAF2', note: '練った絹のつやを思わせる、やわらかな白' },
      { name: '胡粉色', kana: 'ごふんいろ', romaji: 'Gofun-iro', en: 'Chalk white', hex: '#FFFFFC', note: '貝殻からつくる白い絵具、胡粉のような白' },
      { name: '白百合色', kana: 'しらゆりいろ', romaji: 'Shirayuri-iro', en: 'Lily white', hex: '#FDFCF5', note: '白百合の花のような、やわらかな白' },
      { name: '生成色', kana: 'きなりいろ', romaji: 'Kinari-iro', en: 'Ecru', hex: '#F7EFE3', note: 'さらす前の木綿のような、ほんのり温かい白' },
    ],
    mid: [
      { name: '白銅色', kana: 'はくどういろ', romaji: 'Hakudou-iro', en: 'Pale steel', hex: '#D3DBE2', note: '白銅という金属のような、少し青みの明るい灰' },
      { name: '小町鼠', kana: 'こまちねず', romaji: 'Komachinezu', en: 'Pearl', hex: '#E5E2E4', note: 'ほんのり赤みをさした、華やかで淡い灰色' },
      { name: '灰桜', kana: 'はいざくら', romaji: 'Haizakura', en: 'Ash rose', hex: '#E8D3D1', note: '桜の色に灰色をまぜたような、やさしい淡い色' },
      { name: '柳鼠', kana: 'やなぎねずみ', romaji: 'Yanaginezumi', en: 'Sage', hex: '#C8D5BB', note: '柳の葉の緑をほんのり帯びた、やさしい灰色' },
      { name: '空色鼠', kana: 'そらいろねず', romaji: 'Soraironezu', en: 'Cloudy sky', hex: '#B8C8D1', note: '薄曇りの空を思わせる、青みのある明るい灰' },
      { name: '銀色', kana: 'ぎんいろ', romaji: 'Gin-iro', en: 'Silver', hex: '#C0C0C0', note: 'しろがねとも呼ばれる、金属の光をもつ灰色' },
    ],
    dark: [
      { name: '錫色', kana: 'すずいろ', romaji: 'Suzu-iro', en: 'Pewter', hex: '#9EA1A3', note: '錫という金属のような、銀に近い明るい灰' },
      { name: '灰色', kana: 'はいいろ', romaji: 'Hai-iro', en: 'Ash gray', hex: '#9F9D9A', note: 'ものが燃えたあとの灰のような、白と黒のあいだの色' },
      { name: '浅葱鼠', kana: 'あさぎねず', romaji: 'Asaginezu', en: 'Blue gray', hex: '#94A8B0', note: '浅葱色をほんのり帯びた、曇り空のような灰色' },
      { name: '鳩羽鼠', kana: 'はとばねずみ', romaji: 'Hatobanezumi', en: 'Dove gray', hex: '#9E8B8E', note: '鳩の羽のような、わずかに赤みのある灰紫' },
      { name: '鉛色', kana: 'なまりいろ', romaji: 'Namari-iro', en: 'Lead gray', hex: '#7B7C7D', note: '鉛という金属のような、少し青みのある灰色' },
      { name: '素鼠', kana: 'すねずみ', romaji: 'Sunezumi', en: 'Stone gray', hex: '#737373', note: 'ほかの色がまじらない、まっすぐな灰色' },
    ],
  },
  '水': {
    bright: [
      { name: '白縹', kana: 'しろはなだ', romaji: 'Shirohanada', en: 'Ice blue', hex: '#DFF2FC', note: '縹色の仲間でいちばん淡い、白に近い青' },
      { name: '甕覗', kana: 'かめのぞき', romaji: 'Kamenozoki', en: 'Powder blue', hex: '#C5E4ED', note: '藍の甕を少しのぞいただけのような、ごく淡い青' },
      { name: '薄浅葱', kana: 'うすあさぎ', romaji: 'Usuasagi', en: 'Light aqua', hex: '#A2D7DD', note: '浅葱色を薄くしたような、すずしい淡い青緑' },
      { name: '水色', kana: 'みずいろ', romaji: 'Mizu-iro', en: 'Water blue', hex: '#7FCCE3', note: '澄んだ水を思わせる、淡くやさしい青' },
      { name: '勿忘草', kana: 'わすれなぐさ', romaji: 'Wasurenagusa', en: 'Forget-me-not', hex: '#9CC5E6', note: '勿忘草の小さな花のような、明るい青' },
      { name: '白群', kana: 'びゃくぐん', romaji: 'Byakugun', en: 'Pale turquoise', hex: '#83CCD2', note: '岩絵具の群青を細かくした、白みのある青' },
    ],
    mid: [
      { name: '空色', kana: 'そらいろ', romaji: 'Sora-iro', en: 'Sky blue', hex: '#73B8E2', note: '晴れた昼の空のような、明るくやさしい青' },
      { name: '露草色', kana: 'つゆくさいろ', romaji: 'Tsuyukusa-iro', en: 'Dayflower blue', hex: '#71A4D9', note: '朝に咲く露草の花にちなむ、明るい青' },
      { name: '浅葱色', kana: 'あさぎいろ', romaji: 'Asagi-iro', en: 'Teal blue', hex: '#00A5BF', note: '若いネギの葉にちなむ、緑みのある薄い藍' },
      { name: '千草色', kana: 'ちぐさいろ', romaji: 'Chigusa-iro', en: 'Cerulean', hex: '#3A8FB7', note: '露草（千草）の花にちなむ、わずかに緑みの青' },
      { name: '天色', kana: 'あまいろ', romaji: 'Ama-iro', en: 'Azure', hex: '#0086CC', note: 'よく晴れた空のような、あざやかな青' },
      { name: '縹色', kana: 'はなだいろ', romaji: 'Hanada-iro', en: 'Hanada blue', hex: '#0086AD', note: '藍色より薄く、浅葱色より濃い、藍染の青' },
    ],
    dark: [
      { name: '潤色', kana: 'うるみいろ', romaji: 'Urumi-iro', en: 'Deep teal', hex: '#246A84', note: 'うるんだようなつやを名にもつ、深く渋い青' },
      { name: '群青色', kana: 'ぐんじょういろ', romaji: 'Gunjou-iro', en: 'Ultramarine', hex: '#005BAA', note: '岩絵具の群青にちなむ、紫みのある深い青' },
      { name: '紺碧', kana: 'こんぺき', romaji: 'Konpeki', en: 'Deep azure', hex: '#005B98', note: '真夏の青空のような、深く濃い青' },
      { name: '瑠璃色', kana: 'るりいろ', romaji: 'Ruri-iro', en: 'Lapis blue', hex: '#004898', note: '宝石の瑠璃のような、冴えた深い青' },
      { name: '藍色', kana: 'あいいろ', romaji: 'Ai-iro', en: 'Indigo', hex: '#004C71', note: '藍の葉で染める、深く落ちついた青' },
      { name: '御納戸色', kana: 'おなんどいろ', romaji: 'Onando-iro', en: 'Onando blue', hex: '#007083', note: '江戸のころに好まれた、緑みのある暗い青' },
    ],
  },
});
