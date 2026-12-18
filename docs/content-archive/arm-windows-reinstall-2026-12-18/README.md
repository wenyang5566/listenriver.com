# ARM Windows 重灌原稿歸檔

2026-12-18，在 `codex/arm-windows-draft-review` 核對並整理。

## 結論與處理

這份原稿與已發布的〈京東買筆電與Windows ARM重灌經驗〉第三節屬於同一台 ASUS Zenbook A14 的同一段重灌經驗；核心流程與踩坑紀錄已收錄，因此不再當成第二篇新文章發布。兩份文字不是逐字相同，原稿另有下列未收入的細節，保留原文供日後取材。

- 已發布來源：[index.md](../../../content/blog/日常書寫/京東買筆電經驗/index.md)。
- 正式網址：[京東買筆電與Windows ARM重灌經驗](https://listenriver.com/blog/日常書寫/京東買筆電經驗/)。
- 發布紀錄：[PR #76](https://github.com/wenyang5566/listenriver.com/pull/76)，main `9793cc2d` 已包含重灌段落。
- 原稿：[original-draft.md](original-draft.md)，逐位元保留，不修改標題、日期、front matter 或技術敘述。它是歷史素材，不代表已重新查證的技術指引。

原位置為 `content/blog/日常書寫/京東買筆電經驗/中國版 ARM Windows 筆電重灌繁體中文 Windows 11：一次到位攻略.md`。整理前為 Git 未追蹤檔，查詢所有本機分支的該路徑提交紀錄沒有命中；未找到它以獨立文章提交的證據。該目錄含 index.md，本次在含草稿的建置產物中也沒有找到該草稿的獨立HTML；不單憑未追蹤狀態斷言它從未在其他環境上線。

移到 docs 是為了讓素材離開 Hugo 的 content 範圍；原稿內原有 draft:false 仍保留，但此歸檔不會因此成為網站文章。已發布正文、文章目錄、圖片與網址不變，不新增重複文章或轉址。

## 內容對照

| 草稿內容 | 現有文章位置與狀態 |
| --- | --- |
| 完整 Build、ARM64、繁中與 Home | 第三節「最後成功的關鍵」及步驟1、2，已有28000.2956實測記載 |
| UUP dump、ISO、DISM驗證 | 步驟2已收錄；現文另補ZIP轉ISO與官方映像替代來源 |
| Rufus GPT／UEFI／NTFS、額外選項 | 步驟3已收錄，並限定為此次成功設定 |
| FAT32切割後Boot Failed | 步驟3保留失敗經驗與USB照片，未把失敗方案寫成推薦流程 |
| BitLocker、Secure Boot、掛載ISO阻擋 | 步驟1、4已收錄，現文另說明-rc 0持續暫停的含義 |
| 產品金鑰、辨認SSD、刪分割區、重新開機 | 步驟5已收錄，含不要照抄磁碟0及實拍圖 |
| OOBE離線、BSP、Windows Update | 步驟6、7已收錄，且註明版本／機型限制 |
| Secure Boot恢復、新BitLocker金鑰、硬體檢查 | 步驟7已收錄 |
| 大段重複結論、完整清單與搜尋關鍵字 | 現文已濃縮為流程、問題表及結語，不另搬回以增加重複 |

## 原稿獨有但未自動合入的細節

1. `manage-bde -protectors -get C:` 與回復金鑰輸出說明：現文已有備份要求與帳戶連結；如未來新增指令，要另核對輸出及隱私呈現，不把實際金鑰放進文章。
2. `DISM /Split-Image ... /FileSize:3000`、BOOTAA64.EFI 等手工FAT32過程：屬作者當時未成功的替代路徑，保留於原稿，避免讓主文成功流程變得分散。
3. MSR分割區名稱細解、C／D分割偏好與同碟分割不等於備份：不是本次成功重灌步驟缺口，先保留素材，未新增磁碟操作建議。
4. BSP `V1.315.4500.0`、約393.74MB及套件元件長清單：為原稿當時的版本快照，現文已引導查機型官方支援；未重新查證，不當作目前版本公布。
5. 原稿較強調一定找「相同Build」、Rufus選項一定全部取消等語句；現文已改成實測條件與適用性限制，不從歷史原稿反向覆蓋已整理的敘述。

若未來要新增獨立重灌教學，應先重新查證Build、OOBE與機型驅動的當前條件，再決定是否值得與購買心得拆開；本次僅處理重複素材。

## 保存資訊

- 原稿27,481 bytes。
- SHA-256：`027850ee8be5c75ffe73e2c9e7abfb98e9b429b7b095628876da9f22e9df86d2`。
- 移動前後雜湊一致；另有未追蹤本機備份 `.tmp/arm-draft-review/original-backup.md`。
- 本目錄的 .gitattributes 對原稿停用換行轉換，避免 Windows checkout 改變歷史原稿的位元組與雜湊。
- 原稿兩處舊式表格的行尾對齊空白也原樣保存；僅對此歸檔檔案停用行尾空白檢查，不放寬其他來源的格式檢查。
- 正式站唯讀HTML檢查回傳200，含現文標題、28000.2956、BSP、BYPASSNRO及ISO轉換步驟；未執行網頁腳本或增加正式互動計數。

## 建置前後驗證

使用固定 Hugo 0.160.1 extended 對 `.tmp/arm-draft-before`、`.tmp/arm-draft-after` 分別建置成功。歸檔前後已發布文章的完整HTML逐位元一致；除下列九個標籤頁外，所有HTML路徑集合相同。歸檔目錄沒有成為網站輸出。

| 項目 | 含未追蹤草稿 | 歸檔後 |
| --- | ---: | ---: |
| Hugo Pages（非文章篇數） | 372 | 351 |
| HTML檔案數 | 630 | 621 |
| 已發布文章HTML | 與歸檔後相同 | 與歸檔前相同 |

唯一消失的HTML為草稿九個標籤的 index.html：arm64、asus-zenbook-a14、rufus、snapdragon、uup-dump、windows-11、windows-on-arm、繁體中文、重灌。2026-12-18 對正式站相同九個 `/tags/.../` 網址逐一 HEAD，均回傳404；它們不是本次要保留的正式站入口，因此不新增導向其他內容的轉址。

不把Hugo Pages下降解讀成刪除21篇文章。原始比對資料留於 `.tmp/arm-draft-review/`，正式站與建置結果分別記錄。
