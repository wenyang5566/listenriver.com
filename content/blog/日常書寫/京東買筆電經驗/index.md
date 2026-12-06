---
title: 京東買筆電與Windows ARM重灌經驗
date: 2026-10-25
draft: false
aliases:
type: post
cover:
  image: index-1795775242370.webp
  alt: 手持京東購買的 ASUS Zenbook A14 筆電
categories:
  - 日常札記
tags:
---

## 一、為什麼要在京東買筆電？

答：便宜。我這次選擇買[Zenbook A14 X2 Elite](https://wap.asus.com.cn/standard/product/detail?productId=42277373012436)灰色，規格是16GB/1TB，重量不到1公斤，當作文書機使用非常滿意。我在京東購買的價格是四萬初頭含運費跟稅金(包稅)，同樣的規格在台灣要價六萬四左右，價差兩萬元，非常划算。加上筆電鍵盤就不會有注音符號，這對於習慣盲打的我，視覺上清爽很多。

{{< photo-carousel images="index-1795775139777.webp,index-1795774853273.webp" label="購買價格與規格比較" >}}

## 二、京東買筆電注意事項

搜尋網友們的經驗分享，建議只選擇華碩ASUS官方旗艦店的商品，且避免有國家補助的商品。至於款式，可以比較含運費跟稅金的價格後再決定。下單前也要確認配送與保固條件。

付款出貨之後大約一周左右就會收到，記得開箱錄影，檢查序號。

{{< photo-carousel images="zenbook-unboxing.jpg,zenbook-charger.jpg,zenbook-lid.jpg,index-1795775242370.webp" label="筆電與配件實拍" >}}

可參考影片：[京東買筆電經驗分享](https://youtu.be/Aqav7014jLM?si=dhY_FfPBycd7MjHC)。

## 三、簡體 Windows ARM筆電重灌繁體 Win11：我最後成功的方法

我在京東買回來的筆電預裝簡體中文系統，我希望用繁體中文，所以選擇完整重灌。買的時候覺得價差兩萬元很划算，沒想到重灌花了很多時間。這一段整理我重灌時卡住的地方，以及最後怎麼解決，希望遇到同樣問題的人可以少繞一點路。

我這台是 ASUS Zenbook A14 UX3407NA，使用 Snapdragon X2 Elite 處理器，屬於 ARM64 架構。原廠系統是簡體中文 Windows 11 Home，這次的目標是清除原系統，重新安裝繁體中文 Windows 11 Home。

先說結果：最後成功裝好繁體中文 Windows，Wi-Fi 也恢復正常。但中間不是只做一支 USB、按下一步就結束，而是先卡在 USB 開機，之後卡在安全政策，進桌面後又發現沒有網路。

### 最後成功的關鍵是什麼？

對我這次的經驗來說，有三個重點：

1. **映像要適合這台 ARM 筆電。** 我最後使用的是 Windows 11 26H1、ARM64、繁體中文、Home 版，映像版本為 `28000.2956`。
2. **安裝 USB 要能順利開機。** 手動製作 FAT32 安裝碟失敗後，我改用 Rufus 的 GPT／UEFI／NTFS 設定；遇到 Security Policy 阻擋，再處理 BitLocker 並暫時關閉 Secure Boot，才進入安裝程式。
3. **裝好 Windows 後，還要補原廠驅動。** 真正讓我的 Wi-Fi 恢復正常的是 ASUS Qualcomm Board Support Package（BSP），所以這份套件最好在重灌前就下載好。

這是我這台電腦最後成功的組合，不代表每個設定都經過單獨測試。尤其不能因此認定其他 Build 一定不能用，或每台 ARM 電腦都必須關閉 Secure Boot。

### 我把時間花在哪裡？

| 卡住的地方 | 我遇到的情況 | 後來怎麼處理 |
| --- | --- | --- |
| USB 無法開機 | 手動製作 FAT32 安裝碟，切割映像檔後仍出現 Boot Failed | 改用 Rufus 製作 NTFS 安裝碟 |
| USB 被安全政策阻擋 | 改用 Rufus 後，仍被 Secure Boot 擋住 | 備份金鑰、暫停 BitLocker，再暫時關閉 Secure Boot |
| 暫停 BitLocker 卡住 | 系統提示偵測到可開機 CD／DVD | 退出 Windows 裡掛載的 ISO 後重試 |
| 初始設定要求上網 | Windows 還沒有 Wi-Fi 驅動 | 在當時版本用離線方式完成設定，先進桌面 |
| 進桌面後沒有 Wi-Fi | 繁體中文系統已裝好，但網路不能用 | 安裝 ASUS Qualcomm BSP，重新啟動後恢復 |

這些是不同階段的問題。**無法從 USB 開機，不等於 Windows 映像一定有問題；進桌面後沒有 Wi-Fi，也不代表要整套重灌一次。** 先分清楚卡在哪一步，才不用一直從頭來過。

下面依實際操作順序整理。不同機型與 Windows 版本仍要先核對原廠支援資訊。

### 1. 重灌前，先準備好資料、金鑰與驅動

- **備份個人資料**：後面若刪除 SSD 分割區，原系統、資料及原廠復原環境都會被清除。
- **備份 BitLocker 復原金鑰**：存到手機、另一台電腦或紙本，不要只放在準備清空的筆電裡。可先查看 [Microsoft 帳戶的復原金鑰頁面](https://account.microsoft.com/devices/recoverykey)。
- **記下 Windows 版本**：按 `Win + R`，輸入 `winver`，拍下完整版本與組建編號（Build）；另外到系統設定確認原本是 Home 還是 Pro。
- **下載原廠 ARM 驅動**：從 [ASUS UX3407NA 支援頁](https://www.asus.com/supportonly/ux3407na/helpdesk_download/)下載適用的 Qualcomm BSP，放到另一支 USB，避免裝完沒有網路。
- **準備安裝 USB**：我使用 32GB 隨身碟，製作安裝碟會清空裡面的資料。

**資料、復原金鑰和驅動都準備好，再開始清除原系統。** 若還需要保留出廠還原能力，也要先確認原廠復原媒體的準備方式。

### 2. 取得 ARM64 繁體中文 Windows 映像

我這次透過 [UUP dump](https://uupdump.net/)選擇版本、下載檔案並建立 ISO（Windows 安裝映像）。選擇時確認四件事：

| 項目 | 我這次使用的選項 |
| --- | --- |
| Windows 版本 | 適用於這台機型的 Windows 11 26H1 |
| 架構 | ARM64，不能選 x64／AMD64 |
| 語言 | Chinese (Traditional)／zh-TW |
| 版本類型 | Windows Home，對應原本的家用版 |

Microsoft 也提供 [Windows 11 Arm64 ISO](https://www.microsoft.com/software-download/windows11arm64)。可先確認官方映像是否符合機型需求；UUP dump 是我這次使用的方法，並非唯一選擇。

注意：UUP dump 提供的下載套件還不是 ISO，還需要完成轉換：

1. 確認版本、ARM64、繁中與 Home 選項，選擇下載並轉換為 ISO，再建立下載套件。
2. 解壓縮下載的 ZIP，在 Windows 電腦執行裡面的 `uup_download_windows.cmd`。
3. 等待下載與轉換完成，在該資料夾找到產生的 `.iso` 檔案。
4. 把這個 ISO 交給 Rufus 製作安裝碟，而不是直接把 ZIP 複製到 USB。

下載套件與轉換的操作也可對照 [XMG 的 UUP dump 說明](https://help.xmg.gg/hc/en-gb/articles/34867770007197-How-to-create-an-official-installation-medium-to-install-an-older-version-of-Windows)。該頁以 x64 電腦示範，本文的 Snapdragon 筆電要選 ARM64。

建立 ISO 後，右鍵掛載。假設掛載磁碟是 `D:`，可用系統管理員 PowerShell 列出映像中的版本：

```powershell
DISM /Get-WimInfo /WimFile:"D:\sources\install.wim"
```

找到 Windows Home 對應的 Index，再查看詳細資訊。以下的 `1` 要換成實際 Index：

```powershell
DISM /Get-WimInfo /WimFile:"D:\sources\install.wim" /Index:1
```

我要確認的是 `Architecture: arm64`、`Edition: Core`（Home）與語言 `zh-TW`。磁碟代號不同，或映像使用 `install.esd` 時，路徑也要調整。

### 3. 用 Rufus 製作安裝 USB

開啟 [Rufus](https://rufus.ie/)，選好 USB 與 ISO。我這次成功的設定是：

| 項目 | 設定 |
| --- | --- |
| 映像選項 | 標準 Windows 安裝 |
| 分割區配置 | GPT |
| 目標系統 | UEFI（非 CSM） |
| 檔案系統 | NTFS |

按下開始後，若跳出「Windows 使用者體驗」選項，我這次全部取消勾選，盡量減少額外修改，方便排查問題。這是本次成功設定，不代表其他選項一定會造成失敗。

我曾試過 FAT32，但 `install.wim` 超過 FAT32 的單檔 4 GiB 限制，需要切割檔案；手動製作後又遇到開機失敗。最後改用 Rufus 的 NTFS 安裝碟才成功，因此這裡直接記錄成功的做法。

{{< photo-carousel images="usb-boot-failed.jpg" label="曾遇到的 USB 開機失敗畫面" >}}

### 4. 從 USB 開機；遇到阻擋再處理 Secure Boot

先嘗試從 USB 開機。**能正常進入 Windows 安裝畫面，就不需要關閉 Secure Boot。**

我的 USB 當時被 Security Policy 阻擋，後來暫時關閉 Secure Boot 才能啟動。在更動 BIOS 前，我先確認復原金鑰已備份，再以系統管理員 PowerShell 檢查 BitLocker：

```powershell
manage-bde -status C:
```

如果系統磁碟已啟用保護，先暫停：

```powershell
manage-bde -protectors -disable C: -rc 0
```

這是暫停保護，不是解密；`-rc 0` 會持續暫停，直到手動恢復保護，因此完成操作後要再確認狀態。

若出現偵測到可開機 CD／DVD 的訊息，先到「本機」把掛載的 ISO 退出，再重試。我當時就是卡在這裡。

確認備份與 BitLocker 都處理好後，我才進 BIOS 暫時停用 Secure Boot。**不需要清除 TPM，也不要清除 Secure Boot 金鑰。**

### 5. 安裝 Windows，確認磁碟後再刪分割區

進入 Windows 安裝程式後，我採用以下順序：

1. 若詢問產品金鑰，選「我沒有產品金鑰」，之後再確認啟用狀態。
2. 若需要選版本，選與原本授權對應的 Windows 11 Home。
3. 到磁碟選擇畫面，用容量與裝置資訊確認哪一顆是內建 SSD。
4. 確認資料已備份，而且要完全清除重灌，才刪除該 SSD 上的舊分割區。
5. 選取刪除後的「未配置空間」，按下一步，讓 Windows 自行建立需要的分割區。

**不要照抄「磁碟 0 全刪」**，每台電腦的磁碟編號可能不同，也不要刪到安裝 USB 或其他資料碟。刪除原廠復原分割區後，就無法再靠那份分割區還原出廠系統。

安裝途中會重新啟動。如果又回到最初的安裝畫面，先確認是否再次從 USB 開機，改選 Windows Boot Manager，不要重新刪除磁碟。

{{< photo-carousel images="windows-oem-partitions.jpg,windows-ssd-and-usb.jpg" label="安裝時辨認 SSD 分割區與 USB" >}}

照片是刪除分割區前的畫面，供辨認裝置參考；並非要選圖中反白的 OEM 分割區安裝。

### 6. 初始設定沒有網路怎麼辦？

我這次第一次設定 Windows 時，系統要求連線，但 Wi-Fi 驅動還沒裝好。

當時我是按 `Shift + F10`（部分鍵盤需要 `Shift + Fn + F10`），開啟命令提示字元，再輸入：

```cmd
OOBE\BYPASSNRO
```

重新啟動後，我得以離線完成設定，先進桌面，再安裝驅動。

這是我當時版本可用的方法，**不保證其他 Windows Build 仍適用**。若無法使用，可嘗試相容的 USB-C 有線網路轉接器或擴充座，或依機型官方方式載入網路驅動，不必一直重做安裝碟。

### 7. 進桌面後，安裝 BSP 與 Windows 更新

進入繁體中文桌面，不代表所有硬體驅動都已齊全。我這台就是能正常開機，卻沒有 Wi-Fi。

解法是安裝事先下載的 **ASUS Qualcomm Board Support Package**。它包含網路、藍牙、音效、顯示、觸控板等多項驅動，不只是一個 Wi-Fi 驅動。請選擇自己機型適用的套件，並確認支援的 Windows 版本。

安裝並重新啟動後，我的 Wi-Fi 就恢復正常。接著到「設定 → Windows Update」檢查更新，再確認：

- Windows 顯示語言為繁體中文，版本與啟用狀態正確。
- Wi-Fi、藍牙、音效、鍵盤、觸控板與相機正常。
- 裝置管理員沒有異常的未知裝置。
- 如果先前暫時關了 Secure Boot，完成後恢復開啟，確認仍能正常啟動。
- 檢查新系統的 BitLocker／裝置加密狀態。若只是暫停保護而保留了原系統，要恢復保護；若重灌後啟用了新的加密，則重新備份新系統的復原金鑰。

Microsoft 的 [Windows on Arm 安裝說明](https://learn.microsoft.com/zh-tw/windows/arm/iso)也提醒，系統安裝完成後，仍可能需要補齊原廠驅動，硬體功能才會完整。

### 如果重來一次，我會先做什麼？

我會先記下機型與原系統版本，把資料、BitLocker 復原金鑰和 ASUS BSP 都備份到別處，再準備適用的 ARM64 繁中映像與 Rufus 安裝碟。

至於關閉 Secure Boot、處理離線設定，都是遇到對應問題才做，不必一開始就全部照做。刪除磁碟前確認裝置，安裝完成後再檢查啟用、硬體、Secure Boot 與加密狀態，才算收尾。

這次對我最有用的經驗是：**能進安裝程式、能進繁中桌面、硬體能正常使用，是三個不同的關卡。** 最後把它們一一解決，才真的完成重灌。尤其是 BSP，如果早點準備好，就不用在裝好 Windows 之後，還卡在沒有 Wi-Fi。

京東買筆電省下了價差，但換成自己想用的系統，也花了不少時間。把這些過程寫下來，希望下一個遇到同樣問題的人，可以更快找到自己卡住的原因。

## 參考文章

當時查資料，也看過下面幾篇巴哈討論，整理在這裡方便一起參考。各篇使用的機型不同，購買與驗機經驗可以互相比較，重灌步驟則要先確認是不是同一種處理器與系統版本。

| 文章 | 可以參考的內容 |
| --- | --- |
| [【心得】京東筆電 天選6 pro 心得](https://forum.gamer.com.tw/C.php?bsn=60030&snA=669077) | 從下單、物流到重灌與擴充都有記錄。作者也遇到把 USB 誤認為安裝磁碟的問題，提醒重灌時一定要核對容量。 |
| [【問題】請問要在京東買筆電的話要注意些什麼？](https://forum.gamer.com.tw/C.php?bsn=60030&snA=670423) | 討論買回來的系統、原廠工具與電源插頭問題；回覆中也有 Jing 的跨境購買影片與其他重灌心得。 |
| [【問題】前幾天京東啟動一台筆電，想問問有沒有該注意而沒注意到的事項！](https://forum.gamer.com.tw/C.php?bsn=60030&snA=684096) | 依收貨前、收貨後列出準備清單，可提醒自己提早準備安裝 USB、網路驅動與原廠驅動備份。 |
| [【心得】無需重灌系統，中國購買的筆電電腦改為台灣中文（繁體中文）的方法](https://forum.gamer.com.tw/C.php?bsn=60030&snA=662527) | 介紹透過第三方工具轉換 Windows 版本，再更改顯示語言的做法。這是保留原系統的另一條路，與本文清除重灌的方式不同，我沒有在這台 ARM 筆電上驗證。 |

看完這些討論，我會把購買前後要確認的事情分成三類：

- **下單前確認總價、配送與售後**：把運費、稅金一起比較；保固能否在台灣使用，要確認購買機型的實際條件，不能只看別台筆電的送修經驗。
- **收到後先驗機，再動系統**：保留開箱紀錄、檢查外觀與序號，確認基本功能；也查看隨附變壓器的輸入規格，以及電源線或插頭是否適用。
- **重灌前把驅動準備好**：有原廠驅動資料夾可以先備份，也先下載機型適用的官方套件。對我這台 A14，後來解決 Wi-Fi 問題的是 ASUS Qualcomm BSP。

**特別注意：天選6 Pro 那篇是 Intel 機型，文中的 IRST 驅動與 VMD 討論，不能直接當成我這台 Snapdragon ARM 筆電的操作步驟。** 至於不重灌改語言的方法，這裡只提供原文作為參考，不代表已確認工具適用性或轉換後的啟用結果。

## 參考影片

[【淘寶京東買筆電】台灣筆電太貴不用怕！教你怎麼從中國買筆電省下一大筆錢](https://www.youtube.com/watch?v=Aqav7014jLM)

可參考影片中的購買與新機檢查經驗；重灌部分仍要依自己的處理器架構、機型與 Windows 版本準備。

{{< youtube id="Aqav7014jLM" title="淘寶京東買筆電：購買、新機檢查與 Windows 重灌教學" >}}
