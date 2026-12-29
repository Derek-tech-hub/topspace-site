# AGENTS.md — 給接手這個網站的 AI Agent

先讀這份再動手。這是 2026-12 由 Hermes Agent 建置的網站，屋主是凱哥（TOP SPACE 新竹共享辦公室經營者）。

## 基本資料

- 網址：https://top-space.com.tw/ （GitHub Pages，repo `Derek-tech-hub/topspace-site`，**public**）
- 後台：https://top-space.com.tw/admin.html （密碼向屋主索取；AES 加密存在頁面內）
- 本機資料夾：`/Users/lobster/topspace-site`（Hermes 專案「TOP SPACE 網站」）
- 技術棧：**純靜態 HTML + CSS + vanilla JS，沒有 build step、沒有框架、沒有 npm**。改完直接 push。
- 語言：繁體中文（台灣用語）。

## 資料流（重要）

```
訪客 → apply.html 表單 / 小幫手 → window.tsLead(type, data)  [assets/site.js]
     → POST 到 assets/config.js 的 sheetUrl（Google Apps Script）
     → Google 試算表分頁：名單 / TOP SPACE網站AI小幫手Q&A / 題庫
     → 同時 FormSubmit 寄一封備援信到 tradico.tw@gmail.com
```

- `assets/config.js`：`sheetUrl`、`sheetKey`、`email`、`line`、`TS_ADS_CONV`（Ads 轉換標籤，目前空）。
- Apps Script 正式程式（含金鑰）**不放在 repo**，本機在 `~/topspace-keys/apps-script.gs`；repo 只有去金鑰的 `tools/apps-script.example.gs`。改完要屋主貼到試算表的 Apps Script 並「部署 → 管理部署 → 編輯 → 新版本」才會生效。
- **兩把金鑰**：`PUBLIC_KEY`（在 `assets/config.js`，只能新增名單/待補題庫、讀題庫 `mode=kb`）；`SECRET_KEY`（只在 admin.html 以密碼 AES 加密，才能 `mode=leads|qa` 與改題庫）。不要把 SECRET_KEY 放進任何公開檔案。
- 本機（127.0.0.1 / localhost）`tsLead` 會直接 return 不送出，避免測試污染名單。
- 讀取（後台、小幫手題庫）走 JSONP：`sheetUrl?key=...&mode=qa|leads|kb&callback=fn`。

### 小幫手題庫優先順序

1. 試算表「題庫」分頁（狀態≠停用）→ **有資料就整個取代** `assets/kb.js` 的內建 20 題
2. 沒有 → 用 `assets/kb.js`
3. 再附加「TOP SPACE網站AI小幫手Q&A」分頁中狀態＝已上線的答案

### 後台 admin.html

分頁：名單（可搜尋、下載 CSV）／小幫手 Q&A（填答案→儲存並上線）／題庫管理（新增、編輯、停用）／已上線題庫（唯讀）。
密碼驗證：`crypto.subtle` PBKDF2→AES-GCM 解密 config；沒有 crypto.subtle 時（http）用內建 fallback。改密碼要找 Agent 重新產生密文。

## 內容規則（屋主明確要求，別改壞）

- **價格只寫年繳 NT$18,000（含稅）**。不可出現「月繳 1,500」「16,500」「平均 1,375/月」「簽約優惠折一個月」——優惠只在諮詢時口頭給。
- 押金 2 個月 NT$3,000（期滿退還）。
- **沒有市話**，網站上不放電話。
- 教室費用：A 平日 3,000／假日 3,500／整天 8,000・8,500；B 2,500／3,000／6,500・7,500；**D 與 A 相同**（已確認）；未稅、不含投影機（每台每時段 500）、發票稅金 5%、清潔費/押金 2,000。承租客戶 **95 折**。設備：麥克風 1、白板 1、無線網路、**不可飲食**。
- **教室 C 沒有出租**；平面圖上仍有 C，圖說有註明。
- **林森館不寫地址**（寫「新竹市區（地址由專人提供）」）；**竹北館＝籌備中**，不接申請（申請表選項沒有竹北、不寫「先卡位」）。
- 不放：大樓外觀照、門牌、營運主體公司名（屋主要求）、電話。
- 品牌紅主題 `data-theme="brand"`（logo 是紅方印 A 版）；`cool/warm/green` 是其他主題選項。
- 圖片一律壓縮：JPEG 1500px 寬、q78、progressive；原圖放 `raw/`（不進 git）。
- 公司名牌牆照片（`assets/img/clients-board.jpg`）是屋主同意公開的；其他客戶資料不可公開。

## 部署與驗證

```bash
cd ~/topspace-site
git add -A && git commit -m "..." && git push origin main     # → 約 1 分鐘後 GitHub Pages 更新
gh api repos/Derek-tech-hub/topspace-site/pages               # 看 https_enforced / 憑證狀態
curl -s https://top-space.com.tw/ | grep -c "<關鍵字>"        # 驗證線上真的有更新
```

本機預覽：`/usr/bin/ruby -run -e httpd . -p 8091 -b 0.0.0.0`（不要用 python http.server，區網會回 0 bytes）。

## 地雷（以前踩過的，不要再踩）

1. **CSS `display:flex` 會蓋掉 HTML `hidden` 屬性** → 任何自己設 display 的元素都要補 `[hidden]{display:none}`（小幫手關不掉就是這個原因）。
2. **改 CSS/JS 一定要把 `?v=N` +1**，否則屋主的瀏覽器還是舊的；HTML 也要提醒 Cmd+Shift+R。
3. **改完一定要跑點擊 QA**（用 browser_exec，別只截圖）：開→關→再開→按 X、每個 chip、送出表單、每頁 1440/390 無溢出、圖片 naturalWidth>0、無 `href="#"`、選單座標各頁一致。
4. **Apps Script 貼程式要全選覆蓋**（不然會 duplicate const 語法錯誤）；改完要「部署 → 管理部署 → 編輯 → 新版本」才會生效。
5. **未經屋主同意不要把 repo 改 public 或開 Pages**。上次直接公開被唸；他要求先本地測完、他點頭再上線。
6. **後台/名單/合約的個資**（手機、統編、身分證、銀行帳號）不可寫進 repo 或公開頁面。
7. 不要用 `python3 -m http.server` 做區網預覽；不要用系統 temp，暫存放 `~/.hermes/cache/scratch`。
8. 圖片太大或 logo 檔名沒變 → 快取；用 `?v=` 或換檔名。

## 已知待辦

- GA4（G-SYEQZTJSXF）已裝；事件 `line_nav`、`apply_submit` 需在 GA4「事件 → 近期事件」標成「重要事件」（屋主操作）。
- Google Ads（AW-947764074）已裝；帳號先前因未付款被暫停，解除後在 Ads 匯入 GA4 轉換或建立網站轉換（label 填進 `TS_ADS_CONV`）。
- Google 商家檔案未建（一個地址只能一個；若台中夥伴已有要申請管理權，不要新建）。
- 林森館照片/名牌待補；後台密碼待換。
- Google Search Console 已用 meta 驗證（`pzf3eRIjiQLZFY5L0JAemcOJdx2l6dgH5xPalW7s2cc`），sitemap 已提交待屋主確認。
