/** TOP SPACE 網站後端（Google Apps Script）
 *
 *  分頁：
 *    「名單」：線上申請表單、小幫手名單、要轉真人
 *    「TOP SPACE網站AI小幫手Q&A」：客戶問了但小幫手答不到的問題（累積，同題加次數）
 *    「題庫」：小幫手的正式題庫（後台可編輯，網站即時讀取）
 *
 *  POST
 *    {key, type:'待補題庫', content, name, phone, page}   → 寫入 Q&A 分頁
 *    {key, type:'回覆答案', q, ans}                        → 寫入答案、狀態「已上線」
 *    {key, type:'下線', q}                                 → 狀態「停用」
 *    {key, type:'題庫儲存', id?, q, kw, a, act}            → 新增／更新題庫一列
 *    {key, type:'題庫停用', id}                            → 題庫狀態設「停用」
 *    {key, type:'題庫啟用', id}                            → 題庫狀態設「上線」
 *    {key, type:'題庫刪除', id}                            → 從題庫分頁刪掉該列
 *    {key, type:'線上申請表單'|'小幫手名單'|'要轉真人', ...} → 寫入 名單
 *  GET ?key=***&mode=qa|leads|kb[&callback=fn]
 *
 *  改完程式：部署 → 管理部署 → 編輯 → 版本「新版本」→ 部署
 *  第一次啟用題庫：在編輯器選函式 seedKB → 執行（把 20 題預設寫進「題庫」分頁，只寫一次）
 *
 *  金鑰：PUBLIC_KEY 只能「新增」與讀題庫；SECRET_KEY 才能讀名單／改題庫（只存在後台）
 */
const SHEET_LEAD = '名單';
const SHEET_QA = 'TOP SPACE網站AI小幫手Q&A';
const SHEET_KB = '題庫';
const LEGACY_KEY = '***';  // 舊金鑰（過渡期用，之後可刪）
const PUBLIC_KEY = '<PUBLIC_KEY>';   // 放在網站 assets/config.js（只能寫入＋讀題庫）
const SECRET_KEY = '<SECRET_KEY>';   // 只在後台（admin.html 內以密碼加密）；可讀名單、改題庫

function doPost(e) {
  let data = {};
  try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  const k = String(data.key || '');
  const isSecret = (k === SECRET_KEY);
  if (!isSecret && k !== PUBLIC_KEY && k !== LEGACY_KEY) return ContentService.createTextOutput('bad key');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const type = String(data.type || '');
  if (type.indexOf('待補題庫') >= 0) addQA(ss, data);
  else if (type === '回覆答案' || type === '下線' || type === '題庫儲存' || type === '題庫停用' || type === '題庫啟用' || type === '題庫刪除') {
    if (!isSecret) return ContentService.createTextOutput('bad key');
    if (type === '回覆答案') setAnswer(ss, data.q, data.ans, '已上線');
    else if (type === '下線') setAnswer(ss, data.q, null, '停用');
    else if (type === '題庫儲存') saveKb(ss, data);
    else if (type === '題庫停用') setKbStatus(ss, data.id, '停用');
    else if (type === '題庫啟用') setKbStatus(ss, data.id, '上線');
    else if (type === '題庫刪除') deleteKb(ss, data.id);
  }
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
  const sh = ss.getSheetByName(SHEET_QA) || ss.insertSheet(SHEET_QA);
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

/* ---------- 題庫分頁 ---------- */
function kbSheet(ss) {
  let sh = ss.getSheetByName(SHEET_KB);
  if (!sh) sh = ss.insertSheet(SHEET_KB);
  if (sh.getLastRow() === 0) {
    sh.appendRow(['id', '題目（按鈕文字）', '關鍵字（用、分隔）', '答案', '按鈕動作', '狀態']);
    sh.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#f1f3f5');
    sh.setFrozenRows(1);
    sh.setColumnWidth(2, 260); sh.setColumnWidth(3, 300); sh.setColumnWidth(4, 520);
  }
  return sh;
}

function saveKb(ss, data) {
  const sh = kbSheet(ss);
  const id = String(data.id || '').trim() || ('q' + Date.now());
  const row = [id, data.q || '', data.kw || '', data.a || '', data.act || '', data.status || '上線'];
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]).trim() === id) { sh.getRange(i + 1, 1, 1, 6).setValues([row]); return; }
  }
  sh.appendRow(row);
}

function setKbStatus(ss, id, status) {
  const sh = ss.getSheetByName(SHEET_KB);
  if (!sh) return;
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]).trim() === String(id || '').trim()) { sh.getRange(i + 1, 6).setValue(status); return; }
  }
}

function deleteKb(ss, id) {
  const sh = ss.getSheetByName(SHEET_KB);
  if (!sh) return;
  const vals = sh.getDataRange().getValues();
  for (let i = vals.length - 1; i >= 1; i--) {
    if (String(vals[i][0]).trim() === String(id || '').trim()) sh.deleteRow(i + 1);
  }
}

function readKb(ss) {
  const sh = ss.getSheetByName(SHEET_KB);
  const rows = [];
  if (!sh || sh.getLastRow() < 2) return rows;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues();
  v.forEach(function (r) {
    if (!String(r[0]).trim()) return;
    rows.push({ id: String(r[0]), q: String(r[1]), kw: String(r[2]), a: String(r[3]), act: String(r[4]), status: String(r[5] || '上線') });
  });
  return rows;
}

/* 第一次啟用：把預設 20 題寫進「題庫」分頁（已有資料就不動） */
function seedKB() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = kbSheet(ss);
  if (sh.getLastRow() > 1) return;
  SEED_KB.forEach(function (r) { sh.appendRow(r); });
}

const SEED_KB = [
 [
  "industry",
  "我的行業可以用這個地址登記嗎？",
  "行業、營業項目、能不能、可以登記、可以做、餐飲、補習班、醫療、製造、特許、營業登記、適不適合",
  "大部分一般行業都可以。\n但涉及場地、許可或主管機關特別要求的（餐飲、補習班、醫療、製造等）要個案確認。\n把你的營業項目傳給我們，我們直接跟你說能不能辦。",
  "line",
  "上線"
 ],
 [
  "legal",
  "借址登記合法嗎？",
  "合法、違法、合法嗎、會不會被查、查稅、國稅局查、風險",
  "合法，但有三個前提：\n① 地址有合法使用權源\n② 符合土地使用分區與建物用途\n③ 有真實營運事實\n我們會提供租賃契約、地址使用同意書與房屋稅單影本，供你送件使用。",
  "line",
  "上線"
 ],
 [
  "price",
  "一年多少錢？有優惠嗎？",
  "多少錢、費用、價格、年繳、收費、貴、便宜、優惠、折扣、一年、月",
  "新竹市館只提供年繳：一年 NT$18,000（含稅），一年一期一次付清。\n押金 2 個月 NT$3,000（期滿退還）。\n當月／當季若有優惠，於諮詢或簽約時告知。",
  "line",
  "上線"
 ],
 [
  "docs",
  "簽約要準備什麼文件？",
  "文件、準備什麼、要帶什麼、證件、身分證、大小章、資料、簽約要",
  "跟我們簽約只要 4 樣：\n① 公司／行號名稱（未設立附名稱預查核定書）\n② 統一編號（已設立）\n③ 負責人身分證影本\n④ 聯絡方式與發票寄送地址\n其他設立送件文件（章程、資本額等）是之後交給會計師的，簽約時不用。",
  "pricing",
  "上線"
 ],
 [
  "deposit",
  "押金多少？會退嗎？",
  "押金、保證金、會退、退費、退還",
  "押金是 2 個月，NT$3,000。\n租期屆滿、沒有欠費，扣除必要費用後退還。押金不能抵租金。",
  "",
  "上線"
 ],
 [
  "newco",
  "公司還沒設立，可以先簽嗎？",
  "還沒設立、未設立、還沒開公司、先簽、名稱預查、預查、新成立、剛要開",
  "可以。先用「名稱預查核定書」就可以簽，不用等公司設立完成。\n名稱預查、營業項目、資本額這些也可以先問，確認可行再決定。",
  "",
  "上線"
 ],
 [
  "visit",
  "需要本人到現場嗎？",
  "到場、本人、現場、參觀、看場地、預約看、約時間、去看",
  "建議來看一次，環境、信箱區、洽談區親眼看最準。平日上午都可以約。\n如果不在新竹，也可以先線上談、文件用寄的。",
  "line",
  "上線"
 ],
 [
  "bank",
  "銀行開戶可以用這個地址嗎？",
  "銀行、開戶、照會、勘查、公司戶",
  "多數銀行可以受理，但部分分行會要求實地勘查或補充說明。\n我們可以配合提供地址文件與現場確認，實際依各銀行規定。",
  "",
  "上線"
 ],
 [
  "classroom",
  "想借教室，怎麼收費？",
  "教室、租教室、場地、租借、會議室、租場地、上課、講座、說明會",
  "教室 A：平日一個時段（4 小時）NT$3,000、假日 NT$3,500，整天 8,000／8,500。\n教室 B：平日 NT$2,500、假日 NT$3,000，整天 6,500／7,500。\n教室 D 目前公告同教室 A。以上未稅、不含投影機（每台每時段 500 元），開立發票另加 5%，押金／清潔費 2,000 元。\n借址登記承租客戶享 95 折。",
  "space",
  "上線"
 ],
 [
  "classroom-cap",
  "教室可以坐多少人？有哪些設備？",
  "多少人、人數、容納、設備、投影機、白板、麥克風、冷氣、桌椅、無線網路、wifi、飲食",
  "教室 A：含桌椅 65 人／純椅子 130 人\n教室 B：含桌椅 30 人／純椅子 60 人\n教室 D：含桌椅 65 人／純椅子 130 人\n設備：麥克風 1 支、白板 1 面、無線網路；**教室內不可飲食**。投影機另計（每台每時段 500 元）。",
  "space",
  "上線"
 ],
 [
  "mail",
  "可以收信嗎？掛號怎麼通知？",
  "收信、信件、掛號、公文、包裹、郵件、代收",
  "可以。掛號與政府公文到件會通知你（電話或 LINE），不用擔心漏收重要文件。\n需要轉寄可以再跟我們說。",
  "",
  "上線"
 ],
 [
  "zhubei",
  "竹北館什麼時候開？",
  "竹北、竹北館、什麼時候開、籌備",
  "竹北館籌備中，地址與方案確定後會公告。",
  "",
  "上線"
 ],
 [
  "linsen",
  "林森館在哪裡？",
  "林森、林森館、另一個館、第二個",
  "林森館同屬 TOP SPACE 新竹館體系，地址由專人提供（不對外公開在網路上）。\n想參觀請先預約。",
  "line",
  "上線"
 ],
 [
  "invoice",
  "可以開統編發票嗎？",
  "統編、發票、開統編、收據、報帳",
  "可以開立發票。借址登記的年費含稅；教室租借未稅，開立發票另加 5%。",
  "",
  "上線"
 ],
 [
  "cancel",
  "中途想解約怎麼辦？",
  "解約、中途、不租了、退租、違約、提前",
  "合約未屆滿中途解約，當期租金及押金作為違約金，退還未使用期間的租金。\n另外記得在合約終止前把經濟部與國稅局的登記地址遷出。",
  "",
  "上線"
 ],
 [
  "term",
  "合約期間多久？",
  "合約、期間、多久、幾年、租期、一年、續約",
  "一期 12 個月，期滿想延長再另訂契約。",
  "",
  "上線"
 ],
 [
  "scope",
  "營業項目寫太少，之後可以加嗎？",
  "營業項目、所營事業、加營業項目、變更、增加項目",
  "可以，但要另外辦「所營事業變更登記」，會多一道流程。\n所以名稱預查時一次想清楚比較省事。",
  "",
  "上線"
 ],
 [
  "accounting",
  "記帳、報稅你們有做嗎？",
  "記帳、報稅、會計師、事務所、稅務申報、代辦、設立代辦",
  "我們不做記帳與稅務申報，也不做設立代辦。\n需要時我們會轉介合作的新竹記帳士事務所（晉業），實際費用由他們報價。",
  "resources",
  "上線"
 ],
 [
  "partner",
  "有配合的記帳士嗎？",
  "配合、合作、記帳士、推薦、介紹",
  "有，新竹市配合的是「晉業稅務記帳士事務所」，做公司／行號設立登記、記帳、稅務申報與財務規劃。\n我們的創業資源頁有連結。",
  "resources",
  "上線"
 ],
 [
  "included",
  "方案包含什麼？不包含什麼？",
  "包含、有什麼、方案內容、服務內容、不包含、名牌、洽談區",
  "包含：登記用租賃契約、地址使用同意書、房屋稅單影本、公司名牌、信件代收與通知、洽談區預約、教室租借 95 折、設立流程諮詢。\n不包含：專屬辦公座位、電話專線與電話秘書、設立代辦、記帳報稅、商標與特許申請。",
  "pricing",
  "上線"
 ]
];

function doGet(e) {
  const p = (e && e.parameter) || {};
  const cb = p.callback || '';
  function out(obj) {
    const json = JSON.stringify(obj);
    if (cb) return ContentService.createTextOutput(cb + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
    return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
  }
  const k = String(p.key || '');
  const isSecret = (k === SECRET_KEY);
  if (!isSecret && k !== PUBLIC_KEY && k !== LEGACY_KEY) return out({ ok: false, error: 'bad key' });
  const mode = p.mode || 'qa';
  if ((mode === 'leads' || mode === 'qa') && !isSecret) return out({ ok: false, error: 'bad key' });
  const ss = SpreadsheetApp.getActiveSpreadsheet();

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
    return out({
      ok: true,
      rows: readKb(ss),
      qaRows: rows.filter(function (r) { return String(r.status) === '已上線' && String(r.ans || '').trim(); })
        .map(function (r) { return { q: String(r.q), a: String(r.ans) }; })
    });
  }
  return out({ ok: true, rows: rows });
}
