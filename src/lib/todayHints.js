// 今日のヒント（色・数字・方角・距離感）と日運・時運の短い説明。
// 同じ暦日（利用者の地域・D-45）・同じ入力なら同じ結果になるよう、選択はすべてシードつき（D-04, L-04）。Math.random は使わない。

// 色・数字・方角の文の型（D-49）。日記の文章は引用しない。役は 3 つ:
//   now＝「今は」で始める（記録とは「書きとめたこと」でつなぐ）／theme＝テーマの言葉（お金や判断 など）を使う／plain＝どちらも使わない。
// 1 回の表示では 3 枚が別々の役を持つ＝「今は」もテーマの言葉も 1 回だけ。
// 違う役どうしで同じ言葉（目に入る・窓・整理・急ぐ・大丈夫 など）を使わないこと（テストで見張る）。
// 距離感の文はどれも「今日は」で始まるので、ここでは「今日は」を使わない。
export const HINT_TEMPLATES = Object.freeze({
  color: {
    now: [
      (w) => `今は、${w.color}を身近なものの中から探してみる。見つかったら、それで十分`,
      (w) => `今は${w.color}を、気配をそっとあずける色に。空や手もとで見かけたら、ひと呼吸おく合図に`,
    ],
    theme: [
      (w) => `身につけなくても大丈夫。${w.color}が目に入ったとき、${w.theme}を選び直す時間にできそう`,
      (w) => `${w.color}は、${w.theme}を考えるときの目印に。そばにあると落ち着けそう`,
    ],
    plain: [
      (w) => `${w.color}は、目に入ったときに思い出せばいい色。肩の力を抜くきっかけに`,
      (w) => `身のまわりで${w.color}を探すのもいい。見つからなくても、探した時間がひと休みになる`,
    ],
  },
  number: {
    now: [
      (w) => `「${w.number}」を見かけたら、今は書きとめたことを${w.number}分だけ整理する。答えは出なくていい`,
      (w) => `今は、気になったことを${w.number}つまで書き出す。全部でなくていい`,
    ],
    theme: [
      (w) => `数字は「${w.number}」。${w.theme}で迷ったら、候補を${w.number}個までに絞る目安に`,
      (w) => `意味を当てにいかなくて大丈夫。${w.number}回深く息を吐いてから、${w.theme}の次の一手を選ぶ`,
    ],
    plain: [
      (w) => `「${w.number}」は数えるための数字。${w.number}回、息を長く吐いて肩をおろす`,
      (w) => `時計やレシートで「${w.number}」を見つけたら、いまの自分に戻ってくる小さなしるし`,
    ],
  },
  direction: {
    now: [
      (w) => `今は、${w.direction}を向いて、書きとめたことの続きを一行だけ考える。そこから先は明日に置いていい`,
      (w) => `今は、${w.direction}の方を眺めながら、ゆっくり思い返す時間に。言葉にならなくてもいい`,
    ],
    theme: [
      (w) => `${w.direction}へ移動する必要はないよ。窓や画面の${w.direction}側に視線を置いて、${w.theme}を見直す場所に`,
      (w) => `${w.direction}は「進む方向」ではなく「視線を戻す方向」。${w.theme}で急いでいたら、余白をひとつ置けそう`,
    ],
    plain: [
      (w) => `${w.direction}の窓や壁で、しばらく視線を休める。遠くを見ると、心もゆるむ`,
      (w) => `${w.direction}側にあるものを、ひとつ眺める。気持ちの向きが少し変わるかも`,
    ],
  },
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
    '肩が触れるくらい',
    '同じ空気を分け合う',
    '呼吸が重なる距離',
    '隣に並ぶ距離'
  ]),
  4: Object.freeze([
    'そばにいる',
    '手が届く距離',
    '声が届くくらい',
    '同じ部屋にいる距離',
    '視線が合う距離'
  ]),
  3: Object.freeze([
    'すこし離れて眺める',
    '一歩引いて見る',
    '間に余白を置く',
    '口を出さない距離',
    '自分のペースを守る距離'
  ]),
  2: Object.freeze([
    '遠くから見守る',
    '少し遠くにいる',
    'そっと離れておく',
    'ほどよく間をあける',
    '姿が見えないくらい'
  ]),
  1: Object.freeze([
    'ひとりで過ごす',
    'いったん離れる',
    '自分の場所にこもる',
    '静かに離れている',
    '扉を閉めておく'
  ]),
});

// 2026-12-09 に言いかえる前の距離感の言葉（昔の記録の点の絵を正しく出すため。D-54）
const LEGACY_DISTANCE_LEVELS = Object.freeze({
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

export function calculateTodayHints(birthSaju, todaySaju, biorhythm, themeScores, entry = {}) {
  // --- 基本指標 ---
  const pick = stablePicker(buildHintSeed(birthSaju, todaySaju, biorhythm, entry));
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
  
// 色の計算（語彙バリエーション拡張版）
const colorMap = {
  '木': {
    bright: ['若葉の緑', '芽吹きのグリーン', '朝の森の色', '風にゆれる葉の色', '陽に透ける葉の色', '光にすける新緑', '伸びはじめた若芽の緑'],
    mid: ['やさしい緑', '草原の色', 'やわらかな若草色', '日陰の草の色', '木漏れ日に光る葉の緑', '揺れるシダの葉色', '澄んだミントグリーン'],
    dark: ['深い緑', '静かな森の色', '常緑樹の濃い緑', '雨上がりの森の色', 'しっとりとした苔の緑', '古木の葉かげの緑', '深い山の青緑'],
    bgColor: 'bg-kiri-wood',
    textColor: 'text-kiri-wood'
  },
  '火': {
    bright: ['陽だまりのオレンジ', '灯る朱色', '朝焼けの色', '線香花火の灯りの色', '焚き火のゆらぐ橙', '昇りたての朝日の色', '夕映えのオレンジ'],
    mid: ['やわらかな赤', '窓にともる灯りの色', '熟れた木の実の赤', '夕暮れの茜色', '体温を感じるコーラル', '頬を染める淡い朱', '暖炉のそばのアンバー'],
    dark: ['深い赤', '炭に残る火の色', '落ち着いたワインレッド', '夜に残る赤', '囲炉裏の炭の赤', '静かに灯る真紅', '古い漆器の深紅'],
    bgColor: 'bg-kiri-fire',
    textColor: 'text-kiri-fire'
  },
  '土': {
    bright: ['明るい黄', '午後の光の色', '乾いた砂の色', '陽を含んだ土の色', '実った稲穂の黄金色', '日なたの砂岩の色', '咲きはじめの山吹色'],
    mid: ['やさしいベージュ', '土の色', 'やわらかな麦わら色', '日なたの赤土色', '素焼きの鉢のテラコッタ', '懐かしい土の道の色', '時を重ねた陶器の色'],
    dark: ['落ち着いた茶', '耕された大地の色', '煎った豆の焦げ茶', '静かな地面の色', '畑のしっとりした黒土', '雨を吸った大地の色', '大きな木の幹の茶'],
    bgColor: 'bg-kiri-earth',
    textColor: 'text-kiri-earth'
  },
  '金': {
    bright: ['澄んだ白', '朝もやの白', '磨いた銀のきらめき', '輪郭が光る銀色', '朝露を弾く真珠色', '霧に溶ける白銀', '銀のスプーンの光'],
    mid: ['やわらかな銀', '静かな白', '洗いたてのシーツの白', '磨いた白磁の色', 'ミルクのような乳白色', '月明かりを映す絹の色', '朝霧のような淡い灰'],
    dark: ['静かなグレー', '影のある銀色', 'くすんだいぶし銀', '三日月の薄明かり', '雨雲のような鈍い灰', '使いこまれた古い銀色', '古い鉄瓶の黒'],
    bgColor: 'bg-kiri-metal',
    textColor: 'text-kiri-metal'
  },
  '水': {
    bright: ['明るい青', '水面の青', '風の日の空の青', '空に近い青', '雪どけ水のペールブルー', '湧き水の澄んだ青', '空を映した湖の青'],
    mid: ['静かな青', '夜明け前の空の青', '夜に近づく青', '夕方の静かな青', '雨にぬれた紫陽花の青', '夕暮れのラベンダーブルー', '静かな池の水の色'],
    dark: ['深い紺', '海の底の色', '眠りに近い青', '遠い海の青', '深い海の藍色', '夜の帳の紺', '月のない夜の藍'],
    bgColor: 'bg-kiri-water',
    textColor: 'text-kiri-water'
  }
};

const colorData = colorMap[todayElement] || colorMap['水'];

let variants = colorData.mid;
if (bioAvg > 40) variants = colorData.bright;
if (bioAvg < -40) variants = colorData.dark;

// 配列ならシードで1つ選ぶ（同日同入力で同じ色名。L-04）
const colorName = Array.isArray(variants) ? pick(variants) : variants;

  
  // 数字の計算（十二支 → 1-9のバランス配分）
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

// 距離感の計算（語彙さらに拡張版）
// 距離感は段階（themeAvg）ごとの 5 つを候補として持っておき、色・数字・方角の文が決まったあとで選ぶ（D-49）。
let distanceChoices = [];
const chooseDistance = (values, messages) =>
  [...Array(Math.min(values.length, messages.length)).keys()].map((index) => ({ value: values[index], message: messages[index] }));


if (themeAvg >= 75) {
  const values = DISTANCE_VALUES[5];
  const messages = [
    '今日はぴったり寄り添うくらいが心地よさそう\n近くにいても大丈夫、そのままで',
    '今日は肩が触れるくらいが安心できそう\n言葉がなくても、そこにいれば十分',
    '今日は同じ空気を分け合うくらいがちょうどいい\n無理に何かしなくても大丈夫',
    '今日は呼吸が重なる距離が落ち着きそう\n合わせようとしなくていい',
    '今日は隣に並ぶくらいが心地よさそう\n近さは、信頼の延長で'
  ];
  distanceChoices = chooseDistance(values, messages);

} else if (themeAvg >= 55) {
  const values = DISTANCE_VALUES[4];
  const messages = [
    '今日はそばにいるくらいがちょうどよさそう\n近づきすぎなくても、遠ざからなくても',
    '今日は手が届く距離が安心できそう\n必要なときに動ければ、それで十分',
    '今日は声が届くくらいが心地よさそう\n静かでも、つながりはある',
    '今日は同じ部屋にいるくらいが楽そう\n意識しすぎなくていい',
    '今日は視線が合う距離がちょうどよさそう\n確認できれば、それで足りる'
  ];
  distanceChoices = chooseDistance(values, messages);

} else if (themeAvg >= 40) {
  const values = DISTANCE_VALUES[3];
  const messages = [
    '今日はすこし離れて眺めるくらいが心地よさそう\n近づきすぎなくていい、そのままで',
    '今日は一歩引いて見るのが楽かもしれない\n全体が見えやすくなる',
    '今日は間に余白を置くと呼吸がしやすそう\n詰めなくても大丈夫',
    '今日は口を出さずに見ているくらいがちょうどいい\n関わらない＝冷たい、ではない',
    '今日は自分のペースを守れるくらいが安心できそう\n曖昧にしなくていい'
  ];
  distanceChoices = chooseDistance(values, messages);

} else if (themeAvg >= 25) {
  const values = DISTANCE_VALUES[2];
  const messages = [
    '今日は遠くから見守るくらいが楽かも\n距離があっても、つながりは変わらない',
    '今日は少し遠くにいるくらいで安心できそう\n無理に関わらなくてもいい',
    '今日はそっと離れておくのが優しさかもしれない\n戻りたくなったら、戻ればいい',
    '今日はほどよく間をあけると楽になりそう\n減らすことも調整',
    '今日はおたがいの姿が見えないくらいが落ち着けそう\n今はそれで十分'
  ];
  distanceChoices = chooseDistance(values, messages);

} else {
  const values = DISTANCE_VALUES[1];
  const messages = [
    '今日はひとりで過ごすくらいがいちばんかも\n離れても、戻ってこられるから大丈夫',
    '今日はいったん離れてみてもいい日かも\n休むことを選んでいい',
    '今日は自分の場所にこもるくらいが安心できそう\n何もしなくても、価値は変わらない',
    '今日は静かに離れているくらいが回復を助けそう\n比べなくていい',
    '今日は扉をそっと閉めておくくらいが休まりそう\n止まることも進むこと'
  ];
  distanceChoices = chooseDistance(values, messages);
}

// 色・数字・方角の 3 枚で、「今は」（now）とテーマの言葉（theme）はそれぞれ 1 回だけ使う（D-49）。
// どの札がどの役を持つかもシードで決める。残りの 1 枚は言葉を借りない文（plain）。
const roles = pick(HINT_ROLE_ORDERS);
const words = { color: colorName, number, direction, theme: dominantLabel };
// 1 回の表示で同じ言葉を 2 度使わない（D-49）。色の名前・テーマの言葉が入ったあとの文で数える。
// 色 → 数字 → 方角 → 距離感の順に、それまでの文と重ならない候補から選ぶ。どれも重なるときは全部から。
// 距離感の文はどれも「今日は」で始まるので、「今日」は数えない（3 枚の型には「今日」を入れない）。
const repeats = (text) => HINT_WATCHED_WORDS.some((word) => word !== '今日' && text.split(word).length - 1 > 1);
const chosen = [];
const pickFresh = (candidates, textOf = (item) => item) => {
  const fresh = candidates.filter((item) => !repeats([...chosen, textOf(item)].join('\n')));
  const picked = pick(fresh.length ? fresh : candidates);
  chosen.push(textOf(picked));
  return picked;
};
const renderRole = (card) => HINT_TEMPLATES[card][roles[card]].map((template) => template(words));
const cardMessages = { color: pickFresh(renderRole('color')), number: pickFresh(renderRole('number')), direction: pickFresh(renderRole('direction')) };
const distance = pickFresh(distanceChoices, (choice) => choice.message);

return {
  color: {
    value: colorName,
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
