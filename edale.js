/* 에데일 반응 기록: 방문(view), 관심 클릭(want), 이유(reason)만 남깁니다. 이름·연락처는 받지 않습니다. */
(function () {
  'use strict';
  var PAGES = ['index', 'toner', 'serum', 'cream', 'cleanser', 'paper'];
  var NAMES = { toner: '데일리 컴포트 토너', serum: '데일리 컴포트 세럼', cream: '데일리 컴포트 크림', cleanser: '데일리 컴포트 클렌저', paper: '마 기름종이' };
  var REASONS = [
    ['tight', '속당김이 고민이라서'], ['light', '무거운 제품이 싫어서'], ['ingredient', '성분이 마음에 들어서'],
    ['price', '가격이 괜찮아 보여서'], ['design', '용기가 마음에 들어서']
  ];
  /* 제품마다 첫 두 이유만 다릅니다. */
  var OWN = {
    cleanser: [['tight', '세안 뒤 당김이 고민이라서'], ['light', '뽀득한 세안이 싫어서']],
    paper: [['oily', '번들거림이 고민이라서'], ['light', '덧바르기 번거로워서']]
  };
  var MATERIAL = { paper: '재질이 마음에 들어서' };
  var CURIOUS = ['curious', '그냥 궁금해서 눌러봤어요'];
  var page = document.body.getAttribute('data-page');
  if (PAGES.indexOf(page) < 0) return;
  /* 예전 깃허브 주소는 새 주소로 넘어가므로 기록하지 않습니다. */
  if (location.hostname === 'lim6945.github.io') return;

  var mem = {};
  function store(kind) {
    return {
      get: function (k) { try { return window[kind].getItem(k); } catch (e) { return mem[kind + k] || null; } },
      set: function (k, v) { try { window[kind].setItem(k, v); } catch (e) { mem[kind + k] = v; } },
      del: function (k) { try { window[kind].removeItem(k); } catch (e) { delete mem[kind + k]; } }
    };
  }
  var ses = store('sessionStorage'), loc = store('localStorage');
  var q = new URLSearchParams(location.search);

  /* 내 방문 빼기: 주소 끝에 ?me=1 (다시 세려면 ?me=0) */
  if (q.get('me') === '1') loc.set('edale_me', '1');
  if (q.get('me') === '0') loc.del('edale_me');
  var isMe = loc.get('edale_me') === '1';

  /* 방문 한 번을 묶는 임의 번호. 탭을 닫으면 사라집니다. */
  var sid = ses.get('edale_sid'), first = ses.get('edale_first');
  if (!sid) {
    sid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
    first = loc.get('edale_seen') ? '0' : '1';
    ses.set('edale_sid', sid); ses.set('edale_first', first); loc.set('edale_seen', '1');
  }

  /* 유입 경로: 링크 끝의 ?from= 값. 처음 들어온 값을 그 방문 동안 유지합니다. */
  var src = ses.get('edale_from');
  if (!src) {
    var f = (q.get('from') || '').trim().toLowerCase();
    src = /^[a-z0-9_-]{1,30}$/.test(f) ? f : 'direct';
    ses.set('edale_from', src);
  }

  var cfg = window.EDALE_CONFIG || {}, url = String(cfg.url || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, ''), key = String(cfg.key || '').trim();
  function isSecret(k) {
    if (/^sb_secret_/.test(k)) return true;
    try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch (e) { return false; }
  }
  var ready = /^https:\/\//.test(url) && !!key && !isSecret(key);
  if (key && isSecret(key)) console.error('[edale] secret 키가 들어 있어 기록을 멈췄어요. 공개 키로 바꾸고, 이 키는 Supabase에서 새로 발급하세요.');

  function track(name, value) {
    if (!ready || isMe || navigator.webdriver && !window.EDALE_TEST) return;
    var h = { 'Content-Type': 'application/json', apikey: key, Prefer: 'return=minimal' };
    if (/^eyJ/.test(key)) h.Authorization = 'Bearer ' + key;
    try {
      fetch(url + '/rest/v1/edale_events', {
        method: 'POST', headers: h, keepalive: true,
        body: JSON.stringify({ session_id: sid, event_name: name, page: page, value: value || null, source: src, device: window.innerWidth <= 760 ? 'mobile' : 'desktop', is_first: first === '1' })
      }).then(function (r) { if (!r.ok) console.error('[edale] 기록 실패:', r.status); }, function () { console.error('[edale] 기록 실패: 연결 안 됨'); });
    } catch (e) { /* 기록이 안 돼도 화면은 그대로 */ }
  }
  track('view');

  /* 표시는 ?me=1 링크로 열었을 때만. 그 뒤로는 표시 없이 기록만 하지 않습니다. */
  if (isMe && q.get('me') === '1') {
    var tag = document.createElement('div'); tag.className = 'ed-me'; tag.textContent = '내 방문은 기록하지 않아요'; document.body.appendChild(tag);
  }

  /* 나오면 써볼래요 */
  var btns = [].slice.call(document.querySelectorAll('[data-want]'));
  if (!btns.length) return;
  var item = btns[0].getAttribute('data-want'), dlg;
  function el(t, txt, cls) { var n = document.createElement(t); if (txt) n.textContent = txt; if (cls) n.className = cls; return n; }
  function mark() { btns.forEach(function (b) { b.classList.add('done'); b.textContent = '눌러 주셨어요'; }); }
  function closeBtn(t) { var c = el('button', t, 'close'); c.type = 'button'; c.addEventListener('click', function () { dlg.close(); }); return c; }
  function thanks() {
    dlg.innerHTML = '';
    var h = el('h2', '답해 주셔서 고마워요'); h.id = 'ed-t'; h.tabIndex = -1; dlg.appendChild(h);
    dlg.appendChild(el('p', '제품을 만들지 정할 때 참고할게요. 다른 제품도 둘러보실래요?'));
    var l = el('div', '', 'links');
    Object.keys(NAMES).filter(function (k) { return k !== item; }).slice(0, 3).forEach(function (k) { var a = el('a', NAMES[k] + ' 보기'); a.href = k + '.html'; l.appendChild(a); });
    dlg.appendChild(l); dlg.appendChild(closeBtn('닫기')); h.focus();
  }
  function ask() {
    dlg.innerHTML = '';
    var h = el('h2', '아직 만들기 전이에요'); h.id = 'ed-t'; dlg.appendChild(h);
    dlg.appendChild(el('p', '에데일은 기획 중이라 지금은 살 수 없어요. 눌러 주신 숫자를 모아서 이 제품을 만들지 정하려고 해요.'));
    dlg.appendChild(el('p', '어떤 점 때문에 누르셨나요?', 'q'));
    var o = el('div', '', 'opts'), list = (OWN[item] || REASONS.slice(0, 2)).concat(REASONS.slice(2).map(function (r) { return r[0] === 'ingredient' && MATERIAL[item] ? [r[0], MATERIAL[item]] : r; }));
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
    list.concat([CURIOUS]).forEach(function (r) {
      var b = el('button', r[1]); b.type = 'button';
      b.addEventListener('click', function () { track('reason', r[0]); ses.set('edale_reason_' + item, '1'); thanks(); });
      o.appendChild(b);
    });
    dlg.appendChild(o); dlg.appendChild(closeBtn('답하지 않고 닫기'));
  }
  function open() {
    if (!ses.get('edale_want_' + item)) { ses.set('edale_want_' + item, '1'); track('want', item); }
    mark();
    if (!dlg) {
      dlg = el('dialog', '', 'ed-dlg'); dlg.setAttribute('aria-labelledby', 'ed-t'); document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
    if (ses.get('edale_reason_' + item)) { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); thanks(); }
    else { ask(); dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); }
  }
  if (ses.get('edale_want_' + item)) mark();
  btns.forEach(function (b) { b.addEventListener('click', open); });
})();
