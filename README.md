# 風雪燈城 · Lantern Bastion

[直接玩 GitHub Pages 版](https://tobychito92.github.io/lantern-bastion/)

繁體中文 3D 塔防。雪山燈城、鏡湖棧橋、紅梅古關合共 19 波。

## 雪夜燈火更新
- 選關改用三張新繪戰場插畫；HUD、圖鑑、建塔同結算統一成墨藍和暖金，以無框文字、圖示和圓角主按鈕為主。
- 選關後先開即時 3D 戰場預覽，可以睇路線、築台同首波情報。部署前唔倒數、唔出怪。
- 部署後首波有 14 秒，往後清完一波有 9 秒補塔或升級。2×／3× 只加快戰鬥；暫停、開圖鑑、開選關或者離開分頁都唔扣準備時間。
- 手機或較慢裝置可以開「低特效」。減少動態效果嘅裝置設定亦會關閉預覽鏡頭掃動。

![新介面選關實拍](docs/previews/lantern-menu.jpg)
![紅梅古關即時 3D 預覽實拍](docs/previews/plum-pass-3d.jpg)

## 本機執行
以 `python3 -m http.server 8000` 提供目錄，再開 `http://localhost:8000`；唔好用 file:// 雙擊 HTML。需要支援 WebGL 2 嘅瀏覽器。

開發及驗收（Node 22.18+）：
```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

`src/` 保存 TypeScript 原始碼，`ui.css` 保存介面，`assets/ui/` 保存 ImageGen 選關插畫，`dist/bundle.js` 係 Pages 使用嘅建置產物。Playwright 會經 HTTP 打開遊戲、驗證自動波次同手機觸控。

原版從 Pillowfort 匯出；GitHub Pages 保留原裝 3D 模型、貼圖、音效同關卡，Three.js 本地提供，唔需要 Google 登入。進度存在當前瀏覽器，唔會同 Pillowfort 版同步。依賴授權見 `LICENSES.txt`、`assets/fonts/OFL.txt` 及 `vendor/three/LICENSE`。

## 十關戰役
- 新增翠竹古道、赤爐礦關、懸雲道觀、鹽澤水寨、幽淵古陵、赤燈皇城、雷霆天門。七個全新即時 3D 場景、67 個新築台、42 個新波次；合計 10 關、61 波。
- 震山砲（延時爆破）、青瘴罈（持續毒傷、減療）、曜陽鏡（遠程光束）、御風幡（擊退、對空）、鎮魂符台（揭隱、封咒）。共 10 款塔，每座 3 階。
- 新敵軍：燼甲先鋒、鑽地影猊、回生藥師、飛翎翼民、裂晶甲蟲、踏陣鼓手。舊敵人同既有關卡保留。
- 新關每關尾段有具名首領。鐵陣可破甲、召群可封咒、奔雷可控場；招式有預警，同護盾後集火窗口。地圖同圖鑑可預覽，波次按原設計自動推進。

新場景與模型為專案 Three.js 原創資產，重用既有 Pillowfort 匯出貼圖庫；新選關概念插畫由 ImageGen 生成，實際遊戲場景唔係平面插畫。瀏覽器通關測試用合法軍餉／自動波次，使用 `npm run test:campaign` 執行。實體手機效能另外驗證。

### 繁中／English
主畫面、3D 預覽、戰鬥和圖鑑都可以按語言掣。不需重新整理，唔會重置軍餉、關卡或塔。遊戲會記住上次選擇。English covers all stages, towers, enemies, wave briefs, boss warnings and results.

### CrazyGames Basic Launch
`npm run build` then `python3 scripts/package-crazygames.py` produces an English-default, bilingual, ad-free and SDK-free ZIP with a root entry point. GitHub Pages keeps Traditional Chinese as its default. See [Basic Implementation](https://docs.crazygames.com/requirements/intro/) for the two launch phases.

### 指揮台、塔專精同評級

- 提前迎戰會按剩餘準備秒數給額外軍餉（每秒 1.5 金向下取整，最多 21）。自動開戰唔會領取獎勵。
- 烽火令所有攻擊塔攻速 +35%，維持 6 秒，冷卻 34 個戰鬥秒；同鳴鐘唔疊加。額外鳴鐘塔每座遞增 20 金、上限 60 金，差價不計拆賣退款。
- 塔選單顯示基礎單體 DPS、攻速、實際累計傷害。優先目標有最前、最高血、最快同破盾；本身會同時打圈內所有敵人嘅塔唔需要揀目標，冰封專精就可以揀定身優先。
- 全部十款塔到 Lv.3 都有兩款永久二選一專精。雙路預告以移動光點指路；低特效／減少動態時保留靜態指引。
- 戰役滿血三星，剩餘城門血量不少於六成兩星，其餘勝利一星。每關最高星級儲喺裝置，不會改寫舊有通關標記。無盡風雪獨立記錄波數。
