/* TOP SPACE 小幫手（A 版：題庫比對 + 先留名單）
   - 題庫在 assets/kb.js（window.TS_KB）
   - 客戶先填稱呼＋手機才開始問；名單與答不到的問題都寄到 tradico.tw@gmail.com
   - 答不到 → 自動寄一封「待補題庫」信件 → 之後補進 kb.js 就會答
   本機測試（127.0.0.1 / localhost）不會真的寄信，只印 console。 */
(function () {
  var CFG = {
    email: (window.TS_CONFIG && window.TS_CONFIG.email) || 'tradico.tw@gmail.com',
    line: (window.TS_CONFIG && window.TS_CONFIG.line) || 'https://lin.ee/TAobqTd',
    local: /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname)
  };
  var KB = window.TS_KB || [];
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* ---------- 送出資料 ---------- */
  function post(subject, fields) {
    var type = String(subject).replace('TOP SPACE 小幫手｜', '');
    window.tsLead(type, {
      name: fields['稱呼'] || '', phone: fields['手機'] || '', email: fields['Email'] || '',
      content: Object.keys(fields).filter(function (k) { return ['稱呼','手機','Email'].indexOf(k) < 0; })
        .map(function (k) { return k + '：' + fields[k]; }).join(' ｜ ')
    });
  }

  /* ---------- 比對 ---------- */
  function norm(s) { return (s || '').toLowerCase().replace(/[\s，。？！、,.?!：:；;（）()「」"'\-\/]/g, ''); }
  function match(text) {
    var t = norm(text), best = null, bestScore = 0;
    KB.forEach(function (item) {
      var s = 0;
      (item.kw || []).forEach(function (k) {
        var kk = norm(k);
        if (kk && t.indexOf(kk) > -1) s += kk.length + 1;
      });
      /* 後台新增的題目（或題目字面）用「連續 4 個字相同」也算中 */
      var qq = norm(item.q || '');
      if (qq.length >= 4 && t.length >= 4) {
        for (var i = 0; i <= t.length - 4; i++) {
          if (qq.indexOf(t.substr(i, 4)) > -1) { s += 8; break; }
        }
      }
      if (s > bestScore) { bestScore = s; best = item; }
    });
    return bestScore >= 2 ? { item: best, score: bestScore } : null;
  }

  /* ---------- DOM ---------- */
  var lead = ls('ts-lead') || null;
  var log = [];   // 對話紀錄
  var asked = ls('ts-asked') || {};
  var panel, body, chips, inputWrap, formWrap, unread = 0;

  function build() {
    var fab = el('button', 'ts-fab', '💬 <span>小幫手</span>');
    fab.type = 'button';
    fab.setAttribute('aria-label', '開啟線上小幫手');
    fab.addEventListener('click', toggle);
    document.body.appendChild(fab);
    window.__tsFab = fab;

    panel = el('div', 'ts-panel');
    panel.hidden = true;
    panel.innerHTML =
      '<div class="ts-head"><div><b>TOP SPACE 小幫手</b><div class="ts-sub">線上即時回覆 · 真人接手按一下</div></div>' +
      '<button class="ts-x" type="button" aria-label="關閉">✕</button></div>' +
      '<div class="ts-body"></div><div class="ts-chips"></div>' +
      '<div class="ts-input"><input type="text" placeholder="打字問問題…" aria-label="輸入問題"><button type="button">送出</button></div>';
    document.body.appendChild(panel);
    body = $('.ts-body', panel); chips = $('.ts-chips', panel); inputWrap = $('.ts-input', panel);
    $('.ts-x', panel).addEventListener('click', function () { panel.hidden = true; });
    var inp = $('input', inputWrap);
    $('button', inputWrap).addEventListener('click', function () { submitText(inp.value); inp.value = ''; });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { submitText(inp.value); inp.value = ''; } });
    inputWrap.hidden = true;
  }

  function toggle() {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      if (unread) { unread = 0; window.__tsFab.classList.remove('has-new'); }
      if (!body.childNodes.length) start();
      setTimeout(function () { var i = $('input', inputWrap); if (i) i.focus(); }, 60);
    }
  }

  function say(who, text) {
    log.push((who === 'me' ? '客戶：' : '小幫手：') + text);
    var m = el('div', 'ts-msg ' + who);
    m.textContent = text;
    body.appendChild(m); body.scrollTop = body.scrollHeight;
  }

  function setChips(list) {
    chips.innerHTML = '';
    list.forEach(function (c) {
      var b = el('button', 'ts-chip', c.label);
      b.type = 'button';
      b.addEventListener('click', c.fn);
      chips.appendChild(b);
    });
  }

  /* ---------- 流程 ---------- */
  function start() {
    if (lead) { greet(); return; }
    say('bot', '你好，我是 TOP SPACE 小幫手。\n開始前先留下稱呼與手機，答完如果有需要，我們的業務才能直接聯絡你。');
    formWrap = el('div', 'ts-form');
    formWrap.innerHTML =
      '<input type="text" name="name" placeholder="怎麼稱呼你（例：王先生）">' +
      '<input type="tel" name="phone" placeholder="手機（例：0912345678）">' +
      '<input type="email" name="email" placeholder="Email（選填）">' +
      '<button class="btn btn-primary" type="button">開始詢問</button>' +
      '<p class="note" style="margin:0;font-size:12px">資料只用於回覆你的問題，不會公開或提供第三方。</p>';
    body.appendChild(formWrap);
    inputWrap.hidden = true;
    $('button', formWrap).addEventListener('click', function () {
      var n = $('[name=name]', formWrap).value.trim();
      var p = $('[name=phone]', formWrap).value.trim();
      var e2 = $('[name=email]', formWrap).value.trim();
      if (!n || p.replace(/\D/g, '').length < 8) {
        $('.note', formWrap).textContent = '請填稱呼與手機（至少 8 碼），我們才回得了你。';
        return;
      }
      lead = { name: n, phone: p, email: e2 };
      ls('ts-lead', lead);
      window.tsLead('小幫手名單', { name: n, phone: p, email: e2 || '', content: '（小幫手留下的名單）' });
      formWrap.remove();
      log.push('名單：' + n + ' / ' + p + (e2 ? ' / ' + e2 : ''));
      greet();
    });
  }

  function greet() {
    say('bot', (lead && lead.name ? lead.name + ' 你好，' : '你好，') + '想問什麼？下面是最多人問的，也可以直接打字。');
    inputWrap.hidden = false;
    topics(8);
  }

  function topics(n) {
    var list = KB.slice(0, n).map(function (it) {
      return { label: it.q, fn: function () { ask(it.q, it); } };
    });
    if (KB.length > n) list.push({ label: '看更多題目（' + KB.length + ' 題）', fn: function () { topics(KB.length); } });
    list.push({ label: '直接找真人', fn: human });
    setChips(list);
  }

  function ask(q, item) {
    say('me', q);
    if (!item) {
      var m = match(q);
      if (m) item = m.item;
    }
    if (item) { answer(item); } else { unknown(q); }
  }

  function answer(item) {
    asked[item.id] = (asked[item.id] || 0) + 1; ls('ts-asked', asked);
    say('bot', item.a);
    var list = [];
    if (item.act === 'pricing') list.push({ label: '看方案與價格', fn: function () { location.href = 'pricing.html'; } });
    if (item.act === 'space') list.push({ label: '看教室與費用', fn: function () { location.href = 'space.html#fee'; } });
    if (item.act === 'resources') list.push({ label: '看創業資源頁', fn: function () { location.href = 'resources.html'; } });
    if (item.act === 'line') list.push({ label: '加 LINE 問細節', fn: function () { window.open(CFG.line, '_blank'); } });
    list.push({ label: '再問別的', fn: function () { say('bot', '還有什麼想問的？'); topics(6); } });
    list.push({ label: '直接找真人', fn: human });
    setChips(list);
  }

  function unknown(q) {
    say('bot', '這題我沒有把握，已經幫你留言給我們，真人看到會回你。\n想快一點也可以直接加 LINE。');
    var prev = ls('ts-unanswered') || [];
    if (!(q in asked)) { prev.push({ q: q, at: new Date().toISOString(), page: location.pathname.split('/').pop() }); ls('ts-unanswered', prev.slice(-50)); asked[q] = 1; ls('ts-asked', asked); }
    window.tsLead('待補題庫', {
      name: (lead && lead.name) || '', phone: (lead && lead.phone) || '', email: (lead && lead.email) || '',
      content: q
    });
    setChips([
      { label: '加 LINE 問（最快）', fn: function () { window.open(CFG.line, '_blank'); } },
      { label: '再問別的', fn: function () { say('bot', '還有什麼想問的？'); topics(6); } }
    ]);
  }

  function human() {
    say('bot', '好，幫你轉真人：\n① 點下面「加 LINE」，我們的帳號會直接開在手機裡\n② 也可以留問題，我們會用你留的手機回你');
    var unanswered = log.filter(function (l) { return l.indexOf('客戶：') === 0; }).map(function (l) { return l.replace('客戶：', ''); });
    window.tsLead('要轉真人', {
      name: (lead && lead.name) || '', phone: (lead && lead.phone) || '', email: (lead && lead.email) || '',
      content: (unanswered.join(' / ') || '（還沒問）').slice(0, 500)
    });
    setChips([
      { label: '加 LINE', fn: function () { window.open(CFG.line, '_blank'); } },
      { label: '留問題給我們回', fn: function () { say('bot', '請在下面打上你的問題，送出後我們會用你留的手機回覆。'); } }
    ]);
  }

  function submitText(txt) {
    txt = (txt || '').trim();
    if (!txt) return;
    if (!lead) { say('bot', '先留下稱呼與手機，我們才能回你。'); return; }
    ask(txt, null);
  }

  /* 從 Google 試算表載入「後台已上線」的題目（JSONP，不用 CORS） */
  function loadSheetKb() {
    var cfg = window.TS_CONFIG || {};
    if (!cfg.sheetUrl) return;
    window.__tsKbCb = function (d) {
      if (!d || !d.ok) return;
      var rows = d.rows || [];
      /* 舊版 Apps Script 的 mode=kb 只回 {q,a}（沒有 id），要當成 QA 附加題，不能覆蓋內建題庫 */
      var isBank = rows.length && rows[0].id !== undefined;
      if (!isBank) { (d.qaRows = (d.qaRows || []).concat(rows)); rows = []; }
      if (rows.length) {
        var live = rows.filter(function (r) { return String(r.status || '上線') !== '停用' && r.q && r.a; });
        if (live.length) {
          KB.length = 0;
          live.forEach(function (r, i) {
            var kw = String(r.kw || '').split(/[、,，;；\s]+/).filter(Boolean);
            KB.push({ id: r.id || ('sheet' + i), q: r.q, a: r.a, kw: kw, act: r.act || '' });
          });
        }
      }
      (d.qaRows || []).forEach(function (r, i) {
        if (!r.q || !r.a) return;
        if (KB.some(function (k) { return k.q === r.q; })) return;
        KB.push({ id: 'qa' + i, q: r.q, a: r.a, kw: [String(r.q).replace(/[\s，。？！、,.?!：:；;（）()【】]/g, '')] });
      });
    };
    var s = document.createElement('script');
    s.src = cfg.sheetUrl + '?mode=kb&key=' + encodeURIComponent(cfg.sheetKey || '') + '&callback=__tsKbCb';
    s.onerror = function () {};
    document.body.appendChild(s);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { build(); loadSheetKb(); });
  else { build(); loadSheetKb(); }
})();
