// Texts of the static map pages written by build-pages.mjs: one entry per map id, one text per language key of LANGS.
// A map without an entry keeps a small page that jumps straight to the game.
// {n} = number of places on the map.

// dir: folder of the language ('' = the site root); code: for <html lang> and hreflang.
// A new language (for example Hong Kong Chinese) is one more line here plus its texts below.
export const LANGS = [
  { key: 'zh', dir: '', code: 'zh-Hant', label: '中文' },
  { key: 'ja', dir: 'ja/', code: 'ja', label: '日本語' },
  { key: 'en', dir: 'en/', code: 'en', label: 'English' },
];
// the page for visitors whose language is none of these
export const DEFAULT_LANG = 'en';

// words shared by all pages
export const UI = {
  zh: { modes: '玩法', others: '其他地圖', langs: '語言', home: 'Chizu 首頁' },
  ja: { modes: '遊び方', others: 'ほかの地図', langs: '言語', home: 'Chizu ホーム' },
  en: { modes: 'Ways to play', others: 'Other maps', langs: 'Language', home: 'Chizu home' },
};

export const PAGES = {
  japan: {
    zh: {
      title: '日本都道府縣地圖測驗：{n} 個都道府縣在哪裡？',
      desc: '免費的日本地圖遊戲：把 {n} 個都道府縣的名稱拖回空白地圖，也可以練習讀音。附各地區都道府縣一覽與平假名讀音，不用註冊。',
      h1: '日本 {n} 都道府縣地圖測驗',
      text: ['日本有 {n} 個都道府縣：1 都、1 道、2 府、43 縣。你能把它們全部放回空白地圖嗎？', '手機、平板和電腦都能玩，免費，不用註冊。準備去日本旅行、正在學日文，或是想重新認識日本地理，都可以從這裡開始。'],
      play: '開始玩',
      modes: [['放名稱（入門）', '已經放好一部分，只要完成剩下的，適合第一次玩。'], ['放名稱', '把 {n} 個名稱全部拖到正確的位置。'], ['配讀音', '地圖上會顯示漢字，把平假名或羅馬拼音拖上去。小心混進來的陷阱讀音！'], ['打字作答（達人）', '自己輸入每個都道府縣的名稱和讀音。']],
      list: '日本 {n} 都道府縣一覽（附讀音）',
    },
    ja: {
      title: '都道府県クイズ：{n}都道府県を白地図に置こう',
      desc: '無料の都道府県クイズ。{n}都道府県の名前を白地図にドラッグして覚えられます。読み方の練習や入力モードも。地方別の一覧とふりがな付き、登録不要。',
      h1: '都道府県クイズ（{n}都道府県）',
      text: ['日本には1都1道2府43県、あわせて{n}の都道府県があります。何も書かれていない白地図に、すべて正しく置けますか？', 'スマホ、タブレット、パソコンですぐに遊べます。無料、登録不要。小学校の社会科の復習にも、大人の学び直しにもどうぞ。'],
      play: 'あそぶ',
      modes: [['名前を置く（入門）', '一部はもう置いてあります。残りを置くだけなので、はじめての人におすすめ。'], ['名前を置く', '{n}の名前をすべて正しい場所にドラッグ。'], ['読みを合わせる', '漢字が表示された地図に、ひらがなやローマ字の読みをドラッグ。ひっかけの読みもまざります。'], ['入力で答える（達人）', '都道府県ごとに名前と読みを自分で入力。']],
      list: '{n}都道府県の一覧と読み方（地方別）',
    },
    en: {
      title: 'Japan Prefectures Map Quiz: place all {n} prefectures',
      desc: 'Free Japan map quiz: drag the names of all {n} prefectures onto a blank map, or practise how to read them. Includes a list of prefectures by region with kanji and hiragana.',
      h1: 'Japan prefectures map quiz',
      text: ['Japan is divided into {n} prefectures, from Hokkaido in the north to Okinawa in the south. Can you put every one of them back on a blank map?', 'Play on a phone, tablet or computer. It is free and needs no sign-up. Good for planning a trip, learning Japanese or brushing up on geography.'],
      play: 'Play',
      modes: [['Place the names (starter)', 'Some names are already on the map. Place the rest: a good first game.'], ['Place the names', 'Drag all {n} names to the right place, in kanji or in English.'], ['Match the readings', 'The map shows the kanji. Drag the hiragana or romaji onto each prefecture, and watch out for trick readings.'], ['Type the answers (expert)', 'Type the name and the reading of each prefecture yourself.']],
      list: 'All {n} prefectures of Japan by region',
    },
    // the list under the text: the main name, then a second one in another script
    item: { zh: a => [a.name, a.kana], ja: a => [a.name, a.kana], en: a => [a.romaji, `${a.name} ${a.kana}`] },
  },
};
