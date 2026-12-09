// 今日のヒント（色・数字・方角・距離感）と日運・時運の短い説明。
// 同じ暦日（利用者の地域・D-45）・同じ入力なら同じ結果になるよう、選択はすべてシードつき（D-04, L-04）。Math.random は使わない。

// 色・数字・方角の文の型（D-49）。日記の文章は引用しない。役は 3 つ:
//   now＝「今は」で始める（記録とは「書きとめたこと」でつなぐ）／theme＝テーマの言葉（お金や判断 など）を使う／plain＝どちらも使わない。
// 1 回の表示では 3 枚が別々の役を持つ＝「今は」もテーマの言葉も 1 回だけ。
// 違う役どうしで同じ言葉（目に入る・窓・整理・急ぐ・大丈夫 など）を使わないこと（テストで見張る）。
// 距離感の文はどれも「今日は」で始まるので、ここでは「今日は」を使わない。
import { TRADITIONAL_COLORS } from './hintColors';

export const HINT_TEMPLATES = Object.freeze({
  color: Object.freeze({
    now: Object.freeze([
      (w) => `今は、部屋のどこかに${w.color}がないか、さがしてみる？見つからなくても、それで十分`,
      (w) => `今は、書きとめたことに${w.color}の光が差すところを思い描く。明るく見えなくてもいい`,
      (w) => `今は、温かい飲み物をひと口どうかな。湯気の向こうに、${w.color}を思い浮かべるつもりで`,
      (w) => `今は、${w.color}を思い出したら、ひと呼吸おく合図に。目の前になくてもかまわない`,
    ]),
    theme: Object.freeze([
      (w) => `身につけなくても大丈夫。${w.color}が目に入ったら、${w.theme}のことから、ひととき手を離してみる？`,
      (w) => `${w.color}は、${w.theme}を考えるときの目印に。手帳の端や小物にあると、気持ちが落ち着けそう`,
      (w) => `${w.theme}のことで胸がざわついたら、${w.color}に染まる空を思い浮かべてみるのもいい`,
      (w) => `${w.theme}を書き出すなら、${w.color}のペンや付箋にしてもいい。なければ、色を思うだけで足りる`,
    ]),
    plain: Object.freeze([
      (w) => `${w.color}は、目に入ったときに思い出せばいい色。肩の力をふっと抜くきっかけに`,
      (w) => `身のまわりで${w.color}を探すのもいい。見つからなくても、探した時間がひと休みになる`,
      (w) => `少し歩くなら、${w.color}に似たものを道ばたで見つけるのもいい。足どりが軽くなるかも`,
      (w) => `${w.color}の布にくるまるところを想像して、手足の力をほどく。眠る前にもどうかな`,
    ]),
  }),
  number: Object.freeze({
    now: Object.freeze([
      (w) => `今は、書きとめたことを${w.number}分ほど見返してみる。答えは出なくていい`,
      (w) => `今は、${w.number}つ数えるあいだに浮かんだことを、ひとことだけ書きとめておく`,
      (w) => `今は、${w.number}分ほど画面から目をあげて、手をおろしてみる？戻ってきたら、続きを読めばいい`,
      (w) => `今は、温かいものをゆっくり飲みながら、${w.number}つ数える時間に。書いた気持ちも一緒にあたためて`,
    ]),
    theme: Object.freeze([
      (w) => `数字は「${w.number}」。${w.theme}で迷ったら、選べる道を書き出して、いちばん軽いものを選ぶ目安に`,
      (w) => `意味を当てにいかなくて大丈夫。${w.number}つ数えながら息を吐いて、${w.theme}について次に考えることを、ゆっくり決めればいい`,
      (w) => `${w.theme}のことは、${w.number}分ほど考えたら、いったん手を離してもいい。続きは、あとの自分にまかせて`,
      (w) => `${w.theme}が頭をめぐるときは、肩を${w.number}回まわしてみる？答えを急がなくていい`,
    ]),
    plain: Object.freeze([
      (w) => `「${w.number}」は、息を数えるための小さな目印に。${w.number}つ数えながら長く吐いて、肩をおろす`,
      (w) => `時計やレシートで「${w.number}」を見つけたら、いまの自分に戻ってくる小さなしるし`,
      (w) => `外の空気にふれて、深く吸うのを${w.number}回。胸のあたりが、ふわっと広がるかも`,
      (w) => `ゆるい伸びを${w.number}回どうかな。背中がほどけたら、そのまましばらく目を閉じていてもいい`,
    ]),
  }),
  direction: Object.freeze({
    now: Object.freeze([
      (w) => `今は、だいたい${w.direction}のほうを向いて、書きとめたことの続きを一行だけ考える。そこから先は明日に置いていい`,
      (w) => `今は、${w.direction}のほうを眺めながら、ゆっくり思い返す時間に。言葉にならなくてもいい`,
      (w) => `今は、だいたい${w.direction}の方角に向かって、ふうっと吐き出してみる。書いた重さが、すうっと抜けていくかも`,
      (w) => `今は、${w.direction}のほうへ椅子ごと向きを変えて、座り直してみる？景色が変わると、気持ちも入れかわるかも`,
    ]),
    theme: Object.freeze([
      (w) => `${w.direction}へ行かなくて大丈夫。${w.direction}側の窓に目をやって、${w.theme}を見直すひと休みに`,
      (w) => `${w.direction}は「進む方向」ではなく「視線を戻す方向」。${w.theme}のことで気が急いていたら、余白をひとつ置けそう`,
      (w) => `${w.theme}のことは、しばらく${w.direction}の空へ預けておくつもりで。抱えこまなくてもいい`,
      (w) => `${w.direction}のほうからやわらかな風が来るところを想像して、${w.theme}で固まった考えを、軽くほどいてみる？`,
    ]),
    plain: Object.freeze([
      (w) => `${w.direction}の窓の外に目をやって、しばらく視線を休める。遠くを見ると、心もゆるむ`,
      (w) => `${w.direction}側にあるものを、ひとつ眺めてみる。気持ちの向きが少し変わるかも`,
      (w) => `だいたい${w.direction}のほうへ、ゆっくり伸びをしてみる。背中から指先まで、気持ちよく届くといい`,
      (w) => `${w.direction}のほうに耳をすませて、遠くの音を聞くのもいい。車でも風でも、聞こえたままでいい`,
    ]),
  }),
  directionCenter: Object.freeze({
    now: Object.freeze([
      (w) => `今は、動かずにその場で、書きとめたことの続きを一行だけ考える。そこから先は明日に置いていい`,
      (w) => `今は、その場で目を閉じて、ゆっくり思い返す時間に。言葉にならなくてもいい`,
      (w) => `今は、座ったまま足の裏を床にあずけてみる。書いたことを、足もとがそっと受けとめてくれるかも`,
      (w) => `今は、手もとのカップや紙にふれて、ぬくもりや手ざわりを確かめる時間にどうかな`,
    ]),
    theme: Object.freeze([
      (w) => `どこへも行かなくて大丈夫。自分のいる場所をまんなかにして、${w.theme}を見直すひと休みに`,
      (w) => `まんなかの日は、動かなくていい日。${w.theme}のことで気が急いていたら、余白をひとつ置けそう`,
      (w) => `${w.theme}のことは、いまいる場所から見える範囲だけで考えればいい。遠くまで広げなくていい`,
      (w) => `足もとを確かめるような日。${w.theme}のことも、手の届くところから眺めるくらいでちょうどいい`,
    ]),
    plain: Object.freeze([
      (w) => `部屋のまんなかあたりに目をやって、しばらく視線を休める。足もとが落ち着くと、心もゆるむ`,
      (w) => `手もとにあるものを、ひとつ眺めてみる。気持ちの向きが少し変わるかも`,
      (w) => `おへそのあたりを体のまんなかと思って、手を当ててみる。ぬくもりが戻ってくるかも`,
      (w) => `その場で小さく足ぶみをして、足の裏を感じてみる？動かなくても、体はちゃんとめぐっているかも`,
    ]),
  }),
});


// 1 回の表示で 2 度出したくない言葉（色・数字・方角・距離感の 4 枚を通して。テストでも使う）
export const HINT_WATCHED_WORDS = Object.freeze([
  "今は", "今日", "ひとつ", "大丈夫", "十分", "目に入", "見かけ", "窓", "整理", "急", "息", "呼吸", "目印", "合図", "しるし",
  "目安", "視線", "眺め", "見つけ", "肩", "そっと", "少し", "書き", "いい色", "だけ", "てみる", "ゆっくり", "置", "余白",
  "そのまま", "離れ", "近", "休",
]);

// 3 枚への役の割り当て（6 通り）
export const HINT_ROLE_ORDERS = Object.freeze(
  [['now', 'theme', 'plain'], ['now', 'plain', 'theme'], ['theme', 'now', 'plain'],
   ['theme', 'plain', 'now'], ['plain', 'now', 'theme'], ['plain', 'theme', 'now']]
    .map(([color, number, direction]) => Object.freeze({ color, number, direction })),
);

// ヒントの記録の引用に使う最大の文字数（コードポイント単位。絵文字を半分に割らない。L-05）
const RECORD_LABEL_MAX_CHARS = 36;
const FNV_OFFSET_BASIS = 2166136261;
const FNV_PRIME = 16777619;

// 五行の要素を取得
export function getElement(pillar) {
  if (!pillar || pillar.length < 2) return null;
  const stem = pillar[0];
  const elementMap = {
    '甲': '木', '乙': '木',
    '丙': '火', '丁': '火',
    '戊': '土', '己': '土',
    '庚': '金', '辛': '金',
    '壬': '水', '癸': '水'
  };
  return elementMap[stem] || null;
}

// ヒントのシード。命式・今日の柱・バイオリズム・記録の入力から作る。
export function buildHintSeed(birthSaju, todaySaju, biorhythm, entry = {}) {
  return [
    birthSaju.year, birthSaju.month, birthSaju.day, birthSaju.hour,
    todaySaju.year, todaySaju.month, todaySaju.day,
    biorhythm.p, biorhythm.e, biorhythm.i,
    entry.emoji || '', entry.type || '', entry.event || '', entry.intuition || '',
  ].join('|');
}

// シードから決まった順に候補を選ぶ関数を返す（FNV-1a）。呼ぶたびに次の数を使う。
export function stablePicker(seed) {
  let pickCount = 0;
  return (items) => {
    let hash = FNV_OFFSET_BASIS;
    for (const char of `${seed}:${pickCount++}`) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, FNV_PRIME);
    }
    return items[Math.abs(hash) % items.length];
  };
}

// 出来事の欄から、ヒントの文に引用する短いラベルを作る。サロゲートペアの途中で切らない。
export function recordLabel(event) {
  const text = String(event || '').trim().replace(/\s+/g, ' ');
  return Array.from(text).slice(0, RECORD_LABEL_MAX_CHARS).join('');
}

// 6 番目の引数（{ gentle }）は寄り添いモードで日記の引用を外すためのものだった。D-49 で引用そのものを無くしたので、今は使わない（呼び出し側の互換のため残す）。
// 距離感の言葉（段階ごと。5＝いちばん近い〜1＝いちばん離れる）。画面のしるし（2つの点の離れぐあい）にも使う（D-54）
export const DISTANCE_VALUES = Object.freeze({
  5: Object.freeze([
    'ぴったり寄り添う',
    '肩が触れる',
    '同じ空気を分け合う',
    '呼吸が重なる',
    '隣に並ぶ',
    '手をつなぐ',
    '背中を預け合う',
    '同じ毛布にくるまる',
  ]),
  4: Object.freeze([
    'そばにいる',
    '手が届く',
    '声が届く',
    '同じ部屋にいる',
    '視線が合う',
    '向かい合って座る',
    '同じテーブルを囲む',
    '呼べば振り向く',
  ]),
  3: Object.freeze([
    'すこし離れて眺める',
    '一歩引いて見る',
    '間に余白を置く',
    '口を出さない',
    '自分のペースを守る',
    '隣の部屋にいる',
    '輪の外側に腰かける',
    '声をかけられたら応える',
  ]),
  2: Object.freeze([
    '遠くから見守る',
    '少し遠くにいる',
    'そっと離れておく',
    'ほどよく間をあける',
    '姿が見えない',
    '別々の道を歩く',
    '手紙で言葉を交わす',
    '窓越しに手を振る',
  ]),
  1: Object.freeze([
    'ひとりで過ごす',
    'いったん離れる',
    '自分の場所にこもる',
    '静かに離れている',
    '扉を閉めておく',
    '霧の向こうにいる',
    '巣穴で丸くなる',
    '誰もいない丘で過ごす',
  ]),
});

// 距離感の文の型（D-55）。言葉は DISTANCE_VALUES から日付で回す
// 型には監視語（HINT_WATCHED_WORDS。「今日」を除く）を入れない。言葉の側に最大 2 個あるため
export const DISTANCE_TEMPLATES = Object.freeze([
  (w) => `今日は${w.distance}くらいが、ちょうどいいかも。気持ちの温度に合わせて変えていい`,
  (w) => `${w.distance}くらいが、今日のあなたの居心地のいいところ。明日はまた違っていい`,
  (w) => `今日のうさぎの見立てでは、${w.distance}くらいがやさしい加減。合わなければ聞き流してね`,
  (w) => `夜風がささやいているみたい、今日は${w.distance}くらいが心地いい日なんだって`,
  (w) => `今日は${w.distance}くらいでいるほうが、おたがい気負わずにいられて楽かもしれない`,
  (w) => `人との間合いは、今日は${w.distance}くらいでどうかな。決めるのはあなたのほう`,
  (w) => `今日は${w.distance}くらいでいられたら、心がほどけていきそう。できる範囲でいい`,
  (w) => `どんな形でもまちがいはないけれど、今日は${w.distance}くらいがしっくりきそう`,
  (w) => `${w.theme}に気持ちが向きやすい日は、人とのあいだも${w.distance}くらいが合っていそう`,
  (w) => `今日は${w.theme}のほうに心が動きそう。それなら${w.distance}くらいで、ちょうどいいかも`,
  (w) => `${w.distance}くらいの間合いでいると、${w.theme}のことも見通しがよくなっていきそう`,
  (w) => `今日は${w.theme}が気になる日、${w.distance}くらいでいると気持ちが軽くなるかもしれない`,
]);

// 2026-12-09 に言いかえる前の距離感の言葉（昔の記録の点の絵を正しく出すため。D-54）
const LEGACY_DISTANCE_LEVELS = Object.freeze({
  '肩が触れるくらい': 5,
  '呼吸が重なる距離': 5,
  '隣に並ぶ距離': 5,
  '手が届く距離': 4,
  '声が届くくらい': 4,
  '同じ部屋にいる距離': 4,
  '視線が合う距離': 4,
  '口を出さない距離': 3,
  '自分のペースを守る距離': 3,
  '姿が見えないくらい': 2,
  '安心が伝わる距離': 5,
  '気配がわかる距離': 4,
  '干渉しない距離': 3,
  '自分の輪郭を保つ距離': 3,
  '視界の外に置く': 2,
  '関わりを減らす': 2,
  '距離を保つ': 2,
  'ゆっくり休む': 1,
  '一度手放す': 1,
  '自分の内側に戻る': 1,
  '誰とも比べない': 1,
  '何もしない距離': 1,
});

// 距離感の言葉から段階（1〜5）を出す。昔の記録にも使えるよう、言葉から逆に引く。見つからなければ 3（まん中）
export function distanceLevel(value) {
  for (const [level, values] of Object.entries(DISTANCE_VALUES)) {
    if (values.includes(value)) return Number(level);
  }
  return LEGACY_DISTANCE_LEVELS[value] ?? 3;
}

// 日付で順番に回す（D-55）。dayNumber（1970-01-01 からの日数・利用者の地域の暦日）が 1 進むと、
// どの一覧も次の候補へ 1 つ進む＝同じ文・同じ言葉は一覧の長さの日数たつまで続けて出ない。
// 出だしの位置は生年月日の柱で人ごとにずらす。日記の中身には左右されない＝同じ日は同じ文（矛盾しない）。
// dayNumber が無いとき（古い呼び出し）は、今日の柱で出だしを決める（同じ日なら同じ）。
export function hintRotation(birthSaju, todaySaju, dayNumber) {
  const personal = [birthSaju.year, birthSaju.month, birthSaju.day, birthSaju.hour].join('|');
  const today = Number.isFinite(dayNumber) ? null : [todaySaju.year, todaySaju.month, todaySaju.day].join('|');
  return (items, salt) => {
    const start = stablePicker(`${personal}|${today ?? ''}|${salt}`)([...Array(997).keys()]) + (today ? 0 : dayNumber);
    return items.map((_, i) => items[(start + i) % items.length]);
  };
}

export function calculateTodayHints(birthSaju, todaySaju, biorhythm, themeScores, entry = {}, options = {}) {
  // --- 基本指標 ---
  const rotate = hintRotation(birthSaju, todaySaju, options?.dayNumber);
  const todayElement = getElement(todaySaju.day);
  const bioAvg = (biorhythm.p + biorhythm.e + biorhythm.i) / 3;
  const themeAvg =
    (themeScores.love +
      themeScores.money +
      themeScores.work +
      themeScores.health) / 4;
  const themeLabels = {
    love: '人とのやりとり',
    money: 'お金や判断',
    work: '仕事や学び',
    health: '体と休息',
  };
  const dominantTheme = Object.entries(themeScores)
    .sort(([, a], [, b]) => b - a)[0]?.[0] || 'work';
  const dominantLabel = themeLabels[dominantTheme];
  
// 色：伝統色（D-55）。明るさの段はバイオリズムの平均で選び、段の中は日付で回す
const ELEMENT_CLASSES = {
  '木': { bgColor: 'bg-kiri-wood', textColor: 'text-kiri-wood' },
  '火': { bgColor: 'bg-kiri-fire', textColor: 'text-kiri-fire' },
  '土': { bgColor: 'bg-kiri-earth', textColor: 'text-kiri-earth' },
  '金': { bgColor: 'bg-kiri-metal', textColor: 'text-kiri-metal' },
  '水': { bgColor: 'bg-kiri-water', textColor: 'text-kiri-water' },
};
const colorElement = TRADITIONAL_COLORS[todayElement] ? todayElement : '水';
const colorData = ELEMENT_CLASSES[colorElement];
let tier = 'mid';
if (bioAvg > 40) tier = 'bright';
if (bioAvg < -40) tier = 'dark';
const colorChoice = rotate(TRADITIONAL_COLORS[colorElement][tier], `color|${colorElement}|${tier}`)[0];
const colorName = colorChoice.name;

  
  // 数字の計算（十二支 → 1〜9。Kiri の独自の表で、3・6・9 は 2 支ずつ）
  // 子丑寅卯辰巳午未申酉戌亥（12支）を1-9に分散
  const zhiMap = { 
    '子':1, '丑':2, '寅':3, 
    '卯':4, '辰':5, '巳':6, 
    '午':7, '未':8, '申':9,
    '酉':3, '戌':6, '亥':9  // 後半を分散配置
  };
  const todayZhi = todaySaju.day?.[1] || '子';
  let number = zhiMap[todayZhi] || 1;
  
  // バイオリズムで微調整（1-9の範囲でループ）
  const bioMax = Math.max(Math.abs(biorhythm.p), Math.abs(biorhythm.e), Math.abs(biorhythm.i));
  
  if (bioMax === Math.abs(biorhythm.e) && biorhythm.e > 40) {
    number = (number % 9) + 1; // 感情が高い: +1
  } else if (bioMax === Math.abs(biorhythm.p) && biorhythm.p > 40) {
    number = ((number + 1) % 9) + 1; // 身体が高い: +2
  } else if (bioMax === Math.abs(biorhythm.i) && biorhythm.i < -40) {
    number = number > 1 ? number - 1 : 9; // 知性が低い: -1
  }
  // 方角の計算
  const directionMap = {
    '木': '東',
    '火': '南',
    '土': '中央',
    '金': '西',
    '水': '北'
  };
  let direction = directionMap[todayElement] || '東';
  
  // バイオリズムで微調整
  if (direction === '北' && biorhythm.e > 30) direction = '北東';
  if (direction === '東' && biorhythm.p > 30) direction = '南東';
  if (direction === '南' && biorhythm.i > 30) direction = '南西';
  if (direction === '西' && biorhythm.e < -30) direction = '北西';

// 距離感：段階（themeAvg）ごとの言葉を日付で回し、文の型も日付で回す（D-55）
let distanceLevelNow = 1;
if (themeAvg >= 75) distanceLevelNow = 5;
else if (themeAvg >= 55) distanceLevelNow = 4;
else if (themeAvg >= 40) distanceLevelNow = 3;
else if (themeAvg >= 25) distanceLevelNow = 2;
const distanceValue = rotate(DISTANCE_VALUES[distanceLevelNow], `distance|${distanceLevelNow}`)[0];

// 色・数字・方角の 3 枚で、「今は」（now）とテーマの言葉（theme）はそれぞれ 1 回だけ使う（D-49）。
// どの札がどの役を持つかもシードで決める。残りの 1 枚は言葉を借りない文（plain）。
const roles = rotate(HINT_ROLE_ORDERS, 'roles')[0];
const words = { color: colorName, number, direction, theme: dominantLabel, distance: distanceValue };
// 1 回の表示で同じ言葉を 2 度使わない（D-49）。色の名前・テーマの言葉が入ったあとの文で数える。
// 色 → 数字 → 方角 → 距離感の順に、それまでの文と重ならない候補から選ぶ。どれも重なるときは全部から。
// 距離感の文はどれも「今日は」で始まるので、「今日」は数えない（3 枚の型には「今日」を入れない）。
// テーマの言葉（「体と休息」の「休」「息」など）は数えない（D-55）
const repeats = (text) => {
  const masked = text.split(dominantLabel).join('〓');
  return HINT_WATCHED_WORDS.some((word) => word !== '今日' && masked.split(word).length - 1 > 1);
};
const chosen = [];
// 候補は日付で回した順に並んでいる。それまでの文と重ならない最初のものを使う。どれも重なるときは先頭
const pickFresh = (ordered) => {
  const picked = ordered.find((item) => !repeats([...chosen, item].join('\n'))) ?? ordered[0];
  chosen.push(picked);
  return picked;
};
// まんなか（中央）の日は、方角の型のかわりに専用の型（D-55）
const templateSet = (card) => (card === 'direction' && direction === '中央' ? HINT_TEMPLATES.directionCenter : HINT_TEMPLATES[card]);
const renderRole = (card) => rotate(templateSet(card)[roles[card]], `${card}|${roles[card]}`).map((template) => template(words));
const cardMessages = { color: pickFresh(renderRole('color')), number: pickFresh(renderRole('number')), direction: pickFresh(renderRole('direction')) };
// テーマの言葉は 3 枚のどれかで 1 回使っているので、距離感ではテーマを使う型を外す（D-49）
const distanceMessages = rotate(DISTANCE_TEMPLATES, 'distance-template').map((template) => template(words)).filter((text) => !text.includes(dominantLabel));
const distance = { value: distanceValue, message: pickFresh(distanceMessages) };

return {
  color: {
    value: colorName,
    kana: colorChoice.kana,
    romaji: colorChoice.romaji,
    en: colorChoice.en,
    hex: colorChoice.hex,
    note: colorChoice.note,
    message: cardMessages.color,
    emoji: '💙',
    bgColor: colorData.bgColor,
    textColor: colorData.textColor
  },

  number: {
    value: number,
    message: cardMessages.number,
    emoji: '🔢'
  },

  direction: {
    value: direction,
    message: cardMessages.direction,
    emoji: '🧭',
  },

  distance: {
    value: distance.value,
    message: distance.message,
    emoji: '👥'
  }
};
}

// 日運のdescriptionを生成
export function getDayDescription(dayPillar, seed = "") {
  const element = getElement(dayPillar);
  const descriptions = {
    '木': [
      '伸びやかなエネルギーが流れている日。',
      '新しいことを始めるのに向いている時。',
      '成長の予感がある一日。'
    ],
    '火': [
      '情熱と行動力が高まりやすい日。',
      '直感が冴える時間。',
      '明るい展開を感じやすい一日。'
    ],
    '土': [
      '落ち着いて整理できる日。',
      '安定感を感じやすい時。',
      'じっくり取り組むのに適した一日。'
    ],
    '金': [
      '冷静な判断がしやすい日。',
      '整理整頓が心地よく感じられる時。',
      '明確さを求めたくなる一日。'
    ],
    '水': [
      '柔軟に対応できる日。',
      '流れに身を任せるのが良い時。',
      '直感を信じやすい一日。'
    ]
  };
  
  return element ? stablePicker(`${seed}|day`)(descriptions[element]) : '今日という一日。';
}

// 時運のdescriptionを生成
export function getHourDescription(hourPillar, seed = "") {
  const element = getElement(hourPillar);
  const descriptions = {
    '木': ['今の時間は伸びやかな気配。', '今は動きを感じやすい時間。'],
    '火': ['今の時間は明るい勢い。', '今は活気を感じる時間。'],
    '土': ['今の時間は落ち着いた安定感。', '今は穏やかな時間。'],
    '金': ['今の時間は整った冷静さ。', '今は明確さを感じる時間。'],
    '水': ['今の時間は流れるような柔らかさ。', '今は適応しやすい時間。']
  };
  
  return element ? stablePicker(`${seed}|hour`)(descriptions[element]) : '今という時間。';
}
