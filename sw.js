/* Keeps a copy of the tool on the phone so it opens with no signal.
   The network is always tried first: updates and the site sign-in work as usual.
   The saved copy is used only when there is no connection, or no reply in 3 seconds. */
var CACHE = 'bench-converter-v1';
var FILES = ['./', 'manifest.json', 'calculator-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) {
      return fetch(f, { credentials: 'same-origin', cache: 'reload' }).then(function (r) { return save(c, f, r); });
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      return k.indexOf('bench-converter-') === 0 && k !== CACHE ? caches.delete(k) : null;
    }));
  }).then(function () { return self.clients.claim(); }));
});

/* never save a sign-in page or an error page in place of the tool */
function save(cache, key, res) {
  return res.ok && res.type === 'basic' && !res.redirected ? cache.put(key, res) : null;
}

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== scope.origin) return;
  var key = url.pathname.slice(scope.pathname.length);
  if (key === '' || key === 'index.html') key = './';
  if (FILES.indexOf(key) < 0) return;

  var net = fetch(e.request).then(function (res) {
    var copy = res.clone();
    e.waitUntil(caches.open(CACHE).then(function (c) { return save(c, key, copy); }));
    return res;
  });
  var saved = function () { return caches.open(CACHE).then(function (c) { return c.match(key); }); };
  var slow = new Promise(function (ok) { setTimeout(ok, 3000); }).then(saved);
  e.respondWith(
    Promise.race([net, slow.then(function (r) { return r || net; })])
      .catch(function () { return saved().then(function (r) { return r || Response.error(); }); })
  );
});
