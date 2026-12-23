/** @OnlyCurrentDoc */
/**
 * Grow Me: accounts and progress for growme.blog and Grow Me Studio, kept in this Google Sheet (web app).
 *
 *   1. In a new, private Google Sheet: Extensions > Apps Script. Replace everything with this file. Save.
 *   2. Choose "setup" and press Run. Allow access. The tabs appear in the sheet.
 *   3. Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy.
 *   4. Grow Me Studio's Vercel project needs SHEET_API_URL (the address ending in /exec) and SHEET_API_SECRET.
 *      growme.blog needs nothing: it reaches the sheet through Studio.
 * After editing this file: Deploy > Manage deployments > edit > New version > Deploy.
 */
const SHEET_API_SECRET = ''; // empty: setup makes one and shows it in the log

const SHEET_ID = ''; // only for a script that lives outside the sheet: the sheet's ID

// People sign in with only their email. Anyone who types a member's email opens that account.
// true: a 6-digit code is emailed first (Gmail allows about 100 emails a day).
const LOGIN_CODE = false;

const TABS = {
  Students: ['ID', 'Name', 'Email', 'WhatsApp', 'Access', 'Signed up', 'Last login', 'Logins', 'Lessons completed', 'Course %', 'Last lesson', 'Last activity'],
  Lessons: ['Key', 'Name', 'Email', 'Lesson', 'Watched %', 'Status', 'Completed', 'Updated', 'Student ID', 'Lesson ID'],
  Studio: ['ID', 'Name', 'Email', 'Niche', 'Page', 'Topic', 'Followers', 'Cycle', 'Plan started', 'Tasks done', 'Tasks total', 'Done %', 'Last active', 'Access until', 'Time zone', 'Version', 'Op', 'Data 1', 'Data 2', 'Data 3', 'Data 4', 'Data 5', 'Data 6'],
  'Studio archive': ['When', 'ID', 'Name', 'Email', 'Cycle', 'Done %', 'Data 1', 'Data 2', 'Data 3', 'Data 4', 'Data 5', 'Data 6'],
  Activity: ['When', 'Name', 'Email', 'What', 'Lesson'],
  Settings: ['Setting', 'Value', 'About'],
  Newsletter: ['Email', 'Subscribed on', 'Status'],
  Messages: ['When', 'Name', 'Email', 'Message', 'Status', 'ID'],
};
const MEMBERS_ = []; // members from before: {id, name, email, whatsapp, joined, lessons: [...], studio: {data, summary} or null}

const FORMS_ = { Newsletter: [], Messages: [] }; // rows from before, in the same column order

function book_() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActive(); }
function setup() {
  const props = PropertiesService.getScriptProperties();
  Object.keys(TABS).forEach(tab_);
  if (!SHEET_API_SECRET && !props.getProperty('API_SECRET')) props.setProperty('API_SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  if (!setting_('Team code')) append_('Settings', { Setting: 'Team code', Value: 'GM-' + Utilities.getUuid().slice(0, 8).toUpperCase(), About: 'Opens the Team panel in Studio (Profile > Team code). It shows every member, so share it only with the team. Change it to lock everyone out.' });
  if (!setting_('Free Studio access')) append_('Settings', { Setting: 'Free Studio access', Value: 'Yes', About: 'Yes: everyone can use Studio. No: only people with a date in "Access until" on the Studio tab.' });
  locked_(() => {
    const have = rows_('Students').map(s => email_(s.Email));
    MEMBERS_.filter(m => have.indexOf(m.email) < 0).forEach(m => {
      append_('Students', { ID: m.id, Name: m.name, Email: m.email, WhatsApp: m.whatsapp, Access: 'Active', 'Signed up': new Date(m.joined), Logins: 0 });
      m.lessons.forEach(l => append_('Lessons', { Key: m.id + '|' + l.id, Name: m.name, Email: m.email, Lesson: l.title, 'Watched %': l.percent, Status: l.completed ? 'Completed' : 'In progress', Completed: l.completed ? new Date(l.completed) : '', Updated: new Date(l.updated), 'Student ID': m.id, 'Lesson ID': l.id }));
      const done = m.lessons.filter(l => l.completed).length;
      if (m.studio) append_('Studio', studioRow_({ ID: m.id, Name: m.name, Email: m.email }, m.studio.summary, m.studio.data, 1, 'import'));
      if (m.lessons.length) set_('Students', find_('Students', 'ID', m.id)._row, { 'Lessons completed': done });
    });
  });
  Logger.log('Ready. ' + (SHEET_API_SECRET ? 'Next: Deploy > New deployment.' : 'SHEET_API_SECRET = ' + secret_()));
}

// Makes a tab the first time it is needed; an existing one is never touched.
function tab_(name) {
  const ss = book_();
  if (ss.getSheetByName(name)) return;
  const sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold').setBackground('#6448e0').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  const from = TABS[name].indexOf(name === 'Studio' ? 'Time zone' : 'Data 1') + 1;
  if (from) sh.hideColumns(from, TABS[name].length - from + 1); // for the app only
  (FORMS_[name] || []).forEach(r => { const o = {}; TABS[name].forEach((h, i) => { o[h] = r[i]; }); append_(name, o); });
}

function secret_() { return SHEET_API_SECRET || PropertiesService.getScriptProperties().getProperty('API_SECRET'); }

function doGet() { return out_({ ok: true, app: 'growme-students' }); }
function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents), secret = secret_();
    if (!secret || b.secret !== secret) return out_({ ok: false, code: 'denied' });
    return out_(Object.assign({ ok: true }, route_(b)));
  } catch (err) {
    const m = String((err && err.message) || err);
    return out_(m.indexOf('say:') === 0 ? { ok: false, code: m.slice(4) } : { ok: false, code: 'error', detail: m });
  }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function route_(b) {
  if (b.action === 'setup') { setup(); return { tabs: Object.keys(TABS).length, students: rows_('Students').length }; } // safe to repeat
  if (b.action === 'start') return LOGIN_CODE ? start_(b) : locked_(() => enter_(b));
  if (b.action === 'verify') return locked_(() => verify_(b));
  if (b.action === 'me') return me_(b.id);
  if (b.action === 'watch') return locked_(() => lesson_(b, false));
  if (b.action === 'complete') return locked_(() => lesson_(b, true));
  if (b.action === 'newsletter') return locked_(() => newsletter_(b));
  if (b.action === 'message') return locked_(() => message_(b));
  if (b.action === 'studioLoad') return studioLoad_(b);
  if (b.action === 'studioSave') return locked_(() => studioSave_(b));
  if (b.action === 'teamCheck') return teamCheck_(b);
  if (b.action === 'team') return team_(b);
  throw new Error('say:unknown');
}

/* ---------- signing in: only an email, no password ---------- */
function validEmail_(v) {
  const email = email_(v);
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || email.length > 200) throw new Error('say:email');
  return email;
}
function enter_(b) {
  const email = validEmail_(b.email), cache = CacheService.getScriptCache(), now = new Date();
  let s = find_('Students', 'Email', email);
  if (s && removed_(s)) throw new Error('say:removed');
  const name = String(b.name || '').trim().slice(0, 70);
  if (!s && name.length < 2) return { step: 'details' };
  const isNew = !s;
  if (isNew) s = addStudent_(name, email, String(b.whatsapp || '').trim().slice(0, 30), now);
  if (!cache.get('in:' + email)) { // the same press sent twice counts once
    cache.put('in:' + email, '1', 30);
    set_('Students', s._row, { 'Last login': now, Logins: Number(s.Logins || 0) + 1 });
    log_(s, 'Signed in', b.app === 'studio' ? 'Grow Me Studio' : '');
  }
  return { step: 'in', isNew: isNew, user: { id: String(s.ID), name: String(s.Name), email: email } };
}
function addStudent_(name, email, whatsapp, now) {
  append_('Students', { ID: Utilities.getUuid(), Name: name, Email: email, WhatsApp: whatsapp, Access: 'Active', 'Signed up': now, Logins: 0, 'Lessons completed': 0, 'Course %': 0 });
  const s = find_('Students', 'Email', email);
  log_(s, 'Signed up');
  return s;
}

/* ---------- the same with a code by email (LOGIN_CODE = true) ---------- */
function start_(b) {
  const email = validEmail_(b.email), cache = CacheService.getScriptCache();
  const s = find_('Students', 'Email', email);
  if (s && removed_(s)) throw new Error('say:removed');
  const name = String(b.name || '').trim().slice(0, 70), wa = String(b.whatsapp || '').trim().slice(0, 30);
  if (!s && name.length < 2) return { step: 'details' };
  if (cache.get('sent:' + email)) return { step: 'code' }; // asked again within a minute: the first code still works
  const n = Number(cache.get('count:' + email) || 0);
  if (n >= 6) throw new Error('say:toomany');
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('say:quota');
  const code = String(parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 11), 16) % 1000000).padStart(6, '0');
  cache.put('code:' + email, JSON.stringify({ code: code, name: name, whatsapp: wa, tries: 0 }), 900);
  cache.put('sent:' + email, '1', 60);
  cache.put('count:' + email, String(n + 1), 3600);
  MailApp.sendEmail({ to: email, name: 'Grow Me', subject: code + ' is your Grow Me code',
    body: 'Your Grow Me code is ' + code + '\n\nIt works for 15 minutes. If you did not ask for it, you can ignore this email.' });
  return { step: 'code' };
}
function verify_(b) {
  const email = email_(b.email), cache = CacheService.getScriptCache(), raw = cache.get('code:' + email);
  if (!raw) throw new Error('say:expired');
  const c = JSON.parse(raw);
  if (c.tries >= 5) throw new Error('say:expired');
  if (String(b.code || '').replace(/\D/g, '') !== c.code) {
    c.tries++; cache.put('code:' + email, JSON.stringify(c), 900);
    throw new Error('say:wrong');
  }
  let s = find_('Students', 'Email', email);
  const isNew = !s, now = new Date();
  if (s && removed_(s)) throw new Error('say:removed');
  if (isNew) s = addStudent_(c.name, email, c.whatsapp, now);
  if (!c.used) {
    set_('Students', s._row, { 'Last login': now, Logins: Number(s.Logins || 0) + 1 });
    log_(s, 'Signed in');
  }
  c.used = true; cache.put('code:' + email, JSON.stringify(c), 60); // a repeated request after a lost answer still works
  return { isNew: isNew, user: { id: String(s.ID), name: String(s.Name), email: email } };
}

/* ---------- progress ---------- */
function student_(id) {
  const s = id && find_('Students', 'ID', id);
  if (!s) throw new Error('say:gone');
  if (removed_(s)) throw new Error('say:removed');
  return s;
}
function lessonsOf_(id) { return rows_('Lessons').filter(l => String(l['Student ID']) === String(id)); }
function me_(id) {
  const s = student_(id);
  return { user: { id: String(s.ID), name: String(s.Name), email: email_(s.Email) },
    lessons: lessonsOf_(id).map(l => ({ id: String(l['Lesson ID']), percent: Number(l['Watched %'] || 0), done: l.Status === 'Completed', at: l.Updated instanceof Date ? l.Updated.getTime() : 0 })) };
}
function lesson_(b, manual) {
  const s = student_(b.id), id = String(b.lesson || ''), title = String(b.title || id), now = new Date();
  if (!/^[a-z0-9-]{1,80}$/.test(id)) throw new Error('say:lesson');
  const key = s.ID + '|' + id, old = find_('Lessons', 'Key', key), was = !!old && old.Status === 'Completed';
  const percent = Math.max(Number((old && old['Watched %']) || 0), manual ? 0 : Math.max(0, Math.min(100, Math.round(Number(b.percent) || 0))));
  const done = manual ? b.done === true : was || percent >= 90;
  const row = { 'Watched %': percent, Status: done ? 'Completed' : was ? 'Unmarked by student' : 'In progress', Completed: done ? (was && old.Completed) || now : (old && old.Completed) || '', Updated: now };
  if (old) set_('Lessons', old._row, row);
  else append_('Lessons', Object.assign({ Key: key, Name: s.Name, Email: s.Email, Lesson: title, 'Student ID': s.ID, 'Lesson ID': id }, row));
  if (!old && !done) log_(s, 'Started a lesson', title);
  if (done !== was) log_(s, done ? 'Completed a lesson' : 'Unmarked a lesson', title);
  const n = lessonsOf_(s.ID).filter(l => l.Status === 'Completed').length, total = Number(b.total) || 0;
  set_('Students', s._row, { 'Lessons completed': n, 'Course %': total ? Math.round((n / total) * 100) : '', 'Last lesson': title, 'Last activity': now });
  return { completed: done };
}

/* ---------- the forms on growme.blog ---------- */
function limit_(key, max) { // per hour
  const cache = CacheService.getScriptCache(), n = Number(cache.get('form:' + key) || 0);
  if (n >= max) throw new Error('say:toomany');
  cache.put('form:' + key, String(n + 1), 3600);
}
function newsletter_(b) {
  const email = validEmail_(b.email);
  tab_('Newsletter');
  const old = find_('Newsletter', 'Email', email);
  if (old && /^sub/i.test(old.Status)) return {};
  limit_('newsletter', 200);
  if (old) set_('Newsletter', old._row, { 'Subscribed on': new Date(), Status: 'Subscribed' });
  else append_('Newsletter', { Email: email, 'Subscribed on': new Date(), Status: 'Subscribed' });
  return {};
}
function message_(b) {
  const email = validEmail_(b.email), name = String(b.name || '').trim().slice(0, 90), text = String(b.message || '').trim().slice(0, 4000), id = String(b.op || '').slice(0, 60);
  if (name.length < 2 || text.length < 5 || !id) throw new Error('say:message');
  tab_('Messages');
  if (find_('Messages', 'ID', id)) return {}; // the same press sent twice
  limit_('message:' + email, 5); limit_('message', 100);
  append_('Messages', { When: new Date(), Name: name, Email: email, Message: text, Status: 'New', ID: id });
  return {};
}

/* ---------- Grow Me Studio: plan, ticks and chat (packed by the app into the Data columns) ---------- */
const PARTS_ = 6, PART_ = 45000;
function pack_(data) { const o = {}; for (let i = 0; i < PARTS_; i++) o['Data ' + (i + 1)] = data.slice(i * PART_, (i + 1) * PART_); return o; }
function studioRow_(who, sum, data, version, op) {
  const row = Object.assign({}, who, pack_(data), { Version: version, Op: op, 'Last active': sum.active ? new Date(sum.active) : new Date() });
  ['Niche', 'Page', 'Topic', 'Followers', 'Cycle', 'Tasks done', 'Tasks total', 'Done %', 'Time zone'].forEach(k => { row[k] = sum[k] === undefined || sum[k] === null ? '' : sum[k]; });
  row['Plan started'] = sum['Plan started'] ? new Date(sum['Plan started']) : '';
  return row;
}
// Looks at the ID column first: the Data columns are heavy.
function studioOf_(id) {
  const sh = sheet_('Studio'), last = sh.getLastRow();
  if (last < 2) return null;
  const i = sh.getRange(2, 1, last - 1, 1).getValues().findIndex(r => String(r[0]) === String(id));
  if (i < 0) return null;
  const head = head_(sh), v = sh.getRange(i + 2, 1, 1, head.length).getValues()[0], o = { _row: i + 2 };
  head.forEach((h, j) => { o[h] = v[j]; });
  return o;
}
function dataOf_(o) { let s = ''; for (let i = 1; i <= PARTS_; i++) s += o['Data ' + i] || ''; return s; }
function studioLoad_(b) {
  const s = student_(b.id), o = studioOf_(b.id);
  return { user: { id: String(s.ID), name: String(s.Name), email: email_(s.Email) }, joined: s['Signed up'] instanceof Date ? s['Signed up'].getTime() : null,
    version: o ? Number(o.Version) : 0, data: o ? dataOf_(o) : '', until: o && o['Access until'] instanceof Date ? o['Access until'].getTime() : null,
    free: /^y/i.test(setting_('Free Studio access')), team: !!b.team && b.team === teamSign_() };
}
// Saves only on top of the version the app last saw, so two devices never overwrite each other.
function studioSave_(b) {
  const s = student_(b.id), o = studioOf_(b.id), v = o ? Number(o.Version) : 0, data = String(b.data || '');
  if (o && o.Op === b.op) return { version: v };
  if (v !== Number(b.version)) throw new Error('say:conflict');
  if (!data || data.length > PARTS_ * PART_) throw new Error('say:toobig');
  if (b.archive && o && o.Cycle) append_('Studio archive', Object.assign({ When: new Date(), ID: s.ID, Name: s.Name, Email: s.Email, Cycle: o.Cycle, 'Done %': o['Done %'] }, pack_(dataOf_(o))));
  const row = studioRow_({ ID: s.ID, Name: s.Name, Email: s.Email }, b.summary || {}, data, v + 1, String(b.op));
  if (!o) append_('Studio', row);
  else {
    const sh = sheet_('Studio'), head = head_(sh);
    sh.getRange(o._row, 1, 1, head.length).setValues([head.map(h => safe_(row[h] === undefined ? (o[h] === undefined ? '' : o[h]) : row[h]))]);
  }
  return { version: v + 1 };
}

/* ---------- the team panel: needs the Team code from the Settings tab ---------- */
function setting_(name) { const r = find_('Settings', 'Setting', name); return r ? String(r.Value).trim() : ''; }
function teamSign_() {
  const code = setting_('Team code').toUpperCase();
  if (code.length < 6) return ''; // too short to be safe: the panel stays closed
  return Utilities.computeHmacSha256Signature('team:' + code, secret_()).map(x => ('0' + (x & 255).toString(16)).slice(-2)).join('');
}
function teamCheck_(b) {
  const s = student_(b.id), cache = CacheService.getScriptCache(), n = Number(cache.get('team:tries') || 0), mine = Number(cache.get('team:' + s.ID) || 0);
  if (mine >= 8 || n >= 100) throw new Error('say:toomany');
  const sign = teamSign_();
  if (!sign || String(b.code || '').trim().toUpperCase() !== setting_('Team code').toUpperCase()) {
    cache.put('team:' + s.ID, String(mine + 1), 3600); cache.put('team:tries', String(n + 1), 3600);
    throw new Error('say:code');
  }
  log_(s, 'Opened the team panel');
  return { team: sign };
}
function team_(b) {
  student_(b.id);
  if (!b.team || b.team !== teamSign_()) throw new Error('say:code');
  const time = d => (d instanceof Date ? d.toISOString() : null), studio = {};
  const sh = sheet_('Studio'), last = sh.getLastRow(), cols = TABS.Studio.indexOf('Version');
  if (last > 1) sh.getRange(2, 1, last - 1, cols).getValues().forEach(r => { const o = {}; TABS.Studio.slice(0, cols).forEach((h, j) => { o[h] = r[j]; }); studio[o.ID] = o; });
  return { members: rows_('Students').filter(s => s.ID).map(s => {
    const o = studio[s.ID] || {};
    return { email: email_(s.Email), name: String(s.Name), joined: time(s['Signed up']), last_active: time(o['Last active']) || time(s['Last login']), niche: o.Niche || '', handle: o.Page || '', topic: o.Topic || '', followers: o.Followers || '',
      cycle: Number(o.Cycle) || null, plan_started: time(o['Plan started']), tz: Number(o['Time zone']) || 0, tasks_total: Number(o['Tasks total']) || 0, tasks_done: Number(o['Tasks done']) || 0, pct: Number(o['Done %']) || 0, access_until: time(o['Access until']) };
  }) };
}

/* ---------- sheet helpers ---------- */
function email_(v) { return String(v || '').trim().toLowerCase(); }
function removed_(s) { return /remov|block/i.test(String(s.Access || '')); }
function log_(s, what, lesson) { append_('Activity', { When: new Date(), Name: s.Name, Email: s.Email, What: what, Lesson: lesson || '' }); }
function sheet_(name) { const sh = book_().getSheetByName(name); if (!sh) throw new Error('Run setup first: ' + name); return sh; }
function head_(sh) { return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim()); }
function rows_(name) {
  const v = sheet_(name).getDataRange().getValues(), head = v[0].map(h => String(h).trim());
  return v.slice(1).map((r, i) => { const o = { _row: i + 2 }; head.forEach((h, j) => { if (h) o[h] = r[j]; }); return o; });
}
function find_(name, col, value) { const v = String(value).trim().toLowerCase(); return rows_(name).find(o => String(o[col]).trim().toLowerCase() === v) || null; }
// Text that starts like a formula is stored as plain text.
function safe_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
function append_(name, obj) {
  const sh = sheet_(name), head = head_(sh), at = sh.getLastRow() + 1;
  if (at > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(at, 1, 1, head.length).setValues([head.map(h => (obj[h] === undefined ? '' : safe_(obj[h])))]);
}
function set_(name, row, obj) {
  const sh = sheet_(name), head = head_(sh);
  Object.keys(obj).forEach(h => { const c = head.indexOf(h); if (c >= 0) sh.getRange(row, c + 1).setValue(safe_(obj[h])); });
}
function locked_(fn) {
  const l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw new Error('say:busy');
  try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); }
}
