'use strict';
/* js/data.js - kanji list and campaign structure (World -> Stage).
   Load this file FIRST. */

// ---------- Kanji data ----------
// Every entry keeps the two original fields (kanji, meaning) that the game uses.
// The extra learning fields are optional for the game and are read through js/kanji-info.js:
//   jlpt        - JLPT level (string)
//   onyomi      - on readings in katakana (array)
//   kunyomi     - kun readings in hiragana, okurigana in ( ) (array, may be empty)
//   vocabulary  - [{ word, reading, meaning }]   (2-4 common words, meaning in Mongolian)
//   examples    - [{ sentence, reading, meaning }] (reading = hiragana, meaning = Mongolian)
var KANJI_LIST = [
  {
    kanji: '日', meaning: 'Нар', jlpt: 'N5',
    onyomi: ['ニチ', 'ジツ'], kunyomi: ['ひ', 'か'],
    vocabulary: [
      { word: '日曜日', reading: 'にちようび', meaning: 'Ням гараг' },
      { word: '毎日', reading: 'まいにち', meaning: 'Өдөр бүр' },
      { word: '誕生日', reading: 'たんじょうび', meaning: 'Төрсөн өдөр' },
      { word: '日', reading: 'ひ', meaning: 'Нар, өдөр' }
    ],
    examples: [
      { sentence: '今日は何日ですか。', reading: 'きょうはなんにちですか。', meaning: 'Өнөөдөр хэдний өдөр вэ?' }
    ]
  },
  {
    kanji: '月', meaning: 'Сар', jlpt: 'N5',
    onyomi: ['ゲツ', 'ガツ'], kunyomi: ['つき'],
    vocabulary: [
      { word: '月曜日', reading: 'げつようび', meaning: 'Даваа гараг' },
      { word: '今月', reading: 'こんげつ', meaning: 'Энэ сар' },
      { word: '一月', reading: 'いちがつ', meaning: 'Нэгдүгээр сар' },
      { word: '月', reading: 'つき', meaning: 'Сар' }
    ],
    examples: [
      { sentence: '今夜は月がきれいです。', reading: 'こんやはつきがきれいです。', meaning: 'Өнөө орой сар үзэсгэлэнтэй байна.' }
    ]
  },
  {
    kanji: '火', meaning: 'Гал', jlpt: 'N5',
    onyomi: ['カ'], kunyomi: ['ひ', 'ほ'],
    vocabulary: [
      { word: '火曜日', reading: 'かようび', meaning: 'Мягмар гараг' },
      { word: '火山', reading: 'かざん', meaning: 'Галт уул' },
      { word: '花火', reading: 'はなび', meaning: 'Салют' }
    ],
    examples: [
      { sentence: '火に気をつけてください。', reading: 'ひにきをつけてください。', meaning: 'Галд болгоомжтой байгаарай.' }
    ]
  },
  {
    kanji: '水', meaning: 'Ус', jlpt: 'N5',
    onyomi: ['スイ'], kunyomi: ['みず'],
    vocabulary: [
      { word: '水曜日', reading: 'すいようび', meaning: 'Лхагва гараг' },
      { word: '水道', reading: 'すいどう', meaning: 'Усны хоолой, ус хангамж' },
      { word: '水', reading: 'みず', meaning: 'Ус' }
    ],
    examples: [
      { sentence: '冷たい水を飲みます。', reading: 'つめたいみずをのみます。', meaning: 'Хүйтэн ус ууна.' }
    ]
  },
  {
    kanji: '木', meaning: 'Мод', jlpt: 'N5',
    onyomi: ['モク', 'ボク'], kunyomi: ['き', 'こ'],
    vocabulary: [
      { word: '木曜日', reading: 'もくようび', meaning: 'Пүрэв гараг' },
      { word: '木', reading: 'き', meaning: 'Мод' },
      { word: '木陰', reading: 'こかげ', meaning: 'Модны сүүдэр' }
    ],
    examples: [
      { sentence: '庭に木があります。', reading: 'にわにきがあります。', meaning: 'Хашаанд мод байна.' }
    ]
  },
  {
    kanji: '金', meaning: 'Алт', jlpt: 'N5',
    onyomi: ['キン', 'コン'], kunyomi: ['かね', 'かな'],
    vocabulary: [
      { word: '金曜日', reading: 'きんようび', meaning: 'Баасан гараг' },
      { word: 'お金', reading: 'おかね', meaning: 'Мөнгө' },
      { word: '金', reading: 'きん', meaning: 'Алт' }
    ],
    examples: [
      { sentence: 'お金がありません。', reading: 'おかねがありません。', meaning: 'Надад мөнгө алга.' }
    ]
  },
  {
    kanji: '土', meaning: 'Шороо', jlpt: 'N5',
    onyomi: ['ド', 'ト'], kunyomi: ['つち'],
    vocabulary: [
      { word: '土曜日', reading: 'どようび', meaning: 'Бямба гараг' },
      { word: '土', reading: 'つち', meaning: 'Шороо, хөрс' },
      { word: '土地', reading: 'とち', meaning: 'Газар, газар нутаг' }
    ],
    examples: [
      { sentence: '土曜日は休みです。', reading: 'どようびはやすみです。', meaning: 'Бямба гараг амралтын өдөр.' }
    ]
  },
  {
    kanji: '人', meaning: 'Хүн', jlpt: 'N5',
    onyomi: ['ジン', 'ニン'], kunyomi: ['ひと'],
    vocabulary: [
      { word: '日本人', reading: 'にほんじん', meaning: 'Япон хүн' },
      { word: '三人', reading: 'さんにん', meaning: 'Гурван хүн' },
      { word: '大人', reading: 'おとな', meaning: 'Насанд хүрэгч' }
    ],
    examples: [
      { sentence: 'あの人は先生です。', reading: 'あのひとはせんせいです。', meaning: 'Тэр хүн багш.' }
    ]
  },
  {
    kanji: '大', meaning: 'Том', jlpt: 'N5',
    onyomi: ['ダイ', 'タイ'], kunyomi: ['おお(きい)', 'おお'],
    vocabulary: [
      { word: '大学', reading: 'だいがく', meaning: 'Их сургууль' },
      { word: '大きい', reading: 'おおきい', meaning: 'Том' },
      { word: '大切', reading: 'たいせつ', meaning: 'Чухал, үнэтэй' }
    ],
    examples: [
      { sentence: '大きい犬がいます。', reading: 'おおきいいぬがいます。', meaning: 'Том нохой байна.' }
    ]
  },
  {
    kanji: '小', meaning: 'Жижиг', jlpt: 'N5',
    onyomi: ['ショウ'], kunyomi: ['ちい(さい)', 'こ', 'お'],
    vocabulary: [
      { word: '小さい', reading: 'ちいさい', meaning: 'Жижиг' },
      { word: '小学生', reading: 'しょうがくせい', meaning: 'Бага ангийн сурагч' },
      { word: '小鳥', reading: 'ことり', meaning: 'Жижиг шувуу' }
    ],
    examples: [
      { sentence: '小さい花が好きです。', reading: 'ちいさいはながすきです。', meaning: 'Би жижиг цэцэгт дуртай.' }
    ]
  },
  {
    kanji: '山', meaning: 'Уул', jlpt: 'N5',
    onyomi: ['サン'], kunyomi: ['やま'],
    vocabulary: [
      { word: '火山', reading: 'かざん', meaning: 'Галт уул' },
      { word: '山道', reading: 'やまみち', meaning: 'Уулын зам' },
      { word: '富士山', reading: 'ふじさん', meaning: 'Фүжи уул' }
    ],
    examples: [
      { sentence: '山に登ります。', reading: 'やまにのぼります。', meaning: 'Би ууланд авирна.' }
    ]
  },
  {
    kanji: '川', meaning: 'Гол', jlpt: 'N5',
    onyomi: ['セン'], kunyomi: ['かわ'],
    vocabulary: [
      { word: '川', reading: 'かわ', meaning: 'Гол' },
      { word: '小川', reading: 'おがわ', meaning: 'Жижиг горхи' },
      { word: '川岸', reading: 'かわぎし', meaning: 'Голын эрэг' }
    ],
    examples: [
      { sentence: '川で泳ぎます。', reading: 'かわでおよぎます。', meaning: 'Голд сэлнэ.' }
    ]
  },
  {
    kanji: '口', meaning: 'Ам', jlpt: 'N5',
    onyomi: ['コウ', 'ク'], kunyomi: ['くち'],
    vocabulary: [
      { word: '入口', reading: 'いりぐち', meaning: 'Орох хаалга' },
      { word: '出口', reading: 'でぐち', meaning: 'Гарах гарц' },
      { word: '人口', reading: 'じんこう', meaning: 'Хүн ам' }
    ],
    examples: [
      { sentence: '口を大きく開けてください。', reading: 'くちをおおきくあけてください。', meaning: 'Амаа том ангайгаарай.' }
    ]
  },
  {
    kanji: '目', meaning: 'Нүд', jlpt: 'N5',
    onyomi: ['モク'], kunyomi: ['め'],
    vocabulary: [
      { word: '目', reading: 'め', meaning: 'Нүд' },
      { word: '目薬', reading: 'めぐすり', meaning: 'Нүдний дусаалга' },
      { word: '目的', reading: 'もくてき', meaning: 'Зорилго' }
    ],
    examples: [
      { sentence: '目が痛いです。', reading: 'めがいたいです。', meaning: 'Нүд минь өвдөж байна.' }
    ]
  },
  {
    kanji: '手', meaning: 'Гар', jlpt: 'N5',
    onyomi: ['シュ'], kunyomi: ['て'],
    vocabulary: [
      { word: '上手', reading: 'じょうず', meaning: 'Чадварлаг, сайн' },
      { word: '手紙', reading: 'てがみ', meaning: 'Захидал' },
      { word: '歌手', reading: 'かしゅ', meaning: 'Дуучин' }
    ],
    examples: [
      { sentence: '彼は日本語が上手です。', reading: 'かれはにほんごがじょうずです。', meaning: 'Тэр япон хэлээр сайн ярьдаг.' }
    ]
  },
  {
    kanji: '足', meaning: 'Хөл', jlpt: 'N5',
    onyomi: ['ソク'], kunyomi: ['あし', 'た(りる)'],
    vocabulary: [
      { word: '足', reading: 'あし', meaning: 'Хөл' },
      { word: '遠足', reading: 'えんそく', meaning: 'Явган аялал' },
      { word: '足りる', reading: 'たりる', meaning: 'Хүрэлцэх' }
    ],
    examples: [
      { sentence: '時間が足りません。', reading: 'じかんがたりません。', meaning: 'Цаг хүрэхгүй байна.' }
    ]
  },
  {
    kanji: '耳', meaning: 'Чих', jlpt: 'N5',
    onyomi: ['ジ'], kunyomi: ['みみ'],
    vocabulary: [
      { word: '耳', reading: 'みみ', meaning: 'Чих' },
      { word: '右耳', reading: 'みぎみみ', meaning: 'Баруун чих' }
    ],
    examples: [
      { sentence: 'うさぎの耳は長いです。', reading: 'うさぎのみみはながいです。', meaning: 'Туулайн чих урт.' }
    ]
  },
  {
    kanji: '犬', meaning: 'Нохой', jlpt: 'N5',
    onyomi: ['ケン'], kunyomi: ['いぬ'],
    vocabulary: [
      { word: '犬', reading: 'いぬ', meaning: 'Нохой' },
      { word: '子犬', reading: 'こいぬ', meaning: 'Гөлөг' },
      { word: '番犬', reading: 'ばんけん', meaning: 'Манаач нохой' }
    ],
    examples: [
      { sentence: '私は犬が好きです。', reading: 'わたしはいぬがすきです。', meaning: 'Би нохойд дуртай.' }
    ]
  },
  {
    kanji: '雨', meaning: 'Бороо', jlpt: 'N5',
    onyomi: ['ウ'], kunyomi: ['あめ', 'あま'],
    vocabulary: [
      { word: '大雨', reading: 'おおあめ', meaning: 'Хүчтэй бороо' },
      { word: '雨', reading: 'あめ', meaning: 'Бороо' },
      { word: '雨具', reading: 'あまぐ', meaning: 'Борооны хэрэгсэл' }
    ],
    examples: [
      { sentence: '今日は雨です。', reading: 'きょうはあめです。', meaning: 'Өнөөдөр бороотой.' }
    ]
  },
  {
    kanji: '花', meaning: 'Цэцэг', jlpt: 'N5',
    onyomi: ['カ'], kunyomi: ['はな'],
    vocabulary: [
      { word: '花', reading: 'はな', meaning: 'Цэцэг' },
      { word: '花見', reading: 'はなみ', meaning: 'Цэцэг үзэх (сакура үзэх)' },
      { word: '花屋', reading: 'はなや', meaning: 'Цэцгийн дэлгүүр' }
    ],
    examples: [
      { sentence: '白い花が咲いています。', reading: 'しろいはながさいています。', meaning: 'Цагаан цэцэг дэлгэрч байна.' }
    ]
  },
  {
    kanji: '本', meaning: 'Ном', jlpt: 'N5',
    onyomi: ['ホン'], kunyomi: ['もと'],
    vocabulary: [
      { word: '本', reading: 'ほん', meaning: 'Ном' },
      { word: '日本', reading: 'にほん', meaning: 'Япон' },
      { word: '本屋', reading: 'ほんや', meaning: 'Номын дэлгүүр' }
    ],
    examples: [
      { sentence: '本を読みます。', reading: 'ほんをよみます。', meaning: 'Ном уншина.' }
    ]
  },
  {
    kanji: '車', meaning: 'Машин', jlpt: 'N5',
    onyomi: ['シャ'], kunyomi: ['くるま'],
    vocabulary: [
      { word: '車', reading: 'くるま', meaning: 'Машин' },
      { word: '電車', reading: 'でんしゃ', meaning: 'Цахилгаан галт тэрэг' },
      { word: '自転車', reading: 'じてんしゃ', meaning: 'Дугуй' }
    ],
    examples: [
      { sentence: '電車で学校へ行きます。', reading: 'でんしゃでがっこうへいきます。', meaning: 'Галт тэргээр сургуульд явдаг.' }
    ]
  },
  {
    kanji: '王', meaning: 'Хаан', jlpt: 'N5',
    onyomi: ['オウ'], kunyomi: [],
    vocabulary: [
      { word: '王様', reading: 'おうさま', meaning: 'Хаан' },
      { word: '女王', reading: 'じょおう', meaning: 'Хатан хаан' },
      { word: '王子', reading: 'おうじ', meaning: 'Хунтайж' }
    ],
    examples: [
      { sentence: '王様は優しいです。', reading: 'おうさまはやさしいです。', meaning: 'Хаан эелдэг сайхан хүн.' }
    ]
  },
  {
    kanji: '女', meaning: 'Эмэгтэй', jlpt: 'N5',
    onyomi: ['ジョ', 'ニョ', 'ニョウ'], kunyomi: ['おんな', 'め'],
    vocabulary: [
      { word: '女の子', reading: 'おんなのこ', meaning: 'Охин' },
      { word: '彼女', reading: 'かのじょ', meaning: 'Тэр эмэгтэй; найз охин' },
      { word: '女性', reading: 'じょせい', meaning: 'Эмэгтэй хүн' }
    ],
    examples: [
      { sentence: '女の子が歌っています。', reading: 'おんなのこがうたっています。', meaning: 'Охин дуулж байна.' }
    ]
  },
  {
    kanji: '男', meaning: 'Эрэгтэй', jlpt: 'N5',
    onyomi: ['ダン', 'ナン'], kunyomi: ['おとこ'],
    vocabulary: [
      { word: '男の子', reading: 'おとこのこ', meaning: 'Хөвгүүн' },
      { word: '男性', reading: 'だんせい', meaning: 'Эрэгтэй хүн' },
      { word: '男', reading: 'おとこ', meaning: 'Эрэгтэй хүн' }
    ],
    examples: [
      { sentence: '男の子が走っています。', reading: 'おとこのこがはしっています。', meaning: 'Хөвгүүн гүйж байна.' }
    ]
  },
  {
    kanji: '子', meaning: 'Хүүхэд', jlpt: 'N5',
    onyomi: ['シ', 'ス'], kunyomi: ['こ'],
    vocabulary: [
      { word: '子供', reading: 'こども', meaning: 'Хүүхэд' },
      { word: '親子', reading: 'おやこ', meaning: 'Эцэг эх ба хүүхэд' },
      { word: '帽子', reading: 'ぼうし', meaning: 'Малгай' }
    ],
    examples: [
      { sentence: '子供が公園で遊んでいます。', reading: 'こどもがこうえんであそんでいます。', meaning: 'Хүүхдүүд цэцэрлэгт хүрээлэнд тоглож байна.' }
    ]
  },
  {
    kanji: '天', meaning: 'Тэнгэр', jlpt: 'N5',
    onyomi: ['テン'], kunyomi: ['あめ', 'あま'],
    vocabulary: [
      { word: '天気', reading: 'てんき', meaning: 'Цаг агаар' },
      { word: '天の川', reading: 'あまのがわ', meaning: 'Сүүн зам' },
      { word: '天才', reading: 'てんさい', meaning: 'Суутан' }
    ],
    examples: [
      { sentence: '今日は天気がいいです。', reading: 'きょうはてんきがいいです。', meaning: 'Өнөөдөр цаг агаар сайхан байна.' }
    ]
  },
  {
    kanji: '上', meaning: 'Дээр', jlpt: 'N5',
    onyomi: ['ジョウ', 'ショウ'], kunyomi: ['うえ', 'あ(がる)', 'のぼ(る)'],
    vocabulary: [
      { word: '上着', reading: 'うわぎ', meaning: 'Гадуур хувцас' },
      { word: '上がる', reading: 'あがる', meaning: 'Дээшлэх, өгсөх' },
      { word: '上手', reading: 'じょうず', meaning: 'Чадварлаг, сайн' }
    ],
    examples: [
      { sentence: '机の上に本があります。', reading: 'つくえのうえにほんがあります。', meaning: 'Ширээн дээр ном байна.' }
    ]
  },
  {
    kanji: '下', meaning: 'Доор', jlpt: 'N5',
    onyomi: ['カ', 'ゲ'], kunyomi: ['した', 'さ(げる)', 'くだ(さる)'],
    vocabulary: [
      { word: '地下鉄', reading: 'ちかてつ', meaning: 'Метро' },
      { word: '下手', reading: 'へた', meaning: 'Муу, чадваргүй' },
      { word: '下さい', reading: 'ください', meaning: 'Өгөөч, гуйя' }
    ],
    examples: [
      { sentence: '机の下に猫がいます。', reading: 'つくえのしたにねこがいます。', meaning: 'Ширээний доор муур байна.' }
    ]
  },
  {
    kanji: '中', meaning: 'Дунд', jlpt: 'N5',
    onyomi: ['チュウ', 'ジュウ'], kunyomi: ['なか'],
    vocabulary: [
      { word: '中国', reading: 'ちゅうごく', meaning: 'Хятад' },
      { word: '一日中', reading: 'いちにちじゅう', meaning: 'Өдөржин' },
      { word: '中学校', reading: 'ちゅうがっこう', meaning: 'Дунд сургууль' },
      { word: '中', reading: 'なか', meaning: 'Дотор' }
    ],
    examples: [
      { sentence: 'かばんの中にペンがあります。', reading: 'かばんのなかにペンがあります。', meaning: 'Цүнхэнд үзэг байна.' }
    ]
  },
  {
    kanji: '白', meaning: 'Цагаан', jlpt: 'N5',
    onyomi: ['ハク', 'ビャク'], kunyomi: ['しろ', 'しろ(い)'],
    vocabulary: [
      { word: '白い', reading: 'しろい', meaning: 'Цагаан' },
      { word: '白鳥', reading: 'はくちょう', meaning: 'Хун шувуу' },
      { word: '白紙', reading: 'はくし', meaning: 'Цагаан цаас' }
    ],
    examples: [
      { sentence: 'この紙は白いです。', reading: 'このかみはしろいです。', meaning: 'Энэ цаас цагаан.' }
    ]
  },
  {
    kanji: '力', meaning: 'Хүч', jlpt: 'N5',
    onyomi: ['リョク', 'リキ'], kunyomi: ['ちから'],
    vocabulary: [
      { word: '力', reading: 'ちから', meaning: 'Хүч' },
      { word: '体力', reading: 'たいりょく', meaning: 'Биеийн хүч' },
      { word: '力持ち', reading: 'ちからもち', meaning: 'Хүчтэй хүн' }
    ],
    examples: [
      { sentence: '彼は力が強いです。', reading: 'かれはちからがつよいです。', meaning: 'Тэр хүчтэй.' }
    ]
  },
  {
    kanji: '入', meaning: 'Орох', jlpt: 'N5',
    onyomi: ['ニュウ'], kunyomi: ['い(る)', 'い(れる)', 'はい(る)'],
    vocabulary: [
      { word: '入る', reading: 'はいる', meaning: 'Орох' },
      { word: '入口', reading: 'いりぐち', meaning: 'Орох хаалга' },
      { word: '入学', reading: 'にゅうがく', meaning: 'Сургуульд элсэх' }
    ],
    examples: [
      { sentence: '部屋に入ります。', reading: 'へやにはいります。', meaning: 'Өрөөнд орно.' }
    ]
  },
  {
    kanji: '出', meaning: 'Гарах', jlpt: 'N5',
    onyomi: ['シュツ', 'スイ'], kunyomi: ['で(る)', 'だ(す)'],
    vocabulary: [
      { word: '出る', reading: 'でる', meaning: 'Гарах' },
      { word: '出口', reading: 'でぐち', meaning: 'Гарах гарц' },
      { word: '出発', reading: 'しゅっぱつ', meaning: 'Хөдлөх, явах' }
    ],
    examples: [
      { sentence: '七時に家を出ます。', reading: 'しちじにいえをでます。', meaning: 'Долоон цагт гэрээсээ гарна.' }
    ]
  },
  {
    kanji: '見', meaning: 'Харах', jlpt: 'N5',
    onyomi: ['ケン'], kunyomi: ['み(る)', 'み(える)', 'み(せる)'],
    vocabulary: [
      { word: '見る', reading: 'みる', meaning: 'Харах' },
      { word: '花見', reading: 'はなみ', meaning: 'Цэцэг үзэх (сакура үзэх)' },
      { word: '見物', reading: 'けんぶつ', meaning: 'Үзвэр үзэх, үзэж сонирхох' }
    ],
    examples: [
      { sentence: '毎晩テレビを見ます。', reading: 'まいばんテレビをみます。', meaning: 'Орой болгон телевиз үздэг.' }
    ]
  },
  {
    kanji: '食', meaning: 'Идэх', jlpt: 'N5',
    onyomi: ['ショク'], kunyomi: ['た(べる)', 'く(う)'],
    vocabulary: [
      { word: '食べる', reading: 'たべる', meaning: 'Идэх' },
      { word: '食事', reading: 'しょくじ', meaning: 'Хоол' },
      { word: '食堂', reading: 'しょくどう', meaning: 'Хоолны газар' }
    ],
    examples: [
      { sentence: '朝ごはんを食べます。', reading: 'あさごはんをたべます。', meaning: 'Өглөөний хоолоо иднэ.' }
    ]
  },
  {
    kanji: '飲', meaning: 'Уух', jlpt: 'N5',
    onyomi: ['イン'], kunyomi: ['の(む)'],
    vocabulary: [
      { word: '飲む', reading: 'のむ', meaning: 'Уух' },
      { word: '飲み物', reading: 'のみもの', meaning: 'Ундаа' },
      { word: '飲食', reading: 'いんしょく', meaning: 'Хоол ундны зүйл' }
    ],
    examples: [
      { sentence: '毎朝お茶を飲みます。', reading: 'まいあさおちゃをのみます。', meaning: 'Өглөө болгон цай уудаг.' }
    ]
  },
  {
    kanji: '行', meaning: 'Явах', jlpt: 'N5',
    onyomi: ['コウ', 'ギョウ'], kunyomi: ['い(く)', 'ゆ(く)', 'おこな(う)'],
    vocabulary: [
      { word: '行く', reading: 'いく', meaning: 'Явах' },
      { word: '銀行', reading: 'ぎんこう', meaning: 'Банк' },
      { word: '旅行', reading: 'りょこう', meaning: 'Аялал' }
    ],
    examples: [
      { sentence: '明日、銀行へ行きます。', reading: 'あした、ぎんこうへいきます。', meaning: 'Маргааш банк руу явна.' }
    ]
  },
  {
    kanji: '休', meaning: 'Амрах', jlpt: 'N5',
    onyomi: ['キュウ'], kunyomi: ['やす(む)'],
    vocabulary: [
      { word: '休む', reading: 'やすむ', meaning: 'Амрах' },
      { word: '休み', reading: 'やすみ', meaning: 'Амралт' },
      { word: '夏休み', reading: 'なつやすみ', meaning: 'Зуны амралт' }
    ],
    examples: [
      { sentence: '少し休みましょう。', reading: 'すこしやすみましょう。', meaning: 'Жаахан амарцгаая.' }
    ]
  },
  {
    kanji: '立', meaning: 'Зогсох', jlpt: 'N5',
    onyomi: ['リツ', 'リュウ'], kunyomi: ['た(つ)', 'た(てる)'],
    vocabulary: [
      { word: '立つ', reading: 'たつ', meaning: 'Зогсох' },
      { word: '国立', reading: 'こくりつ', meaning: 'Улсын, төрийн' },
      { word: '立派', reading: 'りっぱ', meaning: 'Гайхамшигтай, сайхан' }
    ],
    examples: [
      { sentence: 'ここに立ってください。', reading: 'ここにたってください。', meaning: 'Энд зогсоорой.' }
    ]
  },
  // ---------- World 2: N4 (v0.16.0) ----------
  // Ten kanji per stage, in theme groups: time and seasons, colours and nature, everyday verbs, places and qualities.
  // Every meaning is different from every other meaning in the list, so a question always has exactly one answer.
  {
    kanji: '春', meaning: 'Хавар', jlpt: 'N4',
    onyomi: ['シュン'], kunyomi: ['はる'],
    vocabulary: [
      { word: '春', reading: 'はる', meaning: 'Хавар' },
      { word: '春休み', reading: 'はるやすみ', meaning: 'Хаврын амралт' },
      { word: '青春', reading: 'せいしゅん', meaning: 'Залуу нас' }
    ],
    examples: [
      { sentence: '春になると花がさきます。', reading: 'はるになるとはながさきます。', meaning: 'Хавар болохоор цэцэг цэцэглэдэг.' }
    ]
  },
  {
    kanji: '夏', meaning: 'Зун', jlpt: 'N4',
    onyomi: ['カ', 'ゲ'], kunyomi: ['なつ'],
    vocabulary: [
      { word: '夏', reading: 'なつ', meaning: 'Зун' },
      { word: '夏休み', reading: 'なつやすみ', meaning: 'Зуны амралт' },
      { word: '初夏', reading: 'しょか', meaning: 'Зуны эхэн' }
    ],
    examples: [
      { sentence: '夏はとても暑いです。', reading: 'なつはとてもあついです。', meaning: 'Зун их халуун байдаг.' }
    ]
  },
  {
    kanji: '秋', meaning: 'Намар', jlpt: 'N4',
    onyomi: ['シュウ'], kunyomi: ['あき'],
    vocabulary: [
      { word: '秋', reading: 'あき', meaning: 'Намар' },
      { word: '秋分', reading: 'しゅうぶん', meaning: 'Намрын өдөр шөнийн тэгшитгэл' },
      { word: '春夏秋冬', reading: 'しゅんかしゅうとう', meaning: 'Дөрвөн улирал' }
    ],
    examples: [
      { sentence: '秋はすずしいです。', reading: 'あきはすずしいです。', meaning: 'Намар сэрүүн байдаг.' }
    ]
  },
  {
    kanji: '冬', meaning: 'Өвөл', jlpt: 'N4',
    onyomi: ['トウ'], kunyomi: ['ふゆ'],
    vocabulary: [
      { word: '冬', reading: 'ふゆ', meaning: 'Өвөл' },
      { word: '冬休み', reading: 'ふゆやすみ', meaning: 'Өвлийн амралт' },
      { word: '冬眠', reading: 'とうみん', meaning: 'Өвлийн нойр' }
    ],
    examples: [
      { sentence: '冬は雪がふります。', reading: 'ふゆはゆきがふります。', meaning: 'Өвөл цас ордог.' }
    ]
  },
  {
    kanji: '朝', meaning: 'Өглөө', jlpt: 'N4',
    onyomi: ['チョウ'], kunyomi: ['あさ'],
    vocabulary: [
      { word: '朝', reading: 'あさ', meaning: 'Өглөө' },
      { word: '毎朝', reading: 'まいあさ', meaning: 'Өглөө бүр' },
      { word: '朝食', reading: 'ちょうしょく', meaning: 'Өглөөний хоол' }
    ],
    examples: [
      { sentence: '朝、六時に起きます。', reading: 'あさ、ろくじにおきます。', meaning: 'Өглөө зургаан цагт босдог.' }
    ]
  },
  {
    kanji: '昼', meaning: 'Үд', jlpt: 'N4',
    onyomi: ['チュウ'], kunyomi: ['ひる'],
    vocabulary: [
      { word: '昼', reading: 'ひる', meaning: 'Үд' },
      { word: '昼ご飯', reading: 'ひるごはん', meaning: 'Үдийн хоол' },
      { word: '昼休み', reading: 'ひるやすみ', meaning: 'Үдийн завсарлага' }
    ],
    examples: [
      { sentence: '昼ご飯を食べましょう。', reading: 'ひるごはんをたべましょう。', meaning: 'Үдийн хоол идэцгээе.' }
    ]
  },
  {
    kanji: '夜', meaning: 'Шөнө', jlpt: 'N4',
    onyomi: ['ヤ'], kunyomi: ['よる', 'よ'],
    vocabulary: [
      { word: '夜', reading: 'よる', meaning: 'Шөнө' },
      { word: '今夜', reading: 'こんや', meaning: 'Өнөө орой' },
      { word: '夜中', reading: 'よなか', meaning: 'Шөнө дунд' }
    ],
    examples: [
      { sentence: '夜はしずかです。', reading: 'よるはしずかです。', meaning: 'Шөнө нам гүм байдаг.' }
    ]
  },
  {
    kanji: '夕', meaning: 'Орой', jlpt: 'N4',
    onyomi: ['セキ'], kunyomi: ['ゆう'],
    vocabulary: [
      { word: '夕方', reading: 'ゆうがた', meaning: 'Үдэш' },
      { word: '夕食', reading: 'ゆうしょく', meaning: 'Оройн хоол' },
      { word: '夕日', reading: 'ゆうひ', meaning: 'Жаргах нар' }
    ],
    examples: [
      { sentence: '夕方に家へ帰ります。', reading: 'ゆうがたにいえへかえります。', meaning: 'Үдэш гэртээ харьдаг.' }
    ]
  },
  {
    kanji: '早', meaning: 'Эрт', jlpt: 'N4',
    onyomi: ['ソウ'], kunyomi: ['はや(い)'],
    vocabulary: [
      { word: '早い', reading: 'はやい', meaning: 'Эрт, хурдан' },
      { word: '早口', reading: 'はやくち', meaning: 'Хурдан ярих' },
      { word: '早朝', reading: 'そうちょう', meaning: 'Үүр цайх үе' }
    ],
    examples: [
      { sentence: '今日は早く起きました。', reading: 'きょうははやくおきました。', meaning: 'Өнөөдөр эрт боссон.' }
    ]
  },
  {
    kanji: '明', meaning: 'Гэгээтэй', jlpt: 'N4',
    onyomi: ['メイ', 'ミョウ'], kunyomi: ['あか(るい)', 'あ(ける)'],
    vocabulary: [
      { word: '明るい', reading: 'あかるい', meaning: 'Гэгээтэй' },
      { word: '明日', reading: 'あした', meaning: 'Маргааш' },
      { word: '説明', reading: 'せつめい', meaning: 'Тайлбар' }
    ],
    examples: [
      { sentence: 'この部屋は明るいです。', reading: 'このへやはあかるいです。', meaning: 'Энэ өрөө гэгээтэй.' }
    ]
  },
  {
    kanji: '赤', meaning: 'Улаан', jlpt: 'N4',
    onyomi: ['セキ'], kunyomi: ['あか', 'あか(い)'],
    vocabulary: [
      { word: '赤い', reading: 'あかい', meaning: 'Улаан' },
      { word: '赤ちゃん', reading: 'あかちゃん', meaning: 'Нялх хүүхэд' },
      { word: '赤道', reading: 'せきどう', meaning: 'Экватор' }
    ],
    examples: [
      { sentence: '赤いりんごを買いました。', reading: 'あかいりんごをかいました。', meaning: 'Улаан алим худалдаж авлаа.' }
    ]
  },
  {
    kanji: '青', meaning: 'Цэнхэр', jlpt: 'N4',
    onyomi: ['セイ'], kunyomi: ['あお', 'あお(い)'],
    vocabulary: [
      { word: '青い', reading: 'あおい', meaning: 'Цэнхэр' },
      { word: '青空', reading: 'あおぞら', meaning: 'Цэлмэг тэнгэр' },
      { word: '青年', reading: 'せいねん', meaning: 'Залуу эр' }
    ],
    examples: [
      { sentence: '空が青いです。', reading: 'そらがあおいです。', meaning: 'Тэнгэр цэнхэр байна.' }
    ]
  },
  {
    kanji: '黒', meaning: 'Хар', jlpt: 'N4',
    onyomi: ['コク'], kunyomi: ['くろ', 'くろ(い)'],
    vocabulary: [
      { word: '黒い', reading: 'くろい', meaning: 'Хар' },
      { word: '黒板', reading: 'こくばん', meaning: 'Самбар' },
      { word: '黒字', reading: 'くろじ', meaning: 'Ашиг' }
    ],
    examples: [
      { sentence: '黒いねこがいます。', reading: 'くろいねこがいます。', meaning: 'Хар муур байна.' }
    ]
  },
  {
    kanji: '色', meaning: 'Өнгө', jlpt: 'N4',
    onyomi: ['ショク', 'シキ'], kunyomi: ['いろ'],
    vocabulary: [
      { word: '色', reading: 'いろ', meaning: 'Өнгө' },
      { word: '景色', reading: 'けしき', meaning: 'Байгалийн үзэмж' },
      { word: '黄色', reading: 'きいろ', meaning: 'Шар' }
    ],
    examples: [
      { sentence: '好きな色は何ですか。', reading: 'すきないろはなんですか。', meaning: 'Таны дуртай өнгө юу вэ?' }
    ]
  },
  {
    kanji: '海', meaning: 'Далай', jlpt: 'N4',
    onyomi: ['カイ'], kunyomi: ['うみ'],
    vocabulary: [
      { word: '海', reading: 'うみ', meaning: 'Далай' },
      { word: '海外', reading: 'かいがい', meaning: 'Гадаад орон' },
      { word: '日本海', reading: 'にほんかい', meaning: 'Японы тэнгис' }
    ],
    examples: [
      { sentence: '夏に海で泳ぎます。', reading: 'なつにうみでおよぎます。', meaning: 'Зун далайд сэлдэг.' }
    ]
  },
  {
    kanji: '風', meaning: 'Салхи', jlpt: 'N4',
    onyomi: ['フウ', 'フ'], kunyomi: ['かぜ'],
    vocabulary: [
      { word: '風', reading: 'かぜ', meaning: 'Салхи' },
      { word: '台風', reading: 'たいふう', meaning: 'Хар салхи' },
      { word: '風呂', reading: 'ふろ', meaning: 'Ванн' }
    ],
    examples: [
      { sentence: '今日は風が強いです。', reading: 'きょうはかぜがつよいです。', meaning: 'Өнөөдөр салхи хүчтэй байна.' }
    ]
  },
  {
    kanji: '牛', meaning: 'Үхэр', jlpt: 'N4',
    onyomi: ['ギュウ'], kunyomi: ['うし'],
    vocabulary: [
      { word: '牛', reading: 'うし', meaning: 'Үхэр' },
      { word: '牛肉', reading: 'ぎゅうにく', meaning: 'Үхрийн мах' },
      { word: '牛乳', reading: 'ぎゅうにゅう', meaning: 'Сүү' }
    ],
    examples: [
      { sentence: '牛が草を食べています。', reading: 'うしがくさをたべています。', meaning: 'Үхэр өвс идэж байна.' }
    ]
  },
  {
    kanji: '鳥', meaning: 'Шувуу', jlpt: 'N4',
    onyomi: ['チョウ'], kunyomi: ['とり'],
    vocabulary: [
      { word: '鳥', reading: 'とり', meaning: 'Шувуу' },
      { word: '小鳥', reading: 'ことり', meaning: 'Жижиг шувуу' },
      { word: '白鳥', reading: 'はくちょう', meaning: 'Хун' }
    ],
    examples: [
      { sentence: '木の上に鳥がいます。', reading: 'きのうえにとりがいます。', meaning: 'Модон дээр шувуу байна.' }
    ]
  },
  {
    kanji: '肉', meaning: 'Мах', jlpt: 'N4',
    onyomi: ['ニク'], kunyomi: [],
    vocabulary: [
      { word: '肉', reading: 'にく', meaning: 'Мах' },
      { word: '豚肉', reading: 'ぶたにく', meaning: 'Гахайн мах' },
      { word: '筋肉', reading: 'きんにく', meaning: 'Булчин' }
    ],
    examples: [
      { sentence: '肉と野菜を食べます。', reading: 'にくとやさいをたべます。', meaning: 'Мах, ногоо иднэ.' }
    ]
  },
  {
    kanji: '茶', meaning: 'Цай', jlpt: 'N4',
    onyomi: ['チャ', 'サ'], kunyomi: [],
    vocabulary: [
      { word: 'お茶', reading: 'おちゃ', meaning: 'Цай' },
      { word: '茶色', reading: 'ちゃいろ', meaning: 'Бор өнгө' },
      { word: '喫茶店', reading: 'きっさてん', meaning: 'Кафе' }
    ],
    examples: [
      { sentence: 'お茶をどうぞ。', reading: 'おちゃをどうぞ。', meaning: 'Цай уугаарай.' }
    ]
  },
  {
    kanji: '歩', meaning: 'Алхах', jlpt: 'N4',
    onyomi: ['ホ', 'ブ'], kunyomi: ['ある(く)', 'あゆ(む)'],
    vocabulary: [
      { word: '歩く', reading: 'あるく', meaning: 'Алхах' },
      { word: '散歩', reading: 'さんぽ', meaning: 'Зугаалга' },
      { word: '歩道', reading: 'ほどう', meaning: 'Явган хүний зам' }
    ],
    examples: [
      { sentence: '駅まで歩きます。', reading: 'えきまであるきます。', meaning: 'Буудал хүртэл алхана.' }
    ]
  },
  {
    kanji: '走', meaning: 'Гүйх', jlpt: 'N4',
    onyomi: ['ソウ'], kunyomi: ['はし(る)'],
    vocabulary: [
      { word: '走る', reading: 'はしる', meaning: 'Гүйх' },
      { word: '走者', reading: 'そうしゃ', meaning: 'Гүйгч' },
      { word: '競走', reading: 'きょうそう', meaning: 'Уралдаан' }
    ],
    examples: [
      { sentence: '毎朝、公園を走ります。', reading: 'まいあさ、こうえんをはしります。', meaning: 'Өглөө бүр цэцэрлэгт хүрээлэнд гүйдэг.' }
    ]
  },
  {
    kanji: '起', meaning: 'Босох', jlpt: 'N4',
    onyomi: ['キ'], kunyomi: ['お(きる)', 'お(こす)'],
    vocabulary: [
      { word: '起きる', reading: 'おきる', meaning: 'Босох' },
      { word: '起こす', reading: 'おこす', meaning: 'Сэрээх' },
      { word: '早起き', reading: 'はやおき', meaning: 'Эрт босох' }
    ],
    examples: [
      { sentence: '毎日七時に起きます。', reading: 'まいにちしちじにおきます。', meaning: 'Өдөр бүр долоон цагт босдог.' }
    ]
  },
  {
    kanji: '帰', meaning: 'Буцах', jlpt: 'N4',
    onyomi: ['キ'], kunyomi: ['かえ(る)'],
    vocabulary: [
      { word: '帰る', reading: 'かえる', meaning: 'Буцах' },
      { word: '帰国', reading: 'きこく', meaning: 'Эх орондоо буцах' },
      { word: '日帰り', reading: 'ひがえり', meaning: 'Нэг өдрийн аялал' }
    ],
    examples: [
      { sentence: '早く家に帰りたいです。', reading: 'はやくいえにかえりたいです。', meaning: 'Гэртээ эрт харимаар байна.' }
    ]
  },
  {
    kanji: '売', meaning: 'Зарах', jlpt: 'N4',
    onyomi: ['バイ'], kunyomi: ['う(る)'],
    vocabulary: [
      { word: '売る', reading: 'うる', meaning: 'Зарах' },
      { word: '売り場', reading: 'うりば', meaning: 'Худалдааны тасаг' },
      { word: '売店', reading: 'ばいてん', meaning: 'Мухлаг' }
    ],
    examples: [
      { sentence: 'この店は本を売っています。', reading: 'このみせはほんをうっています。', meaning: 'Энэ дэлгүүр ном зардаг.' }
    ]
  },
  {
    kanji: '持', meaning: 'Барих', jlpt: 'N4',
    onyomi: ['ジ'], kunyomi: ['も(つ)'],
    vocabulary: [
      { word: '持つ', reading: 'もつ', meaning: 'Барих, авч явах' },
      { word: '気持ち', reading: 'きもち', meaning: 'Сэтгэл' },
      { word: '金持ち', reading: 'かねもち', meaning: 'Баян хүн' }
    ],
    examples: [
      { sentence: 'かさを持っていますか。', reading: 'かさをもっていますか。', meaning: 'Шүхэр авч явж байна уу?' }
    ]
  },
  {
    kanji: '借', meaning: 'Зээлж авах', jlpt: 'N4',
    onyomi: ['シャク'], kunyomi: ['か(りる)'],
    vocabulary: [
      { word: '借りる', reading: 'かりる', meaning: 'Зээлж авах' },
      { word: '借金', reading: 'しゃっきん', meaning: 'Өр' },
      { word: '借り物', reading: 'かりもの', meaning: 'Зээлсэн зүйл' }
    ],
    examples: [
      { sentence: '図書館で本を借ります。', reading: 'としょかんでほんをかります。', meaning: 'Номын сангаас ном зээлж авна.' }
    ]
  },
  {
    kanji: '貸', meaning: 'Зээлдүүлэх', jlpt: 'N4',
    onyomi: ['タイ'], kunyomi: ['か(す)'],
    vocabulary: [
      { word: '貸す', reading: 'かす', meaning: 'Зээлдүүлэх' },
      { word: '貸し出し', reading: 'かしだし', meaning: 'Зээлүүлэх үйлчилгээ' },
      { word: '賃貸', reading: 'ちんたい', meaning: 'Түрээс' }
    ],
    examples: [
      { sentence: 'ペンを貸してください。', reading: 'ぺんをかしてください。', meaning: 'Үзгээ зээлүүлээч.' }
    ]
  },
  {
    kanji: '歌', meaning: 'Дуу', jlpt: 'N4',
    onyomi: ['カ'], kunyomi: ['うた', 'うた(う)'],
    vocabulary: [
      { word: '歌', reading: 'うた', meaning: 'Дуу' },
      { word: '歌う', reading: 'うたう', meaning: 'Дуулах' },
      { word: '歌手', reading: 'かしゅ', meaning: 'Дуучин' }
    ],
    examples: [
      { sentence: 'みんなで歌を歌いましょう。', reading: 'みんなでうたをうたいましょう。', meaning: 'Бүгдээрээ дуу дуулцгаая.' }
    ]
  },
  {
    kanji: '写', meaning: 'Хуулах', jlpt: 'N4',
    onyomi: ['シャ'], kunyomi: ['うつ(す)', 'うつ(る)'],
    vocabulary: [
      { word: '写真', reading: 'しゃしん', meaning: 'Гэрэл зураг' },
      { word: '写す', reading: 'うつす', meaning: 'Хуулах' },
      { word: '写真家', reading: 'しゃしんか', meaning: 'Гэрэл зурагчин' }
    ],
    examples: [
      { sentence: 'ここで写真をとってもいいですか。', reading: 'ここでしゃしんをとってもいいですか。', meaning: 'Энд зураг авч болох уу?' }
    ]
  },
  {
    kanji: '家', meaning: 'Гэр', jlpt: 'N4',
    onyomi: ['カ', 'ケ'], kunyomi: ['いえ', 'や'],
    vocabulary: [
      { word: '家', reading: 'いえ', meaning: 'Гэр' },
      { word: '家族', reading: 'かぞく', meaning: 'Гэр бүл' },
      { word: '作家', reading: 'さっか', meaning: 'Зохиолч' }
    ],
    examples: [
      { sentence: '私の家は駅の近くです。', reading: 'わたしのいえはえきのちかくです。', meaning: 'Миний гэр буудлын ойролцоо.' }
    ]
  },
  {
    kanji: '店', meaning: 'Дэлгүүр', jlpt: 'N4',
    onyomi: ['テン'], kunyomi: ['みせ'],
    vocabulary: [
      { word: '店', reading: 'みせ', meaning: 'Дэлгүүр' },
      { word: '店員', reading: 'てんいん', meaning: 'Худалдагч' },
      { word: '店長', reading: 'てんちょう', meaning: 'Дэлгүүрийн эрхлэгч' }
    ],
    examples: [
      { sentence: 'あの店は安いです。', reading: 'あのみせはやすいです。', meaning: 'Тэр дэлгүүр хямд.' }
    ]
  },
  {
    kanji: '町', meaning: 'Хотхон', jlpt: 'N4',
    onyomi: ['チョウ'], kunyomi: ['まち'],
    vocabulary: [
      { word: '町', reading: 'まち', meaning: 'Хотхон' },
      { word: '町長', reading: 'ちょうちょう', meaning: 'Хотхоны дарга' },
      { word: '下町', reading: 'したまち', meaning: 'Хотын хуучин хэсэг' }
    ],
    examples: [
      { sentence: '小さい町に住んでいます。', reading: 'ちいさいまちにすんでいます。', meaning: 'Жижиг хотхонд амьдардаг.' }
    ]
  },
  {
    kanji: '館', meaning: 'Танхим', jlpt: 'N4',
    onyomi: ['カン'], kunyomi: ['やかた'],
    vocabulary: [
      { word: '図書館', reading: 'としょかん', meaning: 'Номын сан' },
      { word: '映画館', reading: 'えいがかん', meaning: 'Кино театр' },
      { word: '大使館', reading: 'たいしかん', meaning: 'Элчин сайдын яам' }
    ],
    examples: [
      { sentence: '映画館で映画を見ました。', reading: 'えいがかんでえいがをみました。', meaning: 'Кино театрт кино үзлээ.' }
    ]
  },
  {
    kanji: '病', meaning: 'Өвчин', jlpt: 'N4',
    onyomi: ['ビョウ'], kunyomi: ['やまい', 'や(む)'],
    vocabulary: [
      { word: '病気', reading: 'びょうき', meaning: 'Өвчин' },
      { word: '病院', reading: 'びょういん', meaning: 'Эмнэлэг' },
      { word: '病人', reading: 'びょうにん', meaning: 'Өвчтөн' }
    ],
    examples: [
      { sentence: '病気で学校を休みました。', reading: 'びょうきでがっこうをやすみました。', meaning: 'Өвдөөд сургуулиасаа чөлөө авсан.' }
    ]
  },
  {
    kanji: '医', meaning: 'Эмч', jlpt: 'N4',
    onyomi: ['イ'], kunyomi: [],
    vocabulary: [
      { word: '医者', reading: 'いしゃ', meaning: 'Эмч' },
      { word: '医学', reading: 'いがく', meaning: 'Анагаах ухаан' },
      { word: '歯医者', reading: 'はいしゃ', meaning: 'Шүдний эмч' }
    ],
    examples: [
      { sentence: '医者に行ったほうがいいです。', reading: 'いしゃにいったほうがいいです。', meaning: 'Эмчид очсон нь дээр.' }
    ]
  },
  {
    kanji: '新', meaning: 'Шинэ', jlpt: 'N4',
    onyomi: ['シン'], kunyomi: ['あたら(しい)', 'あら(た)'],
    vocabulary: [
      { word: '新しい', reading: 'あたらしい', meaning: 'Шинэ' },
      { word: '新聞', reading: 'しんぶん', meaning: 'Сонин' },
      { word: '新年', reading: 'しんねん', meaning: 'Шинэ жил' }
    ],
    examples: [
      { sentence: '新しいくつを買いました。', reading: 'あたらしいくつをかいました。', meaning: 'Шинэ гутал худалдаж авлаа.' }
    ]
  },
  {
    kanji: '古', meaning: 'Хуучин', jlpt: 'N4',
    onyomi: ['コ'], kunyomi: ['ふる(い)'],
    vocabulary: [
      { word: '古い', reading: 'ふるい', meaning: 'Хуучин' },
      { word: '中古', reading: 'ちゅうこ', meaning: 'Хэрэглэсэн бараа' },
      { word: '古代', reading: 'こだい', meaning: 'Эртний үе' }
    ],
    examples: [
      { sentence: 'この町は古いです。', reading: 'このまちはふるいです。', meaning: 'Энэ хотхон хуучин.' }
    ]
  },
  {
    kanji: '近', meaning: 'Ойр', jlpt: 'N4',
    onyomi: ['キン'], kunyomi: ['ちか(い)'],
    vocabulary: [
      { word: '近い', reading: 'ちかい', meaning: 'Ойр' },
      { word: '近所', reading: 'きんじょ', meaning: 'Хөрш зэргэлдээ' },
      { word: '最近', reading: 'さいきん', meaning: 'Сүүлийн үед' }
    ],
    examples: [
      { sentence: '駅は近いですか。', reading: 'えきはちかいですか。', meaning: 'Буудал ойрхон уу?' }
    ]
  },
  {
    kanji: '遠', meaning: 'Хол', jlpt: 'N4',
    onyomi: ['エン', 'オン'], kunyomi: ['とお(い)'],
    vocabulary: [
      { word: '遠い', reading: 'とおい', meaning: 'Хол' },
      { word: '遠足', reading: 'えんそく', meaning: 'Сургуулийн аялал' },
      { word: '永遠', reading: 'えいえん', meaning: 'Мөнх' }
    ],
    examples: [
      { sentence: '学校は家から遠いです。', reading: 'がっこうはいえからとおいです。', meaning: 'Сургууль гэрээс хол.' }
    ]
  }
];
var KANJI_BY_CHAR = {}; // kanji character -> its entry in KANJI_LIST (used to load a stage's kanji)
(function () {
  for (var i = 0; i < KANJI_LIST.length; i++) {
    KANJI_BY_CHAR[KANJI_LIST[i].kanji] = KANJI_LIST[i];
  }
})();
var MASTERED_HITS = 3;

// ---------- Campaign data: Galaxy -> World -> Stage ----------
// Progress is saved by stage id, so the stage lists below can be changed
// later without breaking saved data.
var CAMPAIGN_VERSION = 1;
var STAGES_PER_WORLD = 5;

var WORLD_DEFS = [
  { id: 1, name: 'Beginner Galaxy', jlpt: 'N5' },
  { id: 2, name: 'Rising Galaxy', jlpt: 'N4' },
  { id: 3, name: 'Advanced Galaxy', jlpt: 'N3' },
  { id: 4, name: 'Elite Galaxy', jlpt: 'N2' },
  { id: 5, name: 'Master Galaxy', jlpt: 'N1' }
];

// The same five-stage template is used for every world
var STAGE_DEFS = [
  { kind: 'learn', name: 'New Kanji' },
  { kind: 'review', name: 'Review Run' },
  { kind: 'waves', name: 'Big Waves' },
  { kind: 'challenge', name: 'Hard Fight' },
  { kind: 'boss', name: 'Boss Gate' }
];

// Kanji available for each world, by JLPT level, in list order (World 1 = N5, World 2 = N4).
// Worlds without data stay empty until verified kanji data is added; they are marked "not ready".
function kanjiOfLevel(level) {
  return KANJI_LIST.filter(function (item) { return item.jlpt === level; }).map(function (item) { return item.kanji; });
}
var WORLD_KANJI = { 1: kanjiOfLevel('N5'), 2: kanjiOfLevel('N4') };

var CAMPAIGN_WORLDS = [];
var CAMPAIGN_STAGES = {}; // stage id -> stage
var CAMPAIGN_ORDER = [];  // stage ids in play order

function buildCampaign() {
  for (var w = 0; w < WORLD_DEFS.length; w++) {
    var def = WORLD_DEFS[w];
    var pool = WORLD_KANJI[def.id] || [];
    var perStage = Math.ceil(pool.length / (STAGES_PER_WORLD - 1));
    var seen = [];
    var stages = [];

    for (var s = 0; s < STAGES_PER_WORLD; s++) {
      var template = STAGE_DEFS[s];
      var isBoss = template.kind === 'boss';
      var fresh = isBoss ? [] : pool.slice(s * perStage, (s + 1) * perStage);
      var stage = {
        id: 'w' + def.id + '-s' + (s + 1),
        worldId: def.id,
        number: s + 1,
        kind: template.kind,
        name: template.name,
        boss: isBoss,
        ready: pool.length > 0,
        kanji: fresh,        // new kanji introduced in this stage
        review: seen.slice() // kanji from earlier stages of the same world
      };
      stages.push(stage);
      CAMPAIGN_STAGES[stage.id] = stage;
      CAMPAIGN_ORDER.push(stage.id);
      seen = seen.concat(fresh);
    }

    CAMPAIGN_WORLDS.push({
      id: def.id,
      name: def.name,
      jlpt: def.jlpt,
      ready: pool.length > 0,
      stages: stages
    });
  }
}
buildCampaign();
