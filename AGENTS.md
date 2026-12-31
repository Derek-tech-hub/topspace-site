# AGENTS.md — 給接手這個網站的 AI Agent

先讀這份再動手。這是 2026-12 由 Hermes Agent 建置的網站，屋主是凱哥（TOP SPACE 新竹共享辦公室經營者）。
接手的對話請在 Hermes 專案「TOP SPACE 網站」（`/Users/lobster/topspace-site`）裡開，Agent 就會自動讀到這份。

## 基本資料

- 網址：https://top-space.com.tw/ （GitHub Pages，repo `Derek-tech-hub/topspace-site`，**public**）
- 後台：https://top-space.com.tw/admin.html （密碼向屋主索取；AES 加密存在頁面內）
- 本機資料夾：`/Users/lobster/topspace-site`；金鑰與 Apps Script 正式程式：`~/topspace-keys/`（**不在 repo**）
- 試算表（Google，屋主帳號 tradico.tw@gmail.com）：分頁「名單」「TOP SPACE網站AI小幫手Q&A」「題庫」
- 技術棧：**純靜態 HTML + CSS + vanilla JS，沒有 build step、沒有框架、沒有 npm**。改完直接 push。
- 語言：繁體中文（台灣用語）。

## 資料流（重要）

```
訪客 → apply.html 表單 / 小幫手 → window.tsLead(type, data)  [assets/site.js]
     → POST 到 assets/config.js 的 sheetUrl（Google Apps Script）
     → Google 試算表分頁：名單 / TOP SPACE網站AI小幫手Q&A / 題庫
     → 同時 FormSubmit 寄一封備援信到 tradico.tw@gmail.com
```

- `assets/config.js`：`sheetUrl`、`sheetKey`（公開金鑰）、`email`、`line`、`TS_ADS_CONV`（Ads 轉換標籤，目前空）。
- **兩把金鑰**：`PUBLIC_KEY`（在 config.js；只能新增名單/待補題庫、讀題庫 `mode=kb`）；`SECRET_KEY`（只在 admin.html 以密碼 AES 加密；才能 `mode=leads|qa` 與改題庫）。**絕不可把 SECRET_KEY 放進任何公開檔案或 repo。**
- Apps Script 端點：POST 寫入；讀取走 JSONP `sheetUrl?key=...&mode=qa|leads|kb&callback=fn`。
- 本機（127.0.0.1 / localhost）`tsLead` 會直接 return 不送出，避免測試污染名單。
- Apps Script 正式程式在 `~/topspace-keys/apps-script.gs`（含金鑰，**不要放進 repo**）；repo 只有去金鑰的 `tools/apps-script.example.gs`。改完要屋主貼到試算表的 Apps Script 並「部署 → 管理部署 → 編輯 → 新版本」才會生效。
- 舊金鑰 `***` 目前仍列為 `LEGACY_KEY`（只允許寫入）——穩定後可請屋主在 Apps Script 移除。

### 小幫手題庫優先順序

1. 試算表「題庫」分頁（狀態≠停用）→ **有資料就整個取代** `assets/kb.js` 的 20 題（目前已 seed，20 題都在試算表）
2. 沒有 → 用 `assets/kb.js`（離線備援）
3. 再附加「TOP SPACE網站AI小幫手Q&A」分頁中狀態＝已上線的答案

### 後台 admin.html（3 個分頁）

- **名單**：可搜尋、下載 CSV
- **小幫手 Q&A**：客戶答不到的問題（按次數排序）；填答案→「儲存並上線」→ 該題自動搬進「題庫」分頁（Q&A 那列設停用、Q&A 分頁不再顯示）
- **題庫**：表格；按「編輯題庫」→ 整張表可編輯（題目／關鍵字／答案／答完的按鈕）→「完成編輯」一次儲存（逐列 POST `題庫儲存`）；「＋新增一題」；每列可停用/啟用/**刪除**（POST `題庫刪除`，Apps Script 的 `deleteKb`）。沒有「內建題庫」區塊了。
- 密碼驗證：`crypto.subtle` PBKDF2→AES-GCM 解密 `{url, key}`（key 是 SECRET_KEY）。**沒有明文 fallback**（之前那個 base64 備援已移除）。改密碼：用 node 重新產生 `{salt, iv, ct}` 換掉 `admin.html` 裡的 `var C`（AES-256-GCM、PBKDF2 200000 次、密文後附 tag）。
- 狀態欄位：題庫分頁「狀態」＝上線／停用；Q&A 分頁＝待回覆／已上線／停用。

## 內容規則（屋主明確要求，別改壞）

- **價格只寫年繳 NT$18,000（含稅）**。不可出現「月繳 1,500」「16,500」「平均 1,375/月」「簽約優惠折一個月」——優惠只在諮詢時口頭給。
- 押金 2 個月 NT$3,000（期滿退還）。**沒有市話**；網站可放業務窗口手機 **0923696022**（公告資料），其餘電話不放。
- 教室費用：A 平日 3,000／假日 3,500／整天 8,000・8,500；B 2,500／3,000／6,500・7,500；**D 與 A 相同**（已確認）；未稅、不含投影機（每台每時段 500）、發票稅金 5%、清潔費/押金 2,000。承租客戶 **95 折**。設備：麥克風 1、白板 1、無線網路、**不可飲食**。
- 人數：A 含桌椅 65／純椅子 130；B 30／60；D 65／130。**教室 C 沒有出租**（平面圖上有，圖說已註明）。
- **林森館不寫地址**（寫「新竹市區（地址由專人提供）」）；**竹北館＝籌備中**，不接申請（申請表選項沒有竹北、不寫「先卡位」）。
- 不放：大樓外觀照、門牌、營運主體公司名、市話（業務窗口手機 0923696022 例外，可放）。
- 品牌紅主題 `data-theme="brand"`（logo 是紅方印 A 版）；`cool/warm/green` 是其他主題選項。
- 圖片一律壓縮：JPEG 1500px 寬、q78、progressive；原圖放 `raw/`（不進 git）。
- 公司名牌牆照片（`assets/img/clients-board.jpg`）是屋主同意公開的；其他客戶資料不可公開。
- 平面圖（`assets/img/plan-original.jpg`）標題已改成「TOP SPACE 新竹共享辦公室」（原 TWK 已蓋掉）。

## 常見任務 Runbook

| 要改什麼 | 怎麼做 |
|---|---|
| 改方案價格 | 全站搜 `18,000`（index / pricing / faq / resources / assets/kb.js / JSON-LD）一起改 |
| 改教室費用 | `space.html` 費用表 + `assets/kb.js` 的 classroom 題（若試算表題庫有該題要從後台改）|
| 加一篇最新消息 | 複製 `article-1.html` → 改內容 → `blog.html` 加卡片 → `sitemap.xml` 加一行 → push |
| 加 FAQ | `faq.html` 加 `<details>`（編號接續）|
| 改題庫／加題 | 後台「題庫」分頁（屋主自己會做）；程式端不用動 |
| 改小幫手配對 | `assets/assistant.js` 的 `match()`：關鍵字比對＋「連續 4 字相同」也算中 |
| 加照片 | 壓成 1500px JPEG 放 `assets/img/`，html 用 `<img loading="lazy">`；檔名加 `?v=` 避免快取 |
| 改後台密碼 | node 產生新 `{salt,iv,ct}` 換 `admin.html` 的 `var C` |
| 改 Apps Script | 改 `~/topspace-keys/apps-script.gs` → 屋主貼上 → 部署新版本 → 用 curl 驗（pub+leads 應被拒）|

## 部署與驗證

```bash
cd ~/topspace-site
git add -A && git commit -m "..." && git push origin main     # → 約 1 分鐘後 GitHub Pages 更新
gh api repos/Derek-tech-hub/topspace-site/pages               # 看 https_enforced / 憑證狀態
curl -s https://top-space.com.tw/ | grep -c "<關鍵字>"        # 驗證線上真的有更新
```

本機預覽：`/usr/bin/ruby -run -e httpd . -p 8091 -b 0.0.0.0`（不要用 python http.server，區網會回 0 bytes）。
臨時檔伺服器（給屋主複製 Apps Script）：`cd ~/topspace-keys && /usr/bin/ruby -run -e httpd . -p 8092 -b 0.0.0.0`。

Apps Script 端點驗證（把 `<PUB>`/`<SEC>` 換成 config.js 的 sheetKey 與 `~/topspace-keys` 的 SECRET_KEY）：
`curl -sL "<sheetUrl>?key=<PUB>&mode=kb"` 應 ok；`...&mode=leads` 應 `bad key`；`key=<SEC>&mode=leads` 應 ok。

## 地雷（以前踩過的，不要再踩）

1. **CSS `display:flex` 會蓋掉 HTML `hidden` 屬性** → 自己設 display 的元素都要補 `[hidden]{display:none}`（小幫手關不掉就是這個原因）。
2. **改 CSS/JS 一定要把 `?v=N` +1**（HTML 內所有引用一起），否則屋主瀏覽器還是舊的；HTML 請他 Cmd+Shift+R。
3. **改完一定要跑點擊 QA**（browser_exec）：開→關→再開→按 X、每個 chip、送出表單、每頁 1440/390 無溢出、圖片 naturalWidth>0、無 `href="#"`、選單座標各頁一致。
4. **Apps Script 貼程式要全選覆蓋**（不然 duplicate const）；改完「部署 → 管理部署 → 編輯 → 新版本」才會生效；貼上後確認線上行為（pub+leads 被拒）。
5. **未經屋主同意不要把 repo 改 public 或開 Pages**（他要求先本地測完、他點頭再上線）。
6. **個資**（手機、統編、身分證、銀行帳號、名單）不可寫進 repo 或公開頁面；金鑰也不可（曾發生 config.js 的 key 可讀出名單，已改雙金鑰）。
7. 不要用 `python3 -m http.server` 做區網預覽；暫存放 `~/.hermes/cache/scratch`。
8. 圖片／logo 檔名沒變 → 快取；用 `?v=` 或換檔名。
9. 屋主的 Google 帳號是 `tradico.tw@gmail.com`（注意不是 tadico）。

## 追蹤與外部服務

- GA4 `G-SYEQZTJSXF`（9 個公開頁裝了；admin 沒裝）。事件：`line_nav`、`line_fab`、`line_space`、`line_blog`、`line_apply`、`line_footer`、`apply_submit`、`lead_*`。
- Google Ads `AW-947764074`（`TS_ADS_CONV` 空著，等屋主在 Ads 建轉換拿到 `AW-947764074/xxxx` 標籤後填入）。
- Search Console：meta 驗證 `pzf3eRIjiQLZFY5L0JAemcOJdx2l6dgH5xPalW7s2cc`；sitemap `https://top-space.com.tw/sitemap.xml`。
- LINE 官方帳號 `https://lin.ee/TAobqTd`。
- 同業廣告與關鍵字清單：`docs/competitor-ads-keywords.md`。

## 已知待辦

- GA4「事件 → 近期事件」把 `line_nav`、`apply_submit` 標成「重要事件」（屋主操作）。
- Ads 帳號先前未付款被暫停，解除後設定轉換。
- Google 商家檔案未建（一個地址只能一個；若台中夥伴已有要申請管理權，不要新建）。
- 林森館照片/名牌待補；後台密碼待換；每週一篇文章待開始。
