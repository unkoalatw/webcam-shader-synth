# 跨維度桌面合成器 (Webcam Shader Synth) — 專案交接文檔

## 1. 專案總覽
將書桌轉化為實體模組化合成器（Modular Synthesizer）的純網頁應用。透過視訊鏡頭（或免鏡頭虛擬沙盒）偵測桌上物品的邊緣輪廓、位置與旋轉角度，即時合成爵士四重奏風格的環境音樂，並在畫面上疊加 WebGL2 邊緣著色器與 AR 聲波耦合電纜。

- **GitHub Repository**: `unkoalatw/webcam-shader-synth`
- **技術棧**: 純原生 HTML5 / CSS3 / JavaScript (ES6+)、WebGL2 (GLSL 300 es)、Web Audio API、Canvas 2D（零外部依賴、免打包工具，可直接開啟 `index.html` 執行）。

---

## 2. 檔案結構與模組職責

| 檔案路徑 | 模組名稱 | 核心職責 |
| :--- | :--- | :--- |
| `index.html` | 主頁面與機櫃 UI | 雙層畫布（`#gl-canvas` + `#ar-canvas`）、雙側控制機櫃、即時示波器、啟動模式選擇彈窗 |
| `css/style.css` | 工業風合成器樣式 | 深色賽博龐克／模組化機櫃排版、控制滑桿與按鈕狀態樣式 |
| `js/shader.js` | `ShaderRenderer` | WebGL2 GPU 即時 3×3 Sobel 邊緣偵測、切線光譜色、黑白版畫與音訊低／高頻共振視覺 |
| `js/vision.js` | `VisionEngine` | 160×120 高速電腦視覺處理、空桌面背景差分校正、BFS 連通元件、二階影像矩（計算旋轉角 θ 與長寬比）及虛擬道具管理 |
| `js/synth.js` | `ModularSynthEngine` | 爵士延伸和弦進行（ii9-V13-Imaj9）、Swing 三連音搖擺律動、Upright Bass / Fender Rhodes / Vibraphone / Brush 合成器、捲積殘響與 `.webm` 錄音匯出 |
| `js/app.js` | 主控制迴圈 | 串接攝影機、視覺追蹤、音訊同步、滑鼠拖曳／滾輪旋轉互動與 AR 電纜粒子渲染 |

---

## 3. 物理與音樂映射規則

- **物品形狀自動分類**：
  - 圓形（馬克杯）→ `BASS`（木貝斯 Walking Bass）
  - 細長（文具筆）→ `ARP`（Fender Rhodes 電鋼琴即興）
  - 方形（色紙）→ `PAD`（溫暖 Tremolo 電鋼琴和弦鋪底）
  - 小型（稜鏡／硬幣）→ `FM`（爵士銅鈸刷音與鐵琴點綴）
- **空間座標**：X 軸決定音高（強制對齊當前爵士和弦延伸音）、Y 軸決定濾波器明亮度、物體面積決定音量。
- **旋轉角度 (θ)**：轉動桌上的筆（或對虛擬物件滾動滑鼠滾輪）可即時調變音色泛音與顫音速度。
- **物品距離**：兩物品靠近時自動接通發光聲波電纜，並觸發鐵琴（Vibraphone）共鳴音。

---

## 4. 操作與部署指南
1. **本地執行**：直接用現代瀏覽器（Chrome / Edge）開啟 `index.html` 即可。若使用真實視訊鏡頭，建議透過 `localhost` 或 HTTPS 伺服（如 `npx serve .`）以確保瀏覽器允許 `getUserMedia` 權限。
2. **空桌面校正**：開啟鏡頭後，先清空桌面並按下空白鍵（`Space`）或點擊頂部 `CALIBRATE DESK`，可大幅降低桌面木紋與光影雜訊。
3. **錄音匯出**：點擊頂部 `REC PERFORMANCE` 開始錄製，再次點擊即自動下載 `.webm` 音檔。
