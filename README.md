# 雙城之下｜人物圖鑑

## GitHub Pages 部署

1. 在 GitHub 建立一個公開 Repository（例如 two-cities-archive）。
2. 解壓縮 ZIP，將 index.html、style.css、app.js、characters.json 全部上傳至 Repository 根目錄（不要將 ZIP 本身上傳）。
3. 在 Repository 的 Settings → Pages → Build and deployment，選擇 Deploy from a branch、main、/(root)，儲存。
4. 等候 GitHub Pages 建置完成，再開啟 GitHub 顯示的網頁網址。

## 修改人物

- 在網站點「資料管理」新增人物，或點人物卡片再選「編輯人物資料」。
- 圖片欄位可以貼上 HTTPS 圖片網址、GitHub 檔案網址，或同一網站內的相對路徑（例如 images/fu-jingnian.webp）。相對路徑的圖片也需上傳到 Repository。若為外接 JSON，圖片相對路徑依 JSON 的位置解析。
- 城市、家族、勢力、作者及篇章均可自行輸入。分類選項由 JSON 自動產生。
- 編輯完畢，點「資料管理」→「匯出 JSON」，用下載的 characters.json 覆蓋 Repository 同名檔案。重新部署後，其他訪客即可看到更新。
- 編輯只存在當前瀏覽器，不會自動寫入 GitHub。可使用「清除本機資料，重新載入」讀取最新網站資料。
- 可直接在 GitHub 編輯 characters.json，不需要修改 HTML、CSS 或 JS。
- 可從「資料管理」連接外部 GitHub Raw JSON，或以網址參數 ?source=（經 URL 編碼的 JSON 網址）指定資料來源。JSON 必須公開可讀且允許跨來源請求。
- characters.json 支援 {"characters": [...]} 或人物陣列。必填欄位只有 name；其餘空白表示未設定。
- 本版照片全部留空。將已確認的人物資料示範放入 characters.json，未確認資料可自行補充。

注意：GitHub Pages 為靜態公開網站，不能把未公開的人設、私密資料、權杖或密碼上傳至公開 Repository；共同編輯請使用 GitHub Repository 的協作者及版本管理，而非本機編輯功能。
