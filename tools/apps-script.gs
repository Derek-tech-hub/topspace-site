/** TOP SPACE 網站後端（Google Apps Script）— 完整版
 *
 *  分頁：
 *    「名單」：線上申請表單、小幫手名單、要轉真人
 *    「TOP SPACE網站AI小幫手Q&A」：客戶問了但小幫手答不到的問題（累積，同題加次數）
 *
 *  端點：
 *    POST {key, type:'待補題庫', content, name, phone, page}   → 寫入 Q&A 分頁
 *    POST {key, type:'回覆答案', q, ans}                        → 寫入答案並把狀態設為「已上線」
 *    POST {key, type:'下線', q}                                 → 狀態設「停用」（小幫手就不再答）
 *    POST {key, type:'線上申請表單'|'小幫手名單'|'要轉真人', ...} → 寫入 名單 分頁
 *    GET  ?key=***&mode=qa     → Q&A 全部
 *    GET  ?key=***&mode=leads  → 名單（最近 500 筆）
 *    GET  ?key=***&mode=kb     → 已上線的題目（後台／小幫手用）
 *    GET  ...&callback=fn      → JSONP 格式（跨網域讀取用）
 *
 *  改完程式：部署 → 管理部署 → 編輯 → 版本「新版本」→ 部署
 */
const SHEET_LEAD = '名單';
const SHEET_QA = 'TOP SPACE網站AI小幫手Q&A';
const KEY = '***';

function doPost(e) {
  let data = {};
  try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  if (KEY && data.key !== KEY) return ContentService.createTextOutput('bad key');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const type = String(data.type || '');
  if (type.indexOf('待補題庫') >= 0) addQA(ss, data);
  else if (type === '回覆答案') setAnswer(ss, data.q, data.ans, '已上線');
  else if (type === '下線') setAnswer(ss, data.q, null, '停用');
  else addLead(ss, data);
  return ContentService.createTextOutput('ok');
}

function addLead(ss, data) {
  const sh = ss.getSheetByName(SHEET_LEAD) || ss.insertSheet(SHEET_LEAD);
  if (sh.getLastRow() === 0) {
    sh.appendRow(['時間', '類型', '稱呼', '公司名稱', '統一編號', '手機', 'Email', '內容', '來源頁']);
    sh.getRange(1, 1, 1, 9).setFontWeight('bold').setBackground('#f1f3f5');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 150); sh.setColumnWidth(8, 520); sh.setColumnWidth(9, 120);
  }
  sh.appendRow([new Date(), data.type || '', data.name || '', data.company || '', data.taxid || '',
    data.phone || '', data.email || '', data.content || '', data.page || '']);
}

function addQA(ss, data) {
  let sh = ss.getSheetByName(SHEET_QA) || ss.insertSheet(SHEET_QA);
  if (sh.getLastRow() === 0) {
    sh.appendRow(['最後時間', '客戶問的問題', '次數', '稱呼', '手機', '來源頁', '狀態', '我們回的答案']);
    sh.getRange(1, 1, 1, 8).setFontWeight('bold').setBackground('#f1f3f5');
    sh.setFrozenRows(1);
    sh.setColumnWidth(2, 420); sh.setColumnWidth(8, 420);
  }
  const q = String(data.content || '').trim().slice(0, 200);
  if (!q) return;
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][1]).trim() === q) {
      sh.getRange(i + 1, 1).setValue(new Date());
      sh.getRange(i + 1, 3).setValue((Number(vals[i][2]) || 1) + 1);
      return;
    }
  }
  sh.appendRow([new Date(), q, 1, data.name || '', data.phone || '', data.page || '', '待回覆', '']);
}

function setAnswer(ss, q, ans, status) {
  const sh = ss.getSheetByName(SHEET_QA);
  if (!sh) return;
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][1]).trim() === String(q || '').trim()) {
      if (ans !== null) sh.getRange(i + 1, 8).setValue(String(ans).slice(0, 600));
      sh.getRange(i + 1, 7).setValue(status);
      sh.getRange(i + 1, 1).setValue(new Date());
      return;
    }
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const cb = p.callback || '';
  function out(obj) {
    const json = JSON.stringify(obj);
    if (cb) return ContentService.createTextOutput(cb + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
    return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
  }
  if (KEY && p.key !== KEY) return out({ ok: false, error: 'bad key' });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const mode = p.mode || 'qa';

  if (mode === 'leads') {
    const sh = ss.getSheetByName(SHEET_LEAD);
    const rows = [];
    if (sh && sh.getLastRow() > 1) {
      const v = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
      v.slice(-500).forEach(function (r) {
        rows.push({ at: r[0], type: r[1], name: r[2], company: r[3], taxid: r[4], phone: r[5], email: r[6], content: r[7], page: r[8] });
      });
    }
    return out({ ok: true, rows: rows });
  }

  const sh = ss.getSheetByName(SHEET_QA);
  const rows = [];
  if (sh && sh.getLastRow() > 1) {
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues();
    v.forEach(function (r) {
      rows.push({ at: r[0], q: r[1], n: r[2], name: r[3], phone: r[4], page: r[5], status: r[6], ans: r[7] });
    });
  }
  if (mode === 'kb') {
    const kb = rows.filter(function (r) { return String(r.status) === '已上線' && String(r.ans || '').trim(); })
      .map(function (r) { return { q: String(r.q), a: String(r.ans) }; });
    return out({ ok: true, rows: kb });
  }
  return out({ ok: true, rows: rows });
}
