/* parks-pal.com home page: reveals, counters and the hands-on bits. */
(function () {
  var doc = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, from) { return (from || document).querySelector(s); };
  var $$ = function (s, from) { return Array.prototype.slice.call((from || document).querySelectorAll(s)); };

  // ---------- Counters ----------
  function format(n, decimals) {
    return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }
  // The final number stays in place, invisible, to hold the width; the moving one sits on top of it.
  function zero(el) {
    var ghost = document.createElement('span'), live = document.createElement('span');
    ghost.className = 'ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.textContent = el.textContent;
    live.className = 'live';
    live.textContent = format(0, Number(el.dataset.dec));
    el.textContent = '';
    el.append(ghost, live);
  }
  if (!still) $$('.count').forEach(zero);
  function count(el) {
    if (still) return;
    var to = Number(el.dataset.to), dec = Number(el.dataset.dec), live = el.lastChild, from = null;
    cancelAnimationFrame(el.raf);
    function step(now) {
      if (from === null) from = now;
      var p = Math.min((now - from) / 1600, 1);
      live.textContent = format(to * (1 - Math.pow(1 - p, 4)), dec);
      if (p < 1) el.raf = requestAnimationFrame(step);
    }
    el.raf = requestAnimationFrame(step);
  }

  // ---------- Reveal on scroll ----------
  var targets = $$('.rv, .map, .species, .goal, .visual, .count');
  function reveal(el) {
    el.classList.add('in');
    if (el.classList.contains('count') && !el.closest('.year:not(.on)')) count(el);
  }
  if (still) {
    targets.forEach(function (el) { el.classList.add('in'); });
  } else if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        seen.unobserve(entry.target);
        reveal(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { seen.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('in'); });
  }

  // ---------- Which section the jump links are on, and the scroll cue ----------
  var links = $$('.jump a');
  var sections = links.map(function (a) { return $(a.getAttribute('href')); });
  var splash = $('.splash');
  var lastOn = null, queued = false;
  function mark() {
    queued = false;
    document.body.classList.toggle('moved', window.scrollY > 40);
    document.body.classList.toggle('scrolled', splash.getBoundingClientRect().bottom < window.innerHeight * 0.3);
    var on = null;
    sections.forEach(function (s, i) { if (s.getBoundingClientRect().top < window.innerHeight * 0.4) on = i; });
    if (on === sections.length - 1 && sections[on].getBoundingClientRect().bottom < 80) on = null;
    if (on === lastOn) return;
    lastOn = on;
    links.forEach(function (a, i) {
      a.classList.toggle('on', i === on);
      if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (on !== null) {
      var row = links[on].parentNode;
      if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: links[on].offsetLeft - 40, behavior: still ? 'auto' : 'smooth' });
    }
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();

  // ---------- Park paintings ----------
  (function () {
    var slides = $$('.slide'), dots = $$('.dot'), play = $('.play'), caption = $('.caption');
    var at = 0, wanted = 0, timer = null, running = !still, visible = true;
    function load(i) {
      var img = $('img', slides[i]);
      if (img.dataset.src) {
        img.srcset = img.dataset.srcset;
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
      return img;
    }
    // Swap only once the next painting has arrived, so a slow connection never fades to nothing.
    function show(i) {
      wanted = (i + slides.length) % slides.length;
      var target = wanted, img = load(target);
      var swap = function () {
        if (target !== wanted) return;
        at = target;
        slides.forEach(function (s, n) {
          s.classList.toggle('on', n === at);
          s.setAttribute('aria-hidden', String(n !== at));
        });
        dots.forEach(function (d, n) {
          if (n === at) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        });
        caption.textContent = slides[at].dataset.park;
        schedule();
      };
      if (img.complete && img.naturalWidth) swap();
      else img.addEventListener('load', swap, { once: true });
    }
    function schedule() {
      clearTimeout(timer);
      if (running && visible && !document.hidden) timer = setTimeout(function () { show(at + 1); }, 6500);
    }
    function setRunning(on) {
      running = on;
      play.classList.toggle('paused', !on);
      play.setAttribute('aria-label', on ? 'Pause the slideshow' : 'Play the slideshow');
      schedule();
    }
    // Any choice by the visitor stops the timer; the play button starts it again.
    function choose(i) { setRunning(false); show(i); }
    $$('.step').forEach(function (b) { b.addEventListener('click', function () { choose(at + Number(b.dataset.step)); }); });
    dots.forEach(function (d) { d.addEventListener('click', function () { choose(Number(d.dataset.slide)); }); });
    play.addEventListener('click', function () { setRunning(!running); });
    var hero = $('.splash'), from = null;
    hero.addEventListener('pointerdown', function (e) {
      from = e.pointerType === 'mouse' || e.target.closest('a, button') ? null : [e.clientX, e.clientY];
    });
    hero.addEventListener('pointerup', function (e) {
      if (!from) return;
      var dx = e.clientX - from[0], dy = e.clientY - from[1];
      from = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) choose(at + (dx < 0 ? 1 : -1));
    });
    document.addEventListener('visibilitychange', schedule);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; schedule(); }, { threshold: 0.3 }).observe(hero);
    }
    if (document.readyState === 'complete') setRunning(running);
    else window.addEventListener('load', function () { setRunning(running); });
  })();

  // ---------- Badges ----------
  var detail = $('.detail'), art = $('.detail-art'), artImg = $('img', art), mystery = $('.mystery', art);
  var badges = $$('.pin-badge');
  var sheetMode = window.matchMedia('(max-width: 899px)');
  var chosen = null;
  function closeSheet() {
    detail.classList.remove('open');
    if (chosen) chosen.classList.remove('on');
    chosen = null;
  }
  function choose(btn, openSheet) {
    if (chosen && chosen !== btn) chosen.classList.remove('on');
    chosen = btn;
    btn.classList.add('on');
    var img = $('img', btn);
    artImg.hidden = !img;
    mystery.hidden = !!img;
    if (img) artImg.src = img.getAttribute('src');
    $('.detail-name').textContent = btn.dataset.name;
    $('.detail-desc').textContent = btn.dataset.desc;
    art.classList.remove('pop');
    void art.offsetWidth;
    art.classList.add('pop');
    if (openSheet) detail.classList.add('open');
  }
  badges.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (sheetMode.matches && chosen === btn && detail.classList.contains('open')) closeSheet();
      else choose(btn, sheetMode.matches);
    });
    btn.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse' && !sheetMode.matches) choose(btn, false);
    });
    btn.addEventListener('focus', function () { if (!sheetMode.matches) choose(btn, false); });
    // Lean the patch toward the pointer.
    btn.addEventListener('pointermove', function (e) {
      if (still || e.pointerType !== 'mouse') return;
      var r = btn.getBoundingClientRect();
      btn.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 36 + 'deg');
      btn.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 36 + 'deg');
    });
    btn.addEventListener('pointerleave', function () {
      btn.style.removeProperty('--rx');
      btn.style.removeProperty('--ry');
    });
  });
  $('.detail .close').addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  document.addEventListener('click', function (e) {
    if (detail.classList.contains('open') && !e.target.closest('.detail, .pin-badge')) closeSheet();
  });
  new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting && detail.classList.contains('open')) closeSheet();
  }).observe($('#badges'));

  // ---------- Filter chips ----------
  function press(group, btn) {
    $$('button', group).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
  }
  var badgeChips = $('[data-filter="badges"]');
  badgeChips.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    press(badgeChips, btn);
    closeSheet();
    var pins = $('.pins');
    pins.style.minHeight = '';
    if (!pins.dataset.full) pins.dataset.full = pins.offsetHeight;
    if (btn.dataset.value !== 'all') pins.style.minHeight = pins.dataset.full + 'px';
    var shown = 0;
    badges.forEach(function (b) {
      b.hidden = btn.dataset.value !== 'all' && b.dataset.group !== btn.dataset.value;
      if (!b.hidden) b.style.setProperty('--i', shown++);
    });
  });
  var mapChips = $('[data-filter="map"]');
  mapChips.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    press(mapChips, btn);
    $('.map').dataset.show = btn.dataset.value;
  });
  var dayChips = $('.days');
  dayChips.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    press(dayChips, btn);
    $$('.plan-day').forEach(function (d) { d.classList.toggle('on', d.dataset.day === btn.dataset.day); });
  });

  // ---------- Year in review ----------
  var tabs = $$('.years button');
  function showYear(key) {
    tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.year === key)); });
    $$('.year').forEach(function (y) {
      var on = y.dataset.year === key;
      y.classList.toggle('on', on);
      if (on) $$('.count', y).forEach(count);
    });
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { showYear(t.dataset.year); }); });
  $$('.chapter').forEach(function (c) { c.addEventListener('click', function () { showYear(c.dataset.go); }); });

  // ---------- Scrapbooks ----------
  var NAMES = ['Cover', 'Day 1', 'Field notes'];
  var panels = $$('.book-panel'), turns = $$('[data-turn]'), at = 0, book = panels[0], touched = false;
  function turnTo(n) {
    at = Math.max(0, Math.min(n, NAMES.length - 1));
    $$('.page', book).forEach(function (p, i) {
      p.classList.toggle('turned', i < at);
      p.classList.toggle('showing', i === at);
      p.setAttribute('aria-hidden', String(i !== at));
    });
    $('.page-no').textContent = NAMES[at];
    turns[0].disabled = at === 0;
    turns[1].disabled = at === NAMES.length - 1;
  }
  turns.forEach(function (b) {
    b.addEventListener('click', function () { touched = true; turnTo(at + Number(b.dataset.turn)); });
  });
  $$('.spine-book').forEach(function (s) {
    s.addEventListener('click', function () {
      touched = true;
      $$('.spine-book').forEach(function (o) { o.classList.toggle('on', o === s); });
      panels.forEach(function (p) {
        p.classList.toggle('on', p.dataset.book === s.dataset.book);
        if (p.classList.contains('on')) book = p;
      });
      turnTo(0);
      // On a phone the book is below the shelf, so bring it into view.
      if (sheetMode.matches) $('.reader').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
    });
  });
  var x = null;
  $('.books').addEventListener('pointerdown', function (e) { x = e.clientX; });
  $('.books').addEventListener('pointerup', function (e) {
    if (x === null) return;
    var moved = e.clientX - x;
    x = null;
    touched = true;
    if (moved > 40) turnTo(at - 1);
    else turnTo(moved < -40 || at < NAMES.length - 1 ? at + 1 : 0);
  });
  turnTo(0);
  // Open the cover once, the first time the book is properly on screen.
  if (!still && 'IntersectionObserver' in window) {
    var opener = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      opener.disconnect();
      setTimeout(function () { if (!touched) turnTo(1); }, 1400);
    }, { threshold: 0.6 });
    opener.observe($('.reader'));
  }

  // ---------- Field guide cards ----------
  $$('.flip').forEach(function (card) {
    function toggle() { card.classList.toggle('on'); }
    card.addEventListener('click', function () { if (!window.matchMedia('(hover: hover)').matches) toggle(); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  // ---------- Trail profile ----------
  var data = JSON.parse($('#trail-data').textContent);
  var trail = $('.trail'), chart = $('.chart'), you = $('.terrain .you'), cursor = $('.cursor'), readout = $('.readout');
  var samples = data.s, last = samples.length - 1, rest = readout.innerHTML;
  // Out and back: the second half of the chart walks the same line home.
  function walk(part) {
    part = Math.max(0, Math.min(part, 1));
    var i = Math.round(part * last * 2);
    var s = samples[i <= last ? i : last * 2 - i];
    trail.classList.add('live');
    you.setAttribute('cx', s[0]);
    you.setAttribute('cy', s[1]);
    cursor.style.left = part * 100 + '%';
    readout.innerHTML = '<b>' + (part * data.miles).toFixed(1) + ' mi</b> along, <b>' +
      format(Math.max(s[2], 0), 0) + ' ft</b> above the trailhead';
    chart.setAttribute('aria-valuenow', Math.round(part * data.miles * 10));
    chart.setAttribute('aria-valuetext', (part * data.miles).toFixed(1) + ' miles, ' + s[2] + ' feet');
    return part;
  }
  var where = 0, hiking = null;
  function scrub(e) {
    cancelAnimationFrame(hiking);
    var r = chart.getBoundingClientRect();
    where = walk((e.clientX - r.left) / r.width);
  }
  chart.addEventListener('pointermove', scrub);
  chart.addEventListener('pointerdown', scrub);
  chart.addEventListener('keydown', function (e) {
    var step = e.key === 'ArrowRight' ? 0.04 : e.key === 'ArrowLeft' ? -0.04 : 0;
    if (!step) return;
    e.preventDefault();
    cancelAnimationFrame(hiking);
    where = walk(where + step);
  });
  chart.addEventListener('pointerleave', function (e) {
    if (e.pointerType !== 'mouse') return;
    trail.classList.remove('live');
    readout.innerHTML = rest;
  });
})();
