# 回廊七日 · Sevenfold Corridor

[線上遊玩](https://sevenfold.yfindstudio.com/) · [媒體資料 / Game Press Kit](https://press.yfindstudio.com/SevenfoldCorridor/)

海邊老旅館「潮見莊」最後一夜的測繪探索遊戲。沿庭院繞行，走進同一張平面圖的不同年代，把遺留的物件帶回它等待的那一天。

## 開啟

直接雙擊 `SevenfoldCorridor.html`，用 Chrome、Edge、Firefox 或 Safari 開啟。圖片、字型與音訊全部內嵌，可斷網遊玩。Windows 試玩包使用同一份遊戲檔。這個儲存庫提供瀏覽器版。

若要本機預覽網站：

```powershell
npm ci
npm run build
node scripts/preview.mjs
```

開啟 `http://127.0.0.1:4179`。初次開啟預設英文，可切換繁中。

## 東廊的紅傘

一九八九年的候船間裡，茶還沒涼。十年後，同一把紅傘多了塊補丁。誰用過它？

這段故事藏在第一幕。進候船間看看茶几，靠近物件按 E，手機可點右下角的動作。想回頭查看線索，就翻開手帳。照原路歸還銅鑰也能通關。

[繁中遊玩](https://sevenfold.yfindstudio.com/?lang=zh) · [Play in English](https://sevenfold.yfindstudio.com/?lang=en)

## 遊戲內容

1. **中庭古井**：1999／1989 兩個年代；在二〇四號房取銅鑰，帶回東門。
2. **三世迴廊**：1999／1989／1979 三個夏天；跨年代取得發條鑰與祭典木札。
3. **雨與鐘聲**：西井改變年份、東鐘改變天氣；四種組合解開館長櫃子。
4. **海風長廊**：逐次走回 1949 年創館清晨；讀齊五個年代的便箋，帶名牌到露臺。

5. **井與鐘的客房**：井與鐘的繞行順序開啟不同客房，帶齊母親與孩子的兩封信回到起始紙頁。

**測繪補頁 · 東廊的排水閘**　完成第一幕後，從「圖框」開啟「測繪目錄」。在新舊兩張圖之間搬運零件，修復排水閘與告示架。回到新圖，可走過先前被水和倒架堵住的木廊。拆下零件即可重做。原五幕仍循原順序前進。

按住 Tab 看上一張年代紙頁；手機點「疊影」。圖框可展開，點地步跡沿實際可通行走廊規劃。收音機、雨鞋、風鈴與窗簾可走近輕觸。

包含教學、三層提示、閱讀手帳、物件清單、章節重訪、重走確認、本機自動存檔與可停留的結局。沒有倒數催促；閱讀面板開啟或分頁失焦時暫停。

方向鍵／WASD 移動，E 或空白鍵互動，R 重走本幕，M 靜音。也可點按地板走路；手機提供方向按鈕與縮放。角色是朱紅色測繪員，朱紅紙條可閱讀，門上的 × 表示當前年代關閉。

## 音效與美術

保留建築描圖紙、墨線、木地板、榻榻米與朱印的風格；各年代有不同紙色、雨景與燈籠。使用 Poly Haven 的 CC0 材質、BigSoundBank 的 CC0 海浪／雨聲／掛鐘／翻紙實錄，以及 Scott Buckley 的 CC BY 4.0 配樂 **Childhood**。完整來源見 `ASSETS.md` 與 `THIRD_PARTY_NOTICES.txt`。配樂可獨立關閉。讀信時角色停下，鋼琴和旅館的環境聲會繼續。在選單暫停或切到其他分頁時，聲音也會暫停。

`src/audio/mix.ts` 設定鋼琴、海浪、雨與時鐘在廊內外的音量。汲水、倒茶、翻頁與風鈴等近處聲響會讓環境聲短暫降低。木地板與榻榻米的腳步不改變配樂音量。所有音檔隨遊戲離線提供。

## 儲存與隱私

只使用此瀏覽器的 localStorage，沒有帳號、同步、分析追蹤或對外傳送資料。清除瀏覽器資料、改用另一台裝置或從本機檔換到正式網站，進度不會自動移轉。匯入的舊進度會經 Zod 與幾何／關卡驗證；不合法資料回到安全入口。這不是付費授權系統。

## 部署 Cloudflare Pages

1. 建立本專案自己的 GitHub repository，提交本專案來源與必要素材。
2. 在 Cloudflare Pages 連接該 repository。
3. Build command：`npm run build`；Output directory：`dist`；Root directory 留空（本專案是 repo 根目錄時）。
4. 部署後測試主網址、手機、語言切換、存檔與音訊；保留 `THIRD_PARTY_NOTICES.txt` 及 `licenses/`。
5. 若拍遊戲影片，描述欄保留 Scott Buckley 配樂署名與 CC BY 4.0 連結。

現有公開版使用下方的 Cloudflare Workers 設定。 [線上遊玩](https://sevenfold.yfindstudio.com/)

## 維護與驗證

```powershell
npm run typecheck
npm run test
npm run build
node scripts/verify_all.mjs
```

程式入口為 `src/SevenfoldCorridor.ts`。可玩內容包含五幅主線與東廊補頁；`MASTER_SPEC.md` 保留早期設計，現行操作以本頁與遊戲內說明為準。初次遊玩時長仍待真人測試。

完整程式結構見 `AGENTS.md`。目前不在原八款產品的 Graphify 註冊清單中。

出品：又尋數位工作室 YFind Digital Studio。

## GitHub 與部署

完整專案：https://github.com/youxunzhangjim-netizen/SevenfoldCorridor。安裝 `npm ci` 後執行 `node scripts/verify_all.mjs`（瀏覽器測試先執行 `npx playwright install chromium`）。Cloudflare 靜態部署的建置指令為 `npm run build`，輸出目錄為 `dist`。公開 GitHub 原始碼不會自動建立遊戲網址。

素材授權與來源保留在專案的素材清單及授權文件；公開原始碼本身不代表授予第三方素材額外權利。


## Cloudflare Workers deployment — 2026-12-05

This repository now includes `wrangler.jsonc` for the existing **sevenfold-corridor** Worker. It builds and serves only `dist/` and enables the public workers.dev URL. Local folder nesting under Games does not change the repository root.

- Repository branch: `main`; root directory: `/`.
- Workers build command: leave empty; the Wrangler custom build runs `npm run build`. An existing `npm run build` setting is also safe, but runs the build twice.
- Deploy command: `npx wrangler@4.169.1 deploy` (the default `npx wrangler deploy` also reads this configuration).
- Public URL: https://sevenfold.yfindstudio.com/
- For a separate Pages project: build `npm run build`, output `dist`; no Worker deploy command.

The original startup failed at deployment: the dashboard-created Worker had no game release and its public subdomain was disabled. A Git push alone is insufficient without static-asset configuration. After publishing, verify the title, actual game interaction, CSP, and offline download. Secrets and source folders are not deployment assets. Prior notes above saying no repository or hosting was configured describe earlier milestones and are superseded here.

Official configuration: https://developers.cloudflare.com/workers/static-assets/binding/ ; custom builds: https://developers.cloudflare.com/workers/wrangler/custom-builds/ .


## Replay records and optional play — 2026-12-08

Five journal records follow five distinct notes, all four distinct period objects, an unhinted wing clear, both fifth-wing letters and completed night rounds. The four objects unlock a separate route: boots in 1999, radio in 1989, chime in 1999, curtain in 1989, then the east exit in 1999. Overlay and extra hints are disabled, but the exact route remains inspectable in the journal. Campaign state and hint count are restored.

Progress uses a versioned, bounded Zod-validated local record (`sevenfold.progress.v1`). Repeated evidence is idempotent; malformed records are retained until explicit recovery. Existing campaign saves migrate without inventing skill achievements. No remote service or new permanent HUD button is introduced. Paired Traditional Chinese/English conditions state the exact predicates. Optional play reuses the existing inn rooms, paper map and period-object sounds.

Checks: deterministic achievement tests cover thresholds, repeats, malformed saves and locked invocation. `scripts/check-achievements.mjs` exercises earning, reload, actual optional controls and a mobile journal. The full verification harness includes this check alongside the existing campaign, assets, offline and safety checks.


## 2026-12-09 · Typography and desktop layout

修正內嵌中文書體以 Serif 命名、與瀏覽器通用 serif 關鍵字衝突的問題。CSS、Canvas 與打包宣告統一改為 HotelText，對應已授權的 Noto Serif TC；英文文學標題保留 Cormorant。驗證檢查瀏覽器實際使用的字型。

The embedded Chinese face now uses the explicit family name HotelText in CSS, Canvas and the build, avoiding the generic serif keyword. It retains the existing licensed Noto Serif TC subset; English display remains Cormorant. scripts/verify-fonts.mjs checks the face actually rendered offline on desktop and mobile.

## Recording the red umbrella short

Build the standalone game first. With Playwright Chromium and FFmpeg installed, run these commands from the repository root. Set FFMPEG_PATH if FFmpeg is outside PATH.

```powershell
node scripts/record-umbrella.mjs
node scripts/umbrella-titles.mjs
node scripts/assemble-umbrella.mjs
```

Use `--zh` on all three commands for Traditional Chinese. Files go to `reports/red-umbrella` or `reports/red-umbrella-zh`. The 17.5-second edit follows four gameplay shots. The soundtrack uses the game's audio sources, mixed to match the cuts. Include the following credit in the description when sharing either edit.

'Childhood' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au
[Music](https://www.scottbuckley.com.au/library/childhood/) · [License](https://creativecommons.org/licenses/by/4.0/)
Excerpt trimmed, faded and mixed with gameplay sounds.
