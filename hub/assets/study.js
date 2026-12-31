// Radio Hub exam study: pools, spaced repetition, practice exams, generator, and Gist sync.
(function(){
'use strict';
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const KEY = 'radiohub.study.v1', TOKEN_KEY = 'radiohub.gist.token', GIST_KEY = 'radiohub.gist.id', SYNC_AT = 'radiohub.gist.at', EXAM_KEY = 'radiohub.exam.', UI_KEY = 'radiohub.study.ui';
const FILE = 'radio-hub-study.json';
const EPOCH = 1767225600; // 2026-01-01T00:00:00Z, base for compact timestamps
const INTERVAL = [60, 600, 86400, 3 * 86400, 8 * 86400, 21 * 86400]; // seconds until due, by Leitner box
const KEEP = 24; // answers kept per question
const now = () => Math.floor(Date.now() / 1000);
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

/* ---------- store: event log that merges as a set union ---------- */
const blank = () => ({ v: 1, rs: 0, ev: {}, gen: {}, mk: {}, ex: {} });
function loadStore() { try { const s = JSON.parse(ls.get(KEY) || 'null'); if (s && s.v === 1) return Object.assign(blank(), s); } catch (e) {} return blank(); }
let S = loadStore();
let statCache = new Map();
function save() { ls.set(KEY, canon(S)); statCache = new Map(); }
const tokTime = t => parseInt(t.slice(0, -1), 36) + EPOCH;
function tok(ok) { return (now() - EPOCH).toString(36) + (ok ? '1' : '0'); }
function addEv(map, id, ok) { const a = map[id] ? map[id].split('.') : []; a.push(tok(ok)); map[id] = a.slice(-KEEP).join('.'); }
function parseEv(str) { if (!str) return []; return str.split('.').map(x => ({ t: tokTime(x), ok: x.slice(-1) === '1' })); }
function mergeLog(a, b, rs) {
  const out = {};
  for (const id of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
    const set = new Set([...(a[id] ? a[id].split('.') : []), ...(b && b[id] ? b[id].split('.') : [])]);
    const list = [...set].filter(t => t && tokTime(t) >= rs).sort((x, y) => tokTime(x) - tokTime(y) || (x < y ? -1 : 1)).slice(-KEEP);
    if (list.length) out[id] = list.join('.');
  }
  return out;
}
function merge(a, b) {
  b = Object.assign(blank(), b || {});
  const rs = Math.max(a.rs || 0, b.rs || 0);
  const mk = {};
  for (const id of new Set([...Object.keys(a.mk), ...Object.keys(b.mk)])) {
    const x = a.mk[id], y = b.mk[id];
    const ts = v => parseInt(v.slice(0, -1), 36);
    const pick = !x ? y : !y ? x : (ts(x) >= ts(y) ? x : y);
    if (pick && ts(pick) + EPOCH >= rs) mk[id] = pick;
  }
  const ex = Object.assign({}, b.ex, a.ex);
  const exKeys = Object.keys(ex).filter(k => ex[k].t >= rs).sort((x, y) => ex[y].t - ex[x].t).slice(0, 60);
  return { v: 1, rs, ev: mergeLog(a.ev, b.ev, rs), gen: mergeLog(a.gen, b.gen, rs), mk, ex: Object.fromEntries(exKeys.map(k => [k, ex[k]])) };
}
function canon(o) {
  if (Array.isArray(o)) return '[' + o.map(canon).join(',') + ']';
  if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}';
  return JSON.stringify(o);
}
// marks: "<seconds since EPOCH in base36><1|0>" with the time in front so the newest wins
const isMarked = id => { const m = S.mk[id]; return !!m && m.slice(-1) === '1'; };
function setMark(id, on) { S.mk[id] = (now() - EPOCH).toString(36) + (on ? '1' : '0'); save(); queueSync(); }

/* ---------- per-question stats ---------- */
function stat(map, id) {
  const key = (map === S.gen ? 'g:' : 'q:') + id;
  if (statCache.has(key)) return statCache.get(key);
  const ev = parseEv(map[id]);
  let r;
  if (!ev.length) r = { n: 0, p: null, missed: false, due: 0, box: 0, hist: [] };
  else {
    let box = 0; for (const e of ev) box = e.ok ? Math.min(box + 1, 5) : 0;
    const last = ev[ev.length - 1], rec = ev.slice(-4).reverse(), w = [4, 3, 2, 1];
    let a = 0, b = 0; rec.forEach((e, i) => { a += w[i] * (e.ok ? 1 : 0); b += w[i]; });
    r = { n: ev.length, p: a / b, missed: !last.ok, due: last.t + INTERVAL[box], box, last: last.t, hist: ev.slice(-8) };
  }
  statCache.set(key, r); return r;
}
function dots(hist) { const d = el('span', 'dots'); d.setAttribute('aria-label', hist.length ? `Last ${hist.length} answers: ${hist.filter(h => h.ok).length} right` : 'Not answered yet'); hist.forEach(h => d.appendChild(el('i', h.ok ? 'ok' : 'no'))); if (!hist.length) d.appendChild(el('i')); return d; }

/* ---------- pools ---------- */
let INDEX = [], POOL = null, POOLS = {};
const subOf = (pool, q) => q[6] || q[0].slice(0, 2);
const groupOf = (pool, q) => q[7] || q[0].slice(0, 3);
async function loadPool(id) {
  if (POOLS[id]) return POOLS[id];
  const r = await fetch('data/pools/' + id + '.json');
  if (!r.ok) throw new Error('Could not load the ' + id + ' pool (HTTP ' + r.status + ').');
  const p = await r.json();
  p.byId = new Map(p.questions.map(q => [q[0], q]));
  p.groups = new Map(); p.questions.forEach(q => { const g = groupOf(p, q); if (!p.groups.has(g)) p.groups.set(g, []); p.groups.get(g).push(q); });
  POOLS[id] = p; return p;
}
function poolSummary(p) {
  let seen = 0, pSum = 0, missed = 0, marked = 0, due = 0; const t = now();
  const subs = {};
  for (const k of Object.keys(p.subs)) subs[k] = { n: 0, seen: 0, pSum: 0 };
  for (const q of p.questions) {
    const s = stat(S.ev, q[0]); const sk = subOf(p, q); const sub = subs[sk] || (subs[sk] = { n: 0, seen: 0, pSum: 0 });
    sub.n++;
    if (s.n) { seen++; pSum += s.p; sub.seen++; sub.pSum += s.p; if (s.missed) missed++; if (t >= s.due) due++; }
    if (isMarked(q[0])) marked++;
  }
  let expected = 0;
  for (const qs of p.groups.values()) { let a = 0; for (const q of qs) { const s = stat(S.ev, q[0]); a += s.n ? s.p : 0.25; } expected += a / qs.length; }
  return { seen, total: p.questions.length, apt: seen ? pSum / seen : 0, missed, marked, due, expected, subs };
}

/* ---------- UI state ---------- */
let UI = { pool: 'general', mode: 'smart', sub: '', genTopics: [] };
try { Object.assign(UI, JSON.parse(ls.get(UI_KEY) || '{}')); } catch (e) {}
const saveUI = () => ls.set(UI_KEY, JSON.stringify(UI));
let current = null; // active question context for keyboard
let recent = [];
let queue = [];

function renderTabs() {
  const box = $('pooltabs'); box.textContent = '';
  const tabs = INDEX.map(p => ({ id: p.id, name: p.name, sub: `${p.element} · ${p.years}` }));
  if (!INDEX.some(p => p.id.startsWith('grol'))) tabs.push({ id: 'grol-e1', name: 'GROL', sub: 'Elements 1 and 3 · coming', disabled: true });
  tabs.push({ id: 'gen', name: 'Math generator', sub: `${RadioGen.templates.length} problem types` });
  tabs.forEach(t => {
    const b = el('button', 'pooltab'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.id = t.id;
    b.appendChild(el('span', '', t.name)); b.appendChild(el('small', '', t.sub));
    b.setAttribute('aria-selected', String(UI.pool === t.id));
    if (t.disabled) { b.disabled = true; b.title = 'The GROL pools load once the FCC files are added.'; }
    b.addEventListener('click', () => openPool(t.id));
    box.appendChild(b);
  });
}

async function openPool(id) {
  UI.pool = id; saveUI();
  try { history.replaceState(null, '', '#' + id); } catch (e) {}
  renderTabs();
  if (id === 'gen') { $('v-pool').hidden = true; $('v-gen').hidden = false; renderGen(); return; }
  $('v-gen').hidden = true; $('v-pool').hidden = false;
  $('work').textContent = ''; $('work').appendChild(el('div', 'qcard empty', 'Loading pool…'));
  try { POOL = await loadPool(id); } catch (e) { $('work').textContent = ''; const c = el('div', 'qcard empty'); c.appendChild(el('h3', '', 'Pool not available')); c.appendChild(el('p', 'fine', e.message + ' If you are offline, open this page once while online so it can be saved.')); $('work').appendChild(c); return; }
  $('poolsrc').textContent = `${POOL.name} pool (${POOL.element}), valid ${POOL.valid}. ${POOL.questions.length} questions. Source: ${POOL.source}. Exam: ${POOL.examSize} questions, ${POOL.pass} to pass.`;
  queue = []; recent = [];
  const ex = loadExam(id);
  if (ex && !ex.done) UI.mode = 'exam';
  if (UI.mode === 'exam' && !ex) UI.mode = 'smart';
  renderPool();
  startMode(UI.mode);
}

function renderPool() {
  const p = POOL, s = poolSummary(p);
  const stats = $('stats'); stats.textContent = '';
  const tile = (k, v, sub, pct, cls, tip) => { const d = el('div', 'stat' + (cls ? ' ' + cls : '')); const kk = el('div', 'k'); const ks = el('span', '', k); if (tip) { ks.className = 'term'; ks.dataset.tip = tip; ks.tabIndex = 0; } kk.appendChild(ks); d.appendChild(kk); const vv = el('div', 'v', v); if (sub) vv.appendChild(el('small', '', ' ' + sub)); d.appendChild(vv); if (pct != null) { const b = el('div', 'bar'); const i = el('i'); i.style.width = Math.round(pct * 100) + '%'; b.appendChild(i); d.appendChild(b); } return d; };
  stats.appendChild(tile('Seen', (s.seen && s.seen * 100 < s.total ? '<1' : Math.round(100 * s.seen / s.total)) + '%', `${s.seen}/${s.total}`, s.seen / s.total, '', 'seen'));
  stats.appendChild(tile('Aptitude', s.seen ? Math.round(100 * s.apt) + '%' : '–', 'recent accuracy', s.seen ? s.apt : 0, '', 'aptitude'));
  const exp = Math.round(s.expected);
  stats.appendChild(tile('Predicted score', `${exp}/${p.examSize}`, `pass ${p.pass}`, exp / p.examSize, exp >= p.pass ? 'pass' : 'fail', 'predicted'));
  stats.appendChild(tile('Missed', String(s.missed), 'to review', null, '', 'missedlist'));
  stats.appendChild(tile('Due', String(s.due), 'reviews ready', null, '', 'due'));

  const modes = $('modes'); modes.textContent = '';
  const ex = loadExam(p.id);
  [['smart', 'Smart study', ''], ['missed', 'Missed', s.missed], ['marked', 'Marked', s.marked], ['exam', ex && !ex.done ? 'Resume exam' : 'Practice exam', ''], ['browse', 'Browse pool', '']].forEach(([m, label, n]) => {
    const b = el('button', 'mode'); b.type = 'button'; b.setAttribute('aria-pressed', String(UI.mode === m)); b.appendChild(el('span', '', label)); if (n !== '') b.appendChild(el('span', 'n', String(n)));
    b.addEventListener('click', () => startMode(m, true)); modes.appendChild(b);
  });

  const rows = $('subrows'); rows.textContent = '';
  for (const [k, title] of Object.entries(p.subs)) {
    const sub = s.subs[k]; if (!sub || !sub.n) continue;
    const tr = el('tr');
    tr.appendChild(el('td', 'sid', k));
    tr.appendChild(el('td', 'nm', title));
    const seenP = sub.seen / sub.n, apt = sub.seen ? sub.pSum / sub.seen : 0;
    const mini = (cls, v, label) => { const td = el('td'); const m = el('div', 'mini ' + cls); const i = el('i'); i.style.width = Math.round(v * 100) + '%'; m.appendChild(i); td.appendChild(m); td.appendChild(el('div', 'pct', label)); return td; };
    tr.appendChild(mini('seen', seenP, `${sub.seen}/${sub.n}`));
    tr.appendChild(mini('apt' + (sub.seen ? (apt < 0.6 ? ' lo' : apt < 0.8 ? ' mid' : '') : ''), apt, sub.seen ? Math.round(apt * 100) + '%' : '–'));
    const td = el('td'); const b = el('button', 'drill', 'Drill'); b.type = 'button'; b.setAttribute('aria-pressed', String(UI.sub === k && UI.mode === 'smart'));
    b.addEventListener('click', () => { UI.sub = UI.sub === k ? '' : k; saveUI(); startMode('smart', true); });
    td.appendChild(b); tr.appendChild(td); rows.appendChild(tr);
  }
  $('subhint').textContent = UI.sub && UI.mode === 'smart' ? `Drilling ${UI.sub}: ${p.subs[UI.sub] || ''}. Tap Drill again to study the whole pool.` : 'Tap Drill to study one subelement. Bars show questions seen and your recent accuracy.';

  const hl = $('histlist'); hl.textContent = '';
  const list = Object.entries(S.ex).filter(([, e]) => e.pool === p.id).sort((a, b) => b[1].t - a[1].t).slice(0, 8);
  if (!list.length) hl.appendChild(el('p', 'fine', `No practice exams yet. A practice exam draws one question from each of the ${p.examSize} ${p.draw === 'topic' ? 'key topics' : 'groups'}, like the real test.`));
  list.forEach(([, e]) => { const d = el('div'); d.appendChild(el('span', '', new Date(e.t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }))); const sc = el('span', '', `${e.score}/${e.total} ${e.score >= e.pass ? 'pass' : 'fail'}`); sc.style.color = e.score >= e.pass ? 'var(--h-mint)' : 'var(--h-warn)'; sc.style.fontFamily = 'var(--h-mono)'; d.appendChild(sc); hl.appendChild(d); });
}

function startMode(m, user) {
  if (m === 'exam') { UI.mode = 'exam'; saveUI(); renderPool(); return renderExam(); }
  UI.mode = m; saveUI(); queue = [];
  renderPool();
  if (m === 'browse') return renderBrowse();
  nextQuestion();
  if (user && matchMedia('(max-width:920px)').matches) $('work').scrollIntoView({ block: 'start', behavior: 'auto' });
}

/* ---------- picking the next question ---------- */
function candidates() { return POOL.questions.filter(q => !UI.sub || subOf(POOL, q) === UI.sub); }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pickSmart() {
  const t = now(), c = candidates().filter(q => !recent.includes(q[0]));
  const tiers = [[], [], [], []];
  for (const q of c) {
    const s = stat(S.ev, q[0]);
    if (s.n && s.missed && t >= s.due) tiers[0].push(q);
    else if (s.n && !s.missed && t >= s.due) tiers[1].push(q);
    else if (!s.n) tiers[2].push(q);
    else tiers[3].push(q);
  }
  for (let i = 0; i < 3; i++) if (tiers[i].length) return { q: shuffle(tiers[i])[0], why: ['Missed earlier', 'Due for review', 'New question'][i] };
  if (tiers[3].length) { const w = tiers[3].sort((a, b) => stat(S.ev, a[0]).p - stat(S.ev, b[0]).p).slice(0, 12); return { q: shuffle(w)[0], why: 'Weakest not yet due' }; }
  return null;
}
function nextQuestion() {
  let pickd = null;
  if (UI.mode === 'smart') pickd = pickSmart();
  else {
    if (!queue.length) {
      const list = candidates().filter(q => UI.mode === 'missed' ? stat(S.ev, q[0]).missed : isMarked(q[0]));
      queue = shuffle(list.map(q => q[0]));
      if (recent.length && queue.length > 1 && queue[0] === recent[recent.length - 1]) queue.push(queue.shift());
    }
    const id = queue.shift();
    if (id) pickd = { q: POOL.byId.get(id), why: UI.mode === 'missed' ? 'Missed list' : 'Marked' };
  }
  if (!pickd) return renderEmpty();
  recent.push(pickd.q[0]); recent = recent.slice(-4);
  renderQuestion(pickd.q, pickd.why);
}
function renderEmpty() {
  current = null;
  const w = $('work'); w.textContent = '';
  const c = el('div', 'qcard empty');
  const msg = UI.mode === 'missed' ? ['Missed list is clear', 'Every question you missed has since been answered right. Smart study will bring reviews back when they are due.']
    : UI.mode === 'marked' ? ['No marked questions', 'Use Mark on any question, or press M, to save it here.']
    : ['Nothing due right now', 'You have seen everything in this selection and nothing is due. Take a practice exam or drill a weak subelement.'];
  c.appendChild(el('h3', '', msg[0])); c.appendChild(el('p', 'fine', msg[1]));
  const b = el('button', 'btn', UI.mode === 'smart' ? 'Take a practice exam' : 'Back to smart study'); b.type = 'button';
  b.addEventListener('click', () => startMode(UI.mode === 'smart' ? 'exam' : 'smart', true)); c.appendChild(b);
  w.appendChild(c);
}

/* ---------- question card (study and exam) ---------- */
function figure(q) {
  if (!q[5]) return null;
  const f = el('figure', 'qfig'); const img = el('img'); img.src = 'data/pools/fig/' + q[5]; img.alt = 'Figure ' + q[5].replace('.png', '').toUpperCase() + ' for question ' + q[0]; img.loading = 'lazy';
  f.appendChild(img); f.appendChild(el('figcaption', '', 'Figure ' + q[5].replace('.png', '').toUpperCase())); return f;
}
function cardHead(q, ctx) {
  const h = el('div', 'qhead'); const l = el('div', 'left');
  l.appendChild(el('span', 'qid', q[0])); if (q[4]) l.appendChild(el('span', 'qref', q[4])); if (ctx) l.appendChild(el('span', 'ctx', ctx));
  l.appendChild(dots(stat(S.ev, q[0]).hist));
  h.appendChild(l);
  const m = el('button', 'markbtn', isMarked(q[0]) ? 'Marked' : 'Mark'); m.type = 'button'; m.setAttribute('aria-pressed', String(isMarked(q[0])));
  m.addEventListener('click', () => toggleMark(q[0], m)); h.appendChild(m);
  return h;
}
function toggleMark(id, btn) { const on = !isMarked(id); setMark(id, on); if (btn) { btn.textContent = on ? 'Marked' : 'Mark'; btn.setAttribute('aria-pressed', String(on)); } const n = document.querySelector('#modes .mode:nth-child(3) .n'); if (n && POOL) n.textContent = String(poolSummary(POOL).marked); }
function renderQuestion(q, why) {
  const w = $('work'); w.textContent = '';
  const c = el('div', 'qcard');
  const kt = POOL.topics && q[7] ? POOL.topics[q[7]] : '';
  c.appendChild(cardHead(q, (UI.sub && UI.mode === 'smart' ? UI.sub + ' · ' : '') + why + (kt ? ' · ' + kt : '')));
  c.appendChild(el('p', 'qtext', q[1]));
  const f = figure(q); if (f) c.appendChild(f);
  const ans = el('div', 'answers'); const btns = [];
  q[2].forEach((a, i) => { const b = el('button', 'ans'); b.type = 'button'; b.appendChild(el('span', 'ltr', 'ABCD'[i])); b.appendChild(el('span', '', a)); b.addEventListener('click', () => answer(i)); ans.appendChild(b); btns.push(b); });
  c.appendChild(ans);
  const fb = el('div', 'fb'); fb.hidden = true; c.appendChild(fb);
  const foot = el('div', 'qfoot'); const keys = el('span', 'keys'); keys.innerHTML = '<kbd>A</kbd>–<kbd>D</kbd> answer · <kbd>Enter</kbd> next · <kbd>M</kbd> mark';
  const next = el('button', 'btn', 'Next question'); next.type = 'button'; next.hidden = true; next.addEventListener('click', nextQuestion);
  const skip = el('button', 'btn ghost small', 'Skip'); skip.type = 'button'; skip.addEventListener('click', nextQuestion);
  foot.appendChild(keys); const r = el('div', 'row'); r.appendChild(skip); r.appendChild(next); foot.appendChild(r); c.appendChild(foot);
  w.appendChild(c);
  let done = false;
  function answer(i) {
    if (done) return; done = true;
    const ok = i === q[3];
    addEv(S.ev, q[0], ok); save(); queueSync();
    btns.forEach((b, j) => { b.disabled = true; if (j === q[3]) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); });
    fb.hidden = false; fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.textContent = '';
    fb.appendChild(el('span', 'v', ok ? 'Correct. ' : 'Not quite. '));
    fb.appendChild(document.createTextNode(ok ? 'Nice.' : `The answer is ${'ABCD'[q[3]]}. This question will come back soon.`));
    if (UI.mode === 'missed' && !ok) queue.push(q[0]);
    skip.hidden = true; next.hidden = false; next.focus({ preventScroll: true });
    renderPool();
  }
  current = { answer, next: () => { if (done) nextQuestion(); }, mark: () => toggleMark(q[0], c.querySelector('.markbtn')), answered: () => done };
}

/* ---------- practice exam ---------- */
function loadExam(id) { try { return JSON.parse(ls.get(EXAM_KEY + id) || 'null'); } catch (e) { return null; } }
function saveExam(e) { ls.set(EXAM_KEY + e.pool, JSON.stringify(e)); }
function newExam() {
  const qs = [];
  for (const g of [...POOL.groups.keys()].sort()) { const list = POOL.groups.get(g); qs.push(list[Math.floor(Math.random() * list.length)][0]); }
  const e = { id: Date.now().toString(36), pool: POOL.id, t: now(), qs, ans: {}, cur: 0, done: false };
  saveExam(e); return e;
}
function renderExam() {
  let e = loadExam(POOL.id);
  const w = $('work'); w.textContent = ''; current = null;
  if (!e) {
    const c = el('div', 'qcard empty'); c.appendChild(el('h3', '', `${POOL.name} practice exam`));
    c.appendChild(el('p', 'fine', `${POOL.examSize} questions, one from each ${POOL.draw === 'topic' ? 'key topic' : 'group'}, like the real test. ${POOL.pass} correct passes. Answers count toward your study history when you submit.`));
    const b = el('button', 'btn', 'Start exam'); b.type = 'button'; b.addEventListener('click', () => { newExam(); renderPool(); renderExam(); }); c.appendChild(b);
    return w.appendChild(c);
  }
  if (e.done) return renderExamResult(e);
  const i = e.cur, q = POOL.byId.get(e.qs[i]);
  if (!q) { ls.del(EXAM_KEY + POOL.id); return renderExam(); }
  const c = el('div', 'qcard');
  const answered = Object.keys(e.ans).length;
  c.appendChild(cardHead(q, `Exam · ${i + 1} of ${e.qs.length} · ${answered} answered`));
  c.querySelector('.dots').remove();
  c.appendChild(el('p', 'qtext', q[1]));
  const f = figure(q); if (f) c.appendChild(f);
  const ans = el('div', 'answers');
  q[2].forEach((a, j) => { const b = el('button', 'ans' + (e.ans[q[0]] === j ? ' sel' : '')); b.type = 'button'; b.setAttribute('aria-pressed', String(e.ans[q[0]] === j)); b.appendChild(el('span', 'ltr', 'ABCD'[j])); b.appendChild(el('span', '', a)); b.addEventListener('click', () => choose(j)); ans.appendChild(b); });
  c.appendChild(ans);
  const grid = el('div', 'examgrid'); grid.setAttribute('aria-label', 'Jump to question');
  e.qs.forEach((id, k) => { const b = el('button', (e.ans[id] != null ? 'done' : '') + (k === i ? ' cur' : ''), String(k + 1)); b.type = 'button'; b.setAttribute('aria-label', `Question ${k + 1}${e.ans[id] != null ? ', answered' : ''}`); b.addEventListener('click', () => go(k)); grid.appendChild(b); });
  c.appendChild(grid);
  const foot = el('div', 'qfoot'); const r = el('div', 'row');
  const prev = el('button', 'btn ghost small', 'Previous'); prev.type = 'button'; prev.disabled = i === 0; prev.addEventListener('click', () => go(i - 1));
  const nxt = el('button', 'btn ghost small', 'Next'); nxt.type = 'button'; nxt.disabled = i === e.qs.length - 1; nxt.addEventListener('click', () => go(i + 1));
  r.appendChild(prev); r.appendChild(nxt);
  const sub = el('button', 'btn small', 'Submit exam'); sub.type = 'button'; let armed = 0;
  sub.addEventListener('click', () => {
    const left = e.qs.length - Object.keys(e.ans).length;
    if (!armed) { armed = setTimeout(() => { armed = 0; sub.textContent = 'Submit exam'; }, 3500); sub.textContent = left ? `${left} unanswered. Tap again to submit` : 'Tap again to submit'; return; }
    clearTimeout(armed); submit();
  });
  const quit = el('button', 'btn ghost small', 'Discard'); quit.type = 'button'; let qarm = 0;
  quit.addEventListener('click', () => { if (!qarm) { qarm = setTimeout(() => { qarm = 0; quit.textContent = 'Discard'; }, 3000); quit.textContent = 'Tap again to discard'; return; } ls.del(EXAM_KEY + POOL.id); UI.mode = 'smart'; saveUI(); startMode('smart'); });
  const r2 = el('div', 'row'); r2.appendChild(quit); r2.appendChild(sub);
  foot.appendChild(r); foot.appendChild(r2); c.appendChild(foot);
  w.appendChild(c);
  function choose(j) { e.ans[q[0]] = j; saveExam(e); if (i < e.qs.length - 1) go(i + 1); else renderExam(); }
  function go(k) { e.cur = Math.max(0, Math.min(e.qs.length - 1, k)); saveExam(e); renderExam(); }
  function submit() {
    let score = 0; const subs = {};
    for (const id of e.qs) { const qq = POOL.byId.get(id); const sk = subOf(POOL, qq); subs[sk] = subs[sk] || [0, 0]; subs[sk][1]++; const a = e.ans[id]; if (a === qq[3]) { score++; subs[sk][0]++; } if (a != null) addEv(S.ev, id, a === qq[3]); }
    e.done = true; e.score = score; saveExam(e);
    S.ex[e.id] = { t: now(), pool: POOL.id, score, total: e.qs.length, pass: POOL.pass, subs };
    save(); queueSync(); renderPool(); renderExam();
  }
  current = { answer: choose, next: () => go(i + 1), prev: () => go(i - 1), mark: () => toggleMark(q[0], c.querySelector('.markbtn')), answered: () => true, exam: true };
}
function renderExamResult(e) {
  const w = $('work'); const c = el('div', 'qcard');
  const pass = e.score >= POOL.pass;
  const r = el('div', 'result ' + (pass ? 'pass' : 'fail'));
  r.appendChild(el('div', 'big', `${e.score}/${e.qs.length}`));
  r.appendChild(el('p', '', pass ? `Pass. You needed ${POOL.pass}.` : `Not a pass yet. You needed ${POOL.pass}, so ${POOL.pass - e.score} more.`));
  c.appendChild(r);
  const grid = el('div', 'examgrid');
  e.qs.forEach((id, k) => { const q = POOL.byId.get(id); const ok = e.ans[id] === q[3]; const b = el('button', ok ? 'r' : 'w', String(k + 1)); b.type = 'button'; b.title = id; b.addEventListener('click', () => { const t = document.getElementById('xr-' + id); if (t) t.scrollIntoView({ block: 'center' }); }); grid.appendChild(b); });
  c.appendChild(grid);
  const missed = e.qs.filter(id => e.ans[id] !== POOL.byId.get(id)[3]);
  if (missed.length) {
    c.appendChild(el('h3', '', `Missed (${missed.length})`));
    missed.forEach(id => {
      const q = POOL.byId.get(id); const d = el('div', 'browse-item'); d.id = 'xr-' + id;
      const top = el('p'); top.appendChild(el('span', 'qid', id + ' ')); top.appendChild(document.createTextNode(q[1])); d.appendChild(top);
      const yours = e.ans[id];
      d.appendChild(el('p', 'fine', `Your answer: ${yours == null ? 'none' : 'ABCD'[yours] + '. ' + q[2][yours]}`));
      const right = el('p'); right.style.color = 'var(--h-mint)'; right.textContent = `Correct: ${'ABCD'[q[3]]}. ${q[2][q[3]]}`; d.appendChild(right);
      c.appendChild(d);
    });
  }
  const row = el('div', 'row'); row.style.marginTop = '12px';
  const again = el('button', 'btn', 'New practice exam'); again.type = 'button'; again.addEventListener('click', () => { newExam(); renderPool(); renderExam(); });
  const rev = el('button', 'btn ghost', 'Review missed'); rev.type = 'button'; rev.addEventListener('click', () => { ls.del(EXAM_KEY + POOL.id); startMode('missed', true); });
  row.appendChild(again); if (missed.length) row.appendChild(rev); c.appendChild(row);
  w.textContent = ''; w.appendChild(c);
}

/* ---------- browse ---------- */
function renderBrowse() {
  current = null;
  const w = $('work'); w.textContent = '';
  const c = el('div', 'qcard');
  const s = el('input', 'search'); s.type = 'search'; s.placeholder = 'Search question text, answers, or ID'; s.setAttribute('aria-label', 'Search the pool');
  const info = el('p', 'fine'); const list = el('div');
  c.appendChild(s); c.appendChild(info); c.appendChild(list); w.appendChild(c);
  function draw() {
    const t = s.value.toLowerCase().trim();
    const found = candidates().filter(q => !t || (q[0] + ' ' + q[1] + ' ' + q[2].join(' ')).toLowerCase().includes(t));
    info.textContent = `${found.length} question${found.length === 1 ? '' : 's'}${UI.sub ? ' in ' + UI.sub : ''}. Showing up to 60.`;
    list.textContent = '';
    found.slice(0, 60).forEach(q => {
      const d = el('div', 'browse-item'); const p = el('p'); p.appendChild(el('span', 'qid', q[0] + ' ')); p.appendChild(dots(stat(S.ev, q[0]).hist)); p.appendChild(document.createTextNode(' ' + q[1])); d.appendChild(p);
      if (q[5]) d.appendChild(el('p', 'fine', 'Uses figure ' + q[5].replace('.png', '').toUpperCase()));
      const ol = el('ol'); q[2].forEach((a, i) => ol.appendChild(el('li', i === q[3] ? 'c' : '', a))); d.appendChild(ol); list.appendChild(d);
    });
  }
  s.addEventListener('input', draw); draw();
}

/* ---------- generator ---------- */
function genTopics() { const all = RadioGen.templates.map(t => t.id); const sel = (UI.genTopics || []).filter(id => all.includes(id)); return sel.length ? sel : all; }
function renderGen() {
  const box = $('gentopics'); box.textContent = '';
  const sel = genTopics();
  RadioGen.templates.forEach(t => { const l = el('label'); const c = el('input'); c.type = 'checkbox'; c.id = 'gt-' + t.id; c.checked = sel.includes(t.id); c.addEventListener('change', () => { UI.genTopics = RadioGen.templates.filter(x => $('gt-' + x.id).checked).map(x => x.id); saveUI(); }); l.appendChild(c); l.appendChild(document.createTextNode(t.label)); box.appendChild(l); });
  renderGenStats(); genNext();
}
function renderGenStats() {
  let n = 0, ok = 0; const rows = $('genrows'); rows.textContent = '';
  const ts = RadioGen.templates.map(t => ({ t, s: stat(S.gen, t.id) }));
  ts.sort((a, b) => (a.s.n ? a.s.p : 2) - (b.s.n ? b.s.p : 2) || a.t.label.localeCompare(b.t.label));
  ts.forEach(({ t, s }) => {
    n += s.n; parseEv(S.gen[t.id]).forEach(e => { if (e.ok) ok++; });
    const tr = el('tr'); tr.appendChild(el('td', 'nm', t.label));
    const td = el('td'); const m = el('div', 'mini apt' + (s.n ? (s.p < 0.6 ? ' lo' : s.p < 0.8 ? ' mid' : '') : '')); const i = el('i'); i.style.width = (s.n ? Math.round(s.p * 100) : 0) + '%'; m.appendChild(i); td.appendChild(m); td.appendChild(el('div', 'pct', s.n ? Math.round(s.p * 100) + '% · ' + s.n + ' tried' : 'not tried')); tr.appendChild(td);
    const d = el('td'); d.appendChild(dots(s.hist)); tr.appendChild(d); rows.appendChild(tr);
  });
  const st = $('genstats'); st.textContent = '';
  const tried = RadioGen.templates.filter(t => S.gen[t.id]).length;
  [['Topics tried', `${tried}/${RadioGen.templates.length}`], ['Problems kept', String(n)], ['Accuracy', n ? Math.round(100 * ok / n) + '%' : '–']].forEach(([k, v]) => { const d = el('div', 'stat'); d.appendChild(el('div', 'k', k)); d.appendChild(el('div', 'v', v)); st.appendChild(d); });
}
function genNext() {
  const p = RadioGen.generate(genTopics());
  const w = $('genwork'); w.textContent = '';
  const c = el('div', 'qcard');
  const h = el('div', 'qhead'); const l = el('div', 'left'); l.appendChild(el('span', 'qid', p.label)); l.appendChild(el('span', 'ctx', 'Generated')); l.appendChild(dots(stat(S.gen, p.topic).hist)); h.appendChild(l); c.appendChild(h);
  c.appendChild(el('p', 'qtext', p.q));
  const ans = el('div', 'answers'); const btns = [];
  p.opts.forEach((a, i) => { const b = el('button', 'ans'); b.type = 'button'; b.appendChild(el('span', 'ltr', 'ABCD'[i])); b.appendChild(el('span', '', a)); b.addEventListener('click', () => answer(i)); ans.appendChild(b); btns.push(b); });
  c.appendChild(ans);
  const fb = el('div', 'fb'); fb.hidden = true; c.appendChild(fb);
  const foot = el('div', 'qfoot'); const keys = el('span', 'keys'); keys.innerHTML = '<kbd>A</kbd>–<kbd>D</kbd> answer · <kbd>Enter</kbd> next';
  const next = el('button', 'btn', 'New problem'); next.type = 'button'; next.addEventListener('click', genNext);
  foot.appendChild(keys); foot.appendChild(next); c.appendChild(foot); w.appendChild(c);
  let done = false;
  function answer(i) {
    if (done) return; done = true; const ok = i === p.correct;
    addEv(S.gen, p.topic, ok); save(); queueSync();
    btns.forEach((b, j) => { b.disabled = true; if (j === p.correct) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); });
    fb.hidden = false; fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.textContent = '';
    fb.appendChild(el('span', 'v', ok ? 'Correct.' : `Not quite. The answer is ${'ABCD'[p.correct]}, ${p.opts[p.correct]}.`));
    const ol = el('ol'); p.work.forEach(s => ol.appendChild(el('li', '', s))); fb.appendChild(ol); if (window.HubTips) window.HubTips.tag(fb);
    next.focus({ preventScroll: true }); renderGenStats();
  }
  current = { answer, next: () => { if (done) genNext(); }, answered: () => done };
}
$('gen-all').addEventListener('click', () => { UI.genTopics = []; saveUI(); renderGen(); });
$('gen-weak').addEventListener('click', () => {
  const ranked = RadioGen.templates.map(t => ({ id: t.id, s: stat(S.gen, t.id) })).sort((a, b) => (a.s.n ? a.s.p : -1) - (b.s.n ? b.s.p : -1));
  UI.genTopics = ranked.slice(0, 3).map(r => r.id); saveUI(); renderGen();
});

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  if (!current || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  const k = e.key.toLowerCase(); const idx = 'abcd'.indexOf(k) >= 0 ? 'abcd'.indexOf(k) : '1234'.indexOf(k);
  if (idx >= 0 && k.length === 1) { e.preventDefault(); current.answer(idx); return; }
  if (k === 'enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); current.next(); return; }
  if (k === 'arrowright' && current.exam) { e.preventDefault(); current.next(); return; }
  if (k === 'arrowleft' && current.exam) { e.preventDefault(); current.prev(); return; }
  if (k === 'm' && current.mark) { e.preventDefault(); current.mark(); }
});

/* ---------- Gist sync ---------- */
const token = () => ls.get(TOKEN_KEY) || '';
let syncTimer = 0, syncing = false;
function pill(state, text) { const p = $('syncpill'); p.className = 'syncstate ' + state; p.querySelector('span').textContent = text; }
function msg(t) { $('sync-msg').textContent = t; }
function ago(t) { const s = now() - t; if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; return new Date(t * 1000).toLocaleDateString(); }
function showSyncState() { if (!token()) return pill('', 'Local only'); const at = +ls.get(SYNC_AT) || 0; pill('ok', at ? 'Synced ' + ago(at) : 'Sync ready'); }
async function gh(path, opt) {
  opt = opt || {};
  const r = await fetch('https://api.github.com' + path, Object.assign({}, opt, { headers: Object.assign({ Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token(), 'X-GitHub-Api-Version': '2022-11-28' }, opt.body ? { 'Content-Type': 'application/json' } : {}) }));
  if (!r.ok) { const err = new Error('GitHub answered ' + r.status); err.status = r.status; throw err; }
  return r.status === 204 ? null : r.json();
}
async function findGist() {
  const cached = ls.get(GIST_KEY);
  if (cached) { try { const g = await gh('/gists/' + cached); if (g.files && g.files[FILE]) return g; } catch (e) { if (e.status !== 404) throw e; } ls.del(GIST_KEY); }
  for (let page = 1; page <= 5; page++) {
    const list = await gh('/gists?per_page=100&page=' + page);
    const hit = list.find(g => g.files && g.files[FILE]);
    if (hit) { ls.set(GIST_KEY, hit.id); return gh('/gists/' + hit.id); }
    if (list.length < 100) break;
  }
  const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Radio Hub study progress', public: false, files: { [FILE]: { content: canon(S) } } }) });
  ls.set(GIST_KEY, g.id); return g;
}
async function readFile(g) {
  const f = g.files[FILE]; let text = f.content;
  if (f.truncated && f.raw_url) { const r = await fetch(f.raw_url); text = await r.text(); }
  try { return { text, data: JSON.parse(text) }; } catch (e) { return { text, data: null }; }
}
async function sync(manual) {
  if (!token() || syncing) return;
  if (!navigator.onLine) { pill('err', 'Offline, will sync'); return; }
  syncing = true; pill('busy', 'Syncing…'); if (manual) msg('');
  try {
    const g = await findGist();
    const remote = await readFile(g);
    S = merge(S, remote.data && remote.data.v === 1 ? remote.data : blank());
    save();
    const out = canon(S);
    if (out !== remote.text) await gh('/gists/' + g.id, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: out } } }) });
    ls.set(SYNC_AT, String(now()));
    showSyncState(); if (manual) msg('Synced. Progress from all your devices is merged.');
    refreshView();
  } catch (e) {
    const t = e.status === 401 ? 'Token rejected. Make a new one with the gist scope.' : e.status === 403 ? 'GitHub refused the request. The token may lack the gist scope, or the rate limit was hit.' : e.status ? e.message + '.' : 'Could not reach GitHub. Your progress is safe on this device.';
    pill('err', 'Sync problem'); msg(t);
  } finally { syncing = false; }
}
function queueSync() { if (!token()) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(false), 20000); }
function refreshView() { if (UI.pool === 'gen') renderGenStats(); else if (POOL) renderPool(); }
$('sync-connect').addEventListener('click', () => { const v = $('gist-token').value.trim(); if (!v) { msg('Paste a token first.'); return; } if (!/^(ghp_|github_pat_|gho_)/.test(v)) { msg('That does not look like a GitHub token.'); return; } ls.set(TOKEN_KEY, v); $('gist-token').value = ''; sync(true); });
$('sync-now').addEventListener('click', () => token() ? sync(true) : msg('Connect a token first.'));
$('sync-forget').addEventListener('click', () => { ls.del(TOKEN_KEY); ls.del(GIST_KEY); ls.del(SYNC_AT); showSyncState(); msg('This device is disconnected. Your local progress and the gist are both kept.'); });
$('syncpill').addEventListener('click', () => $('sync').scrollIntoView({ block: 'start' }));
window.addEventListener('online', () => sync(false));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && syncTimer) { clearTimeout(syncTimer); syncTimer = 0; sync(false); } });

/* ---------- export, import, reset ---------- */
$('exp').addEventListener('click', () => {
  const blob = new Blob([canon(S)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'radio-hub-study-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
});
$('imp').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!d || d.v !== 1) throw new Error('not a Radio Hub progress file'); S = merge(S, d); save(); queueSync(); refreshView(); msg('Imported and merged ' + f.name + '.'); }
  catch (err) { msg('Import failed: ' + err.message + '.'); } finally { e.target.value = ''; }
});
let resetArm = 0;
$('reset').addEventListener('click', () => {
  const b = $('reset');
  if (!resetArm) { resetArm = setTimeout(() => { resetArm = 0; b.textContent = 'Reset all progress'; }, 3500); b.textContent = 'Tap again to erase everything'; return; }
  clearTimeout(resetArm); resetArm = 0; b.textContent = 'Reset all progress';
  S = Object.assign(blank(), { rs: now() }); save();
  Object.keys(localStorage).filter(k => k.startsWith(EXAM_KEY)).forEach(k => ls.del(k));
  if (token()) sync(true); else msg('Progress reset.');
  refreshView(); if (POOL && UI.pool !== 'gen') startMode('smart');
});

/* ---------- boot ---------- */
(async function boot() {
  try { const r = await fetch('data/pools/index.json'); INDEX = await r.json(); } catch (e) { INDEX = [{ id: 'tech', name: 'Technician', element: 'Element 2', years: '2026-2030' }, { id: 'general', name: 'General', element: 'Element 3', years: '2023-2027' }, { id: 'extra', name: 'Extra', element: 'Element 4', years: '2024-2028' }]; }
  const h = (location.hash || '').slice(1);
  const ids = INDEX.map(p => p.id).concat('gen');
  if (ids.includes(h)) UI.pool = h; else if (!ids.includes(UI.pool)) UI.pool = 'general';
  showSyncState();
  await openPool(UI.pool);
  if (token()) sync(false);
})();
})();
