/* Lerncoaching ZH – KI-Coach als installierbare App (Service Worker)
 * Gilt nur für coach.html. Speichert die Coach-Seite und ihre eigenen Dateien,
 * damit die App auch ohne Netz startet. Immer zuerst das Netz, damit Updates sofort ankommen.
 * Anfragen an den Server (Google Apps Script) und an andere Websites laufen nie über diesen Speicher.
 */
'use strict';
var CACHE = 'lc-coach-app-v1';
var DATEIEN = [
  'coach.html',
  'coach.webmanifest',
  'logo.png',
  'assets/vendor/pdf-lib-1.17.1.min.js',
  'assets/app/icon-192.png',
  'assets/app/icon-512.png'
];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE)
    .then(function (speicher) { return speicher.addAll(DATEIEN); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys()
    .then(function (namen) {
      return Promise.all(namen.filter(function (n) { return n.indexOf('lc-coach-app-') === 0 && n !== CACHE; })
        .map(function (n) { return caches.delete(n); }));
    })
    .then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  var anfrage = ev.request;
  if (anfrage.method !== 'GET') return;                       // Chat- und Login-Anfragen: nie anfassen
  if (new URL(anfrage.url).origin !== self.location.origin) return; // Server, Schriften: nie anfassen
  ev.respondWith(fetch(anfrage)
    .then(function (antwort) {
      if (antwort && antwort.ok && antwort.type === 'basic') {
        var kopie = antwort.clone();
        caches.open(CACHE).then(function (speicher) { return speicher.put(anfrage, kopie); }).catch(function () {});
      }
      return antwort;
    })
    .catch(function () {
      return caches.match(anfrage, { ignoreSearch: true }).then(function (treffer) {
        if (treffer) return treffer;
        if (anfrage.mode === 'navigate') return caches.match('coach.html');
        return Response.error();
      });
    }));
});
