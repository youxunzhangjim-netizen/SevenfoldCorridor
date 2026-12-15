# Offline play / 離線遊玩

在開場或頁尾選「離線下載」，保存 `SevenfoldCorridor.html`，之後以 Chrome、Edge 或 Firefox 直接開啟此檔即可斷網遊玩。圖像、字型與音效包含在檔案內；不需要下載原始碼或安裝 Node。

Choose **Download offline** in the opening menu or footer, then open `SevenfoldCorridor.html` in Chrome, Edge or Firefox. All game assets are embedded. No server or Node installation is needed.

瀏覽器會將本機檔案與網站視為不同儲存空間，進度與排行榜不會自動同步；移動檔案或清除瀏覽器資料也可能影響本機紀錄。保留原檔位置；若遊戲提供進度匯出，請先匯出。手機是否能直接開啟 HTML 取決於瀏覽器與檔案管理 App。

Website and local-file saves are separate and do not sync automatically. Keep the file in a stable location and export progress where supported. Mobile file-opening support varies.

Rebuild with `npm run build`. The build emits the same file at the project root, `dist/index.html` and `dist/SevenfoldCorridor.html`; the latter is the hosted download. Keep embedded third-party attribution intact.
