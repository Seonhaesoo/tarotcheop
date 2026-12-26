/* 타로첩 — 카드 뽑기: 섞고, 고르고, 한 장씩 뒤집기 (cards.json · 브라우저에서만 동작, 질문·결과는 저장하지 않음)
 * #tarot-app  : /draw/ — 한 장 · 세 장(과거·현재·미래) · 양자택일 · 예아니오, 주제(연애·재물·직장·건강), 공유 링크 #r=모드:주제:카드,카드.r
 *               /new-year/ 신년(다섯 장), /love/mind/ 속마음·재회(자리마다 따로 쓴 풀이 mind.json)
 * #tarot-mini : 홈·주제별 목록 — 부채꼴 일곱 장 중 한 장 (data-topic 이 있으면 그 주제로 읽는다) */
(function () {
  'use strict';
  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- 데이터·도구 ---------- */
  var cards = null, bySlug = {}, loading = null;
  function load() {
    if (cards) return Promise.resolve(cards);
    if (!loading) {
      loading = fetch('/cards.json').then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (j) {
        j.forEach(function (c, i) { c.i = i; bySlug[c.s] = c; });
        cards = j;
        return j;
      });
      loading.catch(function () { loading = null; });
    }
    return loading;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rnd(n) {
    if (window.crypto && window.crypto.getRandomValues) { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] % n; }
    return Math.floor(Math.random() * n);
  }
  function shuffled(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* 속마음·재회 자리별 풀이 — /love/mind/ 에서만 받는다. slug: [정방향, 역방향] × [지금 마음, 나를 보는 눈, 앞으로, 헤어진 까닭, 다시 만날 길] */
  function loadMind() {
    return load().then(function (list) {
      if (list[0].m) return list;
      return fetch('/mind.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { list.forEach(function (c) { c.m = j[c.s]; }); return list; });
    });
  }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, REDUCE ? 0 : ms); }); }
  function frame() { return new Promise(function (res) { requestAnimationFrame(function () { requestAnimationFrame(res); }); }); }
  function track(name, p) { try { if (typeof window.gtag === 'function') window.gtag('event', name, p || {}); } catch (e) { /* 통계 실패는 무시 */ } }

  var ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
  var COLOR = { wands: '#B8382D', cups: '#2F5D8A', swords: '#4A4A5A', pentacles: '#7A6A2E' };
  var GLYPH = {
    wands: '<path d="M100 60 L100 190" stroke="currentColor" stroke-width="10" stroke-linecap="round"/><path d="M84 74 L100 58 L116 74" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M78 118 C88 104 112 104 122 118" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
    cups: '<path d="M62 70 H138 C138 118 118 134 100 138 C82 134 62 118 62 70 Z" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round"/><path d="M100 138 V172 M72 184 H128" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>',
    swords: '<path d="M100 48 L100 168" stroke="currentColor" stroke-width="10" stroke-linecap="round"/><path d="M66 130 H134" stroke="currentColor" stroke-width="9" stroke-linecap="round"/><path d="M100 168 V190" stroke="currentColor" stroke-width="12" stroke-linecap="round"/><path d="M88 60 L100 40 L112 60 Z" fill="currentColor"/>',
    pentacles: '<circle cx="100" cy="122" r="62" fill="none" stroke="currentColor" stroke-width="8"/><path d="M100 70 L115 108 L156 110 L124 136 L134 176 L100 154 L66 176 L76 136 L44 110 L85 108 Z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>'
  };
  function front(c) {
    var color = c.a === 'major' ? '#B8382D' : COLOR[c.su];
    var center = c.a === 'major'
      ? '<text x="100" y="150" text-anchor="middle" font-family="\'Noto Serif KR\', serif" font-size="72" font-weight="700" fill="' + color + '">' + ROMAN[c.i] + '</text>'
      : '<g style="color:' + color + '" transform="translate(0 10)">' + GLYPH[c.su] + '</g>';
    return '<svg class="cf" viewBox="0 0 200 320" role="img" aria-label="' + esc(c.n) + '"><rect x="4" y="4" width="192" height="312" rx="14" fill="#FFFDF8" stroke="#211C15" stroke-width="3"/><rect x="14" y="14" width="172" height="292" rx="9" fill="none" stroke="' + color + '" stroke-width="1.5"/><text x="100" y="46" text-anchor="middle" font-family="\'Noto Serif KR\', serif" font-size="' + (c.a === 'major' ? 18 : 15) + '" font-weight="600" fill="#211C15">' + esc(c.r) + '</text>' + center + '<text x="100" y="262" text-anchor="middle" font-family="\'Noto Serif KR\', serif" font-size="19" font-weight="700" fill="#211C15">' + esc(c.n) + '</text><text x="100" y="286" text-anchor="middle" font-family="\'Noto Sans KR\', sans-serif" font-size="11" fill="#8B8070">' + esc(c.e) + '</text></svg>';
  }
  /* 카드 뒷면 — 격자(창살)는 CSS 배경, 가운데 낙관·별·달은 SVG (id 없이 그려 여러 장 넣어도 안전) */
  var BACK = '<span class="tb"><svg viewBox="0 0 200 320" aria-hidden="true" focusable="false">' +
    '<circle cx="100" cy="160" r="50" fill="#211C15" stroke="#D9C9A3" stroke-width="2"/><circle cx="100" cy="160" r="42" fill="none" stroke="#8C7A55" stroke-width="1"/>' +
    '<rect x="78" y="138" width="44" height="44" rx="7" fill="#B8382D"/><text x="100" y="171" text-anchor="middle" font-family="\'Noto Serif KR\', serif" font-size="29" font-weight="700" fill="#F6F1E8">占</text>' +
    '<path d="M100 44 L104.7 55.5 116 56.6 107.5 64.2 110 75.3 100 69.5 90 75.3 92.5 64.2 84 56.6 95.3 55.5Z" fill="#D9C9A3"/>' +
    '<path d="M100 252 A16 16 0 0 0 100 284 A20 20 0 0 1 100 252 Z" fill="#D9C9A3"/></svg></span>';
  function cardInner() { return '<span class="tflip"><span class="tface tbk">' + BACK + '</span><span class="tface tfr"></span></span>'; }
  function kws(c, rev) { return (rev ? c.kr : c.ku).slice(0, 3).map(function (k) { return '<span>' + esc(k) + '</span>'; }).join(''); }
  function putFront(btn, p) {
    var fr = btn.querySelector('.tfr');
    fr.innerHTML = front(p.c);
    fr.classList.toggle('rev', !!p.rev);
  }

  /* 뒤집힌 카드를 A 자리에서 B 자리로 날려 보내는 효과 (실제 이동은 호출한 쪽에서 DOM 으로) */
  function fly(fromEl, toEl) {
    if (REDUCE) return Promise.resolve();
    var a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    var w = fromEl.offsetWidth, h = fromEl.offsetHeight;
    if (!w || !b.width) return Promise.resolve();
    var g = document.createElement('div');
    g.className = 'tghost';
    g.innerHTML = BACK;
    var left = a.left + a.width / 2 - w / 2, top = a.top + a.height / 2 - h / 2;
    var rot = parseFloat(getComputedStyle(fromEl).getPropertyValue('--r')) || 0;
    g.style.cssText = 'left:' + left + 'px;top:' + top + 'px;width:' + w + 'px;height:' + h + 'px;transform:rotate(' + rot + 'deg)';
    document.body.appendChild(g);
    return frame().then(function () {
      var dx = (b.left + b.width / 2) - (left + w / 2), dy = (b.top + b.height / 2) - (top + h / 2);
      g.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + (b.width / w) + ')';
      return wait(520);
    }).then(function () { g.remove(); });
  }

  var YN = { yes: '예', no: '아니오', maybe: '보류' };
  var TOPIC = { all: '전체', love: '연애', money: '재물', work: '직장', health: '건강' };
  var TOPIC_RO = { love: '연애로', money: '재물로', work: '직장으로', health: '건강으로' };

  /* ================= /draw/ ================= */
  function Full(root) {
    var MODES = {
      one: { n: 1, pos: ['나의 카드'], hint: '마음이 가는 카드 한 장을 고르세요' },
      three: { n: 3, pos: ['과거 · 원인', '현재 · 상황', '미래 · 흐름'], hint: '마음이 가는 카드 세 장을 차례로 고르세요' },
      choice: { n: 3, pos: ['A를 고르면', 'B를 고르면', '고르기 전에'], hint: 'A, B, 살필 점 순서로 세 장을 고르세요' },   /* 양자택일 (2026-12-26) */
      yesno: { n: 1, pos: ['답을 여는 카드'], hint: '질문을 떠올리며 카드 한 장을 고르세요' },
      year: { n: 5, pos: ['한 해의 주제', '1~3월', '4~6월', '7~9월', '10~12월'], hint: '새해를 떠올리며 카드 다섯 장을 차례로 고르세요', page: '/new-year/' },   /* /new-year/ 전용 (2026-12-26) */
      mind: { n: 3, pos: ['지금 마음', '나를 보는 눈', '앞으로'], hint: '그 사람을 떠올리며 세 장을 차례로 고르세요', page: '/love/mind/', m: [0, 1, 2] },   /* /love/mind/ 전용 (2026-12-26) — m 은 mind.json 의 자리 */
      again: { n: 3, pos: ['헤어진 까닭', '지금 그 사람', '다시 만날 길'], hint: '그 사람을 떠올리며 세 장을 차례로 고르세요', page: '/love/mind/', m: [3, 0, 4] }
    };
    var SPREAD_N = 21;
    var FIXED = root.getAttribute('data-fixed') || '';   /* 뽑는 방식이 하나뿐인 쪽(/new-year/) */
    var PAIR = root.getAttribute('data-set') === 'mind';   /* /love/mind/ — 속마음·재회 둘 가운데 고른다 */
    var PAGE = PAIR ? '/love/mind/' : FIXED ? MODES[FIXED].page : '/draw/';
    var getCards = PAIR ? loadMind : load;
    function allowed(m) { return MODES.hasOwnProperty(m) && (MODES[m].page || '/draw/') === PAGE; }
    /* 속마음·재회는 무엇을 골랐는지, 어떤 카드가 나왔는지 통계에 보내지 않는다 */
    function tk(name, p) { track(name, PAIR ? { mode: 'love3' } : p); }
    var st = { mode: FIXED || (PAIR ? 'mind' : 'one'), topic: PAIR ? 'love' : 'all', phase: 'idle', deck: [], picks: [], busy: false, shared: false };
    function $(s) { return root.querySelector(s); }
    var modeBtns = root.querySelectorAll('.t-modes button');
    var topicBtns = root.querySelectorAll('.t-topics button');
    var el = { topics: $('.t-topics'), q: $('#t-q'), stage: $('.t-stage'), deck: $('.t-deck'), spread: $('.t-spread'), slots: $('.t-slots'),
      ab: $('.t-ab'), qbox: $('#t-q') && $('#t-q').parentNode, status: $('.t-status'), go: $('#t-go'), reads: $('.t-reads'), final: $('.t-final'), note: $('.t-shared') };

    function setStatus(t) { el.status.textContent = t; }
    function setPhase(p) { st.phase = p; root.setAttribute('data-phase', p); }
    /* 양자택일에서 적은 두 이름 — 이 화면의 입력 칸에만 있고 주소·통계·저장·그림에는 넣지 않는다 */
    function abName(i) { var f = el.ab && el.ab.querySelectorAll('input')[i]; return f ? f.value.trim().replace(/\s+/g, ' ').slice(0, 20) : ''; }
    function posOf(i) { var n = st.mode === 'choice' && i < 2 ? abName(i) : ''; return n ? 'AB'[i] + ' · ' + n : MODES[st.mode].pos[i]; }
    function slotPos(i) { var s = posOf(i); return s.length > 13 ? s.slice(0, 12) + '…' : s; }   /* 카드 위 좁은 자리 */
    function setMode(m) {
      st.mode = m;
      root.setAttribute('data-mode', m);
      if (el.ab) { el.ab.hidden = m !== 'choice'; el.qbox.hidden = m === 'choice'; }
      modeBtns.forEach(function (b) { var on = b.getAttribute('data-mode') === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (el.topics) el.topics.hidden = m === 'yesno';
      var pl = $('.t-posline');
      if (pl) pl.innerHTML = MODES[m].pos.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('');
    }
    function setTopic(t) {
      st.topic = t;
      topicBtns.forEach(function (b) { var on = b.getAttribute('data-topic') === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    }
    function makeSlots() {
      var m = MODES[st.mode];
      el.slots.className = 't-slots n' + m.n;
      el.slots.innerHTML = m.pos.map(function (p, i) {
        return '<div class="tslot" data-i="' + i + '"><div class="tslot-pos">' + esc(slotPos(i)) + '</div><div class="tslot-box"></div></div>';
      }).join('');
      el.slots.hidden = false;
    }
    function reset(keepMode) {
      if (st.phase === 'done') keep(false);
      setPhase('idle'); st.picks = []; st.deck = []; st.busy = false;
      if (st.shared) { st.shared = false; el.note.hidden = true; if (location.hash || history.state) history.replaceState(null, '', location.pathname + location.search); }
      el.spread.innerHTML = ''; el.spread.className = 't-spread'; el.slots.hidden = true; el.slots.innerHTML = '';
      el.reads.innerHTML = ''; el.final.innerHTML = ''; el.final.hidden = true;
      el.stage.hidden = false; el.stage.classList.remove('gone');
      el.deck.hidden = false; el.deck.classList.remove('shuffling', 'out');
      el.go.textContent = '카드 섞기'; el.go.className = 'btn big'; el.go.disabled = false;
      setStatus(PAIR ? '그 사람을 떠올리며 카드를 섞으세요.' : '질문을 마음에 두고 카드를 섞으세요.');
      if (!keepMode) setMode(st.mode);
    }

    /* 섞기 → 펼치기 */
    function shuffleAndDeal() {
      if (st.busy) return;
      st.busy = true;
      el.go.disabled = true;
      reset(true);
      st.busy = true; el.go.disabled = true;
      setStatus('카드를 섞는 중…');
      tk('tarot_shuffle', { mode: st.mode, topic: st.topic });
      el.deck.classList.add('shuffling');
      Promise.all([getCards(), wait(1250)]).then(function () {
        el.deck.classList.remove('shuffling');
        st.deck = shuffled(cards).slice(0, SPREAD_N).map(function (c) { return { c: c, rev: rnd(3) === 0 }; });
        makeSlots();
        return deal();
      }).then(function () {
        setPhase('picking'); st.busy = false;
        el.go.textContent = '다시 섞기'; el.go.className = 'btn ghost'; el.go.disabled = false;
        setStatus(MODES[st.mode].hint + ' (0/' + MODES[st.mode].n + ')');
      }).catch(function () {
        st.busy = false; el.go.disabled = false; el.deck.classList.remove('shuffling');
        setStatus('카드를 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.');
      });
    }
    function deal() {
      var html = '';
      for (var i = 0; i < SPREAD_N; i++) {
        var col = i % 7, d = col - 3;
        html += '<button type="button" class="tcard" data-i="' + i + '" aria-label="엎어 둔 카드 ' + (i + 1) + '번" style="--r:' + (d * 3.5) + 'deg;--y:' + (d * d * 1.6) + 'px;--d:' + (i * 28) + 'ms">' + cardInner() + '</button>';
      }
      el.spread.innerHTML = html;
      el.spread.classList.add('pre');
      var dk = el.deck.getBoundingClientRect(), cx = dk.left + dk.width / 2, cy = dk.top + dk.height / 2;
      el.spread.querySelectorAll('.tcard').forEach(function (b) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--dx', (cx - (r.left + r.width / 2)) + 'px');
        b.style.setProperty('--dy', (cy - (r.top + r.height / 2)) + 'px');
      });
      return frame().then(function () {
        el.spread.classList.remove('pre');
        el.deck.classList.add('out');
        return wait(SPREAD_N * 28 + 480);
      }).then(function () { el.deck.hidden = true; });
    }

    /* 고르기 */
    function pick(btn) {
      if (st.phase !== 'picking' || st.busy || btn.classList.contains('taken')) return;
      var m = MODES[st.mode], k = st.picks.length;
      if (k >= m.n) return;
      var p = st.deck[+btn.getAttribute('data-i')];
      st.picks.push(p);
      btn.classList.add('taken');
      btn.disabled = true;
      var slot = el.slots.querySelectorAll('.tslot')[k];
      var box = slot.querySelector('.tslot-box');
      st.busy = true;
      fly(btn, box).then(function () {
        box.innerHTML = '<button type="button" class="tcard inslot" data-k="' + k + '" aria-label="' + esc(posOf(k)) + ' 카드 뒤집기">' + cardInner() + '</button>';
        slot.classList.add('filled');
        st.busy = false;
        if (st.picks.length < m.n) { setStatus(m.hint + ' (' + st.picks.length + '/' + m.n + ')'); return; }
        toReveal();
      });
    }
    function toReveal() {
      setPhase('revealing');
      setStatus(MODES[st.mode].n > 1 ? '카드를 눌러 한 장씩 뒤집어 보세요.' : '카드를 눌러 뒤집어 보세요.');
      el.spread.classList.add('fade');
      wait(420).then(function () {
        el.stage.classList.add('gone');
        el.stage.hidden = true;
        var first = el.slots.querySelector('.tcard.inslot');
        if (first) first.focus({ preventScroll: true });
        el.slots.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
      });
    }

    /* 뒤집기 */
    function open(btn) {
      if (st.phase !== 'revealing' || btn.classList.contains('open')) return;
      var k = +btn.getAttribute('data-k'), p = st.picks[k];
      putFront(btn, p);
      btn.classList.add('open');
      btn.setAttribute('aria-label', posOf(k) + ': ' + p.c.n + (p.rev ? ' 역방향' : ' 정방향'));
      p.opened = true;
      wait(380).then(function () {
        renderReads();
        if (st.picks.every(function (x) { return x.opened; })) done();
      });
    }
    function readHtml(p, pos, i) {
      if (PAIR) return mindHtml(p, pos, i);
      var c = p.c, rev = p.rev, t = st.mode === 'yesno' ? 'all' : st.topic;
      var base = '/c/' + c.s + '/';
      var url = t !== 'all' ? base + t + '/' : (rev ? base + 'reversed/' : base);
      var text = t !== 'all' ? c.t[t][rev ? 1 : 0] : (rev ? c.rv : c.up);
      if (st.mode === 'choice') text = (text.match(/^.+?[.!?](?=\s|$)(\s+.+?[.!?](?=\s|$))?/) || [text])[0];   /* 나란히 놓으니 두 문장까지 */
      var h = '<article class="tread"><div class="tr-pos">' + esc(pos) + '</div>' +
        '<h3><a href="' + url + '">' + esc(c.n) + '</a> <span class="tr-dir ' + (rev ? 'rv' : 'up') + '">' + (rev ? '역방향' : '정방향') + '</span> <span class="tr-grp">' + esc(c.g) + '</span></h3>' +
        '<div class="kw ' + (rev ? 'rv' : 'up') + '">' + kws(c, rev) + '</div>' +
        (t !== 'all' ? '<div class="tr-topic">' + TOPIC_RO[t] + ' 읽으면</div>' : '') +
        '<p>' + esc(text) + '</p>';
      if (st.mode === 'yesno') {
        var shown = rev ? 'maybe' : c.yn;
        h += '<div class="dyn ' + shown + '"><b>' + YN[shown] + '</b><p>' + (rev ? '역방향으로 나와 답이 약해집니다. 조건이 붙거나 때가 늦어지는 답으로 읽으세요. 바로 나왔을 때의 풀이는 이래요 — ' : '') + esc(c.ynn) + '</p></div>';
      } else if (st.mode === 'one') {
        h += '<div class="advice">' + esc(c.ad) + '</div>';
      }
      h += '<p class="tr-more"><a href="' + url + '">' + esc(c.n) + (t !== 'all' ? ' · ' + TOPIC[t] + ' 해석' : (rev ? ' 역방향' : '')) + ' 자세히 →</a></p></article>';
      return h;
    }
    /* 속마음·재회 — 카드의 연애 뜻을 자리에 맞게 따로 쓴 풀이 */
    function mindHtml(p, pos, i) {
      var c = p.c, rev = p.rev, url = '/c/' + c.s + '/love/';
      return '<article class="tread mind"><div class="tr-pos">' + esc(pos) + '</div><p class="tm-say">' + esc(c.m[rev ? 1 : 0][MODES[st.mode].m[i]]) + '</p>' +
        '<div class="tm-by"><a href="' + url + '">' + esc(c.n) + ' <span class="tr-dir ' + (rev ? 'rv' : 'up') + '">' + (rev ? '역방향' : '정방향') + '</span><i>연애 뜻 →</i></a></div></article>';
    }
    function renderReads() {
      var q = st.mode === 'choice' || !el.q ? '' : (el.q.value || '').trim();
      var html = q ? '<div class="t-qecho">질문 · ' + esc(q) + '</div>' : '';
      st.picks.forEach(function (p, i) { if (p.opened) html += readHtml(p, posOf(i), i).replace('class="tread', 'class="tread p' + i); });
      el.reads.innerHTML = html;
      el.reads.classList.toggle('ab', st.mode === 'choice');
    }
    /* 결과 한 줄 — 화면 풀이와 그림이 같이 쓴다 */
    function oneLine() {
      var k = st.picks.map(function (p) { return '‘' + (p.rev ? p.c.kr : p.c.ku)[0] + '’'; }), c = st.picks[0].c;
      if (st.mode === 'three') return '과거엔 ' + k[0] + ', 지금은 ' + k[1] + ', 앞으로는 ' + k[2] + '의 흐름이에요.';
      if (PAIR) {   /* 카드 낱말(예: 게으름)은 자리와 안 맞을 때가 있어, 무엇에 관한 카드인지로 잇는다 */
        var g = st.picks.map(function (p) { return { major: '큰 전환', wands: '열정', cups: '감정', swords: '생각과 말', pentacles: '현실' }[p.c.a === 'major' ? 'major' : p.c.su]; });
        if (g[0] === g[1] && g[1] === g[2]) return '세 장 모두 ‘' + g[0] + '’에 관한 카드예요. 지금은 이 이야기가 가장 커요.';
        return MODES[st.mode].pos.map(function (p, i) { return p + (p === '앞으로' ? '는' : '은') + ' ‘' + g[i] + '’'; }).join(', ') + ' 쪽 이야기예요.';
      }
      if (st.mode === 'choice') return 'A는 ' + k[0] + ', B는 ' + k[1] + ' 쪽 이야기예요. 고르기 전에 ' + k[2] + '도 떠올려 보세요.';
      if (st.mode === 'year') return '한 해의 주제는 ' + k[0] + '. 1~3월 ' + k[1] + ', 4~6월 ' + k[2] + ', 7~9월 ' + k[3] + ', 10~12월 ' + k[4] + ' 차례로 흘러가요.';
      if (st.mode === 'yesno') return st.picks[0].rev ? '역방향이라 답이 약해져요. 조건이 붙거나 때가 늦어질 수 있어요.' : c.ynn;
      return c.ad;
    }
    function summary() {
      var revN = st.picks.filter(function (p) { return p.rev; }).length;
      var majN = st.picks.filter(function (p) { return p.c.a === 'major'; }).length;
      var notes = [];
      if (majN >= 2) notes.push('메이저 카드가 ' + majN + '장 나왔어요. 내 선택을 넘어서는 큰 흐름이 움직이는 때예요.');
      if (revN >= 2) notes.push('역방향이 ' + revN + '장 나왔어요. 막히거나 늦어진다는 신호니 서두르기보다 먼저 점검하세요.');
      if (!revN) notes.push('세 장 모두 정방향으로 나왔어요. 흐름이 막힘없이 이어지는 편이에요.');
      return '<div class="tsum"><b>세 장을 이어 읽으면</b><p>' + esc(oneLine()) + '</p>' +
        notes.map(function (n) { return '<p class="sub">' + esc(n) + '</p>'; }).join('') + '<p class="sub"><a href="/spreads/">쓰리카드 읽는 법 →</a></p></div>';
    }
    /* 양자택일 — 어느 쪽이 낫다고 말하지 않고, 두 길이 무엇에 관한 이야기인지와 살필 점만 */
    var LEAN = { major: '삶의 큰 전환', wands: '하고 싶은 마음과 추진력', cups: '감정과 관계', swords: '판단과 대화', pentacles: '돈과 현실' };
    function choiceSummary() {
      var a = st.picks[0], b = st.picks[1], ka = a.c.a === 'major' ? 'major' : a.c.su, kb = b.c.a === 'major' ? 'major' : b.c.su;
      var lean = ka === kb ? '두 길 모두 ‘' + LEAN[ka] + '’에 관한 이야기가 커요.' : 'A는 ‘' + LEAN[ka] + '’, B는 ‘' + LEAN[kb] + '’에 관한 이야기가 커요.';
      var dir = a.rev && b.rev ? '둘 다 역방향이에요. 지금 꼭 정해야 하는 일인지, 더 알아볼 것이 남았는지 먼저 살펴보세요.'
        : a.rev || b.rev ? (a.rev ? 'A' : 'B') + '는 역방향이에요. 안 된다는 뜻이 아니라, 그 길을 고른다면 미리 챙길 것이 있다는 뜻이에요.'
        : '둘 다 정방향이에요. 어느 쪽이든 카드의 뜻이 그대로 드러나는 편이에요.';
      return '<div class="tsum"><b>두 길을 나란히 보면</b><p>' + esc(oneLine()) + '</p><p class="sub">' + esc(lean) + '</p><p class="sub">' + esc(dir) + '</p>' +
        '<p class="t-ask">카드를 뒤집기 전, 어느 쪽이 좋게 나오기를 바랐나요? 결정은 그 마음에서 시작해도 괜찮아요.</p></div>';
    }
    /* 속마음·재회 — 점수를 매기거나 된다·안 된다고 말하지 않는다. 상대가 원하지 않는 연락은 권하지 않는다 */
    function mindSummary() {
      var revN = st.picks.filter(function (p) { return p.rev; }).length, notes = [];
      if (revN >= 2) notes.push('역방향이 ' + revN + '장이에요. 마음이 없다는 뜻이 아니라, 아직 막혀 있거나 말로 나오지 않았다는 뜻으로 읽어요.');
      if (!revN) notes.push('세 장 모두 정방향이라 카드 뜻이 그대로 드러나는 편이에요.');
      return '<div class="tsum"><b>세 장을 이어 읽으면</b><p>' + esc(oneLine()) + '</p>' + notes.map(function (x) { return '<p class="sub">' + esc(x) + '</p>'; }).join('') +
        '<p class="t-ask">' + (st.mode === 'again' ? '상대가 연락을 원하지 않는다고 했다면, 그 뜻을 먼저 지켜 주세요. 다시 만나지 않아도 괜찮은 이야기예요.' : '뒤집기 전에 어떤 마음이기를 바랐나요? 그 사람 마음만큼 내 마음도 들여다봐 주세요.') + '</p></div>';
    }
    function yearSummary() {
      var up = st.picks.slice(1).filter(function (p) { return !p.rev; }).length;
      return '<div class="tsum"><b>한 해를 이어 읽으면</b><p>' + esc(oneLine()) + '</p>' +
        '<p class="sub">' + (up === 4 ? '달마다 본 네 장이 모두 정방향이라 카드 뜻이 그대로 드러나는 편이에요.' : up === 0 ? '달마다 본 네 장이 모두 역방향이에요. 새로 벌이기보다 정리하고 다지는 해로 읽어 보세요.' : '역방향이 나온 달은 서두르지 말고 한 번 더 살피세요.') + '</p></div>';
    }
    function done() {
      setPhase('done');
      setStatus('');
      el.final.innerHTML = (st.mode === 'three' ? summary() : st.mode === 'choice' ? choiceSummary() : st.mode === 'year' ? yearSummary() : PAIR ? mindSummary() : '') +
        '<div class="t-acts"><button type="button" class="btn" id="t-share">결과 공유하기</button><button type="button" class="btn ghost" id="t-pic">그림으로 저장</button><button type="button" class="btn ghost" id="t-again">다시 뽑기</button></div>' +
        '<p class="t-toast" role="status" hidden></p>';
      el.final.hidden = false;
      el.go.hidden = true;
      keep(true);
      if (st.back) { st.back = false; return; }   /* 되돌아온 화면은 다시 세지 않는다 */
      tk('tarot_reveal', { mode: st.mode, topic: st.topic, cards: st.picks.map(function (p) { return p.c.s + (p.rev ? '.r' : ''); }).join(',') });
    }

    /* 공유 */
    /* 카드 풀이를 보러 갔다가 뒤로 와도 뽑은 카드가 남게 — 이 방문 기록 칸(history.state)에 카드만 둔다. 주소·저장소에는 남기지 않는다 */
    function keep(on) {
      if (st.shared) return;
      try { history.replaceState(on ? { tarot: resultUrl().split('#')[1] } : null, ''); } catch (e) { /* 무시 */ }
    }
    function resultUrl() {
      return location.origin + PAGE + '#r=' + st.mode + ':' + (st.mode === 'yesno' ? 'all' : st.topic) + ':' +
        st.picks.map(function (p) { return p.c.s + (p.rev ? '.r' : ''); }).join(',');
    }
    function toast(t) {
      var e = el.final.querySelector('.t-toast');
      if (!e) return;
      e.textContent = t; e.hidden = false;
      setTimeout(function () { e.hidden = true; }, 2600);
    }
    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
      return new Promise(function (res, rej) {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:-100px;opacity:0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
        ta.remove();
      });
    }
    function share() {
      var url = resultUrl();
      var names = st.picks.map(function (p) { return p.c.n + (p.rev ? '(역)' : ''); }).join(' · ');
      tk('tarot_share', { mode: st.mode });
      if (navigator.share) {
        navigator.share({ title: PAIR ? picTitle() + ' — 타로첩' : '타로첩 카드 뽑기', text: '내가 뽑은 타로 카드: ' + names, url: url }).catch(function () {});
        return;
      }
      copyText(url).then(function () { toast('결과 링크를 복사했어요.'); }, function () { toast('링크 복사가 막혀 있어요: ' + url); });
    }

    /* 결과 그림 (2026-12-26) — 누를 때 이 기기 안에서만 그린다. 적은 질문은 넣지 않는다 */
    var SERIF = '"Noto Serif KR", "Nanum Myeongjo", Batang, serif', SANS = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    function glyphImg(c) {
      if (c.a === 'major') return Promise.resolve(null);
      return new Promise(function (res) {
        var im = new Image();
        im.onload = function () { res(im); }; im.onerror = function () { res(null); };
        im.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="960" viewBox="0 0 200 320"><g style="color:' + COLOR[c.su] + '" transform="translate(0 10)">' + GLYPH[c.su] + '</g></svg>');
      });
    }
    function drawPic(imgs) {
      var W = 1080, year = st.mode === 'year', n = st.picks.length, H = year ? 1440 : PAIR ? 1110 : n === 3 ? 1030 : st.mode === 'yesno' ? 1410 : 1350;
      var cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = W; cv.height = H;
      function text(s, px, py, size, font, color, max) {   /* 넘치면 글자를 줄인다 */
        var f = function () { x.font = font.replace('$', size); };
        f(); while (max && size > 16 && x.measureText(s).width > max) { size--; f(); }
        x.fillStyle = color; x.fillText(s, px, py);
      }
      function wrapLines(s, max) {
        var out = [], cur = '';
        s.split(' ').forEach(function (w) { if (cur && x.measureText(cur + ' ' + w).width > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
        return cur ? out.concat(cur) : out;
      }
      function box(px, py, w, h, r) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
      function card(i, cx, top, w) {
        var p = st.picks[i], c = p.c, k = w / 200, color = c.a === 'major' ? '#B8382D' : COLOR[c.su], colW = w + 40;
        text(MODES[st.mode].pos[i], cx, top - 32, 28, '500 $px ' + SANS, '#6E6455', colW);
        x.save(); x.translate(cx, top + 160 * k); if (p.rev) x.rotate(Math.PI); x.scale(k, k); x.translate(-100, -160);
        box(4, 4, 192, 312, 14); x.fillStyle = '#FFFDF8'; x.fill(); x.strokeStyle = '#211C15'; x.lineWidth = 3; x.stroke();
        box(14, 14, 172, 292, 9); x.strokeStyle = color; x.lineWidth = 1.5; x.stroke();
        text(c.r, 100, 41, c.a === 'major' ? 18 : 15, '600 $px ' + SERIF, '#211C15', 160);
        if (c.a === 'major') text(ROMAN[c.i], 100, 126, 72, '700 $px ' + SERIF, color, 150);
        else if (imgs[i]) x.drawImage(imgs[i], 0, 0, 200, 320);
        text(c.n, 100, 256, 19, '700 $px ' + SERIF, '#211C15', 160);
        text(c.e, 100, 282, 11, '400 $px ' + SANS, '#8B8070', 160);
        x.restore();
        text(c.n, cx, top + 320 * k + 34, 32, '700 $px ' + SERIF, '#211C15', colW);
        text(p.rev ? '역방향' : '정방향', cx, top + 320 * k + 74, 26, '500 $px ' + SANS, p.rev ? '#7A3A31' : '#2E5A3E');
      }
      x.fillStyle = '#F6F1E8'; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#D9C9A3'; x.lineWidth = 3; x.strokeRect(36, 36, W - 72, H - 72);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      text(picTitle(), W / 2, 122, 58, '700 $px ' + SERIF, '#211C15', W - 160);
      var y;
      if (year) { card(0, W / 2, 238, 216); for (var i = 1; i < 5; i++) card(i, W / 2 + (i - 2.5) * 240, 758, 196); y = 1236; }
      else if (n === 3) { for (var j = 0; j < 3; j++) card(j, W / 2 + (j - 1) * 318, 258, 262); y = 836; }
      else { card(0, W / 2, 248, 400); y = 1050; }
      if (st.mode === 'yesno') { var a = st.picks[0].rev ? 'maybe' : st.picks[0].c.yn; text(YN[a], W / 2, y, 60, '700 $px ' + SERIF, { yes: '#2E7A51', no: '#A3302A', maybe: '#7A5A12' }[a]); y += 80; }
      x.font = '500 36px ' + SANS;
      var word = function (p) { return '‘' + (p.rev ? p.c.kr : p.c.ku)[0] + '’'; };
      (year ? ['한 해의 주제 ' + word(st.picks[0]), st.picks.slice(1).map(word).join(' → ')] : wrapLines(PAIR ? lastSay() : oneLine(), W - 200).slice(0, 3)).forEach(function (s, i2) { text(s, W / 2, y + i2 * 54, 36, '500 $px ' + SANS, '#40372B', W - 120); });
      text('타로첩 · tarot.sajucheop.com', W / 2, H - 72, 28, '500 $px ' + SANS, '#6E6455');
      return cv;
    }
    /* 속마음·재회 그림에는 셋째 자리(앞으로·다시 만날 길) 풀이를 넣는다 */
    function lastSay() { var p = st.picks[2], m = MODES[st.mode]; return m.pos[2] + ' — ' + p.c.m[p.rev ? 1 : 0][m.m[2]]; }
    function picTitle() {
      var t = st.mode === 'year' ? (root.getAttribute('data-year') || '') + '년 신년 타로' : { one: '한 장 타로', three: '세 장 타로', choice: '양자택일 타로', yesno: '예·아니오 타로', mind: '속마음 타로', again: '재회 타로' }[st.mode];
      return t + (st.mode !== 'yesno' && !PAIR && st.topic !== 'all' ? ' · ' + TOPIC[st.topic] : '');
    }
    function dropPic() { var o = el.final.querySelector('.t-pic'); if (o) o.remove(); }
    function makePic(btn) {
      if (el.final.querySelector('.t-pic')) { dropPic(); return; }
      if (btn.disabled) return;
      btn.disabled = true;
      var topic = st.topic, words = picTitle() + (PAIR ? lastSay() : oneLine()) + '→정역방향한해의주제를고르면전에과거원인현재상황미래흐름나카드답을여는예아니오보류' + MODES[st.mode].pos.join('') + st.picks.map(function (p) { return p.c.n + p.c.r; }).join('');
      var fonts = document.fonts && document.fonts.load ? Promise.all(['600 20px "Noto Serif KR"', '700 20px "Noto Serif KR"', '500 20px "Noto Sans KR"'].map(function (f) { return document.fonts.load(f, words); })).catch(function () {}) : Promise.resolve();
      fonts = Promise.race([fonts, new Promise(function (res) { setTimeout(res, 3000); })]);
      Promise.all([Promise.all(st.picks.map(function (p) { return glyphImg(p.c); })), fonts]).then(function (r) {
        btn.disabled = false;
        if (!btn.isConnected || st.phase !== 'done' || st.topic !== topic) return;   /* 그리는 사이에 다시 뽑거나 주제를 바꿨다 */
        var cv = drawPic(r[0]), title = picTitle(), name = title.replace(/ ?· ?/g, ' ') + '.png';
        var d = document.createElement('div'), img = new Image(), row = document.createElement('div'), a = document.createElement('a'), note = document.createElement('p');
        d.className = 't-pic'; img.src = cv.toDataURL('image/png'); img.width = cv.width; img.height = cv.height;
        img.alt = title + ': ' + st.picks.map(function (p) { return p.c.n + (p.rev ? ' 역방향' : ' 정방향'); }).join(', ');
        row.className = 't-acts'; a.className = 'btn'; a.href = img.src; a.download = name; a.textContent = '저장'; row.appendChild(a);
        note.className = 'sub'; note.textContent = (PAIR ? '' : '적은 글은 그림에 들어가지 않아요. ') + '저장이 안 되면 그림을 길게 눌러 주세요.';
        a.addEventListener('click', function () { tk('tarot_pic_save', { mode: st.mode }); });
        cv.toBlob(function (bl) {
          var f = null; try { f = bl && new File([bl], name, { type: 'image/png' }); } catch (e) { /* 옛 브라우저 */ }
          if (!f || !navigator.canShare || !navigator.canShare({ files: [f] })) return;
          var s = document.createElement('button'); s.type = 'button'; s.className = 'btn ghost'; s.textContent = '보내기'; row.appendChild(s);
          s.addEventListener('click', function () { navigator.share({ files: [f], title: title }).then(function () { tk('tarot_pic_share', { mode: st.mode }); }).catch(function () { /* 닫음 */ }); });
        }, 'image/png');
        d.appendChild(img); d.appendChild(row); d.appendChild(note); el.final.appendChild(d);
        d.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'nearest' });
        tk('tarot_pic', { mode: st.mode });
      }).catch(function () { btn.disabled = false; toast('그림을 만들지 못했어요. 다시 눌러 주세요.'); });
    }

    /* 공유받은 결과 열기 — #r=모드:주제:카드,카드.r */
    function openShared() {
      var mine = !location.hash && history.state && history.state.tarot, got = mine && history.state.got;   /* got — /love/mind/ 가 통계보다 먼저 주소에서 떼어 둔 공유 결과 */
      var m = /^#r=([a-z]+):([a-z]+):([a-z0-9.,-]+)$/.exec(mine ? '#' + mine : location.hash);
      if (!m || !allowed(m[1]) || !TOPIC.hasOwnProperty(m[2]) || (PAIR && m[2] !== 'love')) return Promise.resolve(false);
      return getCards().then(function () {
        var list = m[3].split(',').map(function (x) { var rev = /\.r$/.test(x), s = x.replace(/\.r$/, ''); return bySlug[s] ? { c: bySlug[s], rev: rev, opened: true } : null; });
        if (list.length !== MODES[m[1]].n || list.some(function (x) { return !x; })) return false;
        setMode(m[1]); setTopic(m[2]);
        st.picks = list; setPhase('revealing'); st.shared = !mine || !!got; st.back = !!mine;
        makeSlots();
        el.slots.querySelectorAll('.tslot').forEach(function (slot, i) {
          var box = slot.querySelector('.tslot-box');
          box.innerHTML = '<button type="button" class="tcard inslot open" data-k="' + i + '" aria-label="' + esc(MODES[m[1]].pos[i] + ': ' + list[i].c.n) + '">' + cardInner() + '</button>';
          putFront(box.querySelector('.tcard'), list[i]);
          slot.classList.add('filled');
        });
        el.stage.hidden = true; el.deck.hidden = true;
        el.note.hidden = !st.shared; setStatus('');
        renderReads();
        done();
        el.go.hidden = true;
        return true;
      });
    }

    /* 이벤트 */
    modeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var m = b.getAttribute('data-mode');
        if (m === st.mode && st.phase === 'idle') return;
        setMode(m); el.go.hidden = false; reset(true);
      });
    });
    topicBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        setTopic(b.getAttribute('data-topic')); dropPic();
        if (st.phase === 'revealing' || st.phase === 'done') { renderReads(); if (st.phase === 'done') { if (st.shared) history.replaceState(null, '', resultUrl().replace(location.origin, '')); else keep(true); } }
      });
    });
    root.querySelectorAll('.t-ex button').forEach(function (b) {   /* 질문 예시 (/draw/ 에만 있다) */
      b.addEventListener('click', function () {
        if (st.busy) return;
        setMode(b.getAttribute('data-m')); setTopic(b.getAttribute('data-t'));
        if (b.getAttribute('data-m') === 'choice') b.getAttribute('data-ab').split('|').forEach(function (x, i) { el.ab.querySelectorAll('input')[i].value = x; });
        else el.q.value = b.textContent;
        el.go.hidden = false; reset(true);
        setStatus('질문을 떠올리며 카드를 섞으세요.');
        if (st.mode === 'choice') el.go.focus({ preventScroll: true });   /* 예시 줄은 양자택일에서 숨는다 */
      });
    });
    el.go.addEventListener('click', function () { el.go.hidden = false; shuffleAndDeal(); });
    el.spread.addEventListener('click', function (e) { var b = e.target.closest('.tcard'); if (b) pick(b); });
    el.slots.addEventListener('click', function (e) { var b = e.target.closest('.tcard.inslot'); if (b) open(b); });
    root.addEventListener('click', function (e) {
      if (e.target.closest('#t-share')) share();
      else if (e.target.closest('#t-pic')) makePic(e.target.closest('#t-pic'));
      else if (e.target.closest('#t-again')) { el.go.hidden = false; reset(true); shuffleAndDeal(); }
      else if (e.target.closest('#t-fresh')) { el.go.hidden = false; reset(true); el.stage.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' }); }
    });
    if (el.ab) {
      el.ab.addEventListener('input', function () {   /* 이름을 고치면 카드 위 이름과 풀이도 바로 */
        if (st.mode !== 'choice') return;
        el.slots.querySelectorAll('.tslot').forEach(function (s, i) { s.querySelector('.tslot-pos').textContent = slotPos(i); });
        if (st.phase === 'revealing' || st.phase === 'done') renderReads();
      });
      el.ab.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        var f = el.ab.querySelectorAll('input');
        if (e.target === f[0]) f[1].focus(); else if (st.phase === 'idle') { e.target.blur(); shuffleAndDeal(); }
      });
    }
    if (el.q) el.q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (st.phase === 'idle') shuffleAndDeal(); } });

    var qs = new URLSearchParams(location.search), qm = qs.get('mode'), qt = qs.get('topic');
    setMode(PAIR ? (window.__tm === 'again' ? 'again' : 'mind') : FIXED || (allowed(qm) ? qm : 'one'));
    setTopic(PAIR ? 'love' : !FIXED && qm !== 'yesno' && TOPIC.hasOwnProperty(qt) ? qt : 'all');   /* 첫 화면의 '이런 게 궁금할 때' */
    root.classList.add('ready');
    openShared().then(function (shown) { if (!shown) { reset(true); getCards().catch(function () {}); } }).catch(function () { reset(true); });
  }

  /* ================= 홈: 일곱 장 중 한 장 ================= */
  function Mini(root) {
    var fan = root.querySelector('.tm-fan'), res = root.querySelector('.tm-res');
    var busy = false, topic = root.getAttribute('data-topic') || '';
    function prefetch() { load().catch(function () {}); }
    root.addEventListener('pointerenter', prefetch, { once: true });
    root.addEventListener('focusin', prefetch, { once: true });
    setTimeout(prefetch, 2500);
    fan.addEventListener('click', function (e) {
      var b = e.target.closest('.tcard');
      if (!b || busy || fan.classList.contains('chosen')) return;
      busy = true;
      load().then(function () {
        var p = { c: cards[rnd(cards.length)], rev: rnd(3) === 0 };
        fan.classList.add('chosen');
        b.classList.add('me');
        putFront(b, p);
        if (!topic) track('tarot_mini_pick', { card: p.c.s + (p.rev ? '.r' : '') });
        return wait(420).then(function () {
          b.classList.add('open');
          b.setAttribute('aria-label', p.c.n + (p.rev ? ' 역방향' : ' 정방향'));
          return wait(500);
        }).then(function () {
          var c = p.c, url = '/c/' + c.s + '/' + (topic ? topic + '/' : p.rev ? 'reversed/' : ''), say = topic ? c.t[topic][p.rev ? 1 : 0] : p.rev ? c.rv : c.up;
          res.innerHTML = '<div class="tm-card"><h3><a href="' + url + '">' + esc(c.n) + '</a> <span class="tr-dir ' + (p.rev ? 'rv' : 'up') + '">' + (p.rev ? '역방향' : '정방향') + '</span></h3>' +
            '<div class="kw ' + (p.rev ? 'rv' : 'up') + '">' + kws(c, p.rev) + '</div><p>' + esc(say) + '</p><div class="advice">' + esc(c.ad) + '</div>' +
            '<div class="t-acts"><a class="btn" href="' + url + '">' + esc(c.n) + ' 자세히</a><a class="btn ghost" href="/draw/?mode=three' + (topic ? '&amp;topic=' + topic : '') + '">세 장 뽑기</a><button type="button" class="btn ghost" id="tm-again">다시 고르기</button></div></div>';
          res.hidden = false;
          busy = false;
        });
      }).catch(function () {
        busy = false;
        res.innerHTML = '<p class="sub">카드를 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.</p>';
        res.hidden = false;
      });
    });
    root.addEventListener('click', function (e) {
      if (!e.target.closest('#tm-again')) return;
      res.hidden = true; res.innerHTML = '';
      fan.classList.remove('chosen');
      fan.querySelectorAll('.tcard').forEach(function (b) {
        b.classList.remove('me', 'open');
        b.setAttribute('aria-label', '엎어 둔 카드 ' + (+b.getAttribute('data-k') + 4) + '번');
        b.querySelector('.tfr').innerHTML = '';
      });
    });
  }

  var full = document.getElementById('tarot-app');
  if (full) Full(full);
  var mini = document.getElementById('tarot-mini');
  if (mini) Mini(mini);
})();
