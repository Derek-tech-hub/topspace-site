/* 網站設定（全站共用）
   sheetUrl：Google Apps Script 網頁應用程式 URL（貼在這裡，名單就會自動寫進 Google 試算表）
   email：備援收件信箱（同時會用 FormSubmit 寄一份）
   line：LINE 官方帳號連結 */
window.TS_CONFIG = {
  sheetUrl: 'https://script.google.com/macros/s/AKfycbxkrH2bF9OSwb62nfjJyGYDtVFkJ3SUeSddHIMA2sOds3FTniwimkeKw9tEAjScNjC_/exec',
  sheetKey: 'tsp-b1177ce93b5f30b3',
  email: 'tradico.tw@gmail.com',
  line: 'https://lin.ee/TAobqTd'
};

/* Google Ads 轉換標籤：在 Ads 後台建立「網站轉換」後會拿到 AW-947764074/xxxxxxxx 這種字串，
   把對應的 key 填進來，該按鈕／事件就會回報轉換。
   key 可用：line_nav、line_fab、line_space、line_footer、line_blog、line_apply、line_resources、apply_submit、lead_線上申請表單、lead_小幫手名單、lead_要轉真人 */
window.TS_ADS_CONV = {
  // apply_submit: 'AW-947764074/XXXXXXXX',
  // line_nav: 'AW-947764074/YYYYYYYY'
};
