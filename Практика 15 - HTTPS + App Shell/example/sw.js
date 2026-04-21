const APP_SHELL = ["/", "/index.html", "/styles.css", "/app.js"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open("app-shell-v1").then(cache => cache.addAll(APP_SHELL)));
});

