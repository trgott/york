'use strict';
const UI = (() => {
  const $ = id => document.getElementById(id), last = {}, U = { open: null };
  const set = (id, html) => { if (last[id] !== html) { last[id] = html; $(id).innerHTML = html; } };
  let sel = 0, btns = [], lines = [], li = 0, shown = 0, done = null, repeat = 0, cols = 1, toastT = 0, bigT = 0, chars = 0;
  const HAT = '<svg viewBox="0 0 40 26" class="@"><path d="M2 20Q8 6 14 9Q20 1 26 9Q32 6 38 20Q20 27 2 20Z"/></svg>';

  function select(i) { if (!btns.length) return; sel = (i + btns.length) % btns.length; btns.forEach((b, j) => b.classList.toggle('sel', j === sel)); btns[sel].scrollIntoView({ block: 'nearest' }); }
  function buttons(box, items, wrap) {
    box.innerHTML = ''; btns = items.map((it, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = it.label + (it.sub ? `<small>${it.sub}</small>` : ''); b.onmouseenter = () => select(i); if (it.locked) b.className = 'locked'; b.onclick = ev => { ev.stopPropagation(); Sfx.start(); Sfx.click(); if (!it.locked) wrap(it); }; box.append(b); return b; }); select(0);
  }
  // ---------- Dialogue ----------
  U.say = (ls, cb) => { lines = ls; li = 0; done = cb; U.open = 'talk'; G.mode = 'ui'; $('talk').hidden = false; show(); };
  function show() {
    const l = lines[li], f = FACES[l.who]; Render.portrait($('face'), f); $('who').textContent = f.name; $('line').textContent = ''; $('choices').innerHTML = ''; btns = []; shown = 0; chars = 0; $('more').innerHTML = `${Input.glyph('confirm')} Continue`; $('more').hidden = !!l.choices;
  }
  function fullLine() { const l = lines[li]; shown = l.text.length; $('line').textContent = l.text; if (l.choices && !btns.length) buttons($('choices'), l.choices, it => { closeTalk(); it.fn(); }); }
  function advance() { const l = lines[li]; if (shown < l.text.length) return fullLine(); if (l.choices) return btns[sel].onclick(new Event('x')); if (++li < lines.length) return show(); closeTalk(); done && done(); }
  function closeTalk() { U.open = null; $('talk').hidden = true; btns = []; G.mode = 'play'; Input.flush(); }
  U.hush = closeTalk; U.choosing = () => U.open === 'talk' && btns.length > 0;
  $('talk').onclick = () => { if (!lines[li].choices || shown < lines[li].text.length) advance(); };
  // ---------- Menus and cards ----------
  U.menu = o => {
    U.open = 'menu'; U.back = o.back; G.mode = 'ui'; $('modal').className = o.cls === 'title' ? 'title' : ''; const s = $('sheet'); s.className = o.cls || '';
    s.innerHTML = `<h1>${o.title}</h1>${o.body || ''}<div class="items"></div>`; s.scrollTop = 0; $('modal').hidden = false;
    buttons(s.querySelector('.items'), o.items, it => { if (!it.stay) U.close(); it.fn && it.fn(); }); cols = o.cols || 1; if (cols > 1) { const box = s.querySelector('.items'); box.style.cssText = `display:grid;grid-template-columns:repeat(${cols},1fr);gap:2px`; for (const b of box.children) b.style.cssText = 'text-align:center;padding:6px 2px;min-width:0'; }
  };
  U.close = () => { U.open = null; $('modal').hidden = true; btns = []; G.mode = 'play'; Input.flush(); };
  U.card = (title, sub, rows, next) => U.menu({ title, body: `<p>${sub}</p><dl>${rows.map(([t, x]) => `<dt class="${t}">${t}</dt><dd>${x}</dd>`).join('')}</dl>`, items: [{ label: 'Continue', fn: next }] });
  U.map = () => { U.menu({ title: World.era === 1741 ? 'York, 1741' : 'York Town, 1777', cls: 'map', body: `${G.rpg && !G.night ? '<p>The big dot is your next step. ! is a side job to start. ? is somebody waiting for what you have.</p>' : ''}<canvas id="chart" width="1720" height="1010"></canvas>`, items: [{ label: 'Close map' }], back: U.close }); Render.bigmap($('chart'), G.rpg ? Rpg.outside() : G); };
  U.controls = back => {
    const g = Input.glyph, row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`, kb = Input.device === 'kb';
    U.menu({ title: 'Controls', cls: 'keys', body: `<p>${kb ? 'Keyboard and mouse. Plug in or pair an Xbox or PS5 controller and press any button to see its controls here.' : (Input.device === 'ps' ? 'PlayStation' : 'Xbox') + ' controller connected.'}</p><dl>` +
      row(g('move'), 'Walk, or steer a horse') + row(g('sprint'), 'Run, or gallop') + row(g('aim'), 'Aim') + row(g('attack') + (kb ? ' <kbd>F</kbd>' : ''), 'Strike or fire. The third hit in a row is a haymaker') + row(g('dodge'), 'Dodge. Do it just before a blow lands to slow time and counter') + row(g('use'), 'Mount, dismount, talk, use') + row(g('reload'), 'Reload the musket. Press again in the green for quick hands') + row(g('next') + (kb ? ' <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>' : ''), 'Change weapon') + row(g('whistle'), 'Whistle for your horse') + row(g('map'), 'Map') + row(g('pause'), 'Pause') + '</dl>', items: [{ label: 'Back', fn: back }], back: () => { U.close(); back(); } });
  };
  U.update = dt => {
    if (U.open === 'talk') { const l = lines[li]; if (shown < l.text.length) { chars += dt * 62; if (Math.floor(chars / 4) > Math.floor(shown / 4)) Sfx.talk(); shown = Math.min(l.text.length, Math.floor(chars)); $('line').textContent = l.text.slice(0, shown); if (shown >= l.text.length) fullLine(); } if (Input.hit('cancel') && !l.choices) { fullLine(); } }
    const grid = U.open === 'menu' && cols > 1, dir = grid ? (Input.down('mDown') ? cols : 0) - (Input.down('mUp') ? cols : 0) + (Input.down('mRight') ? 1 : 0) - (Input.down('mLeft') ? 1 : 0) : (Input.down('mDown') || Input.down('mRight') && U.open !== 'menu' ? 1 : 0) - (Input.down('mUp') ? 1 : 0); repeat -= dt;
    if (dir && btns.length) { if (repeat <= 0 || Input.hit('mDown') || Input.hit('mUp') || grid && (Input.hit('mLeft') || Input.hit('mRight'))) { select(sel + dir); Sfx.click(); repeat = 0.24; } } else repeat = 0;
    if (Input.hit('confirm')) { Sfx.start(); if (U.open === 'talk') advance(); else if (btns[sel]) btns[sel].onclick(new Event('x')); }
    else if (U.open === 'menu' && U.back && (Input.hit('cancel') || Input.hit('pause') || Input.hit('map'))) U.back();
  };
  // ---------- Heads-up display ----------
  U.toast = (s, t = 4) => { set('toast', s); $('toast').style.opacity = 1; toastT = t; };
  U.big = (s, sub = '', t = 2.6) => { set('big', `<div>${s}<small>${sub}</small></div>`); $('big').classList.add('on'); bigT = t; };
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  U.hud = (dt, playing) => {
    $('hud').hidden = !playing; $('hud').className = U.open === 'talk' ? 'talking' : ''; if ((bigT -= dt) < 0) $('big').classList.remove('on'); if ((toastT -= dt) < 0) $('toast').style.opacity = 0; if (toastT < -0.4) set('toast', ''); if (!playing) return; if (G.rpg) return Rpg.hud(set, $, mmss);
    $('hud').classList.remove('rpg');
    const p = G.p, m = G.mission, s = G.save; set('date', G.date || ''); set('obj', G.objective || ''); $('job').hidden = !G.objective; const tm = G.timer; set('timer', tm === null || tm === undefined ? '' : mmss(Math.max(0, tm))); $('timer').className = tm < 20 ? 'low' : '';
    const n = stars(); set('heat', [1, 2, 3].map(i => HAT.replace('@', i <= n ? 'on' : '')).join('')); $('heat').className = n && G.unseen > 2 ? 'cool' : ''; $('heat').hidden = !n;
    $('hp').firstChild.style.width = p.hp + '%'; $('wind').hidden = !p.mount || p.mount.kind === 'cart'; if (p.mount) $('wind').firstChild.style.width = p.mount.wind * 100 + '%'; set('cash', '$' + s.cash);
    for (const k of ['large', 'small']) { const v = s[k], i = $(k).firstChild; i.style.width = Math.abs(v) / 2 + '%'; i.style.left = v < 0 ? 50 + v / 2 + '%' : '50%'; i.style.background = v < 0 ? '#c5472f' : '#8fb35a'; }
    set('zone', World.place(p.x, p.y)); const w = { fists: 'Fists', knife: 'Knife', musket: 'Musket' }[p.weapon]; set('wname', w); $('reload').hidden = !p.reloading; $('reload').lastChild.style.width = p.reload * 100 + '%';
    set('wsub', p.weapon === 'musket' ? p.reloading ? ['Biting the cartridge', 'Pouring the powder', 'Ramming the ball', 'Priming the pan'][Math.min(3, p.reload * 4 | 0)] + (p.fumble ? '' : ` ${Input.glyph('reload')}`) : p.loaded ? `Loaded ${Input.glyph('attack')}` : `Empty ${Input.glyph('reload')}` : s.knife ? `${Input.glyph('next')} Change weapon` : '');
    set('prompt', G.prompt || ''); Render.minimap($('mini'), G);
  };
  return U;
})();
