// Spojení se serverem GOSTRIKE. Nahrazuje místnosti od Claude, takže hráči nepotřebují žádný účet.
'use strict';
{
  const ls = { get(k) { try { return localStorage.getItem('gostrike.' + k); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('gostrike.' + k) : localStorage.setItem('gostrike.' + k, v); } catch { } } };
  let key = ls.get('key'); if (!/^[0-9a-f]{32}$/.test(key || '')) { key = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); ls.set('key', key); } // tajné číslo hráče, podle něj ho server pozná příště
  // účet: přihlašovací klíč a jméno, postup se ukládá na server
  let ses = ls.get('ses'), acc = ls.get('acc'), taken = false, leaving = false;
  let ws = null, up = false, me = null, wait = 500, own = false, staff = {}; const rooms = new Map(), conn = [], staffCb = [], first = []; let ready; const meP = new Promise(r => ready = r);
  const send = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  class Room {
    constructor(name) { this.name = name; this.P = new Map(); this.mine = Object.freeze({}); this.sent = {}; this.cb = []; this.list = []; this.t = 0; this.dirty = false; this.full = true; this.joined = null; this.build(); }
    build() { this.list = Object.freeze([...(me ? [{ peer: me.peer, by: me.by, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: this.mine }] : []), ...this.P.values()]); }
    changed() { this.build(); if (this.raf) return; this.raf = setTimeout(() => { this.raf = 0; for (const f of this.cb) f({ peers: this.list }); }, 16); }
    peers() { return this.list; } connected() { return up; }
    onPeers(f) { this.cb.push(f); return () => { this.cb = this.cb.filter(x => x !== f); }; } onConnection(f) { conn.push(f); Promise.resolve().then(() => f(up)); return () => { }; }
    async presence(x) { const d = { ...this.mine, ...x }; for (const k in d) if (d[k] === null || d[k] === undefined) delete d[k]; if (new TextEncoder().encode(JSON.stringify(d)).length > 4000) throw { code: 'invalid_argument' }; this.mine = Object.freeze(d); this.build(); this.dirty = true; if (!this.t) this.t = setTimeout(() => this.flush(), 0); }
    flush() { // posílá jen změněná pole, nejvýš třicetkrát za sekundu
      clearTimeout(this.t); this.t = 0; if (!this.dirty || !up) return; this.dirty = false; const d = {}, now = {}; for (const k in this.mine) { const s = now[k] = JSON.stringify(this.mine[k]); if (this.full || this.sent[k] !== s) d[k] = this.mine[k]; } if (!this.full) for (const k in this.sent) if (!(k in now)) d[k] = null;
      if (this.full || Object.keys(d).length) send({ t: 'p', r: this.name, full: this.full || undefined, d }); this.full = false; this.sent = now; this.t = setTimeout(() => this.flush(), 33); }
    async leave() { send({ t: 'l', r: this.name }); clearTimeout(this.t); rooms.delete(this.name); this.cb = []; }
    join(name) { let r = rooms.get(name); if (!r) { r = new Room(name); rooms.set(name, r); } return new Promise((ok, no) => { r.joined = () => ok(r); setTimeout(() => ok(r), 6000); /* server zrovna neodpovídá: místnost se připojí sama, hned jak naběhne */ send({ t: 'j', r: name }); }); }
  }
  window.AccOld = () => taken ? W.dup[LANG] : ''; // účet je otevřený jinde a tohle okno se už neukládá
  const lobby = new Room('lobby'); rooms.set('lobby', lobby);
  const HN = window.HoloNet ||= { on: {}, own: null, cb: null }; HN.send = o => send({ t: 'holo', ...o });
  const TN = window.TopNet = { cb: null, up: () => up, ask: (by, from) => send({ t: 'top', by, from }), put: (n, v) => { if (up && !taken) { if (ses && ls.get('mv')) { send({ t: 'top', a: 'mv' }); ls.set('mv', null); } send({ t: 'top', a: 'put', n, v }); } } };
  // hodiny serveru: odpověď vznikla někdy mezi odesláním dotazu a příchodem odpovědi, takže každé měření dá jen meze [lo, hi]; platí jejich průnik.
  // Bere se z nich hodnota nejblíž nule: kdo má hodiny v pořádku, tomu se nic neposune.
  let lo = -1e15, hi = 1e15, hiAt = 0; const clock = () => send({ t: 't', d: { a: Date.now() } }); setInterval(clock, 60000);
  const sync = (a, n) => { if (!(a > 0 && n > 0)) return; const x = n - Date.now(), y = n - a; if (y < x) return; lo = Math.max(lo - 5, x); hi = Math.min(hi + 5, y); if (lo > hi) { lo = x; hi = y; } window.SrvOff = Math.round(Math.min(Math.max(0, lo), hi)); };
  const on = {
    t(m) { sync(m.a, m.now); },
    dup() { taken = true; note(W.dup[LANG]); lobbyHello(); },
    me(m) { me = m; own = m.own; sync(hiAt, m.now); for (const ms of [300, 1500, 4000, 9000]) setTimeout(clock, ms); if (m.lost) { ses = acc = null; ls.set('ses', null); ls.set('acc', null); setTimeout(() => { note(W.lost[LANG]); lab(); }, 600); } if (m.bad) { ls.set('owner', null); setTimeout(() => ask(true), 300); } up = true; wait = 500; setTimeout(() => typeof topSend === 'function' && topSend(4000), 0); for (const r of rooms.values()) { r.P.clear(); r.full = r.dirty = true; r.sent = {}; r.changed(); send({ t: 'j', r: r.name }); } ready(); conn.forEach(f => f(true)); },
    s(m) { const r = rooms.get(m.r); if (!r) return; r.P.clear(); for (const [p, by, d] of m.peers) r.P.set(p, wrap(p, by, d)); r.joined?.(); r.joined = null; r.flush(); r.changed(); },
    u(m) { const r = rooms.get(m.r); if (!r) return; const o = r.P.get(m.p), d = m.full ? {} : { ...o?.presence }; for (const k in m.d) if (m.d[k] === null) delete d[k]; else d[k] = m.d[k]; r.P.set(m.p, wrap(m.p, m.b, d)); r.changed(); },
    x(m) { const r = rooms.get(m.r); if (r?.P.delete(m.p)) r.changed(); },
    holo(m) { HN.on = m.on || {}; HN.own = m.own || null; HN.rank = m.rank | 0; HN.sold = m.sold || []; HN.cb?.(); }, holono(m) { HN.cb?.(m.e); }, top(m) { TN.cb?.(m); },
    staff(m) { staff = m.all || {}; if (own) { // server po uspání zapomíná, seznam adminů mu vrátí majitelův prohlížeč
        if (!on.back) { on.back = true; let c = {}; try { c = JSON.parse(ls.get('staff')) || {}; } catch { } for (const id in c) if (!staff[id]) send({ t: 'staff', id, n: c[id], on: true }); }
        const c = {}; for (const id in staff) if (staff[id].r === 'admin') c[id] = staff[id].n || ''; if (Object.keys(c).length || on.kept) { ls.set('staff', JSON.stringify(c)); on.kept = true; } }
      staffCb.forEach(f => f()); }
  };
  const wrap = (peer, by, d) => Object.freeze({ peer, by, isMe: by === me?.by, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze(d || {}) });
  function open() {
    ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); const w = ws; w.onopen = () => { on.back = false; hiAt = Date.now(); send({ t: 'hi', key, adm: ls.get('owner') || undefined, ses: ses || undefined, quiet: taken || undefined }); };
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } on[m.t]?.(m); };
    w.onclose = () => { if (w !== ws) return; const was = up; up = false; for (const r of rooms.values()) { r.P.clear(); r.changed(); } if (was) conn.forEach(f => f(false)); setTimeout(open, wait); wait = Math.min(8000, wait * 1.7); };
  }
  open();
  const api = async (a, o, keep) => { try { return await (await fetch('/ucet/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), keepalive: !!keep })).json(); } catch { return { err: 'net' }; } };
  // ukládání postupu: nejvýš jednou za tři vteřiny, při zavření stránky hned
  let last = 0, unsaved = false; const strip = () => { const { base, ...d } = pf; return d; };
  const save = async d => { unsaved = true; const w = 3000 - (Date.now() - last); if (w > 0) await new Promise(r => setTimeout(r, w)); if (!ses || taken || leaving) throw { code: 'revoked' }; last = Date.now(); unsaved = false; const r = await api('uloz', { s: ses, d }); if (r.err) { unsaved = true; if (r.err === 'ses') throw { code: 'revoked' }; setTimeout(() => { if (ses && !taken) cloudPush(); }, 8000); throw { code: 'unavailable' }; } };
  addEventListener('pagehide', () => { if (ses && !taken && !leaving && (unsaved || Cloud.busy || Cloud.again) && Cloud.ok) api('uloz', { s: ses, d: strip() }, true); });
  const staffDoc = p => ({ get: async () => ({ exists: false, data: () => undefined, metadata: { fromCache: true } }), set: async d => { if (d.r === 'admin') { on.kept = true; send({ t: 'staff', id: p.slice(6), n: d.n, on: true }); } }, delete: async () => { on.kept = true; send({ t: 'staff', id: p.slice(6), on: false }); } });
  const mine = { get: async () => { if (!ses) return { exists: false, data: () => undefined, metadata: { fromCache: true } }; for (let i = 0; ; i++) { const r = await api('data', { s: ses }); if (!r.err) return { exists: !!r.d, data: () => r.d, metadata: { fromCache: false } }; if (r.err === 'ses' || i > 4) throw { code: 'revoked' }; await new Promise(q => setTimeout(q, 1500 * (i + 1))); } }, set: save };
  const doc = p => p.startsWith('staff/') ? staffDoc(p) : mine;
  const db = { doc, collection: () => ({ onSnapshot(f) { const go = () => f({ docs: Object.entries(staff).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } }); staffCb.push(go); go(); return () => { }; } }) };
  const user = { isOwner: async () => { await meP; return own; }, id: async () => { await meP; return me.by; } };
  window.claude = Object.freeze({ use: async n => ({ room: lobby, db, user })[n] || null });

  // texty bez zmínky o Claude a tlačítko Sdílet, které zkopíruje adresu
  const W = { share: ['Sdílet odkaz', 'Share link', 'Поділитися посиланням'], done: ['Zkopírováno', 'Copied', 'Скопійовано'], pw: ['Heslo majitele', 'Owner password', 'Пароль власника'], bad: ['Heslo nesedí, zkus to znovu', 'Wrong password, try again', 'Неправильний пароль, спробуй ще раз'], ok: ['Přihlásit', 'Sign in', 'Увійти'], ok2: ['Uložit', 'Save', 'Зберегти'], own: ['Majitel hry', 'Game owner', 'Власник гри'], no: ['Zrušit', 'Cancel', 'Скасувати'],
    login: ['Přihlásit se', 'Sign in', 'Увійти'], make: ['Vytvořit účet', 'Create account', 'Створити акаунт'], name: ['Jméno (3 až 16 znaků)', 'Name (3 to 16 characters)', "Ім'я (від 3 до 16 знаків)"], pass: ['Heslo (aspoň 8 znaků)', 'Password (at least 8 characters)', 'Пароль (щонайменше 8 знаків)'],
    info: ['Coiny, zbraně, výstroj a statistiky se ti uloží a najdeš je na každém počítači. Co máš teď, si do nového účtu vezmeš s sebou. Heslo si zapamatuj, obnovit ho nejde.', 'Your coins, weapons, gear and stats are saved and waiting on any computer. A new account keeps what you have now. Remember your password, it cannot be recovered.', 'Твої монети, зброя, спорядження і статистика збережуться й будуть на будь-якому комп’ютері. Новий акаунт забере все, що маєш зараз. Запам’ятай пароль, відновити його не можна.'],
    acc: ['Tvůj účet', 'Your account', 'Твій акаунт'], saved: ['Postup se ukládá sám.', 'Your progress is saved automatically.', 'Твій прогрес зберігається сам.'], out: ['Odhlásit', 'Sign out', 'Вийти'], chg: ['Změnit heslo', 'Change password', 'Змінити пароль'], old: ['Současné heslo', 'Current password', 'Поточний пароль'], neu: ['Nové heslo (aspoň 8 znaků)', 'New password (at least 8 characters)', 'Новий пароль (щонайменше 8 знаків)'], chgd: ['Heslo je změněné. Ostatní zařízení se odhlásila.', 'Password changed. Other devices were signed out.', 'Пароль змінено. Інші пристрої вийшли з акаунта.'],
    dup: ['Tvůj účet se otevřel jinde, tady se postup přestal ukládat. Pro pokračování obnov stránku.', 'Your account was opened elsewhere, progress here is no longer saved. Reload to continue.', 'Твій акаунт відкрито деінде, тут прогрес більше не зберігається. Щоб продовжити, онови сторінку.'], lost: ['Přihlášení vypršelo, přihlas se znovu.', 'Your sign-in expired, please sign in again.', 'Термін входу минув, увійди знову.'],
    e: { name: ['Jméno může mít 3 až 16 písmen nebo číslic, bez mezer.', 'Use 3 to 16 letters or digits, no spaces.', "Ім'я: від 3 до 16 літер або цифр, без пробілів."], pass: ['Heslo musí mít aspoň 8 znaků.', 'The password needs at least 8 characters.', 'Пароль має містити щонайменше 8 знаків.'], taken: ['Tohle jméno už někdo má.', 'That name is taken.', "Це ім'я вже зайняте."], wrong: ['Jméno nebo heslo nesedí.', 'Wrong name or password.', "Неправильне ім'я або пароль."], many: ['Moc pokusů, zkus to za 10 minut.', 'Too many tries, try again in 10 minutes.', 'Забагато спроб, спробуй за 10 хвилин.'], x: ['Server teď neodpovídá, zkus to za chvíli.', 'The server is not responding, try again shortly.', 'Сервер не відповідає, спробуй трохи згодом.'] } };
  TX['net.off'] = TX['net.wait']; TX['net.on'] = ['Vyber server a hraj. Kamarádům stačí poslat adresu této stránky, nikdo se nepřihlašuje.', 'Pick a server and play. Just send your friends the address of this page, nobody has to sign in.', 'Вибери сервер і грай. Друзям досить надіслати адресу цієї сторінки, входити нікому не треба.'];
  const sh = document.getElementById('sh'), b = document.createElement('button'), ab = document.createElement('button'); sh.textContent = ''; sh.style.cssText = 'display:flex;gap:8px'; b.type = ab.type = 'button'; b.className = ab.className = 'act'; ab.hidden = true; const lab = () => { b.textContent = W.share[LANG]; ab.textContent = acc || W.login[LANG]; }; lab(); sh.append(ab, b); fetch('/ucet/stav').then(r => r.json()).then(r => { ab.hidden = !r.on; }, () => { }); new MutationObserver(lab).observe(document.documentElement, { attributeFilter: ['lang'] });
  b.onclick = async () => { const u = location.origin + '/'; try { await navigator.clipboard.writeText(u); b.textContent = W.done[LANG]; } catch { b.textContent = u; } setTimeout(lab, 2500); };
  // okno s formulářem: pole [popisek, typ, autocomplete], tlačítka [popisek, akce]; akce vrací chybu, nebo nic
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  function dlg(title, text, fields, acts) {
    document.getElementById('odlg')?.remove(); const D = E('dialog'), F = E('form'), msg = E('p', 'mute'), A = E('div', 'acts'), I = []; D.id = 'odlg'; D.style.cssText = 'background:#0b0e14;color:inherit;border:2px solid #51647f;padding:24px;width:min(420px,94vw)';
    const h = E('h2', '', title); h.style.cssText = 'font-size:24px;line-height:1.1;margin-bottom:12px'; msg.setAttribute('role', 'alert'); msg.style.color = '#ff9c86'; msg.hidden = true; F.append(h); if (text) F.append(E('p', 'mute', text));
    for (const [l, type, ac, v] of fields) { const L = E('label', '', l), i = E('input'); i.type = type; i.autocomplete = ac; i.maxLength = type === 'password' ? 100 : 16; i.value = v || ''; i.style.cssText = 'width:100%;min-height:44px;margin:5px 0 12px;padding:0 12px;background:#090b0f;border:1.5px solid #3d495c'; L.append(i); F.append(L); I.push(i); }
    let busy = false; const run = async f => { if (busy) return; busy = true; const e = await f(I.map(i => i.value)); busy = false; if (e) { msg.textContent = e; msg.hidden = false; } }; A.style.margin = 0;
    acts.forEach(([l, f, c], n) => { const y = E('button', 'act ' + (c || ''), l); y.type = n ? 'button' : 'submit'; if (n) y.onclick = () => run(f); A.append(y); }); const x = E('button', 'act', W.no[LANG]); x.type = 'button'; x.onclick = () => D.remove(); A.append(x);
    F.onsubmit = ev => { ev.preventDefault(); run(acts[0][1]); }; F.append(msg, A); D.append(F); document.body.append(D); D.addEventListener('close', () => D.remove()); D.showModal();
  }
  const err = r => (W.e[r.err] || W.e.x)[LANG], raw = { get(k) { try { return JSON.parse(localStorage.getItem('odpal.' + k)); } catch { return null; } }, set(k, v) { try { v ? localStorage.setItem('odpal.' + k, JSON.stringify(v)) : localStorage.removeItem('odpal.' + k); } catch { } } };
  const enter = (r, p) => { leaving = true; ls.set('ses', r.s); ls.set('acc', r.n); raw.set('pf', p); raw.set('cfg', { ...cfg, nick: r.n }); raw.set('pend', null); location.reload(); };
  const norm = s => s.normalize('NFC').trim();
  function ask(bad) { // majitel otevře adresu s #majitel a zadá heslo
    dlg(W.own[LANG], bad ? W.bad[LANG] : '', [[W.pw[LANG], 'password', 'off']], [[W.ok[LANG], ([v]) => { if (!v.trim()) return W.bad[LANG]; ls.set('owner', v.trim()); history.replaceState(null, '', location.pathname); location.reload(); }]]);
  }
  ab.onclick = () => {
    if (!ses) return dlg(W.login[LANG], W.info[LANG], [[W.name[LANG], 'text', 'username'], [W.pass[LANG], 'password', 'current-password']], [
      [W.login[LANG], async ([n, p]) => { const r = await api('vstup', { n: norm(n), p }); if (r.err) return err(r); ls.set('host', JSON.stringify({ pf, nick: cfg.nick })); enter(r, r.d ? { ...r.d, base: r.d.rev } : null); }], // postup hosta počká stranou na odhlášení
      [W.make[LANG], async ([n, p]) => { const r = await api('novy', { n: norm(n), p }); if (r.err) return err(r); ls.set('host', null); ls.set('mv', '1'); enter(r, { ...pf, base: 0 }); }, 'gold']]);
    dlg(acc, W.saved[LANG], [], [[W.chg[LANG], () => dlg(W.chg[LANG], '', [[W.old[LANG], 'password', 'current-password'], [W.neu[LANG], 'password', 'new-password']], [[W.ok2[LANG], async ([o, n]) => { const r = await api('heslo', { s: ses, p: o, new: n }); if (r.err) return err(r); ses = r.s; ls.set('ses', ses); document.getElementById('odlg')?.remove(); note(W.chgd[LANG]); }]])],
      [W.out[LANG], async () => { if (!taken && Cloud.ok) { await new Promise(r => setTimeout(r, 350)); const r = await api('uloz', { s: ses, d: strip() }); if (r.err && r.err !== 'ses') return err(r); } leaving = true; await api('ven', { s: ses }); ls.set('ses', null); ls.set('acc', null); let h = null; try { h = JSON.parse(ls.get('host')); } catch { } ls.set('host', null); raw.set('pf', h?.pf); raw.set('cfg', { ...cfg, nick: h?.nick || tr('player') + (100 + Math.random() * 900 | 0) }); raw.set('pend', null); raw.set('cme', null); location.reload(); }, 'red']]);
  };
  const hash = () => { if (location.hash === '#majitel') ask(false); }; addEventListener('hashchange', hash); hash();
}
