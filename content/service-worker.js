self.addEventListener("install", () => {
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})

// Always request current content. Keep feedback, orders and other requests out of the cache.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="uk"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Чай опівночі</title><body style="background:#111e31;color:#fff0df;font:1rem system-ui;padding:2rem"><h1>Чай опівночі</h1><p>Зараз немає зв’язку із сайтом. Коли інтернет повернеться, онови сторінку.</p><button onclick="location.reload()">Спробувати ще раз</button></body></html>',
          { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    ),
  )
})
