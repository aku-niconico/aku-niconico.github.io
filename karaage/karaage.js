/* 毎食唐揚（サークルページ）の動き。外部のライブラリは使わない */
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* スクロールで現れる */
  var targets = $$('.rv');
  if ('IntersectionObserver' in window && !calm) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('in'); });
  }

  /* 空の星 */
  var stars = $('.hero-stars');
  if (stars) {
    var html = '';
    for (var k = 0; k < 70; k++) {
      var s = Math.random() < .2 ? 3 : 2;
      html += '<i style="left:' + (Math.random() * 100).toFixed(2) + '%;top:' + (Math.random() * 62).toFixed(2) +
        '%;width:' + s + 'px;height:' + s + 'px;--t:' + (Math.random() * 4).toFixed(2) + 's"></i>';
    }
    stars.innerHTML = html;
  }

  /* ナビと現在地、背景の動き */
  var nav = $('.kn');
  var spy = $$('.kn-links a[href^="#"]').map(function (a) { return { a: a, el: $(a.getAttribute('href')) }; })
    .filter(function (x) { return x.el; });
  var sky = $('.hero-sky');
  var words = $$('.bigword span');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.pageYOffset, vh = window.innerHeight;
    if (nav) nav.classList.toggle('solid', y > 40);
    var cur = null;
    spy.forEach(function (s) { if (s.el.getBoundingClientRect().top < vh * .4) cur = s; });
    spy.forEach(function (s) {
      var on = s === cur;
      if (on && !s.a.classList.contains('on')) {
        var ul = s.a.closest('ul');
        if (ul && ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: s.a.parentNode.offsetLeft - 24, behavior: 'smooth' });
      }
      s.a.classList.toggle('on', on);
    });
    if (calm) return;
    if (sky && y < vh * 1.2) sky.style.transform = 'translate3d(0,' + (y * .22) + 'px,0)';
    words.forEach(function (w) {
      var r = w.parentNode.getBoundingClientRect();
      if (r.bottom < -40 || r.top > vh + 40) return;
      var p = (r.top - vh / 2) / vh;
      w.style.transform = 'translate3d(' + (p * 22 - 8) + '%,0,0)';
    });
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* 表紙をマウスに合わせて少し傾ける */
  var hero = $('.hero'), book = $('[data-tilt]');
  if (hero && book && !calm && window.matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var b = hero.getBoundingClientRect();
      var x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      book.style.setProperty('--ry', (-14 + (x - .5) * 16).toFixed(2) + 'deg');
      book.style.setProperty('--rx', (4 - (y - .5) * 8).toFixed(2) + 'deg');
      book.style.setProperty('--sx', (100 - x * 100).toFixed(1) + '%');
      hero.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      hero.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    hero.addEventListener('pointerleave', function () {
      book.style.removeProperty('--ry'); book.style.removeProperty('--rx'); book.style.removeProperty('--sx');
    });
  }

  /* 会場の図：data-vb-sp があれば、スマホではその範囲に詰めて大きく見せる */
  var narrow = window.matchMedia('(max-width: 600px)');
  var maps = $$('.map-svg[data-vb-sp]');
  var fit = function () {
    maps.forEach(function (m) { m.setAttribute('viewBox', m.getAttribute(narrow.matches ? 'data-vb-sp' : 'data-vb')); });
  };
  if (maps.length) {
    fit();
    if (narrow.addEventListener) narrow.addEventListener('change', fit); else narrow.addListener(fit);
  }

  /* 12月31日の東京の天気（気象庁の週間天気予報。範囲に入るまでは案内だけ） */
  var wx = $('#wx');
  if (wx && window.fetch) {
    var DAY = '2026-12-31';
    var say = function (t) { wx.innerHTML = '<p class="wx-wait">' + t + '</p>'; };
    var kind = function (code) {
      var c = String(code).charAt(0);
      return c === '1' ? ['☀', '晴れ'] : c === '2' ? ['☁', 'くもり'] : c === '3' ? ['☂', '雨'] : c === '4' ? ['❄', '雪'] : ['・', '不明'];
    };
    fetch('https://www.jma.go.jp/bosai/forecast/data/forecast/130000.json')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var week = d[1].timeSeries;
        var i = week[0].timeDefines.findIndex(function (t) { return t.indexOf(DAY) === 0; });
        if (i < 0) { say('まだ予報の範囲に入っていません。12月24日ごろから、ここに予報が出ます。'); return; }
        var area = week[0].areas[0], temp = week[1].areas[0];
        var k = kind(area.weatherCodes[i]);
        var pop = area.pops && area.pops[i] !== '' ? area.pops[i] + '%' : '－';
        var lo = temp.tempsMin[i] || '－', hi = temp.tempsMax[i] || '－';
        wx.innerHTML = '<div class="wx-day"><span class="wx-ic" aria-hidden="true">' + k[0] + '</span><div><p class="wx-t">' + k[1] +
          '</p><p class="wx-s">降水確率 <b>' + pop + '</b>　最高 <b>' + hi + '℃</b>　最低 <b>' + lo + '℃</b></p></div></div>';
      })
      .catch(function () { say('予報を読み込めませんでした。下のリンクから気象庁の予報を見てください。'); });
  }

  /* ── 試し読み：右綴じ。見開きは右が偶数ページ、左が奇数ページ ── */
  // data-dir＝画像の置き場所、data-n＝枚数、data-ratio＝縦横比、data-spread＝見開きの組み（"1|2,3|4,5"）
  function initReader(R) {
  var DIR = R.getAttribute('data-dir') || 'sample/';
  var N = +(R.getAttribute('data-n') || 30), RATIO = +(R.getAttribute('data-ratio') || 1241 / 1760);
  var FIXED = R.getAttribute('data-spread');
  var stage = $('.rd-stage', R), track = $('.rd-track', R), range = $('.rd-range', R), count = $('.rd-count', R);
  var btnNext = $('.rd-arrow.next', R), btnPrev = $('.rd-arrow.prev', R), btnFull = $('.rd-full', R);
  var jumps = $$('.rd-jump button', R);
  var wide = window.matchMedia('(min-width: 900px)');
  var groups = [], idx = 0, spread = null;
  var pad = function (n) { return ('00' + n).slice(-3); };

  function makeGroups(sp) {
    var g = [];
    if (!sp) { for (var p = 1; p <= N; p++) g.push([p]); return g; }
    if (FIXED) return FIXED.split('|').map(function (x) { return x.split(',').map(Number); });
    g.push([1]);
    for (var q = 2; q <= N; q += 2) g.push(q + 1 <= N ? [q, q + 1] : [q]);
    return g;
  }
  function slideOf(page) {
    for (var i = 0; i < groups.length; i++) if (groups[i].indexOf(page) >= 0) return i;
    return 0;
  }
  function build() {
    var sp = wide.matches;
    if (sp === spread) return;
    var keep = groups.length ? groups[idx][0] : 1;
    spread = sp;
    groups = makeGroups(sp);
    // track は dir="rtl" なので、先に書いた偶数ページが右に来る
    track.innerHTML = groups.map(function (g) {
      return '<div class="rd-slide' + (g.length > 1 ? ' pair' : '') + '">' + g.map(function (p) {
        return '<div class="rd-page"><img data-src="' + DIR + 'p' + pad(p) + '.webp" alt="試し読み ' + p + 'ページ" draggable="false"></div>';
      }).join('') + '</div>';
    }).join('');
    range.max = groups.length - 1;
    size();
    go(slideOf(keep), false);
  }
  function size() {
    var full = R.classList.contains('full');
    var W = track.clientWidth;
    var per = spread ? 2 : 1;
    var availH = full ? stage.clientHeight : Math.min(window.innerHeight * .8, 980);
    var side = spread ? 140 : (W < 600 && !full ? 24 : (full ? 0 : 110));
    var ph = Math.min(availH, (W - side) / per / RATIO);
    R.style.setProperty('--ph', Math.floor(ph) + 'px');
  }
  function load(i) {
    for (var k = i - 1; k <= i + 2; k++) {
      var sl = track.children[k];
      if (!sl) continue;
      $$('img[data-src]', sl).forEach(function (m) {
        m.onload = function () { m.classList.add('ok'); };
        m.src = m.getAttribute('data-src');
        m.removeAttribute('data-src');
      });
    }
  }
  function update() {
    var g = groups[idx];
    count.textContent = (g.length > 1 ? g[0] + '–' + g[1] : g[0]) + ' / ' + N;
    range.value = idx;
    btnPrev.disabled = idx <= 0;
    btnNext.disabled = idx >= groups.length - 1;
    var cur = null;
    jumps.forEach(function (b) { if (+b.getAttribute('data-page') <= g[g.length - 1]) cur = b; });
    jumps.forEach(function (b) { b.classList.toggle('on', b === cur); });
    load(idx);
  }
  function go(i, smooth) {
    idx = Math.max(0, Math.min(groups.length - 1, i));
    // 右から左へ流れる並びでは scrollLeft は 0 から負の向きへ進む
    track.scrollTo({ left: -idx * track.clientWidth, behavior: smooth && !calm ? 'smooth' : 'auto' });
    update();
  }
  var st = null;
  track.addEventListener('scroll', function () {
    if (st) window.clearTimeout(st);
    st = window.setTimeout(function () {
      var i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
      if (i !== idx) { idx = i; update(); }
    }, 60);
    var near = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
    load(near);
  }, { passive: true });

  btnNext.addEventListener('click', function () { go(idx + 1, true); });
  btnPrev.addEventListener('click', function () { go(idx - 1, true); });
  range.addEventListener('input', function () { go(+range.value, false); });
  jumps.forEach(function (b) {
    b.addEventListener('click', function () { go(slideOf(+b.getAttribute('data-page')), true); });
  });
  function key(e) {
    if (e.key === 'ArrowLeft') { go(idx + 1, true); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { go(idx - 1, true); e.preventDefault(); }
    else if (e.key === 'Escape' && R.classList.contains('full')) { setFull(false); }
  }
  R.addEventListener('keydown', key);

  var modal = R.classList.contains('modal'), opener = null;
  function setFull(on) {
    R.classList.toggle('full', on);
    if (modal && !on && opener) { opener.focus({ preventScroll: true }); }
    document.body.classList.toggle('reading', on);
    btnFull.setAttribute('aria-pressed', on);
    if (on) R.focus({ preventScroll: true });
    window.requestAnimationFrame(function () { size(); go(idx, false); });
  }
  btnFull.addEventListener('click', function () { setFull(!R.classList.contains('full')); });

  var rt = null;
  window.addEventListener('resize', function () {
    if (rt) window.clearTimeout(rt);
    rt = window.setTimeout(function () { size(); go(idx, false); }, 80);
  });
  if (wide.addEventListener) wide.addEventListener('change', build); else wide.addListener(build);
  build();
  return { open: function (from) { opener = from || null; go(0, false); setFull(true); } };
  }

  /* ── 部数予測：当日の数は sales.json から読む（Aku さんの報告を Claude が反映する） ── */
  (function () {
    var rows = document.getElementById('fc-rows');
    if (!rows || !window.fetch) return;
    function load() {
      fetch('sales.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
        var trs = rows.querySelectorAll('tr'), sum = 0, any = false;
        (d.slots || []).forEach(function (sl, i) {
          var cell = trs[i] && trs[i].querySelector('.fc-act');
          if (!cell) return;
          if (typeof sl.actual === 'number') { cell.textContent = sl.actual + '部'; sum += sl.actual; any = true; }
          else cell.textContent = '−';
        });
        if (!any) return;
        document.getElementById('fc-total').textContent = sum + '部';
        document.getElementById('fc-upd').textContent = (d.updated ? '最終更新：' + d.updated + '　' : '') + '残り ' + Math.max(0, (d.carried || 0) - sum) + '部';
      }).catch(function () {});
    }
    load();
    window.setInterval(load, 5 * 60 * 1000);
  })();

  /* ── 買う予定の投票：Firestore（mynews-7bf80 の karaage_votes/counts）。ルールで「1つを1だけ増やす」と「読む」だけを許している ── */
  (function () {
    var box = document.getElementById('fc-vote');
    if (!box || !window.fetch) return;
    var KEY = 'AIzaSyAoH4eBWH9lBcIf0pRWN2FwuK9wwxxr4Oo';
    var DOC = 'projects/mynews-7bf80/databases/(default)/documents/karaage_votes/counts';
    var API = 'https://firestore.googleapis.com/v1/';
    var LS = 'karaage_vote_c109';
    var btns = $$('.fv', box), msg = document.getElementById('fv-msg');
    var voted = null;
    try { voted = window.localStorage.getItem(LS); } catch (e) {}
    function show(f) {
      ['day', 'mail', 'cevo'].forEach(function (k) {
        var b = box.querySelector('[data-n="' + k + '"]');
        if (b && f && f[k]) b.textContent = f[k].integerValue;
      });
    }
    function lock() {
      btns.forEach(function (b) { b.disabled = true; b.classList.toggle('on', b.getAttribute('data-k') === voted); });
      if (voted) msg.textContent = 'ありがとうございます！ 押していただいた分は、部数の目安にします。';
    }
    function load() {
      fetch(API + DOC + '?key=' + KEY).then(function (r) { return r.json(); }).then(function (d) { show(d.fields); }).catch(function () {});
    }
    if (voted) lock();
    load();
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (voted) return;
        var k = b.getAttribute('data-k');
        btns.forEach(function (x) { x.disabled = true; });
        fetch(API + 'projects/mynews-7bf80/databases/(default)/documents:commit?key=' + KEY, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ writes: [{ transform: { document: DOC, fieldTransforms: [{ fieldPath: k, increment: { integerValue: '1' } }] }, currentDocument: { exists: true } }] })
        }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          voted = k;
          try { window.localStorage.setItem(LS, k); } catch (e) {}
          lock(); load();
        }).catch(function () {
          btns.forEach(function (x) { x.disabled = false; });
          msg.textContent = 'うまく送れませんでした。時間をおいて、もう一度押してください。';
        });
      });
    });
  })();

  $$('.reader').forEach(function (R) {
    var api = initReader(R);
    if (!R.id) return;
    $$('[data-open="' + R.id + '"]').forEach(function (b) {
      b.addEventListener('click', function () { api.open(b); });
    });
  });
})();
