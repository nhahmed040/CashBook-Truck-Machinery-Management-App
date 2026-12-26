/* Restoring from a backup without losing what is on the device: choose single items, they come back as copies.
   "Replace everything" is behind Advanced and asks for the app PIN, or for the word RESTORE.
   Keep this file the same in Construction PM, CallaaBook and TruckBook.
   CBRestore.open({ lang, el, btn, date, items: [{ name, info, pick() }], empty, pinOk(pin) | null, done(n), all() }) */
(function (root) {
  'use strict';
  var T = {
    en: { title: 'Restore from a backup', from: 'Backup of {d}', note: 'Tick what you want back. It comes back as a copy; nothing on this device is changed or deleted.', empty: 'This device is empty, so everything in the backup is put back.', all_btn: 'Restore everything', btn: 'Restore {n} selected', none: 'There is nothing to restore in this backup.', cancel: 'Cancel', adv: 'Advanced', adv_note: 'Replace everything: all data on this device is removed and the backup takes its place. The present data is kept once for "Undo last restore". What is synced online is not deleted.', pin: 'Enter your app PIN', word: 'Type RESTORE to continue', adv_btn: 'Replace everything', wrong_pin: 'Wrong PIN.', wrong_word: 'Type the word RESTORE.' },
    om: { title: 'Kuusaa irraa deebisi', from: 'Kuusaa {d}', note: 'Kan barbaaddu filadhu. Akka garagalchaatti deebi\'a; wanti bilbila kana irra jiru hin jijjiiramu, hin haqamu.', empty: 'Meeshaan kun duwwaa waan ta\'eef wanti kuusaa keessa jiru hundi ni deebi\'a.', all_btn: 'Hunda deebisi', btn: 'Filataman {n} deebisi', none: 'Kuusaa kana keessa wanti deebi\'u hin jiru.', cancel: 'Dhiisi', adv: 'Olaanaa', adv_note: 'Hunda bakka buusi: daataan meeshaa kana irra jiru hundi ni haqama, kuusaan bakka bu\'a. Daataan ammaa yeroo tokkoof ni kuufama. Kan toora interneetii irra jiru hin haqamu.', pin: 'PIN app keetii galchi', word: 'Itti fufuuf RESTORE barreessi', adv_btn: 'Hunda bakka buusi', wrong_pin: 'PIN dogoggora.', wrong_word: 'Jecha RESTORE barreessi.' },
    am: { title: 'ከምትኬ መልስ', from: 'የ{d} ምትኬ', note: 'የሚፈልጉትን ይምረጡ። እንደ ቅጂ ይመለሳል፤ በዚህ መሣሪያ ያለው አይቀየርም፣ አይጠፋም።', empty: 'ይህ መሣሪያ ባዶ ስለሆነ በምትኬው ያለው ሁሉ ይመለሳል።', all_btn: 'ሁሉንም መልስ', btn: 'የተመረጡ {n} መልስ', none: 'በዚህ ምትኬ የሚመለስ የለም።', cancel: 'ሰርዝ', adv: 'የላቀ', adv_note: 'ሁሉንም ተካ፦ በዚህ መሣሪያ ያለው ሁሉ ይወገድና ምትኬው ይተካዋል። የአሁኑ አንድ ጊዜ ይቀመጣል። በኦንላይን ያለው አይጠፋም።', pin: 'የመተግበሪያውን PIN ያስገቡ', word: 'ለመቀጠል RESTORE ብለው ይጻፉ', adv_btn: 'ሁሉንም ተካ', wrong_pin: 'የተሳሳተ PIN።', wrong_word: 'RESTORE የሚለውን ቃል ይጻፉ።' }
  };
  function open(o) {
    function t(k, v) { var s = (T[o.lang] && T[o.lang][k]) || T.en[k]; Object.keys(v || {}).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; }
    var el = o.el, ov = el('div', 'overlay open sheetov rstov'), m = el('div', 'modal'), adv = false, on = {};
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function draw() {
      m.textContent = ''; m.appendChild(el('h2', null, t('title')));
      if (o.date) m.appendChild(el('p', 'muted small', t('from', { d: o.date })));
      if (!o.items.length) m.appendChild(el('p', 'muted', t('none')));
      else if (o.empty) { m.appendChild(el('p', 'small', t('empty'))); m.appendChild(o.btn(t('all_btn'), 'block primary', function () { close(); o.all(); })); }
      else {
        m.appendChild(el('p', 'small', t('note')));
        o.items.forEach(function (x, i) {
          var l = el('label', 'check rstrow'), c = el('input'), s = el('span', 'stext'); c.type = 'checkbox'; c.checked = !!on[i]; c.addEventListener('change', function () { on[i] = c.checked; lab(); });
          s.appendChild(el('b', null, x.name)); if (x.info) s.appendChild(el('small', 'muted', ' ' + x.info)); l.appendChild(c); l.appendChild(s); m.appendChild(l);
        });
        var b = o.btn('', 'block primary', function () { var n = 0; o.items.forEach(function (x, i) { if (on[i]) { x.pick(); n++; } }); close(); o.done(n); });
        var lab = function () { var n = o.items.filter(function (x, i) { return on[i]; }).length; b.textContent = t('btn', { n: n }); b.disabled = !n; };
        lab(); m.appendChild(b);
      }
      m.appendChild(o.btn(t('cancel'), 'block', close));
      if (o.items.length && !o.empty) {
        m.appendChild(o.btn((adv ? '▾ ' : '▸ ') + t('adv'), 'block rstadv', function () { adv = !adv; draw(); }));
        if (adv) {
          m.appendChild(el('p', 'warn small', t('adv_note')));
          var f = el('label', 'field'), i = el('input'); i.className = 'rstkey'; i.type = o.pinOk ? 'password' : 'text'; if (o.pinOk) i.inputMode = 'numeric'; i.autocomplete = 'off';
          f.appendChild(el('span', null, t(o.pinOk ? 'pin' : 'word'))); f.appendChild(i); m.appendChild(f);
          m.appendChild(o.btn(t('adv_btn'), 'block danger', function () {
            if (o.pinOk ? !o.pinOk(i.value) : i.value.trim().toUpperCase() !== 'RESTORE') { window.alert(t(o.pinOk ? 'wrong_pin' : 'wrong_word')); return; }
            close(); o.all();
          }));
        }
      }
    }
    draw(); ov.appendChild(m); document.body.appendChild(ov);
  }
  root.CBRestore = { open: open };
})(window);
