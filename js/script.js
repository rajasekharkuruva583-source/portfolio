(function () {

  /* ---------- note encryption demo (AES-GCM in the browser) ---------- */
  var noteIn = document.getElementById('noteIn');
  var cipherOut = document.getElementById('cipherOut');
  var plainOut = document.getElementById('plainOut');
  var canCrypto = !!(window.crypto && window.crypto.subtle);
  var aesKey = null, runId = 0;
  function toB64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); }
  async function runCrypto() {
    var id = ++runId, text = noteIn.value;
    if (!canCrypto) { cipherOut.textContent = 'This demo needs a secure (https) page.'; plainOut.textContent = text || ' '; return; }
    if (!text) { cipherOut.textContent = '(empty note, nothing to encrypt)'; plainOut.textContent = ' '; return; }
    try {
      if (!aesKey) aesKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      var iv = crypto.getRandomValues(new Uint8Array(12));
      var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, aesKey, new TextEncoder().encode(text)));
      var back = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, aesKey, ct));
      if (id !== runId) return;
      var all = new Uint8Array(iv.length + ct.length); all.set(iv, 0); all.set(ct, iv.length);
      cipherOut.textContent = toB64(all);
      plainOut.textContent = back;
    } catch (e) { cipherOut.textContent = 'Encryption is not available in this browser.'; }
  }
  noteIn.addEventListener('input', runCrypto);
  runCrypto();

  /* ---------- restaurant ordering demo ---------- */
  var DISHES = {
    BREAKFAST: [['Idli', 50], ['Egg Dosa', 50], ['Poori', 60], ['Special Poori', 80], ['Uggani', 50]],
    NON_VEG: [['Hyderabad Dum Biryani', 120], ['Hyderabad Mutton Biryani', 300], ['Restaurant Special Biryani', 150], ['Kaddi Chicken', 150]]
  };
  var PRICE = {};
  Object.keys(DISHES).forEach(function (c) { DISHES[c].forEach(function (d) { PRICE[d[0]] = d[1]; }); });
  var RUPEE = '\u20B9';
  var curCat = 'BREAKFAST', picked = {};
  var dishList = document.getElementById('dishList');
  var selOut = document.getElementById('selOut');
  var clearBtn = document.getElementById('clearSel');
  var chk = document.getElementById('chk');
  var chkErr = document.getElementById('chkErr');
  var menuArea = document.getElementById('menuArea');
  var conf = document.getElementById('conf');

  function plates() { var n = 0; Object.keys(picked).forEach(function (k) { n += picked[k]; }); return n; }
  function subtotal() { var s = 0; Object.keys(picked).forEach(function (k) { s += picked[k] * PRICE[k]; }); return s; }

  function drawDishes() {
    dishList.innerHTML = '';
    DISHES[curCat].forEach(function (d) {
      var name = d[0], qty = picked[name] || 0;
      var li = document.createElement('li'); li.className = 'dish' + (qty ? ' is-on' : '');
      var info = document.createElement('div');
      var b = document.createElement('b'); b.textContent = name;
      var sm = document.createElement('small'); sm.textContent = RUPEE + d[1];
      info.appendChild(b); info.appendChild(sm);
      var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = qty ? '\u00D7' + qty : '';
      var q = document.createElement('div'); q.className = 'qty';
      var add = document.createElement('button'); add.type = 'button'; add.className = 'add'; add.textContent = '+'; add.setAttribute('aria-label', 'Add ' + name);
      var rem = document.createElement('button'); rem.type = 'button'; rem.textContent = '\u2212'; rem.setAttribute('aria-label', 'Remove ' + name);
      add.addEventListener('click', function () { picked[name] = (picked[name] || 0) + 1; refresh(); });
      rem.addEventListener('click', function () {
        if (picked[name] > 1) { picked[name] -= 1; } else { delete picked[name]; }
        refresh();
      });
      q.appendChild(add); q.appendChild(rem);
      li.appendChild(info); li.appendChild(tag); li.appendChild(q);
      dishList.appendChild(li);
    });
  }
  function drawSel() {
    var n = plates();
    selOut.textContent = n ? n + (n === 1 ? ' plate' : ' plates') + ', subtotal ' + RUPEE + subtotal() : 'Nothing selected yet.';
    clearBtn.hidden = !n;
    chk.hidden = !n;
    if (!n) { chkErr.textContent = ''; }
  }
  function refresh() { drawDishes(); drawSel(); }

  Array.prototype.forEach.call(document.querySelectorAll('.cat'), function (btn) {
    btn.addEventListener('click', function () {
      curCat = btn.getAttribute('data-cat');
      Array.prototype.forEach.call(document.querySelectorAll('.cat'), function (o) { o.setAttribute('aria-pressed', o === btn ? 'true' : 'false'); });
      drawDishes();
    });
  });
  clearBtn.addEventListener('click', function () { picked = {}; refresh(); });

  function orderId() {
    var s = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Math.random().toString(16).slice(2) + '00000000');
    return s.slice(0, 8).toUpperCase();
  }
  function showConfirmation(name, lines, total) {
    conf.innerHTML = '';
    var h = document.createElement('h5'); h.textContent = 'Order placed'; conf.appendChild(h);
    var p1 = document.createElement('p'); p1.textContent = 'Order number ' + orderId() + ' for ' + name; conf.appendChild(p1);
    var p2 = document.createElement('p'); p2.textContent = 'Status: Placed'; conf.appendChild(p2);
    var ul = document.createElement('ul');
    lines.forEach(function (l) {
      var li = document.createElement('li');
      var a = document.createElement('span'); a.textContent = l[0] + ' \u00D7' + l[1];
      var c = document.createElement('span'); c.textContent = RUPEE + l[2];
      li.appendChild(a); li.appendChild(c); ul.appendChild(li);
    });
    conf.appendChild(ul);
    var tot = document.createElement('div'); tot.className = 'total';
    var ta = document.createElement('span'); ta.textContent = 'Total';
    var tb = document.createElement('span'); tb.textContent = RUPEE + total;
    tot.appendChild(ta); tot.appendChild(tb); conf.appendChild(tot);
    var again = document.createElement('button'); again.type = 'button'; again.className = 'btn btn-ghost btn-small'; again.textContent = 'Start a new order';
    again.addEventListener('click', function () {
      conf.hidden = true; menuArea.hidden = false;
      document.getElementById('cName').value = ''; document.getElementById('cPhone').value = '';
      picked = {}; refresh();
    });
    conf.appendChild(again);
    menuArea.hidden = true; conf.hidden = false;
  }
  chk.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('cName').value.trim();
    var phone = document.getElementById('cPhone').value.trim();
    if (!name) { chkErr.textContent = 'Enter your name.'; return; }
    if (!/^[6-9]\d{9}$/.test(phone)) { chkErr.textContent = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.'; return; }
    chkErr.textContent = '';
    var lines = Object.keys(picked).map(function (k) { return [k, picked[k], picked[k] * PRICE[k]]; });
    showConfirmation(name, lines, subtotal());
  });
  refresh();

  /* ---------- show / hide screenshots ---------- */
  var toggle = document.getElementById('shotsToggle');
  var panel = document.getElementById('shotsPanel');
  var label = document.getElementById('shotsLabel');
  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
    panel.hidden = open;
    label.textContent = open ? 'View screenshots' : 'Hide screenshots';
  });

  /* ---------- screenshot tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* ---------- booking-rule simulation ---------- */
  var SLOTS = ['10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM'];
  var booked = {};
  var chosen = SLOTS[1];
  var slotsEl = document.getElementById('slots');
  var logEl = document.getElementById('log');
  var entries = [];

  function drawSlots() {
    slotsEl.innerHTML = '';
    SLOTS.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot' + (booked[s] ? ' is-booked' : '');
      b.setAttribute('aria-pressed', s === chosen ? 'true' : 'false');
      var name = document.createElement('span');
      name.textContent = s;
      var st = document.createElement('small');
      st.textContent = booked[s] ? 'Booked by ' + booked[s] : 'Open';
      b.appendChild(name);
      b.appendChild(st);
      b.addEventListener('click', function () { chosen = s; drawSlots(); });
      slotsEl.appendChild(b);
    });
  }

  function drawLog() {
    logEl.innerHTML = '';
    if (!entries.length) {
      var h = document.createElement('li');
      h.className = 'hint';
      h.textContent = 'Book the same slot as Patient A, then as Patient B, and see what happens.';
      logEl.appendChild(h);
      return;
    }
    entries.slice(0, 4).forEach(function (en) {
      var li = document.createElement('li');
      li.className = en.ok ? 'ok' : 'no';
      var tag = document.createElement('b');
      tag.textContent = en.ok ? 'Confirmed: ' : 'Rejected: ';
      li.appendChild(tag);
      li.appendChild(document.createTextNode(en.text));
      logEl.appendChild(li);
    });
  }

  function book(patient) {
    if (booked[chosen]) {
      entries.unshift({ ok: false, text: patient + ' tried ' + chosen + '. This slot is no longer available (already booked by ' + booked[chosen] + ').' });
    } else {
      booked[chosen] = patient;
      entries.unshift({ ok: true, text: patient + ' booked ' + chosen + '. Appointment booked successfully.' });
    }
    drawSlots();
    drawLog();
  }

  document.getElementById('bookA').addEventListener('click', function () { book('Patient A'); });
  document.getElementById('bookB').addEventListener('click', function () { book('Patient B'); });
  document.getElementById('reset').addEventListener('click', function () {
    booked = {}; entries = []; chosen = SLOTS[1]; drawSlots(); drawLog();
  });

  drawSlots();
  drawLog();

})();

(function () {
  /* ---------- typing effect in the hero ---------- */
  var typed = document.getElementById('typed');
  var phrases = ['Python Developer', 'Backend Developer', 'Django and Flask Developer'];
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typed && !still) {
    var p = 0, i = 0, del = false;
    typed.textContent = '';
    (function tick() {
      var full = phrases[p];
      if (!del) {
        i += 1; typed.textContent = full.slice(0, i);
        if (i === full.length) { del = true; setTimeout(tick, 1500); return; }
      } else {
        i -= 1; typed.textContent = full.slice(0, i);
        if (i === 0) { del = false; p = (p + 1) % phrases.length; }
      }
      setTimeout(tick, del ? 38 : 80);
    })();
  }

  /* ---------- mobile menu ---------- */
  var nav = document.getElementById('nav');
  var toggle = document.getElementById('navToggle');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- highlight the current section in the menu ---------- */
  var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
  var targets = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  function markCurrent(id) {
    links.forEach(function (a) { if (a.getAttribute('href') === '#' + id) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); } });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var id = en.target.id || 'home';
          markCurrent(id);
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section.sec').forEach(function (s) { io.observe(s); });
    markCurrent('home');
    var heroEl = document.querySelector('.hero');
    var heroObs = new IntersectionObserver(function (en) { if (en[0].isIntersecting) markCurrent('home'); }, { rootMargin: '-45% 0px -50% 0px' });
    heroObs.observe(heroEl);
  }

  /* ---------- project filters ---------- */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('.proj'));
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      cards.forEach(function (c) { c.hidden = !(f === 'all' || c.getAttribute('data-cat') === f); });
    });
  });


  /* ---------- scroll highlights: reveal on the way in, and again when scrolling back ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('in', en.isIntersecting); });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- journey line fills as you scroll ---------- */
  var tl = document.querySelector('.tl');
  var ticking = false;
  function updateLine() {
    ticking = false;
    if (!tl) return;
    var r = tl.getBoundingClientRect();
    var p = (window.innerHeight * 0.65 - r.top) / r.height;
    tl.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(updateLine); } }, { passive: true });
  window.addEventListener('resize', updateLine);
  updateLine();

  /* ---------- certificate viewer ---------- */
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  Array.prototype.forEach.call(document.querySelectorAll('[data-cert]'), function (btn) {
    btn.addEventListener('click', function () {
      var im = btn.querySelector('img');
      lbImg.src = im.src; lbImg.alt = im.alt;
      lb.showModal(); document.body.classList.add('locked'); lb.scrollTop = 0;
    });
  });

  /* ---------- case study dialogs ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (btn) {
    btn.addEventListener('click', function () {
      var d = document.getElementById(btn.getAttribute('data-open'));
      if (d && typeof d.showModal === 'function') { d.showModal(); document.body.classList.add('locked'); d.scrollTop = 0; }
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('dialog.case, dialog.lightbox'), function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { document.body.classList.remove('locked'); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-close]'), function (b) { b.addEventListener('click', function () { d.close(); }); });
  });

})();
