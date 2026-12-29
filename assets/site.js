
/* 樣式切換：只改 CSS 變數，不動版面 —— 示範「改樣子不用重做」 */
(function(){
  var root=document.documentElement;
  var saved=localStorage.getItem('ts-theme')||root.getAttribute('data-theme')||'brand';
  root.setAttribute('data-theme',saved);
  function mark(){document.querySelectorAll('.sw').forEach(function(b){
    b.classList.toggle('on',b.dataset.set===root.getAttribute('data-theme'));});}
  document.addEventListener('click',function(e){
    var b=e.target.closest('.sw'); if(!b) return;
    root.setAttribute('data-theme',b.dataset.set);
    localStorage.setItem('ts-theme',b.dataset.set); mark();
  });
  mark();


  /* 目前頁面選單標記（避免看起來像選單在跳） */
  (function(){
    var p=(location.pathname.split('/').pop()||'index.html');
    document.querySelectorAll('.nav-links a').forEach(function(a){
      var h=a.getAttribute('href');
      if(h===p || (p==='article-1.html' && h==='blog.html')) a.classList.add('on');
    });
  })();

  /* 轉換追蹤：正式上線時把 gtag 換成你的 Google Ads / GA4 轉換 ID */
  window.tsTrack = function(action){
    if (typeof window.gtag === 'function') {
      window.gtag('event', action, { event_category: 'lead' });
      var conv = (window.TS_ADS_CONV || {})[action];
      if (conv) window.gtag('event', 'conversion', { send_to: conv });
    }
    console.log('[track]', action);   // 示範版：只印到 console
  };
  document.addEventListener('click', function(e){
    var t = e.target.closest('[data-track]');
    if (t) window.tsTrack(t.dataset.track);
  });

  // 線上申請表單送出時記一筆轉換（Google Ads 上線後在 gtag 設定 AW 轉換 ID）
  var af=document.getElementById('apply-form');
  if(af){af.addEventListener('submit',function(){window.tsTrack('apply_submit');});}

  // 示範表單：不送出
  var f=document.getElementById('demo-form');
  if(f){f.addEventListener('submit',function(ev){ev.preventDefault();
    window.tsTrack('form_submit');
    var m=document.getElementById('form-msg');
    if(m){m.textContent='這是示範版，表單尚未連接。正式版會寄到你的信箱並發 LINE 通知。';}
  });}
})();

  /* ---------- 名單送出（Google 試算表 + 信件備援） ---------- */
  window.tsLead = function(type, data){
    data = data || {};
    var cfg = window.TS_CONFIG || {};
    var payload = Object.assign({ key: (window.TS_CONFIG || {}).sheetKey || '', type: type, page: (location.pathname.split('/').pop() || 'index.html') }, data);
    if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) { console.log('[lead·本機不送出]', type, payload); return; }
    if (cfg.sheetUrl) {
      try { fetch(cfg.sheetUrl, { method:'POST', mode:'no-cors', keepalive:true,
        headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(payload) }); } catch(e){}
    }
    if (cfg.email) {
      try { fetch('https://formsubmit.co/ajax/' + cfg.email, { method:'POST', keepalive:true,
        headers:{'Content-Type':'application/json','Accept':'application/json'},
        body: JSON.stringify(Object.assign({_subject:'TOP SPACE 網站｜' + type, _captcha:'false'}, payload)) }).catch(function(){}); } catch(e){}
    }
    if (window.tsTrack) window.tsTrack('lead_' + type);
  };
