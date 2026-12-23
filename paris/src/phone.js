/* The compact menu for phones: one row on top, one slim bar at the bottom, the rest a tap away.
   Shared by every city. It only takes effect on small screens and rearranges what ui.js built. */
(function () {
  'use strict';
  const C = window.CDMX; if (!C.scene || !C.ST) return;
  const $ = C.$, body = document.body, Q = '(max-width:760px),(max-height:520px)', mq = matchMedia(Q);
  const css = document.createElement('style'); css.textContent = `
#dock,#more{display:none}
@media ${Q}{
#top{left:max(10px,env(safe-area-inset-left,0px));right:max(10px,env(safe-area-inset-right,0px));top:max(10px,env(safe-area-inset-top,0px));gap:8px;flex-wrap:wrap;justify-content:space-between;max-width:none}
#dir{order:1;min-height:48px;padding:0 15px;border-radius:14px}#modes{order:2;padding:2px}#modes button{padding:0 12px}
#more{order:3;display:grid;place-items:center;width:48px;height:48px;padding:0}#more[aria-expanded=true]{background:#fff;color:#1c1420}
#more svg,#dock svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#day,#tour,#sound{display:none}
.more #day{display:flex;order:4;flex:1 1 100%;min-height:52px;padding:0 14px}.more #time{flex:1;width:auto}
.more #tour,.more #sound{display:block;flex:1;min-height:48px;order:5}
#map{display:none}.more #map{display:block;right:10px;top:188px;bottom:auto;width:134px;padding:8px 9px}.more #map b,.more #step{display:block}#radar{width:116px;height:116px}
#hint{top:70px}.more #hint{display:none}
#dock{position:fixed;left:max(10px,env(safe-area-inset-left,0px));right:max(10px,env(safe-area-inset-right,0px));bottom:max(10px,env(safe-area-inset-bottom,0px));display:flex;align-items:stretch;padding:5px;z-index:2;max-width:560px;margin:0 auto}
body:not(.in) #dock,body:not(.in) #bar2{visibility:hidden}
#dock button{min-height:52px;border-radius:11px}#dock .step{flex:none;width:44px;display:grid;place-items:center;padding:0}
#here{flex:1;text-align:left;padding:5px 8px;line-height:1.2;overflow:hidden}#here b{display:block;font-size:17px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#here small{display:block;font-size:13px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#places{flex:none;padding:0 16px;background:var(--lc,var(--pink));font-weight:700}
#here:active,#dock .step:active,#here[aria-expanded=true]{background:rgba(255,255,255,.14)}
#cap{left:10px;right:10px;width:auto;max-width:560px;margin:0 auto;bottom:calc(82px + env(safe-area-inset-bottom,0px));padding:14px 18px 16px;display:none;max-height:45%;overflow-y:auto}
.story #cap{display:block}#cap h2{font-size:20px}#cap p{display:block;font-size:16px;line-height:1.45}
#bar2{display:none;left:0;right:0;bottom:0;z-index:3;padding:10px 0 max(12px,env(safe-area-inset-bottom,0px));border-radius:18px 18px 0 0;background:var(--sheet,#2a1022);max-height:72%;overflow-y:auto}
.places #bar2{display:block}.places #dock{display:none}
#sheethead{display:flex;align-items:center;justify-content:space-between;padding:0 12px 2px 18px}#sheethead h2{margin:0;font-size:20px}#sheethead button{min-height:44px;padding:0 15px;border-radius:10px;background:rgba(255,255,255,.13)}
#lines{padding:8px 14px 6px}
#line{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:4px 2px;padding:4px 10px 0;overflow:visible}
#line button{max-width:none;min-height:88px;padding:6px 2px;font-size:13px}#line button::before{display:none}
#credit{bottom:calc(78px + env(safe-area-inset-bottom,0px));right:14px}.story #credit,.places #credit{display:none}
#leg{bottom:max(12px,env(safe-area-inset-bottom,0px))}
.going #dock,.riding #dock,.talking #dock,.bare #dock,.nogl #dock,.going #bar2,.riding #top{display:none}
}
@media (max-width:359px){#top{gap:5px}#modes button{padding:0 8px;font-size:14px}#dir{padding:0 10px;font-size:14px}#more{width:44px}#dock .step{width:36px}#places{padding:0 12px}}
@media (min-width:761px){#sheethead{display:none}}
@media (max-height:520px){#sheethead{display:flex}.more #map{top:auto;bottom:84px}.more #day{flex:1 1 200px}.more #tour,.more #sound{flex:0 1 90px}}`;
  document.head.appendChild(css);

  const make = (t, o, html) => { const e = Object.assign(document.createElement(t), o); if (html) e.innerHTML = html; return e; }, icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const btn = (id, cls, label, html) => { const b = make('button', { id, type: 'button', className: cls }, html); if (label) b.setAttribute('aria-label', label); return b; };
  const more = btn('more', 'panel', 'More controls', icon('M4 7h16M4 12h16M4 17h16')); more.setAttribute('aria-expanded', 'false'); $('top').append(more);
  const dock = make('nav', { id: 'dock', className: 'panel' }); dock.setAttribute('aria-label', 'Places');
  const prev = btn('prev', 'step', 'Previous place', icon('M15 5l-7 7 7 7')), next = btn('next', 'step', 'Next place', icon('M9 5l7 7-7 7')), here = btn('here', '', '', '<b></b><small>Tap to read about it</small>'), places = btn('places', '', '', 'Places'); here.setAttribute('aria-expanded', 'false'); here.setAttribute('aria-controls', 'cap'); places.setAttribute('aria-controls', 'bar2');
  dock.append(prev, here, next, places); body.append(dock);
  const head = make('div', { id: 'sheethead' }, '<h2>Places</h2>'), shut = btn('sheetclose', '', '', 'Close'); head.append(shut); $('bar2').prepend(head);

  const set = (k, on) => { body.classList.toggle(k, on); if (k === 'more') more.setAttribute('aria-expanded', on); if (k === 'story') { here.setAttribute('aria-expanded', on); here.lastElementChild.textContent = on ? 'Tap to close' : 'Tap to read about it'; } };
  const only = (k, on) => { for (const o of ['more', 'story', 'places']) set(o, o === k && on); };
  let cur = C.ST[0]; const paint = s => { cur = s; here.firstElementChild.textContent = s.n; dock.style.setProperty('--lc', getComputedStyle($('bar2')).getPropertyValue('--lc')); };
  (C.onPlace = C.onPlace || []).push(s => { paint(s); setTimeout(() => paint(s), 0); }); // the colour of the line is set just after
  const go = d => { const n = C.ST.filter(s => s.l === cur.l), i = n.indexOf(cur), s = n[(i + d + n.length) % n.length]; C.showLine(s.l); $('st-' + s.id).click(); };
  more.addEventListener('click', () => only('more', !body.classList.contains('more')));
  here.addEventListener('click', () => { if (!$('cap').hidden) only('story', !body.classList.contains('story')); });
  prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
  places.addEventListener('click', () => { only('places', true); C.showLine(cur.l); shut.focus({ preventScroll: true }); });
  shut.addEventListener('click', () => { only('places', false); places.focus({ preventScroll: true }); });
  $('line').addEventListener('click', e => { if (e.target.closest('button')) only('places', false); });
  $('lines').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !mq.matches) return; e.stopPropagation(); C.showLine(+b.dataset.l); }, true); // in the sheet a tab only changes the list
  $('dir').addEventListener('click', () => only('more', false)); $('tour').addEventListener('click', () => { if (mq.matches) only('more', false); });
  $('view').addEventListener('pointerdown', () => { if (mq.matches) only('more', false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') only('more', false); });
  paint(C.ST.find(s => $('st-' + s.id)) || cur);
})();
