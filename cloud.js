(() => {
const M = APP_ROLE === 'master', BK = 'khata_sync_base', KEYS = [K, 'khata_items', 'khata_org'];
const TEAM = !M && localStorage.getItem('diary_team') === '1';
let listening = false;
let BP = 'book', LP = 'log';          // इस फ़ोन का डेटा कहाँ है: मुख्य खाता या ग्रुप का अलग खाता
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
const RULES_TXT = "{\n  \"rules\": {\n    \"admins\": {\n      \"$uid\": {\n        \".read\": \"auth != null && auth.uid === $uid\"\n      }\n    },\n    \"profile\": {\n      \"$uid\": {\n        \".read\": \"auth != null && auth.uid === $uid\",\n        \".write\": \"auth != null && auth.uid === $uid\"\n      }\n    },\n    \"phones\": {\n      \"$m\": {\n        \".read\": true,\n        \".write\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || (root.child('users').child(auth.uid).child('role').val() === 'admin' && newData.isString()))\",\n        \".validate\": \"$m.matches(/^[0-9]{10}$/) && newData.isString()\"\n      }\n    },\n    \"groupCodes\": {\n      \"$code\": {\n        \".read\": true,\n        \".write\": \"auth != null && root.child('admins').child(auth.uid).val() === true\",\n        \".validate\": \"newData.isString()\"\n      }\n    },\n    \"requests\": {\n      \".read\": \"auth != null && root.child('admins').child(auth.uid).val() === true\",\n      \"$uid\": {\n        \".read\": \"auth != null && auth.uid === $uid\",\n        \".write\": \"auth != null && (auth.uid === $uid && !data.exists() || root.child('admins').child(auth.uid).val() === true || (root.child('users').child(auth.uid).child('role').val() === 'admin' && data.child('groupId').val() === root.child('users').child(auth.uid).child('group').val()))\",\n        \".validate\": \"newData.hasChildren(['name','email']) && newData.child('email').val() === auth.token.email || !newData.exists()\"\n      }\n    },\n    \"groups\": {\n      \"$gid\": {\n        \".read\": \"auth != null && root.child('admins').child(auth.uid).val() === true\",\n        \".write\": \"auth != null && root.child('admins').child(auth.uid).val() === true\",\n        \"info\": {\n          \".read\": \"auth != null && root.child('users').child(auth.uid).child('group').val() === $gid\"\n        },\n        \"members\": {\n          \".read\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('users').child(auth.uid).child('group').val() === $gid)\",\n          \"$uid\": {\n            \".write\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || (root.child('users').child(auth.uid).child('role').val() === 'admin' && root.child('users').child(auth.uid).child('group').val() === $gid))\"\n          }\n        },\n        \"requests\": {\n          \".read\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || (root.child('users').child(auth.uid).child('role').val() === 'admin' && root.child('users').child(auth.uid).child('group').val() === $gid))\",\n          \"$uid\": {\n            \".write\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || (root.child('users').child(auth.uid).child('role').val() === 'admin' && root.child('users').child(auth.uid).child('group').val() === $gid) || (auth.uid === $uid && !data.exists() && newData.child('email').val() === auth.token.email))\"\n          }\n        }\n      }\n    },\n    \"gbooks\": {\n      \"$gid\": {\n        \".read\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || (((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && root.child('users').child(auth.uid).child('group').val() === $gid))\",\n        \"meta\": {\n          \".write\": \"auth != null && root.child('admins').child(auth.uid).val() === true\"\n        },\n        \"vouchers\": {\n          \".write\": \"auth != null && root.child('admins').child(auth.uid).val() === true\",\n          \"$id\": {\n            \".write\": \"auth != null && ((((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && root.child('users').child(auth.uid).child('group').val() === $gid) && root.child('users').child(auth.uid).child('editUntil').val() > now && ((!data.exists() && newData.exists() && root.child('users').child(auth.uid).child('add').val() === true) || (data.exists() && newData.exists() && root.child('users').child(auth.uid).child('edit').val() === true) || (data.exists() && !newData.exists() && root.child('users').child(auth.uid).child('del').val() === true)))\",\n            \".validate\": \"newData.isString()\"\n          }\n        }\n      }\n    },\n    \"glogs\": {\n      \"$gid\": {\n        \".read\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || (((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && root.child('users').child(auth.uid).child('group').val() === $gid))\",\n        \"audit\": {\n          \"$id\": {\n            \".write\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || ((((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && root.child('users').child(auth.uid).child('group').val() === $gid) && (newData.child('createdBy').val() === auth.uid || newData.child('editedBy').val() === auth.uid || newData.child('deletedBy').val() === auth.uid || newData.child('restoredBy').val() === auth.uid)))\"\n          }\n        },\n        \"hist\": {\n          \"$id\": {\n            \"$pid\": {\n              \".write\": \"auth != null && (((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && root.child('users').child(auth.uid).child('group').val() === $gid) && !data.exists() && newData.child('by').val() === auth.uid\"\n            }\n          }\n        },\n        \"trash\": {\n          \"$id\": {\n            \".write\": \"auth != null && (((((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && root.child('users').child(auth.uid).child('group').val() === $gid) && !data.exists() && newData.exists() && newData.child('by').val() === auth.uid && root.child('users').child(auth.uid).child('del').val() === true) || (data.exists() && !newData.exists() && (root.child('admins').child(auth.uid).val() === true || ((((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && root.child('users').child(auth.uid).child('group').val() === $gid) && (data.child('by').val() === auth.uid || (root.child('users').child(auth.uid).child('role').val() === 'admin' && root.child('users').child(data.child('by').val()).child('group').val() === root.child('users').child(auth.uid).child('group').val()))))))\"\n          }\n        }\n      }\n    },\n    \"users\": {\n      \".read\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || root.child('users').child(auth.uid).child('role').val() === 'admin')\",\n      \"$uid\": {\n        \".read\": \"auth != null && auth.uid === $uid\",\n        \".write\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || (root.child('users').child(auth.uid).child('role').val() === 'admin' && data.child('role').val() === 'user' && (!newData.child('role').exists() || newData.child('role').val() === 'user') && data.child('group').val() === root.child('users').child(auth.uid).child('group').val() && newData.child('group').val() === data.child('group').val() && newData.child('expiresAt').val() <= root.child('users').child(auth.uid).child('expiresAt').val() && newData.child('editUntil').val() <= root.child('users').child(auth.uid).child('editUntil').val() && (!newData.child('add').val() || root.child('users').child(auth.uid).child('add').val() === true) && (!newData.child('edit').val() || root.child('users').child(auth.uid).child('edit').val() === true) && (!newData.child('del').val() || root.child('users').child(auth.uid).child('del').val() === true)) || (root.child('users').child(auth.uid).child('role').val() === 'admin' && !data.exists() && newData.child('role').val() === 'user' && newData.child('group').val() === root.child('users').child(auth.uid).child('group').val() && newData.child('blocked').val() === false && newData.child('expiresAt').val() <= root.child('users').child(auth.uid).child('expiresAt').val() && newData.child('editUntil').val() <= root.child('users').child(auth.uid).child('editUntil').val() && (!newData.child('add').val() || root.child('users').child(auth.uid).child('add').val() === true) && (!newData.child('edit').val() || root.child('users').child(auth.uid).child('edit').val() === true) && (!newData.child('del').val() || root.child('users').child(auth.uid).child('del').val() === true)))\",\n        \"lastLogin\": {\n          \".write\": \"auth != null && auth.uid === $uid && root.child('users').child($uid).exists()\"\n        },\n        \"loginCount\": {\n          \".write\": \"auth != null && auth.uid === $uid && root.child('users').child($uid).exists()\",\n          \".validate\": \"newData.isNumber()\"\n        },\n        \"name\": {\n          \".write\": \"auth != null && auth.uid === $uid && root.child('users').child($uid).exists()\",\n          \".validate\": \"newData.isString() && newData.val().length > 0 && newData.val().length <= 40\"\n        },\n        \"lastSeen\": {\n          \".write\": \"auth != null && auth.uid === $uid && root.child('users').child($uid).child('expiresAt').val() > now\"\n        }\n      }\n    },\n    \"book\": {\n      \".read\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || ((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now && !root.child('users').child(auth.uid).child('group').exists()))\",\n      \"meta\": {\n        \".write\": \"auth != null && root.child('admins').child(auth.uid).val() === true\"\n      },\n      \"vouchers\": {\n        \".write\": \"auth != null && root.child('admins').child(auth.uid).val() === true\",\n        \"$id\": {\n          \".write\": \"auth != null && (((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && !root.child('users').child(auth.uid).child('group').exists() && root.child('users').child(auth.uid).child('editUntil').val() > now && ((!data.exists() && newData.exists() && root.child('users').child(auth.uid).child('add').val() === true) || (data.exists() && newData.exists() && root.child('users').child(auth.uid).child('edit').val() === true) || (data.exists() && !newData.exists() && root.child('users').child(auth.uid).child('del').val() === true)))\",\n          \".validate\": \"newData.isString()\"\n        }\n      }\n    },\n    \"log\": {\n      \".read\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || ((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now && !root.child('users').child(auth.uid).child('group').exists()))\",\n      \"audit\": {\n        \"$id\": {\n          \".write\": \"auth != null && (root.child('admins').child(auth.uid).val() === true || (((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && !root.child('users').child(auth.uid).child('group').exists() && (newData.child('createdBy').val() === auth.uid || newData.child('editedBy').val() === auth.uid || newData.child('deletedBy').val() === auth.uid || newData.child('restoredBy').val() === auth.uid)))\"\n        }\n      },\n      \"hist\": {\n        \"$id\": {\n          \"$pid\": {\n            \".write\": \"auth != null && ((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && !root.child('users').child(auth.uid).child('group').exists() && !data.exists() && newData.child('by').val() === auth.uid\"\n          }\n        }\n      },\n      \"trash\": {\n        \"$id\": {\n          \".write\": \"auth != null && ((((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && !root.child('users').child(auth.uid).child('group').exists() && !data.exists() && newData.exists() && newData.child('by').val() === auth.uid && root.child('users').child(auth.uid).child('del').val() === true) || (data.exists() && !newData.exists() && (root.child('admins').child(auth.uid).val() === true || (((auth.token.email_verified === true || auth.token.email.endsWith('@diary.app')) && root.child('users').child(auth.uid).child('blocked').val() === false && root.child('users').child(auth.uid).child('expiresAt').val() > now) && !root.child('users').child(auth.uid).child('group').exists() && data.child('by').val() === auth.uid))))\"\n        }\n      }\n    }\n  }\n}";
const fb = firebase.initializeApp(FIREBASE_CONFIG, APP_ROLE);
const auth = fb.auth(), db = fb.database();

/* ---------- सहायक ---------- */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clean = v => String(v ?? '').trim().toLowerCase().replace(/[\s-]/g, '');
const digits = v => String(v ?? '').replace(/\D/g, '');
const real = e => !String(e).endsWith('@diary.app');
const left = t => t ? Math.max(0, Math.ceil((t - Date.now()) / 864e5)) : 0;
const when = t => t ? new Date(t).toLocaleString('en-IN', {day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}) : '—';
const ago = t => {
  if (!t) return 'कभी नहीं';
  const m = Math.floor((Date.now() - t) / 6e4);
  if (m < 1) return 'अभी';
  if (m < 60) return m + ' मिनट पहले';
  const h = Math.floor(m / 60);
  return h < 24 ? h + ' घंटे पहले' : when(t);
};
const dISO = ts => { if (!ts) return ''; const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const eod = s => s ? new Date(s + 'T23:59:59').getTime() : 0;
const stateOf = x => x.blocked ? '⛔ ब्लॉक' : (!x.expiresAt || x.expiresAt <= Date.now()) ? '🔒 लॉक (तारीख पूरी)' : '✅ सक्रिय · ' + left(x.expiresAt) + ' दिन';
const PERM = [['add', 'नई एंट्री (बनाना)'], ['edit', 'एडिट'], ['del', 'डिलीट']];
const perms = x => PERM.map(([k, n]) => (x[k] ? '✅ ' : '❌ ') + n).join(' · ') + (x.blocked ? ' · ⛔ ब्लॉक' : '');
const permBoxes = (p, x, cap) => PERM.map(([k, n]) =>
  `<label class="cpk"><input type="checkbox" id="perm-${p}-${k}" ${x[k] ? 'checked' : ''} ${cap && !cap[k] ? 'disabled' : ''}> ${n}</label>`).join('')
  + `<label class="cpk"><input type="checkbox" id="perm-${p}-blocked" ${x.blocked ? 'checked' : ''}> ⛔ ब्लॉक</label>`;
const readPerms = p => {
  const o = {};
  PERM.forEach(([k]) => { o[k] = !!($('perm-' + p + '-' + k) && $('perm-' + p + '-' + k).checked); });
  const b = $('perm-' + p + '-blocked');
  o.blocked = b ? !!b.checked : false;               // blocked हमेशा true/false के रूप में लिखा जाए
  return o;
};
const timeFields = p => ({expiresAt: eod($(p + 'X').value), editUntil: eod($(p + 'W').value)});
const dayBox = (id, ts, max) => `<input id="${id}" type="date" value="${ts ? dISO(ts) : ''}" ${max ? `max="${max}"` : ''}>`;
const B = () => $('fBody');
const busy = () => {
  const a = document.activeElement;
  return !!document.querySelector('dialog[open]') || (!!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
};
const isAdmin = () => !M && !!prof && prof.role === 'admin';
const inGroup = () => !M && !!prof && !!prof.group;
const lpOf = gid => gid ? 'glogs/' + gid : 'log';
const bpOf = gid => gid ? 'gbooks/' + gid : 'book';
const printHtml = (title, body) => {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  const d = f.contentDocument;
  d.open();
  d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:sans-serif;font-size:13px;color:#000;padding:8px}h2{margin:0 0 8px}table{border-collapse:collapse;width:100%;margin-top:8px}td,th{border:1px solid #888;padding:4px;text-align:left;vertical-align:top}</style></head><body>${body}</body></html>`);
  d.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 1500); }, 300);
};

const CSS = `
.cfull{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;margin:0;border:0;border-radius:0;padding:0;background:#f4f7fb;color:#102a4c;overflow:hidden;box-shadow:none}
.cfull[open]{display:flex;flex-direction:column}
.cfull::backdrop{background:#000}
.cfull .fh{display:flex;align-items:center;gap:10px;padding:10px 12px;padding-top:calc(10px + env(safe-area-inset-top,0px));background:#081e5a;color:#fff}
.cfull .fh b{font-size:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cfull .fback{background:#fff;color:#081e5a;border:0;border-radius:10px;padding:8px 12px;font-size:16px;font-weight:700;white-space:nowrap;flex:none}
.cfull .ftabs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;padding:8px;background:#e6edf6;flex:none}
.cfull .ftabs button{border:1px solid #d5dfec;background:#fff;color:#102a4c;border-radius:10px;padding:5px 3px;font-size:12px;font-weight:600;box-shadow:0 2px 5px #0000000d}
.cfull .ftabs button.on{background:#1f5f8b;color:#fff;border-color:#1f5f8b}
.cfull .fbody{flex:1;overflow:auto;padding:12px;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));-webkit-overflow-scrolling:touch;overscroll-behavior:auto}
.cfull h3{margin:6px 0 10px;font-size:20px}
.cfull h4{margin:16px 0 6px;font-size:17px}
.cfull label{display:block;font-size:14px;color:#3b4d63;margin:8px 0 2px}
.cfull input:not([type=checkbox]),.cfull select{width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px;background:#fff;color:#102a4c}
.cfull .cpk{display:inline-flex;align-items:center;gap:6px;margin:6px 12px 0 0;font-size:15px;color:#102a4c}
.cfull .cpk input{width:auto}
.cfull .rowb{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.cfull .rowb>*{flex:1 1 auto}
.cfull button.bt{font:inherit;font-size:15px;padding:10px 12px;border:1px solid #1f5f8b;border-radius:10px;background:#1f5f8b;color:#fff;cursor:pointer}
.cfull button.o{background:#fff;color:#1f5f8b}
.cfull button.d{background:#fff;color:#b91c1c;border-color:#b91c1c}
.cfull button.g{background:#eab840;color:#102a4c;border-color:#eab840;font-weight:700}
.cfull button:disabled{opacity:.5}
.cfull .ci{background:#fff;border:1px solid #dbe4ee;border-left:4px solid #e0a92e;border-radius:12px;padding:10px 12px;font-size:15px;line-height:1.6;margin:8px 0}
.cfull .sec{background:#fff;border:1px solid #dbe4ee;border-radius:12px;padding:10px 12px;margin:8px 0;font-size:15px;line-height:1.6}
.cfull .sec b{color:#081e5a}
.cfull .cs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.cfull .cs div{background:#fff;border:1px solid #dbe4ee;border-radius:12px;padding:8px 4px;text-align:center}
.cfull .cs b{display:block;font-size:21px}.cfull .cs small{color:#52658a;font-size:12px}
.cfull .cbar{display:flex;gap:8px;margin:8px 0}.cfull .cbar input,.cfull .cbar select{flex:1;min-width:0}.cfull .cbar button{flex:none}
.cfull .cu{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;text-align:left;background:#fff;color:#102a4c;border:1px solid #dbe4ee;border-radius:12px;padding:10px;margin:6px 0;cursor:pointer;font:inherit}
.cfull .cu small{display:block;color:#52658a;font-size:13px;line-height:1.4}
.cfull .chip{font-size:12px;padding:3px 8px;border-radius:12px;background:#e2e8f0;white-space:nowrap;color:#102a4c}
.cfull .tw{overflow-x:auto;background:#fff;border:1px solid #dbe4ee;border-radius:12px}
.cfull table{width:100%;border-collapse:collapse;font-size:14px;min-width:620px}
.cfull th,.cfull td{border-bottom:1px solid #e3eaf2;padding:8px;text-align:left;vertical-align:top;white-space:nowrap}
.cfull th{background:#eef4fa;font-weight:700}
.cfull tr.click{cursor:pointer}
.cfull .cerr{color:#b91c1c;min-height:18px;font-size:14px}
.cfull details{margin-top:6px}.cfull summary{cursor:pointer;color:#1f5f8b;font-weight:700}
.cfull .hl{font-size:14px;color:#3b4d63;padding:3px 0;border-bottom:1px dashed #dbe4ee}
.cnb{background:#fff;border:1px solid #cbd5e1;border-radius:14px;padding:10px 12px;margin:0 0 12px;box-shadow:0 2px 8px #0001;color:#102a4c;text-align:left}
.cnb-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14px;color:#52658a}
.cnb-row{display:flex;gap:8px;margin:6px 0}
.cnb-row input{flex:1;min-width:0;padding:9px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:17px;background:#fff;color:#102a4c}
.cnb-row button{border:0;border-radius:10px;background:#1f5f8b;color:#fff;padding:0 14px;font-size:15px}
.cnb-id{color:#52658a;font-size:13px;overflow-wrap:anywhere}
.cnb-sync{font-size:13px;white-space:nowrap}
#cBadge{font-size:15px}
#cNotice{width:min(420px,94vw);border:0;border-radius:16px;padding:16px;background:#fff;color:#102a4c;box-shadow:0 10px 36px #0007}
#cNotice::backdrop{background:#0007}
#cNotice h3{margin:0 0 8px;font-size:19px}
`;
document.head.appendChild(Object.assign(document.createElement('style'), {textContent: CSS}));

/* ---------- report/बैलेंस शीट में टच-स्क्रॉल: अंदर का हिस्सा खत्म हो तो पूरी स्क्रीन स्क्रॉल हो ---------- */
document.head.appendChild(Object.assign(document.createElement('style'), {id: 'c-scroll', textContent: `
.sc,.report-table-wrap,.w:has(table:not(.two)),.statement-period-menu,.ledger-list,.ledger-tx-scroll,.vh-body,.pkl,.sec-body{
  overscroll-behavior:auto!important;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y!important}
dialog.voucher-screen .vh-body,dialog#pk .pkl{overscroll-behavior:auto!important}
`}));

/* ---------- सिंक: मूल हिस्सा ---------- */
let me = null, prof = null, base = null, ready = false, timer, myName = '';
let connected = false, lastSync = 0, deferred = null, lastSig = '';
let pushing = false, queued = false;
const key = id => encodeURIComponent(id).replace(/\./g, '%2E');
const metaNow = () => { const {vouchers, ...rest} = S; return JSON.stringify({s: rest, items, org}); };
const mapNow = () => Object.fromEntries(S.vouchers.map(v => [key(v.id), JSON.stringify(v)]));
const keep = () => rawSet(BK, JSON.stringify(base));
const active = () => M || (prof && !prof.blocked && prof.expiresAt > Date.now());
const can = p => M || (active() && prof.editUntil > Date.now() && !!prof[p]);
const who = () => ({by: me.uid, byName: myName || (M ? 'मास्टर' : (prof && prof.name) || 'यूज़र')});
const summary = s => { try { const v = JSON.parse(s); return [v.date, v.type, v.amt].filter(x => x !== undefined && x !== '' && x !== null).join(' · '); } catch (e) { return ''; } };

function pendingCount() {
  if (!base || !S || !S.vouchers) return 0;
  const now = mapNow(); let n = 0;
  for (const k in now) if (base.v[k] !== now[k]) n++;
  for (const k in base.v) if (!(k in now)) n++;
  if (M && metaNow() !== base.m) n++;
  return n;
}

async function push() {
  if (!ready || !active()) return updateSync();
  if (pushing) { queued = true; return; }
  pushing = true;
  let denied = false;
  try {
    const now = mapNow(), up = {}, t = Date.now(), w = who();
    const hk = () => db.ref(LP + '/hist').push().key;
    for (const k in now) {
      if (base.v[k] === now[k]) continue;
      const isNew = !(k in base.v);
      if (!can(isNew ? 'add' : 'edit')) { denied = true; continue; }
      up[BP + '/vouchers/' + k] = now[k];
      up[LP + '/hist/' + k + '/' + hk()] = {...w, at: t, action: isNew ? 'create' : 'edit', summary: summary(now[k])};
      if (isNew) up[LP + '/audit/' + k] = {createdBy: w.by, createdByName: w.byName, createdAt: t};
      else {
        up[LP + '/audit/' + k + '/editedBy'] = w.by;
        up[LP + '/audit/' + k + '/editedByName'] = w.byName;
        up[LP + '/audit/' + k + '/editedAt'] = t;
      }
    }
    for (const k in base.v) {
      if (k in now) continue;
      if (!can('del')) { denied = true; continue; }
      up[BP + '/vouchers/' + k] = null;
      up[LP + '/trash/' + k] = {data: base.v[k], ...w, at: t};
      up[LP + '/hist/' + k + '/' + hk()] = {...w, at: t, action: 'delete', summary: summary(base.v[k])};
      up[LP + '/audit/' + k + '/deletedBy'] = w.by;
      up[LP + '/audit/' + k + '/deletedByName'] = w.byName;
      up[LP + '/audit/' + k + '/deletedAt'] = t;
    }
    if (M && metaNow() !== base.m) up[BP + '/meta'] = metaNow();
    if (Object.keys(up).length) await db.ref().update(up);
    const pre = BP + '/vouchers/';
    for (const p in up) {
      if (p.startsWith(pre)) {
        const k = p.slice(pre.length);
        if (up[p] === null) delete base.v[k]; else base.v[k] = up[p];
      }
    }
    if (up[BP + '/meta']) base.m = up[BP + '/meta'];
    keep(); lastSync = Date.now();
  } catch (e) { denied = denied || e.code === 'PERMISSION_DENIED'; }
  finally {
    pushing = false;
    updateSync();
    if (denied) { alert('आपको यह बदलाव करने की अनुमति नहीं है'); if (!M) pull(); }
    if (queued) { queued = false; push(); }
  }
}
safeStore.setItem = (k, v) => {
  const ok = rawSet(k, v);
  if (ready && KEYS.includes(k)) { clearTimeout(timer); timer = setTimeout(push, 600); }
  updateSync();
  return ok;
};

function apply(book) {
  const sig = JSON.stringify({m: book.meta || '', v: book.vouchers || {}});
  if (sig === lastSig) return;
  lastSig = sig;
  const m = book.meta, v = book.vouchers || {};
  if (m) {
    const d = JSON.parse(m);
    S = Object.assign(d.s, {vouchers: []}); items = d.items || []; org = d.org || {};
    rawSet('khata_items', JSON.stringify(items)); rawSet('khata_org', JSON.stringify(org));
  }
  S.vouchers = Object.values(v).map(x => JSON.parse(x)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  base = {m: m || '', v: {...v}}; _bm = null;
  rawSet(K, JSON.stringify(S)); keep(); render();
  lastSync = Date.now(); updateSync();
}
function flushDeferred() {
  if (deferred && !busy()) { const b = deferred; deferred = null; apply(b); }
}
setInterval(flushDeferred, 700);

const read = async () => (await db.ref(BP).once('value')).val() || {};
async function pull() { apply(await read()); }
function listen() {
  db.ref(BP).on('value', s => {
    const b = s.val(); if (!b) return;
    const same = base && b.meta === base.m && JSON.stringify(Object.entries(b.vouchers || {}).sort()) === JSON.stringify(Object.entries(base.v).sort());
    if (!same) { if (busy()) deferred = b; else apply(b); }
    ready = true; gate.style.display = 'none'; updateSync();
  }, () => stop('एक्सेस बंद है या तारीख पूरी हो गई। ऐप लॉक है, मास्टर/एडमिन से संपर्क करें'));
}
function wipe() {
  if (M) return;
  Object.keys(localStorage).filter(k => k.startsWith('u_')).forEach(k => localStorage.removeItem(k));
}
function stop(msg) {
  ready = false; listening = false; wipe(); db.ref(BP).off();
  say(esc(msg) + '<button class="b" onclick="cloudOut()">लॉगआउट</button>');
}
window.cloudOut = () => auth.signOut().then(() => { wipe(); localStorage.removeItem('diary_grp'); localStorage.setItem('diary_team', '0'); location.reload(); });

/* ---------- कनेक्शन स्थिति ---------- */
db.ref('.info/connected').on('value', s => { connected = s.val() === true; updateSync(); });
function syncText() {
  const n = pendingCount();
  if (!connected) return '🔴 ऑफ़लाइन' + (n ? ' · ' + n + ' बदलाव बाकी' : '');
  if (n) return '🟠 ' + n + ' बदलाव भेजे जा रहे हैं';
  return '🟢 सिंक ठीक है';
}
function updateSync() {
  sideOut();
  const col = !connected ? '#dc2626' : pendingCount() ? '#f97316' : '#16a34a';
  ['cNameBar', 'cBadge'].forEach(i => { const x = $(i); if (x) x.style.border = '2px solid ' + col; });
  const el = $('cnbSync'); if (el) el.textContent = syncText();
  const box = $('cSyncBox'); if (box) box.innerHTML = syncBox();
}
setInterval(updateSync, 1000);
const syncBox = () => `<div class="sec"><b>सिंक स्थिति</b><br>${esc(syncText())}<br>डेटा: ${esc(BP)}<br>आखिरी सिंक: ${esc(lastSync ? when(lastSync) : 'अभी नहीं')}</div>`;

/* ---------- लॉगिन ---------- */
const LS = 'last_' + APP_ROLE;
const msg = (t, ok) => { const el = $('cErr'); if (el) { el.textContent = t; el.style.color = ok ? '#15803d' : '#b91c1c'; } };
const ERR = {
  'auth/email-already-in-use': 'यह ईमेल पहले से रजिस्टर है',
  'auth/invalid-email': 'ईमेल सही नहीं लिखा है',
  'auth/weak-password': 'पासवर्ड कम से कम 6 अक्षर का रखें',
  'auth/network-request-failed': 'इंटरनेट बंद है',
  'auth/too-many-requests': 'बहुत बार कोशिश हुई, थोड़ी देर बाद करें',
  'auth/popup-blocked': 'पॉप-अप की अनुमति दें',
  'auth/popup-closed-by-user': 'Google विंडो बंद हो गई',
  'auth/operation-not-allowed': 'Firebase में Email/Password लॉगिन चालू नहीं है',
  'no-phone': 'इस मोबाइल नंबर से कोई खाता नहीं जुड़ा है',
  'no-group': 'ग्रुप नंबर सही नहीं है',
  'PERMISSION_DENIED': 'अनुमति नहीं है'
};
const CRED = 'ईमेल/मोबाइल या पासवर्ड सही नहीं है';
const fail = e => {
  const c = e && e.code;
  if (c && ERR[c]) return msg(ERR[c]);
  if (c && String(c).startsWith('auth/') && !String(c).includes('internal')) return msg(CRED);
  msg((e && e.message) || CRED);
};
async function resolveEmail(raw) {
  const v = clean(raw);
  if (v.includes('@')) return v;
  let d = digits(v);
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (/^\d{10}$/.test(d)) {
    const s = await db.ref('phones/' + d).once('value');
    if (!s.exists()) throw {code: 'no-phone'};
    return s.val();
  }
  return v + '@diary.app';
}
let BR = {};
try { BR = JSON.parse(localStorage.getItem('khata_brand')) || {}; } catch (e) {}
db.ref('public/brand').on('value', s => {
  BR = s.val() || {}; try { localStorage.setItem('khata_brand', JSON.stringify(BR)); } catch (e) {}
  if ($('cGo') && !$('cE').value && !$('cP').value && gate.style.display !== 'none') loginForm();
}, () => {});
const THEMES = {navy: '#081e5a', green: '#064e3b', maroon: '#5c0f1f', black: '#111827'};
const rgba = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;
const photoBox = b => `<div style="width:110px;height:110px;flex:none;overflow:hidden;border-radius:22px;margin:0 auto"><img id="pv" src="${esc(b.photo || 'icon-192.png')}" style="width:100%;height:100%;object-fit:cover;object-position:${+(b.px ?? 50)}% ${+(b.py ?? 50)}%;transform:scale(${+(b.zoom || 1)})"></div>`;
const brandHead = () => {
  const c = THEMES[BR.theme] || THEMES.navy, v = rgba(c, BR.wm ? 1 - (+BR.wmPct || 0) / 100 : 1);
  return `<div style="background:linear-gradient(${v},${v})${BR.wm ? `,url('${BR.wm}') center/cover` : ''};background-color:${c};color:#fff;padding:26px 14px 56px;text-align:center">
  <div style="width:116px;margin:0 auto 14px;border:3px solid #d4a53a;border-radius:25px">${photoBox(BR)}</div>
  <h2 style="margin:0;font-size:27px">${esc(BR.heading || 'Govind Account Diary')}</h2>${['welcome', 'tagline'].map(k => BR[k] ? `<div>${esc(BR[k])}</div>` : '').join('')}${BR.mobile ? `<div>📞 ${esc(BR.mobile)}</div>` : ''}</div>`;
};
const brandFoot = () => `<small>${['mobile', 'email', 'website', 'address'].map(k => BR[k] ? esc(BR[k]) : '').filter(Boolean).join(' · ')}</small>`;
function paint() { gate.style.background = THEMES[BR.theme] || THEMES.navy; }
const card = h => (paint(), say(`<style>.lw{align-self:stretch;flex:none;margin:-24px;padding:12px;min-height:100%;background:#eef2f8;color:#102a4c}.lc{position:relative;background:#fff;color:#102a4c;border-radius:24px;padding:24px 22px;max-width:420px;margin:-36px auto 0;text-align:left;box-shadow:0 10px 30px #0002}.lc input:not([type=checkbox]),.lc select,.lc button,.lc a,.lc summary{display:block;width:100%;box-sizing:border-box;padding:14px;margin:8px 0;border:1.5px solid #cbd5e1;border-radius:13px;background:#fff;color:#102a4c;font-size:16px;text-align:center;font-weight:600;text-decoration:none}.lc input:not([type=checkbox]){text-align:left;font-weight:400}.lc .g{background:linear-gradient(#f8d877,#e0a92e);border:0}.lc summary{border-style:dashed}.lc #cF{border:0;text-decoration:underline}.or{text-align:center;color:#7b8aa3;margin:10px 0}</style>
  <div class="lw">${brandHead()}<div class="lc">${h}<div id="cErr" role="alert" style="color:#b91c1c"></div></div><div style="text-align:center;font-size:13px;color:#52658a;margin-top:14px">${brandFoot()}<div>© ${esc(BR.heading || 'Govind Account Diary')}</div></div></div>`));
function dressLogin() {
  $('cE').insertAdjacentHTML('beforebegin', '<b>User ID / Email / Mobile</b>');
  $('cE').insertAdjacentHTML('afterend', `<select id="cDom"><option value="">@ ईमेल डोमेन चुनें</option>${['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'rediffmail.com'].map(d => `<option>${d}</option>`).join('')}</select>`);
  $('cDom').onchange = e => { const v = $('cE').value.split('@')[0].trim(); if (v && e.target.value) $('cE').value = v + '@' + e.target.value; e.target.value = ''; };
  $('cP').insertAdjacentHTML('beforebegin', '<b>Password</b>');
  $('cG').insertAdjacentHTML('beforebegin', '<div class="or">— or —</div>');
  const url = location.href.split(/[?#]/)[0], text = encodeURIComponent((BR.heading || 'Govind Account Diary') + ' ' + url);
  $('cL').outerHTML = `<details><summary>🔗 ऐप लिंक शेयर ▾</summary><a href="https://wa.me/?text=${text}" target="_blank" rel="noopener">WhatsApp</a><a href="sms:?body=${text}">SMS</a><button id="cCopy" type="button">लिंक कॉपी करें</button></details><div class="or">पहली बार आए हैं?</div>`;
  $('cCopy').onclick = () => navigator.clipboard.writeText(url).then(() => msg('लिंक कॉपी हो गया', true), () => prompt('यह लिंक कॉपी करें', url));
}

function loginForm() {
  card(`<h2>${esc(BR.signin || (M ? '👑 Master' : '👤 User') + ' लॉगिन')}</h2>
    <input id="cE" autocapitalize="none" autocomplete="username" placeholder="ईमेल या मोबाइल नंबर">
    <input id="cP" type="password" autocomplete="current-password" placeholder="पासवर्ड">
    <label><input id="cS" type="checkbox"> पासवर्ड देखें</label><br>
    <label><input id="cK" type="checkbox" checked> मुझे लॉगिन रखें</label>
    <button class="g" id="cGo">Sign in</button>
    <button id="cF">पासवर्ड भूल गए? (ईमेल पर रीसेट लिंक)</button>
    <button id="cG">G  Google से Sign in</button>
    ${M || BR.regOpen === false ? '' : '<button id="cApp">📝 ग्रुप में आवेदन करें (ईमेल, पासवर्ड, ग्रुप नंबर)</button>'}
    <button id="cL">🔗 ऐप लिंक शेयर</button><a href="${esc(BR.apk || APP_ROLE + '.apk')}" download>📱 Android ऐप (APK) डाउनलोड</a>
    <button id="cClose">बंद करें, बिना लॉगिन चलाएँ</button>
    <small>${esc(localStorage.getItem(LS) || '')}</small>`);
  const persist = () => auth.setPersistence(firebase.auth.Auth.Persistence[$('cK').checked ? 'LOCAL' : 'SESSION']);
  const run = f => async () => { msg(''); try { await persist(); await f(); } catch (e) { fail(e); } };
  $('cS').onchange = () => { $('cP').type = $('cS').checked ? 'text' : 'password'; };
  $('cGo').onclick = run(async () => {
    const e = await resolveEmail($('cE').value);
    await auth.signInWithEmailAndPassword(e, $('cP').value);
  });
  $('cG').onclick = () => { auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(fail); };
  $('cF').onclick = async () => {
    const raw = $('cE').value;
    if (!raw.trim()) return msg('पहले अपना ईमेल या मोबाइल नंबर लिखें');
    try {
      const e = await resolveEmail(raw);
      if (!real(e)) return msg('यह पुराने User ID वाला खाता है। Master से कहकर ईमेल जुड़वाएँ।');
      await auth.sendPasswordResetEmail(e);
      msg('रीसेट लिंक भेज दिया गया है। Inbox और Spam दोनों देखें।', true);
    } catch (e) { fail(e); }
  };
  dressLogin();
  if ($('cApp')) $('cApp').onclick = applyForm;
  $('cClose').onclick = () => { document.activeElement.blur(); gate.style.display = 'none'; };
}

/* नया आवेदन: ईमेल, पासवर्ड, नाम, मोबाइल और ग्रुप नंबर। मंज़ूरी ग्रुप एडमिन या Master देगा */
function applyForm() {
  card(`<h3>ग्रुप में आवेदन</h3>
    <input id="fN" placeholder="आपका नाम">
    <input id="fE" type="email" autocapitalize="none" placeholder="ईमेल (लॉगिन और रीसेट के लिए)">
    <input id="fP" type="password" placeholder="पासवर्ड (कम से कम 6)">
    <input id="fM" type="tel" inputmode="numeric" maxlength="10" placeholder="मोबाइल नंबर (10 अंक)">
    <input id="fG" inputmode="numeric" maxlength="6" placeholder="ग्रुप नंबर (6 अंक)">
    <button class="g" id="fGo">आवेदन भेजें</button>
    <button id="fBack">← वापस लॉगिन</button>`);
  $('fBack').onclick = loginForm;
  $('fGo').onclick = async () => {
    const name = $('fN').value.trim(), email = clean($('fE').value), pw = $('fP').value, mob = digits($('fM').value), code = digits($('fG').value);
    if (!name) return msg('नाम लिखें');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return msg('सही ईमेल लिखें');
    if (pw.length < 6) return msg('पासवर्ड कम से कम 6 अक्षर का रखें');
    if (mob && !/^\d{10}$/.test(mob)) return msg('मोबाइल नंबर 10 अंक का लिखें');
    if (!/^\d{6}$/.test(code)) return msg('ग्रुप नंबर 6 अंक का लिखें');
    try {
      const gs = await db.ref('groupCodes/' + code).once('value');
      if (!gs.exists()) throw {code: 'no-group'};
      const gid = gs.val();
      const c = await auth.createUserWithEmailAndPassword(email, pw);
      const r = {name, email, mobile: mob, groupId: gid, at: Date.now()};
      await db.ref().update({['groups/' + gid + '/requests/' + c.user.uid]: {name, email, mobile: mob, at: r.at}, ['requests/' + c.user.uid]: r});
      await c.user.sendEmailVerification();
      msg('आवेदन भेज दिया। ईमेल वेरिफ़ाई करें (Inbox/Spam)। मंज़ूरी मिलने पर ऐप खुल जाएगा।', true);
    } catch (e) { fail(e); }
  };
}
function verifyScreen(u) {
  card(`<h3>ईमेल वेरिफ़ाई करें</h3><p>${esc(u.email)} पर आए लिंक को दबाएँ। लिंक न मिले तो Spam देखें या दोबारा भेजें।</p>
    <button class="g" id="vOk">मैंने वेरिफ़ाई कर लिया</button><button id="vRe">लिंक दोबारा भेजें</button><button onclick="cloudOut()">लॉगआउट</button>`);
  $('vOk').onclick = () => u.reload().then(() => u.getIdToken(true)).then(() => auth.currentUser.emailVerified ? location.reload() : msg('अभी वेरिफ़ाई नहीं हुआ')).catch(fail);
  $('vRe').onclick = () => u.sendEmailVerification().then(() => msg('लिंक भेज दिया', true)).catch(fail);
}
/* जिसका खाता है पर यूज़र-प्रोफ़ाइल नहीं: उसकी आवेदन-स्थिति दिखे */
async function applyScreen() {
  let r = null;
  try { r = (await db.ref('requests/' + me.uid).once('value')).val(); } catch (e) {}
  if (r) {
    card(`<h3>आवेदन जमा है ⏳</h3><p>${esc(r.name)}, आपका आवेदन मिल गया है। ग्रुप एडमिन या Master मंज़ूरी देंगे। मंज़ूरी के बाद यही ऐप अपने-आप खुल जाएगा।</p>
      <button id="aRe">स्थिति फिर देखें</button><button onclick="cloudOut()">लॉगआउट</button>`);
    $('aRe').onclick = () => location.reload();
    return;
  }
  if (BR.regOpen === false) return card(`<h3>रजिस्ट्रेशन अभी बंद है</h3><button onclick="cloudOut()">लॉगआउट</button>`);
  card(`<h3>ग्रुप नंबर से आवेदन करें</h3>
    <input id="aG" inputmode="numeric" maxlength="6" placeholder="ग्रुप नंबर (6 अंक)">
    <input id="aN" placeholder="आपका नाम"><input id="aM" type="tel" inputmode="numeric" placeholder="मोबाइल नंबर (10 अंक)">
    <button class="g" id="aGo">अनुरोध भेजें</button><button onclick="cloudOut()">लॉगआउट</button>`);
  $('aGo').onclick = async () => {
    const code = digits($('aG').value), name = $('aN').value.trim(), mob = digits($('aM').value);
    if (!name) return msg('नाम लिखें');
    if (!/^\d{6}$/.test(code)) return msg('ग्रुप नंबर 6 अंक का लिखें');
    try {
      const gs = await db.ref('groupCodes/' + code).once('value');
      if (!gs.exists()) throw {code: 'no-group'};
      const gid = gs.val();
      await db.ref().update({['groups/' + gid + '/requests/' + me.uid]: {name, email: me.email, mobile: mob, at: Date.now()},
        ['requests/' + me.uid]: {name, email: me.email, mobile: mob, groupId: gid, at: Date.now()}});
      location.reload();
    } catch (e) { msg(ERR[e.code] || e.message); }
  };
}

/* ---------- मूवेबल बटन ---------- */
const POS = 'badge_pos_' + APP_ROLE;
const BADGE_CSS = 'position:absolute;z-index:9000;border:2px solid #16a34a;border-radius:999px;padding:8px 16px;background:linear-gradient(135deg,#1e3a8a,#081e5a);color:#fff;font:inherit;font-size:14px;font-weight:700;letter-spacing:.3px;box-shadow:0 6px 16px #081e5a55;touch-action:none;cursor:grab;max-width:70vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
function place(b) {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(POS)); } catch (e) {}
  if (p && typeof p.x === 'number') {
    b.style.right = 'auto';
    b.style.left = clamp(p.x, 0, innerWidth - 60) + 'px';
    b.style.top = clamp(p.y, 0, document.documentElement.scrollHeight - 40) + 'px';
  } else {
    b.style.right = '8px';
    b.style.top = 'calc(env(safe-area-inset-top,0px) + 62px)';
  }
}
function drag(el, tap) {
  let d = null, mv = false;
  el.addEventListener('pointerdown', e => {
    const r = el.getBoundingClientRect();
    d = {sx: e.clientX, sy: e.clientY, l: r.left + scrollX, t: r.top + scrollY}; mv = false;
    el.setPointerCapture && el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if (!d) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (Math.abs(dx) + Math.abs(dy) > 8) mv = true;
    if (mv) {
      el.style.right = 'auto';
      el.style.left = clamp(d.l + dx, 0, innerWidth - el.offsetWidth) + 'px';
      el.style.top = clamp(d.t + dy, 0, document.documentElement.scrollHeight - el.offsetHeight) + 'px';
    }
  });
  el.addEventListener('pointermove', () => sideOut());
  el.addEventListener('pointerup', () => {
    if (!d) return;
    if (mv) { const r = el.getBoundingClientRect(); try { localStorage.setItem(POS, JSON.stringify({x: r.left + scrollX, y: r.top + scrollY})); } catch (e) {} }
    else tap();
    d = null;
  });
  el.addEventListener('pointercancel', () => { d = null; });
  el.addEventListener('click', e => { if (e.detail === 0) tap(); });
}
const openAction = () => !me ? loginForm() : M ? openMaster() : openMine();
function badge(text) {
  let b = $('cBadge');
  if (!b) {
    b = document.createElement('button'); b.id = 'cBadge'; b.type = 'button';
    b.style.cssText = BADGE_CSS;
    document.body.appendChild(b);
    place(b);
    drag(b, openAction);
  }
  if (b.textContent !== text) b.textContent = text;
}
window.addEventListener('resize', () => { const b = $('cBadge'); if (b && b.style.right === 'auto') place(b); });

function status() {
  if (!active()) return stop('आपका एक्सेस बंद है या तारीख पूरी हो गई। ऐप लॉक है।');
  const days = Math.ceil((prof.expiresAt - Date.now()) / 864e5);
  badge('👤 ' + (prof.name || 'मेरा खाता') + ' · ' + days + ' दिन');
}

/* ---------- डैशबोर्ड का नाम-बॉक्स ---------- */
function idText() {
  if (M) return 'Master ID: ' + (me ? me.email || me.uid : '');
  return 'ID (ईमेल): ' + ((prof && prof.email) || (me && me.email) || '') + (prof && prof.mobile ? ' · मोबाइल: ' + prof.mobile : '') + (isAdmin() ? ' · एडमिन' : '') + (inGroup() ? ' · ग्रुप ' + prof.group : '');
}
const askOut = () => { const n = pendingCount(); if (confirm(n ? n + ' बदलाव अभी भेजे नहीं गए हैं। फिर भी लॉगआउट करें?' : 'लॉगआउट करें?')) cloudOut(); };
function outBtn(parent, id) {
  if (!parent) return;
  let b = document.getElementById(id);
  if (!me) { if (b) b.remove(); return; }
  if (b && parent.lastElementChild === b) return;
  if (!b) {
    b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = '🚪 लॉगआउट'; b.onclick = askOut;
    b.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin:16px 0;padding:13px;border:1px solid #fecaca;border-radius:14px;background:#fff;color:#b91c1c;font:inherit;font-size:16px;font-weight:700;box-shadow:0 3px 10px #0001';
  }
  parent.appendChild(b);
}
function sideOut() {}
function nameBar() {
  sideOut();
  outBtn(document.querySelector('.dash-wrap'), 'cOutDash');
  outBtn(document.getElementById('nav'), 'cOutNav');
  if (M) return;
  const wrap = document.querySelector('.dash-wrap');
  let bar = document.getElementById('cNameBar');
  if (!wrap || !me) { if (bar) bar.remove(); return; }
  if (bar && wrap.contains(bar)) return;
  if (bar) bar.remove();
  bar = document.createElement('div'); bar.id = 'cNameBar'; bar.className = 'cnb';
  bar.innerHTML = `<div class="cnb-top"><span>${M ? '👑 मास्टर का नाम' : '👤 आपका नाम'}</span><span id="cnbSync" class="cnb-sync"></span></div>
    <div class="cnb-row"><input id="cnbName" maxlength="40" placeholder="${M ? 'मास्टर का नाम' : 'अपना नाम लिखें'}"><button id="cnbSave" type="button">सेव</button></div>
    <div class="cnb-id">${esc(idText())}</div>`;
  wrap.insertBefore(bar, wrap.firstChild);
  $('cnbName').value = myName || '';
  $('cnbSave').onclick = saveName;
  updateSync();
}
let mutQueued = false;
new MutationObserver(() => {
  if (mutQueued) return;
  mutQueued = true;
  requestAnimationFrame(() => { mutQueued = false; nameBar(); });
}).observe(document.body, {childList: true, subtree: true});

async function saveName() {
  const n = ($('cnbName').value || '').trim();
  if (!n) return alert('नाम लिखें');
  try {
    if (M) await db.ref('profile/' + me.uid).update({name: n});
    else await db.ref('users/' + me.uid + '/name').set(n);
    myName = n;
    if (prof) prof.name = n;
    badge(M ? '👑 ' + n : '👤 ' + n);
    alert('नाम सेव हो गया');
  } catch (e) { alert('सेव नहीं हुआ: ' + e.message); }
}

/* ---------- लास्ट सीन ---------- */
let hbPath = null, hbTimer = null, hbBound = false;
function heartbeat(path) {
  hbPath = path;
  const beat = () => { if (hbPath && active()) db.ref(hbPath).set(Date.now()).catch(() => {}); };
  clearInterval(hbTimer); beat(); hbTimer = setInterval(beat, 2 * 6e4);
  if (!hbBound) { hbBound = true; document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); }); }
}

/* ---------- नई रिक्वेस्ट की सूचना (एडमिन/Master के लिए) ---------- */
let notifyOn = false;
function watchRequests() {
  const ref = M ? db.ref('requests') : (isAdmin() ? db.ref('groups/' + prof.group + '/requests') : null);
  if (!ref) return;
  let initial = true;
  ref.once('value', () => { initial = false; });
  ref.on('child_added', s => { if (!initial) notify(s.key, s.val()); });
}
function notify(uid, r) {
  const gname = r.groupId ? ' (ग्रुप ' + r.groupId + ')' : '';
  let d = $('cNotice');
  if (!d) { d = document.createElement('dialog'); d.id = 'cNotice'; document.body.appendChild(d); }
  d.innerHTML = `<h3>🔔 नई ग्रुप रिक्वेस्ट</h3><p>${esc(r.name)} · ${esc(r.email)} · ${esc(r.mobile || 'मोबाइल नहीं')}${esc(gname)}</p>
    <div class="rowb" style="display:flex;gap:8px"><button class="bt" id="nOpen" style="flex:1;font:inherit;padding:10px;border:1px solid #1f5f8b;background:#1f5f8b;color:#fff;border-radius:10px">देखें / मंज़ूर करें</button>
    <button id="nLater" style="flex:1;font:inherit;padding:10px;border:1px solid #cbd5e1;background:#fff;border-radius:10px">बाद में</button></div>`;
  if (!d.open) d.showModal();
  $('nOpen').onclick = () => { d.close(); openMine(); setTimeout(() => goTab('req'), 50); };
  $('nLater').onclick = () => d.close();
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification('नई ग्रुप रिक्वेस्ट', {body: r.name + ' · ' + r.email}); } catch (e) {}
  }
}

/* ---------- लॉगिन स्टेट ---------- */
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
    if (M) {
      BP = 'book'; LP = 'log';
      gate.style.display = 'none'; badge('👑 ' + (myName || 'मास्टर'));
      ready = false;
      await new Promise(done => { const h = s => { if (s.val()) { db.ref('.info/connected').off('value', h); done(); } }; db.ref('.info/connected').on('value', h); });
      if ((await db.ref('admins/' + me.uid).once('value')).val() !== true)
        return location.replace('user.html');
      const pr = (await db.ref('profile/' + me.uid).once('value')).val() || {};
      myName = pr.name || ''; badge('👑 ' + (myName || 'मास्टर'));
      db.ref('profile/' + me.uid + '/lastLogin').set(Date.now()).catch(() => {});
      db.ref('profile/' + me.uid + '/loginCount').transaction(n => (n || 0) + 1).catch(() => {});
      heartbeat('profile/' + me.uid + '/lastSeen');
      try { base = JSON.parse(safeStore.getItem(BK)); } catch (e) {}
      if (!base) {
        const book = await read();
        if (book.meta) {
          if (!confirm('क्लाउड का डेटा इस फ़ोन के डेटा की जगह लेगा। जारी रखें?')) return cloudOut();
          apply(book);
        } else base = {m: '', v: {}};
      }
      ready = true; await push(); listen(); watchRequests();
    } else {
      try { prof = JSON.parse(safeStore.getItem('khata_prof')); } catch (e) {}
      myName = (prof && prof.name) || '';
      let loginMarked = false, pathsSet = false;
      db.ref('users/' + me.uid).on('value', async s => {
        prof = s.val();
        if (!prof) return applyScreen();
        const want = prof.group || '';
        const seen = localStorage.getItem('diary_grp');
        if (seen !== null && seen !== want) {          // ग्रुप बदला: पुराना डेटा हटाकर नया खाता खोलें
          wipe(); localStorage.setItem('diary_grp', want); return location.reload();
        }
        localStorage.setItem('diary_grp', want);
        BP = bpOf(prof.group); LP = lpOf(prof.group);
        myName = prof.name || '';
        safeStore.setItem('khata_prof', JSON.stringify(prof));
        status();
        if (!loginMarked) {
          loginMarked = true;
          db.ref('users/' + me.uid + '/lastLogin').set(Date.now()).catch(() => {});
          db.ref('users/' + me.uid + '/loginCount').transaction(n => (n || 0) + 1).catch(() => {});
        }
        if (active()) heartbeat('users/' + me.uid + '/lastSeen');
        if (!pathsSet) {
          pathsSet = true;
          if (active() && !listening) {
            listening = true;
            try { base = JSON.parse(safeStore.getItem(BK)); } catch (e) {}
            ready = !!base;
            say('डेटा लोड हो रहा है…');
            listen();
            if (isAdmin()) watchRequests();
          }
        }
      }, () => stop('एक्सेस नहीं है'));
      setInterval(() => prof && status(), 60000);
    }
  } catch (e) { stop('क्लाउड से जुड़ नहीं पाया: ' + e.message); }
});

/* ---------- पूरी स्क्रीन पॉप-अप ---------- */
let TABS = {};
function openFull(title, tabs, first) {
  let f = $('cFull');
  if (!f) {
    f = document.createElement('dialog'); f.id = 'cFull'; f.className = 'cfull';
    f.addEventListener('close', flushDeferred);
    document.body.appendChild(f);
  }
  TABS = tabs;
  f.innerHTML = `<div class="fh"><button class="fback" id="fBack" type="button">← डैशबोर्ड</button><b>${esc(title)}</b></div>
    <div class="ftabs">${Object.entries(tabs).map(([k, t]) => `<button type="button" data-t="${k}">${t[0]}</button>`).join('')}</div>
    <div class="fbody" id="fBody"></div>
    <div style="display:flex;gap:8px;flex:none;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px));background:#e6edf6"><button class="bt" id="fBack2" type="button" style="flex:1">← डैशबोर्ड</button><button class="bt d" id="fOut" type="button" style="flex:1">🚪 लॉगआउट</button></div>`;
  $('fBack').onclick = $('fBack2').onclick = closeFull;
  $('fOut').onclick = askOut;
  f.querySelectorAll('[data-t]').forEach(b => b.onclick = () => goTab(b.dataset.t));
  if (!f.open) f.showModal();
  goTab(first);
}
function goTab(k) {
  document.querySelectorAll('#cFull [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === k));
  TABS[k][1]();
  B().scrollTop = 0;
}
function closeFull() { const f = $('cFull'); if (f && f.open) f.close(); flushDeferred(); }

/* ---------- Master पैनल ---------- */
function openMaster() {
  openFull('👑 ' + (myName || 'मास्टर') + ' · पैनल', {
    list: ['👥 सभी यूज़र', tabList],
    set: ['⚙️ अकाउंट सेटिंग', tabSet],
    req: ['🔔 रिक्वेस्ट', tabReq],
    groups: ['🏷 ग्रुप / एडमिन बनाएँ', tabGroups],
    auth: ['🔐 अनुमति', tabAuth],
    create: ['➕ यूज़र बनाएँ', tabCreate],
    history: ['📜 हिस्ट्री', tabHistory],
    trash: ['🗑 ट्रैश', tabTrash],
    help: ['🛠 सिंक व समस्या', tabHelp]
  }, 'list');
}
function openMine() {
  const t = {
    me: ['👤 मेरी जानकारी', tabMe]
  };
  if (isAdmin()) { t.group = ['👥 मेरा ग्रुप (एडमिन)', tabGroupAdmin]; t.req = ['🔔 रिक्वेस्ट', tabReq]; }
  else if (inGroup()) t.group = ['👥 मेरा ग्रुप', tabGroupMember];
  t.history = ['📜 हिस्ट्री', tabHistory];
  t.trash = ['🗑 ट्रैश', tabTrash];
  t.help = ['🛠 सिंक व समस्या', tabHelp];
  openFull('👤 ' + (prof && prof.name ? prof.name : 'मेरी जानकारी'), t, 'me');
}

/* सक्रियता: किसने कितनी एंट्री बनाई/बदली/डिलीट की, और कब */
async function activity(uid, lp) {
  const [h, a] = await Promise.all([db.ref(lp + '/hist').once('value'), db.ref(lp + '/audit').once('value')]);
  const hist = h.val() || {}, list = [];
  const c = {create: 0, edit: 0, delete: 0, restore: 0};
  for (const k in hist) for (const pid in hist[k]) {
    const e = hist[k][pid];
    if (e.by !== uid) continue;
    c[e.action] = (c[e.action] || 0) + 1;
    list.push({...e, key: k});
  }
  list.sort((x, y) => (y.at || 0) - (x.at || 0));
  return {c, list, audit: a.val() || {}};
}
const ACT = {create: '➕ बनाई', edit: '✏️ बदली', delete: '🗑 डिलीट', restore: '♻️ रिस्टोर'};

/* ---------- Master: सभी यूज़र ---------- */
async function tabList() {
  B().innerHTML = '<p>लोड हो रहा है…</p>';
  try {
    const [u, r, g] = await Promise.all([db.ref('users').once('value'), db.ref('requests').once('value'), db.ref('groups').once('value')]);
    const gi = g.val() || {};
    const users = Object.entries(u.val() || {}).sort((a, b) => String(a[1].name).localeCompare(String(b[1].name), 'hi'));
    const reqs = Object.entries(r.val() || {}), now = Date.now();
    const cnt = f => users.filter(([, x]) => f(x)).length;
    const gname = id => id ? ((gi[id] && gi[id].info && gi[id].info.name) || id) : '—';
    B().innerHTML = `
      <div class="cs">
        <div><b>${users.length}</b><small>कुल यूज़र</small></div>
        <div><b>${cnt(x => !x.blocked && x.expiresAt > now)}</b><small>सक्रिय</small></div>
        <div><b>${cnt(x => x.lastSeen && now - x.lastSeen < 5 * 6e4)}</b><small>अभी ऑनलाइन</small></div>
        <div><b>${cnt(x => !x.blocked && !(x.expiresAt > now))}</b><small>लॉक</small></div>
        <div><b>${cnt(x => x.blocked)}</b><small>ब्लॉक</small></div>
        <div><b>${reqs.length}</b><small>रिक्वेस्ट</small></div>
      </div>
      <div class="cbar"><input id="lQ" placeholder="खोजें: नाम, ईमेल, मोबाइल, ग्रुप"><button class="bt" id="lCsv" type="button">📥 CSV</button><button class="bt o" id="lPrint" type="button">🖨 प्रिंट</button></div>
      <div class="tw"><table><thead><tr>
        <th>नाम</th><th>ईमेल / ID</th><th>मोबाइल</th><th>भूमिका / ग्रुप</th><th>स्थिति</th><th>लॉगिन बार</th><th>आखिरी लॉगिन</th><th>लास्ट सीन</th><th>अनुमति</th>
      </tr></thead><tbody id="lBody">
        ${users.map(([id, x]) => `<tr class="click" data-id="${esc(id)}" data-s="${esc((x.name + ' ' + x.email + ' ' + (x.mobile || '') + ' ' + gname(x.group)).toLowerCase())}">
          <td>${esc(x.name)}</td><td>${esc(x.email)}</td><td>${esc(x.mobile || '—')}</td>
          <td>${esc(x.role === 'admin' ? '👑 एडमिन · ' : (x.group ? 'सदस्य · ' : ''))}${esc(x.group ? gname(x.group) : 'मुख्य खाता')}</td>
          <td>${esc(stateOf(x))}</td><td>${x.loginCount || 0}</td><td>${esc(when(x.lastLogin))}</td><td>${esc(ago(x.lastSeen))}</td><td>${esc(perms(x))}</td></tr>`).join('') || '<tr><td colspan="9">कोई यूज़र नहीं है</td></tr>'}
      </tbody></table></div>`;
    $('lQ').oninput = () => {
      const q = $('lQ').value.trim().toLowerCase();
      document.querySelectorAll('#lBody tr[data-s]').forEach(tr => tr.style.display = tr.dataset.s.includes(q) ? '' : 'none');
    };
    $('lCsv').onclick = () => exportCsv(users, gi);
    $('lPrint').onclick = () => printHtml('सभी यूज़र', `<h2>सभी यूज़र · ${new Date().toLocaleString('en-IN')}</h2><table><tr><th>नाम</th><th>ईमेल</th><th>मोबाइल</th><th>ग्रुप</th><th>स्थिति</th><th>लॉगिन बार</th><th>आखिरी लॉगिन</th><th>लास्ट सीन</th><th>अनुमति</th></tr>${users.map(([, x]) => `<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td>${esc(x.mobile || '')}</td><td>${esc(x.group ? gname(x.group) : 'मुख्य')}</td><td>${esc(stateOf(x))}</td><td>${x.loginCount || 0}</td><td>${esc(when(x.lastLogin))}</td><td>${esc(when(x.lastSeen))}</td><td>${esc(perms(x))}</td></tr>`).join('')}</table>`);
    document.querySelectorAll('#lBody tr[data-id]').forEach(tr => tr.onclick = () => showDetail(tr.dataset.id));
  } catch (e) { B().innerHTML = '<p>Firebase में नए Rules Publish करें। लोड नहीं हो पाया: ' + esc(e.message) + '</p>'; }
}
function exportCsv(users, gi) {
  const head = ['नाम', 'ईमेल', 'मोबाइल', 'ग्रुप', 'भूमिका', 'स्थिति', 'लॉगिन बार', 'आखिरी लॉगिन', 'लास्ट सीन', 'नई एंट्री', 'एडिट', 'डिलीट', 'ब्लॉक', 'बनाया गया'];
  const rows = users.map(([, x]) => [x.name, x.email, x.mobile || '', x.group ? ((gi[x.group] && gi[x.group].info && gi[x.group].info.name) || x.group) : '', x.role === 'admin' ? 'एडमिन' : 'यूज़र', stateOf(x), x.loginCount || 0, when(x.lastLogin), when(x.lastSeen), x.add ? 'हाँ' : 'नहीं', x.edit ? 'हाँ' : 'नहीं', x.del ? 'हाँ' : 'नहीं', x.blocked ? 'हाँ' : 'नहीं', when(x.createdAt)]);
  const csv = [head, ...rows].map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], {type: 'text/csv;charset=utf-8'}));
  a.download = 'users-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
}

/* एक यूज़र का पूरा विवरण, गतिविधि और प्रिंट */
async function showDetail(id) {
  B().innerHTML = '<p>लोड हो रहा है…</p>';
  const x = (await db.ref('users/' + id).once('value')).val();
  if (!x) { B().innerHTML = '<p>यूज़र नहीं मिला</p>'; return; }
  const lp = lpOf(x.group);
  const act = await activity(id, lp);
  const gi = x.group ? ((await db.ref('groups/' + x.group + '/info').once('value')).val() || {}) : {};
  B().innerHTML = `<button class="bt o" id="dBack" type="button">← सभी यूज़र पर वापस</button>
    <h3>👤 ${esc(x.name)}</h3>
    <div class="ci">
      स्थिति: ${esc(stateOf(x))}<br>
      भूमिका: ${esc(x.role === 'admin' ? 'एडमिन' : 'यूज़र')} · ग्रुप: ${esc(x.group ? (gi.name || x.group) : 'मुख्य खाता')}<br>
      अनुमति (दिया गया): ${esc(perms(x))}<br>
      ईमेल / ID: ${esc(x.email)} · मोबाइल: ${esc(x.mobile || 'नहीं जुड़ा')}<br>
      पंजीकरण: ${esc(when(x.createdAt))}<br>
      एक्सेस तक: ${esc(x.expiresAt ? dISO(x.expiresAt) : '—')} · एंट्री तक: ${esc(x.editUntil ? dISO(x.editUntil) : 'बंद')}<br>
      कुल लॉगिन: ${x.loginCount || 0} बार · आखिरी लॉगिन: ${esc(when(x.lastLogin))}<br>
      लास्ट सीन: ${esc(when(x.lastSeen))} (${esc(ago(x.lastSeen))})<br>
      एंट्री: बनाई ${act.c.create} · बदली ${act.c.edit} · डिलीट ${act.c.delete} · रिस्टोर ${act.c.restore}
    </div>
    <div class="rowb"><button class="bt o" id="dPrint" type="button">🖨 इस यूज़र की प्रिंट</button></div>
    <h4>इस यूज़र की एंट्री (नवीनतम पहले)</h4>
    <div class="tw"><table><thead><tr><th>कब</th><th>क्या किया</th><th>एंट्री</th></tr></thead><tbody>
      ${act.list.slice(0, 200).map(e => `<tr><td>${esc(when(e.at))}</td><td>${esc(ACT[e.action] || e.action)}</td><td>${esc(e.summary || '')}</td></tr>`).join('') || '<tr><td colspan="3">कोई एंट्री नहीं</td></tr>'}
    </tbody></table></div>
    <h4>बदलाव करें</h4>
    <label>नाम</label><input id="eN" value="${esc(x.name)}">
    <label>मोबाइल नंबर (10 अंक, खाली छोड़ें तो हटेगा)</label><input id="eM" type="tel" inputmode="numeric" maxlength="10" value="${esc(x.mobile || '')}">
    <label>एक्सेस कब तक (कैलेंडर से)</label>${dayBox('eX', x.expiresAt)}
    <label>एंट्री करने की आख़िरी तारीख (कैलेंडर से, खाली = एंट्री बंद)</label>${dayBox('eW', x.editUntil)}
    <div style="margin-top:8px">${permBoxes('e', x)}</div>
    <div class="rowb"><button class="bt" id="eSave" type="button">सेव करें</button></div>
    <h4>अन्य</h4>
    <div class="rowb"><button class="bt o" id="eReset" type="button">📧 पासवर्ड रीसेट ईमेल</button><button class="bt d" id="eDel" type="button">एक्सेस हटाएँ</button></div>`;
  $('dBack').onclick = () => goTab('list');
  $('dPrint').onclick = () => printUser(x, id, act, gi);
  $('eSave').onclick = async () => {
    try {
      const mob = digits($('eM').value);
      if (mob && !/^\d{10}$/.test(mob)) return alert('मोबाइल नंबर 10 अंक का लिखें');
      if (mob && mob !== x.mobile) {
        const s = await db.ref('phones/' + mob).once('value');
        if (s.exists() && s.val() !== x.email) return alert('यह मोबाइल किसी और यूज़र को जुड़ा है');
      }
      await db.ref('users/' + id).update({name: $('eN').value.trim() || x.name, mobile: mob || null, ...timeFields('e'), ...readPerms('e')});
      if (x.mobile && x.mobile !== mob) await db.ref('phones/' + x.mobile).remove();
      if (mob) await db.ref('phones/' + mob).set(x.email);
      alert('सेव हो गया'); showDetail(id);
    } catch (e) { alert(e.message); }
  };
  $('eReset').onclick = () => auth.sendPasswordResetEmail(x.email)
    .then(() => alert('रीसेट लिंक ' + x.email + ' पर भेज दिया गया है')).catch(e => alert(e.message));
  $('eDel').onclick = async () => {
    if (!confirm('इस यूज़र का ऐप एक्सेस हट जाएगा। पक्का?')) return;
    try {
      const up = {['users/' + id]: null};
      if (x.mobile) up['phones/' + x.mobile] = null;
      if (x.group) up['groups/' + x.group + '/members/' + id] = null;
      await db.ref().update(up);
      alert('एक्सेस हट गया। पूरा Login खाता हटाने के लिए Firebase Console → Authentication देखें।');
      goTab('list');
    } catch (e) { alert(e.message); }
  };
}
function printUser(x, id, act, gi) {
  printHtml('यूज़र: ' + x.name, `<h2>यूज़र की जानकारी</h2>
    <table>
      <tr><th>नाम</th><td>${esc(x.name)}</td></tr>
      <tr><th>ईमेल (ID)</th><td>${esc(x.email)}</td></tr>
      <tr><th>मोबाइल</th><td>${esc(x.mobile || 'नहीं जुड़ा')}</td></tr>
      <tr><th>भूमिका / ग्रुप</th><td>${esc(x.role === 'admin' ? 'एडमिन' : 'यूज़र')} · ${esc(x.group ? (gi.name || x.group) : 'मुख्य खाता')}</td></tr>
      <tr><th>पंजीकरण</th><td>${esc(when(x.createdAt))}</td></tr>
      <tr><th>स्थिति</th><td>${esc(stateOf(x))}</td></tr>
      <tr><th>एक्सेस तक / एंट्री तक</th><td>${esc(x.expiresAt ? dISO(x.expiresAt) : '—')} / ${esc(x.editUntil ? dISO(x.editUntil) : 'बंद')}</td></tr>
      <tr><th>दिए गए अधिकार</th><td>${esc(perms(x))}</td></tr>
      <tr><th>कुल लॉगिन</th><td>${x.loginCount || 0}</td></tr>
      <tr><th>आखिरी लॉगिन</th><td>${esc(when(x.lastLogin))}</td></tr>
      <tr><th>लास्ट सीन</th><td>${esc(when(x.lastSeen))}</td></tr>
      <tr><th>एंट्री का सारांश</th><td>बनाई ${act.c.create} · बदली ${act.c.edit} · डिलीट ${act.c.delete} · रिस्टोर ${act.c.restore}</td></tr>
    </table>
    <h2 style="margin-top:12px">एंट्री का ब्योरा</h2>
    <table><tr><th>कब</th><th>क्या किया</th><th>एंट्री</th></tr>
    ${act.list.slice(0, 300).map(e => `<tr><td>${esc(when(e.at))}</td><td>${esc(ACT[e.action] || e.action)}</td><td>${esc(e.summary || '')}</td></tr>`).join('')}</table>`);
}

/* नया यूज़र (Master) */
function tabCreate() {
  B().innerHTML = `<h3>➕ नया यूज़र</h3>
    <div class="sec">नया यूज़र मुख्य खाते में बनेगा। ग्रुप के सदस्य ग्रुप नंबर से आवेदन करेंगे, या एडमिन/Master उन्हें ग्रुप में जोड़ेगा।</div>
    <label>नाम</label><input id="nN" placeholder="यूज़र का नाम">
    <label>ईमेल (ज़रूरी, पासवर्ड रीसेट इसी पर जाएगा)</label><input id="nE" type="email" autocapitalize="none" placeholder="name@gmail.com">
    <label>मोबाइल नंबर (10 अंक, लॉगिन के लिए)</label><input id="nM" type="tel" inputmode="numeric" maxlength="10" placeholder="9876543210">
    <label>पासवर्ड (कम से कम 6 अक्षर)</label><input id="nP" type="text" placeholder="पासवर्ड">
    <label>एक्सेस कब तक (कैलेंडर से)</label>${dayBox('nX', Date.now() + 30 * 864e5)}
    <label>एंट्री करने की आख़िरी तारीख (कैलेंडर से, खाली = एंट्री बंद)</label>${dayBox('nW', 0)}
    <div style="margin-top:8px">${permBoxes('n', {})}</div>
    <div id="nErr" class="cerr"></div>
    <div class="rowb"><button class="bt g" id="nGo" type="button">बनाएँ</button></div>`;
  const err = t => { $('nErr').textContent = t; };
  $('nGo').onclick = async () => {
    const name = $('nN').value.trim(), email = clean($('nE').value), mob = digits($('nM').value), pw = $('nP').value;
    if (!name) return err('नाम लिखें');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err('सही ईमेल लिखें (User ID नहीं चलेगी)');
    if (mob && !/^\d{10}$/.test(mob)) return err('मोबाइल नंबर 10 अंक का होना चाहिए');
    if (pw.length < 6) return err('पासवर्ड कम से कम 6 अक्षर का रखें');
    try {
      if (mob) { const s = await db.ref('phones/' + mob).once('value'); if (s.exists()) return err('यह मोबाइल पहले से किसी यूज़र को जुड़ा है'); }
      err('बन रहा है…');
      const maker = firebase.apps.find(a => a.name === 'maker') || firebase.initializeApp(FIREBASE_CONFIG, 'maker');
      await maker.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
      const c = await maker.auth().createUserWithEmailAndPassword(email, pw);
      await db.ref('users/' + c.user.uid).set({
        name, email, createdAt: Date.now(), lastLogin: 0, lastSeen: 0, loginCount: 0,
        ...(mob ? {mobile: mob} : {}), ...timeFields('n'), ...readPerms('n')
      });
      if (mob) await db.ref('phones/' + mob).set(email);
      await c.user.sendEmailVerification();
      await maker.auth().signOut();
      alert('यूज़र बन गया। उसके ईमेल पर वेरिफ़िकेशन लिंक भेज दिया गया है।');
      goTab('list');
    } catch (e) { err(e.code && ERR[e.code] ? ERR[e.code] : (e.message || 'कुछ गड़बड़ हुई')); }
  };
}

/* अनुमति का सारांश */
async function tabAuth() {
  B().innerHTML = '<p>लोड हो रहा है…</p>';
  const u = await db.ref('users').once('value');
  const users = Object.entries(u.val() || {});
  const yn = v => v ? '✅' : '❌';
  B().innerHTML = `<div class="sec"><b>कौन क्या कर सकता है</b><br>
      नई एंट्री, एडिट, डिलीट: तभी चलेंगे जब अनुमति ✅ हो <b>और</b> “एंट्री तारीख” आज से आगे हो।<br>
      ब्लॉक ✅ होते ही एक्सेस तुरंत बंद। तारीख पूरी होते ही ऐप लॉक।<br>
      व्यू ओनली = सिर्फ़ देखना (कोई अनुमति ✅ नहीं)। एडमिन अपने ग्रुप में अधिकार देता है, Master सब पर।</div>
    <div class="tw"><table><thead><tr><th>यूज़र</th><th>भूमिका</th><th>बनाना</th><th>एडिट</th><th>डिलीट</th><th>ब्लॉक</th><th>एक्सेस तक</th><th>एंट्री तक</th></tr></thead><tbody>
      ${users.map(([, x]) => `<tr><td>${esc(x.name)}</td><td>${x.role === 'admin' ? '👑 एडमिन' : (x.group ? 'सदस्य' : 'यूज़र')}</td><td>${yn(x.add)}</td><td>${yn(x.edit)}</td><td>${yn(x.del)}</td><td>${yn(x.blocked)}</td><td>${x.expiresAt ? dISO(x.expiresAt) : '—'}</td><td>${x.editUntil ? dISO(x.editUntil) : '—'}</td></tr>`).join('') || '<tr><td colspan="8">कोई यूज़र नहीं</td></tr>'}
    </tbody></table></div>`;
}

/* रिक्वेस्ट: एडमिन अपने ग्रुप की, Master सभी की। मंज़ूरी के समय अधिकार और तारीख तय होती है */
async function tabReq() {
  B().innerHTML = '<p>लोड हो रहा है…</p>';
  const rs = M ? (await db.ref('requests').once('value')).val() || {} : ((await db.ref('groups/' + prof.group + '/requests').once('value')).val() || {});
  const list = M ? Object.entries(rs) : Object.entries(rs).map(([uid, r]) => [uid, {...r, groupId: prof.group}]);
  B().innerHTML = `<div class="sec">${M ? 'सभी ग्रुप की रिक्वेस्ट। मंज़ूरी देते समय ग्रुप चुनें।' : 'आपके ग्रुप में आए आवेदन। मंज़ूरी के बाद सदस्य ग्रुप में जुड़ जाएगा, उसकी तारीख और अधिकार आप ही तय करेंगे।'}</div>
    ${list.map(([uid, r]) => `<div class="ci"><b>${esc(r.name)}</b> · ${esc(r.email)} · ${esc(r.mobile || 'मोबाइल नहीं')}<br>आवेदन: ${esc(when(r.at))} ${M && r.groupId ? '· ग्रुप ' + esc(r.groupId) : ''}
      <div class="rowb"><button class="bt" data-ap="${esc(uid)}" data-g="${esc(r.groupId || prof.group || '')}" type="button">देखें / मंज़ूर करें</button><button class="bt d" data-no="${esc(uid)}" data-g="${esc(r.groupId || prof.group || '')}" type="button">नामंज़ूर</button></div></div>`).join('') || '<p>अभी कोई रिक्वेस्ट नहीं</p>'}`;
  document.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => showApprove(b.dataset.ap, b.dataset.g, list.find(x => x[0] === b.dataset.ap)[1]));
  document.querySelectorAll('[data-no]').forEach(b => b.onclick = async () => {
    await db.ref().update({['groups/' + b.dataset.g + '/requests/' + b.dataset.no]: null, ['requests/' + b.dataset.no]: null});
    tabReq();
  });
}
async function showApprove(uid, gid, r) {
  const ad = isAdmin() ? ((await db.ref('users/' + me.uid).once('value')).val() || prof) : null;
  const cap = M ? null : {add: !!ad.add, edit: !!ad.edit, del: !!ad.del};
  const max = M ? '' : dISO(ad.expiresAt), maxW = M ? '' : dISO(ad.editUntil);
  B().innerHTML = `<button class="bt o" id="apBack" type="button">← रिक्वेस्ट सूची</button>
    <h3>🔔 मंज़ूरी: ${esc(r.name)}</h3>
    <div class="ci">ईमेल: ${esc(r.email)}<br>मोबाइल: ${esc(r.mobile || 'नहीं दिया')}<br>ग्रुप: ${esc(gid)}</div>
    <label>एक्सेस कब तक (कैलेंडर से)</label>${dayBox('aX', Date.now() + 30 * 864e5, max)}
    <label>एंट्री करने की आख़िरी तारीख (खाली = एंट्री बंद)</label>${dayBox('aW', 0, maxW)}
    <div style="margin-top:8px">${permBoxes('a', {}, cap)}</div>
    <div id="apErr" class="cerr"></div>
    <div class="rowb"><button class="bt g" id="apOk" type="button">मंज़ूर करें और ग्रुप में जोड़ें</button></div>`;
  $('apBack').onclick = () => goTab('req');
  $('apOk').onclick = async () => {
    const pr = readPerms('a');
    if (!M) {
      if (!$('aX').value) return $('apErr').textContent = 'एक्सेस की तारीख चुनें';
      if (eod($('aX').value) > ad.expiresAt) return $('apErr').textContent = 'आपकी सीमा से ज़्यादा तारीख नहीं दी जा सकती';
      for (const [k] of PERM) if (pr[k] && !cap[k]) return $('apErr').textContent = 'जो अधिकार आपके पास नहीं, वह नहीं दे सकते';
    }
    const mob = digits(r.mobile);
    const tf = timeFields('a');
    if (!tf.expiresAt) return $('apErr').textContent = 'एक्सेस की तारीख चुनें';
    try {
      const up = {
        ['users/' + uid]: {name: r.name, email: r.email, createdAt: Date.now(), lastLogin: 0, lastSeen: 0, loginCount: 0,
          group: gid, role: 'user', ...(mob ? {mobile: mob} : {}), ...tf, ...pr, blocked: false},
        ['groups/' + gid + '/members/' + uid]: r.name,
        ['groups/' + gid + '/requests/' + uid]: null,
        ['requests/' + uid]: null
      };
      if (mob) up['phones/' + mob] = r.email;
      await db.ref().update(up);
      alert('मंज़ूर हो गया। सदस्य ग्रुप में जुड़ गया।'); goTab('req');
    } catch (e) { $('apErr').textContent = e.message; }
  };
}

/* ---------- ग्रुप: Master बनाता है, हर ग्रुप का अलग डेटा ---------- */
async function groupsAll() {
  const g = (await db.ref('groups').once('value')).val() || {};
  return g;
}
async function groupInfo(gid) {
  const [i, m, u] = await Promise.all([db.ref('groups/' + gid + '/info').once('value'), db.ref('groups/' + gid + '/members').once('value'), db.ref('groups/' + gid + '/blocked').once('value').catch(() => null)]);
  return {info: i.val() || {}, members: m.val() || {}, blocked: !!(u && u.val && u.val())};
}
async function tabGroups() {
  B().innerHTML = '<p>लोड हो रहा है…</p>';
  const [gs, users] = await Promise.all([groupsAll(), db.ref('users').once('value').then(s => s.val() || {})]);
  const groups = Object.entries(gs);
  const eligibleAdmins = Object.entries(users).filter(([, x]) => !x.group && x.role !== 'admin');
  B().innerHTML = `
    <div class="sec"><b>नियम:</b> हर ग्रुप का अलग डेटा और अलग ग्रुप नंबर है। एडमिन Master बनाता है। एडमिन की तारीख Master तय करेगा। एडमिन अपने सदस्यों को उसी सीमा तक तारीख और अधिकार दे सकता है।</div>
    <h4>नया ग्रुप बनाएँ</h4>
    <label>ग्रुप का नाम</label><input id="gN" placeholder="जैसे: दुकान-1 टीम">
    <label>एडमिन चुनें (जो अभी किसी ग्रुप में नहीं है)</label>
    <select id="gA"><option value="">— चुनें —</option>${eligibleAdmins.map(([id, x]) => `<option value="${esc(id)}">${esc(x.name)} (${esc(x.email)})</option>`).join('')}</select>
    <label>एडमिन: एक्सेस कब तक (कैलेंडर से)</label>${dayBox('gX', Date.now() + 90 * 864e5)}
    <label>एडमिन: एंट्री की आख़िरी तारीख (कैलेंडर से)</label>${dayBox('gW', Date.now() + 90 * 864e5)}
    <div style="margin-top:8px">${permBoxes('g', {add: true, edit: true, del: true})}</div>
    <div id="gErr" class="cerr"></div>
    <div class="rowb"><button class="bt g" id="gGo" type="button">ग्रुप बनाएँ</button></div>
    <h4>सभी ग्रुप (${groups.length})</h4>
    ${groups.map(([gid, gr]) => `<button class="cu" data-g="${esc(gid)}" type="button"><span><b>${esc((gr.info || {}).name || gid)}</b> ${gr.blocked ? '⛔' : ''}<small>ग्रुप नंबर: ${esc((gr.info || {}).code || '—')} · एडमिन: ${esc((gr.info || {}).adminName || '—')} · सदस्य: ${Object.keys(gr.members || {}).length} · रिक्वेस्ट: ${Object.keys(gr.requests || {}).length}</small></span><span class="chip">खोलें →</span></button>`).join('') || '<p>अभी कोई ग्रुप नहीं</p>'}`;
  $('gGo').onclick = async () => {
    const name = $('gN').value.trim(), adminUid = $('gA').value;
    if (!name) return $('gErr').textContent = 'ग्रुप का नाम लिखें';
    if (!adminUid) return $('gErr').textContent = 'एडमिन चुनें';
    if (!$('gX').value) return $('gErr').textContent = 'एडमिन की तारीख चुनें';
    const gid = 'g' + Date.now().toString(36);
    const code = String(100000 + Math.floor(Math.random() * 900000));
    const ax = users[adminUid] || {};
    try {
      const meta = metaNow();
      await db.ref().update({
        ['groups/' + gid + '/info']: {name, code, adminUid, adminName: ax.name || '', createdAt: Date.now()},
        ['groups/' + gid + '/members/' + adminUid]: ax.name || '',
        ['groupCodes/' + code]: gid,
        ['gbooks/' + gid + '/meta']: meta,
        ['users/' + adminUid + '/role']: 'admin',
        ['users/' + adminUid + '/group']: gid,
        ['users/' + adminUid + '/expiresAt']: eod($('gX').value),
        ['users/' + adminUid + '/editUntil']: eod($('gW').value),
        ['users/' + adminUid + '/blocked']: false,
        ...Object.fromEntries(PERM.map(([k]) => ['users/' + adminUid + '/' + k, $('perm-g-' + k).checked]))
      });
      alert('ग्रुप बन गया। ग्रुप नंबर: ' + code); tabGroups();
    } catch (e) { $('gErr').textContent = e.message; }
  };
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => showGroup(b.dataset.g));
}
async function showGroup(gid) {
  B().innerHTML = '<p>लोड हो रहा है…</p>';
  const [gi, users] = await Promise.all([groupInfo(gid), db.ref('users').once('value').then(s => s.val() || {})]);
  const info = gi.info, adminUid = info.adminUid;
  const ad = users[adminUid] || {};
  const members = Object.keys(gi.members).filter(id => id !== adminUid);
  const freeUsers = Object.entries(users).filter(([, x]) => !x.group && x.role !== 'admin');
  B().innerHTML = `<button class="bt o" id="gBack" type="button">← सभी ग्रुप</button>
    <h3>🏷 ${esc(info.name || gid)} ${gi.blocked ? '⛔ ब्लॉक' : ''}</h3>
    <div class="ci">ग्रुप नंबर: <b>${esc(info.code || '—')}</b> · डेटा: ${esc(bpOf(gid))}<br>
      एडमिन: ${esc(ad.name || info.adminName || '—')} · ${esc(stateOf(ad))}<br>सदस्य: ${members.length} · रिक्वेस्ट: ${Object.keys(gi.requests || {}).length}</div>
    <div class="rowb">
      <button class="bt o" id="gPrint" type="button">🖨 ग्रुप की प्रिंट</button>
      <button class="bt ${gi.blocked ? '' : 'd'}" id="gBlock" type="button">${gi.blocked ? '✅ ग्रुप अनब्लॉक करें' : '⛔ पूरा ग्रुप ब्लॉक करें'}</button>
    </div>
    <h4>एडमिन की सीमा और अधिकार</h4>
    <label>एक्सेस कब तक</label>${dayBox('sX', ad.expiresAt)}
    <label>एंट्री की आख़िरी तारीख</label>${dayBox('sW', ad.editUntil)}
    <div style="margin-top:8px">${permBoxes('s', ad)}</div>
    <div class="rowb"><button class="bt g" id="sSave" type="button">एडमिन सेव करें (सदस्यों की सीमा भी घटेगी)</button></div>
    <h4>सदस्य (${members.length})</h4>
    ${members.map(id => { const x = users[id] || {}; return `<div class="ci"><b>${esc(x.name || id)}</b> · ${esc(x.email || '')}<br>${esc(stateOf(x))} · ${esc(perms(x))}
      <div class="rowb"><button class="bt o" data-mem="${esc(id)}" type="button">सीमा व अधिकार</button><button class="bt o" data-pr="${esc(id)}" type="button">🖨 प्रिंट</button><button class="bt d" data-rm="${esc(id)}" type="button">ग्रुप से हटाएँ</button></div></div>`; }).join('') || '<p>कोई सदस्य नहीं</p>'}
    <h4>सदस्य जोड़ें</h4>
    <select id="gAdd"><option value="">— यूज़र चुनें —</option>${freeUsers.map(([id, x]) => `<option value="${esc(id)}">${esc(x.name)} (${esc(x.email)})</option>`).join('')}</select>
    <div class="rowb"><button class="bt" id="gAddGo" type="button">सदस्य जोड़ें (पहले सिर्फ़ देखना)</button></div>
    <h4>ग्रुप हटाएँ</h4>
    <div class="rowb"><button class="bt d" id="gDel" type="button">पूरा ग्रुप हटाएँ (डेटा रहेगा)</button></div>`;
  $('gBack').onclick = () => goTab('groups');
  $('gPrint').onclick = () => printGroup(gid, info, ad, members, users);
  $('gBlock').onclick = async () => {
    const on = !gi.blocked;
    if (!confirm(on ? 'पूरा ग्रुप (एडमिन और सभी सदस्य) ब्लॉक होगा। पक्का?' : 'ग्रुप अनब्लॉक होगा। पक्का?')) return;
    const up = {['groups/' + gid + '/blocked']: on, ['users/' + adminUid + '/blocked']: on};
    members.forEach(id => up['users/' + id + '/blocked'] = on);
    await db.ref().update(up); showGroup(gid);
  };
  $('sSave').onclick = async () => {
    const ex = eod($('sX').value), ew = eod($('sW').value), pr = readPerms('s');
    if (!ex) return alert('एडमिन की तारीख चुनें');
    const up = {
      ['users/' + adminUid + '/expiresAt']: ex, ['users/' + adminUid + '/editUntil']: ew,
      ...Object.fromEntries(PERM.map(([k]) => ['users/' + adminUid + '/' + k, pr[k]]))
    };
    members.forEach(id => {
      const x = users[id] || {};
      if (x.expiresAt > ex) up['users/' + id + '/expiresAt'] = ex;
      if (x.editUntil > ew) up['users/' + id + '/editUntil'] = ew;
      PERM.forEach(([k]) => { if (!pr[k] && x[k]) up['users/' + id + '/' + k] = false; });
    });
    try { await db.ref().update(up); alert('सेव हो गया'); showGroup(gid); } catch (e) { alert(e.message); }
  };
  document.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => {
    if (!confirm('इसे ग्रुप से हटाएँ? अधिकार भी हट जाएँगे।')) return;
    const id = b.dataset.rm;
    await db.ref().update({['groups/' + gid + '/members/' + id]: null, ['users/' + id + '/group']: null, ['users/' + id + '/role']: null,
      ['users/' + id + '/add']: false, ['users/' + id + '/edit']: false, ['users/' + id + '/del']: false});
    showGroup(gid);
  });
  document.querySelectorAll('[data-mem]').forEach(b => b.onclick = () => showGroupMember(gid, adminUid, b.dataset.mem));
  document.querySelectorAll('[data-pr]').forEach(b => b.onclick = async () => {
    const id = b.dataset.pr, x = users[id] || {};
    printUser(x, id, await activity(id, lpOf(gid)), info);
  });
  $('gAddGo').onclick = async () => {
    const id = $('gAdd').value; if (!id) return;
    const nm = (users[id] || {}).name || '';
    await db.ref().update({
      ['groups/' + gid + '/members/' + id]: nm,
      ['users/' + id + '/group']: gid, ['users/' + id + '/role']: 'user',
      ['users/' + id + '/expiresAt']: Math.min(ad.expiresAt || 0, Date.now() + 30 * 864e5),
      ['users/' + id + '/editUntil']: 0, ['users/' + id + '/add']: false, ['users/' + id + '/edit']: false, ['users/' + id + '/del']: false
    });
    showGroup(gid);
  };
  $('gDel').onclick = async () => {
    if (!confirm('ग्रुप हटेगा और सभी सदस्य ग्रुप से बाहर हो जाएँगे (उनका डेटा ग्रुप में रहेगा)। पक्का?')) return;
    const up = {['groups/' + gid]: null, ['groupCodes/' + info.code]: null, ['users/' + adminUid + '/group']: null, ['users/' + adminUid + '/role']: null};
    members.forEach(id => { up['users/' + id + '/group'] = null; up['users/' + id + '/role'] = null; });
    await db.ref().update(up); tabGroups();
  };
}
function printGroup(gid, info, ad, members, users) {
  printHtml('ग्रुप: ' + info.name, `<h2>ग्रुप: ${esc(info.name)}</h2>
    <table><tr><th>ग्रुप नंबर</th><td>${esc(info.code)}</td></tr><tr><th>एडमिन</th><td>${esc(ad.name || '')} · ${esc(ad.email || '')}</td></tr>
    <tr><th>एडमिन की सीमा</th><td>एक्सेस ${esc(ad.expiresAt ? dISO(ad.expiresAt) : '—')} · एंट्री ${esc(ad.editUntil ? dISO(ad.editUntil) : '—')} · ${esc(perms(ad))}</td></tr></table>
    <h2 style="margin-top:12px">सदस्य</h2>
    <table><tr><th>नाम</th><th>ईमेल</th><th>मोबाइल</th><th>स्थिति</th><th>लॉगिन बार</th><th>आखिरी लॉगिन</th><th>लास्ट सीन</th><th>अधिकार</th></tr>
    ${members.map(id => { const x = users[id] || {}; return `<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td>${esc(x.mobile || '')}</td><td>${esc(stateOf(x))}</td><td>${x.loginCount || 0}</td><td>${esc(when(x.lastLogin))}</td><td>${esc(when(x.lastSeen))}</td><td>${esc(perms(x))}</td></tr>`; }).join('')}</table>`);
}
/* एक सदस्य की सीमा व अधिकार (Master या एडमिन) */
async function showGroupMember(gid, adminUid, id) {
  const [a, x0] = await Promise.all([db.ref('users/' + adminUid).once('value'), db.ref('users/' + id).once('value')]);
  const ad = a.val() || {}, x = x0.val() || {};
  const isM = M;
  const capPerm = isM ? null : {add: !!ad.add, edit: !!ad.edit, del: !!ad.del};
  const maxDay = isM ? '' : dISO(ad.expiresAt);
  const maxW = isM ? '' : dISO(ad.editUntil);
  B().innerHTML = `<button class="bt o" id="mBack" type="button">← ${isM ? 'ग्रुप' : 'मेरा ग्रुप'} पर वापस</button>
    <h3>👤 ${esc(x.name || id)}</h3>
    <div class="ci">${isM ? '' : `आपकी सीमा: एक्सेस ${esc(dISO(ad.expiresAt))} · एंट्री ${esc(ad.editUntil ? dISO(ad.editUntil) : 'बंद')}<br>आप इससे ज़्यादा तारीख या अधिकार नहीं दे सकते।<br>`}
      स्थिति: ${esc(stateOf(x))}</div>
    <label>एक्सेस कब तक (कैलेंडर से)</label>${dayBox('mX', x.expiresAt, maxDay)}
    <label>एंट्री की आख़िरी तारीख (खाली = एंट्री बंद)</label>${dayBox('mW', x.editUntil, maxW)}
    <div style="margin-top:8px">${permBoxes('m', x, capPerm)}</div>
    <div id="mErr" class="cerr"></div>
    <div class="rowb"><button class="bt g" id="mSave" type="button">सेव करें</button></div>
    <p style="font-size:13px;color:#52658a">ब्लॉक ✅ करने पर यह यूज़र तुरंत बाहर हो जाएगा। इसे किसी भी समय खोला जा सकता है।</p>`;
  $('mBack').onclick = () => isM ? showGroup(gid) : tabGroupAdmin();
  $('mSave').onclick = async () => {
    const ex = eod($('mX').value), ew = eod($('mW').value);
    if (!isM && ex > ad.expiresAt) return $('mErr').textContent = 'एडमिन की सीमा से ज़्यादा तारीख नहीं दी जा सकती';
    if (!isM && ew > ad.editUntil) return $('mErr').textContent = 'एडमिन की एंट्री-तारीख से ज़्यादा नहीं दी जा सकती';
    const pr = readPerms('m');
    if (!isM) for (const [k] of PERM) if (pr[k] && !capPerm[k]) return $('mErr').textContent = 'जो अधिकार आपके पास नहीं, वह नहीं दे सकते';
    try { await db.ref('users/' + id).update({expiresAt: ex, editUntil: ew, ...pr}); alert('सेव हो गया'); isM ? showGroup(gid) : tabGroupAdmin(); }
    catch (e) { $('mErr').textContent = e.message; }
  };
}

/* एडमिन का ग्रुप पेज: अपने सदस्य देखे, सीमा दे, ब्लॉक करे, प्रिंट करे */
async function tabGroupAdmin() {
  if (!isAdmin()) return tabGroupMember();
  B().innerHTML = '<p>लोड हो रहा है…</p>';
  const gid = prof.group;
  const [gi, users] = await Promise.all([groupInfo(gid), db.ref('users').once('value').then(s => s.val() || {})]);
  const ad = users[me.uid] || prof;
  const ids = Object.keys(gi.members).filter(id => id !== me.uid);
  B().innerHTML = `<h3>🏷 ${esc(gi.info.name || '')} · एडमिन</h3>
    <div class="ci">ग्रुप नंबर: <b>${esc(gi.info.code || '—')}</b><br>आपकी सीमा: एक्सेस ${esc(dISO(ad.expiresAt))} · एंट्री ${esc(ad.editUntil ? dISO(ad.editUntil) : 'बंद')}<br>${esc(perms(ad))}</div>
    <div class="rowb"><button class="bt o" id="aPrint" type="button">🖨 ग्रुप की प्रिंट</button></div>
    <h4>सदस्य (${ids.length})</h4>
    ${ids.map(id => { const x = users[id] || {}; return `<div class="ci"><b>${esc(x.name || id)}</b> · ${esc(x.email || '')}<br>${esc(stateOf(x))} · ${esc(perms(x))}<br>लॉगिन ${x.loginCount || 0} बार · लास्ट सीन: ${esc(ago(x.lastSeen))}
      <div class="rowb"><button class="bt o" data-mem="${esc(id)}" type="button">सीमा व अधिकार</button><button class="bt ${x.blocked ? 'g' : 'd'}" data-blk="${esc(id)}" data-on="${x.blocked ? '0' : '1'}" type="button">${x.blocked ? '✅ अनब्लॉक' : '⛔ ब्लॉक'}</button><button class="bt o" data-pr="${esc(id)}" type="button">🖨 प्रिंट</button></div></div>`; }).join('') || '<p>अभी कोई सदस्य नहीं। मंज़ूरी से सदस्य जुड़ेंगे।</p>'}`;
  $('aPrint').onclick = () => printGroup(gid, gi.info, ad, ids, users);
  document.querySelectorAll('[data-mem]').forEach(b => b.onclick = () => showGroupMember(gid, me.uid, b.dataset.mem));
  document.querySelectorAll('[data-blk]').forEach(b => b.onclick = async () => {
    const on = b.dataset.on === '1';
    if (!confirm(on ? 'यह सदस्य ब्लॉक होगा (तुरंत बाहर)। पक्का?' : 'यह सदस्य अनब्लॉक होगा। पक्का?')) return;
    await db.ref('users/' + b.dataset.blk).update({blocked: on}); tabGroupAdmin();
  });
  document.querySelectorAll('[data-pr]').forEach(b => b.onclick = async () => {
    const id = b.dataset.pr; printUser(users[id] || {}, id, await activity(id, lpOf(gid)), gi.info);
  });
}
/* सदस्य का ग्रुप पेज: सिर्फ़ जानकारी */
async function tabGroupMember() {
  if (!inGroup()) { B().innerHTML = '<p>आप अभी किसी ग्रुप में नहीं हैं। ग्रुप नंबर से आवेदन करें।</p>'; return; }
  B().innerHTML = '<p>लोड हो रहा है…</p>';
  const gi = await groupInfo(prof.group);
  const users = (await db.ref('users').once('value')).val() || {};
  const ids = Object.keys(gi.members);
  B().innerHTML = `<h3>🏷 ${esc(gi.info.name || '')}</h3>
    <div class="ci">एडमिन: ${esc((users[gi.info.adminUid] || {}).name || gi.info.adminName || '—')}<br>सदस्य: ${ids.length}</div>
    <div class="sec">${ids.map(id => `<div class="hl">${esc((users[id] || {}).name || gi.members[id] || id)} ${id === gi.info.adminUid ? '👑' : ''}</div>`).join('')}</div>
    <p style="font-size:13px;color:#52658a">ग्रुप के सभी सदस्य एक-दूसरे की एंट्री और हिस्ट्री देख सकते हैं।</p>`;
}

/* ---------- हिस्ट्री (Master: किसी भी ग्रुप या मुख्य खाते की) ---------- */
let VIEW_G = null;
async function tabHistory() {
  const groupsList = M ? await groupsAll() : null;
  const gsel = M ? `<select id="hG"><option value="">मुख्य खाता (मास्टर का डेटा)</option>${Object.entries(groupsList).map(([id, g]) => `<option value="${esc(id)}" ${VIEW_G === id ? 'selected' : ''}>${esc((g.info || {}).name || id)}</option>`).join('')}</select>` : '';
  B().innerHTML = `${gsel}<div class="cbar"><input id="hQ" placeholder="खोजें: तारीख, राशि, नाम"><button class="bt o" id="hPrint" type="button">🖨 प्रिंट</button></div><div id="hBody"><p>हिस्ट्री लोड हो रही है…</p></div>`;
  if (M) $('hG').onchange = () => { VIEW_G = $('hG').value || null; tabHistory(); };
  const gid = M ? VIEW_G : (inGroup() ? prof.group : null);
  const lp = lpOf(gid);
  try {
    const [h, a, gi] = await Promise.all([db.ref(lp + '/hist').once('value'), db.ref(lp + '/audit').once('value'), gid ? groupInfo(gid) : Promise.resolve({members: {}})]);
    const hist = h.val() || {}, aud = a.val() || {}, grp = Object.keys(gi.members || {});
    const visible = k => {
      if (M || gid) return true;                     // मुख्य खाते का यूज़र सिर्फ़ अपनी बनाई एंट्री देखे
      return aud[k] && aud[k].createdBy === me.uid;
    };
    const keys = Object.keys(hist).filter(visible).sort((x, y) => {
      const lx = Math.max(...Object.values(hist[x]).map(e => e.at || 0)), ly = Math.max(...Object.values(hist[y]).map(e => e.at || 0));
      return ly - lx;
    });
    $('hBody').innerHTML = `<div id="hList">${keys.map(k => {
        const entries = Object.values(hist[k]).sort((p, q) => (p.at || 0) - (q.at || 0));
        const au = aud[k] || {};
        const last = entries[entries.length - 1] || {};
        const sum = (entries.find(e => e.summary) || {}).summary || '';
        return `<div class="ci" data-s="${esc((sum + ' ' + entries.map(e => e.byName).join(' ')).toLowerCase())}">
          <b>${esc(sum || 'एंट्री')}</b> ${last.action === 'delete' ? '<span class="chip">डिलीट</span>' : ''}<br>
          बनाई: ${esc(au.createdByName || '—')} · ${esc(when(au.createdAt))}<br>
          आखिरी बदलाव: ${esc(last.byName || '—')} (${esc(ACT[last.action] || '')}) · ${esc(when(last.at))}
          <details><summary>पूरी हिस्ट्री (${entries.length})</summary>
            ${entries.map(e => `<div class="hl">${esc(when(e.at))} · ${esc(e.byName || '—')} · ${esc(ACT[e.action] || e.action)} ${e.summary ? '· ' + esc(e.summary) : ''}</div>`).join('')}
          </details></div>`;
      }).join('') || '<p>अभी कोई हिस्ट्री नहीं</p>'}</div>`;
    $('hQ').oninput = () => {
      const q = $('hQ').value.trim().toLowerCase();
      document.querySelectorAll('#hList [data-s]').forEach(el => el.style.display = el.dataset.s.includes(q) ? '' : 'none');
    };
    $('hPrint').onclick = () => printHtml('हिस्ट्री', `<h2>एंट्री की हिस्ट्री · ${new Date().toLocaleString('en-IN')}</h2>` + keys.map(k => {
      const entries = Object.values(hist[k]).sort((p, q) => (p.at || 0) - (q.at || 0));
      return `<p><b>${esc((entries.find(e => e.summary) || {}).summary || '')}</b> · बनाई: ${esc((aud[k] || {}).createdByName || '')} ${esc(when((aud[k] || {}).createdAt))}</p><table><tr><th>कब</th><th>कौन</th><th>क्या</th></tr>${entries.map(e => `<tr><td>${esc(when(e.at))}</td><td>${esc(e.byName || '')}</td><td>${esc(ACT[e.action] || e.action)}</td></tr>`).join('')}</table>`;
    }).join(''));
  } catch (e) { $('hBody').innerHTML = '<p>हिस्ट्री नहीं खुली: ' + esc(e.message) + '</p>'; }
}

/* ---------- ट्रैश ---------- */
async function tabTrash() {
  const gid = M ? VIEW_G : (inGroup() ? prof.group : null);
  const lp = lpOf(gid), bp = bpOf(gid);
  B().innerHTML = '<p>ट्रैश लोड हो रहा है…</p>';
  try {
    const [t, gi] = await Promise.all([db.ref(lp + '/trash').once('value'), gid ? groupInfo(gid) : Promise.resolve({members: {}})]);
    const trash = t.val() || {};
    const items = Object.entries(trash).filter(([, x]) => M || gid || x.by === me.uid)
      .sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
    B().innerHTML = `${M ? `<select id="tG"><option value="">मुख्य खाता</option>${Object.entries(await groupsAll()).map(([id, g]) => `<option value="${esc(id)}" ${VIEW_G === id ? 'selected' : ''}>${esc((g.info || {}).name || id)}</option>`).join('')}</select>` : ''}
      <div class="sec">${M ? 'Master हर डिलीट एंट्री वापस ला सकता है।' : 'आप अपनी (और ग्रुप की) डिलीट एंट्री वापस ला सकते हैं। वापस लाने के लिए “नई एंट्री” की अनुमति भी ज़रूरी है।'}</div>
      ${items.map(([tk, x]) => `<div class="ci"><b>${esc(summary(x.data) || 'एंट्री')}</b><br>
        डिलीट किया: ${esc(x.byName || '—')} · ${esc(when(x.at))}
        <div class="rowb">${(M || can('add')) ? `<button class="bt" data-rs="${esc(tk)}" type="button">♻️ वापस लाएँ</button>` : '<span class="chip">वापस लाने की अनुमति नहीं</span>'}
        ${M ? `<button class="bt d" data-pg="${esc(tk)}" type="button">हमेशा के लिए हटाएँ</button>` : ''}</div></div>`).join('') || '<p>ट्रैश खाली है</p>'}`;
    if (M) $('tG').onchange = () => { VIEW_G = $('tG').value || null; tabTrash(); };
    document.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => restoreEntry(b.dataset.rs, bp, lp));
    document.querySelectorAll('[data-pg]').forEach(b => b.onclick = async () => {
      if (!confirm('यह एंट्री हमेशा के लिए हट जाएगी। पक्का?')) return;
      await db.ref(lp + '/trash/' + b.dataset.pg).remove(); tabTrash();
    });
  } catch (e) { B().innerHTML = '<p>ट्रैश नहीं खुला: ' + esc(e.message) + '</p>'; }
}
async function restoreEntry(tk, bp, lp) {
  try {
    const t = (await db.ref(lp + '/trash/' + tk).once('value')).val();
    if (!t) return alert('यह एंट्री ट्रैश में नहीं मिली');
    const w = who(), at = Date.now(), up = {};
    up[bp + '/vouchers/' + tk] = t.data;
    up[lp + '/trash/' + tk] = null;
    up[lp + '/hist/' + tk + '/' + db.ref(lp + '/hist').push().key] = {...w, at, action: 'restore', summary: summary(t.data)};
    up[lp + '/audit/' + tk + '/restoredBy'] = w.by;
    up[lp + '/audit/' + tk + '/restoredByName'] = w.byName;
    up[lp + '/audit/' + tk + '/restoredAt'] = at;
    await db.ref().update(up);
    alert('एंट्री वापस आ गई'); tabTrash();
  } catch (e) { alert('वापस नहीं हो पाई: ' + e.message); }
}

/* ---------- यूज़र का अपना पेज ---------- */
const shrink = async (file, max) => {
  const im = await createImageBitmap(file), k = Math.min(1, max / Math.max(im.width, im.height));
  const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .7);
};
async function tabSet() {
  let d;
  try { d = {...((await db.ref('public/brand').once('value')).val() || {})}; }
  catch (e) { return B().innerHTML = '<div class="ci">सेटिंग नहीं खुली। नए रूल Publish करें।</div>'; }
  const box = 'width:100%;box-sizing:border-box;padding:10px;margin:4px 0 10px';
  const txt = [['heading','Heading (नाम)'],['welcome','Welcome line'],['tagline','Tagline'],['signin','Sign-in box का शीर्षक'],['website','Website'],['email','Email'],['mobile','आवेदक को दिखने वाला मोबाइल'],['address','पता'],['apk','APK डाउनलोड लिंक (https://…)']];
  const rng = (k, n, min, max, step, v) => `<label>${n}<input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${d[k] ?? v}" style="width:100%"></label>`;
  B().innerHTML = `<div class="ci"><b>${esc(myName || 'Master')}</b> <span class="chip">Active</span><br>${esc(me.email)} · master</div>
    <div class="ci" style="border:2px solid #16803c"><b>📝 नया रजिस्ट्रेशन / New Registration Control</b><br><small>टिक लगाएँ = नए आवेदन खुले। टिक हटाएँ = आवेदन बंद।</small><label><input type="checkbox" id="sReg" ${d.regOpen === false ? '' : 'checked'} style="width:auto"> Registration खुला</label></div>
    <div class="ci"><b>🖼️ Login screen logo / photo</b><input type="file" accept="image/*" id="sPh" style="${box}">${photoBox(d)}
      ${rng('zoom','Zoom',1,3,.1,1)}${rng('px','बाएँ ↔ दाएँ',0,100,1,50)}${rng('py','ऊपर ↕ नीचे',0,100,1,50)}<button class="b o" id="sNoPh">फ़ोटो हटाएँ</button></div>
    <div class="ci"><b>🌄 वॉटरमार्क</b><input type="file" accept="image/*" id="sWm" style="${box}"><img id="wv" src="${esc(d.wm || '')}" alt="" style="width:100%;border-radius:10px;${d.wm ? '' : 'display:none'}">${rng('wmPct','कितना दिखे (%)',0,100,5,30)}<button class="b o" id="sNoWm">वॉटरमार्क हटाएँ</button></div>
    <div class="ci"><b>✏️ Login page heading, contact & theme</b>${txt.map(([k, n]) => `<label>${n}<input data-k="${k}" value="${esc(d[k] || '')}" style="${box}"></label>`).join('')}
      <label>थीम<select data-k="theme" style="${box}">${Object.keys(THEMES).map(k => `<option ${d.theme === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div>
    <button class="b" id="sSave">💾 सब सेव करें</button> <button class="b o" id="sPw">📧 पासवर्ड रीसेट लिंक</button>`;
  B().querySelectorAll('[data-k]').forEach(el => el.oninput = () => {
    d[el.dataset.k] = el.value;
    const p = $('pv'); p.style.transform = `scale(${d.zoom || 1})`; p.style.objectPosition = `${d.px ?? 50}% ${d.py ?? 50}%`;
  });
  const pick = (id, k, max) => $(id).onchange = async e => {
    try { d[k] = await shrink(e.target.files[0], max); if (k === 'photo') $('pv').src = d[k]; else { if (!d.wmPct) d.wmPct = 30; $('wv').src = d[k]; $('wv').style.display = ''; } }
    catch (x) { alert('यह फ़ोटो नहीं खुली'); }
  };
  pick('sPh', 'photo', 400); pick('sWm', 'wm', 900);
  $('sNoPh').onclick = () => { delete d.photo; $('pv').src = 'icon-192.png'; };
  $('sNoWm').onclick = () => { delete d.wm; $('wv').style.display = 'none'; alert('अब सेव दबाएँ'); };
  $('sSave').onclick = () => {
    if (d.apk && !d.apk.startsWith('https://')) return alert('APK लिंक https:// से शुरू करें');
    d.regOpen = $('sReg').checked;
    db.ref('public/brand').set(d).then(() => alert('सेव हो गया')).catch(e => alert(e.message));
  };
  const pr = (await db.ref('profile/' + me.uid).once('value').catch(() => null))?.val() || {};
  B().insertAdjacentHTML('afterbegin', `<div class="cnb" id="cNameBar"><div class="cnb-top"><span>👑 मास्टर का नाम</span><span id="cnbSync" class="cnb-sync"></span></div>
      <div class="cnb-row"><input id="cnbName" maxlength="40"><button id="cnbSave" type="button">सेव</button></div><div class="cnb-id">${esc(idText())}</div></div>
    <div class="ci"><b>🔑 मेरा लॉगिन</b><br>ईमेल: ${esc(me.email)}<label>लॉगिन के लिए मोबाइल नंबर (10 अंक)<input id="myMob" type="tel" maxlength="10" value="${esc(pr.mobile || '')}"></label>
      <button class="bt" id="myMobSave" type="button">मोबाइल सेव करें</button><br><small>लॉगिन: ईमेल या यह मोबाइल नंबर + वही पासवर्ड, या Google बटन।</small></div>`);
  $('cnbName').value = myName || ''; $('cnbSave').onclick = saveName; updateSync();
  $('myMobSave').onclick = async () => {
    const m = digits($('myMob').value);
    if (!/^\d{10}$/.test(m)) return alert('10 अंक का नंबर लिखें');
    if (!me.providerData.some(p => p.providerId === 'password')) alert('आपका खाता अभी सिर्फ़ Google से है। पासवर्ड बनाने के लिए "पासवर्ड रीसेट लिंक" दबाएँ।');
    try {
      const old = (await db.ref('phones/' + m).once('value')).val();
      if (old && old !== me.email) return alert('यह नंबर किसी और खाते में है');
      await db.ref('phones/' + m).set(me.email);
      if (pr.mobile && pr.mobile !== m) await db.ref('phones/' + pr.mobile).remove();
      await db.ref('profile/' + me.uid + '/mobile').set(m); pr.mobile = m; alert('सेव हो गया');
    } catch (e) { alert(e.message); }
  };
  $('sPw').onclick = () => auth.sendPasswordResetEmail(me.email).then(() => alert('लिंक भेज दिया')).catch(e => alert(e.message));
}
async function tabMe() {
  let x = prof || {};
  try { x = (await db.ref('users/' + me.uid).once('value')).val() || prof || {}; } catch (e) {}
  B().innerHTML = `<div class="ci">
      नाम: ${esc(x.name || '—')}<br>
      भूमिका: ${esc(x.role === 'admin' ? 'एडमिन' : (x.group ? 'ग्रुप सदस्य' : 'यूज़र'))} · डेटा: ${esc(BP)}<br>
      स्थिति: ${esc(stateOf(x))}<br>
      एक्सेस तक: ${esc(x.expiresAt ? dISO(x.expiresAt) : '—')} · एंट्री तक: ${esc(x.editUntil ? dISO(x.editUntil) : 'बंद')}<br>
      आपकी अनुमति: ${esc(perms(x))}<br>
      ID (ईमेल): ${esc(x.email || me.email || '')}<br>
      मोबाइल: ${esc(x.mobile || 'नहीं जुड़ा')}<br>
      कुल लॉगिन: ${x.loginCount || 0} बार<br>
      आखिरी लॉगिन: ${esc(when(x.lastLogin))}<br>
      लास्ट सीन: ${esc(ago(x.lastSeen))}
    </div>
    <div class="rowb"><button class="bt o" id="mPrint" type="button">🖨 मेरी जानकारी प्रिंट</button></div>
    <div class="rowb"><button class="bt o" id="mReset" type="button">📧 पासवर्ड रीसेट लिंक भेजें</button></div>
    <div class="rowb"><button class="bt d" id="mOut" type="button">लॉगआउट</button></div>
    <div class="rowb"><button class="bt o" id="mPos" type="button">📍 बटन की जगह रीसेट करें</button></div>`;
  $('mOut').onclick = cloudOut;
  $('mPrint').onclick = async () => printUser(x, me.uid, await activity(me.uid, LP), {name: x.group ? x.group : ''});
  $('mReset').onclick = () => {
    const e = me.email;
    if (!e) return alert('ईमेल नहीं मिला');
    auth.sendPasswordResetEmail(e).then(() => alert('रीसेट लिंक ' + e + ' पर भेज दिया गया है।')).catch(err => alert(err.message));
  };
  $('mPos').onclick = () => {
    try { localStorage.removeItem(POS); } catch (e) {}
    const b = $('cBadge'); if (b) { b.style.cssText = BADGE_CSS; place(b); }
  };
}

/* ---------- सिंक और समस्या-समाधान ---------- */
function tabHelp() {
  B().innerHTML = `<div id="cSyncBox">${syncBox()}</div>
    <div class="rowb"><button class="bt" id="hPush" type="button">⬆️ बदलाव अभी भेजें</button></div>
    <div class="rowb"><button class="bt o" id="hNote" type="button">🔔 नई रिक्वेस्ट की सूचना चालू करें</button></div>
    <div class="sec"><b>ग्रुप का अलग डेटा:</b> हर ग्रुप का अपना एंट्री-खाता है। ग्रुप के सदस्य सिर्फ़ अपने ग्रुप का डेटा देखते और बदलते हैं। मुख्य खाते का डेटा अलग रहता है।</div>
    <div class="sec"><b>ऑफ़लाइन डेटा:</b> फ़ोन में सेव होता है, “🟠 N बदलाव बाकी” दिखता है, और नेटवर्क आते ही अपने-आप भेजा जाता है।</div>
    <div class="sec"><b>रिक्वेस्ट की सूचना:</b> एडमिन या Master ऐप खुले होने पर ही पॉप-अप देखेंगे। ऐप बंद हो तो रिक्वेस्ट “🔔 रिक्वेस्ट” टैब में रहती है।</div>
    <div class="sec"><b>बिल नंबर की टक्कर:</b> ग्रुप अलग होने से टक्कर कम होती है, पर एक ही ग्रुप में एक साथ ऑफ़लाइन दो फ़ोन पर वही नंबर बन सकता है। इसका हल (गिनती-काउंटर) अगले चरण में।</div>`;
  $('hPush').onclick = async () => { await push(); updateSync(); alert('भेजने की प्रक्रिया पूरी हुई'); tabHelp(); };
  if (M) {
    B().insertAdjacentHTML('beforeend', `<h4>📋 Firebase Rules (कॉपी करें)</h4>
      <div class="sec">Firebase Console → Realtime Database → Rules में यह पूरा टेक्स्ट चिपकाकर Publish करें।</div>
      <div class="rowb"><button class="bt g" id="hRulesCopy" type="button">📋 Rules कॉपी करें</button></div>
      <textarea id="hRulesTxt" readonly style="width:100%;height:180px;font-size:12px;font-family:monospace;margin-top:8px;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;padding:8px">${esc(RULES_TXT)}</textarea>`);
    $('hRulesCopy').onclick = async () => {
      const ta = $('hRulesTxt');
      try { await navigator.clipboard.writeText(RULES_TXT); alert('Rules कॉपी हो गए। अब Firebase Console में चिपकाएँ।'); }
      catch (e) { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); const ok = document.execCommand('copy'); alert(ok ? 'Rules कॉपी हो गए।' : 'नीचे का टेक्स्ट दबाकर रखें और "Copy" चुनें।'); }
    };
  }
  $('hNote').onclick = async () => {
    if (!('Notification' in window)) return alert('इस फ़ोन पर नोटिफिकेशन सपोर्ट नहीं है');
    const p = await Notification.requestPermission();
    alert(p === 'granted' ? 'नोटिफिकेशन चालू हो गए' : 'नोटिफिकेशन की अनुमति नहीं मिली');
  };
}

/* ---------- GitHub पर फ़ाइल बदलने पर रीलोड, पर टाइपिंग/पॉप-अप में नहीं ---------- */
let ver;
async function checkUpdate() {
  if (busy()) return;
  try {
    const t = await Promise.all([APP_ROLE + '.html', 'cloud.js'].map(u => fetch(u, {cache: 'no-store'}).then(r => { if (!r.ok) throw 0; return r.text(); })));
    const now = t.join('');
    if (ver === undefined) ver = now;
    else if (now !== ver && !busy()) location.reload();
  } catch (e) {}
}
checkUpdate();
setInterval(checkUpdate, 5 * 6e4);
document.addEventListener('visibilitychange', () => document.hidden || checkUpdate());
if (TEAM) ['clearAll', 'restore', 'newYear'].forEach(n => window[n] = () => alert('यह काम सिर्फ़ Master कर सकता है'));

/* one app: an admin who signs in on the user page goes to the master page */
if (!M) auth.onAuthStateChanged(u => u && db.ref('admins/' + u.uid).once('value').then(x => x.val() === true && location.replace('master.html')).catch(() => {}));

/* dashboard boxes -> entries -> ledger */
function drill(kind) {
  let d = document.getElementById('cDrill');
  if (!d) { d = document.createElement('dialog'); d.id = 'cDrill'; d.style.cssText = 'width:94%;max-width:520px;max-height:85vh;overflow:auto;border:0;border-radius:18px;padding:14px'; document.body.appendChild(d); }
  const led = id => LG(id) ? `<button type="button" class="b o" data-led="${esc(id)}">${esc(LG(id).name)}</button>` : '-';
  const row = 'border:1px solid #dbe4ee;border-radius:12px;padding:10px;margin:8px 0';
  let title, body;
  if (kind === 'cash') {
    const g = [...gdesc('cash'), ...gdesc('bank')];
    title = 'कैश + बैंक';
    body = S.ledgers.filter(l => g.includes(l.group)).map(l => `<div style="${row}">${led(l.id)} <b>₹ ${fmt(lbal(l.id))}</b></div>`).join('');
  } else {
    const list = S.vouchers.filter(v => v.date === today() && v.type === kind);
    title = (kind === 'Receipt' ? 'आज प्राप्त' : 'आज भुगतान') + ` (${list.length})`;
    body = list.map(v => `<details style="${row}"><summary><b>₹ ${fmt(v.amt)}</b> · ${esc(LG(kind === 'Receipt' ? v.cr : v.dr)?.name || v.id)}</summary>
      <p>Voucher: ${esc(v.id)} · ${esc(v.type)}<br>Date: ${displayDate(v.date)}<br>Note: ${esc(v.nar || '-')}</p>
      <p>Dr: ${led(v.dr)}<br>Cr: ${led(v.cr)}</p><button type="button" class="b" data-edit="${esc(v.id)}">Edit Entry</button></details>`).join('');
  }
  d.innerHTML = `<h3>${title}</h3>${body || '<p>कोई एंट्री नहीं</p>'}<button type="button" class="b o" data-x>Close</button>`;
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    d.close();
    if (b.dataset.led) go('ledger', b.dataset.led);
    else if (b.dataset.edit) vForm(b.dataset.edit);
  };
  d.showModal();
}
document.addEventListener('click', e => {
  const box = e.target.closest('#dsum > div');
  if (box) drill(['Receipt', 'Payment', 'cash'][[...box.parentNode.children].indexOf(box)]);
});

/* English button labels */
const EN = Object.fromEntries(`पैसा दिया (Payment)=Payment|पैसा दिया=Payment|पैसा मिला=Receipt|Received=Receipt|सभी रिपोर्ट=All Reports|कैश और बैंक=Cash & Bank|Party / Bank / Entry खोजें=Search Party / Bank / Entry|रिपोर्ट=Reports|खोज=Search|पार्टी (Parties)=Parties|बैंक खाते=Bank Accounts|Sales / Purchase / लेना-देना=Sales / Purchase / Receivable-Payable|संगठन सेटिंग=Organisation Settings|बदलें=Change|हटाएँ=Delete|सब खोलें=Expand All|सब बंद करें=Collapse All|सेव करें=Save|सेव=Save|खोलें=Open|बाद में=Later|रिस्टोर=Restore|वापस=Back|नया ग्रुप=New Group|नया बैंक=New Bank|सब-अकाउंट=Sub-account|रिपोर्ट जनरेट करें=Generate Report|पेज सेटअप=Page Setup|एंट्री बनाओ=Create Entry|PDF डाउनलोड=Download PDF|JPG डाउनलोड=Download JPG|अभी बैकअप=Backup Now|बैकअप लें=Take Backup|लॉगआउट=Logout|डैशबोर्ड=Dashboard|प्रिंट=Print|सभी यूज़र=All Users|अकाउंट सेटिंग=Account Settings|रिक्वेस्ट=Requests|सभी ग्रुप=All Groups|यूज़र बनाएँ=Create User|ग्रुप / एडमिन बनाएँ=Create Group / Admin|ग्रुप बनाएँ=Create Group|बनाएँ=Create|नामंज़ूर=Reject|अनुरोध भेजें=Send Request|आवेदन भेजें=Submit Application|लिंक कॉपी करें=Copy Link|ऐप लिंक शेयर=Share App Link|पासवर्ड भूल गए? (ईमेल पर रीसेट लिंक)=Forgot password?|Google से Sign in=Sign in with Google|सब सेव करें=Save All|फ़ोटो हटाएँ=Remove Photo|वॉटरमार्क हटाएँ=Remove Watermark|पासवर्ड रीसेट लिंक=Password Reset Link|मोबाइल सेव करें=Save Mobile`.split('|').map(x => x.split('=')));
let LANG = localStorage.getItem('ux_lang') || 'en';
const swap = (n, core) => { n.nodeValue = n.nodeValue.replace(core, LANG === 'both' ? EN[core] + ' / ' + core : EN[core]); };

/* ---- v12: calculator, entry stepping, user drop-downs, cleaner reports ---- */
(() => {
const el = (tag, html, css) => { const x = document.createElement(tag); x.innerHTML = html; if (css) x.style.cssText = css; return x; };
document.head.appendChild(el('style', `.statement-toolbar{float:right;margin:0!important;min-height:0}table th,table td{padding:6px 8px!important}
.ux-nav{display:flex;gap:8px;padding:6px 10px}.ux-nav button,.ux-chart{flex:1;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#102a4c;padding:7px;font-weight:700}
.ux-u{background:#fff;border:1px solid #dbe4ee;border-radius:12px;padding:10px;margin:6px 0;overflow-wrap:anywhere}
#uxCalc{width:min(380px,96vw);max-height:96vh;border:0;border-radius:24px;padding:12px;background:#fbf8ff;color:#1b1b1f}#uxCalc input{width:100%;box-sizing:border-box;font-size:34px;text-align:right;padding:10px;border:0;background:transparent;color:inherit}#uxCalc .top{display:flex;justify-content:space-between}#uxCalc .hs{max-height:150px;overflow:auto}#uxCalc .hs button{display:block;width:100%;text-align:right;margin:3px 0}
#uxCalc .k{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}#uxCalc button{padding:12px 8px;border:0;border-radius:999px;font-size:20px;background:#e3e1e9;color:#1b1b1f}#uxCalc .k .op{background:#dde1ff}#uxCalc .k .m{background:transparent;font-size:15px;padding:6px}#uxCalc .k .eq{background:#75546f;color:#fff}#uxCalc .use{width:100%;margin-top:10px;background:#1e3a8a;color:#fff;font-weight:700}`));
let target = null, mem = 0, dirty = false, showChart = localStorage.getItem('ux_chart') !== '0';
document.addEventListener('focusin', e => { const t = e.target; if (t.matches('input') && !t.closest('#uxCalc') && (t.type === 'number' || t.inputMode === 'decimal' || /am(oun)?t/i.test(t.name))) target = t; });
document.addEventListener('input', e => { if (e.target.closest('#ff')) dirty = true; });
function solve(x) {
  x = x.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '');
  const p = x.match(/^(.+)([+-])([\d.]+)%$/);
  x = p ? `(${p[1]})${p[2]}(${p[1]})*${p[3]}/100` : x.replace(/([\d.]+)%/g, '($1/100)');
  if (!/^[\d.+\-*/() ]+$/.test(x) || x.includes('**') || x.includes('//')) throw 0;
  const r = Function('return (' + x + ')')(); if (!isFinite(r)) throw 0;
  return Math.round(r * 100) / 100;
}
function calc() {
  if (document.getElementById('uxCalc')) return;
  const hist = JSON.parse(localStorage.getItem('ux_hist') || '[]');
  const keys = ['MC', 'MR', 'M+', 'M-', 'AC', '( )', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='];
  const d = document.createElement('dialog'); d.id = 'uxCalc';
  d.innerHTML = `<div class="top"><button type="button" data-a="h">🕘 History</button><button type="button" data-a="x">✕</button></div><div class="hs" hidden></div>
    <input id="uxI" inputmode="none" placeholder="0"><div class="k">${keys.map((k, n) => `<button type="button" class="${n < 4 ? 'm' : k === '=' ? 'eq' : /\d|\./.test(k) ? '' : 'op'}">${k}</button>`).join('')}</div>
    <button type="button" class="use" data-a="use">✔ Enter Amount</button>`;
  document.body.appendChild(d); d.showModal();
  const i = d.querySelector('#uxI'), hs = d.querySelector('.hs'); if (target?.isConnected) i.value = target.value;
  const put = v => { if (target?.isConnected) { target.value = v; ['input', 'change'].forEach(n => target.dispatchEvent(new Event(n, {bubbles: true}))); } d.close(); };
  const equal = () => { try { const q = i.value || '0', r = solve(q); if (String(r) !== q) { hist.unshift([q.replace(/[<>&"]/g, ''), r]); hist.length = Math.min(hist.length, 30); localStorage.setItem('ux_hist', JSON.stringify(hist)); } i.value = r; return r; } catch (e) { alert('Invalid calculation'); return null; } };
  const use = () => { const r = equal(); if (r !== null) put(r); };
  d.onclose = () => d.remove();
  i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); use(); } };
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, k = b.textContent;
    if (a === 'x') return d.close();
    if (a === 'use') return use();
    if (a === 'h') { hs.hidden = !hs.hidden; hs.innerHTML = hist.filter(Array.isArray).map(h => `<button type="button" data-v="${+h[1]}">${h[0]} = <b>${+h[1]}</b></button>`).join('') || '<p>No history</p>'; return; }
    if (b.dataset.v !== undefined) { i.value = b.dataset.v; return target?.isConnected ? put(+b.dataset.v) : (hs.hidden = true); }
    if (k === 'AC') i.value = ''; else if (k === '⌫') i.value = i.value.slice(0, -1); else if (k === '=') equal();
    else if (k === '( )') i.value += (i.value.split('(').length > i.value.split(')').length && /[\d)%]$/.test(i.value)) ? ')' : '(';
    else if (k === 'MC') mem = 0; else if (k === 'MR') i.value += mem;
    else if (k === 'M+' || k === 'M-') { const r = equal(); if (r !== null) mem += k === 'M+' ? r : -r; }
    else i.value += k;
  };
}
document.addEventListener('keydown', e => { if (e.key === 'F2' || (e.altKey && e.code === 'KeyC')) { e.preventDefault(); calc(); } });
const fab = el('button', '🧮', 'position:fixed;right:12px;bottom:84px;width:48px;height:48px;border-radius:50%;border:2px solid #fff;background:#1e3a8a;font-size:22px;z-index:8000;box-shadow:0 4px 12px #0005');
fab.type = 'button'; fab.onclick = calc; document.body.appendChild(fab);
function step(n) {
  const type = document.querySelector('#ff [name=type]')?.value;
  const list = S.vouchers.filter(v => v.type === type).sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id, undefined, {numeric: true}));
  let i = list.findIndex(v => v.id === W.id); if (i < 0) i = list.length;
  const v = list[i + n];
  if (!v) return alert(n < 0 ? 'No previous entry' : 'No next entry');
  if (dirty && !confirm('Discard unsaved changes?')) return;
  dirty = false; vForm(v.id);
}
function tidy() {
  const bar = document.querySelector('#ff .vh-typebar');
  if (bar && !document.querySelector('.ux-nav')) {
    const n = el('div', '<button type="button">◀ Previous</button><button type="button">🧮 Calculator</button><button type="button">Next ▶</button>'); n.className = 'ux-nav';
    const [a, c, b] = n.children; a.onclick = () => step(-1); c.remove(); b.onclick = () => step(1); bar.before(n); dirty = false;
  }
  document.querySelectorAll('div[style*="color-mix"]').forEach(card => {
    if (!/^\s*(📈|📉|⚖|🏦|📊)/.test(card.textContent)) return;
    if (!card.previousElementSibling?.classList.contains('ux-chart')) {
      const t = el('button', ''); t.type = 'button'; t.className = 'ux-chart';
      t.onclick = () => { showChart = !showChart; localStorage.setItem('ux_chart', showChart ? '1' : '0'); render(); };
      card.before(t);
    }
    const label = showChart ? '☑ Chart in view & PDF' : '☐ Chart hidden (view & PDF)', t = card.previousElementSibling;
    if (t.textContent !== label) t.textContent = label;
    card.hidden = !showChart;
  });
  const table = document.querySelector('#lBody')?.closest('table');
  if (table && !table.dataset.ux) {
    table.dataset.ux = 1; table.parentElement.style.display = 'none';
    const heads = [...table.querySelectorAll('th')].map(h => h.textContent), box = el('div', '');
    table.querySelectorAll('#lBody tr').forEach(tr => {
      const c = [...tr.cells].map(x => x.textContent.trim()), d = el('details', '<summary><b></b><br><small></small></summary><p></p><button type="button" class="bt">Open / Edit</button>'); d.className = 'ux-u';
      d.querySelector('b').textContent = c[0]; d.querySelector('small').textContent = c[1] || '';
      d.querySelector('p').innerText = c.slice(2).map((v, i) => heads[i + 2] + ': ' + v).join('\n');
      d.querySelector('button').onclick = () => tr.click(); d.dataset.s = tr.dataset.s || ''; box.appendChild(d);
    });
    table.parentElement.before(box);
    document.getElementById('lQ')?.addEventListener('input', e => box.querySelectorAll('details').forEach(d => d.hidden = !d.dataset.s.includes(e.target.value.trim().toLowerCase())));
  }
  const head = document.querySelector('.vh-back')?.parentElement;
  if (head && !head.querySelector('.ux-hc')) { const c = el('button', '🧮', 'margin-left:auto;font-size:24px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;padding:6px 12px'); c.type = 'button'; c.className = 'ux-hc'; c.onclick = calc; head.appendChild(c); }
  fab.hidden = true;
  const add = [...document.querySelectorAll('button')].find(b => /^\+\s*(ग्राहक|Customer)/.test(b.textContent.trim()));
  if (add && !add.parentElement.dataset.up) { const bar = add.parentElement; bar.dataset.up = 1; const box = bar.parentElement; box.insertBefore(bar, box.children[1] || null); }
  const dash = document.querySelector('.dash-wrap'), badge = document.getElementById('cBadge');
  if (badge) badge.style.display = dash ? '' : 'none';
  if (dash && me && !document.getElementById('uxSeen')) {
    const p = el('div', '', 'text-align:center;font-size:12px;opacity:.75;margin:8px 0'); p.id = 'uxSeen';
    p.textContent = `Last login: ${new Date(me.metadata.lastSignInTime).toLocaleString('en-IN')} · Last seen: ${navigator.onLine ? 'now (online)' : 'offline'}`;
    dash.appendChild(p);
  }
}
Object.assign(EN, Object.fromEntries(`संपादित करें=Edit|डिलीट=Delete|डिलीट करें=Delete|हटाएं=Delete|बदलें=Edit|मद विवरण=Particulars|डेबिट=Debit|क्रेडिट=Credit|बैलेंस=Balance|बाद में=Later|नया खाता=New Account|विवरण=Details|तारीख=Date|कुल=Total|आज प्राप्त=Today Received|आज भुगतान=Today Paid|कैश + बैंक=Cash + Bank|आज की बिक्री=Today Sales|इस माह की खरीद=This Month Purchase|कुल लेना (बकाया)=Total Receivable|कुल देना=Total Payable|सब खोलें=Expand All|सब बंद करें=Collapse All|अनुमति=Permissions|हिस्ट्री=History|ट्रैश=Trash|सिंक व समस्या=Sync & Problems|कुल यूज़र=Total Users|सक्रिय=Active|अभी ऑनलाइन=Online Now|लॉक=Locked|ब्लॉक=Blocked|नाम=Name|मोबाइल=Mobile|स्थिति=Status|लॉगिन बार=Login Count|आखिरी लॉगिन=Last Login|लास्ट सीन=Last Seen|भूमिका / ग्रुप=Role / Group|ईमेल / ID=Email / ID|राशि=Amount|मद विवरण (डेबिट)=Particulars (Debit)|मद विवरण (क्रेडिट)=Particulars (Credit)|आय (Income)=Income|खर्च (Expense)=Expense|किसे दिया (पार्टी / खर्च खाता)=Paid To (Party / Expense)|चुनें=Select|तारीख Filter=Date Filter|अवधि:=Period:|पेज सेटअप · कॉलम चुनें · प्रीव्यू=Page Setup · Columns · Preview`.split('|').map(x => x.split('='))));
const words = () => {};
let wait;
new MutationObserver(() => { clearTimeout(wait); wait = setTimeout(() => { tidy(); words(); }, 80); }).observe(document.body, {childList: true, subtree: true});
tidy(); words();
})();

/* ---- v13: every count box opens its details ---- */
(() => {
const sheet = (title, rows) => {
  const d = document.createElement('dialog'); d.style.cssText = 'width:94%;max-width:520px;max-height:85vh;overflow:auto;border:0;border-radius:18px;padding:14px';
  d.innerHTML = `<h3>${esc(title)}</h3>${rows.join('') || '<p>No records</p>'}<button type="button" class="b o">Close</button>`;
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; d.close(); if (b.dataset.led) go('ledger', b.dataset.led); else if (b.dataset.edit) vForm(b.dataset.edit); };
  d.onclose = () => d.remove(); document.body.appendChild(d); d.showModal();
};
const row = h => `<div style="border:1px solid #dbe4ee;border-radius:12px;padding:10px;margin:8px 0;overflow-wrap:anywhere">${h}</div>`;
const led = id => LG(id) ? `<button type="button" class="b o" data-led="${esc(id)}">${esc(LG(id).name)}</button>` : '-';
function entries(title, type, match) {
  const list = S.vouchers.filter(v => v.type === type && match(v.date));
  sheet(`${title} (${list.length})`, list.map(v => row(`<b>₹ ${fmt(v.amt)}</b> · ${esc(v.id)} · ${displayDate(v.date)}<br>Dr: ${led(v.dr)} Cr: ${led(v.cr)}<br><button type="button" class="b" data-edit="${esc(v.id)}">Edit Entry</button>`)));
}
function parties(title, group, sign) {
  const g = gdesc(group);
  sheet(title, S.ledgers.filter(l => g.includes(l.group) && lbal(l.id) * sign > 0).map(l => row(`${led(l.id)} <b>₹ ${fmt(Math.abs(lbal(l.id)))}</b>`)));
}
const BOXES = [
  [/आज की बिक्री|Today Sales/, () => entries('Today Sales', 'Sales', d => d === today())],
  [/इस माह की खरीद|This Month Purchase/, () => entries('This Month Purchase', 'Purchase', d => String(d).slice(0, 7) === today().slice(0, 7))],
  [/कुल लेना|Total Receivable/, () => parties('Total Receivable', 'dbt', 1)],
  [/कुल देना|Total Payable/, () => parties('Total Payable', 'cr', -1)]
];
async function users(index, title) {
  const all = Object.values((await db.ref('users').once('value')).val() || {}), now = Date.now();
  const test = [() => true, x => !x.blocked && x.expiresAt > now, x => x.lastSeen && now - x.lastSeen < 3e5, x => !x.blocked && !(x.expiresAt > now), x => x.blocked][index];
  const t = v => v ? new Date(v).toLocaleString('en-IN') : 'Never';
  sheet(title, all.filter(test).map(x => row(`<b>${esc(x.name)}</b> (${x.role === 'admin' ? 'Admin' : 'User'})<br>${esc(x.email)} ${esc(x.mobile || '')}<br>Add: ${x.add ? '✅' : '❌'} Edit: ${x.edit ? '✅' : '❌'} Delete: ${x.del ? '✅' : '❌'}<br>Last login: ${t(x.lastLogin)}<br>Last seen: ${t(x.lastSeen)}`)));
}
document.addEventListener('click', e => {
  if (e.target.closest('dialog button, #dsum')) return;
  const stat = e.target.closest('.cs > div');
  if (stat && document.getElementById('lBody')) {
    const i = [...stat.parentNode.children].indexOf(stat);
    if (i < 5) users(i, stat.querySelector('small')?.textContent || 'Users').catch(x => alert(x.message));
    return;
  }
  for (let x = e.target, n = 0; x && n < 3 && x.textContent.length < 70; x = x.parentElement, n++) {
    const hit = BOXES.find(([re]) => re.test(x.textContent) && x.textContent.includes('₹'));
    if (hit) { e.stopPropagation(); e.preventDefault(); return hit[1](); }
  }
}, true);
})();

/* ---- v14: daily report boxes, profit chart, request count ---- */
document.addEventListener('click', e => {
  const open = (title, rows) => {
    const d = document.createElement('dialog'); d.style.cssText = 'width:94%;max-width:520px;max-height:85vh;overflow:auto;border:0;border-radius:18px;padding:14px';
    d.innerHTML = `<h3>${esc(title)}</h3>${rows.join('') || '<p>No records</p>'}<button type="button" class="b o">Close</button>`;
    d.onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return; d.close();
      if (!b.dataset.led && !b.dataset.edit) return;
      document.querySelectorAll('dialog[open]').forEach(x => x.close());
      b.dataset.led ? go('ledger', b.dataset.led) : vForm(b.dataset.edit);
    };
    d.onclose = () => d.remove(); document.body.appendChild(d); d.showModal();
  };
  const line = h => `<div style="border:1px solid #dbe4ee;border-radius:12px;padding:10px;margin:8px 0">${h}</div>`;

  const kpi = e.target.closest('.kpis > .kpi');
  if (kpi) {
    let box = kpi.parentNode, m = null;
    while (box && !(m = box.textContent.match(/(\d{2})-(\d{2})-(\d{4})/))) box = box.parentElement;
    const date = m ? `${m[3]}-${m[2]}-${m[1]}` : today(), type = ['Sales', 'Purchase', 'Receipt', 'Payment'][[...kpi.parentNode.children].indexOf(kpi)];
    if (!type) return;
    return open(`${type} · ${displayDate(date)}`, S.vouchers.filter(v => v.date === date && v.type === type).map(v =>
      line(`<b>₹ ${fmt(v.amt)}</b> · ${esc(v.id)}<br>${esc(LG(v.dr)?.name || '-')} → ${esc(LG(v.cr)?.name || '-')}<br><button type="button" class="b" data-edit="${esc(v.id)}">Edit Entry</button>`)));
  }

  const card = e.target.closest('div[style*="color-mix"]');
  if (card && /^\s*(📈|📉)/.test(card.textContent) && !e.target.closest('button')) {
    const ledgers = nat => {
      const ids = new Set();
      prim(nat).forEach(g => gdesc(g.id).forEach(x => ids.add(x)));
      return S.ledgers.filter(l => ids.has(l.group) && lbal(l.id)).map(l => line(`<button type="button" class="b o" data-led="${esc(l.id)}">${esc(l.name)}</button> <b>₹ ${fmt(Math.abs(lbal(l.id)))}</b>`));
    };
    return open('Income & Expense', ['<h4>Income</h4>', ...ledgers('I'), '<h4>Expense</h4>', ...ledgers('E')]);
  }

  const stat = e.target.closest('.cs > div');
  if (stat && [...stat.parentNode.children].indexOf(stat) === 5)
    [...document.querySelectorAll('.cfull .ftabs button')].find(b => b.textContent.includes('🔔'))?.click();
});

/* ---- v15: a dashboard box opens the page its name says ---- */
(() => {
const entry = type => () => vForm(null, null, {type});
const ROUTES = [
  [/balance ?sheet|बैलेंस ?शीट|तुलन/i, () => go('bs'), 'bs', 'Balance Sheet'],
  [/profit|p ?& ?l|लाभ|प्रॉफिट/i, () => go('pl'), 'pl', 'Profit & Loss'],
  [/trial|ट्रायल/i, () => go('tb'), 'tb', 'Trial Balance'],
  [/day ?book|daily|रोज़?नामचा|डेली/i, () => go('daybook'), 'daybook', 'Daily Report'],
  [/ledger|लेजर|खाता ?बही/i, () => go('ledgerlist'), 'ledgerlist', 'Ledger List'],
  [/journal|जर्नल/i, entry('Journal')], [/contra|कॉन्ट्रा/i, entry('Contra')],
  [/sales|बिक्री/i, entry('Sales')], [/purchase|खरीद/i, entry('Purchase')],
  [/payment|पैसा दिया|भुगतान/i, entry('Payment')], [/receipt|received|पैसा मिला|प्राप्ति/i, entry('Receipt')],
  [/part(y|ies)|पार्टी/i, () => go('parties')], [/bank|बैंक/i, () => go('banks')],
  [/report|रिपोर्ट/i, () => go('books')]
];
document.addEventListener('click', e => {
  const card = e.target.closest('.dash-card'); if (!card) return;
  const hit = ROUTES.find(r => r[0].test(card.querySelector('strong')?.textContent || ''));
  if (hit) { e.stopPropagation(); e.preventDefault(); hit[1](); }
}, true);
new MutationObserver(() => document.querySelectorAll('select[name=action]').forEach(s => {
  ROUTES.filter(r => r[2]).forEach(r => { if (![...s.options].some(o => o.value === r[2])) s.add(new Option(r[3], r[2])); });
})).observe(document.body, {childList: true, subtree: true});
})();

/* language setting + every ledger name opens its ledger */
(() => {
  const same = (a, b) => a === b || UXT(a) === b;
const find = x => { const c = x.cloneNode(true); c.querySelectorAll('.inline-ledger-amount,small').forEach(n => n.remove()); const t = c.textContent.replace(/^[\s▼▶►]+|\s+$/g, ''); return t && t.length < 60 ? S.ledgers.find(l => same(l.name, t)) : null; };
  const SEL = 'td,.dash-result';
  document.addEventListener('click', e => {
    if (e.target.closest('button,input,select,label,summary,#cDlg,.cfull')) return;
    const x = e.target.closest(SEL), l = x && find(x);
    if (!l) return;
    e.stopPropagation(); e.preventDefault();
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    go('ledger', l.id);
  }, true);
  const mark = () => {
    document.querySelectorAll('td').forEach(x => { if (!x.style.textDecoration && find(x)) { x.style.textDecoration = 'underline'; x.style.cursor = 'pointer'; } });
    const dash = document.querySelector('.dash-wrap');
    if (dash && !document.getElementById('uxLang')) {
      const p = document.createElement('label'); p.id = 'uxLang'; p.style.cssText = 'display:block;margin:10px 0;text-align:center';
      p.innerHTML = 'App Language / भाषा: <select><option value="en">English</option><option value="hi">हिंदी</option><option value="both">English + हिंदी</option></select>';
      const sel = p.querySelector('select'); sel.value = LANG;
      sel.onchange = () => { localStorage.setItem('ux_lang', sel.value); location.reload(); };
      dash.appendChild(p);
    }
  };
  new MutationObserver(mark).observe(document.body, {childList: true, subtree: true});
  mark();
})();

/* language: en = English only, hi = Hindi, both; PDF / print is always English */
const PAIRS = `बॉक्स जोड़ने, एडिट, डिलीट और क्रम बदलने के लिए=To add, edit, delete or reorder boxes, open|खोलें=Open|मार्जिन=Margin|ऊपर=Top|नीचे=Bottom|बाएँ=Left|दाएँ=Right|Top / ऊपर=Top|Bottom / नीचे=Bottom|Left / बाएँ=Left|Right / दाएँ=Right|बॉक्स जोड़ने, एडिट, डिलीट और क्रम बदलने के लिए ⚙️ Dashboard Boxes खोलें।=Use Dashboard Box to add, edit, delete and reorder boxes.|।=.|मास्टर=Master|बैकअप=Backup|सिंक ठीक है=Synced|खाता बही / लेजर बुक=Ledger Book|Ledger / खाता बही=Ledger|खाता बही / लेजर=Ledger|रोज़नामचा / दैनिक रिपोर्ट=Day Book / Daily Report|रोज़नामचा (Daybook)=Daybook|साधारण लेन-देन=Simple Entry|खाता डायरी=Account Diary|बैंक व कैश=Bank & Cash|खाते व ग्रुप=Accounts & Groups|सेटिंग / बैकअप=Settings / Backup|डिब्बाes=Boxes|पिछले बैकअप के बाद नया डेटा जुड़ा है=New data was added after the last backup|बैकअप बाकी है=Backup pending|टैप करके बैकअप लें=Tap to back up|डेटा सुरक्षित रखने के लिए अभी बैकअप ले लें=Back up now to keep your data safe|सारा डेटा बैकअप है=All data is backed up|आख़िरी बैकअप=Last backup|पार्टी / बैंक / एंट्री खोजें=Search Party / Bank / Entry|नया खाता / पार्टी बनाएँ=Create New Account / Party|बॉक्स खोलने के लिए टैप करें=Tap a box to open it|बॉक्स जोड़ने, एडिट, डिलीट और क्रम बदलने के लिए Dashboard Box पर जाएँ=Use Dashboard Box to add, edit, delete or reorder|एंट्री विथ PDF=Entry with PDF|खाता सूची=Account List|खाली करें=Clear|ग्रुप पर टैप करें=Tap a group|अंदर के खाते/पार्टी/बैंक की लिस्ट खुलेगी=its accounts open|खाते पर टैप करें=tap an account|उसका लेजर=its ledger|देनदारियाँ / मद विवरण=Liabilities / Particulars|संपत्ति / मद विवरण=Assets / Particulars|मनचाही सीमा / सभी समय=Custom Range / All Time|आज का दिन=Today|बीता कल=Yesterday|इस महीने=This Month|पिछला महीना=Last Month|इस तिमाही=This Quarter|इस वित्त वर्ष=This Financial Year|सभी समय=All Time|सब प्रकार=All Types|मोड-वार सारांश=Mode-wise Summary|Print में शामिल करें=Include in Print|वाउचर नंबर=Voucher No.|डेबिट खाता=Debit Account|क्रेडिट खाता=Credit Account|नैरेशन=Narration|कुल एंट्री=Total Entries|कुल राशि=Total Amount|खाता बदलें / खाता बदलें=Change Account|खाता बदलें=Change Account|शुरुआती बैलेंस=Opening Balance|शुरुआती=Opening|अवधि कुल=Period Total|कुल बैलेंस=Total Balance|नई एंट्री / नई एंट्री=New Entry|नई एंट्री=New Entry|खरीद बुक=Purchase Book|बिक्री बुक=Sales Book|भुगतान बुक=Payment Book|प्राप्ति बुक=Receipt Book|प्रकार party name or select below=Type a party name or select below|प्रकार / Particular=Particular|चयन account manually=Select account manually|किससे मिला (पार्टी / खाता)=Received From (Party / Account)|किसे बेचा (ग्राहक / कैश)=Sold To (Customer / Cash)|किससे खरीदा=Bought From|किसे दिया=Paid To|शुद्ध लाभ=Net Profit|शुद्ध हानि=Net Loss|रुपये मात्र=Rupees Only|पेज साइज़=Page Size|दिशा=Orientation|खड़ा=Vertical|आड़ा=Horizontal|कॉलम चुनें=Choose Columns|पेज सेटअप=Page Setup|प्रीव्यू=Preview|देनदारियाँ=Liabilities|देनदारी=Liability|संपत्ति=Assets|क्रेडिटors=Creditors|खाताs=Accounts|खाते=Accounts|खाता=Account|बिक्री=Sales|खरीद=Purchase|खर्च=Expenses|आय=Income|बैंक=Bank|सप्लायर=Supplier|ग्राहक=Customer|पार्टी=Party|अन्य=Other|सभी=All|प्राप्त=Received|भुगतान=Payment|शुद्ध=Net|प्रकार=Type|जर्नल=Journal|मोड=Mode|डेबिट=Debit|क्रेडिट=Credit|बैलेंस=Balance|राशि=Amount|वापस=Back|डाउनलोड=Download|तारीख=Date|तक=to|पेज=Page|कुल=Total|एंट्री=Entry|ग्रुप=Group|खोज=Search|सेटिंग=Settings|रिपोर्ट=Report|लाभ=Profit|नाम=Name|सेव=Save|बंद=Close`.split('|').map(x => x.split('=')).concat(Object.entries(EN)).sort((a, b) => b[0].length - a[0].length);
const BACK = new Map(PAIRS.map(([h, e]) => [e, h]));
const HI = /[\u0900-\u097f]/;
function UXT(v, mode = LANG) {
  if (mode === 'hi') { const k = v.trim().replace(/^[^A-Za-z]+/, ''); return BACK.has(k) ? v.replace(k, BACK.get(k)) : v; }
  if (!HI.test(v)) return v;
  let out = v; for (const [h, e] of PAIRS) if (out.includes(h)) out = out.split(h).join(e);
  return mode === 'both' && out !== v && v.length < 60 ? out.trim() + ' / ' + v.trim() : out;
}
const done = new WeakMap();
function inWords(n) {
  const one = ' One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' '), ten = '  Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');
  for (const [v, w] of [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand'], [100, 'Hundred']]) if (n >= v) return `${inWords(Math.floor(n / v))} ${w}${n % v ? ' ' + inWords(n % v) : ''}`;
  return n < 20 ? one[n] : ten[Math.floor(n / 10)] + (n % 10 ? ' ' + one[n % 10] : '');
}
function translate(doc, mode) {
  const walk = doc.createTreeWalker(doc.body, 4);
  for (let n; (n = walk.nextNode());) {
    if (n.parentElement.closest('script,style,textarea,#uxLang') || done.get(n) === n.nodeValue) continue;
    const o = n.parentElement;
    const amt = +document.querySelector('#ff [name=amt], #ff input[type=number]')?.value;
    const next = mode !== 'hi' && /रुपये|Rupees Only/.test(n.nodeValue) && HI.test(n.nodeValue) && amt > 0 ? inWords(Math.floor(amt)) + ' Rupees Only' : UXT(n.nodeValue, mode);
    if (next !== n.nodeValue) { if (o.tagName === 'OPTION' && !o.hasAttribute('value')) o.value = o.value; n.nodeValue = next; }
    done.set(n, n.nodeValue);
  }
  doc.querySelectorAll('[placeholder]').forEach(x => { if (done.get(x) !== x.placeholder) { x.placeholder = UXT(x.placeholder, mode).split(' / ' + x.placeholder)[0]; done.set(x, x.placeholder); } });
}
const frame = f => { try { const d = f.contentDocument; if (!d?.body) return; translate(d, 'en'); new MutationObserver(() => translate(d, 'en')).observe(d.body, {childList: true, subtree: true, characterData: true}); } catch (e) {} };
document.addEventListener('load', e => { if (e.target.tagName === 'IFRAME') frame(e.target); }, true);
new MutationObserver(() => { translate(document, LANG); document.querySelectorAll('iframe').forEach(frame); }).observe(document.body, {childList: true, subtree: true, characterData: true});
translate(document, LANG);
/* ---- Cash Book view inside Account Diary ---- */
(() => {
const $id = x => document.getElementById(x), F = {sort: 'new'};
const cashIds = () => new Set([...gdesc('cash'), ...gdesc('bank')]);
const banks = () => { const g = cashIds(); return S.ledgers.filter(l => g.has(l.group) && inOrg(l)); };
const parties = () => { const g = cashIds(); return S.ledgers.filter(l => !g.has(l.group) && inOrg(l)); };
const store = (k, v) => v === undefined ? JSON.parse(localStorage.getItem(k) || '[]') : localStorage.setItem(k, JSON.stringify(v));
const groups = () => [...new Set([...cfg().cats, ...S.vouchers.map(v => v.eg).filter(Boolean)])];
const cfg = () => { const x = BR.cb || {}; return {cats: x.cats || ['Home Expense', 'Organisation Expense', 'School Expense'], books: x.books || ['Main Book'], fields: x.fields || [], show: {party: 1, remark: 1, category: 1, photo: 1, ...x.show}, req: {...x.req}}; };
const orgs = () => BR.cb?.orgs || [{id: 'o1', name: BR.heading || 'My Organisation', code: 'AB', books: BR.cb?.books || ['Main Book']}];
const org = () => orgs().find(o => o.id === localStorage.getItem('cb_org')) || orgs()[0];
const first = () => orgs()[0].id, inOrg = (l, id = org().id) => (l.orgs || [first()]).includes(id);
const bookOf = v => v.book || org().books[0];
const userKey = () => me?.uid || '';
const code = uid => orgs()[0].code + String(M && uid === me?.uid ? 0 : BR.cb?.ids?.[uid] ?? '---').padStart(3, '0');
const level = (b = book()) => M ? 'full' : BR.cb?.perms?.[userKey()]?.[org().id + '|' + b] || 'default';
const may = p => level() === 'default' ? can(p) : can(p) && ({create: ['add'], edit: ['add', 'edit'], full: ['add', 'edit', 'del']}[level()] || []).includes(p);
const myBooks = () => org().books.filter(b => level(b) !== 'none');
const who = x => x ? `${x.name} (${x.id}, ${x.email}) · ${new Date(x.at).toLocaleString('en-IN')}` : 'Not recorded';
let BOOK = localStorage.getItem('cb_book') || '';
const book = () => myBooks().includes(BOOK) ? BOOK : myBooks()[0] || '';
function calcX(s) { s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/([\d.]+)%/g, '($1/100)'); if (!/^[\d.+\-*/() ]+$/.test(s) || /\*\*|\/\//.test(s)) return NaN; try { return Math.round(Function('return ' + s)() * 100) / 100; } catch (e) { return NaN; } }
const gname = id => S.groups.find(g => g.id === id)?.name || '';
function rows() {
  const g = cashIds();
  return S.vouchers.map(v => { const dIn = g.has(LG(v.dr)?.group), cIn = g.has(LG(v.cr)?.group); if (dIn === cIn) return null; const p = LG(dIn ? v.cr : v.dr), m = LG(dIn ? v.dr : v.cr); return {v, in: dIn, party: p?.name || '', group: gname(p?.group), mode: m?.name || '', eg: v.eg || '', by: v.by || ''}; })
    .filter(r => r && (!F.from || r.v.date >= F.from) && (!F.to || r.v.date <= F.to) && (!F.type || (F.type === 'Cash In') === r.in) && (!F.party || r.party === F.party) && (!F.group || r.group === F.group) && (!F.mode || r.mode === F.mode) && (!F.eg || r.eg === F.eg) && (!F.by || r.by === F.by) && (r.v.org || first()) === org().id && bookOf(r.v) === book() && (!F.q || [r.party, r.group, r.mode, r.eg, r.v.nar, r.v.amt, r.v.id].join(' ').toLowerCase().includes(F.q)))
    .sort((a, b) => F.sort === 'high' ? b.v.amt - a.v.amt : F.sort === 'low' ? a.v.amt - b.v.amt : (F.sort === 'old' ? 1 : -1) * (a.v.date + a.v.id).localeCompare(b.v.date + b.v.id, undefined, {numeric: true}));
}
/* numbered, searchable drop-down: type a name or its number */
function combo(box, names, value, onPick, hint) {
  box.innerHTML = `<input autocomplete="off" placeholder="${hint}" value="${esc(value || '')}"><div class="cbl" hidden></div>`;
  const i = box.firstChild, l = box.lastChild;
  const list = all => { const q = all ? '' : i.value.trim().toLowerCase(); return names.map((n, k) => [k + 1, n]).filter(([k, n]) => !q || String(k) === q || n.toLowerCase().includes(q)); };
  const show = all => { l.innerHTML = list(all).map(([k, n]) => `<button type="button" data-n="${k}">${k}. ${esc(n)}</button>`).join('') || '<small>No match</small>'; l.hidden = false; };
  const pick = n => { i.value = n; l.hidden = true; onPick(n); };
  i.onfocus = () => show(true); i.oninput = () => { show(); if (!i.value) onPick(''); };
  i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const x = list()[0]; if (x) pick(x[1]); } };
  l.onclick = e => { const b = e.target.closest('button'); if (b) pick(names[b.dataset.n - 1]); };
}
function screen() {
  let d = $id('cbk');
  if (!d) { d = document.createElement('dialog'); d.id = 'cbk'; document.body.appendChild(d); }
  d.innerHTML = `<div class="cbh"><button type="button" data-a="x">←</button><select id="cbO">${orgs().map(o => `<option value="${esc(o.id)}" ${o.id === org().id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select><select id="cbB">${myBooks().map(b => `<option value="${esc(b)}" ${b === book() ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select><button type="button" data-a="log">Activity</button>${M ? '<button type="button" data-a="set">⚙</button>' : ''}<button type="button" data-a="f">Filters</button><button type="button" data-a="r">Reports</button></div>
  <div class="cbb"><input id="cbq" placeholder="Search party, group, remark, amount" value="${esc(F.q || '')}"><div id="cbf" hidden><label>From<input type="date" data-f="from" value="${F.from || ''}"></label><label>To<input type="date" data-f="to" value="${F.to || ''}"></label>
  <label>Entry type<select data-f="type"><option value="">All</option><option>Cash In</option><option>Cash Out</option></select></label><label>Party<span data-c="party"></span></label><label>Account group<span data-c="group"></span></label><label>Category<span data-c="eg"></span></label><label>Member<span data-c="by"></span></label><label>Payment mode<span data-c="mode"></span></label>
  <label>Sort<select data-f="sort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="high">Amount: high to low</option><option value="low">Amount: low to high</option></select></label><button type="button" data-a="clear">Clear filters</button></div><div id="cbr" hidden></div><div id="cbL"></div></div>
  <div class="cbf"><button type="button" data-a="in">+ Cash In</button><button type="button" data-a="out">− Cash Out</button></div>`;
  d.querySelectorAll('select[data-f]').forEach(s => s.value = F[s.dataset.f] || '');
  const opts = {party: parties().map(l => l.name), group: [...new Set(parties().map(l => gname(l.group)))], eg: groups(), by: [...new Set(S.vouchers.map(v => v.by).filter(Boolean))], mode: banks().map(l => l.name)};
  d.querySelectorAll('[data-c]').forEach(x => combo(x, opts[x.dataset.c], F[x.dataset.c], v => { F[x.dataset.c] = v; list(); }, 'All'));
  d.oninput = e => { if (e.target.id === 'cbq') { F.q = e.target.value.toLowerCase(); list(); } };
  d.onchange = e => { if (e.target.id === 'cbO') { localStorage.setItem('cb_org', e.target.value); BOOK = ''; return screen(); } if (e.target.id === 'cbB') { BOOK = e.target.value; localStorage.setItem('cb_book', BOOK); return list(); } const k = e.target.dataset.f; if (k) { F[k] = e.target.value; list(); } };
  d.onclick = e => {
    const row = e.target.closest('[data-v]'), a = e.target.closest('button')?.dataset.a;
    if (row) { const v = S.vouchers.find(x => x.id === row.dataset.v); return entry(!!cashIds().has(LG(v.dr)?.group), v); }
    if (a === 'x') d.close(); else if (a === 'in' || a === 'out') entry(a === 'in'); else if (a === 'f') $id('cbf').hidden = !$id('cbf').hidden;
    else if (a === 'r') report(); else if (a === 'set') settings(); else if (a === 'log') activity(); else if (a === 'clear') { Object.keys(F).forEach(k => delete F[k]); F.sort = 'new'; screen(); }
    else if (a === 'pdf' || a === 'csv') output(a);
  };
  list(); if (!d.open) d.showModal();
}
function list() {
  const r = rows(), tin = r.filter(x => x.in).reduce((a, x) => a + x.v.amt, 0), tout = r.filter(x => !x.in).reduce((a, x) => a + x.v.amt, 0);
  $id('cbL').innerHTML = `<div class="cbt"><div>Cash In<b class="g">₹ ${fmt(tin)}</b></div><div>Cash Out<b class="r">₹ ${fmt(tout)}</b></div><div>Net<b>₹ ${fmt(tin - tout)}</b></div></div><small>${r.length} entries</small>` +
    r.map(x => `<div class="cbe" data-v="${esc(x.v.id)}"><span><b>${esc(x.party)}</b><br><small>${esc(x.v.nar || '')}<br>${displayDate(x.v.date)} · ${esc(x.mode)}${x.eg ? ' · ' + esc(x.eg) : ''}</small></span><b class="${x.in ? 'g' : 'r'}">₹ ${fmt(x.v.amt)}</b></div>`).join('');
}
function entry(isIn, old) {
  if (!book() || (old ? false : !may('add'))) return alert('You do not have permission for this');
  const C = cfg(), d = document.createElement('dialog'); d.id = 'cbE';
  const g = cashIds(), cur = old ? {party: LG(isIn ? old.cr : old.dr)?.name, mode: LG(isIn ? old.dr : old.cr)?.name} : {};
  let party = cur.party || '', eg = old?.eg || '', mode = cur.mode || banks()[0]?.name || '', photo = old?.photo || '';
  const star = k => C.req[k] ? ' *' : '', now = new Date().toTimeString().slice(0, 5);
  d.innerHTML = `<div class="cbh"><button type="button" data-a="no">←</button><b class="${isIn ? 'g' : 'r'}">${old ? 'Edit' : 'Add'} ${isIn ? 'Cash In' : 'Cash Out'} Entry</b>${old && may('del') ? '<button type="button" data-a="del">🗑</button>' : ''}</div><form><div class="cbb">
  <div class="cbc"><label>Date<input type="date" name="date" value="${old?.date || today()}" required></label><label>Time<input type="time" name="time" value="${old?.time || now}"></label></div>
  <label>Amount *<input name="amt" inputmode="none" value="${old?.amt ?? ''}" autocomplete="off"><small id="cbR"></small></label>
  <label ${C.show.party ? '' : 'hidden'}>Party / Account *<span id="cbP"></span></label>${M ? '<button type="button" data-a="np">+ New party</button>' : ''}
  <label ${C.show.remark ? '' : 'hidden'}>Remark${star('remark')}<span class="cbam"><input name="nar" value="${esc(old?.nar || '')}"><button type="button" data-a="mic">🎤</button></span></label>
  <label ${C.show.photo ? '' : 'hidden'}>📎 Attach image<input type="file" accept="image/*" id="cbF"><img id="cbI" src="${esc(photo)}" ${photo ? '' : 'hidden'} style="max-width:100%"></label>
  <label ${C.show.category ? '' : 'hidden'}>Category${star('category')}<span id="cbG"></span></label>
  ${old ? `<p><small>ID: ${esc(code(userKey()))}<br>Created: ${esc(who(old.made))}<br>Edited: ${esc(who(old.edited))}</small></p>` : ''}<div>Payment mode</div><div class="cbc">${banks().map(l => `<button type="button" data-m="${esc(l.name)}" class="${l.name === mode ? 'on' : ''}">${esc(l.name)}</button>`).join('')}${M ? '<button type="button" data-a="nm">Add new ▾</button>' : ''}</div>
  ${C.fields.map((f, i) => `<label>${esc(f.name)}${f.req ? ' *' : ''}${f.type === 'Dropdown' ? `<select name="c${i}" ${f.req ? 'required' : ''}><option value="">Select</option>${(f.opts || []).map(o => `<option ${old?.cf?.[f.name] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input name="c${i}" type="${f.type === 'Number' ? 'number' : 'text'}" step="any" value="${esc(old?.cf?.[f.name] ?? '')}" ${f.req ? 'required' : ''}>`}</label>`).join('')}
  </div><div class="cbf">${old ? (may('edit') ? '<button type="submit" class="on">Update</button>' : '') : '<button type="submit" value="new">Save & add new</button><button type="submit" class="on">Save</button>'}</div>
  <div class="cbk4" hidden>${['AC', '%', '÷', '⌫', '1', '2', '3', '×', '4', '5', '6', '−', '7', '8', '9', '+', '.', '0', '=', '→'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div></form>`;
  document.body.appendChild(d); d.showModal(); d.onclose = () => d.remove();
  const amt = d.querySelector('[name=amt]'), pad = d.querySelector('.cbk4');
  amt.onfocus = amt.onclick = () => pad.hidden = false;
  const show = () => { const r = calcX(amt.value); $id('cbR').textContent = /[^\d.]/.test(amt.value) && !isNaN(r) ? '= ' + r : ''; }; amt.oninput = show;
  d.addEventListener('focusin', e => { if (e.target !== amt && !e.target.closest('.cbk4')) pad.hidden = true; });
  combo($id('cbP'), parties().map(l => l.name), party, v => party = v, 'Type name or number');
  combo($id('cbG'), groups(), eg, v => eg = v, 'Select category');
  $id('cbF').onchange = e => createImageBitmap(e.target.files[0]).then(im => { const k = Math.min(1, 700 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); photo = c.toDataURL('image/jpeg', .55); $id('cbI').src = photo; $id('cbI').hidden = false; }).catch(() => alert('Could not read this image'));
  const addLedger = (label, grp) => { const n = (prompt(label) || '').trim(); if (!n || S.ledgers.some(l => l.name === n) || !grp) return ''; S.ledgers.push({id: 'l' + Date.now().toString(36), name: n, group: grp, open: 0, orgs: [org().id]}); save(); return n; };
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, a = b.dataset.a;
    if (k) { if (k === 'AC') amt.value = ''; else if (k === '⌫') amt.value = amt.value.slice(0, -1); else if (k === '=' || k === '→') { const r = calcX(amt.value); if (!isNaN(r)) amt.value = r; if (k === '→') pad.hidden = true; } else amt.value += k; return show(); }
    if (b.dataset.m) { mode = b.dataset.m; d.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); }
    else if (a === 'no') d.close();
    else if (a === 'np') { const n = addLedger('New party name', gdesc('dbt')[0]); if (n) { party = n; combo($id('cbP'), parties().map(l => l.name), n, v => party = v, 'Type name or number'); } }
    else if (a === 'nm') { const n = addLedger('New payment mode (bank / wallet)', gdesc('bank')[0]); if (n) { b.insertAdjacentHTML('beforebegin', `<button type="button" data-m="${esc(n)}">${esc(n)}</button>`); } }
    else if (a === 'del') { if (confirm('Delete this entry? This cannot be undone.')) { S.vouchers = S.vouchers.filter(v => v !== old); save(); render(); d.close(); list(); } }
    else if (a === 'mic') { const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return alert('Voice typing is not supported here'); const r = new R(); r.lang = 'hi-IN'; r.onresult = x => d.querySelector('[name=nar]').value += x.results[0][0].transcript; r.start(); }
  };
  d.querySelector('form').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target), p = parties().find(l => l.name === party), m = banks().find(l => l.name === mode), n = calcX(amt.value), nar = f.get('nar').trim();
    if (!(n > 0)) return alert('Enter a valid amount'); if (!p || !m) return alert('Select a party / account and a payment mode from the list');
    if (C.show.remark && C.req.remark && !nar) return alert('Remark is required'); if (C.show.category && C.req.category && !eg) return alert('Category is required');
    const type = isIn ? 'Receipt' : 'Payment', v = {...old, id: old?.id || newVid(type), date: f.get('date'), time: f.get('time'), type: old?.type || type, dr: isIn ? m.id : p.id, cr: isIn ? p.id : m.id, amt: n, nar, eg, photo, org: old?.org || org().id, book: old?.book || book(), by: old?.by || myName || me.email.split('@')[0], cf: Object.fromEntries(C.fields.map((x, i) => [x.name, f.get('c' + i) || '']))};
    if (old) S.vouchers[S.vouchers.indexOf(old)] = v; else S.vouchers.push(v); save(); render(); const again = e.submitter?.value === 'new'; d.close(); list(); if (again) entry(isIn);
  };
}
async function settings() {
  const C = cfg(); C.orgs = JSON.parse(JSON.stringify(orgs())); C.ids = {...BR.cb?.ids, [userKey()]: 0}; C.perms = JSON.parse(JSON.stringify(BR.cb?.perms || {}));
  const users = (await db.ref('users').once('value').catch(() => null))?.val() || {};
  Object.keys(users).forEach(u => C.ids[u] ??= Math.max(0, ...Object.values(C.ids)) + 1);
  const o = C.orgs.find(x => x.id === org().id), d = document.createElement('dialog'); d.id = 'cbE';
  const clean = n => (n || '').replace(/[.#$\/\[\]|<>]/g, ' ').trim();
  const list = (k, arr, t) => `<h4>${t}</h4>${arr.map((x, i) => `<div class="cbc"><span style="flex:1">${esc(x.name ? x.name + ' (' + x.type + ')' : x)}</span><button type="button" data-rm="${k}:${i}">✕</button></div>`).join('')}<button type="button" data-add="${k}">+ Add</button>`;
  const arr = k => k === 'books' ? o.books : C[k];
  const draw = () => d.innerHTML = `<h3>${esc(o.name)} · ${esc(o.code)}000</h3><div class="cbc"><button type="button" data-a="org">+ Organisation</button><button type="button" data-a="ren">Name / code</button></div>${list('books', o.books, 'Books')}${list('cats', C.cats, 'Categories')}${list('fields', C.fields, 'Custom fields')}
  <h4>Entry fields</h4>${['remark', 'category', 'photo'].map(k => `<div class="cbc"><span style="flex:1">${k}</span><label><input type="checkbox" data-s="show:${k}" ${C.show[k] ? 'checked' : ''} style="width:auto"> Show</label><label><input type="checkbox" data-s="req:${k}" ${C.req[k] ? 'checked' : ''} style="width:auto"> Required</label></div>`).join('')}
  <h4>Users and book access</h4>${Object.entries(users).map(([u, x]) => `<details><summary>${esc(o.code + String(C.ids[u]).padStart(3, '0'))} · ${esc(x.name)}<br><small>${esc(x.email)}</small></summary>${o.books.map(b => `<label>${esc(b)}<select data-u="${esc(u)}" data-b="${esc(b)}">${[['default', 'As in user settings'], ['none', 'No access'], ['view', 'View only'], ['create', 'Create'], ['edit', 'Create + Edit'], ['full', 'Create + Edit + Delete']].map(([v, n]) => `<option value="${v}" ${(C.perms[u]?.[o.id + '|' + b] || 'default') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}</details>`).join('') || '<p>No users yet</p>'}
  <h4>Import ledgers into this organisation</h4><select id="cbS">${C.orgs.filter(x => x !== o).map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select><div class="cbc"><button type="button" data-a="imp">Without entries</button><button type="button" data-a="impe">With entries</button></div>
  <div class="cbc"><button type="button" class="on" data-a="ok">Save for everyone</button><button type="button" data-a="no">Close</button></div>`;
  draw(); document.body.appendChild(d); d.showModal(); d.onclose = () => d.remove();
  const persist = () => db.ref('public/brand/cb').set(C).then(() => { BR.cb = C; });
  d.onchange = e => { const t = e.target; if (t.dataset.u) (C.perms[t.dataset.u] ??= {})[o.id + '|' + t.dataset.b] = t.value; const [k, f] = (t.dataset.s || '').split(':'); if (k) C[k][f] = t.checked ? 1 : 0; };
  d.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    try {
      if (b.dataset.rm) { const [k, i] = b.dataset.rm.split(':'); if (k !== 'books' || o.books.length > 1) arr(k).splice(i, 1); draw(); }
      else if (b.dataset.add) { const k = b.dataset.add, n = clean(prompt('Name')); if (!n) return; if (k !== 'fields') arr(k).push(n); else { const type = ['Text', 'Number', 'Dropdown'][+prompt('Type: 1 Text, 2 Number, 3 Dropdown', '1') - 1] || 'Text'; C.fields.push({name: n, type, req: confirm('Required field?'), opts: type === 'Dropdown' ? (prompt('Options, separated by commas') || '').split(',').map(x => x.trim()).filter(Boolean) : []}); } draw(); }
      else if (a === 'org') { const n = clean(prompt('Organisation name')); if (!n) return; const id = 'o' + Date.now().toString(36); C.orgs.push({id, name: n, code: o.code, books: ['Main Book']}); const g = gdesc('cash'); S.ledgers.filter(l => g.includes(l.group)).forEach(l => l.orgs = [...new Set([...(l.orgs || [first()]), id])]); save(); await persist(); localStorage.setItem('cb_org', id); d.close(); screen(); }
      else if (a === 'ren') { o.name = clean(prompt('Organisation name', o.name)) || o.name; const c = (prompt('Two letter ID code', o.code) || '').toUpperCase(); if (/^[A-Z]{2}$/.test(c)) o.code = c; draw(); }
      else if (a === 'imp' || a === 'impe') {
        const src = $id('cbS').value; if (!src) return alert('Add another organisation first');
        if (a === 'impe' && !confirm('Entries will be COPIED. Trial Balance and Balance Sheet will then count them twice. Continue?')) return;
        S.ledgers.filter(l => inOrg(l, src)).forEach(l => l.orgs = [...new Set([...(l.orgs || [first()]), o.id])]);
        if (a === 'impe') { const have = new Set(S.vouchers.filter(v => v.org === o.id).map(v => v.copyOf)); S.vouchers.filter(v => (v.org || first()) === src && !have.has(v.id)).forEach(v => S.vouchers.push({...v, id: newVid(v.type), org: o.id, book: o.books[0], copyOf: v.id})); }
        save(); render(); alert('Imported');
      }
      else if (a === 'no') d.close();
      else if (a === 'ok') { await persist(); d.close(); screen(); alert('Saved'); }
    } catch (x) { alert(x.message); }
  };
}
function activity() {
  const d = document.createElement('dialog'); d.id = 'cbE';
  const at = v => v.edited?.at || v.made?.at || 0, list = S.vouchers.filter(v => (v.org || first()) === org().id && at(v) && (M || level(bookOf(v)) !== 'none')).sort((a, b) => at(b) - at(a));
  d.innerHTML = `<div class="cbb"><h3>Activity</h3>${list.map(v => `<div class="cbe"><span><b>${esc(v.id)} · ₹ ${fmt(v.amt)}</b><br><small>Created: ${esc(who(v.made))}${v.edited ? '<br>Edited: ' + esc(who(v.edited)) : ''}</small></span></div>`).join('') || '<p>No activity yet</p>'}<button type="button">Close</button></div>`;
  d.onclick = e => { if (e.target.closest('button')) d.close(); }; d.onclose = () => d.remove(); document.body.appendChild(d); d.showModal();
}
/* who created / edited each entry, for every entry screen */
const sig = v => JSON.stringify({...v, made: 0, edited: 0}), stamp = v => JSON.stringify([v.made, v.edited]);
const seen = new Map(S.vouchers.map(v => [v.id, [sig(v), stamp(v)]])), plain = window.save;
window.save = function () {
  if (me) S.vouchers.forEach(v => {
    const old = seen.get(v.id), x = {name: (!M && prof?.name) || me.displayName || me.email.split('@')[0], email: me.email, id: code(me.uid), at: Date.now()};
    if (!old) v.made ??= x; else if (old[0] !== sig(v) && old[1] === stamp(v)) v.edited = x;
    seen.set(v.id, [sig(v), stamp(v)]);
  });
  return plain.apply(this, arguments);
};
const COLS = {date: 'Date', time: 'Time', by: 'Member', bal: 'Balance', party: 'Party', group: 'Account Group', eg: 'Category', nar: 'Remark', mode: 'Mode', in: 'Cash In', out: 'Cash Out'};
function report() {
  const x = $id('cbr'); x.hidden = !x.hidden;
  x.innerHTML = `<p>The filters above apply to this report.</p><label>Report type<select id="cbT"><option value="">All entries</option><option value="date">Day-wise summary</option><option value="party">Party-wise summary</option><option value="eg">Category-wise summary</option><option value="mode">Payment mode summary</option></select></label>${Object.entries(COLS).map(([k, n]) => `<label class="cbk"><input type="checkbox" value="${k}" checked> ${n}</label>`).join('')}<div class="cbc"><button type="button" data-a="pdf" class="on">PDF / Print</button><button type="button" data-a="csv">Excel (CSV)</button></div>`;
}
function output(kind) {
  const c = [...document.querySelectorAll('#cbr input:checked')].map(x => x.value), r = rows(), by = $id('cbT').value;
  let run = 0; [...r].sort((a, b) => (a.v.date + (a.v.time || '')).localeCompare(b.v.date + (b.v.time || ''))).forEach(x => x.bal = run += x.in ? x.v.amt : -x.v.amt);
  const val = (x, k) => k === 'date' ? displayDate(x.v.date) : k === 'nar' ? x.v.nar || '' : k === 'time' ? x.v.time || '' : k === 'in' ? (x.in ? x.v.amt : '') : k === 'out' ? (x.in ? '' : x.v.amt) : x[k];
  const total = c.map((k, i) => k === 'in' || k === 'out' ? r.reduce((a, x) => a + (x.in === (k === 'in') ? x.v.amt : 0), 0) : i ? '' : 'Total');
  let data = [c.map(k => COLS[k]), ...r.map(x => c.map(k => val(x, k))), total];
  if (by) { const m = {}; r.forEach(x => { const key = by === 'date' ? displayDate(x.v.date) : x[by] || 'None'; m[key] ??= [0, 0]; m[key][x.in ? 0 : 1] += x.v.amt; }); data = [[COLS[by], 'Cash In', 'Cash Out', 'Balance'], ...Object.entries(m).map(([k, v]) => [k, v[0], v[1], v[0] - v[1]])]; }
  if (kind === 'csv') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + data.map(l => l.map(v => { let s = String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }).join(',')).join('\n')])); a.download = 'cash-book.csv'; return a.click(); }
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0';
  f.srcdoc = `<meta charset="utf-8"><style>body{font:12px sans-serif}table{width:100%;border-collapse:collapse}td{border:1px solid #999;padding:4px}tr:first-child{font-weight:700}</style><h2>${esc(BR.heading || 'Account Diary')}</h2><h3>${esc(book())}</h3><table>${data.map(l => `<tr>${l.map(v => `<td>${esc(String(v))}</td>`).join('')}</tr>`).join('')}</table>`;
  f.onload = () => { setTimeout(() => { f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 300); }; document.body.appendChild(f);
}
const css = document.createElement('style');
css.textContent = `#cbE{padding:0!important}#cbE>h3,#cbE>h4,#cbE>div,#cbE>button{margin-left:14px;margin-right:14px}#cbE form{display:flex;flex-direction:column;max-height:calc(94vh - 60px)}#cbE .cbb{flex:1;overflow:auto;padding:12px}#cbE .cbf{display:flex;gap:10px;padding:10px}#cbE .cbf button{flex:1}.cbk4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px}.cbk4[hidden]{display:none}#cbE .cbk4 button{font-size:20px;color:#1f1f2b}#cbE .cbk4 button:last-child{background:#4f46e5;color:#fff}#cbB,#cbO{flex:1;min-width:0;width:auto!important}.cbh{flex-wrap:wrap}#cbk{width:100%;max-width:600px;height:100%;max-height:100%;margin:auto;padding:0;border:0;background:#f5f5fa;color:#1f1f2b}#cbk[open]{display:flex;flex-direction:column}.cbh{display:flex;gap:8px;align-items:center;padding:10px;background:#fff;box-shadow:0 1px 6px #0002}.cbh b{flex:1;font-size:19px}.cbb{flex:1;overflow:auto;padding:10px}.cbf{display:flex;gap:10px;padding:10px;background:#fff}
#cbk button,#cbE button{border:1px solid #c9c9e0;border-radius:10px;background:#fff;color:#4f46e5;padding:10px 12px;font-weight:700}#cbk .cbf button{flex:1;color:#fff;background:#137a3f;border:0}#cbk .cbf button+button{background:#b3261e}#cbk input,#cbk select,#cbE input{width:100%;box-sizing:border-box;padding:11px;border:1px solid #c9c9e0;border-radius:10px;background:#fff;color:#1f1f2b;font:inherit}#cbk label,#cbE label{display:block;margin:8px 0}#cbk .cbk{display:inline-block;margin-right:10px}#cbk .cbk input{width:auto}
.cbt{display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;background:#fff;border-radius:14px;padding:10px;margin:8px 0}.cbt b{display:block}.cbe{display:flex;justify-content:space-between;gap:8px;background:#fff;border:1px solid #e0e0ee;border-radius:14px;padding:11px;margin:8px 0;cursor:pointer}#cbk .g,#cbE .g{color:#137a3f}#cbk .r,#cbE .r{color:#b3261e}
.cbl{max-height:180px;overflow:auto;border:1px solid #c9c9e0;border-radius:10px;background:#fff}#cbk .cbl button,#cbE .cbl button{display:block;width:100%;text-align:left;border:0;color:#1f1f2b}#cbE{width:min(460px,96vw);max-height:94vh;border:0;border-radius:18px;padding:14px;background:#fff;color:#1f1f2b}.cbam{display:flex;gap:6px}.cbc{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#cbE .cbc .on{background:#4f46e5;color:#fff}`;
document.head.appendChild(css);
const add = () => { const w = null; if (!w) return; const b = document.createElement('button'); b.id = 'cbOpen'; b.type = 'button'; b.textContent = '💵 Cash Book'; b.style.cssText = 'display:block;width:100%;margin:8px 0;padding:15px;border:0;border-radius:14px;background:#4f46e5;color:#fff;font:inherit;font-size:18px;font-weight:700'; b.onclick = screen; w.insertBefore(b, w.children[1] || null); };
new MutationObserver(add).observe(document.body, {childList: true, subtree: true}); add();
/* ---- v23: organisations & books on the dashboard, one data set ---- */
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const orgOf = x => x.org || first();
let full = null;
const scoped = fn => function () {
  if (full) return fn.apply(this, arguments);
  full = {l: S.ledgers, v: S.vouchers};
  S.ledgers = full.l.filter(l => orgOf(l) === org().id);
  S.vouchers = full.v.filter(v => orgOf(v) === org().id && bookOf(v) === book());
  try { return fn.apply(this, arguments); } finally { S.ledgers = full.l; S.vouchers = full.v; full = null; }
};
const known = new Set([...S.ledgers, ...S.vouchers].map(x => x.id)), stamped = window.save;
window.save = function () {
  const part = full && {l: S.ledgers, v: S.vouchers};
  if (full) { S.ledgers = [...full.l, ...S.ledgers.filter(x => !full.l.includes(x))]; S.vouchers = [...full.v, ...S.vouchers.filter(x => !full.v.includes(x))]; full = {l: S.ledgers, v: S.vouchers}; }
  [...S.ledgers, ...S.vouchers].forEach(x => { if (!known.has(x.id)) { known.add(x.id); if (!x.org && org().id !== first()) x.org = org().id; if (x.dr && !x.book) x.book = book(); } });
  const r = stamped.apply(this, arguments);
  if (part) { S.ledgers = part.l; S.vouchers = part.v; }
  return r;
};
window.render = scoped(window.render);
/* pickers, search and exports read the selected organisation only */
['pickParty', 'pick', 'selectPaymentMode', 'cbxPick', 'waPick', 'pgPick', 'dashSearch', 'ledgerView', 'ledgerListPage', 'exportExcel', 'exportPDF', 'exportJPG', 'printCurrentReport', 'printVoucher'].forEach(n => { if (typeof window[n] === 'function') window[n] = scoped(window[n]); });
/* lists that re-filter while you type or tap */
const wrapped = new WeakSet(), scopeInputs = () => document.querySelectorAll('dialog[open] input, #ff input').forEach(i => ['oninput', 'onfocus', 'onclick'].forEach(k => { const f = i[k]; if (f && !wrapped.has(f) && !i.closest('.ob,#cbE,#uxCalc')) { const g = scoped(f); wrapped.add(g); i[k] = g; } }));
new MutationObserver(scopeInputs).observe(document.body, {childList: true, subtree: true});
const openForm = window.vForm;
window.vForm = function () { if (!book() || (!M && ['view', 'none'].includes(level()))) return alert('You have view-only access to this book'); return scoped(openForm).apply(this, arguments); };
const ROLES = [['default', 'As in user settings'], ['none', 'No access'], ['view', 'Viewer'], ['create', 'Data Operator'], ['edit', 'Editor'], ['full', 'Book Admin']];
const config = () => { const C = cfg(); C.orgs = JSON.parse(JSON.stringify(orgs())); C.perms = JSON.parse(JSON.stringify(BR.cb?.perms || {})); C.ids = {...BR.cb?.ids, [userKey()]: 0}; return C; };
const clean = n => (n || '').replace(/[.#$\/\[\]|<>]/g, ' ').trim();
const push = C => db.ref('public/brand/cb').set(C).then(() => { BR.cb = C; });
function sheet(html, onClick) {
  const d = document.createElement('dialog'); d.className = 'ob'; d.innerHTML = html + '<button type="button" data-a="x">Close</button>';
  d.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'x') return d.close(); try { await onClick(b, d); } catch (x) { alert(x.message); } };
  d.onclose = () => d.remove(); document.body.appendChild(d); d.showModal(); return d;
}
const done = d => { d.close(); brandOrg(); document.getElementById('obar')?.remove(); document.getElementById('obV')?.remove(); render(); bar(); };
async function members(name) {
  const C = config(), o = C.orgs.find(x => x.id === org().id), k = o.id + '|' + name;
  const users = (await db.ref('users').once('value')).val() || {};
  Object.keys(users).forEach(u => C.ids[u] ??= Math.max(0, ...Object.values(C.ids)) + 1);
  const count = Object.keys(users).filter(u => C.perms[u]?.[k] !== 'none').length;
  const d = sheet(`<h3>${esc(name)}</h3><p>${count + 1} members</p><div class="obr"><b>${esc(o.code)}000</b> Master · Primary Admin</div>${Object.entries(users).map(([u, x]) => `<div class="obr"><b>${esc(o.code + String(C.ids[u]).padStart(3, '0'))}</b> ${esc(x.name)}<br><small>${esc(x.email)}</small><select data-u="${esc(u)}">${ROLES.map(([v, n]) => `<option value="${v}" ${(C.perms[u]?.[k] || 'default') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`).join('') || '<p>Create users first</p>'}<button type="button" class="on" data-a="ok">Save</button>`, async () => { await push(C); done(d); });
  d.onchange = e => { const u = e.target.dataset.u; if (u) (C.perms[u] ??= {})[k] = e.target.value; };
}
function bookMenu(name) {
  const d = sheet(`<h3>${esc(name)}</h3>${[['ren', '✏️ Rename'], ['dup', '📄 Duplicate Book'], ['mem', '👥 Members & roles'], ['mov', '↩ Move Book'], ['del', '🗑 Delete Book']].map(([a, n]) => `<button type="button" data-a="${a}">${n}</button>`).join('')}`, async b => {
    const a = b.dataset.a, C = config(), o = C.orgs.find(x => x.id === org().id), mine = S.vouchers.filter(v => orgOf(v) === o.id && (v.book || o.books[0]) === name);
    if (a === 'mem') { d.close(); return members(name); }
    const copyRoles = (from, to) => Object.values(C.perms).forEach(p => { if (p[from]) p[to] = p[from]; });
    if (a === 'ren' || a === 'dup') {
      const n = clean(prompt('Book name', a === 'dup' ? name + ' copy' : name)); if (!n || o.books.includes(n)) return;
      copyRoles(o.id + '|' + name, o.id + '|' + n);
      if (a === 'dup') o.books.push(n); else { o.books[o.books.indexOf(name)] = n; mine.forEach(v => v.book = n); localStorage.setItem('cb_book', n); BOOK = n; }
    } else if (a === 'del') {
      if (o.books.length < 2) return alert('An organisation needs one book. Add another book first.');
      if ((prompt(`This deletes the book and its ${mine.length} entries. Type the book name to confirm:\n${name}`) || '').trim() !== name) return alert('Not deleted');
      await trash('Book', `${name} (${o.name})`, {orgs: [{...o, books: [name]}], vouchers: mine});
      if (mine.length) S.vouchers = S.vouchers.filter(v => !mine.includes(v));
      o.books.splice(o.books.indexOf(name), 1);
    } else {
      if (mine.length) return alert('Only an empty book can be moved, because its ledgers stay in this organisation');
      const t = C.orgs.find(x => x.name === clean(prompt('Move to which organisation?\n' + C.orgs.filter(x => x !== o).map(x => x.name).join('\n'))));
      if (!t || o.books.length < 2 || t.books.includes(name)) return; o.books.splice(o.books.indexOf(name), 1); t.books.push(name); copyRoles(o.id + '|' + name, t.id + '|' + name);
    }
    save(); await push(C); done(d);
  });
}
function importLedgers() {
  const others = orgs().filter(x => x.id !== org().id);
  if (!others.length) return alert('Create another organisation first');
  const d = sheet(`<h3>Import into ${esc(org().name)}</h3><select id="obS">${others.map(o => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('')}</select><button type="button" data-a="l">Ledgers only</button><button type="button" data-a="e">Ledgers with entries</button>`, b => {
    const src = d.querySelector('#obS').value, here = org().id, tag = here === first() ? undefined : here, map = {};
    S.ledgers.filter(l => orgOf(l) === src).forEach(l => {
      let t = S.ledgers.find(x => orgOf(x) === here && x.name === l.name);
      if (!t) { t = {...l, id: uid('l'), org: tag, copyOf: l.id}; if (b.dataset.a === 'l') t.open = 0; S.ledgers.push(t); }
      map[l.id] = t.id;
    });
    if (b.dataset.a === 'e') { const have = new Set(S.vouchers.filter(v => orgOf(v) === here).map(v => v.copyOf)); S.vouchers.filter(v => orgOf(v) === src && !have.has(v.id)).forEach(v => { if (map[v.dr] && map[v.cr]) S.vouchers.push({...v, id: v.id + '-' + uid(''), dr: map[v.dr], cr: map[v.cr], org: tag, book: book(), copyOf: v.id}); }); }
    save(); alert('Imported'); done(d);
  });
}
/* ---- v31 inventory: items, purchase / sale, processing batches, stock ---- */
const INV = {data: {items: {}, moves: {}}, ref: null, key: ''};
function invLoad() {
  const id = org().id; if (INV.key === id) return; INV.ref?.off(); INV.key = id; INV.data = {items: {}, moves: {}};
  INV.ref = db.ref('inventory/' + id);
  INV.ref.on('value', s => { INV.data = {items: {}, moves: {}, ...(s.val() || {})}; if (document.getElementById('inv')) invDraw(); }, () => {});
}
const UNITS = ['Kg', 'Quintal', 'Ton', 'Gram', 'Bag', 'Piece', 'Litre', 'Box'], F2 = {period: 'all'};
const invSave = (path, val) => INV.ref.child(path).set(val).catch(e => alert('Not saved: ' + e.message + '\nPublish the new rules.'));
const item = i => INV.data.items[i] || {name: '?', unit: ''};
const opt = (list, v) => list.map(([a, b]) => `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${esc(b)}</option>`).join('');
const itemOpts = v => opt([['', 'Select item'], ...Object.entries(INV.data.items).map(([i, x]) => [i, `${x.name} (${x.unit})`])], v);
function invRows() {
  const now = new Date(), ym = d => d.toISOString().slice(0, 7), month = n => ym(new Date(Date.UTC(now.getFullYear(), now.getMonth() + n, 1)));
  return Object.entries(INV.data.moves).map(([id, m]) => ({id, ...m, lines: [...(m.in || []).map(l => ({...l, dir: 1})), ...(m.out || []).map(l => ({...l, dir: -1}))]}))
    .filter(m => m.book === book() && (F2.period === 'all' || (F2.period === 'custom' ? (!F2.from || m.date >= F2.from) && (!F2.to || m.date <= F2.to) : m.date.startsWith(month({this: 0, last: -1, next: 1}[F2.period])))) && (!F2.type || m.type === F2.type) && (!F2.party || m.party === F2.party) && (!F2.status || m.status === F2.status)
      && m.lines.some(l => (!F2.item || l.item === F2.item) && (!F2.group || item(l.item).group === F2.group))).sort((a, b) => b.date.localeCompare(a.date));
}
function invDraw() {
  const d = document.getElementById('inv'), rows = invRows(), tot = {};
  rows.forEach(m => m.lines.forEach(l => { if ((F2.item && l.item !== F2.item && m.type !== 'Processing') || (F2.group && item(l.item).group !== F2.group)) return; const t = tot[l.item] ??= [0, 0]; t[l.dir > 0 ? 0 : 1] += +l.qty; }));
  const parties = [...new Set(Object.values(INV.data.moves).map(m => m.party).filter(Boolean))], groups = [...new Set(Object.values(INV.data.items).map(x => x.group).filter(Boolean))];
  const sel = (k, n, list) => `<label>${n}<select data-f="${k}">${opt(list, F2[k] || '')}</select></label>`, all = a => [['', 'All'], ...a.map(x => [x, x])];
  const line = l => `${item(l.item).name}: ${l.qty} ${item(l.item).unit}`;
  d.querySelector('#invB').innerHTML = `<details><summary>Filters</summary>${sel('period', 'Period', [['all', 'All time'], ['this', 'This month'], ['last', 'Last month'], ['next', 'Next month'], ['custom', 'Custom']])}<label>From<input type="date" data-f="from" value="${F2.from || ''}"></label><label>To<input type="date" data-f="to" value="${F2.to || ''}"></label>
  ${sel('item', 'Item', [['', 'All'], ...Object.entries(INV.data.items).map(([i, x]) => [i, x.name])])}${sel('group', 'Item group', all(groups))}${sel('type', 'Entry type', all(['Purchase', 'Sale', 'Processing']))}${sel('status', 'Processing status', all(['In process', 'Completed']))}${sel('party', 'Party / ledger', all(parties))}</details>
  <table><tr><th>Item</th><th>In</th><th>Out / used</th><th>Net</th></tr>${Object.entries(tot).map(([i, [a, b]]) => `<tr data-item="${esc(i)}"><td><u>${esc(item(i).name)}</u> <small>${esc(item(i).unit)}</small></td><td>${+a.toFixed(3)}</td><td>${+b.toFixed(3)}</td><td><b>${+(a - b).toFixed(3)}</b></td></tr>`).join('')}</table>
  ${rows.map(m => { const used = (m.out || []).reduce((a, l) => a + +l.qty, 0), made = (m.in || []).reduce((a, l) => a + +l.qty, 0); return `<div class="obr"><b>${esc(m.type)}</b> · ${displayDate(m.date)} ${m.bill ? '· Bill ' + esc(m.bill) : ''} ${m.status ? `· <b>${esc(m.status)}</b>` : ''}<br>${m.party ? esc(m.party) + '<br>' : ''}${m.out?.length ? 'Used / sold: ' + esc(m.out.map(line).join(', ')) + '<br>' : ''}${m.in?.length ? 'Received / made: ' + esc(m.in.map(line).join(', ')) + '<br>' : ''}${m.type === 'Processing' && used && made ? `<small>Yield ${(made / used * 100).toFixed(1)}% · loss ${+(used - made).toFixed(3)}</small><br>` : ''}<button type="button" data-edit="${esc(m.id)}">Open / Edit</button></div>`; }).join('') || '<p>No entries</p>'}`;
}
function invEntry(type, id) {
  const m = id ? INV.data.moves[id] : {type, date: today(), in: [], out: []};
  if (!id && !may('add')) return alert('You do not have permission to add');
  if (!Object.keys(INV.data.items).length) return alert('Add an item first');
  const row = (side, l = {}) => `<div class="obl" data-s="${side}"><select>${itemOpts(l.item)}</select><input name="qtyamount" placeholder="Qty" value="${l.qty ?? ''}" style="width:90px"></div>`;
  const side = (s, t) => `<h4>${t}</h4><div id="s_${s}">${(m[s]?.length ? m[s] : [{}]).map(l => row(s, l)).join('')}</div><button type="button" data-a="row" data-side="${s}">+ Item</button>`;
  const ledgers = S.ledgers.filter(l => orgOf(l) === org().id).map(l => l.name);
  const d = sheet(`<h3>${esc(m.type)}</h3><label>Date<input type="date" id="iD" value="${m.date}"></label><label>Bill / voucher no.<input id="iB" value="${esc(m.bill || '')}"></label><label>Party / ledger<select id="iP">${opt([['', 'None'], ...ledgers.map(n => [n, n])], m.party || '')}</select></label>
  ${m.type !== 'Purchase' ? side('out', m.type === 'Sale' ? 'Items sold' : 'Raw material used') : ''}${m.type !== 'Sale' ? side('in', m.type === 'Purchase' ? 'Items purchased' : 'Goods produced') : ''}${m.type === 'Processing' ? `<label>Status<select id="iS">${opt([['In process', 'In process'], ['Completed', 'Completed']], m.status)}</select></label>` : ''}
  <button type="button" class="on" data-a="ok">Save</button>${id && may('del') ? '<button type="button" data-a="del">🗑 Delete</button>' : ''}`, async b => {
    const a = b.dataset.a;
    if (a === 'row') return d.querySelector('#s_' + b.dataset.side).insertAdjacentHTML('beforeend', row(b.dataset.side));
    if (a === 'del') { if (confirm('Delete this entry?')) { await invSave('moves/' + id, null); d.close(); } return; }
    if (id && !may('edit')) return alert('You do not have permission to edit');
    const read = s => [...d.querySelectorAll(`[data-s=${s}]`)].map(r => ({item: r.querySelector('select').value, qty: +r.querySelector('input').value})).filter(l => l.item && l.qty > 0);
    const v = {type: m.type, book: m.book || book(), date: d.querySelector('#iD').value, bill: d.querySelector('#iB').value.trim(), party: d.querySelector('#iP').value, in: read('in'), out: read('out'), status: d.querySelector('#iS')?.value || null, by: me.email};
    if (!v.date || !(v.in.length + v.out.length)) return alert('Enter the date and at least one item with quantity');
    await invSave('moves/' + (id || uid('m')), v); d.close();
  });
}
function invItem(id) {
  const x = id ? INV.data.items[id] : {};
  const d = sheet(`<h3>${id ? 'Edit' : 'New'} item</h3><label>Name<input id="tn" value="${esc(x.name || '')}"></label><label>Group (e.g. Raw material)<input id="tg" list="tgl" value="${esc(x.group || '')}"><datalist id="tgl"><option>Raw material<option>Processed<option>By-product</datalist></label><label>Unit<input id="tu" list="tul" value="${esc(x.unit || 'Kg')}"><datalist id="tul">${UNITS.map(u => `<option>${u}`).join('')}</datalist></label><button type="button" class="on" data-a="ok">Save</button>`, async () => {
    const v = {name: d.querySelector('#tn').value.trim(), group: d.querySelector('#tg').value.trim(), unit: d.querySelector('#tu').value.trim()};
    if (!v.name || !v.unit) return alert('Enter name and unit'); await invSave('items/' + (id || uid('i')), v); d.close();
  });
}
function inventory() {
  invLoad();
  const d = document.createElement('dialog'); d.id = 'inv'; d.className = 'ob';
  d.innerHTML = `<h3>📦 Inventory · ${esc(book())}</h3><div class="obl" style="flex-wrap:wrap"><button type="button" data-n="Purchase">+ Purchase</button><button type="button" data-n="Processing">+ Processing</button><button type="button" data-n="Sale">+ Sale</button><button type="button" data-a="item">+ Item</button></div><div id="invB"></div><button type="button" data-a="x">Close</button>`;
  d.onchange = e => { const k = e.target.dataset.f; if (!k) return; F2[k] = e.target.value; invDraw(); d.querySelector('details').open = true; };
  d.onclick = e => {
    const b = e.target.closest('button'), t = e.target.closest('tr[data-item]');
    if (t) { F2.item = t.dataset.item; return invDraw(); } if (!b) return;
    if (b.dataset.n) invEntry(b.dataset.n); else if (b.dataset.edit) invEntry(null, b.dataset.edit); else if (b.dataset.a === 'item') invItem(F2.item); else if (b.dataset.a === 'x') d.close();
  };
  d.onclose = () => d.remove(); document.body.appendChild(d); d.showModal(); invDraw();
}
/* greeting in the header: name, role and when this person was last here */
let prevSeen;
function greeting() {
  if (!me) return '';
  const key = 'seen_' + me.uid;
  if (prevSeen === undefined) { prevSeen = +localStorage.getItem(key) || Date.parse(me.metadata.lastSignInTime) || 0; const tick = () => document.hidden || localStorage.setItem(key, Date.now()); tick(); setInterval(tick, 30000); }
  const name = (!M && prof?.name) || me.displayName || me.email.split('@')[0], role = M ? 'Master' : prof?.role === 'admin' ? 'Admin' : 'User';
  const last = prevSeen ? new Date(prevSeen).toLocaleString('en-IN', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) : 'first visit';
  return `<div class="hi" data-a="me"><span class="spark">✦</span><div><b>Hi, ${esc(name)}</b> <i>(${role})</i><br><small><span class="dot"></span>${navigator.onLine ? 'Online' : 'Offline'} · Last seen: ${esc(last)}</small></div></div>`;
}
function bar() {
  const nav = document.getElementById('nav');
  if (nav && !document.getElementById('navBox')) { const b = document.createElement('button'); b.id = 'navBox'; b.type = 'button'; b.textContent = '⚙️ Dashboard Boxes'; b.onclick = () => { (0, eval)('drawer')(false); (0, eval)('dashSettings')(); }; nav.appendChild(b); }
  const h = document.querySelector('.dash-wrap .dash-head h2'); if (!h || h.querySelector('#obar')) return; brandOrg();
  [...h.childNodes].forEach(n => { if (n.nodeType === 3) n.remove(); });
  const x = document.createElement('span'); x.id = 'obar';
  x.innerHTML = `${greeting()}<span class="obl"><select id="obO" aria-label="Organisation">${orgs().map(o => `<option value="${esc(o.id)}" ${o.id === org().id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}${M ? '<option value="+">＋ Add organisation</option>' : ''}</select>${M ? '<button type="button" data-a="pick">⋮</button>' : ''}</span>
  <span class="obl"><select id="obB" aria-label="Book">${M ? '<option value="+">＋ Add book</option>' : ''}${myBooks().map(b => `<option ${b === book() ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select><button type="button" data-a="inv">📦 Inventory</button></span>
  `;
  const redraw = () => { x.remove(); document.getElementById('obV')?.remove(); render(); bar(); };
  x.onchange = async e => {
    const v = e.target.value;
    if (v !== '+') { if (e.target.id === 'obO') { localStorage.setItem('cb_org', v); BOOK = ''; localStorage.setItem('cb_book', ''); } else { BOOK = v; localStorage.setItem('cb_book', v); } return redraw(); }
    if (e.target.id === 'obO') { redraw(); return orgForm(); }
    const n = clean(prompt('Book name')), C = config(), o = C.orgs.find(y => y.id === org().id);
    if (n && !o.books.includes(n)) { o.books.push(n); BOOK = n; localStorage.setItem('cb_book', n); try { await push(C); } catch (err) { alert(err.message); } }
    redraw();
  };
  x.onclick = e => { const a = e.target.closest('button,.hi')?.dataset.a; if (a === 'pick') picker(); else if (a === 'inv') inventory(); else if (a === 'me') document.getElementById('cBadge')?.click(); };
  h.appendChild(x); h.insertAdjacentHTML('afterend', '<small id="obV" style="opacity:.7">v32</small>');
}
window.orgSettings = () => { try { (0, eval)('drawer')(false); } catch (e) {} picker(); };
const obCss = document.createElement('style');
obCss.textContent = '.hi{display:flex;gap:10px;align-items:center;margin:8px 0;padding:11px 14px;border-radius:16px;background:linear-gradient(120deg,#1e1b4bcc,#5b21b6cc,#0e7490cc);border:1px solid #a5b4fc66;box-shadow:0 0 18px #818cf866;font-size:16px;font-weight:400;line-height:1.5;cursor:pointer}.hi b{font-size:19px}.hi i{font-style:normal;color:#c7d2fe;font-size:14px}.hi small{font-size:12px;opacity:.9}.spark{font-size:26px;color:#67e8f9;text-shadow:0 0 10px #67e8f9}.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#4ade80;margin-right:5px}body:has(.dash-wrap) #cBadge,body:has(.dash-wrap) #cOut,.dash-tools{display:none!important}.dash-head h2{display:block!important}#obar{display:block!important}#obar>.obl{margin:8px 0}#obar select{flex:1;min-width:0}#inv table{table-layout:fixed;width:100%;border-collapse:collapse;font-size:13px}#inv td,#inv th{border:1px solid #ccd;padding:5px}#kp button{font-family:system-ui,sans-serif!important;font-weight:900!important;font-size:27px!important;color:#000}#kp button:last-child{color:#fff}.dash-head h2{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#obar{display:contents}#obar button,#obar select{font:inherit;font-size:15px;font-weight:700;border:1px solid #ffffff88;border-radius:10px;background:#ffffff22;color:#fff;padding:7px 10px;max-width:100%}#obar .obt{font-size:21px}#obar option{color:#111}';
document.head.appendChild(obCss);
/* ---- v25: organisation switcher at the top, details form, import, full backup ---- */
let INFO = {};
auth.onAuthStateChanged(u => u && db.ref('orginfo').on('value', x => { INFO = x.val() || {}; document.getElementById('obar')?.remove(); document.getElementById('obV')?.remove(); bar(); }, () => {}));
const FIELDS = [['name', 'Organisation name *'], ['type', 'Organisation type'], ['address', 'Address'], ['phone', 'Phone number'], ['email', 'Email'], ['gst', 'GST number']];
/* the app's report header reads the global `org`: fill it from the selected organisation */
const appOrg = (0, eval)('org'), baseOrg = {...appOrg};
function brandOrg() {
  const id = org().id, x = INFO[id] || {};
  for (const k of ['type', 'address', 'phone', 'email', 'gstin', 'logo', 'name']) appOrg[k] = (id === first() ? baseOrg[k] : '') || '';
  Object.assign(appOrg, x.gst !== undefined ? {gstin: x.gst} : {}, Object.fromEntries(['type', 'address', 'phone', 'email', 'logo'].filter(k => x[k] !== undefined).map(k => [k, x[k]])));
  if (id !== first() || x.type !== undefined) appOrg.name = orgs().find(o => o.id === id).name;
}
const head = () => appOrg.name ? `<div class="report-head" style="display:flex;gap:12px;align-items:center;margin-bottom:10px">${/^data:image\//.test(appOrg.logo || '') ? `<img src="${esc(appOrg.logo)}" alt="logo" style="height:64px;max-width:120px;object-fit:contain">` : ''}<div><b style="font-size:18px">${esc(appOrg.name)}</b><div>${esc(appOrg.address || '')}</div><div>${esc([appOrg.phone, appOrg.email, appOrg.gstin && 'GSTIN: ' + appOrg.gstin].filter(Boolean).join(' · '))}</div></div></div>` : '';
const build = window.ppBuild;
if (build) window.ppBuild = function () { brandOrg(); const P = (0, eval)('PS'); if (P?.base && !P.base.includes('class="report-head"')) P.base = head() + P.base; return build.apply(this, arguments); };
const shrinkLogo = file => createImageBitmap(file).then(im => { const k = Math.min(1, 220 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png'); });
function orgForm(id) {
  const old = id ? {...(id === first() ? {...baseOrg, gst: baseOrg.gstin} : {}), ...INFO[id], name: orgs().find(o => o.id === id).name} : {};
  const d = sheet(`<h3>${id ? 'Edit' : 'New'} Organisation</h3>${FIELDS.map(([k, n]) => `<label>${n}<input name="${k}" value="${esc(old[k] || '')}" ${k === 'type' ? 'list="otypes"' : ''} type="${k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'}"></label>`).join('')}<label>Logo<input type="file" name="logo" accept="image/*"></label><img id="lg" src="${esc(old.logo || '')}" ${old.logo ? '' : 'hidden'} style="max-height:80px"><datalist id="otypes">${['Hospital', 'School', 'Shop', 'Firm', 'Office', 'Home'].map(t => `<option>${t}</option>`).join('')}</datalist><button type="button" class="on" data-a="ok">Save</button>`, async () => {
    const val = Object.fromEntries(FIELDS.map(([k]) => [k, d.querySelector(`[name=${k}]`).value.trim()]));
    val.logo = logo; val.name = clean(val.name); val.gst = val.gst.toUpperCase();
    if (!val.name) return alert('Enter the organisation name');
    const C = config(), key = id || uid('o'), {name, ...info} = val;
    if (id) C.orgs.find(o => o.id === id).name = name; else C.orgs.push({id: key, name, code: orgs()[0].code, books: ['Main Book']});
    await db.ref('orginfo/' + key).set(info); await push(C); INFO[key] = info;
    if (!id) { const g = gdesc('cash'), cash = S.ledgers.find(l => g.includes(l.group)); if (cash) S.ledgers.push({...cash, id: uid('l'), org: key, open: 0}); localStorage.setItem('cb_org', key); BOOK = ''; save(); }
    done(d); if (!id) importSheet();
  });
  let logo = old.logo || '';
  d.querySelector('[name=logo]').onchange = e => shrinkLogo(e.target.files[0]).then(u => { logo = u; const i = d.querySelector('#lg'); i.src = u; i.hidden = false; }).catch(() => alert('Could not read this image'));
}
/* a copy goes to the server before anything is deleted; if that fails, nothing is deleted */
const safety = () => db.ref('orgbackup/deleted').set(JSON.stringify({at: Date.now(), ledgers: S.ledgers, vouchers: S.vouchers, groups: S.groups, orgs: orgs(), info: INFO}));
/* one record per deletion, so any of them can be brought back */
const trash = (kind, name, data) => db.ref('orgbackup/trash/' + uid('t')).set({at: Date.now(), by: me.email, kind, name, data: JSON.stringify(data)});
function addBack(d) {
  let n = 0;
  (d.ledgers || []).forEach(l => { if (!S.ledgers.some(x => x.id === l.id)) { S.ledgers.push(l); n++; } });
  (d.vouchers || []).forEach(v => { if (!S.vouchers.some(x => x.id === v.id)) { S.vouchers.push(v); n++; } });
  return n;
}
async function restore(data) {
  const C = config();
  (data.orgs || []).forEach(o => { const t = C.orgs.find(x => x.id === o.id); if (!t) C.orgs.push(o); else o.books.forEach(b => { if (!t.books.includes(b)) t.books.push(b); }); });
  for (const [u, p] of Object.entries(data.perms || {})) C.perms[u] = {...p, ...C.perms[u]};
  await push(C);
  for (const [id, x] of Object.entries(data.info || {})) if (!INFO[id]) { await db.ref('orginfo/' + id).set(x); INFO[id] = x; }
  const n = addBack(data); save(); return n;
}
async function restoreScreen() {
  const t = (await db.ref('orgbackup/trash').once('value')).val() || {};
  const list = Object.entries(t).sort((a, b) => b[1].at - a[1].at), bin = S.bin || [], when = x => x ? new Date(x).toLocaleString('en-IN') : '';
  const row = (title, sub, attr) => `<div class="obr"><b>${esc(title)}</b><br><small>${esc(sub)}</small><br><button type="button" ${attr}>↩ Restore</button></div>`;
  sheet(`<h3>Restore deleted data</h3><h4>Organisations and books</h4>${list.map(([k, x]) => row(`${x.kind}: ${x.name}`, `Deleted ${when(x.at)} by ${x.by}`, `data-k="${esc(k)}"`)).join('') || '<p>Nothing deleted yet</p>'}
  <h4>Deleted entries (recycle bin)</h4>${bin.map((e, i) => { const v = e.items?.[0] || {}; return row(`${v.id || 'Entry'} · ₹ ${fmt(v.amt || 0)}`, `${v.date ? displayDate(v.date) : ''} ${v.nar || ''}`, `data-i="${i}"`); }).join('') || '<p>Recycle bin is empty</p>'}
  <h4>Server copies (adds only what is missing)</h4><button type="button" data-a="latest">↩ From last full backup</button><button type="button" data-a="deleted">↩ From copy made before last delete</button>`, async (b, d) => {
    let n = 0;
    if (b.dataset.i !== undefined) { const e = bin[+b.dataset.i]; n = addBack({vouchers: e.items}); bin.splice(+b.dataset.i, 1); save(); }
    else if (b.dataset.k) { const x = t[b.dataset.k]; n = await restore(JSON.parse(x.data)); await db.ref('orgbackup/trash/' + b.dataset.k).remove(); }
    else { const v = (await db.ref('orgbackup/' + b.dataset.a).once('value')).val(); if (!v) return alert('No such copy on the server'); if (!confirm('Add back everything in this copy that is missing now?')) return; n = await restore(JSON.parse(v)); }
    alert(`Restored ${n} records`); done(d);
  });
}
async function deleteOrg() {
  const id = org().id, name = org().name;
  if (id === first()) return alert('The first organisation holds your original data and cannot be deleted. You can edit its details.');
  const mine = S.vouchers.filter(v => orgOf(v) === id).length, led = S.ledgers.filter(l => orgOf(l) === id).length;
  if ((prompt(`This deletes "${name}" with ${led} ledgers and ${mine} entries. Type the organisation name to confirm:`) || '').trim() !== name) return alert('Not deleted');
  await safety();
  await trash('Organisation', name, {orgs: [orgs().find(o => o.id === id)], info: {[id]: INFO[id] || {}}, perms: Object.fromEntries(Object.entries(BR.cb?.perms || {}).map(([u, p]) => [u, Object.fromEntries(Object.entries(p).filter(([k]) => k.startsWith(id + '|')))])), ledgers: S.ledgers.filter(l => orgOf(l) === id), vouchers: S.vouchers.filter(v => orgOf(v) === id)});
  const C = config(); C.orgs = C.orgs.filter(o => o.id !== id); Object.values(C.perms).forEach(p => Object.keys(p).forEach(k => { if (k.startsWith(id + '|')) delete p[k]; }));
  await push(C); await db.ref('orginfo/' + id).remove(); delete INFO[id];
  S.vouchers = S.vouchers.filter(v => orgOf(v) !== id); S.ledgers = S.ledgers.filter(l => orgOf(l) !== id);
  localStorage.setItem('cb_org', first()); BOOK = ''; save(); document.getElementById('obar')?.remove(); document.getElementById('obV')?.remove(); brandOrg(); render(); bar(); alert('Organisation deleted');
}
function picker() {
  const d = sheet(`<h3>Select Organisation</h3>${orgs().map(o => `<button type="button" data-id="${esc(o.id)}" class="${o.id === org().id ? 'on' : ''}">🏢 <b>${esc(o.name)}</b><br><small>${o.books.length} book(s) · ${M ? 'Master' : 'Member'}${INFO[o.id]?.type ? ' · ' + esc(INFO[o.id].type) : ''}</small></button>`).join('')}${M ? '<button type="button" data-a="new">+ Add new Organisation</button><button type="button" data-a="edit">✏️ Edit selected Organisation</button><button type="button" data-a="imp">⬇ Import into selected</button><button type="button" data-a="bm">📚 Book options (rename, members, delete)</button><button type="button" data-a="delorg" style="color:#b91c1c">🗑 Delete selected Organisation</button><button type="button" data-a="rs">↩ Restore deleted data</button><button type="button" data-a="up">☁ Back up ALL organisations to server</button><button type="button" data-a="dl">💾 Download server backup</button>' : ''}`, async b => {
    if (b.dataset.id) { localStorage.setItem('cb_org', b.dataset.id); BOOK = ''; localStorage.setItem('cb_book', ''); return done(d); }
    const a = b.dataset.a;
    if (a === 'bm') { d.close(); bookMenu(book()); } else if (a === 'rs') { d.close(); await restoreScreen(); } else if (a === 'delorg') { d.close(); await deleteOrg(); } else if (a === 'new') { d.close(); orgForm(); } else if (a === 'edit') { d.close(); orgForm(org().id); } else if (a === 'imp') { d.close(); importSheet(); }
    else if (a === 'up') { await db.ref('orgbackup/latest').set(JSON.stringify({at: Date.now(), ledgers: S.ledgers, vouchers: S.vouchers, groups: S.groups, orgs: orgs(), info: INFO})); alert(`Backed up ${orgs().length} organisation(s), ${S.ledgers.length} ledgers, ${S.vouchers.length} entries`); }
    else if (a === 'dl') { const v = (await db.ref('orgbackup/latest').once('value')).val(); if (!v) return alert('No server backup yet'); const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([v])); l.download = 'all-organisations-backup.json'; l.click(); }
  });
}
function importSheet() {
  const here = org().id, tag = here === first() ? undefined : here, others = orgs().filter(o => o.id !== here);
  const d = sheet(`<h3>Import into ${esc(org().name)}</h3><label>From<select id="imS">${others.map(o => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('')}<option value="file">A backup file</option></select></label><input type="file" id="imF" accept=".json">
  <label>What<select id="imW"><option value="all">All ledgers</option><option value="cr">Creditors only</option><option value="dbt">Debtors only</option><option value="books">Book names and member roles</option></select></label><label><input type="checkbox" id="imE"> Include entries</label><button type="button" class="on" data-a="go">Import</button>`, async () => {
    const src = d.querySelector('#imS').value, what = d.querySelector('#imW').value;
    if (what === 'books') {
      if (src === 'file') return alert('Book names can only be copied from another organisation');
      const C = config(), from = C.orgs.find(o => o.id === src), to = C.orgs.find(o => o.id === here);
      from.books.forEach(b => { if (!to.books.includes(b)) to.books.push(b); Object.values(C.perms).forEach(p => { if (p[src + '|' + b]) p[here + '|' + b] = p[src + '|' + b]; }); });
      await push(C); alert('Books imported'); return done(d);
    }
    let ledgers = S.ledgers.filter(l => orgOf(l) === src), vouchers = S.vouchers.filter(v => orgOf(v) === src);
    if (src === 'file') { const f = d.querySelector('#imF').files[0]; if (!f) return alert('Choose a backup file'); const j = JSON.parse(await f.text()); ledgers = j.ledgers || j.S?.ledgers; vouchers = j.vouchers || j.S?.vouchers || []; if (!Array.isArray(ledgers)) return alert('No ledgers found in this file'); }
    if (what !== 'all') { const g = gdesc(what); ledgers = ledgers.filter(l => g.includes(l.group)); }
    const map = {}; let added = 0, copied = 0;
    ledgers.forEach(l => { let t = S.ledgers.find(x => orgOf(x) === here && x.name === l.name); if (!t) { t = {...l, id: uid('l'), org: tag}; if (!d.querySelector('#imE').checked) t.open = 0; S.ledgers.push(t); added++; } map[l.id] = t.id; });
    if (d.querySelector('#imE').checked) {
      const cash = gdesc('cash').concat(gdesc('bank'));
      vouchers.forEach(v => {
        const key = v.copyOf || v.id; if (S.vouchers.some(x => orgOf(x) === here && x.copyOf === key)) return;
        [v.dr, v.cr].forEach(i => { if (map[i]) return; const l = (src === 'file' ? [] : S.ledgers).find(x => x.id === i && cash.includes(x.group)); if (l) { let t = S.ledgers.find(x => orgOf(x) === here && x.name === l.name); if (!t) { t = {...l, id: uid('l'), org: tag, open: 0}; S.ledgers.push(t); } map[i] = t.id; } });
        if (map[v.dr] && map[v.cr]) { S.vouchers.push({...v, id: v.id + '-' + uid(''), dr: map[v.dr], cr: map[v.cr], org: tag, book: book(), copyOf: key}); copied++; }
      });
    }
    save(); alert(`Imported ${added} ledgers and ${copied} entries`); done(d);
  });
}
new MutationObserver(bar).observe(document.body, {childList: true, subtree: true});
const st = document.createElement('style');
st.textContent = `.obr{border:1px solid #d9d9ee;border-radius:14px;background:#fff;color:#1f1f2b;padding:10px;margin:8px 0}.obr label{display:block;font-size:13px}.obr select,.ob select{width:100%;padding:9px;border-radius:10px;border:1px solid #c9c9e0;background:#fff;color:#1f1f2b}.obl{display:flex;gap:6px;margin-top:6px}.obp{display:block;width:100%;text-align:left;font-size:17px}.ob label{display:block;margin:6px 0}.ob input:not([type=checkbox]){width:100%;box-sizing:border-box;padding:10px;border:1px solid #c9c9e0;border-radius:10px;background:#fff;color:#1f1f2b}.obr button,.ob button{border:1px solid #c9c9e0;border-radius:10px;background:#fff;color:#4f46e5;padding:9px 11px;font-weight:700}.ob{width:min(440px,94vw);max-height:90vh;border:0;border-radius:18px;padding:14px;background:#fff;color:#1f1f2b}.ob>button{display:block;width:100%;margin:7px 0;text-align:left}.ob .on{background:#4f46e5;color:#fff}.ux-hc{display:none!important}`;
document.head.appendChild(st);
render(); bar();
})();
})();

/* ---- cash-book style keypad inside every amount box ---- */
(() => {
  const amount = t => t?.matches?.('input') && (!t.readOnly || t.dataset.amt) && !t.disabled && !t.closest('#uxCalc,#cbE') && (t.dataset.amt || /am(oun)?t|open|bal|price|rate/i.test(t.name + ' ' + t.id) || (t.closest('#ff') && t.type === 'number'));
  const calc = s => { s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/([\d.]+)%/g, '($1/100)'); if (!/^[\d.+\-*/() ]+$/.test(s) || /\*\*|\/\//.test(s)) return NaN; try { return Math.round(Function('return ' + s)() * 100) / 100; } catch (e) { return NaN; } };
  let box = null;
  const pad = document.createElement('div'), out = document.createElement('div');
  pad.id = 'kp'; out.id = 'kpR';
  pad.innerHTML = ['AC', '%', '÷', '⌫', '1', '2', '3', '×', '4', '5', '6', '−', '7', '8', '9', '+', '.', '0', '=', '→'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('');
  const st = document.createElement('style');
  st.textContent = '#kp{position:fixed;left:0;right:0;bottom:0;max-width:520px;margin:auto;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px;background:#fff;box-shadow:0 -4px 18px #0004;z-index:2147483000}#kp button{padding:11px 0;border:0;border-radius:8px;font-size:25px;font-weight:800;background:#f1f1f7;color:#1f1f2b}#kp button:nth-child(4n),#kp button:nth-child(2),#kp button:nth-child(3){background:#e0e7ff;color:#4f46e5}#kp button:last-child{background:#4f46e5;color:#fff}#kpR{font-size:16px;font-weight:700;color:#1f1f2b;background:#eef;border-radius:8px;padding:4px 10px}#kpR:empty{display:none}';
  document.head.appendChild(st);
  const emit = () => ['input', 'change'].forEach(n => box.dispatchEvent(new Event(n, {bubbles: true})));
  const show = () => { const r = calc(box.value); out.textContent = /[^\d.]/.test(box.value) && !isNaN(r) ? '= ' + r : ''; };
  function close() { if (!box) return; const r = calc(box.value || ''); if (!isNaN(r) && String(r) !== box.value) { box.value = r; emit(); } box = null; pad.remove(); out.remove(); }
  /* Enter: fill the amount, close the keypad, move to the next step */
  function next() {
    const t = box; close(); t.blur();
    const area = t.closest('form, dialog') || document.body;
    const all = [...area.querySelectorAll('input:not([type=hidden]):not([type=file]), select, textarea, button[type=submit], .vh-save')].filter(x => !x.disabled && x.getClientRects().length);
    const to = all[all.indexOf(t) + 1] || area.querySelector('button[type=submit], .vh-save') || document.querySelector('.vh-save');
    if (to) { to.focus(); to.scrollIntoView({block: 'center'}); }
  }
  function open(t) {
    if (box === t && pad.isConnected && pad.offsetParent !== undefined && pad.getClientRects().length) return; if (box !== t) close(); box = t; lock(t);
        (t.closest('dialog[open]') || document.body).appendChild(pad); t.after(out); show(); t.scrollIntoView({block: 'center'});
  }
  const lock = t => { if (t.type === 'number') t.type = 'text'; t.dataset.amt = 1; t.readOnly = true; t.inputMode = 'none'; };
  const quiet = () => document.querySelectorAll('input').forEach(t => { if (amount(t) && !t.readOnly) lock(t); });
  new MutationObserver(() => { if (box && !box.isConnected) { box = null; pad.remove(); out.remove(); } quiet(); }).observe(document.body, {childList: true, subtree: true}); quiet();
  document.addEventListener('focusin', e => { if (amount(e.target)) open(e.target); });
  document.addEventListener('click', e => { if (amount(e.target)) open(e.target); });
  document.addEventListener('pointerdown', e => { if (box && e.target !== box && !pad.contains(e.target)) close(); }, true);
  pad.addEventListener('pointerdown', e => e.preventDefault());
  pad.addEventListener('click', e => {
    const k = e.target.dataset.k; if (!k || !box) return;
    if (k === '→') return next();
    if (k === '=') { const r = calc(box.value); if (!isNaN(r)) { box.value = r; emit(); } return show(); }
    box.value = k === 'AC' ? '' : k === '⌫' ? box.value.slice(0, -1) : box.value + k; show();
    if (!isNaN(+box.value)) emit();
  });
})();

/* search popups move above the phone keyboard, and one tap selects */
(() => {
  let dlg = null;
  const search = t => t?.matches?.('input[type=search], input[type=text], input:not([type])') && !t.readOnly && t.closest('dialog[open]') && !t.closest('#ff, .ob, #cbE, #uxCalc, form');
  const fit = () => { if (!dlg?.open) return; const h = window.visualViewport?.height || innerHeight; Object.assign(dlg.style, {marginTop: '4px', marginBottom: 'auto', maxHeight: (h - 8) + 'px', overflowY: 'auto'}); };
  document.addEventListener('focusin', e => { if (search(e.target)) { dlg = e.target.closest('dialog'); fit(); e.target.scrollIntoView({block: 'start'}); } });
  window.visualViewport?.addEventListener('resize', fit);
  document.addEventListener('pointerdown', e => { const a = document.activeElement; if (search(a) && a.closest('dialog').contains(e.target) && !e.target.closest('input, select, textarea')) e.preventDefault(); }, true);
})();

/* amount boxes can never take focus, so the phone keyboard has nothing to open for */
(() => {
  const isAmt = t => t?.matches?.('input[data-amt]') && !t.closest('#cbE');
  const native = HTMLInputElement.prototype.focus;
  HTMLInputElement.prototype.focus = function (...a) { if (!isAmt(this)) return native.apply(this, a); document.activeElement?.blur?.(); this.click(); };
  const lock = () => document.querySelectorAll('input[data-amt]').forEach(t => { if (isAmt(t)) { if (t.style.pointerEvents !== 'none') t.style.pointerEvents = 'none'; t.tabIndex = -1; t.autocomplete = 'off'; if (document.activeElement === t) t.blur(); } });
  new MutationObserver(lock).observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['data-amt']}); lock();
  /* a tap lands on the box around the input */
  document.addEventListener('click', e => { if (e.target.matches?.('input')) return; const t = e.target.querySelector?.(':scope > input[data-amt]'); if (t && isAmt(t)) { document.activeElement?.blur?.(); t.click(); } });
})();
