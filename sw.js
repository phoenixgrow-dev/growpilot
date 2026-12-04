/* GrowPilot Web – Offline-Modus.
 * Lädt die Seite immer zuerst frisch aus dem Netz (Updates kommen so weiter von selbst) und legt eine Kopie ab.
 * Ohne Netz oder bei sehr langsamer Verbindung kommt die zuletzt geladene Kopie. Daten der Nutzer liegen nicht hier, sondern im Browser-Speicher. */
const CACHE = "growpilot-seite-1";
const PAGE = "./";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.add(new Request(PAGE, { cache: "reload" }))).catch(() => {}));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const key = req.mode === "navigate" ? PAGE : req;
  const fromCache = () => caches.match(key).then((hit) => hit || caches.match(PAGE));
  const fromNet = fetch(req, { cache: "no-store" }).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); }
    return res;
  });
  // Nach vier Sekunden ohne Antwort lieber die gespeicherte Kopie zeigen als warten lassen.
  const slow = new Promise((resolve) => setTimeout(() => fromCache().then((hit) => { if (hit) resolve(hit); }), 4000));
  event.respondWith(Promise.race([fromNet.catch(() => fromCache().then((hit) => hit || Response.error())), slow]));
});
