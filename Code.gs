/**
 * @OnlyCurrentDoc  — limits this script's permissions to the one Sheet it is attached to.
 */

/**
 * UX Studio — Google Apps Script backend (card sorts, tree tests, surveys, image tests)
 * --------------------------------------------------------------------------
 * Stores studies and participant results in the Google Sheet this script is
 * attached to. Paste this whole file into Extensions → Apps Script, run
 * `setup` once, then deploy as a Web app (Execute as: Me, Who has access: Anyone).
 *
 * Sheets created by setup():
 *   Studies  — one row per study   (id | status | title | updated | json…)
 *   Results  — one row per response (id | studyId | submitted | json…)
 *
 * The JSON columns hold the real data. Long JSON is split across several cells
 * (a cell holds at most 50 000 characters). Don't edit those cells by hand.
 *
 * Public actions (no key):  ping, study, submit
 * Admin actions (key):      login, listStudies, getStudy, saveStudy,
 *                           deleteStudy, results, deleteResult, importResults,
 *                           saveResult (moderated usability sessions)
 *
 * Security model
 *   - Participants can only read an open study (without your analysis notes or
 *     the correct answers) and add one response to it. Nothing they send can
 *     change a study, read other responses or touch anything else in your Drive.
 *   - Every response is rebuilt field by field from what the study allows;
 *     unknown fields are dropped, sizes are capped, and text that a spreadsheet
 *     could read as a formula is neutralised.
 *   - Admin actions need your key, only over POST (never in a URL).
 *   - Submissions are rate-limited per study so a script can't flood the sheet.
 */

var VERSION = '2.5.0';
var SHEET_STUDIES = 'Studies';
var SHEET_RESULTS = 'Results';
var CHUNK = 45000;            // characters per JSON cell
var JSON_COL = { Studies: 5, Results: 4 }; // first JSON column (1-based)
var MAX_BODY = 400000;        // reject oversized requests (admin saves can be large)
var MAX_SUBMIT = 150000;      // a participant response is far smaller than this
var RATE_PER_MIN = 60;        // submissions accepted per study per minute (reads aren't limited: they can't fill the sheet)

/* ---------- One-time setup (run from the editor) ---------- */

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(ss, SHEET_STUDIES, ['id', 'status', 'title', 'updated', 'json']);
  ensureSheet_(ss, SHEET_RESULTS, ['id', 'studyId', 'submitted', 'json']);
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('ADMIN_KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '');
    props.setProperty('ADMIN_KEY', key);
  }
  Logger.log('Setup complete. Your admin key is:  ' + key);
  Logger.log('Keep it private. It is what lets you sign in to the admin side of the app.');
}

/** Run this if you ever need to see your key again. */
function showAdminKey() {
  Logger.log('Admin key: ' + PropertiesService.getScriptProperties().getProperty('ADMIN_KEY'));
}

/** Run this to replace your key (e.g. if it leaked). Sign in again afterwards. */
function resetAdminKey() {
  var key = Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('ADMIN_KEY', key);
  Logger.log('New admin key: ' + key);
}

/* ---------- HTTP entry points ---------- */

function doGet(e) {
  // GET is only a health check: keys must never travel in a URL (they end up in logs and history)
  return out_({ ok: true, app: 'ux-studio', version: VERSION });
}

function doPost(e) {
  var body = (e && e.postData && e.postData.contents) || '';
  if (body.length > MAX_BODY) return out_({ ok: false, error: 'Request too large' });
  var p;
  try { p = JSON.parse(body); } catch (err) { return out_({ ok: false, error: 'Invalid JSON' }); }
  if (!p || typeof p !== 'object' || Array.isArray(p)) return out_({ ok: false, error: 'Invalid request' });
  if (p.action === 'submit' && body.length > MAX_SUBMIT) return out_({ ok: false, error: 'Request too large' });
  return handle_(p);
}

function handle_(p) {
  try {
    switch (p.action) {
      case 'ping':   return out_({ ok: true, app: 'ux-studio', version: VERSION });
      case 'study':  return out_(getPublicStudy_(p));
      case 'submit':
        if (!rateOk_('s' + String(p.studyId).slice(0, 40), RATE_PER_MIN)) return out_({ ok: false, error: 'busy' });
        return out_(submit_(p));
    }
    requireAdmin_(p.key);
    switch (p.action) {
      case 'login':         return out_({ ok: true, version: VERSION });
      case 'listStudies':   return out_(listStudies_());
      case 'getStudy':      return out_(getStudyAdmin_(p.id));
      case 'saveStudy':     return out_(saveStudy_(p.study));
      case 'deleteStudy':   return out_(deleteStudy_(p.id));
      case 'results':       return out_(getResults_(p.id));
      case 'deleteResult':  return out_(deleteResult_(p.id));
      case 'importResults': return out_(importResults_(p.studyId, p.results));
      case 'saveResult':    return out_(saveResult_(p.studyId, p.result));
    }
    return out_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    var msg = String((err && err.message) || err);
    // only our own short messages go back; internal details stay on the server
    return out_({ ok: false, error: /^(Unauthorized|No study|No result)$/.test(msg) ? msg : 'Server error' });
  }
}

/** Fixed-window counter in the script cache. If the cache is unavailable, requests go through. */
function rateOk_(bucket, limit) {
  try {
    var cache = CacheService.getScriptCache();
    var k = 'rl_' + bucket + '_' + Math.floor(Date.now() / 60000);
    var n = Number(cache.get(k) || 0) + 1;
    cache.put(k, String(n), 120);
    return n <= limit;
  } catch (e) { return true; }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function isAdmin_(key) {
  var real = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!real || typeof key !== 'string' || key.length !== real.length) return false;
  var diff = 0;   // compare every character, so response time says nothing about how much matched
  for (var i = 0; i < real.length; i++) diff |= real.charCodeAt(i) ^ key.charCodeAt(i);
  return diff === 0;
}

function requireAdmin_(key) {
  if (!isAdmin_(key)) throw new Error('Unauthorized');
}

/* ---------- Studies ---------- */

function getPublicStudy_(p) {
  var row = findRow_(SHEET_STUDIES, p.id);
  if (!row) return { ok: false, error: 'not_found' };
  var study = row.data;
  var admin = isAdmin_(p.key);
  var viaSession = !admin && sessionOk_(study, p.session);   // questionnaire link from a moderated session
  if (!admin && !viaSession && study.status !== 'open') {
    return { ok: false, error: study.status === 'closed' ? 'closed' : 'not_open' };
  }
  if (!admin && !viaSession && study.settings && study.settings.maxResponses > 0) {
    if (countResults_(study.id) >= study.settings.maxResponses) return { ok: false, error: 'full' };
  }
  var pub = JSON.parse(JSON.stringify(study));
  delete pub.analysis;               // admin-only notes never go to participants
  if (!admin) {                      // nor do the answers participants are being tested on
    (pub.tasks || []).forEach(function (t) { if (t) { delete t.correct; delete t.areas; delete t.accept; delete t.notes; delete t.group; } });
    delete pub.tags;
  }
  return { ok: true, study: pub };
}

function listStudies_() {
  var counts = {};
  readAll_(SHEET_RESULTS, false).forEach(function (r) { counts[r.meta[1]] = (counts[r.meta[1]] || 0) + 1; });
  var studies = readAll_(SHEET_STUDIES, true).map(function (r) {
    var s = r.data;
    var tool = s.tool || 'cardsort';
    var items = tool === 'treetest' || tool === 'firstclick' || tool === 'usability' || tool === 'toptasks' ? (s.tasks || []).length
      : tool === 'survey' || tool === 'fivesec' ? (s.items || []).filter(function (i) { return i.type !== 'pagebreak' && i.type !== 'info'; }).length
      : tool === 'preference' ? (s.options || []).length
      : (s.cards || []).length;
    return {
      id: s.id, status: s.status, tool: tool, type: s.type, title: s.title, langs: s.langs,
      cards: items, items: items, created: s.created, updated: s.updated,
      responses: counts[s.id] || 0
    };
  });
  studies.sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)); });
  return { ok: true, studies: studies };
}

function getStudyAdmin_(id) {
  var row = findRow_(SHEET_STUDIES, id);
  if (!row) return { ok: false, error: 'not_found' };
  return { ok: true, study: row.data, responses: countResults_(id) };
}

function saveStudy_(study) {
  if (!study || typeof study !== 'object') throw new Error('No study');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var now = new Date().toISOString();
    if (!study.id) { study.id = newId_('s'); study.created = now; }
    study.updated = now;
    var title = (study.title && (study.title.en || study.title.fr)) || '(untitled)';
    var meta = [study.id, study.status || 'draft', title, now];
    var row = findRow_(SHEET_STUDIES, study.id);
    writeRow_(SHEET_STUDIES, row ? row.index : null, meta, study);
    return { ok: true, study: study };
  } finally { lock.releaseLock(); }
}

function deleteStudy_(id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var row = findRow_(SHEET_STUDIES, id);
    if (row) sheet_(SHEET_STUDIES).deleteRow(row.index);
    // delete its results, bottom-up so row numbers stay valid
    var sh = sheet_(SHEET_RESULTS);
    var vals = sh.getDataRange().getValues();
    for (var i = vals.length - 1; i >= 1; i--) {
      if (String(vals[i][1]) === String(id)) sh.deleteRow(i + 1);
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- Results ---------- */

function submit_(p) {
  if (typeof p.studyId !== 'string') return { ok: false, error: 'not_found' };
  var srow = findRow_(SHEET_STUDIES, p.studyId);
  if (!srow) return { ok: false, error: 'not_found' };
  var study = srow.data;
  var result = cleanResult_(study, p.result, false);
  var viaSession = result.mode === 'q';           // a moderated participant's questionnaire
  if (viaSession && !sessionOk_(study, result.link)) return { ok: false, error: 'not_found' };
  if (!viaSession && study.status !== 'open') return { ok: false, error: 'closed' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (!viaSession && study.settings && study.settings.maxResponses > 0 &&
        countResults_(study.id) >= study.settings.maxResponses) {
      return { ok: false, error: 'full' };
    }
    // idempotent: a retried submission with the same client id is stored once
    if (result.clientId) {
      var dup = readAll_(SHEET_RESULTS, true).some(function (r) {
        return r.meta[1] === study.id && r.data && r.data.clientId === result.clientId;
      });
      if (dup) return { ok: true, duplicate: true };
    }
    result.id = newId_('r');
    result.submitted = new Date().toISOString();
    writeRow_(SHEET_RESULTS, null, [result.id, study.id, result.submitted], result);
    return { ok: true, id: result.id };
  } finally { lock.releaseLock(); }
}

function importResults_(studyId, results) {
  var srow = findRow_(SHEET_STUDIES, studyId);
  if (!srow) return { ok: false, error: 'not_found' };
  var added = 0;
  (Array.isArray(results) ? results : []).forEach(function (r) {
    var res = cleanResult_(srow.data, r, true);
    res.id = newId_('r');
    res.submitted = date_(r && r.submitted) || new Date().toISOString();
    res.imported = true;
    writeRow_(SHEET_RESULTS, null, [res.id, studyId, res.submitted], res);
    added++;
  });
  return { ok: true, added: added };
}

/** Admin only: create or update one response, used for moderated sessions (saved while you take notes). */
function saveResult_(studyId, result) {
  if (typeof studyId !== 'string') return { ok: false, error: 'not_found' };
  var srow = findRow_(SHEET_STUDIES, studyId);
  if (!srow) return { ok: false, error: 'not_found' };
  var res = cleanResult_(srow.data, result, true);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var id = result && typeof result.id === 'string' ? result.id.slice(0, 40) : '';
    var row = id ? findRow_(SHEET_RESULTS, id) : null;
    if (row && row.meta[1] === studyId) {
      res.id = id; res.submitted = (row.data && row.data.submitted) || new Date().toISOString();
      writeRow_(SHEET_RESULTS, row.index, [res.id, studyId, res.submitted], res);
    } else {
      res.id = newId_('r'); res.submitted = new Date().toISOString();
      writeRow_(SHEET_RESULTS, null, [res.id, studyId, res.submitted], res);
    }
    return { ok: true, id: res.id, submitted: res.submitted };
  } finally { lock.releaseLock(); }
}

/** True when id names a moderated session of this study (its questionnaire link). */
function sessionOk_(study, id) {
  if (typeof id !== 'string' || !id || (study.tool || '') !== 'usability') return false;
  var row = findRow_(SHEET_RESULTS, id.slice(0, 40));
  return !!(row && row.meta[1] === study.id && row.data && row.data.mode === 'mod');
}

function getResults_(studyId) {
  var list = readAll_(SHEET_RESULTS, true)
    .filter(function (r) { return r.meta[1] === String(studyId); })
    .map(function (r) { return r.data; });
  return { ok: true, results: list };
}

function deleteResult_(id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var row = findRow_(SHEET_RESULTS, id);
    if (row) sheet_(SHEET_RESULTS).deleteRow(row.index);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function countResults_(studyId) {
  return readAll_(SHEET_RESULTS, false).filter(function (r) { return r.meta[1] === String(studyId); }).length;
}

/* ---------- Response cleaning ----------
 * A participant's browser is not trusted: anyone can post anything to this URL.
 * So a response is rebuilt from scratch, keeping only fields the study defines,
 * with the type and size each one should have. Unknown keys are dropped.
 */

/** A lookup table with no inherited keys ("constructor", "__proto__"… are never "found"). */
function ids_(list) {
  var o = Object.create(null);
  (Array.isArray(list) ? list : []).forEach(function (x) { if (x && x.id != null) o[String(x.id)] = true; });
  return o;
}
function str_(v, n) { return typeof v === 'string' ? v.slice(0, n) : (typeof v === 'number' && isFinite(v)) || typeof v === 'boolean' ? String(v) : ''; }
function num_(v, lo, hi) {
  var x = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
  return isFinite(x) ? Math.min(hi, Math.max(lo, x)) : null;
}
function date_(v) { return typeof v === 'string' && v.length <= 40 && !isNaN(Date.parse(v)) ? v : ''; }
function int_(v, lo, hi) { var x = num_(v, lo, hi); return x == null ? null : Math.round(x); }
function isObj_(v) { return v != null && typeof v === 'object' && !Array.isArray(v); }
function has_(o, k) { return isObj_(o) && Object.prototype.hasOwnProperty.call(o, k); }
function idList_(v, allowed, max) {
  var seen = Object.create(null);
  return (Array.isArray(v) ? v : []).slice(0, 5000).filter(function (x) {   // keep known ids first, then cap
    if (typeof x !== 'string' || !allowed[x] || seen[x]) return false;
    seen[x] = true; return true;
  }).slice(0, max);
}

function cleanResult_(study, r, admin) {
  if (!isObj_(r)) throw new Error('No result');
  var base = {
    clientId: str_(r.clientId, 60),
    pid: str_(r.pid, 120),
    lang: r.lang === 'fr' ? 'fr' : 'en',
    startedAt: date_(r.startedAt),
    durationSec: int_(r.durationSec, 0, 1e7) || 0,
    moves: int_(r.moves, 0, 1e7) || 0,
    device: r.device === 'mobile' ? 'mobile' : 'desktop',
    answers: cleanAnswers_(study, isObj_(r.answers) ? r.answers : {}),
    comment: str_(r.comment, 5000)
  };
  var tool = study.tool || 'cardsort';
  if (tool === 'treetest') return cleanTree_(study, r, base);
  if (tool === 'cardsort') return cleanCardSort_(study, r, base);
  if (tool === 'usability') return cleanUsability_(study, r, base, admin);
  return base;                                   // survey and image tests: everything is in answers
}

/** Answers to the study's own questions only, each with the shape its type allows. */
function cleanAnswers_(study, a) {
  var o = {}, tool = study.tool || 'cardsort';
  (Array.isArray(study.questions) ? study.questions : []).forEach(function (q) {
    if (!q || q.id == null || !has_(a, q.id)) return;
    var v = a[q.id];
    if (q.type === 'choice') { var i = int_(v, 0, 10000); o[q.id] = i != null && i < (q.options || []).length ? String(i) : ''; }
    else o[q.id] = str_(v, 5000);
  });
  (Array.isArray(study.items) ? study.items : []).forEach(function (it) {
    if (!it || it.id == null) return;
    var id = String(it.id), v = a[id];
    if (has_(a, id + ':other')) o[id + ':other'] = str_(a[id + ':other'], 1000);
    if (!has_(a, id) || v == null) return;
    var opts = ids_(it.options); opts.__other = true;
    switch (it.type) {
      case 'single': if (typeof v === 'string' && opts[v]) o[id] = v; break;
      case 'multi': o[id] = idList_(v, opts, 200); break;
      case 'likert': o[id] = v === 'na' ? 'na' : int_(v, 1, 11); break;
      case 'scale': case 'nps': o[id] = int_(v, 0, 10); break;
      case 'matrix':
        if (isObj_(v)) { var m = {}; (it.rows || []).forEach(function (rw) { if (rw && has_(v, rw.id)) m[rw.id] = v[rw.id] === 'na' ? 'na' : int_(v[rw.id], 1, 11); }); o[id] = m; }
        break;
      case 'sus': if (Array.isArray(v)) { var s = []; for (var k = 0; k < 10; k++) s.push(int_(v[k], 1, 5)); o[id] = s; } break;
      case 'number': o[id] = num_(v, -1e12, 1e12); break;
      case 'text': o[id] = str_(v, 5000); break;
    }
  });
  if (tool === 'firstclick') {
    var tasks = ids_(study.tasks), done = Object.create(null);
    o.__fc = (Array.isArray(a.__fc) ? a.__fc : []).slice(0, 500).filter(function (c) {
      if (!isObj_(c) || typeof c.t !== 'string' || !tasks[c.t] || done[c.t]) return false;
      done[c.t] = true; return true;
    }).map(function (c) {
      var skip = c.skip === true;
      return { t: c.t, x: skip ? null : num_(c.x, 0, 100), y: skip ? null : num_(c.y, 0, 100), ms: int_(c.ms, 0, 1e9) || 0,
        l: c.l === 'fr' ? 'fr' : 'en', skip: skip, conf: int_(c.conf, 1, 7) };
    }).filter(function (c) { return c.skip || (c.x != null && c.y != null); });
  }
  if (tool === 'fivesec') o.__viewMs = int_(a.__viewMs, 0, 1e9) || 0;
  if (tool === 'toptasks') {
    o.__tt = idList_(a.__tt, ids_(study.tasks), Math.min(10, Math.max(1, +(study.settings || {}).maxPicks || 5)));
    if (a.__ttRanked === true) o.__ttRanked = true;
    if (has_(a, '__ttOther')) o.__ttOther = str_(a.__ttOther, 2000);
  }
  if (tool === 'usability' && Array.isArray(a.__sus)) { var su = []; for (var j = 0; j < 10; j++) su.push(int_(a.__sus[j], 1, 5)); o.__sus = su; }
  if (tool === 'preference') {
    var opt = ids_(study.options);
    o.__pick = typeof a.__pick === 'string' && opt[a.__pick] ? a.__pick : null;
    o.__why = str_(a.__why, 5000);
    o.__order = idList_(a.__order, opt, 10);
  }
  return o;
}

function cleanCardSort_(study, r, base) {
  var cardIds = ids_(study.cards), catIds = ids_(study.categories), seen = Object.create(null);
  function cards(list) {
    return idList_(list, cardIds, 1000).filter(function (id) { if (seen[id]) return false; seen[id] = true; return true; });
  }
  base.groups = (Array.isArray(r.groups) ? r.groups : []).slice(0, 500).filter(isObj_).map(function (g) {
    return {
      name: str_(g.name, 200),
      catId: typeof g.catId === 'string' && catIds[g.catId] ? g.catId : null,
      cards: cards(g.cards)
    };
  }).filter(function (g) { return g.cards.length; });
  base.notSure = cards(r.notSure);
  base.unsorted = cards(r.unsorted);
  return base;
}

/* Usability test. Three kinds of rows:
 *   unmod: a participant did the tasks on their own (public link)
 *   mod:   your notes from a moderated session (admin key only)
 *   q:     the questionnaire a moderated participant filled in, linked to their session */
var UT_OUT = { success: 1, help: 1, fail: 1, skip: 1 }, UT_DONE = { done: 1, gaveup: 1, skip: 1 }, UT_KIND = { obs: 1, issue: 1, quote: 1, pos: 1 };
function cleanUsability_(study, r, base, admin) {
  var mode = admin && r.mode === 'mod' ? 'mod' : r.mode === 'q' ? 'q' : 'unmod';
  base.mode = mode;
  if (mode === 'q') { base.link = str_(r.link, 40); return base; }
  var taskIds = ids_(study.tasks), done = Object.create(null), byId = Object.create(null);
  (study.tasks || []).forEach(function (t) { if (t && t.id != null) byId[String(t.id)] = t; });
  base.tasks = (Array.isArray(r.tasks) ? r.tasks : []).slice(0, 200).filter(function (t) {
    if (!isObj_(t) || typeof t.taskId !== 'string' || !taskIds[t.taskId] || done[t.taskId]) return false;
    done[t.taskId] = true; return true;
  }).map(function (t) {
    var task = byId[t.taskId], opts = ids_(task.options);
    var o = { taskId: t.taskId, timeMs: int_(t.timeMs, 0, 1e9) || 0, seq: int_(t.seq, 1, 7), comment: str_(t.comment, 3000) };
    if (mode === 'mod') {
      o.outcome = UT_OUT[t.outcome] ? t.outcome : null;
      o.startS = num_(t.startS, 0, 1e6); o.endS = num_(t.endS, 0, 1e6);
    } else {
      o.done = UT_DONE[t.done] ? t.done : null;
      o.answer = task.answerType === 'text' ? str_(t.answer, 1000) : (typeof t.answer === 'string' && opts[t.answer] ? t.answer : null);
    }
    return o;
  });
  if (mode === 'mod') {
    base.label = str_(r.label, 60);
    base.sessionS = num_(r.sessionS, 0, 1e6) || 0;
    base.notes = (Array.isArray(r.notes) ? r.notes : []).slice(0, 2000).filter(isObj_).map(function (n) {
      return { id: str_(n.id, 20), t: num_(n.t, 0, 1e6) || 0, taskId: typeof n.taskId === 'string' && taskIds[n.taskId] ? n.taskId : null,
        kind: UT_KIND[n.kind] ? n.kind : 'obs', text: str_(n.text, 2000), tag: str_(n.tag, 40) };
    }).filter(function (n) { return n.id && n.text; });
  }
  return base;
}

function cleanTree_(study, r, base) {
  var nodes = Object.create(null);
  (function walk(list) { (Array.isArray(list) ? list : []).forEach(function (n) { if (n && n.id != null) { nodes[String(n.id)] = true; walk(n.children); } }); })(study.tree);
  var taskIds = ids_(study.tasks), done = Object.create(null);
  base.tasks = (Array.isArray(r.tasks) ? r.tasks : []).slice(0, 500).filter(function (t) {
    if (!isObj_(t) || typeof t.taskId !== 'string' || !taskIds[t.taskId] || done[t.taskId]) return false;
    done[t.taskId] = true; return true;
  }).map(function (t) {
    var chosen = typeof t.chosen === 'string' && nodes[t.chosen] ? t.chosen : null;
    return {
      taskId: t.taskId,
      path: (Array.isArray(t.path) ? t.path : []).slice(0, 300).filter(function (id) { return typeof id === 'string' && nodes[id]; }),
      chosen: chosen,
      skipped: t.skipped === true,
      none: t.none === true && !chosen,
      suggestion: str_(t.suggestion, 1000),
      timeMs: int_(t.timeMs, 0, 1e9) || 0,
      confidence: int_(t.confidence, 1, 7)
    };
  });
  return base;
}

/* ---------- Sheet helpers ---------- */

function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ensureSheet_(ss, name, name === SHEET_STUDIES
      ? ['id', 'status', 'title', 'updated', 'json'] : ['id', 'studyId', 'submitted', 'json']);
  }
  return sh;
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

/** Read all rows. withData=true parses the JSON columns. */
function readAll_(name, withData) {
  var sh = sheet_(name);
  var vals = sh.getDataRange().getValues();
  var start = JSON_COL[name] - 1;
  var out = [];
  for (var i = 1; i < vals.length; i++) {
    var row = vals[i];
    if (!row[0]) continue;
    var meta = row.slice(0, start).map(String);
    var item = { index: i + 1, meta: meta };
    if (withData) {
      try { item.data = parseChunks_(row.slice(start)); } catch (e) { continue; }
    }
    out.push(item);
  }
  return out;
}

function findRow_(name, id) {
  if (!id) return null;
  var rows = readAll_(name, true);
  for (var i = 0; i < rows.length; i++) if (rows[i].meta[0] === String(id)) return rows[i];
  return null;
}

function writeRow_(name, rowIndex, meta, obj) {
  var sh = sheet_(name);
  var json = JSON.stringify(obj);
  var chunks = [];
  for (var i = 0; i < json.length; i += CHUNK) chunks.push('~' + json.slice(i, i + CHUNK)); // "~" keeps Sheets from reading text as a formula or number
  meta = meta.map(function (v) { v = String(v).slice(0, 500); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; });
  var values = meta.concat(chunks);
  var r = rowIndex || sh.getLastRow() + 1;
  var width = Math.max(sh.getLastColumn(), values.length);
  var row = [];
  for (var c = 0; c < width; c++) row.push(c < values.length ? values[c] : '');
  var range = sh.getRange(r, 1, 1, width);
  range.setNumberFormat('@');
  range.setValues([row]);
}

function parseChunks_(cells) {
  var s = '';
  for (var i = 0; i < cells.length; i++) {
    var v = cells[i];
    if (v === '' || v == null) break;
    v = String(v);
    s += v.charAt(0) === '~' ? v.slice(1) : v;
  }
  return JSON.parse(s);
}

function newId_(prefix) {
  return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}
