# TOP SPACE 新竹共享辦公室｜官方網站

- 正式網址：https://top-space.com.tw/
- 後台：https://top-space.com.tw/admin.html （密碼請洽凱哥）
- 主機：GitHub Pages（repo：`Derek-tech-hub/topspace-site`，public）
- 網域：`top-space.com.tw`（GoDaddy，DNS：A @ → GitHub Pages 4 個 IP；CNAME www → `derek-tech-hub.github.io`）

## 網站是什麼

TOP SPACE（新竹市東區勝利路126號2樓）的官網，兩個主要業務：

1. **借址登記**（公司登記地址）：年繳 NT$18,000（含稅），押金 2 個月 NT$3,000。新竹市館（勝利路）、林森館（不公開地址）、竹北館（籌備中）
2. **教室租借**：教室 A／B／D，平日／假日／整天包場，承租客戶 95 折

另外有：創業資源頁（流程、文件檢查表、補助連結、合作記帳士）、最新消息（每週文章）、線上申請表單、**網站小幫手**（右下角，劇本式 Q&A）、**後台**（名單／Q&A／題庫）。

## 檔案結構

```
index.html          首頁
pricing.html        方案與價格
space.html          空間租借（費用表、教室照片、平面圖）
resources.html      創業資源
faq.html            常見問題
blog.html           最新消息　+ article-1.html
apply.html          線上申請表單
contact.html        聯絡我們
admin.html          後台（有密碼）
assets/style.css    全站樣式（CSS 變數、4 組主題，預設 brand 品牌紅）
assets/site.js      選單 active、tsTrack 追蹤、tsLead 送出
assets/kb.js        小幫手「內建」題庫（20 題，試算表題庫空的時候才用）
assets/assistant.js 小幫手（關鍵字比對、名單、待補題庫）
assets/config.js    sheetUrl / sheetKey / email / line / TS_ADS_CONV
assets/img/         logo、照片、平面圖、favicon、icons/
tools/apps-script.example.gs  Apps Script 範例（金鑰已用 <PUBLIC_KEY>/<SECRET_KEY> 取代；正式版含金鑰，不放 repo）
raw/                原始素材照片（不進 git）
```

## 資料怎麼跑

| 來源 | 去哪裡 |
|---|---|
| 線上申請表單 | 小幫手名單 → Google 試算表「名單」分頁（+ 信件備援到 tradico.tw@gmail.com）|
| 小幫手留名單 | 「名單」分頁 |
| 小幫手答不到的問題 | 「TOP SPACE網站AI小幫手Q&A」分頁（同題會累加次數）|
| 後台填答案按「儲存並上線」 | 寫回 Q&A 分頁，小幫手下次載入就答得到 |
| 後台「題庫管理」改的題目 | 「題庫」分頁（小幫手主要題庫，會覆蓋內建 20 題）|

- Apps Script 網址與密鑰在 `assets/config.js`（`sheetUrl`、`sheetKey`）。
- 後台密碼用 AES 加密存在 `admin.html` 裡（明文密碼不在檔案中）。

## 日常操作

- **看名單／回覆小幫手問題／改題庫**：開後台 → 三個分頁（名單、小幫手 Q&A、題庫管理）
- **改網站文字**：改對應 `.html` → `git commit` → `git push` → 約 1 分鐘 GitHub Pages 自動更新
- **本機預覽**：`cd ~/topspace-site && /usr/bin/ruby -run -e httpd . -p 8091 -b 0.0.0.0`，開 http://127.0.0.1:8091/
- **改完檔案看不到變化**：CSS/JS 網址後面有 `?v=N`，改版要把 N +1；HTML 本身請 Cmd+Shift+R

## 上線 / 回滾

- 每次 `git push` 都是一個版本快照，GitHub 保留全部歷史。
- 要退回某個版本：跟 Agent 說「退回上一個版本」或「退回 <commit 訊息> 那版」，Agent 會用 `git revert`（保留歷史、最安全）處理。
- 看歷史：`git log --oneline` 或在 GitHub repo 的 Commits 頁。

## 待辦（2026-12 現況）

- [ ] 教室 D 已確認與教室 A 同價同人數（已更新）
- [ ] 林森館照片／名牌之後補
- [ ] 竹北館仍籌備中（不接申請）
- [ ] GA4 事件（line_nav、apply_submit）待 GA4 介面出現後標記為「重要事件」
- [ ] Google Ads 帳號待解除暫停後設定轉換（AW-947764074 已裝）
- [ ] Google 商家檔案（新竹市東區勝利路126號2樓）尚未建立
- [ ] 後台密碼建議更換
