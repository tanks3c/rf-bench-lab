// Radio Hub area map: grid squares, towers, repeaters, imports, home point, distance and horizon.
(function(){
'use strict';
const $ = id => document.getElementById(id);
const G = window.RadioGeo;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const HOME_KEY = 'radiohub.map.home', IMP_KEY = 'radiohub.map.imports', LAYER_KEY = 'radiohub.map.layers';
const CATS = {
  'Communications / antenna': { color: '#6f8496', label: 'Communications / antenna' },
  'AM / FM broadcast': { color: '#e98d00', label: 'AM / FM broadcast' },
  'TV broadcast': { color: '#a94ab6', label: 'TV broadcast' },
  'Licensed radio facility': { color: '#22a067', label: 'FCC licensed facility' }
};
const RPT_COLOR = '#f0aa46', IMP_COLOR = '#88a6ff';
const osm = (la, lo) => `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=15/${la}/${lo}`;
const mi = km => km * 0.621371;
const fmtDist = km => mi(km) < 10 ? mi(km).toFixed(1) + ' mi' : Math.round(mi(km)) + ' mi';

/* ---------- state ---------- */
let home = null;
try { home = JSON.parse(ls.get(HOME_KEY) || 'null'); } catch (e) {}
const settings = Object.assign({ homeH: 6, rptH: 45 }, home && home.settings || {});
let imports = { files: [], rows: [] };
try { const v = JSON.parse(ls.get(IMP_KEY) || 'null'); if (v && Array.isArray(v.rows)) imports = v; } catch (e) {}
let layerOn = {};
try { layerOn = JSON.parse(ls.get(LAYER_KEY) || '{}'); } catch (e) {}

const BUILTIN = (window.RPTS || []).map((r, i) => ({ id: 'b' + i, src: 'builtin', approx: true, freq: parseFloat(r.freq), offset: r.offset, tone: r.tone, call: r.callsign, mode: r.mode, city: r.area, status: r.status, notes: r.notes, source: r.source, lat: r.lat, lon: r.lon, height: null }));
const TOWERS = window.TOWERS || [];
const allRpts = () => BUILTIN.concat(imports.rows);

function saveHome() { if (home) { home.settings = settings; ls.set(HOME_KEY, JSON.stringify(home)); } else ls.set(HOME_KEY, JSON.stringify({ settings })); }
function rel(r) {
  if (!home || r.lat == null) return null;
  const d = G.distKm(home.lat, home.lon, r.lat, r.lon), b = G.bearing(home.lat, home.lon, r.lat, r.lon);
  const hz = G.horizonKm(settings.homeH, r.height || settings.rptH);
  const fs = r.freq ? G.fsplDb(Math.max(d, 0.05), r.freq) : null;
  return { d, b, hz, fs, state: d <= hz * 0.8 ? 'good' : d <= hz ? 'warn' : 'bad' };
}
const LOS_TEXT = { good: 'Within horizon', warn: 'Near the edge', bad: 'Beyond horizon' };

/* ---------- map ---------- */
let map = null, groups = {}, gridLayer = null, homeMarker = null;
const markers = { t: [], r: {} };
function layerVisible(k, def) { return layerOn[k] == null ? def : !!layerOn[k]; }
if (typeof L !== 'undefined') {
  map = L.map('map', { scrollWheelZoom: false, tap: true, zoomSnap: 1 }).setView([27.55, -82.45], 10);
  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, crossOrigin: true, attribution: '© OpenStreetMap contributors' }).addTo(map);
  let tileErrors = 0; tiles.on('tileerror', () => { if (++tileErrors > 3) $('tilenote').hidden = false; });
  tiles.on('load', () => { tileErrors = 0; countTiles(); });
  map.attributionControl.setPrefix(false);
  Object.keys(CATS).forEach(k => groups[k] = L.layerGroup());
  groups.rpt = L.layerGroup(); groups.imp = L.layerGroup(); groups.grid = L.layerGroup(); groups.home = L.layerGroup();
  TOWERS.forEach((t, i) => {
    const c = (CATS[t.category] || { color: '#888888' }).color;
    const m = L.circleMarker([t.lat, t.lon], { radius: 7, color: '#ffffff', weight: 2, fillColor: c, fillOpacity: .92 });
    m.bindPopup(() => `<b>${esc(t.name)}</b><br>${esc(t.category)} · ${esc(t.record_status)}<br>${esc(t.description)}<br><span class="mono">${G.toGrid(t.lat, t.lon)} · ${t.lat.toFixed(5)}, ${t.lon.toFixed(5)}</span>${relLine(t)}<br><a href="${esc(t.source)}" target="_blank" rel="noopener">Source</a> · <a href="${osm(t.lat, t.lon)}" target="_blank" rel="noopener">OSM</a>`);
    m.addTo(groups[t.category] || groups['Communications / antenna']); markers.t[i] = m;
  });
  drawRepeaters();
  map.on('click', e => clickInfo(e.latlng));
  map.on('moveend zoomend', () => { drawGrid(); $('cgrid').textContent = G.toGrid(map.getCenter().lat, map.getCenter().lng); });
  const b = L.latLngBounds(TOWERS.map(t => [t.lat, t.lon]).concat(BUILTIN.map(r => [r.lat, r.lon])));
  if (b.isValid()) map.fitBounds(b.pad(0.08));
} else {
  $('map').innerHTML = '<p style="padding:16px">The map library did not load. Use the lists below.</p>';
}

function relLine(p) {
  if (!home) return '';
  const d = G.distKm(home.lat, home.lon, p.lat, p.lon), b = G.bearing(home.lat, home.lon, p.lat, p.lon);
  return `<br>From home: <b>${fmtDist(d)}</b> (${d.toFixed(1)} km) at ${Math.round(b)}° ${G.compass(b)}`;
}
function rptPopup(ids) {
  const list = ids.map(i => allRpts().find(r => r.id === i)).filter(Boolean);
  const r0 = list[0];
  const head = r0.approx ? `<span class="warn">Approximate area: ${esc(r0.city)} center, not a repeater site</span><hr>` : '';
  return head + list.map(r => {
    const x = rel(r);
    return `<b>${r.freq ? r.freq.toFixed(3) + ' MHz' : esc(r.call)}</b> ${esc(r.offset || '')}${r.tone ? ' · ' + esc(r.tone) : ''}<br>${esc(r.call)}${r.mode ? ' · ' + esc(r.mode) : ''}${r.city ? '<br>' + esc(r.city) : ''}${r.status ? '<br><small>' + esc(r.status) + '</small>' : ''}${x ? `<br>${fmtDist(x.d)} at ${Math.round(x.b)}° ${G.compass(x.b)} · ${LOS_TEXT[x.state]}` : ''}${r.fromGrid ? '<br><small>Placed at its grid square center</small>' : ''}${r.src === 'import' ? '<br><small>Imported from ' + esc(r.file) + '</small>' : ''}`;
  }).join('<hr>') + `<br><span class="mono">${G.toGrid(r0.lat, r0.lon)}</span>`;
}
function drawRepeaters() {
  if (!map) return;
  groups.rpt.clearLayers(); groups.imp.clearLayers(); markers.r = {};
  const byPt = new Map();
  allRpts().filter(r => r.lat != null).forEach(r => { const k = r.src + ':' + r.lat.toFixed(5) + ',' + r.lon.toFixed(5); if (!byPt.has(k)) byPt.set(k, []); byPt.get(k).push(r); });
  byPt.forEach(list => {
    const r0 = list[0]; let m;
    if (r0.src === 'builtin') m = L.circleMarker([r0.lat, r0.lon], { radius: 13, color: RPT_COLOR, weight: 3, dashArray: '5 4', fillColor: RPT_COLOR, fillOpacity: .18 });
    else m = L.marker([r0.lat, r0.lon], { icon: L.divIcon({ className: '', html: '<div style="width:14px;height:14px;transform:rotate(45deg);background:' + IMP_COLOR + ';border:2px solid #0a0f0e;box-shadow:0 0 0 1.5px ' + IMP_COLOR + '"></div>', iconSize: [14, 14], iconAnchor: [7, 7] }), keyboard: false });
    const ids = list.map(r => r.id);
    m.bindPopup(() => rptPopup(ids));
    m.addTo(r0.src === 'builtin' ? groups.rpt : groups.imp);
    ids.forEach(id => markers.r[id] = m);
  });
}
function clickInfo(ll) {
  const lat = ll.lat, lon = ((ll.lng + 540) % 360) - 180;
  const g6 = G.toGrid(lat, lon, 6), g8 = G.toGrid(lat, lon, 8);
  const html = `<b class="mono">${g6}</b> <span class="mono">(${g8})</span><br><span class="mono">${lat.toFixed(5)}, ${lon.toFixed(5)}</span><br><span class="mono">${G.dms(lat, 'N', 'S')} ${G.dms(lon, 'E', 'W')}</span>${relLine({ lat, lon })}<br><button type="button" data-act="home">Set home here</button><button type="button" data-act="copy">Copy grid and coords</button>`;
  const pop = L.popup().setLatLng(ll).setContent(html).openOn(map);
  const el = pop.getElement();
  if (el) el.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'home') { setHome({ lat, lon }); map.closePopup(); }
    if (b.dataset.act === 'copy') { const t = `${g6} ${lat.toFixed(5)}, ${lon.toFixed(5)}`; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = t; }); }
  });
}

/* ---------- Maidenhead overlay ---------- */
function drawGrid() {
  if (!map || !map.hasLayer(groups.grid)) return;
  groups.grid.clearLayers();
  const z = map.getZoom(), b = map.getBounds();
  let dLon, dLat, len;
  if (z <= 5) { dLon = 20; dLat = 10; len = 2; } else if (z <= 9) { dLon = 2; dLat = 1; len = 4; } else { dLon = 2 / 24; dLat = 1 / 24; len = 6; }
  const w = Math.floor((b.getWest() + 180) / dLon) * dLon - 180, s = Math.floor((b.getSouth() + 90) / dLat) * dLat - 90;
  const e = Math.min(180, b.getEast()), n = Math.min(90, b.getNorth());
  const cols = Math.ceil((e - w) / dLon), rows = Math.ceil((n - s) / dLat);
  if (cols * rows > 900) return;
  const style = { color: '#e6a058', weight: len === 6 ? 0.8 : 1.4, opacity: .55, interactive: false };
  for (let x = w; x <= e + 1e-9; x += dLon) L.polyline([[Math.max(-85, s), x], [Math.min(85, n + dLat), x]], style).addTo(groups.grid);
  for (let y = s; y <= n + 1e-9; y += dLat) L.polyline([[y, w], [y, e + dLon]], style).addTo(groups.grid);
  if (cols * rows <= 400) {
    for (let x = w; x < e; x += dLon) for (let y = s; y < n; y += dLat) {
      const g = G.toGrid(y + dLat / 2, x + dLon / 2, len);
      L.marker([y + dLat / 2, x + dLon / 2], { icon: L.divIcon({ className: 'gridlbl' + (len < 6 ? ' big' : ''), html: g, iconSize: [64, 16], iconAnchor: [32, 8] }), interactive: false, keyboard: false }).addTo(groups.grid);
    }
  }
}

/* ---------- home ---------- */
function setHome(p, label) {
  home = { lat: p.lat, lon: p.lon, label: label || '', settings }; saveHome();
  drawHome(); renderRpts(); renderTowers();
  $('home-msg').textContent = 'Home set to ' + G.toGrid(p.lat, p.lon) + '.';
}
function drawHome() {
  $('hgrid').textContent = home ? G.toGrid(home.lat, home.lon) : 'not set';
  if (!map) return;
  groups.home.clearLayers();
  if (!home) return;
  homeMarker = L.marker([home.lat, home.lon], { icon: L.divIcon({ className: '', html: '<div class="homeicon"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), title: 'Home' }).addTo(groups.home);
  homeMarker.bindPopup(() => `<b>Home</b><br><span class="mono">${G.toGrid(home.lat, home.lon, 6)} · ${home.lat.toFixed(5)}, ${home.lon.toFixed(5)}</span><br>Antenna ${settings.homeH} m · radio horizon to a ${settings.rptH} m repeater: ${G.horizonKm(settings.homeH, settings.rptH).toFixed(1)} km`);
  const hz = G.horizonKm(settings.homeH, settings.rptH) * 1000;
  L.circle([home.lat, home.lon], { radius: hz, color: '#7fd6a4', weight: 1.5, dashArray: '6 6', fill: false, interactive: false }).addTo(groups.home);
}
$('home-set').addEventListener('click', () => {
  const p = G.parsePoint($('home-in').value);
  if (!p) { $('home-msg').textContent = 'Enter a grid square like EL87 or EL87ab, or lat, lon like 27.5, -82.4.'; return; }
  setHome(p, $('home-in').value.trim()); $('home-in').value = '';
  if (map) map.setView([p.lat, p.lon], Math.max(map.getZoom(), 10));
});
$('home-gps').addEventListener('click', () => {
  if (!navigator.geolocation) { $('home-msg').textContent = 'This browser has no location service.'; return; }
  $('home-msg').textContent = 'Asking for your location…';
  navigator.geolocation.getCurrentPosition(pos => { setHome({ lat: pos.coords.latitude, lon: pos.coords.longitude }); if (map) map.setView([pos.coords.latitude, pos.coords.longitude], 11); },
    err => { $('home-msg').textContent = err.code === 1 ? 'Location permission was denied. Type a grid square instead.' : 'Could not get a location fix. Type a grid square instead.'; }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
});
$('home-clear').addEventListener('click', () => { home = null; saveHome(); drawHome(); renderRpts(); renderTowers(); $('home-msg').textContent = 'Home cleared.'; });
['home-h', 'rpt-h'].forEach(id => {
  const inp = $(id); inp.value = id === 'home-h' ? settings.homeH : settings.rptH;
  inp.addEventListener('change', () => { const v = parseFloat(inp.value); if (!(v > 0)) return; if (id === 'home-h') settings.homeH = v; else settings.rptH = v; saveHome(); drawHome(); renderRpts(); });
});

/* ---------- imports ---------- */
function saveImports() {
  if (!ls.set(IMP_KEY, JSON.stringify(imports))) $('imp-msg').textContent = 'Imported, but this browser would not save it. It will be gone after you close the page.';
}
async function importFiles(fileList) {
  const msgs = [];
  for (const f of Array.from(fileList || [])) {
    try {
      if (f.size > 4e6) throw new Error('larger than 4 MB');
      const rows = G.parseFile(f.name, await f.text());
      imports.rows = imports.rows.filter(r => r.file !== f.name).concat(rows);
      imports.files = imports.files.filter(x => x.name !== f.name).concat([{ name: f.name, n: rows.length, pins: rows.filter(r => r.lat != null).length, at: Date.now() }]);
      msgs.push(`${f.name}: ${rows.length} entries, ${rows.filter(r => r.lat != null).length} with locations`);
    } catch (e) { msgs.push(`${f.name}: could not read (${e.message})`); }
  }
  saveImports(); renderImports(); drawRepeaters(); renderRpts();
  if (!$('imp-msg').textContent.startsWith('Imported, but')) $('imp-msg').textContent = msgs.join('. ') + '.';
  if (map && imports.rows.some(r => r.lat != null)) {
    if (!map.hasLayer(groups.imp)) { groups.imp.addTo(map); const c = document.querySelector('[data-layer="imp"]'); if (c) c.checked = true; }
    const b = L.latLngBounds(imports.rows.filter(r => r.lat != null).map(r => [r.lat, r.lon])); if (b.isValid()) map.fitBounds(b.pad(0.1), { maxZoom: 12 });
  }
}
function renderImports() {
  const box = $('imp-list'); box.textContent = '';
  if (!imports.files.length) { const p = document.createElement('p'); p.className = 'fine'; p.textContent = 'No imports yet.'; box.appendChild(p); return; }
  imports.files.forEach(f => {
    const d = document.createElement('div');
    d.innerHTML = `<span><b>${esc(f.name)}</b></span><span>${f.n} entries · ${f.pins} on map</span>`;
    const x = document.createElement('button'); x.type = 'button'; x.className = 'rowbtn'; x.textContent = 'Remove';
    x.addEventListener('click', () => { imports.rows = imports.rows.filter(r => r.file !== f.name); imports.files = imports.files.filter(y => y.name !== f.name); saveImports(); renderImports(); drawRepeaters(); renderRpts(); });
    d.appendChild(x); box.appendChild(d);
  });
}
$('imp-file').addEventListener('change', e => { importFiles(e.target.files).finally(() => { e.target.value = ''; }); });
$('imp-clear').addEventListener('click', () => { imports = { files: [], rows: [] }; ls.del(IMP_KEY); renderImports(); drawRepeaters(); renderRpts(); $('imp-msg').textContent = 'Imports cleared.'; });
const drop = $('drop');
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => importFiles(e.dataTransfer.files));

/* ---------- tables ---------- */
let sortBy = 'dist';
function renderRpts() {
  const q = $('rq').value.toLowerCase().trim();
  let list = allRpts().filter(r => !q || [r.freq, r.call, r.city, r.tone, r.mode, r.offset, r.file].join(' ').toLowerCase().includes(q)).map(r => ({ r, x: rel(r) }));
  if (sortBy === 'dist' && home) list.sort((a, b) => (a.x ? a.x.d : 1e9) - (b.x ? b.x.d : 1e9));
  else list.sort((a, b) => (a.r.freq || 9999) - (b.r.freq || 9999));
  $('rcount').textContent = `${list.length} repeater${list.length === 1 ? '' : 's'} (${BUILTIN.length} built-in, ${imports.rows.length} imported).` + (home ? '' : ' Set a home point to see distance and horizon.');
  const tb = $('rpt-rows'); tb.innerHTML = list.slice(0, 400).map(({ r, x }) => `<tr><td class="num"><b>${r.freq ? r.freq.toFixed(3) : '–'}</b></td><td class="num">${esc(r.offset || '')}<span class="sub">${esc(r.tone || '')}</span></td><td>${esc(r.call || '')}<span class="sub">${esc(r.mode || '')}</span></td><td>${esc(r.city || '')}${r.approx ? ' <span class="chip approx">town center</span>' : ''}${r.src === 'import' ? '<span class="sub">' + esc(r.file) + '</span>' : ''}${r.status ? '<span class="sub">' + esc(r.status) + '</span>' : ''}</td><td class="num">${x ? `${fmtDist(x.d)}<span class="sub">${Math.round(x.b)}° ${G.compass(x.b)}</span>` : (r.lat == null ? '<span class="sub">no location</span>' : '–')}</td><td>${x ? `<span class="chip ${x.state}" data-tip="horizon">${LOS_TEXT[x.state]}</span><span class="sub">horizon ${x.hz.toFixed(0)} km${x.fs ? ' · FSPL ' + x.fs.toFixed(0) + ' dB' : ''}</span>` : ''}</td><td>${r.lat != null ? `<button class="rowbtn" type="button" data-r="${esc(r.id)}">Show</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7">No matches.</td></tr>';
  if (window.HubTips) window.HubTips.refresh(tb);
}
function renderTowers() {
  const q = $('tq').value.toLowerCase().trim();
  const list = TOWERS.map((t, i) => ({ t, i })).filter(({ t }) => !q || [t.name, t.category, t.description, t.record_status].join(' ').toLowerCase().includes(q));
  if (home) list.sort((a, b) => G.distKm(home.lat, home.lon, a.t.lat, a.t.lon) - G.distKm(home.lat, home.lon, b.t.lat, b.t.lon));
  $('tcount').textContent = `${list.length} of ${TOWERS.length} towers` + (home ? ', nearest first' : '');
  $('tower-rows').innerHTML = list.map(({ t, i }) => `<tr><td><b>${esc(t.name)}</b><span class="sub">${esc(t.description)}</span></td><td><span class="swatch" style="background:${(CATS[t.category] || {}).color || '#888888'}"></span>${esc(t.category)}</td><td>${esc(t.record_status)}${home ? '<span class="sub">' + fmtDist(G.distKm(home.lat, home.lon, t.lat, t.lon)) + '</span>' : ''}</td><td class="num">${G.toGrid(t.lat, t.lon)}</td><td><a href="${esc(t.source)}" target="_blank" rel="noopener">Source ↗</a></td><td><button class="rowbtn" type="button" data-t="${i}">Show</button></td></tr>`).join('') || '<tr><td colspan="6">No matches.</td></tr>';
  if (window.HubTips) window.HubTips.refresh($('tower-rows'));
}
$('rq').addEventListener('input', renderRpts);
$('tq').addEventListener('input', renderTowers);
document.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => { sortBy = b.dataset.sort; document.querySelectorAll('[data-sort]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderRpts(); }));
document.addEventListener('click', e => {
  const b = e.target.closest('.rowbtn[data-t], .rowbtn[data-r]'); if (!b || !map) return;
  const isT = b.dataset.t !== undefined;
  const m = isT ? markers.t[+b.dataset.t] : markers.r[b.dataset.r]; if (!m) return;
  const k = isT ? TOWERS[+b.dataset.t].category : (b.dataset.r.startsWith('imp:') ? 'imp' : 'rpt');
  if (groups[k] && !map.hasLayer(groups[k])) { groups[k].addTo(map); const box = document.querySelector(`[data-layer="${CSS.escape(k)}"]`); if (box) box.checked = true; }
  $('map').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  map.setView(m.getLatLng(), Math.max(map.getZoom(), 13)); m.openPopup();
});

/* ---------- layer toggles ---------- */
const layerDefs = [['grid', 'Grid squares', '#e6a058', true], ['home', 'Home and horizon', '#7fd6a4', true], ['imp', 'Imported repeaters', IMP_COLOR, true], ['rpt', 'Repeater areas (approx)', RPT_COLOR, true]].concat(Object.keys(CATS).map(k => [k, CATS[k].label, CATS[k].color, true]));
$('layers').innerHTML = layerDefs.map(([k, label, c, def], i) => `<label><input type="checkbox" ${layerVisible(k, def) ? 'checked' : ''} data-layer="${esc(k)}" id="ly${i}"><span class="swatch" style="background:${c}"></span>${esc(label)}</label>`).join('');
if (map) layerDefs.forEach(([k, , , def]) => { if (layerVisible(k, def)) groups[k].addTo(map); });
$('layers').addEventListener('change', e => {
  const k = e.target.dataset.layer; if (!k) return; layerOn[k] = e.target.checked; ls.set(LAYER_KEY, JSON.stringify(layerOn));
  if (!map || !groups[k]) return; if (e.target.checked) { groups[k].addTo(map); if (k === 'grid') drawGrid(); } else map.removeLayer(groups[k]);
});

/* ---------- offline tile count ---------- */
function countTiles() {
  if (!('caches' in window)) { $('tilecount').textContent = 'not supported'; return; }
  caches.open('rh-tiles-v1').then(c => c.keys()).then(k => { $('tilecount').textContent = k.length ? k.length + ' saved' : 'none yet'; }).catch(() => { $('tilecount').textContent = 'unavailable'; });
}

/* ---------- boot ---------- */
drawHome(); renderImports(); renderRpts(); renderTowers(); drawGrid(); countTiles();
if (map) $('cgrid').textContent = G.toGrid(map.getCenter().lat, map.getCenter().lng);
})();
