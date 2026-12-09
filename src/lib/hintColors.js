// 今日のヒントの色：日本の伝統色（D-55）。五行ごと・明るさの段（bright／mid／dark）ごとに 6 色。
// 色名・読み・ローマ字・カラーコードは伝統色の辞典（irocore.com「伝統色のいろは」の一覧）を参考にした。
// note（由来のひとこと）は辞典の文を写さず、事実だけを Kiri が自分の言葉で書いたもの。
// en は英語版のための英語の色名（定着した英名があればそれ、なければ見た目を短く）。
// 金は白・灰しかないので、明るい順に段を分けた。dark は背景 #171522 に沈まないものだけ。
export const TRADITIONAL_COLORS = Object.freeze({
  '木': {
    bright: [
      { name: '白緑', kana: 'びゃくろく', romaji: 'Byakuroku', en: 'Opal green', hex: '#DAEAD0', note: '孔雀石から作られる岩絵具の、淡くやさしい緑の色' },
      { name: '薄柳', kana: 'うすやなぎ', romaji: 'Usuyanagi', en: 'Pale willow', hex: '#E0E7AA', note: '春の日差しを受けた柳の若葉のような、淡い黄緑の色' },
      { name: '浅緑', kana: 'あさみどり', romaji: 'Asamidori', en: 'Spring green', hex: '#9BCF97', note: '春に芽吹いたばかりの若葉のような、うすい緑の色' },
      { name: '若葉色', kana: 'わかばいろ', romaji: 'Wakaba-iro', en: 'Young leaf green', hex: '#A4CA68', note: '夏を迎える前の草木の若葉のような、やわらかな黄緑' },
      { name: '山葵色', kana: 'わさびいろ', romaji: 'Wasabi-iro', en: 'Wasabi green', hex: '#8EC298', note: 'すりおろしたばかりの山葵のような、薄い黄緑の色' },
      { name: '青磁色', kana: 'せいじいろ', romaji: 'Seiji-iro', en: 'Celadon', hex: '#7EBEA5', note: '青磁の焼き物の肌を思わせる、浅く澄んだ緑の色' },
    ],
    mid: [
      { name: '萌黄色', kana: 'もえぎいろ', romaji: 'Moegi-iro', en: 'Sprout green', hex: '#86B81B', note: '春先に萌え出る若葉のような、さえた黄緑。平安からの色' },
      { name: '青柳', kana: 'あおやぎ', romaji: 'Aoyagi', en: 'Willow green', hex: '#7BAA17', note: '青みを増した春の柳の葉のような、強い黄緑の色' },
      { name: '緑青', kana: 'ろくしょう', romaji: 'Rokusho', en: 'Verdigris', hex: '#5BAD92', note: '銅に生まれる錆のような、明るい青緑。孔雀石の顔料の色' },
      { name: '山藍摺', kana: 'やまあいずり', romaji: 'Yamaaizuri', en: 'Muted teal', hex: '#67A2A0', note: '山藍で摺り染めた布の色。万葉集にも詠まれた青緑' },
      { name: '草色', kana: 'くさいろ', romaji: 'Kusa-iro', en: 'Grass green', hex: '#7B8D42', note: 'みずみずしい若草が色濃くなったような、くすんだ黄緑' },
      { name: '鶯色', kana: 'うぐいすいろ', romaji: 'Uguisu-iro', en: 'Olive green', hex: '#838B0D', note: '鶯の羽のような、くすんだ暗い黄緑。江戸からの色名' },
    ],
    dark: [
      { name: '木賊色', kana: 'とくさいろ', romaji: 'Tokusa-iro', en: 'Horsetail green', hex: '#22825D', note: '木賊の茎のような、青みがかった濃い緑。鎌倉以前からの色' },
      { name: '翠色', kana: 'すいしょく', romaji: 'Suishoku', en: 'Kingfisher green', hex: '#007E66', note: 'カワセミの羽のような、あざやかな緑。翠緑とも呼ぶ色' },
      { name: '松葉色', kana: 'まつばいろ', romaji: 'Matsuba-iro', en: 'Pine green', hex: '#3F7735', note: '枕草子にも名が見える、松の葉のような渋い青緑' },
      { name: '柚葉色', kana: 'ゆずはいろ', romaji: 'Yuzuha-iro', en: 'Yuzu leaf green', hex: '#006543', note: '柚子の葉に由来する、濃く暗い緑。ゆばいろとも読む色' },
      { name: '常磐色', kana: 'ときわいろ', romaji: 'Tokiwa-iro', en: 'Evergreen', hex: '#006428', note: '松や杉など、いつも緑の木々の葉のような濃い緑' },
      { name: '千歳緑', kana: 'ちとせみどり', romaji: 'Chitosemidori', en: 'Deep pine green', hex: '#335719', note: '松の葉の緑のような、濃く暗い緑。せんざいみどりとも' },
    ],
  },
  '火': {
    bright: [
      { name: '赤香', kana: 'あかこう', romaji: 'Akakou', en: 'Peach', hex: '#F6B894', note: '赤みがかった、淡くやわらかな橙。あかこうと読む色' },
      { name: '朱華', kana: 'はねず', romaji: 'Hanezu', en: 'Pale vermilion', hex: '#F4A57A', note: '万葉集にもその名が見える、黄みがかった薄い赤の色' },
      { name: '曙色', kana: 'あけぼのいろ', romaji: 'Akebono-iro', en: 'Dawn orange', hex: '#F9A383', note: '曙の空を思わせる、朝焼けのような淡い黄赤の色' },
      { name: '鴇色', kana: 'ときいろ', romaji: 'Tokiiro', en: 'Ibis pink', hex: '#F3A696', note: '鴇の風切羽のような、黄みがかった淡くやさしい桃色' },
      { name: '照柿', kana: 'てりがき', romaji: 'Terigaki', en: 'Ripe persimmon', hex: '#F89264', note: '熟した柿の皮によく似た、赤みがかった濃い橙の色' },
      { name: '一重梅', kana: 'ひとえうめ', romaji: 'Hitoeume', en: 'Plum blossom', hex: '#F29C9F', note: '一重咲きの梅の花のような、明るい紅。平安の装束の色' },
    ],
    mid: [
      { name: '珊瑚色', kana: 'さんごいろ', romaji: 'Sango-iro', en: 'Coral', hex: '#EF8468', note: '赤い珊瑚を粉にした顔料の、黄みがかった明るい赤' },
      { name: '柿色', kana: 'かきいろ', romaji: 'Kaki-iro', en: 'Persimmon orange', hex: '#DE6A1C', note: '柿の実のような、あざやかで濃い橙。古くからの色名' },
      { name: '丹色', kana: 'にいろ', romaji: 'Ni-iro', en: 'Red ochre', hex: '#CD622C', note: '最古の赤の顔料・丹にちなむ、赤土のような渋い赤' },
      { name: '朱色', kana: 'しゅいろ', romaji: 'Shu-iro', en: 'Vermilion', hex: '#E94709', note: '朱肉のような、黄みを帯びたあざやかな赤の色' },
      { name: '紅葉色', kana: 'もみじいろ', romaji: 'Momiji-iro', en: 'Maple red', hex: '#E2421F', note: '晩秋に赤く色づくカエデのような、あざやかな赤の色' },
      { name: '紅色', kana: 'べにいろ', romaji: 'Beni-iro', en: 'Safflower red', hex: '#E1344C', note: '紅花を濃く染めて生まれる、あざやかな赤の色' },
    ],
    dark: [
      { name: '真朱', kana: 'しんしゅ', romaji: 'Shinshu', en: 'Cinnabar', hex: '#D9341D', note: '天然の赤い顔料・朱に由来する、少し黒みのある赤' },
      { name: '柘榴色', kana: 'ざくろいろ', romaji: 'Zakuro-iro', en: 'Pomegranate', hex: '#C92E36', note: '柘榴の実のような、紅みを帯びた深い赤の色' },
      { name: '紅樺', kana: 'べにかば', romaji: 'Benikaba', en: 'Russet', hex: '#B63D1B', note: '紅色がかった樺色。蒲の穂を思わせる赤みの茶' },
      { name: '小豆色', kana: 'あずきいろ', romaji: 'Azuki-iro', en: 'Adzuki red', hex: '#A04940', note: '赤小豆の実のような、暗みのある赤。江戸からの色名' },
      { name: '茜色', kana: 'あかねいろ', romaji: 'Akane-iro', en: 'Madder red', hex: '#B7282E', note: '茜草の根で染めた、夕暮れの空にたとえられる赤' },
      { name: '臙脂色', kana: 'えんじいろ', romaji: 'Enji-iro', en: 'Carmine', hex: '#9B003F', note: '黒みをおびた、深くつややかな紅。古くからある色名' },
    ],
  },
  '土': {
    bright: [
      { name: '鳥の子色', kana: 'とりのこいろ', romaji: 'Torinoko-iro', en: 'Eggshell', hex: '#F8EED1', note: '鳥の子＝玉子の殻の色にちなむ、ごく淡い黄の色' },
      { name: '菜の花色', kana: 'なのはないろ', romaji: 'Nanohana-iro', en: 'Canola yellow', hex: '#FCD900', note: '菜の花のような、明るくあざやかな黄色。菜種色とも' },
      { name: '梔子色', kana: 'くちなしいろ', romaji: 'Kuchinashi-iro', en: 'Gardenia yellow', hex: '#FFD768', note: 'クチナシの実で染めた、少し赤みのある黄色' },
      { name: '麦藁色', kana: 'むぎわらいろ', romaji: 'Mugiwara-iro', en: 'Straw', hex: '#E3C576', note: '麦藁帽子のような、赤みを帯びたくすんだ黄色' },
      { name: '山吹色', kana: 'やまぶきいろ', romaji: 'Yamabuki-iro', en: 'Golden yellow', hex: '#F8B400', note: '山吹の花のような、あざやかな赤みの黄。平安からの色' },
      { name: '杏色', kana: 'あんずいろ', romaji: 'Anzu-iro', en: 'Apricot', hex: '#F4A466', note: '梅の近縁の杏、その熟した実のような、やわらかな橙' },
    ],
    mid: [
      { name: '小麦色', kana: 'こむぎいろ', romaji: 'Komugi-iro', en: 'Wheat', hex: '#E4A343', note: '小麦の粒のような、やわらかな赤みのある黄色' },
      { name: '伽羅色', kana: 'きゃらいろ', romaji: 'Kyara-iro', en: 'Tan', hex: '#D8A373', note: '香木の伽羅にちなむ、茶色がかった落ちついた黄褐色' },
      { name: '琥珀色', kana: 'こはくいろ', romaji: 'Kohaku-iro', en: 'Amber', hex: '#EA930A', note: '琥珀の石を思わせる、透きとおるような黄褐色' },
      { name: '黄土色', kana: 'おうどいろ', romaji: 'Odo-iro', en: 'Ochre', hex: '#CE9B0E', note: '黄みの土を精製した顔料・黄土の、赤みがかった黄色' },
      { name: '飴色', kana: 'あめいろ', romaji: 'Ame-iro', en: 'Caramel', hex: '#CD6118', note: '麦から作った昔の水飴にちなむ、深みのある橙の色' },
      { name: '胡桃色', kana: 'くるみいろ', romaji: 'Kurumi-iro', en: 'Walnut', hex: '#A86F4C', note: '胡桃の木の皮や実の外皮で染めた、やさしい黄褐色' },
    ],
    dark: [
      { name: '煉瓦色', kana: 'れんがいろ', romaji: 'Renga-iro', en: 'Brick red', hex: '#AA5C3F', note: '赤煉瓦のような、赤みのくすんだ茶色。明治からの色名' },
      { name: '唐茶', kana: 'からちゃ', romaji: 'Karacha', en: 'Golden brown', hex: '#A06705', note: '黄みがかった茶色。落ちついた、あたたかみのある色' },
      { name: '檜皮色', kana: 'ひはだいろ', romaji: 'Hihada-iro', en: 'Cypress bark', hex: '#7B4334', note: '黒みがかった蘇芳色のような、深い染めの色' },
      { name: '鳶色', kana: 'とびいろ', romaji: 'Tobi-iro', en: 'Auburn', hex: '#7A380F', note: '空を舞うトビの羽毛のような、赤く暗い茶褐色' },
      { name: '栗皮色', kana: 'くりかわいろ', romaji: 'Kurikawa-iro', en: 'Chestnut', hex: '#6A4028', note: '栗の皮によく似た、黒みがかった赤褐色。栗皮茶とも' },
      { name: '羊羹色', kana: 'ようかんいろ', romaji: 'Youkan-iro', en: 'Dark chocolate', hex: '#6D3C14', note: 'お菓子の羊羹のような、わずかに赤みのある濃い茶色' },
    ],
  },
  '金': {
    bright: [
      { name: '月白', kana: 'げっぱく', romaji: 'Geppaku', en: 'Moonlight white', hex: '#F6F7F8', note: '月の光を思わせる、ほんのり青みを含んだ白の色' },
      { name: '卯の花色', kana: 'うのはないろ', romaji: 'Unohana-iro', en: 'Blossom white', hex: '#FBFBF6', note: '卯の花のような、わずかに黄みの白。平安からの代表的な白' },
      { name: '白練', kana: 'しろねり', romaji: 'Shironeri', en: 'Silk white', hex: '#FCFAF2', note: '絹ならではの光沢を帯びた、やわらかな白の色' },
      { name: '胡粉色', kana: 'ごふんいろ', romaji: 'Gofun-iro', en: 'Chalk white', hex: '#FFFFFC', note: '日本画にも使われる白い顔料・胡粉の、ほのかに黄みの白' },
      { name: '白百合色', kana: 'しらゆりいろ', romaji: 'Shirayuri-iro', en: 'Lily white', hex: '#FDFCF5', note: '白百合の花のような白。明治以降に西洋から伝わった色名' },
      { name: '生成色', kana: 'きなりいろ', romaji: 'Kinari-iro', en: 'Ecru', hex: '#F7EFE3', note: 'さらす前の木綿のような、わずかに赤みのある黄みの白' },
    ],
    mid: [
      { name: '白銅色', kana: 'はくどういろ', romaji: 'Hakudou-iro', en: 'Pale steel', hex: '#D3DBE2', note: '金属の白銅にちなむ、わずかに青みを含んだ明るい灰色' },
      { name: '小町鼠', kana: 'こまちねず', romaji: 'Komachinezu', en: 'Pearl', hex: '#E5E2E4', note: 'ほんのり赤みを帯びた、上品で華やかな淡い灰色' },
      { name: '灰桜', kana: 'はいざくら', romaji: 'Haizakura', en: 'Ash rose', hex: '#E8D3D1', note: 'やや灰色がかった、明るくやわらかな桜の色' },
      { name: '柳鼠', kana: 'やなぎねずみ', romaji: 'Yanaginezumi', en: 'Sage', hex: '#C8D5BB', note: '柳の緑を帯びた灰色。薄く緑がかったやさしい色' },
      { name: '空色鼠', kana: 'そらいろねず', romaji: 'Soraironezu', en: 'Cloudy sky', hex: '#B8C8D1', note: '薄曇りの空のような、青みを含んだ明るい灰色' },
      { name: '銀色', kana: 'ぎんいろ', romaji: 'Gin-iro', en: 'Silver', hex: '#C0C0C0', note: '白金とも呼ばれる、美しい金属の光沢をもつ灰色' },
    ],
    dark: [
      { name: '錫色', kana: 'すずいろ', romaji: 'Suzu-iro', en: 'Pewter', hex: '#9EA1A3', note: '銀白色の金属・錫にちなむ、銀色に近い明るい灰色' },
      { name: '灰色', kana: 'はいいろ', romaji: 'Hai-iro', en: 'Ash gray', hex: '#9F9D9A', note: '白と黒のちょうどあいだ。ものを燃やした灰のような色' },
      { name: '浅葱鼠', kana: 'あさぎねず', romaji: 'Asaginezu', en: 'Blue gray', hex: '#94A8B0', note: '曇り空の色に近い、浅葱色をおびた渋い鼠色' },
      { name: '鳩羽鼠', kana: 'はとばねずみ', romaji: 'Hatobanezumi', en: 'Dove gray', hex: '#9E8B8E', note: '藤色に鼠色をかけた、ほんのり赤みのある灰紫の色' },
      { name: '鉛色', kana: 'なまりいろ', romaji: 'Namari-iro', en: 'Lead gray', hex: '#7B7C7D', note: 'やわらかな金属・鉛のような、少し青みを帯びた灰色' },
      { name: '素鼠', kana: 'すねずみ', romaji: 'Sunezumi', en: 'Stone gray', hex: '#737373', note: 'ほかの色みを含まない、まじりけのない中くらいの灰色' },
    ],
  },
  '水': {
    bright: [
      { name: '白縹', kana: 'しろはなだ', romaji: 'Shirohanada', en: 'Ice blue', hex: '#DFF2FC', note: '縹色の仲間でいちばん淡い、青みを含んだ白の色' },
      { name: '甕覗', kana: 'かめのぞき', romaji: 'Kamenozoki', en: 'Powder blue', hex: '#C5E4ED', note: '藍甕に何度も浸けて染めた、緑みのやわらかな淡い青' },
      { name: '薄浅葱', kana: 'うすあさぎ', romaji: 'Usuasagi', en: 'Light aqua', hex: '#A2D7DD', note: '浅葱色を薄くしたような、淡くすずしい青緑の色' },
      { name: '水色', kana: 'みずいろ', romaji: 'Mizu-iro', en: 'Water blue', hex: '#7FCCE3', note: '澄んだ水の色を写した、淡い青。藍をかけた染めの色' },
      { name: '勿忘草', kana: 'わすれなぐさ', romaji: 'Wasurenagusa', en: 'Forget-me-not', hex: '#9CC5E6', note: '勿忘草の花のような、可憐な明るい青。明治からの色名' },
      { name: '白群', kana: 'びゃくぐん', romaji: 'Byakugun', en: 'Pale turquoise', hex: '#83CCD2', note: 'やわらかな白みを帯びた、明るく澄んだ青の色' },
    ],
    mid: [
      { name: '空色', kana: 'そらいろ', romaji: 'Sora-iro', en: 'Sky blue', hex: '#73B8E2', note: '昼間の晴れた空を思わせる、明るくやさしい青の色' },
      { name: '露草色', kana: 'つゆくさいろ', romaji: 'Tsuyukusa-iro', en: 'Dayflower blue', hex: '#71A4D9', note: '早朝に咲く露草の花にちなむ、明るい薄青の色' },
      { name: '浅葱色', kana: 'あさぎいろ', romaji: 'Asagi-iro', en: 'Teal blue', hex: '#00A5BF', note: '若いネギの葉にちなむ薄い藍色。平安からの伝統の色' },
      { name: '千草色', kana: 'ちぐさいろ', romaji: 'Chigusa-iro', en: 'Cerulean', hex: '#3A8FB7', note: '露草のことをさす千草の名をもつ、わずかに緑みの青' },
      { name: '天色', kana: 'あまいろ', romaji: 'Ama-iro', en: 'Azure', hex: '#0086CC', note: '晴天の澄んだ空のような、あざやかな青。真空色とも' },
      { name: '縹色', kana: 'はなだいろ', romaji: 'Hanada-iro', en: 'Ocean blue', hex: '#0086AD', note: '藍色より薄く浅葱色より濃い、古くからの藍染の色' },
    ],
    dark: [
      { name: '潤色', kana: 'うるみいろ', romaji: 'Urumi-iro', en: 'Deep teal', hex: '#246A84', note: 'うるおいや光沢を名にもつ、深く渋い青。室町からの色' },
      { name: '群青色', kana: 'ぐんじょういろ', romaji: 'Gunjou-iro', en: 'Ultramarine', hex: '#005BAA', note: '日本画の岩絵具・群青に由来する、紫みの深い青' },
      { name: '紺碧', kana: 'こんぺき', romaji: 'Konpeki', en: 'Deep azure', hex: '#005B98', note: '真夏の強い日差しの青空のような、深く濃い青の色' },
      { name: '瑠璃色', kana: 'るりいろ', romaji: 'Ruri-iro', en: 'Lapis blue', hex: '#004898', note: '仏教の七宝のひとつ、瑠璃の宝石のような冴えた青' },
      { name: '藍色', kana: 'あいいろ', romaji: 'Ai-iro', en: 'Indigo', hex: '#004C71', note: '最古の染料のひとつ・藍で染めた、深く暗い青の色' },
      { name: '御納戸色', kana: 'おなんどいろ', romaji: 'Onando-iro', en: 'Deep teal blue', hex: '#007083', note: '江戸時代を代表する色のひとつ、緑みのある暗い青' },
    ],
  },
});
