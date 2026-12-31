// Radio Hub geo helpers: Maidenhead locators, distance, bearing, radio horizon, and repeater-file parsing.
(function(root){
'use strict';
const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function toGrid(lat, lon, len) {
  len = len || 6;
  let x = lon + 180, y = lat + 90;
  if (x >= 360) x = 359.999999; if (y >= 180) y = 179.999999; if (x < 0) x = 0; if (y < 0) y = 0;
  let g = L[Math.floor(x / 20)] + L[Math.floor(y / 10)];
  x %= 20; y %= 10;
  g += Math.floor(x / 2) + '' + Math.floor(y);
  if (len >= 6) { x %= 2; y %= 1; g += L[Math.floor(x * 12)].toLowerCase() + L[Math.floor(y * 24)].toLowerCase(); }
  if (len >= 8) { x = (x * 12) % 1; y = (y * 24) % 1; g += Math.floor(x * 10) + '' + Math.floor(y * 10); }
  return g;
}
// Returns the square's bounds and center, or null if the text is not a locator.
function fromGrid(g) {
  g = String(g || '').trim();
  if (!/^[A-Ra-r]{2}(\d\d([A-Xa-x]{2}(\d\d)?)?)?$/.test(g)) return null;
  g = g.toUpperCase();
  let w = (L.indexOf(g[0]) * 20) - 180, s = (L.indexOf(g[1]) * 10) - 90, dw = 20, ds = 10;
  if (g.length >= 4) { w += +g[2] * 2; s += +g[3]; dw = 2; ds = 1; }
  if (g.length >= 6) { w += L.indexOf(g[4]) * (2 / 24); s += L.indexOf(g[5]) * (1 / 24); dw = 2 / 24; ds = 1 / 24; }
  if (g.length >= 8) { w += +g[6] * (dw / 10); s += +g[7] * (ds / 10); dw /= 10; ds /= 10; }
  return { s, w, n: s + ds, e: w + dw, lat: s + ds / 2, lon: w + dw / 2 };
}
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
function distKm(a, b, c, d) {
  const R = 6371.0088, p1 = rad(a), p2 = rad(c), dp = rad(c - a), dl = rad(d - b);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2)));
}
function bearing(a, b, c, d) {
  const p1 = rad(a), p2 = rad(c), dl = rad(d - b);
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const compass = b => COMPASS[Math.round(b / 22.5) % 16];
const horizonKm = (h1, h2) => 4.12 * (Math.sqrt(Math.max(0, h1)) + Math.sqrt(Math.max(0, h2)));
const fsplDb = (km, mhz) => 20 * Math.log10(km) + 20 * Math.log10(mhz) + 32.44;
function dms(v, pos, neg) { const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = ((a - d) * 60 - m) * 60; return `${d}°${String(m).padStart(2, '0')}′${s.toFixed(1).padStart(4, '0')}″${v >= 0 ? pos : neg}`; }

// Parse "EL87", "27.58, -82.42", or "27.58 -82.42" into a point.
function parsePoint(text) {
  const t = String(text || '').trim();
  const g = fromGrid(t); if (g) return { lat: g.lat, lon: g.lon, grid: t };
  const m = t.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (m) { const lat = +m[1], lon = +m[2]; if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon }; }
  return null;
}

/* ---------- repeater file parsing ---------- */
const norm = k => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function role(k) {
  const n = norm(k);
  if (/^(lat|latitude|ylat)$/.test(n)) return 'lat';
  if (/^(lon|long|lng|longitude|xlon)$/.test(n)) return 'lon';
  if (/^(grid|gridsquare|locator|maidenhead|qth)$/.test(n)) return 'grid';
  if (/input|uplink|txfreq/.test(n) && !/tone|pl/.test(n)) return 'input';
  if (/^(frequency|freq|output|outputfreq|outputfrequency|downlink|rxfreq|freqmhz|frequencymhz)$/.test(n)) return 'freq';
  if (n === 'duplex') return 'duplex';
  if (/offset/.test(n)) return 'offset';
  if (/^(rtonefreq|ctcss|pl|tone|ctcsstone|uplinktone|accesstone|toneup|pltone|txtone)$/.test(n)) return 'tone';
  if (n === 'dtcscode' || n === 'dcs') return 'dcs';
  if (/^(call|callsign|repeatercall|trustee)$/.test(n)) return n === 'trustee' ? 'trustee' : 'call';
  if (/^(nearestcity|city|location|town|landmark|county|place|area)$/.test(n)) return n === 'landmark' ? 'landmark' : 'city';
  if (n === 'state') return 'state';
  if (n === 'name') return 'name';
  if (/^(mode|use|modes|emission)$/.test(n)) return 'mode';
  if (/status|operational/.test(n)) return 'status';
  if (/^(haatm|aglm|heightm|antennaheightm)$/.test(n)) return 'hm';
  if (/^(haatft|aglft|heightft|antennaheightft|haat|agl|height)$/.test(n)) return n.endsWith('ft') ? 'hft' : 'hamb';
  if (/^(desc|description|notes|comment|comments)$/.test(n)) return 'notes';
  return null;
}
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(/[^0-9.+\-eE]/g, '')); return isFinite(x) ? x : null; };
function fromObject(o, file, i) {
  const r = { src: 'import', file, approx: false };
  const by = {}, has = new Set(); let toneMode = null;
  for (const [k, v] of Object.entries(o || {})) {
    const ro = role(k); if (!ro) continue; has.add(ro);
    // CHIRP puts the tone mode (Tone, TSQL, DTCS) in a column named Tone and the frequency in rToneFreq
    if (ro === 'tone' && v != null && String(v).trim() !== '' && num(v) == null) { toneMode = String(v).trim().toUpperCase(); continue; }
    if (by[ro] == null && v !== '' && v != null) by[ro] = v;
  }
  const chirp = has.has('duplex');
  if (chirp && toneMode == null) toneMode = '';
  let lat = num(by.lat), lon = num(by.lon);
  if ((lat == null || lon == null) && by.grid) { const g = fromGrid(by.grid); if (g) { lat = g.lat; lon = g.lon; r.fromGrid = true; } }
  if (lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0)) { r.lat = lat; r.lon = lon; }
  r.freq = num(by.freq);
  if (r.freq != null && r.freq > 1e5) r.freq /= 1e6; // Hz to MHz
  const inp = num(by.input);
  const off = num(by.offset);
  if (inp != null && r.freq != null && Math.abs(inp - r.freq) > 0.0001) r.offset = (inp - r.freq > 0 ? '+' : '') + (inp - r.freq).toFixed(3);
  else if (chirp) { const d = String(by.duplex || '').trim(); r.offset = (d === '+' || d === '-') && off != null ? d + Math.abs(off).toFixed(3) : 'simplex'; }
  else if (off != null && off !== 0) r.offset = (off > 0 ? '+' : '') + off.toFixed(3);
  else if (inp != null && r.freq != null) r.offset = 'simplex';
  const tone = num(by.tone);
  if (toneMode === 'DTCS' && by.dcs) r.tone = 'DCS ' + String(by.dcs).trim();
  else if (toneMode === '') r.tone = '';
  else if (tone && tone >= 60 && tone <= 260) r.tone = tone.toFixed(1) + ' Hz';
  else if (toneMode == null && by.dcs && /\d/.test(by.dcs)) r.tone = 'DCS ' + String(by.dcs).trim();
  r.call = String(by.call || by.trustee || by.name || '').trim();
  r.city = [by.city, by.landmark, by.state].filter(Boolean).map(s => String(s).trim()).join(', ');
  r.mode = String(by.mode || '').trim();
  r.status = String(by.status || '').trim();
  r.notes = String(by.notes || '').trim().slice(0, 200);
  const hm = num(by.hm), hft = num(by.hft), hamb = num(by.hamb);
  r.height = hm != null ? hm : hft != null ? hft * 0.3048 : hamb != null ? hamb * 0.3048 : null; // unlabeled heights are treated as feet, as US directories use
  if (r.freq == null && r.lat == null) return null;
  r.id = 'imp:' + file + ':' + i;
  return r;
}
function splitCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  const first = text.split(/\r?\n/, 1)[0] || '';
  const delim = first.includes('\t') && !first.includes(',') ? '\t' : ',';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true; else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); if (row.some(x => x.trim())) rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  return rows;
}
function parseCSV(text, file) {
  const rows = splitCSV(text.replace(/^\ufeff/, ''));
  if (rows.length < 2) return [];
  const head = rows[0].map(h => h.trim());
  return rows.slice(1).map((r, i) => fromObject(Object.fromEntries(head.map((h, j) => [h, r[j]])), file, i)).filter(Boolean);
}
const FREQ_RE = /\b(2[2-9]\d|1[2-9]\d|4[2-5]\d|5[0-4]|9[0-2]\d|12[4-9]\d)\.\d{2,4}\b/;
function fromText(name, desc) { const m = (name + ' ' + desc).match(FREQ_RE); return m ? +m[0] : null; }
function parseXML(text, file, kind) {
  if (typeof DOMParser === 'undefined') return [];
  const d = new DOMParser().parseFromString(text, 'application/xml');
  if (d.getElementsByTagName('parsererror').length) throw new Error('the file is not valid ' + kind.toUpperCase());
  const out = []; const tag = (e, n) => (e.getElementsByTagName(n)[0] || {}).textContent || '';
  if (kind === 'gpx') {
    Array.from(d.getElementsByTagName('wpt')).forEach((w, i) => {
      const name = tag(w, 'name'), desc = tag(w, 'desc') + ' ' + tag(w, 'cmt');
      out.push({ id: 'imp:' + file + ':' + i, src: 'import', file, approx: /APPROX/i.test(name + desc), lat: +w.getAttribute('lat'), lon: +w.getAttribute('lon'), freq: fromText(name, desc), call: name.replace(/^\[APPROX\]\s*/i, '').trim(), city: '', notes: desc.trim().slice(0, 200), height: null });
    });
  } else {
    Array.from(d.getElementsByTagName('Placemark')).forEach((p, i) => {
      const c = tag(p, 'coordinates').trim().split(/[\s,]+/); if (c.length < 2) return;
      const name = tag(p, 'name'), desc = tag(p, 'description').replace(/<[^>]+>/g, ' ');
      out.push({ id: 'imp:' + file + ':' + i, src: 'import', file, approx: /APPROX/i.test(name + desc), lat: +c[1], lon: +c[0], freq: fromText(name, desc), call: name.trim(), city: '', notes: desc.trim().slice(0, 200), height: null });
    });
  }
  return out.filter(r => isFinite(r.lat) && isFinite(r.lon) && Math.abs(r.lat) <= 90 && Math.abs(r.lon) <= 180);
}
function parseJSON(text, file) {
  const d = JSON.parse(text);
  if (d && d.type === 'FeatureCollection') {
    return d.features.map((f, i) => { const g = f.geometry || {}; if (g.type !== 'Point') return null; const r = fromObject(Object.assign({}, f.properties, { lat: g.coordinates[1], lon: g.coordinates[0] }), file, i); return r; }).filter(Boolean);
  }
  const list = Array.isArray(d) ? d : (d.results || d.repeaters || d.data || []);
  return list.map((o, i) => fromObject(o, file, i)).filter(Boolean);
}
function parseFile(name, text) {
  const n = name.toLowerCase();
  if (n.endsWith('.gpx')) return parseXML(text, name, 'gpx');
  if (n.endsWith('.kml')) return parseXML(text, name, 'kml');
  if (n.endsWith('.json') || n.endsWith('.geojson')) return parseJSON(text, name);
  return parseCSV(text, name);
}

const api = { toGrid, fromGrid, distKm, bearing, compass, horizonKm, fsplDb, dms, parsePoint, parseFile, parseCSV, fromObject };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RadioGeo = api;
})(typeof window !== 'undefined' ? window : globalThis);
