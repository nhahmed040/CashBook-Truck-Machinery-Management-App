/* People you share with, the same list in Construction PM, CallaaBook and TruckBook (one sign-in, one database).
   Keep this file the same in the three apps.
     people/<me>/<other>        my list; the other person may add himself only by accepting my request
     preq/<email>/<from>        a request waiting for the owner of that (confirmed) email address
     inbox/<me>/<from>/<app>/<id>   something shared with me, written only by people on my list
     users/<me>/asked, pgone    what I asked for, and whom I removed (so they are not put back by themselves)
     users/<me>/told/<phone>    what this phone has already shown, so that three apps on one phone do not all show the same
   create({ cloud, app }) : cloud = { db(method, path, body), cfg(), patchCfg(o), authCall(endpoint, payload), token() } */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CBPeople = factory();
})(this, function () {
  'use strict';
  function mail(s) { s = String(s || '').trim().toLowerCase(); return s.length <= 120 && /^[^\s@\/\[\]#$,]+@[^\s@\/\[\]#$,]+\.[^\s@\/\[\]#$,.]+$/.test(s) ? s : ''; }
  function ekey(s) { return mail(s).replace(/\./g, ','); }
  function err(code) { var e = new Error(code); e.code = code; return e; }

  function create(o) {
    var c = o.cloud, app = o.app, now = o.now || function () { return Date.now(); };
    var S = { on: true, verified: null, people: {}, asked: {}, reqs: {}, at: 0, loaded: false };
    var news = null, newsOf = '';
    function me() { return c.cfg().uid || ''; }
    function card() { var g = c.cfg(), p = g.profile || {}; return { name: String(p.name || '').slice(0, 60), email: S.email || g.email || '', at: now() }; }
    /* is my email address confirmed?  Google accounts always are */
    function check() {
      return c.token().then(function (tk) { return c.authCall('lookup', { idToken: tk }); }).then(function (r) {
        var a = r && r.users && r.users[0] || {}, was = S.verified; S.verified = a.emailVerified === true; if (a.email) S.email = a.email;
        if (S.verified && was === false) { c.patchCfg({ exp: 0 }); return c.token().then(function () { return true; }); }   // a new token carries the news
        return S.verified;
      });
    }
    function sendVerify() { return c.token().then(function (tk) { return c.authCall('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: tk }); }); }
    function off(e) { if (e && e.code === 'permission') { S.on = false; return null; } throw e; }
    function load() {
      return check().then(function () {
        S.on = true;
        return Promise.all([c.db('GET', 'people/' + me()).catch(off), c.db('GET', 'users/' + me() + '/asked'), S.verified ? c.db('GET', 'preq/' + ekey(S.email || c.cfg().email)).catch(function (e) { if (e && e.code === 'permission') { c.patchCfg({ exp: 0 }); return null; } throw e; }) : null]);
      }).then(function (r) {
        S.people = r[0] || {}; S.asked = r[1] || {}; S.reqs = r[2] || {}; S.at = now(); S.loaded = true;
        settle();
        return S;
      });
    }
    /* answered: the person is on my list now */
    function settle() {
      Object.keys(S.asked).forEach(function (k) {
        var u = Object.keys(S.people).filter(function (x) { return ekey(S.people[x].email) === k; })[0];
        if (!u) return;
        delete S.asked[k]; addNews('acc', u, S.people[u].name || S.people[u].email, ''); c.db('DELETE', 'users/' + me() + '/asked/' + k).catch(function () {});
      });
    }
    /* the light look between two full ones: new requests, and answers while I wait for one */
    function poll() {
      if (!S.on || !S.loaded || !S.verified) return Promise.resolve(S);
      return c.db('GET', 'preq/' + ekey(S.email || c.cfg().email)).then(function (r) { S.reqs = r || {}; return Object.keys(S.asked).length ? c.db('GET', 'people/' + me()) : null; })
        .then(function (p) { if (p) { S.people = p; settle(); } return S; });
    }
    /* ----- news: answers and shared things, kept on this device until they are cleared ----- */
    function allNews() { if (!news || newsOf !== me()) { newsOf = me(); var g = c.cfg().pnews; news = g && g.uid === newsOf && Array.isArray(g.list) ? g.list : []; } return news; }
    function keepNews() { c.patchCfg({ pnews: { uid: me(), list: news } }); }
    function addNews(kind, id, who, what) { news = [{ k: kind, id: id, who: String(who || ''), what: String(what || ''), at: now(), n: 1 }].concat(allNews().filter(function (x) { return !(x.k === kind && x.id === id); })).slice(0, 20); keepNews(); }
    function seen() { if (allNews().some(function (x) { return x.n; })) { news.forEach(function (x) { delete x.n; }); keepNews(); } }
    function clearNews() { allNews(); news = []; keepNews(); }
    function ask(email) {
      var k = ekey(email);
      if (!k) return Promise.reject(err('bad_email'));
      if (k === ekey(S.email || c.cfg().email)) return Promise.reject(err('self'));
      if (Object.keys(S.people).some(function (u) { return ekey(S.people[u].email) === k; })) return Promise.reject(err('already'));
      if (!S.verified) return Promise.reject(err('verify'));
      var a = { email: mail(email), at: now() };
      return c.db('PUT', 'preq/' + k + '/' + me(), card()).then(function () { return c.db('PUT', 'users/' + me() + '/asked/' + k, a); }).then(function () { S.asked[k] = a; });
    }
    function cancelAsk(k) { return c.db('DELETE', 'preq/' + k + '/' + me()).then(function () { return c.db('DELETE', 'users/' + me() + '/asked/' + k); }).then(function () { delete S.asked[k]; }); }
    function clean(p) { return { name: String(p.name || '').slice(0, 60), email: String(p.email || '').slice(0, 120), at: now() }; }
    function dropReq(from) { return c.db('DELETE', 'preq/' + ekey(S.email || c.cfg().email) + '/' + from).then(function () { delete S.reqs[from]; }); }
    function accept(from) {
      var r = S.reqs[from]; if (!r) return Promise.resolve();
      return c.db('PUT', 'people/' + from + '/' + me(), card()).then(function () { return c.db('PUT', 'people/' + me() + '/' + from, clean(r)); })
        .then(function () { S.people[from] = clean(r); return c.db('DELETE', 'users/' + me() + '/pgone/' + from); }).then(function () { return dropReq(from); });
    }
    function remove(uid) {
      return c.db('PUT', 'users/' + me() + '/pgone/' + uid, true).then(function () { return c.db('DELETE', 'people/' + me() + '/' + uid); })
        .then(function () { delete S.people[uid]; return c.db('DELETE', 'people/' + uid + '/' + me()).catch(function () {}); });
    }
    /* people I already share something with, from the days of invite codes: put on my own list once */
    function adopt(list) {
      var miss = (list || []).filter(function (p) { return p.uid && p.uid !== me() && !S.people[p.uid]; });
      if (!S.on || !S.loaded || !miss.length) return Promise.resolve(false);
      return c.db('GET', 'users/' + me() + '/pgone').then(function (gone) {
        var ch = Promise.resolve(), any = false;
        miss.forEach(function (p) { if (gone && gone[p.uid]) return; ch = ch.then(function () { return c.db('PUT', 'people/' + me() + '/' + p.uid, clean(p)); }).then(function () { S.people[p.uid] = clean(p); any = true; }); });
        return ch.then(function () { return any; });
      });
    }
    /* tell a person that he was added to something; false when I am not on his list (then he needs a code) */
    function notify(uid, id, name, role) {
      return c.db('PUT', 'inbox/' + uid + '/' + me() + '/' + app + '/' + id, { n: String(name || '').slice(0, 80), r: String(role || ''), at: now() }).then(function () { return true; }, function (e) { if (e && e.code === 'permission') return false; throw e; });
    }
    /* what others shared with me in this app: take(item) puts it in my own index; the note is removed after that */
    function pull(take) {
      if (!S.on) return Promise.resolve([]);
      return c.db('GET', 'inbox/' + me()).catch(off).then(function (box) {
        var got = [], ch = Promise.resolve();
        Object.keys(box || {}).forEach(function (from) {
          var m = box[from] && box[from][app]; if (!m) return;
          Object.keys(m).forEach(function (id) {
            var it = { id: id, name: m[id].n, role: m[id].r, from: from, by: (S.people[from] || {}).name || (S.people[from] || {}).email || '' };
            ch = ch.then(function () { return take(it); }).then(function () { got.push(it); addNews('got', id, it.by, it.name); return c.db('DELETE', 'inbox/' + me() + '/' + from + '/' + app + '/' + id); });
          });
        });
        return ch.then(function () { return got; });
      });
    }
    function reset() { news = null; c.patchCfg({ pnews: null }); S = { on: true, verified: null, people: {}, asked: {}, reqs: {}, at: 0, loaded: false }; }
    function list() { return Object.keys(S.people).map(function (u) { return { uid: u, name: S.people[u].name || '', email: S.people[u].email || '' }; }).sort(function (a, b) { return (a.name || a.email).localeCompare(b.name || b.email); }); }
    return { state: function () { return S; }, load: load, check: check, sendVerify: sendVerify, ask: ask, cancelAsk: cancelAsk, accept: accept, refuse: dropReq, remove: remove, adopt: adopt, notify: notify, pull: pull, list: list, reset: reset, poll: poll, news: allNews, seen: seen, clearNews: clearNews };
  }

  /* ---------- the panel ---------- */
  var T = {
    en: { acc: "{n} accepted your request", news: "People and sharing", new: "New", clear: "Clear", nfy: "Show requests and shared projects on this phone when the app is closed", nfy_note: "The phone looks about every 15 minutes, later when it saves battery.", nfy_off: "Notifications of this app are switched off in the phone settings.", nonews: "No news.", title: 'People', intro: 'People you can share with, without codes. The same list works in Construction PM, CallaaBook and TruckBook.', add: 'Add a person', email: 'Their email address', send: 'Send request', sent: 'Request sent. {e} sees it in the app after signing in with this email.', wants: '{n} wants to connect with you', accept: 'Accept', refuse: 'Refuse', waiting: 'Waiting for an answer', cancel: 'Cancel', remove: 'Remove', remove_ask: 'Remove {n} from your list? What you already share stays shared.', none: 'Nobody yet.', bad_email: 'This is not a valid email address.', self: 'This is your own email.', already: 'This person is already on your list.', verify: 'Confirm your email address first. This stops others from using your name.', verify_btn: 'Send me the confirmation email', verify_sent: 'Email sent to {e}. Open the link in it, then tap "I have confirmed".', verify_done: 'I have confirmed', verify_not: 'Not confirmed yet. Open the link in the email first.', off: 'The People list is not switched on yet: the new database rules must be published in Firebase. Invite codes still work.', got: '{b} shared "{n}" with you', someone: 'Someone', req_toast: '{n} wants to connect with you. Tap the bell.', share_with: 'Share with', choose: 'Choose a person', share_btn: 'Share with {n}', shared: 'Shared with {n}', no_box: '{n} is added, but has not accepted you yet. Send a request in Settings, People.', no_people: 'Add people in Settings, People. Then share here with one tap.', code: 'Use an invite code instead', member: 'already has it' },
    om: { acc: "{n} gaaffii kee fudhateera", news: "Namootaa fi qooduu", new: "Haaraa", clear: "Haqi", nfy: "Yeroo appiin cufame gaaffii fi waan naaf qoodame bilbila irratti agarsiisi", nfy_note: "Bilbilli tilmaamaan daqiiqaa 15 keessatti ilaala, yoo baatirii qusatu ni tura.", nfy_off: "Beeksisni appii kanaa qindaa’ina bilbilaa keessatti cufameera.", nonews: "Oduun hin jiru.", title: 'Namoota', intro: 'Namoota koodii malee waliin qooddu. Tarreen kun Construction PM, CallaaBook fi TruckBook keessatti tokko.', add: 'Nama dabali', email: 'Email isaa/ishee', send: 'Gaaffii ergi', sent: 'Gaaffiin ergameera. {e} email kanaan yoo seene app keessatti ni arga.', wants: '{n} si waliin wal qabachuu barbaada', accept: 'Fudhadhu', refuse: 'Didi', waiting: 'Deebii eegaa jira', cancel: 'Dhiisi', remove: 'Haqi', remove_ask: '{n} tarree kee keessaa haqxaa? Wanti amma qooddan akkuma jirutti hafa.', none: 'Ammaaf namni hin jiru.', bad_email: 'Email kun sirrii miti.', self: 'Kun email kee ti.', already: 'Namni kun tarree kee keessa jira.', verify: 'Dura email kee mirkaneessi.', verify_btn: 'Email mirkaneessaa naaf ergi', verify_sent: 'Gara {e} ergameera. Geessituu isaa bani, sana booda "Mirkaneesseera" tuqi.', verify_done: 'Mirkaneesseera', verify_not: 'Ammallee hin mirkanoofne. Dura geessituu email keessaa bani.', off: 'Tarreen Namootaa ammaaf hin banamne: seerri haaraan Firebase irratti maxxanfamuu qaba. Koodiin affeerraa ni hojjeta.', got: '{b} "{n}" siif qoode', someone: 'Namni tokko', req_toast: '{n} si waliin wal qabachuu barbaada. 🔔 tuqi.', share_with: 'Waliin qoodi', choose: 'Nama filadhu', share_btn: '{n} waliin qoodi', shared: '{n} waliin qoodameera', no_box: '{n} dabalameera, garuu ammallee si hin fudhanne. Settings, Namoota keessaa gaaffii ergi.', no_people: 'Settings, Namoota keessatti nama dabali. Sana booda asii qoodi.', code: 'Koodii affeerraa fayyadami', member: 'duraan qaba' },
    am: { acc: "{n} ጥያቄዎን ተቀብሏል", news: "ሰዎችና ማጋራት", new: "አዲስ", clear: "አጽዳ", nfy: "መተግበሪያው ሲዘጋ ጥያቄዎችንና የተጋሩልኝን በስልኩ ላይ አሳይ", nfy_note: "ስልኩ በየ15 ደቂቃው ገደማ ያያል፣ ባትሪ ሲቆጥብ ሊዘገይ ይችላል።", nfy_off: "የዚህ መተግበሪያ ማሳወቂያዎች በስልኩ ቅንብሮች ውስጥ ጠፍተዋል።", nonews: "አዲስ ነገር የለም።", title: 'ሰዎች', intro: 'ያለ ኮድ የሚያጋሯቸው ሰዎች። ዝርዝሩ በConstruction PM፣ CallaaBook እና TruckBook አንድ ነው።', add: 'ሰው ጨምር', email: 'የእሱ/እሷ ኢሜይል', send: 'ጥያቄ ላክ', sent: 'ጥያቄው ተልኳል። {e} በዚህ ኢሜይል ሲገባ በመተግበሪያው ያየዋል።', wants: '{n} ከእርስዎ ጋር መገናኘት ይፈልጋል', accept: 'ተቀበል', refuse: 'አትቀበል', waiting: 'መልስ በመጠበቅ ላይ', cancel: 'ሰርዝ', remove: 'አስወግድ', remove_ask: '{n}ን ከዝርዝርዎ ያስወግዱ? አሁን የሚጋሩት እንዳለ ይቆያል።', none: 'እስካሁን ማንም የለም።', bad_email: 'ይህ ትክክለኛ ኢሜይል አይደለም።', self: 'ይህ የራስዎ ኢሜይል ነው።', already: 'ይህ ሰው በዝርዝርዎ አለ።', verify: 'መጀመሪያ ኢሜይልዎን ያረጋግጡ።', verify_btn: 'የማረጋገጫ ኢሜይል ላክልኝ', verify_sent: 'ወደ {e} ተልኳል። ሊንኩን ከፍተው "አረጋግጫለሁ" ይንኩ።', verify_done: 'አረጋግጫለሁ', verify_not: 'ገና አልተረጋገጠም። መጀመሪያ በኢሜይሉ ያለውን ሊንክ ይክፈቱ።', off: 'የሰዎች ዝርዝር ገና አልተከፈተም፤ አዲሶቹ ደንቦች በFirebase መታተም አለባቸው። የግብዣ ኮዶች ይሠራሉ።', got: '{b} "{n}"ን አጋርቶዎታል', someone: 'አንድ ሰው', req_toast: '{n} ከእርስዎ ጋር መገናኘት ይፈልጋል። ደወሉን 🔔 ይንኩ።', share_with: 'አጋራ ለ', choose: 'ሰው ይምረጡ', share_btn: 'ለ{n} አጋራ', shared: 'ለ{n} ተጋርቷል', no_box: '{n} ተጨምሯል፣ ግን ገና አልተቀበለዎትም። በSettings፣ ሰዎች ጥያቄ ይላኩ።', no_people: 'በSettings፣ ሰዎች ሰው ይጨምሩ። ከዚያ እዚህ በአንድ ንክኪ ያጋሩ።', code: 'በምትኩ የግብዣ ኮድ ተጠቀም', member: 'አስቀድሞ አለው' }
  };
  function tr(lang, k, v) { var s = (T[lang] && T[lang][k]) || T.en[k] || k; Object.keys(v || {}).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; }

  /* ---------- telling the person ---------- */
  var KEY = 'cb.people.phone';
  function native() { var b = typeof window !== 'undefined' && window.AndroidBridge; return b && b.setPeopleWatch ? b : null; }
  function phoneOn() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }
  function allow() { var b = native(); if (b && phoneOn()) try { b.requestNotificationPermission(); } catch (e) { /* asked again later */ } }   // asked at the moment it makes sense
  function phoneSwitch(P, h, t) {
    var b = native(); if (!b) return;
    var l = h.el('label', 'check'), i = h.el('input'), ok = true; i.type = 'checkbox'; i.checked = phoneOn();
    i.addEventListener('change', function () { try { localStorage.setItem(KEY, i.checked ? '1' : '0'); } catch (e) { /* not kept */ } if (i.checked) allow(); if (h.news) h.news.watch(); });
    l.appendChild(i); l.appendChild(h.el('span', null, ' ' + t('nfy'))); P.appendChild(l);
    try { ok = b.notificationsAllowed(); } catch (e) { /* unknown */ }
    P.appendChild(h.el('p', 'small ' + (ok || !i.checked ? 'muted' : 'warn'), t(ok || !i.checked ? 'nfy_note' : 'nfy_off')));
  }

  /* o = { people, cloud, app, title, lang(), el, btn, toast, fail, users(), ready(), changed(), open() }
     tick()  look for requests and answers;  got(list)  things that were shared with me
     count() number for the bell;  rows(box, redraw)  the lines under the bell;  watch()  hand over to the phone, for when the app is closed */
  function createNews(o) {
    var X = o.people, told = {}, desk = typeof navigator !== 'undefined' && /Electron/.test(navigator.userAgent);
    function t(k, v) { return tr(o.lang(), k, v); }
    function line(x) { return x.k === 'acc' ? t('acc', { n: x.who }) : t('got', { b: x.who || t('someone'), n: x.what }); }
    function say(key, text) {
      if (told[key]) return; told[key] = 1;
      if (desk && document.hidden && typeof Notification !== 'undefined') { try { var n = new Notification(o.title, { body: text }); n.onclick = function () { window.focus(); o.open(); }; } catch (e) { /* the bell shows it */ } }
      else o.toast(text);
      var b = native(), d = ''; if (b) try { d = b.peopleDevice(); } catch (e) { /* no name for this phone */ }
      if (d) o.cloud.db('PUT', 'users/' + o.cloud.cfg().uid + '/told/' + d + '/' + key, true).catch(function () { /* at worst it is shown twice */ });
    }
    function fresh() {
      var R = X.state().reqs; Object.keys(R).forEach(function (u) { say('req_' + u, t('req_toast', { n: R[u].name || R[u].email })); });
      X.news().forEach(function (x) { if (x.n) say(x.k + '_' + x.id, line(x)); });
      o.changed(); watch();
    }
    function tick() {
      var full = !X.state().loaded || Date.now() - X.state().at > 300000;
      return (full ? X.load().then(function () { return X.adopt(o.users()); }) : X.poll()).then(fresh).catch(function () { /* tried again later */ });
    }
    function count() { return o.ready() ? Object.keys(X.state().reqs).length + X.news().filter(function (x) { return x.n; }).length : 0; }
    function any() { return o.ready() && (Object.keys(X.state().reqs).length || X.news().length); }
    function rows(box, redraw) {
      if (!any()) return false;
      var el = o.el, R = X.state().reqs, hd = el('div', 'nwhead'); hd.appendChild(el('b', null, t('news')));
      if (X.news().length) hd.appendChild(o.btn(t('clear'), 'small', function () { X.clearNews(); o.changed(); redraw(); }));
      box.appendChild(hd);
      function done(p) { return p.then(function () { o.changed(); watch(); redraw(); }, function (e) { o.fail(e); }); }
      Object.keys(R).forEach(function (u) {
        var r = el('div', 'nwrow new'), a = el('div', 'nwacts'); r.appendChild(el('span', null, t('wants', { n: (R[u].name ? R[u].name + ' ' : '') + '(' + R[u].email + ')' })));
        a.appendChild(o.btn(t('accept'), 'primary', function () { done(X.accept(u).then(allow)); })); a.appendChild(o.btn(t('refuse'), '', function () { done(X.refuse(u)); })); r.appendChild(a); box.appendChild(r);
      });
      X.news().forEach(function (x) { var r = el('div', 'nwrow' + (x.n ? ' new' : '')), d = new Date(x.at); r.appendChild(el('span', null, line(x))); r.appendChild(el('small', 'muted', d.toLocaleDateString() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2))); box.appendChild(r); });
      X.seen(); o.changed();
      return true;
    }
    function watch() {
      var b = native(); if (!b) return;
      var g = o.cloud.cfg(), on = o.ready() && phoneOn() && X.state().on;
      try {
        b.setPeopleWatch(on ? JSON.stringify({ db: String(g.dbUrl || '').replace(/\/+$/, ''), key: g.apiKey, refresh: g.refresh, uid: g.uid, email: ekey(X.state().email || g.email), app: o.app, title: o.title,
          req: t('wants', { n: '{n}' }), acc: t('acc', { n: '{n}' }), got: t('got', { b: '{b}', n: '{n}' }), someone: t('someone') }) : '');
      } catch (e) { /* only the bell then */ }
    }
    function opened() { var b = native(); try { if (b && b.takePeopleOpen()) o.open(); } catch (e) { /* older app */ } }   // the notification was tapped
    function reset() { told = {}; watch(); o.changed(); }
    return { tick: tick, fresh: fresh, count: count, any: any, rows: rows, watch: watch, opened: opened, reset: reset, desk: desk };
  }

  /* h = { people, lang(), el, btn, toast(text), fail(error), redraw() } */
  function panel(P, h) {
    var X = h.people, S = X.state(), el = h.el, t = function (k, v) { return tr(h.lang(), k, v); };
    P.appendChild(el('h2', null, '👥 ' + t('title'))); P.appendChild(el('p', 'muted small', t('intro')));
    function oops(e) { var c = e && e.code; if (T.en[c]) h.toast(t(c)); else h.fail(e); }
    if (!S.loaded) { P.appendChild(el('p', 'muted small', '…')); if (!X.loading) { X.loading = true; X.load().then(function () { X.loading = false; h.redraw(); }, function (e) { X.loading = false; if (e && e.code !== 'network') h.fail(e); }); } return; }
    if (Date.now() - S.at > 15000 && !X.loading) { X.loading = true; X.load().then(function () { X.loading = false; h.redraw(); }, function () { X.loading = false; }); }   // opened later: look again for requests and answers
    if (!S.on) { P.appendChild(el('p', 'warn small', t('off'))); return; }
    if (S.verified === false) {
      P.appendChild(el('p', 'warn small', t('verify')));
      P.appendChild(h.btn(t('verify_btn'), 'block primary', function () { X.sendVerify().then(function () { h.toast(t('verify_sent', { e: S.email || '' })); }, oops); }));
      P.appendChild(h.btn(t('verify_done'), 'block', function () { X.check().then(function (ok) { if (!ok) { h.toast(t('verify_not')); return; } return X.load().then(h.redraw); }).catch(oops); }));
    }
    Object.keys(S.reqs).forEach(function (u) {
      var r = S.reqs[u], row = el('div', 'member'); row.appendChild(el('span', 'mname', t('wants', { n: (r.name ? r.name + ' ' : '') + '(' + r.email + ')' })));
      var a = el('div', 'acts'); a.appendChild(h.btn(t('accept'), 'primary', function () { X.accept(u).then(function () { allow(); h.redraw(); }, oops); })); a.appendChild(h.btn(t('refuse'), '', function () { X.refuse(u).then(h.redraw, oops); })); row.appendChild(a); P.appendChild(row);
    });
    var L = X.list(); if (!L.length) P.appendChild(el('p', 'muted small', t('none')));
    L.forEach(function (p) {
      var row = el('div', 'member'); row.appendChild(el('span', 'mname', p.name ? p.name + ' (' + p.email + ')' : p.email));
      var a = el('div', 'acts'); a.appendChild(h.btn(t('remove'), 'danger', function () { if (window.confirm(t('remove_ask', { n: p.name || p.email }))) X.remove(p.uid).then(h.redraw, oops); })); row.appendChild(a); P.appendChild(row);
    });
    Object.keys(S.asked).forEach(function (k) {
      var row = el('div', 'member'); row.appendChild(el('span', 'mname muted', S.asked[k].email + ' · ' + t('waiting')));
      var a = el('div', 'acts'); a.appendChild(h.btn(t('cancel'), '', function () { X.cancelAsk(k).then(h.redraw, oops); })); row.appendChild(a); P.appendChild(row);
    });
    phoneSwitch(P, h, t);
    if (S.verified === false) return;
    var l = el('label', 'field'), i = el('input'); i.type = 'email'; i.id = 'ppMail'; i.autocomplete = 'off'; i.setAttribute('autocapitalize', 'off'); l.appendChild(el('span', null, t('email'))); l.appendChild(i);
    P.appendChild(l);
    P.appendChild(h.btn('＋ ' + t('send'), 'block primary', function () { var e = i.value.trim(); X.ask(e).then(function () { allow(); h.toast(t('sent', { e: e })); i.value = ''; i.blur(); h.redraw(); }, oops); }));
  }

  /* "Share with": h also has members {uid: ..}, add(person) -> Promise (writes the rights), id, name, role().  Returns false when there is nobody to choose. */
  function shareBox(P, h) {
    var X = h.people, S = X.state(), el = h.el, t = function (k, v) { return tr(h.lang(), k, v); }, L = X.list();
    if (!S.on || !S.loaded) return false;
    if (!L.length) { P.appendChild(el('p', 'muted small', t('no_people'))); return false; }
    var l = el('label', 'field'), s = el('select'); s.className = 'ppwho'; l.appendChild(el('span', null, t('share_with'))); l.appendChild(s);
    [{ uid: '', name: t('choose') }].concat(L).forEach(function (p) { var o = el('option', null, (p.name || p.email) + (h.members[p.uid] ? ' · ' + t('member') : '')); o.value = p.uid; o.disabled = !!h.members[p.uid]; s.appendChild(o); });
    s.value = X.pickd || ''; if (s.value !== (X.pickd || '')) s.value = '';
    P.appendChild(l);
    function who() { return L.filter(function (p) { return p.uid === s.value && !h.members[p.uid]; })[0]; }
    var b = h.btn('', 'block primary', function () {
      var p = who(); if (!p) return; b.disabled = true;
      h.add(p).then(function () { return X.notify(p.uid, h.id, h.name, h.role()); }).then(function (ok) { X.pickd = ''; h.toast(t(ok ? 'shared' : 'no_box', { n: p.name || p.email })); h.redraw(); }, function (e) { b.disabled = false; h.fail(e); });
    });
    function lab() { var p = who(); b.textContent = p ? t('share_btn', { n: p.name || p.email }) : t('choose'); b.disabled = !p; X.pickd = p ? p.uid : ''; }
    s.addEventListener('change', lab); lab();
    return b;       // placed by the caller, below the choice of the role
  }
  return { create: create, createNews: createNews, panel: panel, shareBox: shareBox, tr: tr, mail: mail, ekey: ekey };
});
