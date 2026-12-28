/* The share window: one small window, opened from the thing itself (a book, a project, a fleet).
   Keep this file the same in the three apps (CallaaBook, Construction PM, TruckBook).
     open(h)            the window
     settle(o)          people asked by email get what was chosen for them as soon as they accept
     createJoin(o)      invite links: https://…/CallaaBook/join.html#<app>/<code>/<name> opens the app, which asks before joining
     codeIn(text)       the code inside a link or a whole message */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBShare = factory();
})(this, function () {
  'use strict';
  var PAGE = 'https://nhahmed040.github.io/CallaaBook/join.html';
  var APPS = { callaa: 'CallaaBook', cpm: 'Construction PM', truck: 'TruckBook' };
  var T = {
    en: { title: 'Share “{n}”', close: 'Close', signin_note: 'Sign in first. Then you can share with one tap.', signin: 'Sign in', offline_note: 'This is only on this device now. To share it, it must go online.', put_online: 'Put online and share', wait: 'One moment…',
      may: 'What may they do?', people: 'Your people', share: 'Share', none: 'Nobody on your list yet. Send an invite below, or add a person by email.', all: 'Everybody on your list already has it.',
      invite: '💬 Send an invite link', invite_note: 'Good for anyone, also without the app. Whoever has the link can join until you cancel it.', wa: 'WhatsApp', other: 'Other app', copy: 'Copy', copied: 'Copied', copy_failed: 'Hold the text to copy it.',
      msg: '{me} invites you to “{n}” in {app}.\nTap to join:\n{link}\n\nCode, if the link does not open: {code}', me: 'I', msg_i: 'Join “{n}” in {app}.\nTap to join:\n{link}\n\nCode, if the link does not open: {code}',
      email: '✉️ Add a person by email', email_note: 'They get a request in the app. As soon as they accept, “{n}” is shared with them by itself.', send: 'Send request', waiting: 'Waiting for an answer. Gets it after accepting.', waiting0: 'Waiting for an answer', cancel: 'Cancel',
      has: 'Who has it', nobody: 'Only you.', remove: 'Remove', more: 'More', cancel_links: 'Cancel all invite links', cancel_ask: 'Cancel all invite links of “{n}”? People who already joined stay.', cancelled: 'Invite links cancelled', yours: 'Shared with you by {o}.', you_may: 'You may:', leave: 'Leave', got_it: '{p} accepted. “{n}” is shared now.',
      join_ask: 'Join “{n}”?', join_what: 'Join what was shared with you?', join_signin: 'Sign in first. Then you join “{n}”.', bad: 'This invite link is not complete. Ask for it again.' },
    om: { title: '“{n}” qoodi', close: 'Cufi', signin_note: 'Dura seeni. Sana booda tuqaatii tokkoon qooduu dandeessa.', signin: 'Seeni', offline_note: 'Kun amma meeshaa kana qofa irra jira. Qooduuf online ta’uu qaba.', put_online: 'Online godhii qoodi', wait: 'Xiqqoo eegi…',
      may: 'Maal gochuu danda’u?', people: 'Namoota kee', share: 'Qoodi', none: 'Tarree kee irra namni hin jiru. Gaditti affeerraa ergi, ykn email’n nama dabali.', all: 'Namoonni tarree kee irra jiran hundi duraan qabu.',
      invite: '💬 Geessituu affeerraa ergi', invite_note: 'Nama kamiifuu ni ta’a, appii malee illee. Hanga ati haqxutti namni geessituu qabu makamuu danda’a.', wa: 'WhatsApp', other: 'Appii biraa', copy: 'Garagalchi', copied: 'Garagalfameera', copy_failed: 'Garagalchuuf barreeffama qabii turi.',
      msg: '{me} gara “{n}” {app} keessatti si affeera.\nMakamuuf tuqi:\n{link}\n\nKoodii, yoo geessituun hin banamne: {code}', me: 'Ani', msg_i: '“{n}” {app} keessatti makami.\nMakamuuf tuqi:\n{link}\n\nKoodii, yoo geessituun hin banamne: {code}',
      email: '✉️ Email’n nama dabali', email_note: 'Appii keessatti gaaffiin isa ga’a. Yommuu fudhatu “{n}” ofumaan ni qoodamaaf.', send: 'Gaaffii ergi', waiting: 'Deebii eegaa jira. Erga fudhatee booda argata.', waiting0: 'Deebii eegaa jira', cancel: 'Dhiisi',
      has: 'Eenyutu qaba', nobody: 'Si qofa.', remove: 'Haqi', more: 'Dabalata', cancel_links: 'Geessituu affeerraa hunda haqi', cancel_ask: 'Geessituu affeerraa “{n}” hunda haqxaa? Warri makaman ni hafu.', cancelled: 'Geessituun affeerraa haqameera', yours: '{o} siif qoode.', you_may: 'Ati dandeessa:', leave: 'Keessaa ba’i', got_it: '{p} fudhateera. “{n}” amma qoodameera.',
      join_ask: '“{n}” irratti makamtaa?', join_what: 'Waan siif qoodame irratti makamtaa?', join_signin: 'Dura seeni. Sana booda “{n}” irratti makamta.', bad: 'Geessituun affeerraa kun guutuu miti. Irra deebiin gaafadhu.' },
    am: { title: '“{n}” አጋራ', close: 'ዝጋ', signin_note: 'መጀመሪያ ይግቡ። ከዚያ በአንድ ንክኪ ማጋራት ይችላሉ።', signin: 'ግባ', offline_note: 'ይህ አሁን በዚህ መሣሪያ ላይ ብቻ ነው። ለማጋራት ኦንላይን መሆን አለበት።', put_online: 'ኦንላይን አድርገህ አጋራ', wait: 'ትንሽ ይጠብቁ…',
      may: 'ምን ማድረግ ይችላሉ?', people: 'የእርስዎ ሰዎች', share: 'አጋራ', none: 'በዝርዝርዎ ላይ ማንም የለም። ከታች ግብዣ ይላኩ ወይም በኢሜይል ሰው ይጨምሩ።', all: 'በዝርዝርዎ ያሉ ሁሉ አስቀድመው አላቸው።',
      invite: '💬 የግብዣ ሊንክ ላክ', invite_note: 'ለማንኛውም ሰው ይሆናል፣ መተግበሪያው ባይኖረውም። እስኪሰርዙት ድረስ ሊንኩ ያለው ሰው መቀላቀል ይችላል።', wa: 'WhatsApp', other: 'ሌላ መተግበሪያ', copy: 'ቅዳ', copied: 'ተቀድቷል', copy_failed: 'ለመቅዳት ጽሑፉን ተጭነው ይያዙ።',
      msg: '{me} በ{app} ውስጥ ወደ “{n}” ጋብዞዎታል።\nለመቀላቀል ይንኩ፦\n{link}\n\nሊንኩ ካልተከፈተ ኮድ፦ {code}', me: 'እኔ', msg_i: 'በ{app} ውስጥ “{n}”ን ይቀላቀሉ።\nለመቀላቀል ይንኩ፦\n{link}\n\nሊንኩ ካልተከፈተ ኮድ፦ {code}',
      email: '✉️ በኢሜይል ሰው ጨምር', email_note: 'በመተግበሪያው ጥያቄ ይደርሳቸዋል። ሲቀበሉ “{n}” በራሱ ይጋራላቸዋል።', send: 'ጥያቄ ላክ', waiting: 'መልስ በመጠበቅ ላይ። ከተቀበሉ በኋላ ያገኙታል።', waiting0: 'መልስ በመጠበቅ ላይ', cancel: 'ሰርዝ',
      has: 'ማን አለው', nobody: 'እርስዎ ብቻ።', remove: 'አስወግድ', more: 'ተጨማሪ', cancel_links: 'ሁሉንም የግብዣ ሊንኮች ሰርዝ', cancel_ask: 'የ“{n}” የግብዣ ሊንኮች በሙሉ ይሰረዙ? የተቀላቀሉት ይቆያሉ።', cancelled: 'የግብዣ ሊንኮች ተሰርዘዋል', yours: '{o} አጋርቶዎታል።', you_may: 'ማድረግ የሚችሉት፦', leave: 'ውጣ', got_it: '{p} ተቀብሏል። “{n}” አሁን ተጋርቷል።',
      join_ask: '“{n}”ን ይቀላቀሉ?', join_what: 'የተጋራልዎትን ይቀላቀሉ?', join_signin: 'መጀመሪያ ይግቡ። ከዚያ “{n}”ን ይቀላቀላሉ።', bad: 'ይህ የግብዣ ሊንክ ሙሉ አይደለም። እንደገና ይጠይቁ።' }
  };
  function tr(lang, k, v) { var s = (T[lang] && T[lang][k]) || T.en[k] || k; Object.keys(v || {}).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; }

  /* ----- links ----- */
  function enc(s) { return encodeURIComponent(s).replace(/[!'()*]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }); }   // so that chat apps keep the link in one piece
  function link(app, code, name) { return PAGE + '#' + app + '/' + code + '/' + enc(Array.from(String(name || '')).slice(0, 40).join('')); }
  /* "<app>/<code>/<name>", a whole link, or a message with a link in it */
  function parse(text) {
    var m = /(?:^|join\.html#|#join=|:\/\/join\/)(?:(callaa|cpm|truck)\/)?([a-z0-9]{6,20}\.[A-Za-z0-9]{6,12})(?:\/([^\s\/?#\]]*))?/.exec(String(text || '').trim());
    if (!m) return null;
    var n = ''; try { n = decodeURIComponent(m[3] || ''); } catch (e) { /* cut off in a chat */ }
    return { app: m[1] || '', code: m[2], name: n.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, 60) };
  }
  function codeIn(text) { var p = /join\.html#/.test(String(text || '')) ? parse(text) : null; return p ? p.code : text; }

  /* ----- sending text ----- */
  function send(text, wa) {
    var b = window.AndroidBridge;
    if (b && b.shareText) { b.shareText(text, wa ? 'com.whatsapp' : ''); return; }
    if (!wa && navigator.share) { navigator.share({ text: text }).catch(function () { /* closed */ }); return; }
    var a = document.createElement('a'); a.href = wa ? 'https://wa.me/?text=' + encodeURIComponent(text) : 'mailto:?body=' + encodeURIComponent(text);
    if (wa) { a.target = '_blank'; a.rel = 'noopener'; }
    document.body.appendChild(a); a.click(); a.remove();
  }
  function copy(ta, done, no) {
    function old() { ta.focus(); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* by hand */ } (ok ? done : no)(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, old); else old();
  }

  /* ----- wishes: shared by itself after the person accepts.  Kept in the sign-in settings of this device: { uid, list: [{ k, id, name, r }] } ----- */
  function wishes(cloud) { var c = cloud.cfg(), w = c.wishes; return w && w.uid === c.uid && Array.isArray(w.list) ? w.list : []; }
  function keep(cloud, list) { cloud.patchCfg({ wishes: { uid: cloud.cfg().uid, list: list.slice(-50) } }); }
  /* o = { people, cloud, lang(), toast, ekey, give(id, person, rights) -> Promise } */
  function settle(o) {
    var L = wishes(o.cloud); if (!L.length || !o.people.state().loaded) return Promise.resolve(false);
    var by = {}, any = false, ch = Promise.resolve(); o.people.list().forEach(function (p) { by[o.ekey(p.email)] = p; });
    L.forEach(function (w) {
      var p = by[w.k]; if (!p) return;
      ch = ch.then(function () { return o.give(w.id, p, w.r); }).then(function (ok) {
        if (ok !== false) { any = true; o.toast(tr(o.lang(), 'got_it', { p: p.name || p.email, n: w.name })); return o.people.notify(p.uid, w.id, w.name, w.r.role); }
      }).then(null, function (e) { if (e && e.code === 'network') throw e; })      // no connection: next time; anything else: it cannot be done any more
        .then(function () { keep(o.cloud, wishes(o.cloud).filter(function (x) { return !(x.k === w.k && x.id === w.id); })); });
    });
    return ch.then(function () { return any; }, function () { return any; });
  }

  /* ----- the window -----
     h = { app, people, cloud, lang(), el, btn, toast, fail, ptr(key, vars),   ekey
           name(), id() -> online id or '', signedIn(), signIn(), auto (put online without asking), link() -> Promise,
           owner(), ownerName(), myRole() -> text, leave(),
           roles: [[value, label]], role, setRole(v), rights() -> { role, .. },
           load() -> Promise(members), members() -> { uid: { role, name, email } }, give(person, rights) -> Promise, change(uid, role) -> Promise, remove(uid) -> Promise,
           invite(rights) -> Promise(code), revoke() -> Promise, memberExtra(uid, m, redraw) -> node, more(box, redraw), changed() } */
  function open(h) {
    var el = h.el, X = h.people, ov = el('div', 'overlay open sheetov sharewin'), m = el('div', 'modal'), box = el('div', 'sharebody');
    var ui = { msg: '', mrole: '', mail: false, mailText: '', more: false, busy: false, asked: false };
    function t(k, v) { return tr(h.lang(), k, v); }
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); if (h.changed) h.changed(); }
    function oops(e) { ui.busy = false; var c = e && e.code; if (/^(bad_email|self|already|verify)$/.test(c || '')) h.toast(h.ptr(c)); else h.fail(e); draw(); }
    function who(p) { return p.name ? p.name : p.email; }
    function row(name, sub, acts) {
      var r = el('div', 'shrow'), x = el('span', 'shname'); x.appendChild(el('b', null, name)); if (sub) x.appendChild(el('small', null, sub)); r.appendChild(x);
      var a = el('span', 'shacts'); acts.forEach(function (n) { a.appendChild(n); }); r.appendChild(a); return r;
    }
    function roleSelect(value, on) { var s = el('select'); h.roles.forEach(function (r) { var o = el('option', null, r[1]); o.value = r[0]; s.appendChild(o); }); s.value = value; s.addEventListener('change', function () { on(s.value, s); }); return s; }
    function once(b, f) { return function () { if (ui.busy) return; ui.busy = true; b.disabled = true; f().then(function () { ui.busy = false; draw(); }, oops); }; }
    function act(label, cls, f) { var b = h.btn(label, cls, function () { run(); }), run = once(b, f); return b; }

    function draw() {
      if (!ov.parentNode && ui.shown) return;
      var top = m.scrollTop; box.textContent = '';
      if (!h.signedIn()) { box.appendChild(el('p', 'muted', t('signin_note'))); box.appendChild(h.btn(t('signin'), 'primary block', function () { close(); h.signIn(); })); return; }
      if (!h.id()) {
        if (h.auto) { box.appendChild(el('p', 'muted', t('wait'))); if (!ui.busy) { ui.busy = true; h.link().then(function () { ui.busy = false; start(); }, function (e) { ui.busy = false; h.auto = false; h.fail(e); draw(); }); } return; }
        box.appendChild(el('p', 'muted', t('offline_note'))); box.appendChild(act(t('put_online'), 'primary block', function () { return h.link().then(start); })); return;
      }
      if (!h.owner()) {
        if (h.ownerName()) box.appendChild(el('p', null, t('yours', { o: h.ownerName() })));
        box.appendChild(el('p', 'muted', t('you_may') + ' ' + h.myRole()));
        box.appendChild(h.btn(t('leave'), 'block danger', function () { close(); h.leave(); })); return;
      }
      var M = h.members() || {}, S = X.state(), L = S.on && S.loaded ? X.list() : [], free = L.filter(function (p) { return !M[p.uid]; });
      var f = el('label', 'field'); f.appendChild(el('span', null, t('may'))); f.appendChild(roleSelect(h.role(), function (v) { h.setRole(v); ui.msg = ''; draw(); })); box.appendChild(f);
      if (S.on) {
        box.appendChild(el('h3', null, t('people')));
        if (!S.loaded) box.appendChild(el('p', 'muted small', '…'));
        else if (!free.length) box.appendChild(el('p', 'muted small', t(L.length ? 'all' : 'none')));
        free.forEach(function (p) {
          box.appendChild(row(who(p), p.name ? p.email : '', [act(t('share'), 'primary', function () {
            var r = h.rights();
            return h.give(p, r).then(function () { return X.notify(p.uid, h.id(), h.name(), r.role); }).then(function (ok) { h.toast(h.ptr(ok ? 'shared' : 'no_box', { n: who(p) })); });
          })]));
        });
      }
      /* invite link */
      if (!ui.msg) box.appendChild(act(t('invite'), 'block', function () {
        return h.invite(h.rights()).then(function (code) { var me = (h.cloud.cfg().profile || {}).name; ui.msg = t(me ? 'msg' : 'msg_i', { me: me || '', n: h.name(), app: APPS[h.app], link: link(h.app, code, h.name()), code: code }); });
      }));
      else {
        var ta = el('textarea', 'shmsg'); ta.readOnly = true; ta.rows = 5; ta.value = ui.msg; box.appendChild(ta);
        var tr3 = el('div', 'btnrow shsend');
        tr3.appendChild(h.btn(t('wa'), 'primary', function () { send(ui.msg, true); }));
        tr3.appendChild(h.btn(t('other'), '', function () { send(ui.msg, false); }));
        tr3.appendChild(h.btn(t('copy'), '', function () { copy(ta, function () { h.toast(t('copied')); }, function () { h.toast(t('copy_failed')); }); }));
        box.appendChild(tr3);
      }
      box.appendChild(el('p', 'muted small', h.inviteNote ? h.inviteNote() : t('invite_note')));
      /* by email */
      var W = wishes(h.cloud).filter(function (w) { return w.id === h.id(); }).map(function (w) { return w.k; });
      if (S.on && S.loaded) {
        var mb = h.btn(t('email'), 'block', function () { ui.mail = !ui.mail; draw(); var i = box.querySelector('.shmail'); if (i) i.focus(); }); mb.setAttribute('aria-expanded', ui.mail ? 'true' : 'false'); box.appendChild(mb);
        if (ui.mail && S.verified === false) {
          box.appendChild(el('p', 'warn small', h.ptr('verify')));
          box.appendChild(act(h.ptr('verify_btn'), 'block', function () { return X.sendVerify().then(function () { h.toast(h.ptr('verify_sent', { e: S.email || '' })); }); }));
          box.appendChild(act(h.ptr('verify_done'), 'block', function () { return X.check().then(function (ok) { if (!ok) h.toast(h.ptr('verify_not')); else return X.load(); }); }));
        } else if (ui.mail) {
          var i = el('input', 'shmail'); i.type = 'email'; i.autocomplete = 'off'; i.setAttribute('autocapitalize', 'off'); i.placeholder = h.ptr('email'); i.setAttribute('aria-label', h.ptr('email')); i.value = ui.mailText;
          i.addEventListener('input', function () { ui.mailText = i.value; });
          var ask = act(t('send'), 'primary block', function () {
            var e = i.value.trim(), k = h.ekey(e), r = h.rights();
            return X.ask(e).then(function () { keep(h.cloud, wishes(h.cloud).filter(function (w) { return !(w.k === k && w.id === h.id()); }).concat([{ k: k, id: h.id(), name: h.name(), r: r }])); ui.mailText = ''; ui.mail = false; h.toast(h.ptr('sent', { e: e })); });
          });
          i.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ask.click(); } });
          box.appendChild(i); box.appendChild(ask); box.appendChild(el('p', 'muted small', t('email_note', { n: h.name() })));
        }
        Object.keys(S.asked).forEach(function (k) {
          var mine = W.indexOf(k) >= 0, acts = [];
          if (mine) acts.push(act(t('cancel'), '', function () {
            var rest = wishes(h.cloud).filter(function (w) { return !(w.k === k && w.id === h.id()); }); keep(h.cloud, rest);
            return rest.some(function (w) { return w.k === k; }) ? Promise.resolve() : X.cancelAsk(k);
          }));
          else acts.push(h.btn(t('share'), '', function () { keep(h.cloud, wishes(h.cloud).concat([{ k: k, id: h.id(), name: h.name(), r: h.rights() }])); draw(); }));
          box.appendChild(row(S.asked[k].email, t(mine ? 'waiting' : 'waiting0'), acts));
        });
      }
      /* who has it */
      var U = Object.keys(M); box.appendChild(el('h3', null, t('has') + (U.length ? ' (' + U.length + ')' : '')));
      if (!U.length) box.appendChild(el('p', 'muted small', t('nobody')));
      U.forEach(function (u) {
        var p = M[u], n = p.name || p.email || u, s = roleSelect(p.role, function (v, sel) { sel.disabled = true; h.change(u, v).then(draw, oops); });
        s.setAttribute('aria-label', t('may'));
        var rm = h.btn(t('remove'), 'danger', function () { if (h.confirmRemove(n)) h.remove(u).then(draw, oops); });
        box.appendChild(row(n, p.name ? p.email : '', [s, rm])); if (h.memberExtra) { var x = h.memberExtra(u, p, draw); if (x) box.appendChild(x); }
      });
      /* the rest */
      var mo = h.btn((ui.more ? '▾ ' : '▸ ') + t('more'), 'block', function () { ui.more = !ui.more; draw(); }); mo.setAttribute('aria-expanded', ui.more ? 'true' : 'false'); box.appendChild(mo);
      if (ui.more) {
        if (h.more) h.more(box, function () { ui.msg = ''; draw(); });
        box.appendChild(h.btn(t('cancel_links'), 'block', function () { if (window.confirm(t('cancel_ask', { n: h.name() }))) h.revoke().then(function () { ui.msg = ''; h.toast(t('cancelled')); draw(); }, oops); }));
      }
      m.scrollTop = top;
    }
    /* fresh list of members, and people */
    function start() {
      draw();
      if (!h.signedIn() || !h.id()) return;
      h.load().then(draw, function (e) { if (!e || e.code !== 'network') h.fail(e); });
      if (h.owner()) X.load().then(draw, function () { /* the list as it was */ });
    }
    var hd = el('div', 'shhead'); hd.appendChild(el('h2', null, '👥 ' + t('title', { n: h.name() })));
    var xb = h.btn('✕', 'icon', close); xb.setAttribute('aria-label', t('close')); hd.appendChild(xb);
    m.appendChild(hd); m.appendChild(box); ov.appendChild(m);
    ov.setAttribute('data-ro', '1');
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov); ui.shown = true; start();
    return { close: close, redraw: draw };
  }

  /* ----- joining by a link -----
     o = { app, cloud, lang(), toast, ready(), signIn(), join(code), locked() }.  The link waits in the sign-in settings (one day) until the person has signed in. */
  function createJoin(o) {
    var DAY = 86400000, asking = false;
    function take(text) {
      var p = parse(text); if (!p || (p.app && p.app !== o.app)) { o.toast(tr(o.lang(), 'bad')); return; }
      o.cloud.patchCfg({ join: { c: p.code, n: p.name, at: Date.now() } }); go(true);
    }
    function go(fresh) {
      var j = o.cloud.cfg().join; if (!j || asking) return;
      if (!j.c || Date.now() - j.at > DAY) { o.cloud.patchCfg({ join: null }); return; }
      if (o.locked()) { asking = true; setTimeout(function () { asking = false; go(fresh); }, 1000); return; }     // after the PIN
      if (!o.ready()) { if (fresh) { o.toast(tr(o.lang(), 'join_signin', { n: j.n || '…' })); o.signIn(); } return; }
      o.cloud.patchCfg({ join: null });
      if (window.confirm(j.n ? tr(o.lang(), 'join_ask', { n: j.n }) : tr(o.lang(), 'join_what'))) o.join(j.c);
    }
    function look() {
      var b = window.AndroidBridge, s = ''; if (b && b.takeJoinLink) try { s = b.takeJoinLink(); } catch (e) { /* older app */ }
      if (s) { take(s); return; }
      if (/^#join=/.test(location.hash)) { s = location.hash; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } take(s); return; }
      go(false);
    }
    window.addEventListener('hashchange', look); window.__joinOpened = look;
    return { look: look, go: go };
  }
  return { open: open, settle: settle, createJoin: createJoin, parse: parse, codeIn: codeIn, link: link, tr: tr };
});
