/* Ikraan's Little Maison — Firebase backend.
   Gives the page the same small API it used inside Claude (db, user, assets, downloads),
   but stores everything in your own free Firebase project. Settings live in config.js. */
(function () {
  window.IK_IMG = {};
  var cfg = window.IKRAAN_CONFIG || {};
  var fb = cfg.firebase || {};
  if (!window.firebase || !fb.apiKey || /PASTE/i.test(fb.apiKey)) {
    window.IK_SETUP_MSG = 'Almost ready — add your Firebase settings to config.js';
    return;
  }
  firebase.initializeApp(fb);
  var auth = firebase.auth();
  var fs = firebase.firestore();
  var owners = (cfg.ownerEmails || []).map(function (e) { return String(e).toLowerCase().trim(); });
  var $ = function (s) { return document.querySelector(s); };

  var ready = new Promise(function (resolve) {
    var tried = false;
    auth.onAuthStateChanged(function (u) {
      if (u) return resolve(u);
      if (tried) return resolve(null);
      tried = true;
      auth.signInAnonymously().catch(function () { resolve(null); });
    });
  });

  var isOwner = function () {
    var u = auth.currentUser;
    return !!(u && u.email && owners.indexOf(u.email.toLowerCase()) >= 0);
  };
  var myName = function () {
    var u = auth.currentUser;
    if (u && u.displayName) return u.displayName;
    try { var n = localStorage.getItem('ik-name'); if (n) return n; } catch (e) {}
    return isOwner() ? 'Ikraan' : '';
  };
  var saveName = function (name) {
    var u = auth.currentUser;
    if (!u) return Promise.resolve();
    try { localStorage.setItem('ik-name', name); } catch (e) {}
    return Promise.all([
      u.updateProfile({ displayName: name }).catch(function () {}),
      fs.doc('profiles/' + u.uid).set({ name: name })
    ]);
  };

  /* images are shrunk on the phone and kept in Firestore (no paid Storage needed) */
  var shrink = function (file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var max = 1280, q = 0.82, w = img.naturalWidth, h = img.naturalHeight;
        var go = function () {
          var s = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.round(w * s); c.height = Math.round(h * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var url = c.toDataURL('image/jpeg', q);
          if (url.length > 900000 && max > 500) { max -= 200; q -= 0.06; return go(); }
          URL.revokeObjectURL(img.src);
          resolve(url);
        };
        go();
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  var user = {
    id: function () { return ready.then(function (u) { return u ? u.uid : null; }); },
    isOwner: function () { return ready.then(isOwner); },
    can: function () { return ready.then(function (u) { return !!u; }); },
    me: function () { return ready.then(function () { return { name: myName() || 'friend' }; }); },
    profiles: function (ids) {
      return Promise.all(ids.map(function (id) {
        return fs.doc('profiles/' + id).get().then(function (d) { return [id, d.exists ? d.data() : null]; }).catch(function () { return [id, null]; });
      })).then(function (rows) { var o = {}; rows.forEach(function (r) { if (r[1]) o[r[0]] = r[1]; }); return o; });
    },
    ensureName: function () {
      if (myName()) return Promise.resolve(true);
      var n = (prompt('What name should Ikraan see on your note?') || '').trim().slice(0, 40);
      if (!n) return Promise.resolve(false);
      return saveName(n).then(function () { return true; });
    }
  };

  var assets = {
    upload: function (file) {
      return shrink(file).then(function (src) {
        return fs.collection('images').add({ src: src, created: Date.now() }).then(function (ref) {
          window.IK_IMG[ref.id] = src;
          return { id: ref.id };
        });
      });
    }
  };

  var downloads = {
    save: function (o) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([o.data], { type: 'text/html' }));
      a.download = o.filename || 'Ikraan.html';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      return Promise.resolve();
    }
  };

  ready.then(function (u) {
    if (!u) return;
    fs.collection('images').onSnapshot(function (s) {
      s.docChanges().forEach(function (ch) {
        if (ch.type === 'removed') delete window.IK_IMG[ch.doc.id];
        else window.IK_IMG[ch.doc.id] = ch.doc.data().src;
      });
      dispatchEvent(new Event('ik-img'));
    }, function () {});
    if (isOwner()) {
      fs.doc('profiles/' + u.uid).get().then(function (d) { if (!d.exists) saveName('Ikraan'); }).catch(function () {});
    }
  });

  var api = { db: fs, user: user, assets: assets, downloads: downloads };
  window.claude = {
    use: function (name) { return ready.then(function (u) { if (!u || !api[name]) throw new Error('unavailable'); return api[name]; }); }
  };

  /* sign-in dialog for Ikraan, and a name changer for readers */
  function signInDialog() {
    var d = document.createElement('dialog');
    d.className = 'ik';
    d.innerHTML = '<form method="dialog"><h3 style="font-size:28px">Welcome home, Ikraan</h3>' +
      '<input type="email" id="ikE" placeholder="Email" autocomplete="username" required>' +
      '<input type="password" id="ikP" placeholder="Password" autocomplete="current-password" required>' +
      '<p class="note" id="ikM" style="margin:0"></p>' +
      '<div class="acts"><button class="btn" value="go">Sign in</button><button class="btn ghost" value="cancel" formnovalidate>Cancel</button></div></form>';
    document.body.appendChild(d);
    d.querySelector('form').addEventListener('submit', function (e) {
      if (e.submitter && e.submitter.value === 'cancel') return;
      e.preventDefault();
      var m = d.querySelector('#ikM'); m.textContent = 'Signing in…';
      auth.signInWithEmailAndPassword(d.querySelector('#ikE').value.trim(), d.querySelector('#ikP').value)
        .then(function () { location.reload(); })
        .catch(function () { m.textContent = 'That email or password did not work.'; });
    });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal();
  }
  document.addEventListener('DOMContentLoaded', function () {
    var link = $('#signin');
    ready.then(function () { if (link) link.textContent = isOwner() ? 'Sign out' : "Ikraan's sign-in"; });
    if (link) link.addEventListener('click', function () {
      if (isOwner()) { if (confirm('Sign out of the maison?')) auth.signOut().then(function () { location.reload(); }); }
      else signInDialog();
    });
    var who = $('#who');
    if (who) who.addEventListener('click', function () {
      if (isOwner() || !auth.currentUser) return;
      var n = (prompt('Your name (shown on your comments and letters):', myName()) || '').trim().slice(0, 40);
      if (n) saveName(n).then(function () { location.reload(); });
    });
  });
})();
