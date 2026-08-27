/* UrbView — Salach Station, interactive cut.
   The twelve-layer grid is the interface, exactly as it is in the film:
   pick a row, it lifts out and plays; when it finishes it drops back, ticked. */
(() => {
'use strict';

const D = window.UV;
const SCENES = D.scenes;
const LAYERS = SCENES.filter(s => s.kind === 'layer');
const $  = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const el = (t, c, h) => { const n = document.createElement(t);
  if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };

const TICK = `<svg viewBox="0 0 16 16" fill="none" stroke="#45AD4B" stroke-width="2.6"
  stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 8.5l3.5 3.5L13.5 4"/></svg>`;
const PLAY = `<svg width="15" height="17" viewBox="0 0 15 17" fill="currentColor"><path d="M1 0l14 8.5L1 17z"/></svg>`;
const PAUSE = `<svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><path d="M0 0h4.5v16H0zM9.5 0H14v16H9.5z"/></svg>`;

/* ---------- persistence ------------------------------------------------- */
const KEY = 'urbview.salach.seen';
let seen = new Set();
try { seen = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (e) {} };

/* ---------- state -------------------------------------------------------- */
let cur = 0;                 // index into SCENES
let chain = false;           // "play the film" mode
let countdown = null;

/* ---------- views -------------------------------------------------------- */
function go(view, opts = {}) {
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'view-' + view));
  $$('.tabs button').forEach(b => b.setAttribute('aria-current',
    String(b.dataset.go === view)));
  if (view !== 'player') pause();
  if (view === 'player' && opts.scroll !== false) window.scrollTo({ top: 0 });
  document.body.dataset.view = view;
}
$$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));

/* ---------- home --------------------------------------------------------- */
$('#h-kicker').textContent = D.project.kicker;
$('#h-title').textContent  = D.project.title;
$('#h-sub').textContent    = D.project.subtitle;
$('#h-client').textContent = D.project.client;
$('#h-area').textContent   = D.project.area;
$('#h-phase').textContent  = D.project.phase;
$('#h-map').src = `maps/full/${D.project.studyMap}.webp`;
$('#h-map').addEventListener('click',
  () => openMap({ title: 'The study area', kicker: 'a 200 m walk from the platforms',
                  map: D.project.studyMap,
                  note: 'The rail line splits the study area in two. Every crossing on '
                      + 'foot is funnelled through a single pedestrian underpass.' }));

$('#btn-play-all').addEventListener('click', () => { chain = true; load(0); go('player'); play(); });

/* ---------- the grid ----------------------------------------------------- */
const blocks = $('#blocks');
function buildGrid() {
  blocks.innerHTML = '';
  for (let b = 0; b < 2; b++) {
    const col = el('div');
    col.appendChild(el('div', 'colhead',
      '<span>Map</span><span>Analysis</span><span>What it shows</span>'));
    for (let k = 0; k < 6; k++) {
      const i = b * 6 + k;
      const s = LAYERS[i];
      const idx = SCENES.indexOf(s);
      const row = el('button', 'row');
      row.dataset.layer = i;
      row.dataset.scene = idx;
      row.innerHTML =
        `<span class="tick">${TICK}</span>
         <span class="thumb" data-map="${i}" title="Open this map full size">
           <img src="maps/thumb/${s.map}.webp" alt="" loading="lazy">
           <i class="mapbtn">
             <svg width="13" height="13" viewBox="0 0 17 17" fill="none" stroke="currentColor" stroke-width="1.8">
               <circle cx="7" cy="7" r="5"/><path d="M10.7 10.7L16 16M4.6 7h4.8M7 4.6v4.8"/></svg>
           </i>
         </span>
         <span class="name">${s.title}<em>${s.kicker}</em></span>
         <span class="shows">${s.note}</span>
         <span class="dur">${fmt(s.dur)}</span>`;
      row.addEventListener('click', ev => {
        if (ev.target.closest('[data-map]')) { openMap(s); return; }   // the thumbnail
        enterFromGrid(row, idx);
      });
      col.appendChild(row);
    }
    blocks.appendChild(col);
  }
  paintSeen();
}

function paintSeen() {
  $$('.row').forEach(r => r.classList.toggle('seen', seen.has(+r.dataset.layer)));
  const n = seen.size, C = 2 * Math.PI * 10.5;
  $('#ring').style.strokeDashoffset = String(C * (1 - n / 12));
  $('#meter-txt').textContent = `${n} / 12`;
  $$('.chip').forEach(c => {
    const s = SCENES[+c.dataset.i];
    c.classList.toggle('done', s.kind === 'layer' && seen.has(s.layer));
  });
}

/* priorities: hovering one lights the readings that agree on it ------------ */
const prios = $('#prios');
D.priorities.forEach(([num, action, layers, colour]) => {
  const b = el('button', 'prio', `<i style="--c:${colour}">${num}</i>${action.split(' ').slice(0, 4).join(' ')}…`);
  b.title = action + '  —  agreeing layers: ' + layers.join(', ');
  b.setAttribute('aria-pressed', 'false');
  const set = on => {
    blocks.classList.toggle('filtered', on);
    $$('.row').forEach(r => {
      const nm = LAYERS[+r.dataset.layer].title;
      const hit = on && layers.includes(nm);
      r.classList.toggle('match', hit);
      r.style.setProperty('--accent', hit ? colour : 'transparent');
    });
    $('#grid-hint').textContent = on
      ? `Priority ${num}: ${action} — ${layers.length} reading${layers.length > 1 ? 's' : ''} point at the same place.`
      : 'Click a row to watch it · click the map to open it full size';
  };
  b.addEventListener('mouseenter', () => { if (!pinned) set(true); });
  b.addEventListener('mouseleave', () => { if (!pinned) set(false); });
  b.addEventListener('click', () => {
    const now = b.getAttribute('aria-pressed') !== 'true';
    $$('.prio').forEach(o => o.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(now));
    pinned = now; set(now);
  });
  prios.appendChild(b);
});
let pinned = false;

$('#btn-reset').addEventListener('click', () => { seen.clear(); save(); paintSeen(); });

/* ---------- the signature move: row lifts out and becomes the video ------ */
function enterFromGrid(row, idx) {
  const src = row.querySelector('.thumb').getBoundingClientRect();
  load(idx);
  go('player');
  const dst = $('#stage').getBoundingClientRect();
  const ghost = el('div');
  Object.assign(ghost.style, {
    position: 'fixed', left: src.left + 'px', top: src.top + 'px',
    width: src.width + 'px', height: src.height + 'px',
    border: '1px solid #DCE2E8', borderRadius: '6px', overflow: 'hidden',
    background: '#fff', zIndex: 65, pointerEvents: 'none',
    transition: 'all .52s cubic-bezier(.4,0,.2,1)', opacity: '1',
  });
  ghost.innerHTML = `<img src="${row.querySelector('img').src}"
      style="width:100%;height:100%;object-fit:cover">`;
  document.body.appendChild(ghost);
  requestAnimationFrame(() => {
    Object.assign(ghost.style, {
      left: dst.left + 'px', top: dst.top + 'px',
      width: dst.width + 'px', height: dst.height + 'px',
      borderRadius: '12px', opacity: '0',
    });
  });
  setTimeout(() => { ghost.remove(); play(); }, 540);
}

/* ---------- player ------------------------------------------------------- */
const vid = $('#vid'), stage = $('#stage');

function load(i, autoplay = false) {
  cur = Math.max(0, Math.min(SCENES.length - 1, i));
  const s = SCENES[cur];
  vid.src = `media/${s.id}.mp4`;
  vid.load();
  $('#p-kicker').textContent = s.kicker || 'chapter';
  $('#p-title').textContent  = s.title;
  $('#p-note').textContent   = s.note || '';
  $('#p-ref').textContent    = s.ref || '';
  $('#p-openmap').style.display = s.map ? '' : 'none';
  $('#c-prev').disabled = cur === 0;
  $('#c-next').disabled = cur === SCENES.length - 1;
  hideUpNext();
  $$('.chip').forEach(c => c.classList.toggle('cur', +c.dataset.i === cur));
  setPaused(true);
  if (autoplay) play();
}

const play  = () => vid.play().catch(() => {});
const pause = () => vid.pause();
function setPaused(p) {
  stage.classList.toggle('paused', p);
  $('#c-play').innerHTML = p ? PLAY : PAUSE;
}
vid.addEventListener('play',  () => setPaused(false));
vid.addEventListener('pause', () => setPaused(true));
stage.addEventListener('click', ev => {
  if (ev.target.closest('.upnext')) return;
  vid.paused ? play() : pause();
});
$('#c-play').addEventListener('click', e => { e.stopPropagation(); vid.paused ? play() : pause(); });
$('#c-prev').addEventListener('click', () => load(cur - 1, !vid.paused));
$('#c-next').addEventListener('click', () => load(cur + 1, !vid.paused));
$('#c-full').addEventListener('click', () =>
  document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen());
$('#p-openmap').addEventListener('click', () => { const s = SCENES[cur]; if (s.map) openMap(s); });

/* progress + scrubbing */
const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
vid.addEventListener('timeupdate', () => {
  const p = vid.currentTime / (vid.duration || 1);
  $('#fill').style.width = (p * 100) + '%';
  $('#knob').style.left  = (p * 100) + '%';
  $('#time').textContent = `${fmt(vid.currentTime)} / ${fmt(vid.duration || 0)}`;
});
vid.addEventListener('progress', () => {
  if (vid.buffered.length)
    $('#buf').style.width =
      (vid.buffered.end(vid.buffered.length - 1) / (vid.duration || 1) * 100) + '%';
});
const scrub = $('#scrub');
let scrubbing = false;
const seek = ev => {
  const r = scrub.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
  if (vid.duration) vid.currentTime = p * vid.duration;
};
scrub.addEventListener('pointerdown', ev => { scrubbing = true; scrub.setPointerCapture(ev.pointerId); seek(ev); });
scrub.addEventListener('pointermove', ev => { if (scrubbing) seek(ev); });
scrub.addEventListener('pointerup',   () => { scrubbing = false; });

/* finishing a chapter ticks it off and offers the next -------------------- */
vid.addEventListener('ended', () => {
  const s = SCENES[cur];
  if (s.kind === 'layer') { seen.add(s.layer); save(); paintSeen(); }
  if (cur < SCENES.length - 1) showUpNext();
});

function showUpNext() {
  const nx = SCENES[cur + 1];
  $('#un-title').textContent = nx.title;
  $('#upnext').classList.add('on');
  const ms = chain ? 1200 : 6000, t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / ms);
    $('#un-bar').style.width = (p * 100) + '%';
    if (p < 1) countdown = requestAnimationFrame(step);
    else { hideUpNext(); load(cur + 1, true); }
  };
  countdown = requestAnimationFrame(step);
}
function hideUpNext() {
  if (countdown) cancelAnimationFrame(countdown);
  countdown = null;
  $('#upnext').classList.remove('on');
  $('#un-bar').style.width = '0';
}
$('#un-go').addEventListener('click',   e => { e.stopPropagation(); hideUpNext(); load(cur + 1, true); });
$('#un-stay').addEventListener('click', e => { e.stopPropagation(); chain = false; hideUpNext(); });

/* chapter rail ------------------------------------------------------------ */
const rail = $('#rail');
SCENES.forEach((s, i) => {
  const c = el('button', 'chip', `<span class="num">${i + 1}</span>
    <span class="tip">${s.title}<span style="opacity:.6"> · ${fmt(s.dur)}</span></span>`);
  c.dataset.i = i; c.dataset.kind = s.kind;
  c.style.display = 'grid'; c.style.placeItems = 'center';
  c.addEventListener('click', () => load(i, true));
  rail.appendChild(c);
});

/* ---------- map lightbox (zoom + pan) ----------------------------------- */
const lb = $('#lightbox'), zoom = $('#zoom'), zimg = $('#lb-img');
let zs = 1, zx = 0, zy = 0, dragging = false, lastX = 0, lastY = 0;

function applyZoom() {
  zimg.style.transform =
    `translate(-50%,-50%) translate(${zx}px,${zy}px) scale(${zs})`;
}
function fit() {
  const r = zoom.getBoundingClientRect();
  const iw = zimg.naturalWidth || 1600, ih = zimg.naturalHeight || 1000;
  zs = Math.min((r.width - 48) / iw, (r.height - 48) / ih);
  zx = zy = 0; applyZoom();
}
function openMap(s) {
  $('#lb-title').textContent  = s.title;
  $('#lb-kicker').textContent = s.kicker || '';
  $('#lb-note').textContent   = s.note || '';
  zimg.onload = fit;
  zimg.src = `maps/full/${s.map}.webp`;
  lb.classList.add('on');
}
zoom.addEventListener('wheel', ev => {
  ev.preventDefault();
  const k = Math.exp(-ev.deltaY * 0.0016);
  const r = zoom.getBoundingClientRect();
  const mx = ev.clientX - r.left - r.width / 2 - zx;
  const my = ev.clientY - r.top  - r.height / 2 - zy;
  const ns = Math.min(8, Math.max(0.05, zs * k));
  zx -= mx * (ns / zs - 1); zy -= my * (ns / zs - 1);
  zs = ns; applyZoom();
}, { passive: false });
zoom.addEventListener('pointerdown', ev => {
  dragging = true; lastX = ev.clientX; lastY = ev.clientY;
  zoom.classList.add('drag'); zoom.setPointerCapture(ev.pointerId);
});
zoom.addEventListener('pointermove', ev => {
  if (!dragging) return;
  zx += ev.clientX - lastX; zy += ev.clientY - lastY;
  lastX = ev.clientX; lastY = ev.clientY; applyZoom();
});
zoom.addEventListener('pointerup', () => { dragging = false; zoom.classList.remove('drag'); });
zoom.addEventListener('dblclick', fit);
$('#lb-zin').addEventListener('click',  () => { zs = Math.min(8, zs * 1.35); applyZoom(); });
$('#lb-zout').addEventListener('click', () => { zs = Math.max(0.05, zs / 1.35); applyZoom(); });
$('#lb-fit').addEventListener('click', fit);
window.addEventListener('resize', () => { if (lb.classList.contains('on')) fit(); });

/* ---------- compare (curtain wipe) -------------------------------------- */
const cmp = $('#compare'), curtain = $('#curtain');
const opts = [{ title: 'Study area', map: D.project.studyMap, note: '' }, ...LAYERS];
['#cmp-a', '#cmp-b'].forEach((sel, k) => {
  const s = $(sel);
  opts.forEach((o, i) => s.appendChild(new Option(o.title, String(i))));
  s.value = String(k === 0 ? 1 : 9);       // Use and Activity vs Lighting
  s.addEventListener('change', drawCompare);
});
function drawCompare() {
  const a = opts[+$('#cmp-a').value], b = opts[+$('#cmp-b').value];
  $('#cmp-pa').style.backgroundImage = `url("maps/full/${a.map}.webp")`;
  $('#cmp-pb').style.backgroundImage = `url("maps/full/${b.map}.webp")`;
  $('#cmp-la').textContent = a.title;
  $('#cmp-lb').textContent = b.title;
  $('#cmp-note').textContent =
    [a.note, b.note].filter(Boolean).join('   ·   ')
    || 'The same streets, measured two different ways.';
}
$('#btn-compare').addEventListener('click', () => { drawCompare(); cmp.classList.add('on'); });
let split = 50, wiping = false;
const setSplit = ev => {
  const r = curtain.getBoundingClientRect();
  split = Math.min(98, Math.max(2, (ev.clientX - r.left) / r.width * 100));
  curtain.style.setProperty('--split', split + '%');
};
$('#cmp-h').addEventListener('pointerdown', ev => {
  wiping = true; $('#cmp-h').setPointerCapture(ev.pointerId); ev.preventDefault();
});
window.addEventListener('pointermove', ev => { if (wiping) setSplit(ev); });
window.addEventListener('pointerup',   () => { wiping = false; });
curtain.addEventListener('click', ev => { if (!ev.target.closest('.handle')) setSplit(ev); });

$$('[data-close]').forEach(b =>
  b.addEventListener('click', () => b.closest('.overlay').classList.remove('on')));

/* ---------- keyboard ----------------------------------------------------- */
window.addEventListener('keydown', ev => {
  const open = $('.overlay.on');
  if (ev.key === 'Escape') {
    if (open) open.classList.remove('on');
    else if (document.body.dataset.view === 'player') go('grid');
    return;
  }
  if (open || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (document.body.dataset.view !== 'player') {
    if (ev.key === 'g') go('grid');
    return;
  }
  switch (ev.key) {
    case ' ': ev.preventDefault(); vid.paused ? play() : pause(); break;
    case 'ArrowRight': ev.shiftKey ? load(cur + 1, true) : (vid.currentTime += 5); break;
    case 'ArrowLeft':  ev.shiftKey ? load(cur - 1, true) : (vid.currentTime -= 5); break;
    case 'n': load(cur + 1, true); break;
    case 'p': load(cur - 1, true); break;
    case 'f': document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen(); break;
    case 'm': { const s = SCENES[cur]; if (s.map) openMap(s); break; }
  }
});

/* ---------- boot --------------------------------------------------------- */
buildGrid();
load(0);
go('home');
})();
