# Third-party data used by Chizu

## Japan prefecture boundaries (japan.json, thumbs.json)
Source: Geospatial Information Authority of Japan (GSI), Global Map Japan (地球地図日本).
Processed through the jpn-atlas package, which is distributed under the following license:

BSD 3-Clause License

Copyright (c) 2018, Dan Henri
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the copyright holder nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## Hong Kong district boundaries (hongkong.json, thumbs.json)
Source: HKMap by Paul Chu (https://github.com/Paulkit/HKMap), simplified and reprojected.
The outline of the Penny's Bay reclamation was added by hand.
Four borders follow the official data below: Eastern / Wan Chai at Victoria Park and Tin Hau, Islands / Tsuen Wan on that reclamation,
Kowloon City / Yau Tsim Mong, and Kwai Tsing / Tsuen Wan.

MIT License

Copyright (c) 2018 Paul Chu

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Hong Kong official district boundary (hongkong.json, four borders)
Source: Home Affairs Department, District boundary, published on DATA.GOV.HK
(https://data.gov.hk/en-data/dataset/hk-had-json1-hong-kong-administrative-boundaries), file of 2026-09-11, downloaded on 2026-12-25;
simplified and reprojected. The Government of the Hong Kong Special Administrative Region owns the intellectual property rights in this data.
Used under the DATA.GOV.HK terms and conditions (https://data.gov.hk/en/terms-and-conditions), which allow free commercial use with attribution.

## MTR station locations (hongkong.json)
Coordinates: Lands Department, GeoCommunity Database (iGeoCom), published on DATA.GOV.HK.
Station names and line order were compiled for this game. The landmark pictures were drawn for this game.

## Taiwan municipality and county boundaries (taiwan.json, thumbs.json)
Source: Ministry of the Interior, National Land Surveying and Mapping Center (內政部國土測繪中心),
直轄市、縣市界線(TWD97經緯度), dataset 7442 on data.gov.tw (https://data.gov.tw/dataset/7442), version 1140318.
Licensed under the Open Government Data License, version 1.0 (政府資料開放授權條款－第1版,
https://data.gov.tw/license). Simplified and reprojected; Kinmen and Matsu are moved into
boxes at the top left, and Wuqiu, Dongsha, Taiping and other far islands are left out.

## Taipei Metro stations and district boundaries (taipei.json, thumbs.json)
Station positions: Taipei Rapid Transit Corporation (臺北大眾捷運股份有限公司), 臺北捷運車站出入口座標, dataset 128428 on
data.gov.tw (https://data.gov.tw/dataset/128428), downloaded on 2026-12-16; each station is the middle of its exits.
District boundaries: Ministry of the Interior, National Land Surveying and Mapping Center (內政部國土測繪中心),
鄉鎮市區界線(TWD97經緯度), dataset 7441 on data.gov.tw (https://data.gov.tw/dataset/7441), version 1140318,
simplified and reprojected; Taoyuan and Yilan are cut off at the edge.
Landmark positions: Tourism Administration, Ministry of Transportation and Communications (交通部觀光署), 景點 - 觀光資訊資料庫,
dataset 7777 on data.gov.tw (https://data.gov.tw/dataset/7777), downloaded on 2026-12-16. The landmark pictures were drawn for this game.
Rivers: Hydraulic Engineering Office, Public Works Department, Taipei City Government (臺北市政府工務局水利工程處), 臺北市河流, dataset 143899
on data.gov.tw (https://data.gov.tw/dataset/143899), and National Land Surveying and Mapping Center, Ministry of the Interior,
107年第2期經建版地形圖數值資料檔 1:100,000 (https://maps.nlsc.gov.tw/pro/download.jsp), both downloaded on 2026-12-16; merged and simplified.
All are licensed under the Open Government Data License, version 1.0 (政府資料開放授權條款－第1版, https://data.gov.tw/license).
Line order and English station names were compiled for this game. Chizu is not affiliated with Taipei Metro.

## World country boundaries (world.json)
Source: Natural Earth (https://www.naturalearthdata.com/), 1:50m Admin 0 - Countries, version 5.1.1.
Natural Earth is in the public domain; no permission is needed. Simplified and reprojected
(Web Mercator, cut at 57°S and 78°N); Antarctica is left out, and Somaliland and Northern Cyprus
are drawn as part of Somalia and Cyprus. Country names in the game were written for Chizu.

## USA state and territory boundaries (usa.json, thumbs.json)
Source: U.S. Census Bureau, 2024 Cartographic Boundary Files, states, 1:5,000,000
(https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html).
A work of the U.S. government, in the public domain. Simplified and reprojected; Alaska, Hawaii and the
territories are moved into boxes, and far, mostly uninhabited islands are left out. Place names in the
game were written for Chizu. Chizu is not endorsed or certified by the Census Bureau.

## Cover art and map illustrations (tools/cover-bg.jpg, tools/art/, og-image.jpg, og/, img/)
The background and the illustrations were generated with Google Gemini (AI image generation) for Chizu.
Under the Google Terms of Service, Google does not claim ownership of generated content; the
Generative AI Prohibited Use Policy applies. They are marked here as AI-generated, not drawn by hand.
The logo, titles and map outlines on top of the link previews are drawn by tools/og.html.

## Font (fonts/)
M PLUS Rounded 1c by The M+ FONTS Project Authors (https://github.com/coz-m/MPLUS_FONTS).
The woff2 files are the unmodified subsets served by Google Fonts, hosted here so that
players do not connect to Google. Licensed under the SIL Open Font License, Version 1.1;
the full license text is in `fonts/OFL.txt`.
