# 風雪燈城 · Lantern Bastion

[直接玩 GitHub Pages 版](https://tobychito92.github.io/lantern-bastion/)

繁體中文 3D 塔防。雪山燈城、鏡湖棧橋、紅梅古關合共 19 波。

## 雪夜燈火更新
- 選關改用三張新繪戰場插畫；HUD、圖鑑、建塔同結算統一成墨藍和暖金，以無框文字、圖示和圓角主按鈕為主。
- 選關後先開即時 3D 戰場預覽，可以睇路線、築台同首波情報。部署前唔倒數、唔出怪。
- 部署後首波有 14 秒，往後清完一波有 9 秒補塔或升級。2× 只加快戰鬥；暫停、開圖鑑、開選關或者離開分頁都唔扣準備時間。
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
