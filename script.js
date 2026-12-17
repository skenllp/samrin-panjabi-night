(function () {
  'use strict';

  /* Event: Monday 21 Dec 2026, 5:00 PM IST (UTC+5:30) */
  var EVENT_START = new Date('2026-12-21T17:00:00+05:30');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- colourful "BRIGHT COLOUR" letters ---------- */
  (function colourWord() {
    var el = document.getElementById('dressWord');
    if (!el) return;
    var palette = ['#ffe600', '#ff9100', '#ffffff', '#69f0ae', '#40c4ff', '#ffd1e8', '#ffab40'];
    var words = el.textContent.trim().split(' ');
    var i = 0;
    el.textContent = '';
    words.forEach(function (word, wi) {
      var w = document.createElement('span');
      w.className = 'w';
      word.split('').forEach(function (ch) {
        var s = document.createElement('span');
        s.className = 'l';
        s.textContent = ch;
        s.style.color = palette[i % palette.length];
        s.style.animationDelay = (i * 0.12) + 's';
        w.appendChild(s);
        i++;
      });
      el.appendChild(w);
      if (wi < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
  })();

  /* ---------- reveal on scroll ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- countdown ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  function tick() {
    var diff = EVENT_START - new Date();
    if (diff <= 0) {
      ['cd-d', 'cd-h', 'cd-m', 'cd-s'].forEach(function (id) { $(id).textContent = '00'; });
      $('cd-msg').textContent = 'The celebration has begun! 🎉';
      return false;
    }
    var s = Math.floor(diff / 1000);
    $('cd-d').textContent = pad(Math.floor(s / 86400));
    $('cd-h').textContent = pad(Math.floor(s % 86400 / 3600));
    $('cd-m').textContent = pad(Math.floor(s % 3600 / 60));
    $('cd-s').textContent = pad(s % 60);
    return true;
  }
  if (tick()) {
    var timer = setInterval(function () { if (!tick()) clearInterval(timer); }, 1000);
  }

  /* ---------- add to calendar (.ics) ---------- */
  $('addCal').addEventListener('click', function () {
    var ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Samrin//Punjabi Night//EN',
      'BEGIN:VEVENT',
      'UID:punjabi-night-20261221@samrin',
      'DTSTAMP:20261216T000000Z',
      'DTSTART:20261221T113000Z',   // 5:00 PM IST
      'DTEND:20261221T153000Z',     // 9:00 PM IST
      "SUMMARY:Samrin's Punjabi Night",
      'LOCATION:Periyar Pavilion\\, Kuttamassery\\, Thottumugham\\, Aluva',
      'DESCRIPTION:Dress code: Bright colour',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Samrins-Punjabi-Night.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  /* ---------- WhatsApp share ---------- */
  var msg = "You're invited to Samrin's Punjabi Night! 🎉\n" +
    'Monday, 21.12.2026 · 5:00 PM\n' +
    'Periyar Pavilion, Thottumugham, Aluva\n' +
    'Dress code: Bright Colour 🌈\n' +
    (location.protocol.indexOf('http') === 0 ? location.href : '');
  $('waShare').href = 'https://wa.me/?text=' + encodeURIComponent(msg);

  /* ---------- background music (Kudumayi) ---------- */
  (function initMusic() {
    var audio = document.getElementById('bgMusic');
    var btn = document.getElementById('musicBtn');
    if (!audio || !btn) return;
    var label = btn.querySelector('.music-label');

    function setPlayingUI(playing) {
      btn.classList.toggle('playing', playing);
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      btn.setAttribute('aria-label', playing ? 'Pause song' : 'Play song');
      if (label) label.textContent = playing ? 'Playing' : 'Play';
    }

    function tryPlay() {
      var p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          setPlayingUI(true);
          removeUnlockListeners();
        }).catch(function () {
          setPlayingUI(false);
        });
      }
    }

    function unlockOnFirstInteraction(e) {
      if (btn.contains(e.target)) return;
      tryPlay();
    }

    function removeUnlockListeners() {
      ['pointerdown', 'touchstart', 'keydown'].forEach(function (evt) {
        document.removeEventListener(evt, unlockOnFirstInteraction);
      });
    }

    ['pointerdown', 'touchstart', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, unlockOnFirstInteraction, { passive: true });
    });

    btn.addEventListener('click', function () {
      if (audio.paused) {
        tryPlay();
      } else {
        audio.pause();
        setPlayingUI(false);
        removeUnlockListeners();
      }
    });

    audio.addEventListener('play', function () { setPlayingUI(true); });
    audio.addEventListener('pause', function () { setPlayingUI(false); });

    /* Attempt autoplay immediately on load */
    tryPlay();
  })();

  /* ---------- falling petals ---------- */
  var canvas = $('petals');
  if (!canvas || reduceMotion) { if (canvas) canvas.remove(); return; }
  var ctx = canvas.getContext('2d');
  var colours = ['#ff9f1c', '#ffb703', '#ff4fa3', '#ff5252', '#ffd54f', '#69f0ae'];
  var W, H, petals = [], dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.max(14, Math.min(36, Math.round(W / 40)));
    while (petals.length < n) petals.push(make(true));
    petals.length = n;
  }
  function make(anywhere) {
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -20,
      r: 5 + Math.random() * 7,
      vy: 0.6 + Math.random() * 1.1,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.01 + Math.random() * 0.02,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.05,
      c: colours[Math.floor(Math.random() * colours.length)]
    };
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    petals.forEach(function (p, i) {
      p.sway += p.swaySpeed;
      p.x += Math.sin(p.sway) * 0.8;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.y > H + 20) petals[i] = make(false);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r, p.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    raf = requestAnimationFrame(draw);
  }
  var raf;
  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(draw);
  });
  raf = requestAnimationFrame(draw);
})();
