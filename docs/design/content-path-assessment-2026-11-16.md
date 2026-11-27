# 分類名稱、來源資料夾與網址評估

日期：2026-11-16。評估分支：`codex/evaluate-content-paths`。本輪未搬動文章、修改網址或發布。

## 已確認的現況

- codebase-memory 索引根目錄對應本專案，分支對應本評估分支，HEAD 為 `51aa7110f6910ef34f0f4d9ad3695835a6fbd2f6`。查圖定位 taxonomy 模板後，以來源確認；Hugo 模板有解析缺口，圖不能作為完整路由清單。
- `layouts/partials/site-nav-items.html` 與 `data/taxonomy-landing.yaml` 的分類入口已是「日常札記」「閱讀筆記」。
- `content/categories/日常札記/_index.md` 已是新名稱及新分類目錄，保留舊分類 aliases；`static/_redirects` 也有舊分類永久轉址。「閱讀與筆記 → 閱讀筆記」亦已有分類相容設定。
- `content/blog/日常書寫/` 仍有 13 個 Markdown 檔，`content/blog/素描/` 另有 13 個。這是來源檔數，非已發布文章數。素描〈實在感〉的 categories 是「日常札記」，但來源仍在素描目錄，說明分類與來源資料夾並非一對一。
- 分類介紹仍使用 `/blog/日常書寫/…/`、`/blog/素描/…/`、`/blog/閱讀心得/…/` 等文章連結。`hugo.yaml` 未設定 permalinks；所查文章未設定 url 或 slug。移動來源目錄可能連帶改變預設文章路徑。
- `docs/design/site-simplification-2026-10-13.md` 明確記錄保留原文章網址。現況是先前決定的延續，不能把保留路徑直接判為漏改。

## 選項與建議

| 選項 | 優點 | 影響 |
| --- | --- | --- |
| 保持現況 | 沒有遷移成本，既有網址延續 | 作者須理解分類與實體目錄分開 |
| 整理來源目錄，明確固定舊文章 URL | 本機較好找，舊文章連結保持穩定 | 需逐篇保存 URL；照片資源、跨文章連結與封面路徑仍須驗證 |
| 來源目錄和文章網址一起改 | 命名一致 | 需新舊網址清單、永久轉址、站內連結與圖片更新，並驗證 canonical、sitemap、RSS、搜尋與分享資料 |

建議：若主要困擾是本機寫作，先選「整理來源、保留舊文章 URL」。不建議只為名稱一致而批次更換所有文章網址。分類整理不必把書摘、電影心得等作者易用的子資料夾全部攤平。

新文章可以直接採用新資料夾名稱；新舊來源目錄並存不妨礙以 categories 聚合，但若追求本機一致，應先決定整理規則再搬移。

## 後續實作驗收範圍

先建立現有文章與資源 URL 基準，再選 1–2 篇試遷移。確認頁面 URL、page bundle 圖片、絕對路徑封面、跨文章連結與搜尋結果。網址若改動，另外驗證舊網址直接轉到新頁且沒有鏈式轉址，檢查 canonical、RSS、sitemap、社群圖片及正式 HTTP 行為。

本輪是來源評估，未建置、執行遷移測試或驗證正式站 HTTP；既有 aliases 與 redirects 的存在不等於本輪已驗證部署結果。

## 追加：文章網址一起改的風險

評估結論：單改日常書寫這一批為中等風險、可控制；全站依分類重組為中高風險。此為來源推估，並非已完成遷移演練。

- **互動資料：高影響，但已有保留機制。** `layouts/partials/comments.html:12`、`layouts/partials/post_interactions_v2.html:9` 都優先使用 `interactionKey`，未設定才使用文章 RelPermalink。`static/js/custom.js:566` 起沿用這個鍵取得留言與讚數，Worker 的 `post_stats` 則按 slug 儲存。單純改 URL 會改查另一組資料，舊留言與計數可能看似消失，並非資料已被刪除。日常書寫及素描目錄本輪未找到顯式 interactionKey；遷移時應逐篇固定為遷移前實際使用的鍵，不必直接搬資料庫。仍須驗證正式 API 的編碼與尾斜線一致性。
- **圖片與封面：中高影響。** 相對路徑的 bundle 圖片可能跟著文章正常搬移，但既有絕對路徑、跨文章引用、外部引用舊圖片 URL 與社群圖片不能只靠文章頁轉址解決。需盤點資源 URL，建立必要的資源相容策略。
- **站內與外部連結：中等風險。** 本輪在 content/data/layouts 中找到 49 個含 `日常書寫/` 的檔案，這是檔案命中數，不是失效連結數。所有舊文章、既有 aliases 與歷史轉址都要直接指向新目的地，避免鏈式轉址、循環與誤指向分類首頁。
- **搜尋流量：中等且無法保證零波動。** Google 官方說明遷移可能有暫時排名波動。維持內容及版型穩定、逐篇永久轉址，更新 canonical、站內連結與 sitemap，並長期保留舊 URL 的轉址。
- **轉址容量：全站遷移時要估算。** 目前 `static/_redirects` 有 976 條非註解規則，其中 2 條含萬用字元。Cloudflare Pages 官方上限為 2,000 條靜態、100 條動態規則。新增規則不能只按文章數估算，還有歷史別名、index.html、圖片與分頁等；來源規則數不等於已部署後驗證數。
- **分析與回退：中等風險。** 路徑型歷史報表需要新舊對照，不能假設自動合併。永久轉址可能被快取，發布後只還原 Git 不等於所有用戶立即回到舊路徑。要先驗證預覽，再發布 301；正式回退須保留新舊目的地可達，避免反向轉址形成循環。

建議若決定遷移，先只做 `/blog/日常書寫/ → /blog/日常札記/`，不順帶把素描、書摘、電影等目錄全併入分類。先產出完整 URL/資源/互動鍵對照，再在預覽驗證；本輪仍未執行遷移。

官方參考：
- Google：https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes
- Cloudflare：https://developers.cloudflare.com/pages/configuration/redirects/
