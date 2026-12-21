# Chase 3D — 立體西洋棋

免安裝的 3D 網頁西洋棋遊戲，可與 AI 對弈，具備各棋子專屬的吃子破壞動畫與即時合成的背景音樂、特效音效。

**線上遊玩**：<https://edye.github.io/chase/>

## 特色

- **皇宮花園場景**：陽光草坪、大理石露台、遠方皇宮柱廊與圓頂、飄動旗幟、兩座噴泉、柏樹、玫瑰花叢與緩緩飄落的花瓣。
- **人型立體棋子角色**：以 Three.js（WebGL2）即時生成 6 種具象角色（國王、皇后、主教、騎兵駿馬騎士、重裝城防塔衛、持盾長槍士兵），各自朝向敵陣，支援 `OrbitControls` 拖曳旋轉與縮放視角。
- **專屬吃子破壞動畫**：每種棋子吃子時都有不同的攻擊軌跡、碎片飛散物理、衝擊波、光束或能量環與鏡頭震動。
- **Web Worker AI**：將迭代加深 Negamax、Alpha-Beta 剪枝、靜止搜尋（Quiescence Search）、置換表（Transposition Table）與殘局王位評估放在獨立執行緒，提供「入門」、「進階」、「大師」、「宗師」4 段難度，不卡住 3D 畫面。
- **即時合成音效與背景音樂**：使用 Web Audio API 產生豎琴與墊音背景音樂，以及移動、吃子破壞、將軍與勝負音效，無需外部音檔。
- **繁體中文介面**：支援執白／執黑切換、翻轉視角、悔棋、升變選單、音量與音樂／音效獨立開關、戰利品與棋譜紀錄。
- **覆盤檢討**：對局結束後（或隨時點上方「◎ 覆盤」）可在 Web Worker 中逐手分析，顯示準確率、最佳／不精確／失誤／大錯統計、SVG 優勢曲線、關鍵進步建議，並支援同步切換 3D 棋盤逐步檢視與一鍵跳至最大失誤。

## 吃子特效一覽

| 棋子 | 動作與破壞效果 |
| --- | --- |
| 兵（Pawn） | 後撤蓄力後前撲刺擊，射出破盾長槍光束與定向碎裂 |
| 騎士（Knight） | 戰馬躍立起跳、高拋物線騎槍俯衝重踏，激起塵土衝擊波 |
| 主教（Bishop） | 浮空詠唱降下雙道交叉聖光、旋轉符文環與上升光粒 |
| 城堡（Rook） | 後退蓄力衝撞並揮下重戰鎚，震出放射狀裂地紋路 |
| 皇后（Queen） | 升空旋轉劍舞、八道星輝刃向內收束並接大範圍能量斬 |
| 國王（King） | 莊嚴逼近後揮出王者巨劍金色弧形斬擊與雙層衝擊波 |

## 本機開發

需求：Node.js 22+（或相容版本）與 npm。

```bash
npm install
npm run dev
```

啟動後開啟終端機顯示的網址（預設為 `http://localhost:5173`），點擊棋盤任意位置即可開始對弈並啟用音訊。

### 建置與預覽

```bash
npm run build
npm run preview
```

正式建置輸出位於 `dist/`（未壓縮約 629 KB，gzip 約 168 KB）。

## 技術架構

- **Vite + TypeScript**
- **Three.js**（WebGL2 渲染、`OrbitControls`）
- **chess.js**（完整西洋棋規則驗證、將軍／將殺／和局、過路兵與升變）
- **Web Worker**（AI 搜尋執行緒）
- **Web Audio API**（程序化背景音樂與音效）

## 專案結構

```text
src/
  main.ts                 DOM／Three.js／Worker／音效薄轉接層
  types.ts                共用基礎型別
  style.css               玻璃擬態介面樣式
  ai/engine.ts            純邏輯搜尋引擎（Iterative Deepening + Alpha-Beta + QSearch + TT）
  ai/worker.ts            Web Worker 訊息轉發
  audio/soundEngine.ts    Web Audio 背景音樂與音效合成
  chess/boardLayout.ts    棋盤格座標、Y 軸高度堆疊與朝向單一來源
  chess/pieceProfile.ts   6 種棋子名稱、符號、技能動畫與音效規格
  chess/chessMatch.ts     純對局狀態機（選子、合法步、過路兵、升變、悔棋、AI 競態防護）
  scene/pieces.ts         6 種人型立體棋子幾何建模
  scene/palaceGarden.ts   皇宮花園場景與動態旗幟／噴泉／花瓣
  scene/captureFx.ts      碎片物理、衝擊波、光束與震動特效
  scene/chessScene.ts     Three.js 場景、燈光、互動與技能演出
```

## 自動部署

專案透過 [.github/workflows/deploy.yml](.github/workflows/deploy.yml) 在每次推送到 `main` 分支時自動建置並部署至 GitHub Pages。

## 授權

本專案採用 [LICENSE](LICENSE) 授權條款。
