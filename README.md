# 風雪燈城 · Lantern Bastion

繁體中文 3D 塔防。雪山燈城、鏡湖棧橋、紅梅古關合共 19 波。點擊築台建塔，準備好再開始波次。手機或較慢嘅裝置可用右上角低特效。

## 本機執行
在目錄用 `python3 -m http.server 8000`，再開 `http://localhost:8000`。請經 HTTP 開啟，唔好用 file:// 雙擊 HTML。需要支援 WebGL 2 嘅瀏覽器。

呢個係 Pillowfort 匯出版本。GitHub Pages 版保留原裝 3D 模型、貼圖、音效同關卡，並將 Three.js 依賴放入本庫；唔需要 Pillowfort 或 Google 登入。關卡紀錄存在本機瀏覽器，唔會同 Pillowfort 版同步。各依賴授權見 `LICENSES.txt`、`assets/fonts/OFL.txt` 同 `vendor/three/LICENSE`。
