---
date: 2026-09-20
draft: false
tags:
- Windows 11
- Windows on ARM
- ARM64
- Snapdragon
- UUP dump
- Rufus
- ASUS Zenbook A14
- 重灌
- 繁體中文
title: 中國版 Snapdragon ARM 筆電重灌繁中 Windows 11：UUP dump + Rufus
  完整實測攻略
---

# 中國版 Snapdragon ARM 筆電重灌繁中 Windows 11：UUP dump + Rufus 完整實測攻略

這篇是我將一台**中國版 ASUS Zenbook A14 UX3407NA（Snapdragon X2
Elite／ARM64）**，從原廠簡體中文 Windows 11
Home，完整清除並重灌成**繁體中文 Windows 11 Home**的實測紀錄。

最後的結果是：**成功。**

Windows 可以正常安裝、成功進入繁體中文桌面；Clean Install 後一開始沒有
Wi‑Fi 驅動，但另外安裝 ASUS 官方提供的 **Qualcomm Board Support
Package（BSP）** 後，網路與其他硬體功能恢復正常。

如果你也買了中國版 Snapdragon／Windows on ARM 筆電，想把中國版 Windows
換成真正的繁體中文版，希望這篇可以幫你少踩一些坑。

------------------------------------------------------------------------

## 先講結論：真正成功的流程

我最後成功的路線是：

``` text
先確認原本 Windows 的完整 Build（例如 28000.xxxx）
↓
到 UUP dump 找「對應 Build」
↓
確認 ARM64 + zh-TW + Windows Home
↓
產生 ISO
↓
DISM 再次確認 ARM64 / Core / zh-TW
↓
Rufus 製作 GPT / UEFI / NTFS 安裝 USB
↓
Rufus「Windows 使用者體驗」全部取消勾選
↓
備份 BitLocker Recovery Key
↓
暫停 BitLocker
↓
如果 USB 被 Secure Boot 阻擋，再暫時關閉 Secure Boot
↓
從 Rufus USB 開機
↓
Windows Setup 選「我沒有產品金鑰」
↓
若要完全 Clean Install，刪除內建 SSD 的舊分割區
↓
選「未配置空間」直接安裝
↓
OOBE 卡網路時：Shift + F10 → OOBE\BYPASSNRO
↓
完成繁體中文 Windows 11 安裝
↓
另外準備 ASUS / OEM 的 ARM 驅動套件
↓
安裝 Qualcomm BSP，恢復 Wi‑Fi 等硬體
↓
Windows Update
↓
確認 Secure Boot / BitLocker
```

這篇最重要的幾個關鍵字其實就是：

> **Build 要對、ARM64 要對、zh-TW 要對、Edition 要對、驅動要事先準備。**

------------------------------------------------------------------------

# 一、第一件事不是下載 ISO：先記下「完整 Windows Build」

這是我重灌完成後認為**最值得提醒其他 ARM 使用者的事情之一**。

不要只記：

``` text
Windows 11 26H1
```

也不要只看到 UUP dump 上有「26H1 ARM64」就隨便抓一個。

**重灌前先確認目前這台電腦使用的完整 Windows Build。**

最簡單的方法是按：

``` text
Win + R
```

輸入：

``` text
winver
```

你會看到類似：

``` text
Version 26H1
OS Build 28000.xxxx
```

請把後面的完整數字記下來。

以我這次使用的映像為例，DISM 最後確認到的是：

``` text
10.0.28000.2956
```

也就是：

``` text
Build 28000.2956
```

## 為什麼「28000 後面是多少」也很重要？

因為 UUP dump 上可能同時存在多個：

``` text
28000.xxxx
```

不能只看到「28000」就認為全部相同。

**我的建議是：重灌前先把 `winver` 畫面拍照或抄下來，再去 UUP dump
找與自己機器目前使用版本相符／適用的 Build。**

尤其是較新的 Snapdragon 平台，Windows build 與 OEM
驅動的最低版本需求可能有關。

所以第一步應該是：

``` text
先確認：28000.多少？
再去 UUP dump 找對應版本。
```

這比後面怎麼按 Rufus還重要。

------------------------------------------------------------------------

# 二、確認自己需要的是 ARM64，不是 x64 / AMD64

一般 Intel／AMD Windows 電腦主要使用 x64（AMD64）架構。

Snapdragon Windows 筆電則是：

``` text
ARM64
```

所以在 UUP dump 選版本時，Architecture 一定要確認。

以我的機器為例，最後需要的是：

``` text
Windows 11 26H1
Build 28000.xxxx
ARM64
Chinese (Traditional) / zh-TW
Windows 11 Home
```

**ARM64 ≠ AMD64。**

即使 Windows on ARM 可以模擬執行許多 x64 應用程式，也不代表可以拿 x64
Windows 安裝映像重灌 ARM 電腦。

Microsoft 也已經提供 Windows 11 Arm64 ISO，並說明 Snapdragon X
系列可以由 Arm64 安裝媒體啟動並安裝 Windows；不過安裝完成後，仍可能需要
OEM 驅動才能恢復完整硬體功能。

Microsoft 官方說明：

https://learn.microsoft.com/zh-tw/windows/arm/iso

------------------------------------------------------------------------

# 三、到 UUP dump 找「對應 Build + ARM64 + 繁中 + Home」

UUP dump：

https://uupdump.net/

這是整個流程最關鍵的一步。

我會依序確認：

``` text
1. Build：與原機適用版本對應，例如 28000.xxxx
2. Architecture：ARM64
3. Language：Chinese (Traditional) / zh-TW
4. Edition：Windows Home
```

## 不要只看「26H1」

這點再強調一次。

UUP dump 裡可能存在多個同世代 Build，因此我會先在原 Windows：

``` text
Win + R
→ winver
```

把：

``` text
28000.xxxx
```

完整記下來，再到 UUP dump 找相符／適用版本。

如果原本就是 Windows 11
Home，而且目的只是從簡體中文換成繁體中文，**不需要先改成 Pro 或
Enterprise。**

語言與 Windows Edition 是兩件不同的事。

------------------------------------------------------------------------

# 四、UUP dump 產生 ISO 後，先用 DISM 驗證

不要 USB 都做完了才發現抓錯。

把 ISO 掛載到 Windows。假設掛載為 `D:`，以系統管理員身分開啟
PowerShell／Terminal：

``` powershell
DISM /Get-WimInfo /WimFile:"D:\sources\install.wim"
```

如果只有一個 Index，也可以進一步：

``` powershell
DISM /Get-WimInfo /WimFile:"D:\sources\install.wim" /Index:1
```

我這次確認到的資訊是：

``` text
Version      : 10.0.28000
ServicePack Build : 2956
Architecture : arm64
Edition      : Core
Language     : zh-TW
```

換句話說，完整版本就是：

``` text
28000.2956
```

而：

``` text
arm64 = ARM64 架構
Core  = Windows Home
zh-TW = 繁體中文（台灣）
```

看到這三個才可以確認：

> 這是一份真正的 ARM64 + Windows Home + 繁體中文安裝映像。

不是「先裝簡體 Windows，再加繁體語言包」。

------------------------------------------------------------------------

# 五、用 Rufus 製作 USB：我的成功設定

Rufus：

https://rufus.ie/

建議準備一支可以清空的 USB，容量至少 **32 GB**。

選擇剛才 UUP dump 產生的 ISO。

我的成功設定：

``` text
映像選項：標準 Windows 安裝
分割區配置：GPT
目標系統：UEFI（非 CSM）
檔案系統：NTFS
配置單位大小：預設
```

## 最重要：Rufus 跳出的勾選項目全部取消

按下「開始」後，Rufus 可能會跳出：

``` text
Windows 使用者體驗
Windows User Experience
```

裡面可能包含：

``` text
移除 TPM / Secure Boot / RAM 限制
移除 Microsoft 帳戶需求
建立本機帳戶
套用目前區域設定
停用資料收集
停用 BitLocker / Device Encryption
……
```

**我這次的成功做法是：全部取消勾選。**

一個都不要勾。

最後就是：

``` text
ARM64 ISO
標準 Windows 安裝
GPT
UEFI
NTFS
Windows 使用者體驗：全部取消勾選
```

我的想法是盡量不要讓 Rufus 額外修改 Windows Setup 行為，減少排錯變因。

------------------------------------------------------------------------

# 六、為什麼我最後不用 FAT32？

這是我踩最久的坑之一。

我的 `install.wim` 大約：

``` text
8.19 GB
```

但 FAT32 有：

``` text
單檔 4 GiB 上限
```

所以大型 `install.wim` 根本不能直接放進 FAT32。

我曾經嘗試自行製作 FAT32 ARM64 安裝碟，甚至使用：

``` powershell
DISM /Split-Image /ImageFile:"D:\sources\install.wim" /SWMFile:"F:\sources\install.swm" /FileSize:3000
```

把 WIM 切成：

``` text
install.swm
install2.swm
……
```

我也確認 USB 裡有：

``` text
\EFI\BOOT\BOOTAA64.EFI
\sources\boot.wim
\sources\install.swm
```

但我的 ASUS Zenbook A14 UX3407NA 實際開機仍然：

``` text
Boot Failed
```

最後成功的反而是：

``` text
Rufus + NTFS
```

所以如果是跟我類似的情況，我不會再優先花時間手工拼 FAT32。

------------------------------------------------------------------------

# 七、Rufus USB 被 Secure Boot 擋住怎麼辦？

我的 Rufus NTFS USB 製作完成後：

``` text
UEFI 看得到 USB
但 Secure Boot 開啟時被 Security Policy 阻擋
```

這跟前面的 FAT32：

``` text
直接 Boot Failed
```

是不同的情況。

後來我的成功結果是：

``` text
Rufus NTFS + Secure Boot ON
→ 被安全機制阻擋

Rufus NTFS + Secure Boot OFF
→ 成功進入 Windows Setup
```

但這裡非常重要：

> **不要看到這篇就直接衝進 BIOS 關 Secure Boot。**

如果原 Windows 有 BitLocker／裝置加密，要先處理 BitLocker。

而且這是我這台 UX3407NA 的實測結果，不代表所有 ARM 電腦都必須關 Secure
Boot。

如果你的 USB 本來就可以正常開機，根本不用特別關。

------------------------------------------------------------------------

# 八、關 Secure Boot 前，先備份 BitLocker Recovery Key

用系統管理員 PowerShell：

``` powershell
manage-bde -protectors -get C:
```

如果看到：

``` text
Numerical Password
```

下面會有一組 48 位數 BitLocker Recovery Key。

請先備份到：

``` text
Microsoft Account
手機
另一台電腦
紙本
```

**不要只存在等等準備格式化的 SSD 裡。**

Microsoft Recovery Key：

https://account.microsoft.com/devices/recoverykey

另外，Product Key 和 BitLocker Recovery Key
都不要貼到公開文章、論壇或聊天室。

------------------------------------------------------------------------

# 九、暫停 BitLocker

先看狀態：

``` powershell
manage-bde -status C:
```

如果 Protection 是 On，可以先暫停：

``` powershell
manage-bde -protectors -disable C: -rc 0
```

再確認：

``` powershell
manage-bde -status C:
```

看到：

``` text
Protection Status: Protection Off
```

即可。

如果同時仍看到：

``` text
Percentage Encrypted: 100%
```

不代表失敗。

這只是暫停 protector，不是在把整顆 SSD 解密。

------------------------------------------------------------------------

# 十、BitLocker 如果說偵測到 bootable CD/DVD

這也是我實際踩到的坑。

我操作 BitLocker 時曾出現類似：

``` text
BitLocker Drive Encryption detected bootable media (CD or DVD)
```

最後發現不是實體 DVD，而是：

> **Windows 還掛載著 ISO。**

到檔案總管「本機」找到掛載中的 ISO：

``` text
右鍵
→ 退出
```

再重新操作 BitLocker，就成功了。

------------------------------------------------------------------------

# 十一、進 BIOS：只關 Secure Boot，不要亂清東西

如果確認是 Secure Boot 阻擋 Rufus USB，而且 Recovery Key
已經備份、BitLocker 也處理好了，再進 BIOS。

我做的只有：

``` text
Secure Boot → Disabled
```

**不要做：**

``` text
❌ Clear TPM
❌ Clear Secure Boot Keys
❌ 刪除 BitLocker protector
```

關閉 Secure Boot 和 Clear TPM 完全不是同一件事情。

我沒有清 TPM，也沒有清 Secure Boot Keys。

------------------------------------------------------------------------

# 十二、成功進 Windows Setup：產品金鑰先選「我沒有產品金鑰」

進 Windows Setup 後，如果詢問 Product Key，我選：

``` text
我沒有產品金鑰
```

如果原廠把 OEM OA3 Key 寫在 UEFI／BIOS，Windows 後續可能自行讀取。

重灌前也可以查看是否有 OEM Key：

``` powershell
(Get-CimInstance -ClassName SoftwareLicensingService).OA3xOriginalProductKey
```

如果有出現 25 字元 Key，代表韌體裡有 OA3 Product Key。

**不要公開這組 Key。**

如果 Setup 要你選 Edition，而原本就是 Home：

``` text
Windows 11 Home / Windows 11 家用版
```

即可。

------------------------------------------------------------------------

# 十三、我要完全 Clean Install：刪掉 OEM 分割區可以嗎？

我的 ASUS 原廠 SSD 一開始有十幾個分割區，包括：

``` text
OEM
System
MSR（保留）
Primary
Recovery
原 Windows
……
```

我的目標是：

``` text
不要原中國版 Windows
不要原中國版 ASUS Recovery
不要舊 EFI
不要舊 MSR
不要舊 Recovery
整顆 SSD 從零開始
```

所以我把**內建 SSD**上的所有分割區全部刪除。

## 「MSR（保留）」不是叫你保留它

這裡的「保留」是：

``` text
Microsoft Reserved Partition
```

的名稱。

不是 Windows Setup 在提示：

``` text
「這個請保留！」
```

如果要做完整 Clean Install，舊 MSR 一樣可以刪，Windows Setup
會建立新的。

------------------------------------------------------------------------

# 十四、千萬不要照抄「磁碟 0 全刪」

我的機器當時是：

``` text
磁碟 0 ≈ 1 TB
→ 內建 SSD

磁碟 1 ≈ 32 GB
→ Rufus USB
→ 可以看到 CCRA... / RUFUS_BOOT
```

所以我刪的是 Disk 0。

但是：

> **別人的 Disk 0 不一定是內建 SSD。**

請用：

``` text
容量
磁碟名稱
分割區
USB 卷標
RUFUS_BOOT
```

判斷。

不要死背：

``` text
磁碟 0 全刪
```

刪錯就是資料直接沒了。

------------------------------------------------------------------------

# 十五、刪完 SSD 後，不要自己建立 EFI / MSR

我的內建 SSD 最後變成：

``` text
未配置空間 ≈ 953 GB
```

這時不用自己建立：

``` text
EFI
MSR
Recovery
Windows
```

直接：

``` text
選「未配置空間」
→ 下一步
```

Windows Setup 會自己建立需要的標準分割區。

------------------------------------------------------------------------

# 十六、要不要在安裝時分 C / D？

不是必要的。

我最後直接讓 Windows 使用整顆 SSD。

如果之後真的想分：

``` text
C: 系統
D: 資料
```

可以進 Windows 後用「磁碟管理」縮小 C 槽，再建立 D。

另外：

> **同一顆 SSD 分 C、D 不等於備份。**

------------------------------------------------------------------------

# 十七、第一次重新開機，不要又重灌一次

Windows Setup 開始安裝後會自動重新啟動。

如果重新開機後又看到：

``` text
安裝 Windows 11
```

很可能只是又從 USB 開機。

不要重新刪 SSD。

改成從：

``` text
Windows Boot Manager
```

啟動。

必要時可以拔掉安裝 USB。

------------------------------------------------------------------------

# 十八、OOBE 卡在網路：Shift + F10 → OOBE`\BYPASSNRO`{=tex}

這次重灌真的會遇到這個。

Clean Install 後，Windows 第一次初始化（OOBE）可能要求：

``` text
連線到網路
```

偏偏這時候 ARM Clean Install 又可能**根本還沒有 Wi‑Fi 驅動**。

於是會卡在一個很尷尬的狀態：

``` text
Windows 要你上網
但 Windows 還沒有網路卡驅動
```

我的處理方式是：

``` text
Shift + F10
```

如果筆電的 F10 是功能鍵，可以嘗試：

``` text
Shift + Fn + F10
```

叫出命令提示字元。

輸入：

``` cmd
OOBE\BYPASSNRO
```

按 Enter。

系統會重新啟動，再重新跑一次 OOBE。

重新走到網路設定後，就可以使用離線方式繼續完成初始化，先進桌面再處理驅動。

> 注意：Microsoft 可能隨 Windows build 調整 OOBE 行為，因此
> `OOBE\BYPASSNRO` 不保證所有未來 Windows 版本都永久有效。如果你的 Build
> 已經無法使用這個指令，請另外確認該版本當下可用的官方／最新方法。

------------------------------------------------------------------------

# 十九、終於進桌面，但沒有 Wi‑Fi：這不是你裝壞了

這是我這次最後一個大坑。

Windows 11 ARM64：

``` text
成功安裝
繁體中文正常
桌面正常
```

但是：

``` text
沒有 Wi‑Fi
```

一開始會很容易懷疑是不是 Windows 裝錯。

其實 Microsoft 對 Windows on Arm 的官方文件就有特別提醒：

> Snapdragon X 系列可以直接由 ISO 開機並成功安裝
> Windows，但安裝後在剩餘驅動安裝完成之前，裝置不一定具有完整功能。

也就是：

> **能進 Windows ≠ 所有硬體驅動都已經存在。**

Microsoft 官方文件：

https://learn.microsoft.com/zh-tw/windows/arm/iso

所以我現在會非常建議：

> **在重灌之前，就先把 OEM 的 ARM 驅動套件下載好，一起放進另一支
> USB，或放在安裝 USB 可以存取的位置。**

不要等格式化完成才發現 Wi‑Fi 不見。

------------------------------------------------------------------------

# 二十、UX3407NA 的解法：ASUS Qualcomm Board Support Package

以我的：

``` text
ASUS Zenbook A14
UX3407NA
Snapdragon X2 Elite
Windows 11 26H1
```

為例，ASUS 官方提供的是：

``` text
Qualcomm Board Support Package
```

而不是只叫你下載一個 Wi‑Fi Driver。

ASUS UX3407NA 官方支援頁：

https://www.asus.com/supportonly/ux3407na/helpdesk_download/

我安裝時，ASUS 官方頁面提供的套件為：

``` text
Qualcomm Board Support Package
Version V1.315.4500.0
Size 約 393.74 MB
Minimum OS Version：Windows 11 64-bit 26H1
```

這個 BSP 裡包含的不只是 Wi‑Fi：

``` text
Wireless LAN
Bluetooth
Audio
ADSP
Core Driver
Graphic
NPU
Camera
Sensor
Touchpad
Dolby Atmos
MyASUS Splendid
Microsoft Effect Pack
……
```

我用另一台有網路的裝置下載這個套件，再透過 USB 搬到剛重灌好的 A14。

安裝 BSP、重新啟動後：

> **網路終於恢復正常。**

接著再跑：

``` text
設定
→ Windows Update
→ 檢查更新
```

把剩餘 Windows 更新與驅動補齊。

------------------------------------------------------------------------

# 二十一、所以「驅動」最好在格式化之前就準備

如果再重來一次，我一定會在刪 SSD 前先準備：

``` text
① Windows ARM64 ISO
② Rufus 安裝 USB
③ OEM / Qualcomm BSP 驅動
④ BitLocker Recovery Key
⑤ 原 Windows Build 的截圖
```

尤其是：

``` text
OEM / Qualcomm BSP
```

非常重要。

因為你不能假設 Clean Install 後：

``` text
Wi‑Fi 一定直接能用
```

Microsoft 甚至建議 Snapdragon X 系列如果重灌後缺少網路驅動，可以透過
USB-C Ethernet dongle／dock 先取得網路，再由 Windows Update 補驅動。

但如果 OEM 官網已經有完整 BSP，**事前下載到 USB 會更省事。**

------------------------------------------------------------------------

# 二十二、安裝完成後的檢查清單

進桌面、驅動也裝好之後，我會依序確認：

``` text
□ Windows 顯示語言：繁體中文
□ Windows Edition：Home
□ Windows Build 正確
□ Windows 啟用狀態
□ Windows Update
□ Wi‑Fi
□ Bluetooth
□ 音效
□ 觸控板
□ 鍵盤
□ 相機
□ 顯示卡
□ NPU
□ 裝置管理員沒有異常未知裝置
□ OEM / Qualcomm BSP 已安裝
□ Secure Boot 狀態
□ BitLocker / Device Encryption 狀態
```

------------------------------------------------------------------------

# 二十三、如果為了 Rufus 暫時關了 Secure Boot，最後記得處理

如果你的 Secure Boot 本來就能正常讓 USB 開機，當然不用動它。

但像我一樣為了排除 Rufus USB 啟動問題而暫時關閉 Secure Boot，Windows
與驅動都確認正常後，就可以再回 BIOS：

``` text
Secure Boot → Enabled
```

然後確認 Windows Boot Manager 仍能正常開機。

接著檢查：

``` powershell
manage-bde -status C:
```

如果新的 Windows 又啟用了 BitLocker／Device Encryption：

> **重新備份這套新 Windows 的 Recovery Key。**

不要把舊系統的 Recovery Key 當成新系統的 Recovery Key。

------------------------------------------------------------------------

# 二十四、如果重來一次：我的最終「一次到位」版本

如果今天重新給我一台中國版 Snapdragon ARM Windows 筆電，我會這樣做：

``` text
【重灌前】

① Win + R → winver
② 拍下完整 Build，例如 28000.xxxx
③ 確認 CPU 是 ARM64
④ 確認原 Windows Edition，例如 Home
⑤ 備份所有資料
⑥ 備份 BitLocker Recovery Key
⑦ 事先下載 OEM / Qualcomm BSP 驅動

【準備 Windows】

⑧ 到 UUP dump
⑨ 找與原機適用版本對應的 28000.xxxx Build
⑩ 選 ARM64
⑪ 選 Chinese (Traditional) / zh-TW
⑫ 選 Windows Home
⑬ 產生 ISO
⑭ DISM 確認 arm64 / Core / zh-TW / Build

【製作 USB】

⑮ Rufus 選 ISO
⑯ GPT
⑰ UEFI（非 CSM）
⑱ NTFS
⑲ Windows User Experience 全部取消勾選

【開機前】

⑳ 確認 BitLocker Recovery Key 已經存在別處
㉑ 暫停 BitLocker
㉒ 如果 BitLocker 說有 bootable CD/DVD，退出掛載中的 ISO
㉓ 如果 USB 被 Secure Boot 擋，再暫時關 Secure Boot
㉔ 不 Clear TPM
㉕ 不 Clear Secure Boot Keys

【Windows Setup】

㉖ 從 Rufus USB 開機
㉗ Product Key → 我沒有產品金鑰
㉘ Edition → Windows 11 Home
㉙ 確認哪顆才是內建 SSD
㉚ 要完整 Clean Install 才刪除內建 SSD 所有舊分割區
㉛ 不要死背「Disk 0」
㉜ 最後只留未配置空間
㉝ 選未配置空間 → 下一步
㉞ 不用自己建立 EFI / MSR / Recovery

【OOBE】

㉟ 如果要求網路但沒有 Wi‑Fi Driver
㊱ Shift + F10（必要時 Shift + Fn + F10）
㊲ OOBE\BYPASSNRO
㊳ 重新啟動後離線完成 OOBE

【進桌面】

㊴ 安裝事先準備好的 OEM / Qualcomm BSP
㊵ 重新啟動
㊶ 確認 Wi‑Fi 正常
㊷ Windows Update
㊸ 檢查裝置管理員
㊹ 確認 Windows 啟用
㊺ 確認所有硬體

【最後】

㊻ 如果之前關了 Secure Boot，確認環境正常後再恢復
㊼ 確認 BitLocker / Device Encryption
㊽ 備份新系統的 Recovery Key
```

------------------------------------------------------------------------

# 二十五、這次我實際踩過的坑

最後整理一下這次真的遇到的問題：

  -----------------------------------------------------------------------
  問題                                最後怎麼解決
  ----------------------------------- -----------------------------------
  不確定該抓哪個 Windows              先確認完整 Build，例如
                                      `28000.xxxx`，再到 UUP dump
                                      找對應版本

  ARM Windows ISO 選擇                確認 `ARM64 + zh-TW + Home`

  怕 ISO 選錯                         用 DISM 確認
                                      `arm64 / Core / zh-TW / Build`

  `install.wim` 超過 FAT32 4 GiB      最後改用 Rufus NTFS

  手工 FAT32 有 `BOOTAA64.EFI` 還是   放棄這條路，改 Rufus NTFS
  Boot Failed                         

  Rufus NTFS 被 Security Policy 擋    先處理 BitLocker，再暫時關 Secure
                                      Boot

  BitLocker 操作被 bootable CD/DVD    退出 Windows 掛載中的 ISO
  阻擋                                

  SSD 有十幾個 OEM 分割區             要完整 Clean Install 才全部刪除

  不知道 MSR「保留」能不能刪          它是 Microsoft Reserved
                                      Partition；完整 Clean Install 可刪

  怕刪錯 USB                          不看 Disk 編號死背，改用容量與
                                      `RUFUS_BOOT` 判斷

  OOBE 強迫連網，但沒有網路           `Shift + F10` → `OOBE\BYPASSNRO`

  成功進繁中 Windows，但沒有 Wi‑Fi    安裝 ASUS 官方 Qualcomm Board
                                      Support Package

  Wi‑Fi 恢復後                        立刻跑 Windows
                                      Update，把其餘更新與驅動補齊
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 結語：ARM 重灌真正難的不是「安裝 Windows」

這次最後確定：

> **中國版 Snapdragon ARM 筆電確實可以完整 Clean Install 成繁體中文
> Windows 11。**

但最大的坑不是 Windows Setup 本身。

真正容易卡住的是：

``` text
Windows Build
ARM64 / x64 架構
UUP dump 版本
UEFI
Rufus
NTFS / FAT32
Secure Boot
BitLocker
OEM 分割區
OOBE 網路要求
ARM OEM 驅動
```

尤其如果要我只留下三個最重要的提醒，我會選：

> **第一：重灌前一定先看 `winver`，記下完整 `28000.xxxx` Build，再去 UUP
> dump 找對應版本。**

> **第二：一定要確認是
> `ARM64 + zh-TW + 正確 Edition`，不要只看到「Windows 11
> 26H1」就下載。**

> **第三：重灌前先下載好 OEM 的 ARM 驅動／Qualcomm BSP。否則 Windows
> 裝成功後，很可能會像我一樣進了桌面卻沒有 Wi‑Fi。**

我的 UX3407NA 最後成功的組合就是：

``` text
Windows 11 26H1
Build 28000.xxxx
ARM64
zh-TW
Windows Home
+
UUP dump
+
Rufus GPT / UEFI / NTFS
+
Rufus 額外選項全部取消
+
BitLocker 事前處理
+
必要時暫時關閉 Secure Boot
+
Clean Install
+
OOBE\BYPASSNRO
+
ASUS Qualcomm Board Support Package
+
Windows Update
```

最後成功進入完整的繁體中文 Windows，Wi‑Fi 也在安裝 ASUS Qualcomm BSP
後恢復正常。

如果你也是因為：

``` text
ARM64 Boot Failed
BOOTAA64.EFI
Rufus ARM64
Secure Boot
Windows 11 ARM 沒有 Wi‑Fi
中國版 Windows 改繁體
UUP dump 28000
Snapdragon 重灌
```

找到這篇，希望這份實測紀錄能幫你少繞幾圈。

------------------------------------------------------------------------

# 重要風險提醒

-   刪除 SSD 分割區會永久刪除原 Windows、個人資料與 OEM Recovery。
-   操作前務必備份重要資料。
-   修改 Secure Boot 前，先備份 BitLocker Recovery Key。
-   不要為了重灌隨意 Clear TPM 或 Clear Secure Boot Keys。
-   不要死背「Disk 0 全刪」，磁碟編號因裝置而異。
-   Product Key、BitLocker Recovery Key 不要公開。
-   不同 Snapdragon 世代、OEM 與 Windows Build 的要求可能不同。
-   `OOBE\BYPASSNRO` 的可用性可能隨 Windows Build 改變。
-   OEM 驅動套件也會更新，請以你重灌當下機型官方支援頁提供的最新版與最低
    OS 要求為準。
-   本文的 Secure Boot 關閉步驟是針對我的機器實際遇到的 USB
    啟動阻擋；如果你的 USB 可以正常開機，就沒有必要特別關閉 Secure
    Boot。

------------------------------------------------------------------------

# 參考資料

## Microsoft：Windows 11 Arm ISO

https://learn.microsoft.com/zh-tw/windows/arm/iso

Microsoft 說明 Snapdragon X 系列可由 Arm64 ISO 安裝
Windows，但安裝完成後，在其餘驅動安裝完成前可能不具備完整功能。

## UUP dump

https://uupdump.net/

用來取得特定 Windows Build、ARM64 架構與語言／Edition 的 UUP 檔案並建立
ISO。

## Rufus

https://rufus.ie/

本次用來製作 GPT／UEFI／NTFS ARM64 Windows 安裝 USB。

## ASUS UX3407NA 官方支援頁

https://www.asus.com/supportonly/ux3407na/helpdesk_download/

本次 Clean Install 後使用 ASUS 官方 Qualcomm Board Support Package 補齊
Wireless LAN、Bluetooth、Audio、Graphics、NPU、Camera、Touchpad 等驅動。

## Microsoft：BitLocker Recovery Key

https://account.microsoft.com/devices/recoverykey
