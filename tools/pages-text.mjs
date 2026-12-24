// Texts of the static map pages written by build-pages.mjs: one entry per map id, one text per language key of LANGS.
// A map without an entry keeps a small page that jumps straight to the game.
// Numbers are filled in from the map data: {n} = places asked, {s} = stations, {l} = lines, {basic} / {expert} = places in that set.
// item.hk may be left out where the names are the same as in zh.
// list = title of the list of places by region; lines = title of the list of stations by line.

// dir: folder of the language ('' = the site root); code: for <html lang> and hreflang.
// also: a second hreflang for the same page (zh = readers of Chinese who are in neither Taiwan nor Hong Kong).
// A new language is one more line here plus its texts below, and its folder name in shareText() of ../index.html.
export const LANGS = [
  { key: 'zh', dir: '', code: 'zh-TW', also: 'zh', label: '中文（台灣）' },
  { key: 'hk', dir: 'hk/', code: 'zh-HK', label: '中文（香港）' },
  { key: 'ja', dir: 'ja/', code: 'ja', label: '日本語' },
  { key: 'en', dir: 'en/', code: 'en', label: 'English' },
];
// the page for visitors whose language is none of these
export const DEFAULT_LANG = 'en';

// words shared by all pages
export const UI = {
  zh: { modes: '玩法', others: '其他地圖', langs: '語言', home: 'Chizu 首頁' },
  hk: { modes: '玩法', others: '其他地圖', langs: '語言', home: 'Chizu 主頁' },
  ja: { modes: '遊び方', others: 'ほかの地図', langs: '言語', home: 'Chizu ホーム' },
  en: { modes: 'Ways to play', others: 'Other maps', langs: 'Language', home: 'Chizu home' },
};

// hk: titles and headings in written Chinese, as people search; the text itself in Cantonese, like the game.
// Do not make it a copy of zh: search engines may then list only one of the two pages.
export const PAGES = {
  japan: {
    zh: {
      title: '日本都道府縣地圖測驗：{n} 個都道府縣在哪裡？',
      desc: '免費的日本地圖遊戲：把 {n} 個都道府縣的名稱拖回空白地圖，也可以練習讀音。附各地區都道府縣一覽與平假名讀音，不用註冊。',
      h1: '日本 {n} 都道府縣地圖測驗',
      text: ['日本有 {n} 個都道府縣：1 都、1 道、2 府、43 縣。你能把它們全部放回空白地圖嗎？', '手機、平板和電腦都能玩，免費，不用註冊。準備去日本旅行、正在學日文，或是想重新認識日本地理，都可以從這裡開始。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個都道府縣，在地圖上點出來。共 {q} 題，馬上知道對錯，第一次玩也很輕鬆。'], ['放名稱（入門）', '已經放好一部分，只要完成剩下的，適合第一次玩。'], ['放名稱', '把 {n} 個名稱全部拖到正確的位置。'], ['配讀音', '地圖上會顯示漢字，把平假名或羅馬拼音拖上去。小心混進來的陷阱讀音！'], ['打字作答（達人）', '自己輸入每個都道府縣的名稱和讀音。']],
      list: '日本 {n} 都道府縣一覽（附讀音）',
    },
    hk: {
      title: '日本地圖遊戲：{n} 個都道府縣的位置與讀音',
      desc: '免費日本地圖遊戲：將 {n} 個都道府縣放返上空白地圖，仲可以練平假名讀音。唔使登記，手機即刻玩得，附各地區都道府縣列表。',
      h1: '日本地圖遊戲：{n} 個都道府縣',
      text: ['去過好多次日本，但係你知唔知鳥取同島根邊個喺左邊？日本一共有 {n} 個都道府縣（1 都、1 道、2 府、43 縣），試下全部放返啱位。', '手機、平板同電腦都玩得，免費，唔使登記。下次去旅行之前玩一局，睇地圖會易明好多；學緊日文嘅話，仲可以順手練埋讀音。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個都道府縣，喺地圖上撳返出嚟。一共 {q} 題，即刻知啱定錯，第一次玩都好易上手。'], ['放名稱（入門）', '已經放好咗一部分，淨係要放埋剩低嗰啲，第一次玩最啱。'], ['放名稱', '{n} 個名稱全部由你拖去啱嘅位置。'], ['配讀音', '地圖會顯示漢字，將平假名或者羅馬拼音拖上去。小心有陷阱讀音！'], ['打字作答（達人）', '每個都道府縣嘅名稱同讀音都要自己打出嚟。']],
      list: '日本 {n} 個都道府縣列表（連平假名讀音）',
    },
    ja: {
      title: '都道府県クイズ：{n}都道府県を白地図に置こう',
      desc: '無料の都道府県クイズ。{n}都道府県の名前を白地図にドラッグして覚えられます。読み方の練習や入力モードも。地方別の一覧とふりがな付き、登録不要。',
      h1: '都道府県クイズ（{n}都道府県）',
      text: ['日本には1都1道2府43県、あわせて{n}の都道府県があります。何も書かれていない白地図に、すべて正しく置けますか？', 'スマホ、タブレット、パソコンですぐに遊べます。無料、登録不要。小学校の社会科の復習にも、大人の学び直しにもどうぞ。'],
      play: 'あそぶ',
      modes: [['一問一答', '聞かれた都道府県を地図でタップ。全{q}問、すぐに答えがわかるので、はじめてでも気軽に遊べます。'], ['名前を置く（入門）', '一部はもう置いてあります。残りを置くだけなので、はじめての人におすすめ。'], ['名前を置く', '{n}の名前をすべて正しい場所にドラッグ。'], ['読みを合わせる', '漢字が表示された地図に、ひらがなやローマ字の読みをドラッグ。ひっかけの読みもまざります。'], ['入力で答える（達人）', '都道府県ごとに名前と読みを自分で入力。']],
      list: '{n}都道府県の一覧と読み方（地方別）',
    },
    en: {
      title: 'Japan Prefectures Map Quiz: place all {n} prefectures',
      desc: 'Free Japan map quiz: drag the names of all {n} prefectures onto a blank map, or practise how to read them. Includes a list of prefectures by region with kanji and hiragana.',
      h1: 'Japan prefectures map quiz',
      text: ['Japan is divided into {n} prefectures, from Hokkaido in the north to Okinawa in the south. Can you put every one of them back on a blank map?', 'Play on a phone, tablet or computer. It is free and needs no sign-up. Good for planning a trip, learning Japanese or brushing up on geography.'],
      play: 'Play',
      modes: [['Quick quiz', 'Tap the prefecture you are asked for. {q} questions, and you see at once if you are right.'], ['Place the names (starter)', 'Some names are already on the map. Place the rest: a good first game.'], ['Place the names', 'Drag all {n} names to the right place, in kanji or in English.'], ['Match the readings', 'The map shows the kanji. Drag the hiragana or romaji onto each prefecture, and watch out for trick readings.'], ['Type the answers (expert)', 'Type the name and the reading of each prefecture yourself.']],
      list: 'All {n} prefectures of Japan by region',
    },
    // the names in the list: [text, language] each; the first is the main one
    item: { zh: a => [[a.name, 'ja'], [a.kana, 'ja']], ja: a => [[a.name, 'ja'], [a.kana, 'ja']], en: a => [[a.romaji, 'en'], [`${a.name} ${a.kana}`, 'ja']] },
  },

  world: {
    zh: {
      title: '世界地圖測驗：{n} 個國家與地區在哪裡？',
      desc: '免費的世界地圖遊戲：把國家與地區的名稱拖回空白地圖。可選入門、亞洲、歐洲、非洲、美洲或達人。附各大洲國家與地區中英文對照，不用註冊。',
      h1: '世界地圖測驗：國家與地區',
      text: ['看新聞常聽到的國家，你能在地圖上指出來嗎？把名稱拖回空白的世界地圖，從熟悉的地方開始，再慢慢挑戰沒那麼熟的。', '手機、平板和電腦都能玩，免費，不用註冊。地圖可以放大，小國家也放得到。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個國家或地區，在地圖上點出來。共 {q} 題，馬上知道對錯，第一次玩也很輕鬆。'], ['入門', '{basic} 個主要的國家與地區，適合第一次玩。'], ['各大洲', '亞洲・大洋洲、歐洲、非洲、美洲，一次只練一區。'], ['達人', '一次挑戰全世界 {expert} 個國家與地區。']],
      list: '題目裡的 {n} 個國家與地區（中英對照）',
    },
    hk: {
      title: '世界地圖遊戲：認識 {n} 個國家與地區的位置',
      desc: '免費世界地圖遊戲：將國家同地區嘅名稱拖返上空白地圖。可以揀入門、亞洲、歐洲、非洲、美洲或者達人。用香港譯名，附中英文列表，唔使登記。',
      h1: '世界地圖遊戲：國家與地區',
      text: ['意大利個形狀似隻靴，人人都識。咁肯尼亞、哈薩克斯坦同厄瓜多爾呢？將名稱拖返上空白嘅世界地圖，睇下你識幾多個。', '手機、平板同電腦都玩得，免費，唔使登記。地圖可以放大，細細個嘅國家都放得到。地名用香港慣用嘅譯名。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個國家或者地區，喺地圖上撳返出嚟。一共 {q} 題，即刻知啱定錯，第一次玩都好易上手。'], ['入門', '{basic} 個主要嘅國家同地區，第一次玩最啱。'], ['各大洲', '亞洲・大洋洲、歐洲、非洲、美洲，逐區逐區練。'], ['達人', '一次過挑戰全世界 {expert} 個國家同地區。']],
      list: '遊戲中的 {n} 個國家與地區列表（中英對照）',
    },
    ja: {
      title: '世界地図クイズ：{n}の国と地域はどこ？',
      desc: '無料の世界地図クイズ。国と地域の名前を白地図にドラッグして覚えられます。入門、アジア、ヨーロッパ、アフリカ、南北アメリカ、達人から選択。英語名つき一覧、登録不要。',
      h1: '世界地図クイズ（国と地域）',
      text: ['ニュースでよく聞く国、地図のどこにあるか分かりますか？名前を世界の白地図にドラッグして戻しましょう。', 'スマホ、タブレット、パソコンですぐに遊べます。無料、登録不要。地図は拡大できるので、小さな国も置けます。'],
      play: 'あそぶ',
      modes: [['一問一答', '聞かれた国や地域を地図でタップ。全{q}問、すぐに答えがわかるので、はじめてでも気軽に遊べます。'], ['入門', '主な{basic}の国と地域。はじめての人におすすめ。'], ['大陸別', 'アジア・オセアニア、ヨーロッパ、アフリカ、南北アメリカから、ひとつずつ練習。'], ['達人', '世界の{expert}の国と地域に一度に挑戦。']],
      list: '出題される{n}の国と地域（英語名つき）',
    },
    en: {
      title: 'World Map Quiz: find {n} countries and regions',
      desc: 'Free world map quiz: drag the names of countries and regions onto a blank map. Pick a starter set, one continent or expert. No sign-up, works on phones.',
      h1: 'World map quiz: countries and regions',
      text: ['You hear these countries in the news, but can you find them on a blank map? Start with the ones you know and work your way up.', 'Play on a phone, tablet or computer. It is free and needs no sign-up. You can zoom in, so small countries are easy to hit too.'],
      play: 'Play',
      modes: [['Quick quiz', 'Tap the country or region you are asked for. {q} questions, and you see at once if you are right.'], ['Starter', '{basic} well-known countries and regions: a good first game.'], ['One continent', 'Asia and Oceania, Europe, Africa or the Americas, one at a time.'], ['Expert', '{expert} countries and regions around the world in one go.']],
      list: 'The {n} countries and regions in the quiz',
    },
    item: { zh: a => [[a.name, 'zh-Hant'], [a.en, 'en']], hk: a => [[a.hk || a.name, 'zh-Hant'], [a.en, 'en']], ja: a => [[a.ja, 'ja'], [a.en, 'en']], en: a => [[a.en, 'en']] },
  },

  taiwan: {
    zh: {
      title: '台灣縣市地圖測驗：{n} 個縣市在哪裡？',
      desc: '免費的台灣地圖遊戲：把 {n} 個縣市的名稱拖回空白地圖，包含澎湖、金門和馬祖。附各地區縣市一覽與英文名稱，不用註冊。',
      h1: '台灣 {n} 縣市地圖測驗',
      text: ['台灣有 {n} 個縣市：6 個直轄市、13 個縣、3 個市。嘉義縣和嘉義市、新竹縣和新竹市，你分得出來嗎？', '手機、平板和電腦都能玩，免費，不用註冊。金門和馬祖（連江縣）放在地圖左上角的框裡。'],
      play: '開始玩',
      modes: [['快問快答', '題目問景點、美食、節慶或歷史，例如「日月潭在哪個縣市？」，在地圖上點出來。每次 {q} 題，馬上知道對錯。'], ['放名稱', '把 {n} 個縣市的名稱拖到正確的位置，可以選中文或英文。']],
      list: '台灣 {n} 縣市一覽（中英對照）',
    },
    hk: {
      title: '台灣地圖遊戲：{n} 個縣市的位置',
      desc: '免費台灣地圖遊戲：將 {n} 個縣市放返上空白地圖，連埋澎湖、金門同馬祖。附各地區縣市中英文列表，唔使登記，手機即刻玩得。',
      h1: '台灣地圖遊戲：{n} 個縣市',
      text: ['台北、台中、高雄你可能去過，但係苗栗、雲林同嘉義喺邊？台灣有 {n} 個縣市：6 個直轄市、13 個縣同 3 個市，睇下你放唔放得晒。', '手機、平板同電腦都玩得，免費，唔使登記。計劃緊去台灣環島嘅話，玩一局就知道沿途會經過邊度。金門同馬祖（連江縣）喺左上角個框入面。'],
      play: '開始玩',
      modes: [['快問快答', '題目問景點、美食、節慶或者歷史，例如「日月潭喺邊個縣市？」，喺地圖上撳返出嚟。每次 {q} 題，即刻知啱定錯。'], ['放名稱', '將 {n} 個縣市嘅名稱拖去啱嘅位置，可以揀中文或者英文。']],
      list: '台灣 {n} 個縣市列表（中英對照）',
    },
    ja: {
      title: '台湾地図クイズ：{n}の県と市はどこ？',
      desc: '無料の台湾地図クイズ。{n}の県・市の名前を白地図にドラッグして覚えられます。澎湖、金門、馬祖も。地方別の一覧と英語名つき、登録不要。',
      h1: '台湾地図クイズ（{n}県市）',
      text: ['台湾には6つの直轄市、13の県、3つの市、あわせて{n}の県市があります。台北や高雄のほかに、いくつ場所が分かりますか？', 'スマホ、タブレット、パソコンですぐに遊べます。無料、登録不要。台湾旅行の前の予習にもどうぞ。'],
      play: 'あそぶ',
      modes: [['一問一答', '「日月潭はどの県・市？」のような、名所やグルメ、祭り、歴史の問題に地図をタップして答えます。1回{q}問、すぐに答えがわかります。'], ['名前を置く', '{n}の県・市の名前を正しい場所にドラッグ。中国語か英語を選べます。']],
      list: '台湾の{n}県市の一覧（英語名つき）',
    },
    en: {
      title: 'Taiwan Map Quiz: place all {n} counties and cities',
      desc: 'Free Taiwan map quiz: drag the names of all {n} counties and cities onto a blank map, including Penghu, Kinmen and Matsu. With a list by region in English and Chinese.',
      h1: 'Taiwan map quiz: counties and cities',
      text: ['Taiwan has {n} counties and cities: 6 special municipalities, 13 counties and 3 cities. Beyond Taipei and Kaohsiung, how many can you place?', 'Play on a phone, tablet or computer. It is free and needs no sign-up. Good for planning a trip or learning the names in Chinese.'],
      play: 'Play',
      modes: [['Quick quiz', 'Questions about sights, food, festivals and history, such as "Where is Sun Moon Lake?": tap the right county or city. {q} questions a game, and you see at once if you are right.'], ['Place the names', 'Drag all {n} names to the right place, in Chinese or in English.']],
      list: 'All {n} counties and cities of Taiwan by region',
    },
    item: { zh: a => [[a.name, 'zh-Hant'], [a.en, 'en']], ja: a => [[a.name, 'zh-Hant'], [a.en, 'en']], en: a => [[a.en, 'en'], [a.name, 'zh-Hant']] },
  },

  taipei: {
    zh: {
      title: '台北捷運站名測驗：{s} 站在哪裡？',
      desc: '免費的台北捷運遊戲：把站名拖回地圖上的車站。可以選一條線，或挑戰全部 {s} 站。附 {l} 條路線的車站一覽與英文站名，不用註冊。',
      h1: '台北捷運站名測驗',
      text: ['每天搭的捷運，你記得每一站的位置嗎？地圖上只有路線、河流和地標，站名要靠你放回去。', '收錄 {l} 條路線、{s} 個車站，包含環狀線；機場捷運、三鶯線和輕軌不在內。手機、平板和電腦都能玩，免費，不用註冊。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個捷運站，在地圖上點出來。共 {q} 題，馬上知道對錯，第一次玩也很輕鬆。'], ['選一條線', '從最熟的那條線開始，把站名拖到正確的車站。'], ['全部路線', '一次挑戰全部 {s} 站。站名可以選中文或英文。']],
      lines: '台北捷運各線車站一覽（中英對照）',
    },
    hk: {
      title: '台北捷運地圖遊戲：{s} 個車站的位置',
      desc: '免費台北捷運遊戲：將站名拖返去地圖上嘅車站。可以淨係玩一條線，或者挑戰全部 {s} 個站。附 {l} 條路線嘅車站中英文列表，唔使登記。',
      h1: '台北捷運地圖遊戲',
      text: ['去台北玩，邊個站落車去士林夜市、邊個站去台北 101？地圖上面只有路線、河流同地標，站名要由你放返上去。', '一共有 {l} 條路線、{s} 個車站，包括環狀線；機場捷運、三鶯線同輕軌唔計在內。手機、平板同電腦都玩得，免費，唔使登記。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個捷運站，喺地圖上撳返出嚟。一共 {q} 題，即刻知啱定錯，第一次玩都好易上手。'], ['揀一條線', '由最熟嗰條線開始，將站名拖去啱嘅車站。'], ['全部路線', '一次過挑戰全部 {s} 個站。站名可以揀中文或者英文。']],
      lines: '台北捷運各路線車站列表（中英對照）',
    },
    ja: {
      title: '台北メトロ（MRT）駅名クイズ：全{s}駅はどこ？',
      desc: '無料の台北メトロ駅名クイズ。駅名を地図上の駅にドラッグして覚えられます。1路線だけでも、全{s}駅でも。{l}路線の駅名一覧（英語名つき）、登録不要。',
      h1: '台北メトロ（MRT）駅名クイズ',
      text: ['台北メトロの駅、どこにあるか分かりますか？地図にあるのは路線と川とランドマークだけ。駅名を正しい場所に戻しましょう。', '環状線を含む{l}路線、{s}駅を収録（空港MRT、三鶯線、ライトレールは含みません）。スマホでもパソコンでも、無料、登録不要。台湾旅行の予習にもどうぞ。'],
      play: 'あそぶ',
      modes: [['一問一答', '聞かれた駅を地図でタップ。全{q}問、すぐに答えがわかるので、はじめてでも気軽に遊べます。'], ['路線を選ぶ', '1路線だけ選んで、駅名を正しい駅にドラッグ。'], ['全路線', '全{s}駅に一度に挑戦。駅名は中国語か英語を選べます。']],
      lines: '台北メトロの路線別駅名一覧（英語名つき）',
    },
    en: {
      title: 'Taipei Metro Quiz: can you place all {s} stations?',
      desc: 'Free Taipei Metro (MRT) quiz: drag station names onto the map. Play one line or all {s} stations. With a list of stations on {l} lines in English and Chinese.',
      h1: 'Taipei Metro station quiz',
      text: ['The map shows only the lines, the rivers and some landmarks. Can you put the station names back where they belong?', 'It covers {l} lines and {s} stations, including the Circular Line, but not the Airport MRT, the Sanying Line or light rail. Free, no sign-up, on phones, tablets and computers.'],
      play: 'Play',
      modes: [['Quick quiz', 'Tap the station you are asked for. {q} questions, and you see at once if you are right.'], ['One line', 'Start with the line you know best and drag each name to its station.'], ['All lines', 'All {s} stations in one go, with names in Chinese or in English.']],
      lines: 'Taipei Metro stations by line',
    },
    item: { zh: a => [[a.name, 'zh-Hant'], [a.en, 'en']], ja: a => [[a.name, 'zh-Hant'], [a.en, 'en']], en: a => [[a.en, 'en'], [a.name, 'zh-Hant']] },
  },

  hongkong: {
    zh: {
      title: '香港地圖測驗：{n} 區與 {s} 個港鐵站在哪裡？',
      desc: '免費的香港地圖遊戲：把 {n} 區的名稱放回空白地圖，或把站名拖到 {s} 個港鐵站。附 {n} 區與各線車站一覽、英文名稱，不用註冊。',
      h1: '香港 {n} 區與港鐵站測驗',
      text: ['香港分為 {n} 個區：港島 4 區、九龍 5 區、新界 9 區。除了地區，也可以挑戰港鐵 {l} 條綫的 {s} 個車站。', '手機、平板和電腦都能玩，免費，不用註冊。港鐵不包含輕鐵。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個區或一個港鐵站，在地圖上點出來。共 {q} 題，馬上知道對錯，第一次玩也很輕鬆。'], ['放名稱', '把 {n} 區的名稱拖到正確的位置。'], ['港鐵站', '選一條綫或全部 {s} 站，把站名拖到車站上。可以顯示太平山頂、廟街等地標當提示。']],
      list: '香港 {n} 區一覽（中英對照）', lines: '港鐵各綫車站一覽（中英對照）',
    },
    hk: {
      title: '香港地圖遊戲：{n} 區與 {s} 個港鐵站的位置',
      desc: '免費香港地圖遊戲：將 {n} 區放返上空白地圖，或者將站名拖去 {s} 個港鐵站。附 {n} 區同港鐵各綫車站中英文列表，唔使登記，手機即刻玩得。',
      h1: '香港地圖遊戲：{n} 區與港鐵站',
      text: ['日日搭港鐵，但係冇咗站名，你仲認唔認得邊個站係邊個？{l} 條綫、{s} 個車站，睇下你放啱幾多個。', '想簡單啲，可以先玩 {n} 區：港島 4 區、九龍 5 區、新界 9 區。手機、平板同電腦都玩得，免費，唔使登記。輕鐵唔計在內。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個區或者一個港鐵站，喺地圖上撳返出嚟。一共 {q} 題，即刻知啱定錯，第一次玩都好易上手。'], ['放名稱', '將 {n} 區嘅名稱拖去啱嘅位置。'], ['港鐵站', '揀一條綫或者全部 {s} 個站，將站名拖去車站上面。可以顯示太平山頂、廟街呢啲地標做提示。']],
      list: '香港 {n} 區列表（中英對照）', lines: '港鐵各綫車站列表（中英對照）',
    },
    ja: {
      title: '香港地図クイズ：{n}区とMTR {s}駅はどこ？',
      desc: '無料の香港地図クイズ。{n}区の名前を白地図に、またはMTR{s}駅の駅名を地図にドラッグして覚えられます。区と路線別の駅名一覧（英語名つき）、登録不要。',
      h1: '香港地図クイズ（{n}区とMTR）',
      text: ['香港は香港島4区、九龍5区、新界9区の、あわせて{n}区に分かれています。区のほかに、MTR {l}路線{s}駅のクイズもあります。', 'スマホ、タブレット、パソコンですぐに遊べます。無料、登録不要。香港旅行の予習にもどうぞ。ライトレールは含みません。'],
      play: 'あそぶ',
      modes: [['一問一答', '聞かれた区やMTRの駅を地図でタップ。全{q}問、すぐに答えがわかるので、はじめてでも気軽に遊べます。'], ['名前を置く', '{n}区の名前を正しい場所にドラッグ。'], ['MTRの駅', '1路線または全{s}駅を選んで、駅名を駅にドラッグ。ランドマークをヒントに表示できます。']],
      list: '香港{n}区の一覧（英語名つき）', lines: 'MTRの路線別駅名一覧（英語名つき）',
    },
    en: {
      title: 'Hong Kong Map Quiz: {n} districts and {s} MTR stations',
      desc: 'Free Hong Kong map quiz: place the {n} districts on a blank map, or drag names onto {s} MTR stations. With lists of districts and stations by line in English and Chinese.',
      h1: 'Hong Kong map quiz: districts and MTR stations',
      text: ['Hong Kong has {n} districts: 4 on Hong Kong Island, 5 in Kowloon and 9 in the New Territories. You can also try the {s} stations on {l} MTR lines.', 'Play on a phone, tablet or computer. It is free and needs no sign-up. Light Rail is not included.'],
      play: 'Play',
      modes: [['Quick quiz', 'Tap the district or MTR station you are asked for. {q} questions, and you see at once if you are right.'], ['Place the names', 'Drag the names of the {n} districts to the right place.'], ['MTR stations', 'Pick one line or all {s} stations and drag each name to its station. Landmarks such as The Peak can be shown as hints.']],
      list: 'The {n} districts of Hong Kong', lines: 'MTR stations by line',
    },
    item: { zh: a => [[a.name, 'zh-Hant'], [a.en, 'en']], ja: a => [[a.name, 'zh-Hant'], [a.en, 'en']], en: a => [[a.en, 'en'], [a.name, 'zh-Hant']] },
  },

  usa: {
    zh: {
      title: '美國地圖測驗：{basic} 州在哪裡？',
      desc: '免費的美國地圖遊戲：把 {basic} 州的名稱拖回空白地圖，達人可以再加上華盛頓特區和領地。附各地區州名中英文對照，不用註冊。',
      h1: '美國 {basic} 州地圖測驗',
      text: ['美國有 {basic} 個州，加州、德州和佛州很好找，中間那些方方正正的州呢？把名稱放回空白地圖，看看你認得幾個。', '手機、平板和電腦都能玩，免費，不用註冊。阿拉斯加、夏威夷和領地放在地圖下方的框裡。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個州，在地圖上點出來。共 {q} 題，馬上知道對錯，第一次玩也很輕鬆。'], ['放名稱（入門）', '已經放好一部分，只要完成剩下的，適合第一次玩。'], ['放名稱', '把 {basic} 州的名稱全部拖到正確的位置。'], ['達人', '再加上華盛頓特區和 5 個領地，一共 {expert} 個。']],
      list: '美國各州與領地一覽（中英對照）',
    },
    hk: {
      title: '美國地圖遊戲：{basic} 州的位置',
      desc: '免費美國地圖遊戲：將 {basic} 州嘅名稱拖返上空白地圖，達人仲有華盛頓特區同領地。用香港譯名，附各州中英文列表，唔使登記。',
      h1: '美國地圖遊戲：{basic} 州',
      text: ['加州同德州易認，但係俄勒岡州同俄克拉荷馬州你分唔分得清？將 {basic} 州放返上空白地圖，睇下你識幾多個。', '手機、平板同電腦都玩得，免費，唔使登記。阿拉斯加、夏威夷同領地喺地圖下面嘅框入面。州名用香港慣用嘅譯名。'],
      play: '開始玩',
      modes: [['快問快答', '題目問一個州，喺地圖上撳返出嚟。一共 {q} 題，即刻知啱定錯，第一次玩都好易上手。'], ['放名稱（入門）', '已經放好咗一部分，淨係要放埋剩低嗰啲，第一次玩最啱。'], ['放名稱', '{basic} 州嘅名稱全部由你拖去啱嘅位置。'], ['達人', '加埋華盛頓特區同 5 個領地，一共 {expert} 個。']],
      list: '美國各州與領地列表（中英對照）',
    },
    ja: {
      title: 'アメリカの州クイズ：{basic}州を白地図に置こう',
      desc: '無料のアメリカ地図クイズ。{basic}州の名前を白地図にドラッグして覚えられます。達人はワシントンD.C.と海外領土も。地域別の州名一覧（英語名つき）、登録不要。',
      h1: 'アメリカの州クイズ（{basic}州）',
      text: ['アメリカには{basic}の州があります。カリフォルニアやテキサスは分かっても、真ん中の四角い州はどうでしょう？', 'スマホ、タブレット、パソコンですぐに遊べます。無料、登録不要。アラスカ、ハワイ、海外領土は地図の下の枠の中にあります。'],
      play: 'あそぶ',
      modes: [['一問一答', '聞かれた州を地図でタップ。全{q}問、すぐに答えがわかるので、はじめてでも気軽に遊べます。'], ['名前を置く（入門）', '一部はもう置いてあります。残りを置くだけなので、はじめての人におすすめ。'], ['名前を置く', '{basic}州の名前をすべて正しい場所にドラッグ。'], ['達人', 'ワシントンD.C.と5つの海外領土を加えた、全{expert}か所。']],
      list: 'アメリカの州と領土の一覧（英語名つき）',
    },
    en: {
      title: 'US States Map Quiz: place all {basic} states',
      desc: 'Free US map quiz: drag the names of all {basic} states onto a blank map. Expert adds Washington, D.C. and the territories. With a list of states by region.',
      h1: 'US states map quiz',
      text: ['California, Texas and Florida are easy. How about the square ones in the middle? Put all {basic} states back on a blank map.', 'Play on a phone, tablet or computer. It is free and needs no sign-up. Alaska, Hawaii and the territories are in boxes at the bottom of the map.'],
      play: 'Play',
      modes: [['Quick quiz', 'Tap the state you are asked for. {q} questions, and you see at once if you are right.'], ['Place the names (starter)', 'Some names are already on the map. Place the rest: a good first game.'], ['Place the names', 'Drag all {basic} state names to the right place.'], ['Expert', 'Add Washington, D.C. and 5 territories, {expert} places in all.']],
      list: 'US states and territories by region',
    },
    item: { zh: a => [[a.name, 'zh-Hant'], [a.en, 'en']], hk: a => [[a.hk || a.name, 'zh-Hant'], [a.en, 'en']], ja: a => [[a.ja, 'ja'], [a.en, 'en']], en: a => [[a.en, 'en']] },
  },
};
