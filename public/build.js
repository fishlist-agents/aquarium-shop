(function () {
  'use strict';
  var root = document.getElementById('build'); if (!root) return;
  var NS = 'http://www.w3.org/2000/svg', $ = function (s) { return root.querySelector(s); };
  function el(t, a, kids) { var e = document.createElement(t); for (var k in a || {}) { if (k === 'text') e.textContent = a[k]; else if (k === 'on') e.addEventListener('click', a[k]); else if (a[k] !== undefined && a[k] !== false) e.setAttribute(k, a[k]); } (kids || []).forEach(function (c) { if (c) e.append(c); }); return e; }
  function sv(t, a, kids) { var e = document.createElementNS(NS, t); for (var k in a || {}) e.setAttribute(k, a[k]); (kids || []).forEach(function (c) { if (c) e.append(c); }); return e; }
  function money(n) { return 'S$' + Number(n).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function dims(d) { return d.map(function (x) { return Number(x).toLocaleString('en-SG'); }).join(' × ') + ' cm'; }
  var STEPS = [['tank', 'Tank'], ['filter', 'Filter'], ['light', 'Light'], ['base', 'Substrate'], ['decor', 'Decoration'], ['plant', 'Plants'], ['extra', 'Extras']];
  var EX = { cool: 1, co2: 1, water: 1 }, ONE = { filter: 1, light: 1, base: 1, cool: 1, co2: 1, water: 1 }, NEED = ['filter', 'light', 'base', 'decor', 'plant'], INC = { filter: 'Filter', light: 'Light' };
  var LABEL = { filter: 'filter', light: 'light', base: 'substrate', decor: 'decoration', plant: 'plants' };
  var BANDS = [[12, 30, '12 to 30 L'], [30, 60, '30 to 60 L'], [60, 120, '60 to 120 L'], [120, 250, '120 to 250 L'], [250, 9999, 'Over 250 L']];
  var T = null, room = { plants: 0, decor: 0 }, by = {}, parts = [], items = [], tab = 'tank', band = null, all = null, last = [], wish = '', uid = 1, more = 0, busy = 0, pend = '';
  var stage = $('.b-stage'), tray = $('.b-tray'), tabs = $('.b-tabs'), log = $('.b-log'), sheet = $('.b-sheet'), note = $('.b-note');

  // ---- data ----
  function api(u, o) { return fetch(u, o).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function has(g) { return !!(T && INC[g] && T.inc.indexOf(INC[g]) >= 0); }
  function of(g) { return parts.filter(function (x) { return x.g === g; }); }
  function mine(g) { return items.filter(function (i) { return by[i.k].g === g; }); }
  function missing() { return T ? NEED.filter(function (g) { return !has(g) && !mine(g).length && of(g).length; }) : NEED.slice(); }
  function total() { return items.reduce(function (s, i) { return s + by[i.k].p * by[i.k].q; }, T && T.p || 0); }
  function save() { try { localStorage.setItem('as_build', JSON.stringify(T ? { t: T.id, i: items.map(function (i) { return [i.k, Math.round(i.x * 10) / 10]; }) } : {})); } catch (e) {} }
  function setTank(id, quiet, saved) {
    var before = items.map(function (i) { return { k: i.k, x: i.x, n: by[i.k] && by[i.k].n, id: by[i.k] && by[i.k].id }; }), oldL = T ? T.d[0] : 0;
    stage.setAttribute('aria-busy', 'true');
    return api('/api/build?tank=' + encodeURIComponent(id)).then(function (r) {
      stage.removeAttribute('aria-busy'); T = r.tank; room = r.room; parts = r.parts; by = {}; parts.forEach(function (p) { by[p.k] = p; });
      items = []; var gone = [], swap = [];
      (saved || before).forEach(function (b) {
        var p = by[b.k]; if (!p) { if (b.n) gone.push(b.n); return; }
        if (!ok(p, true)) { gone.push(p.n); return; }
        if (b.id && b.id !== p.id) swap.push(p.n + (p.v ? ' ' + p.v : ''));
        items.push({ u: uid++, k: b.k, x: Math.max(0, Math.min(T.d[0], saved ? b.x : b.x / (oldL || T.d[0]) * T.d[0])) });
      });
      items = items.filter(function (i) { if (by[i.k].co && !mine('co2').length) { gone.push(by[i.k].n); return false; } return true; });
      if (!quiet) { var m = []; if (swap.length) m.push('Changed to the size for this tank: ' + uniq(swap).join(', ') + '.'); if (gone.length) m.push('Taken out because it does not fit this tank: ' + uniq(gone).join(', ') + '.'); if (m.length) say(m.join(' ')); }
      tab = missing()[0] || tab; if (tab === 'tank') tab = 'extra'; more = 0; draw();
      if (wish) { var w = wish; wish = ''; ask(w, true); }
    }).catch(function () { stage.removeAttribute('aria-busy'); tell('The parts did not load. Check your connection and try again.'); });
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  // the same limits as on the server: room on the floor, CO2 before plants that need it
  function ok(p, quiet) {
    var m = '';
    if (p.co && !mine('co2').length && !quiet) m = p.n + ' needs added CO2. Add a CO2 set in Extras first.';
    else if (p.g === 'plant' && mine('plant').length >= room.plants) m = 'This tank has room for about ' + room.plants + ' plants.';
    else if (p.g === 'decor' && mine('decor').reduce(function (s, i) { return s + by[i.k].len; }, 0) + p.len > room.decor) m = 'There is no more room for decoration. Remove a piece first.';
    if (m && !quiet) tell(m); return !m;
  }
  function spot(p) { // the emptiest place for this kind
    var L = T.d[0], w = p.w || 6, best = L / 2, bs = 1e9, lay = depth(p);
    for (var i = 0; i < 17; i++) { var x = w / 2 + (L - w) * (((i * 7) % 17) / 16), s = Math.abs(x - L / 2) * (p.g === 'decor' ? .05 : .01); items.forEach(function (o) { var q = by[o.k]; if (q.w) s += Math.max(0, (q.w + w) / 2 - Math.abs(o.x - x)) * (Math.abs(depth(q) - lay) < 2 ? 1 : .45); }); if (s < bs - .01) { bs = s; best = x; } }
    return best;
  }
  function add(k, x, quiet) {
    var p = by[k]; if (!p || !ok(p, quiet)) return false;
    if (ONE[p.g]) items = items.filter(function (i) { return by[i.k].g !== p.g; });
    var i = { u: uid++, k: k, x: x === undefined ? spot(p) : Math.max((p.w || 0) / 2, Math.min(T.d[0] - (p.w || 0) / 2, x)) }; items.push(i);
    if (!quiet) { var m = missing(); tell(p.n + ' added. ' + (m.length ? 'Still missing: ' + m.map(function (g) { return LABEL[g]; }).join(', ') + '.' : '')); draw(i.u); } return true;
  }
  function drop(u) { var i = items.filter(function (x) { return x.u === u; })[0]; if (!i) return; removeKeys([i.k], u); }
  function removeKeys(ks, u) {
    items = items.filter(function (i) { return u ? i.u !== u : ks.indexOf(i.k) < 0; }); var t = '';
    if (!mine('co2').length) { var c = items.filter(function (i) { return by[i.k].co; }); if (c.length) { items = items.filter(function (i) { return !by[i.k].co; }); t = 'Also taken out, because they need added CO2: ' + uniq(c.map(function (i) { return by[i.k].n; })).join(', ') + '.'; } }
    tell(t || 'Removed.'); draw();
  }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function auto(max) {
    var left = max ? max - (T.p || 0) - items.reduce(function (s, i) { return s + by[i.k].p * by[i.k].q; }, 0) : 1e9;
    function pick(g, n, fn) { var l = of(g).filter(function (p) { return !p.co && (!fn || fn(p)); }).sort(function (a, b) { return a.p * a.q - b.p * b.q; }); if (!max) l = l.slice(0, Math.max(6, Math.ceil(l.length * .6))); for (var i = 0; i < n; i++) { var a = l.filter(function (p) { return p.p * p.q <= left && ok(p, true); }); if (!a.length) return; var p = max ? a[Math.floor(Math.random() * Math.min(4, a.length))] : rnd(a); if (add(p.k, undefined, true)) left -= p.p * p.q; } }
    if (!has('filter') && !mine('filter').length) pick('filter', 1, function (p) { return p.top < 2.6; }); if (!has('filter') && !mine('filter').length) pick('filter', 1);
    if (!has('light') && !mine('light').length) pick('light', 1); if (!mine('base').length) pick('base', 1, function (p) { return p.kind === 'soil'; }); if (!mine('base').length) pick('base', 1);
    if (!mine('decor').length) { pick('decor', 1, function (p) { return p.kind !== 'deco'; }); pick('decor', 1, function (p) { return p.kind === 'deco' || p.kind === 'rock'; }); }
    if (!mine('plant').length) { var n = Math.min(4, Math.max(1, Math.round(T.d[0] / 25))); pick('plant', n, function (p) { return p.kind === 'back' || p.kind === 'mid'; }); pick('plant', n, function (p) { return p.kind === 'epi' || p.kind === 'moss' || p.kind === 'front'; }); }
    if (!missing().length) tab = 'plant'; draw(); var m = missing(); tell(m.length ? 'Still missing: ' + m.map(function (g) { return LABEL[g]; }).join(', ') + '.' : 'Filled with parts that fit. Move or change anything.'); if (m.length && max) say('The budget did not cover: ' + m.map(function (g) { return LABEL[g]; }).join(', ') + '.');
  }

  // ---- picture ----
  var COL = { black: '#2b2a2c', dark: '#3a3533', brown: '#6b4a34', white: '#ece6da', snow: '#f1efe9', bright: '#e4d3ad', natural: '#c9b38a', river: '#bfa87f', grey: '#8d8f90', red: '#a5563b', orange: '#c98a4b' };
  function depth(p) { return { back: 0, wood: 2, rock: 3, deco: 4, mid: 5, epi: 6, moss: 7, front: 9 }[p.kind] || 0; }
  function dash(x, y, w, h, t, f, go) { var g = sv('g', { class: 'gh' }, [sv('rect', { x: x, y: y, width: w, height: h, rx: .6, fill: 'none', stroke: '#4c5755', 'stroke-width': 1, 'stroke-dasharray': '4 3', 'vector-effect': 'non-scaling-stroke' }), sv('text', { x: x + w / 2, y: y + h / 2 + f * .35, 'text-anchor': 'middle', 'font-size': f, fill: '#4c5755' }, [t])]); if (go) g.addEventListener('click', function () { open(go); }); return g; }
  var svg = null, vb = null;
  function scene(fresh) {
    var L = T ? T.d[0] : 60, W = T ? T.d[1] : 30, H = T ? T.d[2] : 36, wide = stage.clientWidth / stage.clientHeight || 1.4;
    var side = Math.max(11, L * .2, H * .3), w = L + side * 1.55, top = Math.max(7, H * .2), h = H + top + H * .1; if (w / h < wide) { var nw = h * wide; side += (nw - w) * .5; w = nw; } else h = w / wide; var x0 = -(w - L - side), y0 = -(h - H * .1), f = w * (stage.clientWidth > 600 ? .02 : .034);
    vb = [x0, y0, w, h]; svg = sv('svg', { viewBox: vb.join(' '), role: 'group', 'aria-label': T ? 'Picture of your tank, ' + dims(T.d) : 'Blank tank' });
    function a(t, at, k) { var e = sv(t, at, k); svg.append(e); return e; }
    a('rect', { x: x0, y: 0, width: w, height: H * .1, fill: '#c3dfe3' });
    if (!T) { a('rect', { x: 0, y: -H, width: L, height: H, fill: '#c9e9f1', stroke: '#0f1b4d', 'stroke-width': 2, 'stroke-dasharray': '7 5', 'vector-effect': 'non-scaling-stroke' }); a('text', { x: L / 2, y: -H / 2, 'text-anchor': 'middle', 'font-size': f * 1.15, 'font-weight': 700, fill: '#0f1b4d' }, ['Choose a tank to start']); stage.replaceChildren(svg); return; }
    var m = missing(), need = NEED.filter(function (g) { return has(g) || of(g).length; }).length, lvl = H * (.12 + .8 * (need - m.length) / need), F = mine('filter')[0], B = mine('base')[0], Li = mine('light')[0], b = B && by[B.k], sub = b ? Math.min(b.depth, H * .2) : 0, on = Li || has('light');
    a('rect', { x: 0, y: -H, width: L, height: H, fill: '#fff' });
    var wa = a('rect', { x: 0, y: -lvl, width: L, height: lvl, fill: on ? '#cfe6f2' : '#bcd5e3', class: 'wat' });
    // things behind the glass
    var fk = F ? by[F.k].kind : has('filter') ? 'inner' : '';
    if (fk === 'inner') { a('rect', { x: L - L * .02 - 5, y: -Math.min(H * .7, 26), width: 5, height: Math.min(H * .55, 20), rx: .7, fill: '#2f3437' }); a('rect', { x: L - L * .02 - 5, y: -Math.min(H * .7, 26), width: 5, height: 2.4, rx: .7, fill: '#1c49c2' }); }
    if (fk === 'canister') { a('path', { d: 'M' + (L - 5) + ' ' + -H * .25 + 'V' + (-H - 2) + 'H' + (L + side * .5) + 'V' + -H * .4, fill: 'none', stroke: '#59706a', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }); }
    if (mine('cool').length) a('path', { d: 'M' + (L - 8) + ' ' + -H * .5 + 'V' + (-H - 3.4) + 'H' + (L + side * .72) + 'V-4', fill: 'none', stroke: '#9aa5a1', 'stroke-width': 1, 'stroke-linejoin': 'round' });
    if (mine('co2').length) { a('path', { d: 'M4 ' + -(sub + H * .18) + 'V' + (-H - 1.6) + 'H' + -side * .32 + 'V' + -H * .4, fill: 'none', stroke: '#79827f', 'stroke-width': .6 }); a('rect', { x: 2.6, y: -(sub + H * .18), width: 2.8, height: 1.6, rx: .5, fill: '#79827f' }); }
    var bub = sv('g', { class: 'bub' }), bx = fk ? L - L * .02 - 2.5 : L * .8; if (fk || mine('co2').length) [0, 1, 2, 3, 4].forEach(function (n) { bub.append(sv('circle', { cx: (n > 2 && mine('co2').length ? 4 : bx) + (n % 3 - 1) * 1.1, cy: -H * .3 - sub, r: L * .004 + .25 + n % 2 * .15, fill: '#fff', stroke: '#6f9fbd', 'stroke-width': .15, style: '--d:' + n * .5 + 's;--h:' + -(Math.max(2, lvl - H * .3 - sub)) + 'px' })); });
    if (b) a('path', { d: 'M0 0V' + -sub * 1.1 + 'C' + L * .3 + ' ' + -sub * 1.45 + ' ' + L * .65 + ' ' + -sub * .95 + ' ' + L + ' ' + -sub * 1.25 + 'V0Z', fill: COL[b.col] || COL.natural });
    svg.append(bub);
    // plants and decoration, draggable and movable with the arrow keys
    items.filter(function (i) { return by[i.k].cut; }).sort(function (x, y) { return depth(by[x.k]) - depth(by[y.k]); }).forEach(function (i) {
      var p = by[i.k], sink = p.g === 'plant' ? p.h * .13 : p.h * .05, y = -(b ? sub * ({ 0: 1.08, 2: .9, 3: .82, 4: .76 }[depth(p)] || .66) : 0) - p.h + sink, hit = Math.max(p.w, w * .05);
      var g = sv('g', { class: 'bi' + (i.u === fresh ? ' new' : ''), tabindex: 0, role: 'slider', 'aria-label': p.n + ', position in the tank', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(i.x / L * 100), 'aria-valuetext': Math.round(i.x) + ' cm from the left', 'data-u': i.u }, [sv('rect', { x: -hit / 2, y: y, width: hit, height: p.h, fill: 'transparent' }), sv('image', { href: '/img/cut/' + p.s + '.webp', x: -p.w / 2, y: y, width: p.w, height: p.h, preserveAspectRatio: 'xMidYMax meet' })]);
      g.setAttribute('transform', 'translate(' + i.x + ' 0)'); svg.append(g); move(g, i);
    });
    if (b) a('path', { d: 'M0 0V' + -sub * .45 + 'C' + L * .35 + ' ' + -sub * .7 + ' ' + L * .6 + ' ' + -sub * .32 + ' ' + L + ' ' + -sub * .58 + 'V0Z', fill: COL[b.col] || COL.natural, style: 'pointer-events:none' });
    a('path', { d: 'M0 ' + -lvl + 'H' + L, stroke: '#7fb0cb', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke', fill: 'none', style: 'pointer-events:none' });
    a('path', { d: 'M0 ' + -H + 'V0H' + L + 'V' + -H, fill: 'none', stroke: '#0f1b4d', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round', style: 'pointer-events:none' });
    // things outside
    if (on) { var clip = Li && by[Li.k].kind === 'clip'; if (clip) { a('path', { d: 'M' + L * .12 + ' ' + (-H + 3) + 'V' + (-H - top * .55) + 'H' + L * .5, fill: 'none', stroke: '#2f3437', 'stroke-width': .9 }); a('rect', { x: L * .36, y: -H - top * .55 - .9, width: L * .28, height: 1.9, rx: .4, fill: '#2f3437' }); } else { a('path', { d: 'M' + L * .06 + ' ' + -H + 'V' + (-H - top * .4) + 'M' + L * .94 + ' ' + -H + 'V' + (-H - top * .4), stroke: '#59645f', 'stroke-width': .7 }); a('rect', { x: L * .04, y: -H - top * .4 - 1.5, width: L * .92, height: 2.2, rx: .4, fill: '#2f3437' }); a('rect', { x: L * .08, y: -H - top * .4 + .7, width: L * .84, height: .6, fill: '#fbea61' }); } }
    if (fk === 'hang') { a('rect', { x: L * .74, y: -H - 1.6, width: L * .16, height: Math.min(H * .3, 12), rx: .8, fill: '#2f3437' }); a('rect', { x: L * .74, y: -H - 1.6, width: L * .16, height: 1.8, rx: .6, fill: '#1c49c2' }); }
    if (fk === 'canister') { var cw = side * .34, ch = H * .46; a('rect', { x: L + side * .33, y: -ch, width: cw, height: ch, rx: .9, fill: '#3b4245' }); a('rect', { x: L + side * .33, y: -ch, width: cw, height: ch * .22, rx: .9, fill: '#1c49c2' }); }
    if (mine('cool').length) { a('rect', { x: L + side * .7, y: -H * .32, width: side * .26, height: H * .32, rx: .6, fill: '#f7f8f8', stroke: '#59645f', 'stroke-width': .35 }); a('circle', { cx: L + side * .83, cy: -H * .15, r: side * .08, fill: 'none', stroke: '#59645f', 'stroke-width': .4 }); }
    if (mine('co2').length) { a('rect', { x: -side * .42, y: -H * .4, width: side * .2, height: H * .4, rx: 1, fill: '#8d9896' }); a('rect', { x: -side * .37, y: -H * .46, width: side * .1, height: H * .07, fill: '#2f3437' }); }
    if (mine('water').length) { a('rect', { x: -side * .2, y: -H * .16, width: side * .12, height: H * .16, rx: .4, fill: '#1c49c2' }); a('rect', { x: -side * .17, y: -H * .2, width: side * .06, height: H * .05, fill: '#fbea61' }); }
    // what is still missing
    if (m.indexOf('light') >= 0) svg.append(dash(L * .1, -H - top * .62, L * .8, Math.max(f * 1.6, 2.4), 'Light', f, 'light'));
    if (m.indexOf('filter') >= 0) svg.append(dash(L + side * .12, -H * .5, side * .78, H * .5, 'Filter', f, 'filter'));
    if (m.indexOf('base') >= 0) svg.append(dash(L * .02, -Math.max(H * .1, f * 1.7), L * .96, Math.max(H * .1, f * 1.7) - .5, 'Substrate', f, 'base'));
    if (m.indexOf('decor') >= 0) svg.append(dash(L * .3, -H * .46, L * .3, H * .27, 'Decoration', f, 'decor'));
    if (m.indexOf('plant') >= 0) svg.append(dash(L * .05, -H * .62, L * .2, H * .43, 'Plants', f, 'plant'));
    stage.replaceChildren(svg);
  }
  function at(e) { var c = svg.getScreenCTM(); return (e.clientX - c.e) / c.a; }
  function move(g, i) {
    var p = by[i.k], L = T.d[0]; function set(x) { i.x = Math.max(p.w / 2, Math.min(L - p.w / 2, x)); if (p.w > L) i.x = L / 2; g.setAttribute('transform', 'translate(' + i.x + ' 0)'); g.setAttribute('aria-valuenow', Math.round(i.x / L * 100)); g.setAttribute('aria-valuetext', Math.round(i.x) + ' cm from the left'); }
    g.addEventListener('pointerdown', function (e) { if (e.button) return; var o = at(e) - i.x; g.setPointerCapture(e.pointerId); g.classList.add('drag'); function mv(e) { set(at(e) - o); } function up() { g.classList.remove('drag'); g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); save(); } g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); });
    g.addEventListener('keydown', function (e) { var s = { ArrowLeft: -L / 40, ArrowDown: -L / 40, ArrowRight: L / 40, ArrowUp: L / 40, PageDown: -L / 8, PageUp: L / 8 }[e.key]; if (s) { e.preventDefault(); set(i.x + s); save(); } else if (e.key === 'Home') { e.preventDefault(); set(0); save(); } else if (e.key === 'End') { e.preventDefault(); set(L); save(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(i.u); var n = stage.querySelector('.bi'); (n || tabs.querySelector('[aria-pressed=true]')).focus(); } });
  }

  // ---- steps and products ----
  function open(g) { tab = g; more = 0; drawTabs(); drawTray(); }
  function drawTabs() {
    var m = missing(); tabs.replaceChildren.apply(tabs, STEPS.map(function (s) {
      var g = s[0], done = g === 'tank' ? !!T : g !== 'extra' && T && m.indexOf(g) < 0;
      return el('button', { type: 'button', 'aria-pressed': String(tab === g), disabled: g !== 'tank' && !T ? '' : undefined, on: function () { open(g); }, 'data-g': g }, [s[1], done ? el('span', { class: 'vh', text: ', done' }) : null, done ? tick() : null]);
    }));
    var c = tabs.querySelector('[aria-pressed=true]'); if (c) tabs.scrollLeft = c.offsetLeft - tabs.offsetLeft - 40;
  }
  function tick() { return sv('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' }, [sv('path', { d: 'M5 13l5 5L19 7' })]); }
  function card(o, act, label) {
    var c = el('li', { class: 'b-card' }, [el('img', { src: o.im || o.g, alt: '', width: 120, height: 96, loading: 'lazy', draggable: 'false' }), el('a', { href: o.u, class: 'nm', target: '_blank', rel: 'noopener', text: o.n }), el('span', { class: 'mut', text: o.d2 || o.d }), el('b', { class: 'pri', text: money(o.p * (o.q || 1)) }), el('button', { type: 'button', class: 'btn', on: act, 'aria-label': label + ' ' + o.n, text: label })]);
    c.querySelector('a').append(el('span', { class: 'vh', text: ' (opens in a new tab)' })); return c;
  }
  function pcard(p) {
    var n = items.filter(function (i) { return i.k === p.k; }).length, lab = n && ONE[p.g] ? 'Remove' : 'Add', c = card(p, function () { if (n && ONE[p.g]) removeKeys([p.k]); else add(p.k); refocus(p.k); }, lab);
    c.dataset.k = p.k; if (n) { c.classList.add('on'); if (!ONE[p.g]) c.querySelector('b').append(' · ' + n + ' in tank'); } if (lab === 'Remove') c.querySelector('button').classList.add('b3'); grab(c, p); return c;
  }
  function refocus(k) { var c = [].filter.call(tray.querySelectorAll('.b-card'), function (x) { return x.dataset.k === k; })[0]; if (c) c.querySelector('button').focus({ preventScroll: true }); }
  function tcard(t) { t.d2 = (t.est ? 'about ' : '') + t.l + ' L, ' + dims(t.d) + (t.inc.length ? '. With ' + t.inc.join(', ').toLowerCase() : ''); var c = card(t, function () { choose(t.id); }, T && T.id === t.id ? 'Chosen' : 'Choose'); if (T && T.id === t.id) c.classList.add('on'); return c; }
  function choose(id) { setTank(id).then(function () { if (T) { tell(pend + 'Tank chosen. Now you only see parts that fit it.'); pend = ''; var c = tabs.querySelector('[aria-pressed=true]'); if (c) c.focus({ preventScroll: true }); } }); }
  function drawTray() {
    var kids = [], l, n = 8 * (more + 1);
    if (tab === 'tank') {
      kids.push(el('div', { class: 'b-bands' }, BANDS.map(function (b, i) { return el('button', { type: 'button', class: 'chip', 'aria-pressed': String(band === i), on: function () { band = i; more = 0; loadTanks(); }, text: b[2] }); }).concat(el('button', { type: 'button', class: 'chip', 'aria-pressed': String(band === 'own'), on: function () { band = 'own'; drawTray(); tray.querySelector('input').focus(); }, text: 'I have a tank' }))));
      if (band === 'own') kids.push(own()); else if (band === null) kids.push(el('p', { class: 'mut', text: 'Choose a size to see tanks in stock.' }));
      else if (all) { l = all.filter(function (t) { return t.l >= BANDS[band][0] && t.l < BANDS[band][1]; }); if (!l.length) kids.push(el('p', { text: 'No tank of this size is in stock.' })); }
      if (l) push(l, tcard);
    } else {
      l = tab === 'extra' ? parts.filter(function (p) { return EX[p.g]; }) : of(tab);
      if (has(tab)) kids.push(el('p', { class: 'b-inc', text: 'This tank comes with a ' + LABEL[tab] + ', so you do not need another one.' }));
      else if (!l.length) kids.push(el('p', { class: 'b-inc', text: 'Nothing in stock fits this tank, or the makers do not state a size. Ask us by email and we will check.' }));
      push(l, pcard);
    }
    function push(l, fn) { if (!l.length) return; kids.push(el('ul', { class: 'b-cards', tabindex: '-1' }, l.slice(0, n).map(fn))); if (l.length > n) kids.push(el('button', { type: 'button', class: 'b-more lk', on: function () { var s = tray.querySelector('.b-cards').scrollLeft; more++; drawTray(); var u = tray.querySelector('.b-cards'); u.scrollLeft = s; u.children[n].querySelector('button').focus({ preventScroll: true }); }, text: 'Show ' + Math.min(8, l.length - n) + ' more of ' + l.length })); }
    tray.replaceChildren.apply(tray, kids);
  }
  function loadTanks() { if (all) return drawTray(); drawTray(); api('/api/build').then(function (r) { all = r.tanks; drawTray(); }).catch(function () { tell('The tanks did not load. Check your connection and try again.'); }); }
  function own() {
    function f(n, t, ph) { return el('label', {}, [t, el('span', { class: 'num' }, [el('input', { name: n, inputmode: 'decimal', required: '', placeholder: ph, autocomplete: 'off' }), 'cm'])]); }
    function c(n, t) { return el('label', { class: 'ck' }, [el('input', { type: 'checkbox', name: n }), t]); }
    var fm = el('form', { class: 'b-own' }, [f('a', 'Length', '60'), f('b', 'Width', '30'), f('c', 'Height', '36'), el('div', { class: 'cks' }, [c('f', 'I have a filter'), c('l', 'I have a light')]), el('button', { class: 'btn b2', text: 'Use my tank' })]);
    fm.addEventListener('submit', function (e) { e.preventDefault(); var v = ['a', 'b', 'c'].map(function (n) { return parseFloat(fm.elements[n].value.replace(',', '.')); }), lim = [[15, 250], [10, 100], [10, 100]], bad = v.map(function (x, i) { return !(x >= lim[i][0] && x <= lim[i][1]); }).indexOf(true); if (bad >= 0) { tell(['Length must be 15 to 250 cm.', 'Width must be 10 to 100 cm.', 'Height must be 10 to 100 cm.'][bad]); fm.elements['abc'[bad]].focus(); return; } var s = (fm.elements.f.checked ? 'f' : '') + (fm.elements.l.checked ? 'l' : ''); choose('own:' + v.map(function (x) { return Math.round(x * 10) / 10; }).join('x') + (s ? ':' + s : '')); });
    return fm;
  }
  // drag a product picture into the tank
  function grab(c, p) {
    var im = c.querySelector('img'); im.classList.add('grab');
    im.addEventListener('pointerdown', function (e) {
      if (e.button) return; var sx = e.clientX, sy = e.clientY, gh = null, id = e.pointerId;
      function mv(e) { if (!gh) { var dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy); if (dx + dy < 8) return; if (e.pointerType === 'touch' && dx > dy) return end(); im.setPointerCapture(id); gh = el('img', { class: 'b-ghost', src: p.cut ? '/img/cut/' + p.s + '.webp' : p.im, alt: '' }); document.body.append(gh); stage.classList.add('over'); } gh.style.transform = 'translate(' + (e.clientX - 48) + 'px,' + (e.clientY - 60) + 'px)'; }
      function up(e) { var was = gh; end(); if (!was) return; var r = stage.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) add(p.k, p.cut ? at(e) : undefined); }
      function end() { if (gh) gh.remove(); gh = null; stage.classList.remove('over'); im.removeEventListener('pointermove', mv); im.removeEventListener('pointerup', up); im.removeEventListener('pointercancel', end); }
      im.addEventListener('pointermove', mv); im.addEventListener('pointerup', up); im.addEventListener('pointercancel', end);
    });
  }

  // ---- the sheet ----
  function drawSheet() {
    var m = missing(), need = NEED.filter(function (g) { return !T || has(g) || of(g).length; }), n = T ? need.length - m.length + 1 : 0, sum = total(), rows = [], done = T && !m.length, seen = {};
    $('.b-count').textContent = n + ' of ' + (need.length + 1) + ' parts'; $('.b-bar i').style.width = n / (need.length + 1) * 100 + '%';
    if (T) rows.push(el('li', {}, [T.u ? el('a', { href: T.u, text: T.n }) : el('b', { text: T.n }), el('span', { class: 'mut', text: dims(T.d) }), el('b', { class: 'pri', text: T.p ? money(T.p) : 'yours' })]));
    items.forEach(function (i) { (seen[i.k] = seen[i.k] || []).push(i); });
    Object.keys(seen).forEach(function (k) { var p = by[k], c = seen[k].length; rows.push(el('li', {}, [el('a', { href: p.u, text: p.n }), el('span', { class: 'mut', text: (c > 1 ? c + ' × ' : '') + (p.v && p.d ? p.v + ', ' + p.d : p.d || p.v || '') }), el('b', { class: 'pri', text: money(p.p * p.q * c) }), el('button', { type: 'button', class: 'rm', 'aria-label': 'Remove ' + p.n, on: function () { if (c > 1) drop(seen[k][c - 1].u); else removeKeys([k]); var r = sheet.querySelector('.rm'); (r || tabs.querySelector('[aria-pressed=true]')).focus({ preventScroll: true }); }, text: 'Remove' })])); });
    sheet.replaceChildren.apply(sheet, rows.length ? rows : [el('li', { class: 'mut', text: 'Your sheet is blank. Everything you choose is written here.' })]);
    var buy = $('.b-buy'); buy.hidden = !sum; $('.b-tot').textContent = money(sum); $('.b-ship').textContent = sum >= 100 ? 'Free delivery' : 'Plus S$10 delivery, free from S$100';
    var d = $('.b-done'); if (d.hidden && done) { d.hidden = false; swim(d.querySelector('.fi')); } else if (!done) d.hidden = true; root.classList.toggle('ready', !!done);
    $('.b-auto').hidden = !T || !m.length; $('.b-reset').hidden = !T;
    var a = $('.b-add'); a.textContent = 'Add all to cart'; a.dataset.go = '';
  }
  function draw(fresh) { scene(fresh); drawTabs(); drawTray(); drawSheet(); save(); }
  function tell(t) { note.textContent = t; }

  // ---- assistant ----
  function swim(f) { if (!f) return; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function say(t, me) { if (!log) { pend = t + ' '; tell(t); return null; } var p = el('p', { class: me ? 'me' : 'bot' }, [el('span', { class: 'vh', text: me ? 'You: ' : 'Assistant: ' }), t]); log.append(p); while (log.children.length > 30) log.firstChild.remove(); log.scrollTop = log.scrollHeight; if (!me) swim($('.b-chat .fi')); return p; }
  function ask(q, hidden) {
    if (busy) return; busy = 1; if (!hidden) say(q, true);
    return api('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: q, tank: T && T.id, keys: items.map(function (i) { return i.k; }), last: last }) }).then(function (r) {
      busy = 0; if (r.wish) wish = r.wish; last = [];
      if (r.clear) reset(); if (r.remove) removeKeys(r.remove);
      if (r.add) r.add.forEach(function (k) { add(k); });
      var p = say(r.say);
      if (r.opts && r.opts.length) { var ul = el('ul', { class: 'b-opts' }, r.opts.map(function (o) {
        if (typeof o === 'object') { last.push(o.id); return opt(o.g, o.n, (o.est ? 'about ' : '') + o.l + ' L, ' + money(o.p), 'Choose', function () { choose(o.id); }); }
        var x = by[o]; if (!x) return null; last.push(o); return opt(x.im, x.n, (x.d ? x.d + ', ' : '') + money(x.p * x.q), 'Add', function () { add(o); }, x);
      })); p.append(ul); }
      (r.links || []).forEach(function (l) { p.append(' ', el('a', { href: l[1], class: 'lk', text: l[0] })); });
      if (r.tab && (T || r.tab === 'tank')) open(r.tab);
      log.scrollTop = p.offsetTop - log.offsetTop - 8;
      if (r.tank) return setTank(r.tank); if (r.auto && T) auto(r.max);
    }).catch(function () { busy = 0; say('I could not answer just now. Please try again.'); });
  }
  function opt(im, n, d, lab, fn, p) { var li = el('li', {}, [el('img', { src: im, alt: '', width: 48, height: 48, draggable: 'false' }), el('span', {}, [el('b', { text: n }), el('br'), el('span', { class: 'mut', text: d })]), el('button', { type: 'button', class: 'btn', on: fn, 'aria-label': lab + ' ' + n, text: lab })]); if (p) grab(li, p); return li; }
  function reset() { T = null; items = []; parts = []; by = {}; tab = 'tank'; band = 1; wish = ''; last = []; draw(); loadTanks(); tell('The sheet is blank.'); }

  // ---- start ----
  if (log) $('.b-ask').addEventListener('submit', function (e) { e.preventDefault(); var i = e.target.elements.q, q = i.value.trim(); if (!q) return i.focus(); i.value = ''; ask(q); });
  root.querySelectorAll('[data-say]').forEach(function (b) { b.addEventListener('click', function () { ask(b.textContent); }); });
  $('.b-auto').addEventListener('click', function () { auto(); });
  $('.b-reset').addEventListener('click', reset);
  $('.b-add').addEventListener('click', function () {
    var a = this; if (a.dataset.go) { location.href = '/cart'; return; }
    if (T.p) window.asAdd(T.id, 1); var c = {}; items.forEach(function (i) { var p = by[i.k]; c[p.id] = (c[p.id] || 0) + p.q; }); Object.keys(c).forEach(function (id) { window.asAdd(id, c[id]); });
    tell('Added to cart.'); a.textContent = 'View cart'; a.dataset.go = 1;
  });
  var rs; addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { scene(); }, 150); });
  var s = {}; try { s = JSON.parse(localStorage.getItem('as_build')) || {}; } catch (e) {}
  // a set from the shop: /build?tank=<id>&parts=<key>,<key>
  var up = new URLSearchParams(location.search); if (up.get('tank')) { s = { t: up.get('tank'), i: (up.get('parts') || '').split(',').filter(Boolean).map(function (k) { return [k, 0]; }) }; history.replaceState(null, '', location.pathname); }
  root.classList.add('live'); if (!s.t) band = 1; draw(); if (!s.t) loadTanks();
  if (s.t) setTank(s.t, true, (s.i || []).map(function (x) { return { k: x[0], x: +x[1] || 0 }; }));
})();
