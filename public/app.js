(function () {
  'use strict';
  var d = document, $ = function (s, e) { return (e || d).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || d).querySelectorAll(s)); };
  function get(k, f) { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function money(n) { return 'S$' + Number(n).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  // ad click ids: remembered for this visit, passed to checkout
  var at = {}; try { at = JSON.parse(sessionStorage.getItem('as_attr')) || {}; } catch (e) {}
  new URLSearchParams(location.search).forEach(function (v, k) { if (/^(gclid|gbraid|wbraid|fbclid)$/.test(k)) at[k] = v; });
  try { if (Object.keys(at).length) sessionStorage.setItem('as_attr', JSON.stringify(at)); } catch (e) {}
  // cart
  var cart = get('as_cart', []); if (!Array.isArray(cart)) cart = [];
  cart = cart.map(function (x) { return Array.isArray(x) ? [String(x[0]), +x[1] || 1] : null; }).filter(Boolean);
  function badge() { var n = cart.reduce(function (s, x) { return s + x[1]; }, 0), b = $('.cb .n'); b.textContent = n; b.hidden = !n; $('.cb').setAttribute('aria-label', 'Cart, ' + n + (n === 1 ? ' item' : ' items')); }
  function save() { set('as_cart', cart); badge(); }
  badge();
  addEventListener('storage', function (e) { if (e.key === 'as_cart') { cart = get('as_cart', []); badge(); } });
  function add(id, q) { id = String(id); var l = cart.filter(function (x) { return x[0] === id; })[0]; if (l) l[1] = Math.min(99, l[1] + q); else cart.push([id, q]); save(); }
  window.asAdd = add;
  // tank builder: its script loads when the visitor gets near it
  var bl = $('#build');
  if (bl) { var ld = function () { if (ld.x) return; ld.x = 1; var s = d.createElement('script'); s.src = bl.dataset.js; d.body.append(s); }; if ('IntersectionObserver' in window && location.hash !== '#build') { var bo = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { bo.disconnect(); ld(); } }, { rootMargin: '500px' }); bo.observe(bl); } else ld(); }
  // mascot: moves for a few seconds when it comes into view
  if ('IntersectionObserver' in window) { var fo = new IntersectionObserver(function (l) { l.forEach(function (e) { e.target.classList.toggle('go', e.isIntersecting); }); }, { threshold: .4 }), fw = function (r) { $$('.fi', r).forEach(function (f) { fo.observe(f); }); }; fw(d); }
  // menu
  var menu = $('.menu');
  if (menu) {
    menu.addEventListener('toggle', function () { if (menu.open && innerWidth >= 1000) $$('.mp details').forEach(function (x) { x.open = true; }); });
    d.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') { menu.open = false; $('summary', menu).focus(); } });
    menu.addEventListener('focusout', function (e) { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
  }
  // search suggestions
  var q = $('#q');
  if (q) {
    var box = d.createElement('ul'), t, cur = -1, last = ''; box.className = 'sg'; box.id = 'sg'; box.hidden = true; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Suggestions'); q.form.appendChild(box);
    q.setAttribute('role', 'combobox'); q.setAttribute('aria-controls', 'sg'); q.setAttribute('aria-expanded', 'false'); q.setAttribute('aria-autocomplete', 'list');
    var close = function () { box.hidden = true; cur = -1; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); };
    var opt = function (x, i) { var li = d.createElement('li'), a = d.createElement('a'); li.setAttribute('role', 'option'); li.id = 'sg' + i; li.setAttribute('aria-selected', 'false'); a.href = x.u; a.tabIndex = -1; if (x.p) { var im = new Image(48, 48); im.src = x.i; im.alt = ''; var s = d.createElement('span'); s.textContent = x.t; var b = d.createElement('b'); b.className = 'pri'; b.textContent = x.p; a.append(im, s, b); } else { a.className = 'c'; a.textContent = 'Category: ' + x.t; } li.append(a); return li; };
    q.addEventListener('input', function () { clearTimeout(t); var v = q.value.trim(); if (v.length < 2) return close(); t = setTimeout(function () { last = v; fetch('/api/suggest?q=' + encodeURIComponent(v)).then(function (r) { return r.json(); }).then(function (r) { if (v !== last || d.activeElement !== q) return; var l = r.p.concat(r.c); box.replaceChildren.apply(box, l.map(opt)); cur = -1; box.hidden = !l.length; q.setAttribute('aria-expanded', String(!!l.length)); }).catch(close); }, 160); });
    q.addEventListener('keydown', function (e) {
      if (box.hidden) return; var o = $$('li', box);
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (cur >= 0) o[cur].setAttribute('aria-selected', 'false'); cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + o.length + (cur < 0 && e.key === 'ArrowUp' ? 1 : 0)) % o.length; o[cur].setAttribute('aria-selected', 'true'); o[cur].scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', o[cur].id); }
      else if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); location.href = $('a', o[cur]).href; }
    });
    d.addEventListener('click', function (e) { if (!q.form.contains(e.target)) close(); });
    q.addEventListener('blur', function () { setTimeout(function () { if (!q.form.contains(d.activeElement)) close(); }, 150); });
  }
  // size form: button text follows the choice
  $$('.szf').forEach(function (f) { var u = function () { var g = $('[value=gear]', f); if (g) $('.btn', f).textContent = g.checked ? 'Show equipment' : 'Show tanks'; }; f.addEventListener('change', u); u(); });
  // featured products: moves by itself, stops for a while when touched, for good with the pause button
  var sl = $('.sl30');
  if (sl) {
    var sp = $('[data-sp]'), calm = matchMedia('(prefers-reduced-motion:reduce)'), stop = calm.matches, wait = 0, seen = false, over = false, sx = sl.closest('section');
    var PA = sp.innerHTML, PL = PA.replace(/<path[^>]*>(<\/path>)?/, '<path d="M8 5l11 7-11 7z"></path>');
    var paint = function () { sp.innerHTML = stop ? PL : PA; sp.setAttribute('aria-label', stop ? 'Start the slider' : 'Pause the slider'); };
    var step = function (n) { var w = sl.children[1].offsetLeft - sl.children[0].offsetLeft, m = sl.scrollWidth - sl.clientWidth, x = sl.scrollLeft; x = n > 0 && x > m - 8 ? 0 : n < 0 && x < 8 ? m : Math.round(x / w + n) * w; sl.scrollTo({ left: Math.max(0, Math.min(m, x)), behavior: calm.matches ? 'auto' : 'smooth' }); };
    var hold = function () { wait = Date.now() + 8000; };
    paint(); sp.addEventListener('click', function () { stop = !stop; wait = 0; over = false; paint(); });
    $$('[data-sb]').forEach(function (b) { b.addEventListener('click', function () { hold(); step(+b.dataset.sb * Math.max(1, Math.floor(sl.clientWidth / (sl.children[1].offsetLeft - sl.children[0].offsetLeft)))); }); });
    ['pointerdown', 'touchmove', 'wheel'].forEach(function (t) { sl.addEventListener(t, hold, { passive: true }); });
    sl.addEventListener('pointerenter', function (e) { over = e.pointerType === 'mouse'; }); sl.addEventListener('pointerleave', function () { over = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }, { threshold: .5 }).observe(sl);
    setInterval(function () { if (!stop && seen && !over && !d.hidden && Date.now() > wait && !sl.contains(d.activeElement)) step(1); }, 3500);
    $$('[data-one]', sl).forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.ok) { location.href = '/cart'; return; } add(b.dataset.one, 1); b.dataset.ok = 1; b.textContent = 'View cart'; b.setAttribute('aria-label', 'Added. View cart'); $('[data-sm]', sx).textContent = 'Added to cart.'; }); });
  }
  // tank, filter and light in one click
  $$('[data-set]').forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.ok) { location.href = '/cart'; return; } b.dataset.set.split(',').forEach(function (i) { add(i, 1); }); b.dataset.ok = 1; b.textContent = 'View cart'; var m = $('[role=status]', b.parentNode); if (m) m.textContent = 'Added to cart.'; }); });
  $$('.sub').forEach(function (n) { var c = $('[aria-current]', n); if (c && c.offsetLeft + c.offsetWidth > n.offsetLeft + n.clientWidth) n.scrollLeft = c.offsetLeft - n.offsetLeft - 16; });
  // category: filter panel, sorting, compare
  var fb = $('.fb'), flt = $('#flt');
  if (fb) fb.addEventListener('click', function () { var o = flt.classList.toggle('shut'); fb.setAttribute('aria-expanded', String(!o)); if (!o) { var i = $('input:not([type=hidden])', flt); if (i) i.focus({ preventScroll: true }); flt.scrollIntoView(); } });
  if (flt) flt.addEventListener('submit', function () { $$('input', flt).forEach(function (i) { if (!i.value.trim()) i.disabled = true; }); setTimeout(function () { $$('input', flt).forEach(function (i) { i.disabled = false; }); }, 0); });
  var so = $('#sort'); if (so) so.addEventListener('change', function () { if (!so.value) so.disabled = true; so.form.submit(); });
  var cmp = get('as_cmp', { c: '', p: [] }), cs = $('.cs'), boxes = $$('.cmp input');
  function drawC(m) {
    boxes.forEach(function (b) { b.checked = cmp.p.indexOf(b.value) >= 0; });
    if (cs) { var mine = !boxes.length || cmp.c === boxes[0].dataset.c, n = mine ? cmp.p.length : 0; cs.hidden = !n; $('b', cs).textContent = m || (n < 2 ? '1 selected. Choose one more.' : n + ' of 4 selected'); $('.btn', cs).setAttribute('aria-disabled', String(n < 2)); }
    var l = $('[data-cl]'); if (l) { l.hidden = cmp.p.length < 2; l.href = '/compare?p=' + cmp.p.join(','); }
  }
  if (boxes.length || cs) { drawC(); addEventListener('pageshow', function () { cmp = get('as_cmp', cmp); drawC(); }); }
  boxes.forEach(function (b) { b.addEventListener('change', function () { var m = ''; if (b.checked) { if (cmp.c !== b.dataset.c) cmp = { c: b.dataset.c, p: [] }; if (cmp.p.length >= 4) { m = 'You can compare up to 4.'; } else cmp.p.push(b.value); } else cmp.p = cmp.p.filter(function (x) { return x !== b.value; }); set('as_cmp', cmp); drawC(m); }); });
  if ($('#cf')) $('#cf').addEventListener('submit', function (e) { e.preventDefault(); if (cmp.p.length > 1) location.href = '/compare?p=' + cmp.p.join(','); });
  var cx = $('[data-cmpx]'); if (cx) cx.addEventListener('click', function () { set('as_cmp', { c: '', p: [] }); location.href = '/compare'; });
  // product
  var vd = $('#vd');
  if (vd) {
    var D = JSON.parse(vd.textContent), f = $('.af'), qty = f.elements.qty, v;
    var by = function (i) { return D.v.filter(function (x) { return String(x.i) === String(i); })[0]; };
    var txt = function (s, x) { $$(s).forEach(function (e) { e.textContent = x; }); };
    var Q = function () { return Math.min(99, Math.max(1, parseInt(qty.value) || 1)); };
    var tot = function () { var e = $('[data-tot]'), s = v.p * Q(); e.hidden = !v.a; e.textContent = s >= 100 ? 'Free delivery on this order' : money(s + 10) + ' with S$10 delivery'; };
    var show = function (n, first) {
      v = n; txt('[data-p]', money(v.p)); txt('[data-w]', v.w ? money(v.w) : ''); $('[data-w]').hidden = !v.w; $('[data-sl]').hidden = !v.w; txt('[data-u]', v.u || ''); if (v.t) txt('[data-vn]', v.t);
      var s = $('[data-s]'); s.textContent = v.a ? 'In stock' : 'Sold out'; s.className = v.a ? 'ok' : 'out';
      $$('[data-add],[data-add2]').forEach(function (b) { b.disabled = !v.a; b.textContent = v.a ? 'Add to cart' : 'Sold out'; });
      $$('[data-v]').forEach(function (a) { if (a.dataset.v === String(v.i)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); tot();
    };
    show(by(D.cur));
    $$('[data-v]').forEach(function (a) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); var n = by(a.dataset.v), old = v; show(n); history.replaceState(null, '', a.href); $('[data-m]').textContent = ''; if (n.g !== old.g || n.g) { var im = $('.gal img'), g = D.im && D.im[n.g]; if (im && g) { im.srcset = ''; im.src = g; $('.gal').scrollTo({ left: 0 }); } } }); });
    $$('.buy [data-d]').forEach(function (b) { b.addEventListener('click', function () { qty.value = Math.min(99, Math.max(1, Q() + +b.dataset.d)); tot(); }); });
    qty.addEventListener('change', function () { qty.value = Q(); tot(); });
    var put = function () { if (!v.a) return; add(v.i, Q()); var m = $('[data-m]'); m.textContent = 'Added to cart. '; var a = d.createElement('a'); a.href = '/cart'; a.className = 'lk'; a.textContent = 'View cart'; m.append(a); };
    f.addEventListener('submit', function (e) { e.preventDefault(); put(); });
    var b2 = $('[data-add2]'); b2.addEventListener('click', function () { if (b2.dataset.go) { location.href = '/cart'; return; } put(); b2.textContent = 'View cart'; b2.dataset.go = 1; setTimeout(function () { delete b2.dataset.go; b2.textContent = 'Add to cart'; }, 6000); });
    // correct price and stock if Fishlist changed since our last update
    fetch('/api/live?s=' + encodeURIComponent(D.s)).then(function (r) { return r.json(); }).then(function (L) { var ch = false; D.v.forEach(function (x) { var l = L[x.i]; if (l && (l.p !== x.p || l.a !== x.a || (l.w || 0) !== x.w)) { if (l.p !== x.p) x.u = ''; x.p = l.p; x.a = l.a; x.w = l.w || 0; ch = true; var a = $('[data-v="' + x.i + '"]'); if (a) { a.classList.toggle('so', !x.a); $('span', a).textContent = (x.a ? '' : 'Sold out, ') + money(x.p); } } }); if (ch) show(v); }).catch(function () {});
    // gallery thumbs
    $$('.th a').forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); var g = $('.gal'); g.scrollTo({ left: g.children[i].offsetLeft - g.offsetLeft }); }); });
  }
  // cart page
  var cel = $('#cart');
  if (cel) {
    var R, seq = 0;
    var load = function (msg, focus) {
      var me = ++seq; cel.setAttribute('aria-busy', 'true');
      return fetch('/api/cart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: cart, attr: at }) }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) {
        if (me !== seq) return R; R = r; cel.innerHTML = r.html; if (window.IntersectionObserver) fw(cel); cel.removeAttribute('aria-busy'); cart = r.items; save();
        if (msg) { var m = $('[data-cm]'); if (m) m.textContent = msg; } if (focus) { var e = $(focus); if (e && !e.disabled) e.focus(); else { cel.tabIndex = -1; cel.focus(); } } return r;
      }).catch(function () { cel.removeAttribute('aria-busy'); cel.innerHTML = '<p class="note">The cart did not load. Check your connection and try again.</p><p style="margin-top:12px"><button class="btn" type="button" data-re>Try again</button></p>'; });
    };
    var setQ = function (id, n) { cart.forEach(function (x) { if (x[0] === id) x[1] = Math.min(99, Math.max(1, n)); }); };
    cel.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.re !== undefined) load();
      else if (b.dataset.q) { var l = cart.filter(function (x) { return x[0] === b.dataset.q; })[0]; setQ(b.dataset.q, l[1] + +b.dataset.d); load('', '[data-q="' + b.dataset.q + '"][data-d="' + b.dataset.d + '"]'); }
      else if (b.dataset.rm) { cart = cart.filter(function (x) { return x[0] !== b.dataset.rm; }); load('', '#cart .rm'); }
      else if (b.dataset.go !== undefined) {
        var old = R.sig; $$('[data-go]').forEach(function (x) { x.disabled = true; }); $('[data-cm]').textContent = 'Checking stock…';
        load().then(function (r) { if (!r || !r.url) return; if (r.sig !== old) { $('[data-cm]').textContent = 'A price or stock changed while you were here. Check your cart and continue.'; return; } $('[data-cm]').textContent = 'Opening fishlist.com.sg…'; location.href = r.url; });
      }
    });
    cel.addEventListener('change', function (e) { var i = e.target.dataset.qi; if (i) { setQ(i, parseInt(e.target.value) || 1); load('', '[data-qi="' + i + '"]'); } });
    load(); addEventListener('pageshow', function (e) { if (e.persisted) { cart = get('as_cart', []); load(); } });
  }
})();
