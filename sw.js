const CACHE = "puzzle-games-v5";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./audio.js",
  "./help.js",
  "./manifest.json",
  "./sudoku.html",
  "./nonogram.html",
  "./memory.html",
  "./maze.html",
  "./sokoban.html",
  "./sliding.html",
  "./onet.html",
  "./spot.html",
  "./game2048.html",
  "./simon.html",
  "./frogger.html",
  "./breakout.html",
  "./tetris.html",
  "./store.html",
  "./farm.html",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// 네트워크 우선, 실패하면 캐시 (업데이트가 바로 반영되도록)
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
