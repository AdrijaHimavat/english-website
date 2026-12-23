/** @OnlyCurrentDoc */
/**
 * Grow Me: students' accounts and progress in a Google Sheet (web app).
 *
 *   1. In a new, private Google Sheet: Extensions > Apps Script. Replace everything with this file. Save.
 *   2. Choose "setup" and press Run. Allow access. The log shows the secret for SHEET_API_SECRET.
 *   3. Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy.
 *   4. The address ending in /exec goes into Vercel as SHEET_API_URL.
 * After editing this file: Deploy > Manage deployments > edit > New version > Deploy.
 */
const TABS = {
  Students: ['ID', 'Name', 'Email', 'WhatsApp', 'Access', 'Signed up', 'Last login', 'Logins', 'Lessons completed', 'Course %', 'Last lesson', 'Last activity'],
  Lessons: ['Key', 'Name', 'Email', 'Lesson', 'Watched %', 'Status', 'Completed', 'Updated', 'Student ID', 'Lesson ID'],
  Activity: ['When', 'Name', 'Email', 'What', 'Lesson'],
};
const MEMBERS_ = []; // members from before: {id, name, email, whatsapp, joined, lessons: [{id, percent, completed}]}

function setup() {
  const ss = SpreadsheetApp.getActive(), props = PropertiesService.getScriptProperties();
  Object.keys(TABS).forEach(name => {
    if (ss.getSheetByName(name)) return;
    const sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold').setBackground('#6448e0').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  });
  if (!props.getProperty('API_SECRET')) props.setProperty('API_SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  locked_(() => {
    const have = rows_('Students').map(s => email_(s.Email));
    MEMBERS_.filter(m => have.indexOf(m.email) < 0).forEach(m => {
      append_('Students', { ID: m.id, Name: m.name, Email: m.email, WhatsApp: m.whatsapp, Access: 'Active', 'Signed up': new Date(m.joined), Logins: 0 });
      m.lessons.forEach(l => append_('Lessons', { Key: m.id + '|' + l.id, Name: m.name, Email: m.email, Lesson: l.title, 'Watched %': l.percent, Status: l.completed ? 'Completed' : 'In progress', Completed: l.completed ? new Date(l.completed) : '', Updated: new Date(l.updated), 'Student ID': m.id, 'Lesson ID': l.id }));
      const done = m.lessons.filter(l => l.completed).length;
      if (m.lessons.length) set_('Students', find_('Students', 'ID', m.id)._row, { 'Lessons completed': done });
    });
  });
  Logger.log('SHEET_API_SECRET = ' + props.getProperty('API_SECRET'));
}

function doGet() { return out_({ ok: true, app: 'growme-students' }); }
function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents), secret = PropertiesService.getScriptProperties().getProperty('API_SECRET');
    if (!secret || b.secret !== secret) return out_({ ok: false, code: 'denied' });
    return out_(Object.assign({ ok: true }, route_(b)));
  } catch (err) {
    const m = String((err && err.message) || err);
    return out_(m.indexOf('say:') === 0 ? { ok: false, code: m.slice(4) } : { ok: false, code: 'error', detail: m });
  }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function route_(b) {
  if (b.action === 'start') return start_(b);
  if (b.action === 'verify') return locked_(() => verify_(b));
  if (b.action === 'me') return me_(b.id);
  if (b.action === 'watch') return locked_(() => lesson_(b, false));
  if (b.action === 'complete') return locked_(() => lesson_(b, true));
  throw new Error('say:unknown');
}

/* ---------- signing in: a code by email, no password ---------- */
function start_(b) {
  const email = email_(b.email), cache = CacheService.getScriptCache();
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || email.length > 200) throw new Error('say:email');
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
  if (isNew) {
    append_('Students', { ID: Utilities.getUuid(), Name: c.name, Email: email, WhatsApp: c.whatsapp, Access: 'Active', 'Signed up': now, Logins: 0, 'Lessons completed': 0, 'Course %': 0 });
    s = find_('Students', 'Email', email);
    log_(s, 'Signed up');
  }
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

/* ---------- sheet helpers ---------- */
function email_(v) { return String(v || '').trim().toLowerCase(); }
function removed_(s) { return /remov|block/i.test(String(s.Access || '')); }
function log_(s, what, lesson) { append_('Activity', { When: new Date(), Name: s.Name, Email: s.Email, What: what, Lesson: lesson || '' }); }
function sheet_(name) { const sh = SpreadsheetApp.getActive().getSheetByName(name); if (!sh) throw new Error('Run setup first: ' + name); return sh; }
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
