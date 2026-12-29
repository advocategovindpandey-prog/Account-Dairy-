(() => {
const M = APP_ROLE === 'master', BK = 'khata_sync_base', KEYS = [K, 'khata_items', 'khata_org'];
const TEAM = !M && localStorage.getItem('diary_team') === '1';
const flying = {};
let listening = false;
const online = () => new Promise(done => { const r = db.ref('.info/connected'), h = s => { if (s.val()) { r.off('value', h); done(); } }; r.on('value', h); });
const rawSet = safeStore.setItem.bind(safeStore);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const gate = document.createElement('div');
gate.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#081e5a;color:#fff;display:flex;flex-direction:column;gap:10px;overflow:auto;padding:24px;text-align:center';
document.body.appendChild(gate);
const say = h => { gate.innerHTML = h; gate.style.display = 'flex'; };
if (!window.firebase) {
  if (localStorage.getItem('diary_team') === '1' && !M) say('एक बार इंटरनेट चालू करके ऐप खोलें'); else gate.style.display = 'none';
  return;
}
const fb = firebase.initializeApp(FIREBASE_CONFIG, APP_ROLE);
const auth = fb.auth(), db = fb.database();
const toEmail = v => { v = v.trim().toLowerCase(); return v.includes('@') ? v : v + '@diary.app'; };
let me = null, prof = null, base = null, ready = false, timer;
const key = id => encodeURIComponent(id).replace(/\./g, '%2E');
const metaNow = () => { const {vouchers, ...rest} = S; return JSON.stringify({s: rest, items, org}); };
const mapNow = () => Object.fromEntries(S.vouchers.map(v => [key(v.id), JSON.stringify(v)]));
const keep = () => rawSet(BK, JSON.stringify(base));
const active = () => M || (prof && !prof.blocked && prof.expiresAt > Date.now());
const can = p => M || (active() && prof.editUntil > Date.now() && !!prof[p]);

async function push() {
  if (!ready || !active()) return;
  const now = mapNow(), jobs = []; let denied = false;
  const put = (k, val, p) => {
    if (flying[k] === val) return;
    if (!can(p)) { denied = true; return; }
    flying[k] = val;
    jobs.push(db.ref('book/vouchers/' + k).set(val).then(() => {
      if (val === null) delete base.v[k]; else base.v[k] = val; delete flying[k]; keep();
    }));
  };
  for (const k in now) if (base.v[k] !== now[k]) put(k, now[k], k in base.v ? 'edit' : 'add');
  for (const k in base.v) if (!(k in now)) put(k, null, 'del');
  if (M && metaNow() !== base.m) {
    const m = metaNow();
    jobs.push(db.ref('book/meta').set(m).then(() => { base.m = m; keep(); }));
  }
  try { await Promise.all(jobs); } catch (e) { denied = true; }
  if (denied) { alert('आपको यह बदलाव करने की अनुमति नहीं है'); if (!M) pull(); }
}
safeStore.setItem = (k, v) => {
  const ok = rawSet(k, v);
  if (ready && KEYS.includes(k)) { clearTimeout(timer); timer = setTimeout(push, 600); }
  return ok;
};

function apply(book) {
  const m = book.meta, v = book.vouchers || {};
  if (m) {
    const d = JSON.parse(m);
    S = Object.assign(d.s, {vouchers: []}); items = d.items || []; org = d.org || {};
    rawSet('khata_items', JSON.stringify(items)); rawSet('khata_org', JSON.stringify(org));
  }
  S.vouchers = Object.values(v).map(x => JSON.parse(x)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  base = {m: m || '', v: {...v}}; _bm = null;
  rawSet(K, JSON.stringify(S)); keep(); render();
}
const read = async () => (await db.ref('book').once('value')).val() || {};
async function pull() { apply(await read()); }
function listen() {
  db.ref('book').on('value', s => {
    const b = s.val(); if (!b) return;
    const same = base && b.meta === base.m && JSON.stringify(Object.entries(b.vouchers || {}).sort()) === JSON.stringify(Object.entries(base.v).sort());
    if (!same) apply(b);
    ready = true; gate.style.display = 'none';
  }, () => stop('एक्सेस बंद है या समय पूरा हो गया'));
}
function wipe() {
  if (M) return;
  Object.keys(localStorage).filter(k => k.startsWith('u_')).forEach(k => localStorage.removeItem(k));
}
function stop(msg) {
  ready = false; listening = false; wipe(); db.ref('book').off();
  say(esc(msg) + '<button class="b" onclick="cloudOut()">लॉगआउट</button>');
}
window.cloudOut = () => auth.signOut().then(() => { wipe(); localStorage.setItem('diary_team', '0'); location.reload(); });

const real = e => !e.endsWith('@diary.app');
const LS = 'last_' + APP_ROLE;
const msg = t => { if ($('cErr')) $('cErr').textContent = t; };
const fail = e => msg({'auth/email-already-in-use': 'यह ईमेल पहले से रजिस्टर है', 'auth/weak-password': 'पासवर्ड कम से कम 6 अक्षर का रखें', 'auth/network-request-failed': 'इंटरनेट बंद है', 'auth/too-many-requests': 'बहुत बार कोशिश हुई, थोड़ी देर बाद करें', 'auth/popup-blocked': 'पॉप-अप की अनुमति दें', 'PERMISSION_DENIED': 'अनुमति नहीं है'}[e.code] || 'ID/ईमेल या पासवर्ड सही नहीं है');
const card = h => say(`<style>.lc{background:#fff;color:#102a4c;border-radius:22px;padding:20px;max-width:420px;width:100%;margin:0 auto;box-sizing:border-box;text-align:left}.lc input:not([type=checkbox]),.lc select,.lc button,.lc a{display:block;width:100%;box-sizing:border-box;padding:13px;margin:8px 0;border:1px solid #cbd5e1;border-radius:12px;background:#fff;color:#102a4c;font-size:16px;text-align:center;text-decoration:none}.lc .g{background:#eab840;font-weight:700}</style>
  <img src="icon-192.png" width="90" style="margin:0 auto;border-radius:18px"><h2 style="margin:0">Govind Account Diary</h2><div class="lc">${h}<div id="cErr" role="alert" style="color:#b91c1c"></div></div>`);

function loginForm() {
  card(`<h2>${M ? 'Master' : 'User'} Sign in</h2>
    <input id="cE" autocapitalize="none" autocomplete="username" placeholder="User ID या ईमेल">
    <select id="cD"><option value="">@ ईमेल डोमेन चुनें</option><option>@gmail.com</option><option>@yahoo.com</option><option>@outlook.com</option></select>
    <input id="cP" type="password" autocomplete="current-password" placeholder="पासवर्ड">
    <label><input id="cS" type="checkbox" onchange="cP.type=this.checked?'text':'password'"> पासवर्ड देखें</label><br>
    <label><input id="cK" type="checkbox" checked> मुझे लॉगिन रखें</label>
    <button class="g" id="cGo">Sign in</button><button id="cF">पासवर्ड भूल गए?</button><button id="cG">G  Google से Sign in</button>
    ${M ? '' : '<button id="cR">📝 नया रजिस्ट्रेशन (ऊपर ईमेल व पासवर्ड भरें)</button>'}
    <button id="cL">🔗 ऐप लिंक शेयर</button><a href="../${APP_ROLE}.apk" download>📱 Android ऐप (APK) डाउनलोड</a>
    <button onclick="document.activeElement.blur(); this.closest('.lc').parentElement.style.display='none'">बंद करें, बिना लॉगिन चलाएँ</button>
    <small>${esc(localStorage.getItem(LS) || '')}</small>`);
  const email = () => toEmail($('cE').value);
  const persist = () => auth.setPersistence(firebase.auth.Auth.Persistence[$('cK').checked ? 'LOCAL' : 'SESSION']);
  const run = f => () => { msg(''); persist().then(f).catch(fail); };
  $('cD').onchange = e => { if (e.target.value) $('cE').value = $('cE').value.split('@')[0] + e.target.value; };
  $('cGo').onclick = run(() => auth.signInWithEmailAndPassword(email(), $('cP').value));
  $('cG').onclick = () => { auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(fail); };
  $('cF').onclick = () => {
    const e = email();
    if (!$('cE').value) return msg('पहले अपना ईमेल लिखें');
    if (!real(e)) return msg('User ID वाले खाते का पासवर्ड ईमेल से रीसेट नहीं होता। Master से संपर्क करें।');
    auth.sendPasswordResetEmail(e).then(() => msg('अगर यह ईमेल रजिस्टर है तो रीसेट लिंक भेज दिया गया है। Spam भी देखें।')).catch(fail);
  };
  if (!M) $('cR').onclick = run(async () => {
    if (!real(email())) return msg('रजिस्ट्रेशन के लिए असली ईमेल लिखें');
    const c = await auth.createUserWithEmailAndPassword(email(), $('cP').value);
    await c.user.sendEmailVerification();
  });
  $('cL').onclick = () => {
    const url = location.href.split(/[?#]/)[0];
    navigator.share ? navigator.share({url}).catch(() => {}) : prompt('यह लिंक कॉपी करें', url);
  };
}
function verifyScreen(u) {
  card(`<h3>ईमेल वेरिफ़ाई करें</h3><p>${esc(u.email)} पर आए लिंक को दबाएँ। लिंक न मिले तो Spam देखें या दोबारा भेजें।</p>
    <button class="g" id="vOk">मैंने वेरिफ़ाई कर लिया</button><button id="vRe">लिंक दोबारा भेजें</button><button onclick="cloudOut()">लॉगआउट</button>`);
  $('vOk').onclick = () => u.reload().then(() => u.getIdToken(true)).then(() => auth.currentUser.emailVerified ? location.reload() : msg('अभी वेरिफ़ाई नहीं हुआ')).catch(fail);
  $('vRe').onclick = () => u.sendEmailVerification().then(() => msg('लिंक भेज दिया')).catch(fail);
}
function applyScreen() {
  card(`<h3>Master से एक्सेस माँगें</h3><input id="aN" placeholder="आपका नाम"><input id="aM" type="tel" placeholder="मोबाइल नंबर">
    <button class="g" id="aGo">अनुरोध भेजें</button><button onclick="cloudOut()">लॉगआउट</button>`);
  $('aGo').onclick = () => {
    if (!$('aN').value.trim()) return msg('नाम लिखें');
    db.ref('requests/' + me.uid).set({name: $('aN').value.trim(), mobile: $('aM').value.trim(), email: me.email})
      .then(() => msg('अनुरोध भेज दिया। मंज़ूरी मिलते ही ऐप खुल जाएगा।')).catch(fail);
  };
}
function badge(text) {
  let b = $('cBadge');
  if (!b) {
    b = document.createElement('button'); b.id = 'cBadge';
    b.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9000;border:0;border-radius:20px;padding:8px 12px;background:#081e5a;color:#fff';
    document.body.appendChild(b);
  }
  b.textContent = text;
  b.onclick = !me ? loginForm : M ? panel : () => confirm('लॉगआउट करें?') && cloudOut();
}
function status() {
  if (!active()) return stop('आपका एक्सेस बंद है या समय पूरा हो गया');
  const days = Math.ceil((prof.expiresAt - Date.now()) / 864e5);
  badge((['add','edit','del'].some(can) ? '✏️ एंट्री' : '👁️ सिर्फ़ देखें') + ' · ' + days + ' दिन बाकी');
}

auth.onAuthStateChanged(async u => {
  if (!u) {
    if (TEAM) { wipe(); localStorage.setItem('diary_team', '0'); return location.reload(); }
    me = null; ready = false; gate.style.display = 'none'; return badge('☁️ लॉगिन');
  }
  if (!M && !TEAM) { localStorage.setItem('diary_team', '1'); return location.reload(); }
  me = u;
  if (real(u.email) && !u.emailVerified) return verifyScreen(u);
  localStorage.setItem(LS, 'पिछला लॉगिन: ' + u.email.replace('@diary.app', '') + ', ' + new Date().toLocaleString('en-IN'));
  try {
    try { base = JSON.parse(safeStore.getItem(BK)); } catch (e) {}
    if (M) {
      gate.style.display = 'none'; badge('👥 यूज़र');
      ready = !!base;
      await online();
      if ((await db.ref('admins/' + me.uid).once('value')).val() !== true)
        return stop('यह Master खाता नहीं है। आपका UID: ' + me.uid);
      if (!base) {
        const book = await read();
        if (book.meta) {
          if (!confirm('क्लाउड का डेटा इस फ़ोन के डेटा की जगह लेगा। जारी रखें?')) return cloudOut();
          apply(book);
        } else base = {m: '', v: {}};
      }
      ready = true; await push(); listen();
    } else {
      try { prof = JSON.parse(safeStore.getItem('khata_prof')); } catch (e) {}
      if (prof && base && active()) { ready = true; gate.style.display = 'none'; status(); }
      else say('पहली बार के लिए इंटरनेट चाहिए, लोड हो रहा है…<button class="b" onclick="cloudOut()">लॉगआउट</button>');
      db.ref('users/' + me.uid).on('value', async s => {
        prof = s.val(); if (!prof) return applyScreen();
        safeStore.setItem('khata_prof', JSON.stringify(prof)); status();
        if (active() && !listening) { listening = true; if (ready) await push(); listen(); }
      }, () => stop('एक्सेस नहीं है'));
      setInterval(() => prof && status(), 60000);
    }
  } catch (e) { stop('क्लाउड से जुड़ नहीं पाया: ' + e.message); }
});

/* ---------- Master: यूज़र सेटिंग ---------- */
async function panel() {
  let d = $('cDlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'cDlg'; d.style.width = '94%'; document.body.appendChild(d); }
  const users = (await db.ref('users').once('value')).val() || {};
  const reqs = (await db.ref('requests').once('value')).val() || {};
  const left = t => Math.max(0, Math.ceil((t - Date.now()) / 864e5));
  const fields = (id, x) => `<label>कुल कितने दिन एक्सेस<input id="x${id}" type="number" min="0" value="${left(x.expiresAt)}"></label>
    <label>कितने दिन एंट्री (बाद में सिर्फ़ देखें)<input id="w${id}" type="number" min="0" value="${left(x.editUntil)}"></label>
    ${[['add','नई एंट्री'],['edit','एडिट'],['del','डिलीट'],['blocked','⛔ ब्लॉक']].map(([p,n]) => `<label style="display:inline-block;margin-right:10px"><input id="${p}${id}" type="checkbox" style="width:auto" ${x[p] ? 'checked' : ''}> ${n}</label>`).join('')}`;
  d.innerHTML = `<h3>👥 यूज़र</h3>
    ${Object.entries(users).map(([id, x]) => `<details><summary>${esc(x.name)} (${esc(x.email.replace('@diary.app', ''))}) ${x.blocked ? '⛔' : left(x.expiresAt) + ' दिन'}</summary>${fields(id, x)}<button class="b" data-save="${id}">सेव</button></details>`).join('')}
    ${Object.entries(reqs).map(([id, x]) => `<details><summary>🔔 अनुरोध: ${esc(x.name)} (${esc(x.email)}) ${esc(x.mobile)}</summary>${fields(id, {expiresAt: Date.now() + 30 * 864e5, editUntil: 0})}<button class="b" data-ok="${id}">मंज़ूर करें</button><button class="b d" data-no="${id}">नामंज़ूर</button></details>`).join('')}
    <details><summary>➕ नया यूज़र</summary><input id="nN" placeholder="नाम"><input id="nE" autocapitalize="none" placeholder="यूज़र ID (जैसे ram01) या ईमेल"><input id="nP" placeholder="पासवर्ड (कम से कम 6)">
    ${fields('new', {expiresAt: Date.now() + 30 * 864e5, editUntil: 0})}<button class="b" id="nGo">बनाएँ</button></details>
    <div class="bar"><button class="b o" id="cX">बंद</button><button class="b d" id="cL">लॉगआउट</button></div>`;
  const collect = id => ({
    expiresAt: Date.now() + (+$('x' + id).value || 0) * 864e5,
    editUntil: Date.now() + (+$('w' + id).value || 0) * 864e5,
    add: $('add' + id).checked, edit: $('edit' + id).checked, del: $('del' + id).checked, blocked: $('blocked' + id).checked
  });
  d.querySelectorAll('[data-save]').forEach(b => b.onclick = () => db.ref('users/' + b.dataset.save).update(collect(b.dataset.save))
    .then(() => { alert('सेव हो गया'); panel(); }).catch(e => alert(e.message)));
  d.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => {
    const id = b.dataset.ok;
    try {
      await db.ref('users/' + id).set({name: reqs[id].name, email: reqs[id].email, ...collect(id)});
      await db.ref('requests/' + id).remove(); panel();
    } catch (e) { alert(e.message); }
  });
  d.querySelectorAll('[data-no]').forEach(b => b.onclick = () => db.ref('requests/' + b.dataset.no).remove().then(panel));
  $('nGo').onclick = async () => {
    try {
      const maker = firebase.apps.find(a => a.name === 'maker') || firebase.initializeApp(FIREBASE_CONFIG, 'maker');
      await maker.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
      const email = toEmail($('nE').value);
      const c = await maker.auth().createUserWithEmailAndPassword(email, $('nP').value);
      await db.ref('users/' + c.user.uid).set({name: $('nN').value, email, ...collect('new')});
      if (real(email)) await c.user.sendEmailVerification();
      await maker.auth().signOut(); alert('यूज़र बन गया'); panel();
    } catch (e) { alert(e.message); }
  };
  $('cX').onclick = () => d.close(); $('cL').onclick = cloudOut;
  if (!d.open) d.showModal();
}
/* GitHub पर फ़ाइल बदलते ही ऐप खुद रीलोड हो */
let ver;
async function checkUpdate() {
  try {
    const t = await Promise.all(['index.html', '../cloud.js', '../config.js'].map(u => fetch(u, {cache: 'no-store'}).then(r => { if (!r.ok) throw 0; return r.text(); })));
    const now = t.join('');
    if (ver === undefined) ver = now;
    else if (now !== ver && !document.querySelector('dialog[open]')) location.reload();
  } catch (e) {}
}
checkUpdate();
document.addEventListener('visibilitychange', () => document.hidden || checkUpdate());
if (TEAM) ['clearAll','restore','newYear'].forEach(n => window[n] = () => alert('यह काम सिर्फ़ Master कर सकता है'));
})();
