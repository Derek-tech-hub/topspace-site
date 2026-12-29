# TOP SPACE 新竹共享辦公室｜官方網站

- 正式網址：**https://top-space.com.tw/**
- 後台：**https://top-space.com.tw/admin.html**（密碼向凱哥索取）
- 主機：GitHub Pages（repo：`Derek-tech-hub/topspace-site`，public）
- 網域：`top-space.com.tw`（GoDaddy；DNS：A @ → `185.199.108.153` `.109` `.110` `.111`；CNAME www → `derek-tech-hub.github.io`；HTTPS 已強制）
- 本機資料夾：`/Users/lobster/topspace-site`（Hermes 專案「TOP SPACE 網站」）

## 網站是什麼

TOP SPACE（新竹市東區勝利路126號2樓）的官網，兩條業務：

1. **借址登記**：年繳 NT$18,000（含稅），押金 2 個月 NT$3,000。新竹市館（勝利路）、林森館（不公開地址）、竹北館（籌備中）
2. **教室租借**：教室 A／B／D，平日／假日／整天包場，承租客戶 95 折

其他：創業資源頁、最新消息（每週文章）、線上申請表單、網站小幫手（右下角，劇本式 Q&A）、後台（名單／Q&A／題庫）。

## 檔案結構

```
index.html          首頁
pricing.html        方案與價格
space.html          空間租借（費用表、教室照片、平面圖）
resources.html      創業資源（流程、文件檢查表、補助、合作夥伴）
faq.html            常見問題
blog.html           最新消息　+ article-1.html（文章範本）
apply.html          線上申請表單
contact.html        聯絡我們
admin.html          後台（有密碼；分頁：名單／小幫手 Q&A／題庫）
assets/style.css    全站樣式（CSS 變數、4 組主題，預設 brand 品牌紅）
assets/site.js      選單 active、tsTrack 追蹤、tsLead 送出
assets/kb.js        小幫手離線備援題庫（20 題；線上以試算表「題庫」分頁為準）
assets/assistant.js 小幫手（關鍵字比對、名單、待補題庫、讀試算表題庫）
assets/config.js    sheetUrl / sheetKey（公開金鑰）/ email / line / TS_ADS_CONV
assets/img/         logo、照片、平面圖、favicon、icons/
docs/competitor-ads-keywords.md  同業廣告與關鍵字清單
tools/apps-script.example.gs     Apps Script 範例（金鑰用佔位）
raw/                原始素材照片（不進 git）
README.md / AGENTS.md
```

**不在 repo 的檔案**：Apps Script 正式程式（含金鑰）在 `~/topspace-keys/apps-script.gs`。

## 資料怎麼跑

| 來源 | 去哪裡 |
|---|---|
| 線上申請表單 | 試算表「名單」分頁（+ 信件備援到 tradico.tw@gmail.com）|
| 小幫手留名單／要轉真人 | 「名單」分頁 |
| 小幫手答不到的問題 | 「TOP SPACE網站AI小幫手Q&A」分頁（同題累加次數）|
| 後台 Q&A 填答案按「儲存並上線」 | 寫回 Q&A 分頁，小幫手下次載入就答得到 |
| 後台「題庫」編輯（編輯題庫 → 完成編輯）| 寫回「題庫」分頁（小幫手主要題庫，覆蓋內建 20 題）|

- 試算表在 `tradico.tw@gmail.com` 的 Google 雲端硬碟。
- 兩把金鑰：**公開金鑰**（`assets/config.js`，只能寫入名單＋讀題庫）、**密鑰**（只在 admin.html 以密碼 AES 加密，才能讀名單／改題庫）。
- 第一次啟用題庫：Apps Script 執行 `seedKB`（已執行過，20 題已在「題庫」分頁）。

## 日常操作（不用寫程式）

- **看名單 / 回覆小幫手問題 / 改題庫** → 後台 admin.html
  - 題庫：按「編輯題庫」整表可編輯 → 改完按「完成編輯」一次儲存（約 1 分鐘生效）；每列可停用/啟用；「＋新增一題」
  - Q&A：客戶答不到的問題 → 寫答案 → 「儲存並上線」
- **改網站文字** → 找 Agent（或自己改 html → commit → push）
- **本機預覽**：`cd ~/topspace-site && /usr/bin/ruby -run -e httpd . -p 8091 -b 0.0.0.0` → http://127.0.0.1:8091/
- **改完看不到變化**：CSS/JS 網址後面有 `?v=N`，改版要把 N +1；HTML 請 Cmd+Shift+R

## 上線 / 回滾

- 每次 `git push` 都是版本快照，GitHub 永久保留。
- 退回舊版：跟 Agent 說「退回上一個版本」或指定 commit，Agent 用 `git revert` 處理。
- 看歷史：`git log --oneline`

## 設定與追蹤現況（2026-12）

| 項目 | 狀態 |
|---|---|
| GA4 | 已裝 `G-SYEQZTJSXF`（9 個公開頁；後台不裝）|
| Google Ads | 已裝 `AW-947764074`（轉換標籤待填 `assets/config.js` 的 `TS_ADS_CONV`）|
| Search Console | meta 驗證已加（`pzf3eRIjiQLZFY5L0JAemcOJdx2l6dgH5xPalW7s2cc`），sitemap 已提交 |
| Google 商家檔案 | 未建立（一個地址只能一個；若台中夥伴已有要申請管理權）|
| LINE 官方帳號 | `https://lin.ee/TAobqTd`（全站 6 個入口）|
| 線上申請表單 | 送試算表＋FormSubmit 信件備援 |

## 待辦

- [ ] Ads 帳號解除暫停後：GA4 事件 `line_nav`、`apply_submit` 標成「重要事件」→ Ads 匯入為轉換
- [ ] Google 商家檔案
- [ ] 後台密碼更換（目前 `topspace2026`）
- [ ] 林森館照片／名牌；竹北館仍籌備中
- [ ] 每週一篇文章（最新消息）：AI 起草 → 凱哥審 → push
- [ ] 每月查同業廣告（見 docs/competitor-ads-keywords.md）→ 可做成 skill
