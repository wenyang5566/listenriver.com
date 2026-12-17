# 文章按讚即時回饋

## 分支盤點

2026-12-17 已 fetch origin。最新 main 為 `9793cc2d`（PR #76）；原工作分支 `codex/publish-jd-arm-article` 與 main 的來源內容差異為零，PR 已合併。新分支 `codex/smooth-article-like` 從 origin/main 建立。

- PR #60–76 對應的既有功能分支均已合併；squash 合併會讓舊分支仍顯示獨有提交，不能單用祖先關係判斷未完成。
- `codex/0929-3` 的 PR #58 已關閉而未合併，保留歷史分支；不將其當成待合併功能。
- `codex/entry-followup-0928` 及 `codex/river-checkpoint-before-artifact-cleanup` 仍有非 main 祖先的歷史提交，未認定可刪除或重新合併。
- entry-followup 與 awwwards worktree 乾淨；reading-design-preview 的已提交部分已包含於 main，但仍有未追蹤預覽檔（content/design-preview.md、docs/design-direction-2026-10-02.md、docs/reading-preview-worktree.md、layouts/preview/、static/design-preview/）。全部保留。
- 主工作目錄另有一篇未追蹤 ARM Windows 重灌草稿，未修改、未納入本次工作。未刪除任何舊分支或 worktree。

## 修改與驗證

關係圖索引已確認對應原分支與 HEAD，再由 search_graph 定位 prepareRabbitImage、launchRabbitBurst，直接閱讀 static/js/custom.js 確認。原本兔子動畫在 /like 成功後才觸發，啟動延遲包含 API 往返時間。

改為接受點擊後立即使用既有預載／解碼圖片啟動動畫；數字、is-liked 與 sessionStorage 仍在 API 成功後更新。動畫代表點擊回饋；送出失敗仍顯示重試訊息。既有 pending 防護、離頁檢查、動畫清理與 reduced motion 保留。

- 專案 npm run build:local（Hugo 0.160.1 extended）建置成功。
- Edge 執行 interaction-quality.spec.js 的 like／rabbit 六項測試，6/6 通過（18.7 秒）。使用 .tmp 臨時設定及 public-build-check 靜態產物，未變更正式測試設定。
- 390／1440px × 明／暗：預載圖片後，扣住 API 回覆，動畫元素在點擊後 200ms 內建立，計數仍等待回覆。此為本機 DOM 啟動延遲驗證，並非實機幀率或正式站效能數據。
- 錯誤重試、pending 重複點擊、連續成功按讚、節點清理與 reduced motion 均通過；JS 語法與 git diff --check 通過。
- 根目錄 Hugo 0.166.0 有既有 HTML content policy 不相容；改用專案固定版本完成驗證。預設 Playwright Chromium 未安裝，改用已安裝 Edge。

尚未 push 或部署。回復只需還原本次 static/js/custom.js 與測試變更。
