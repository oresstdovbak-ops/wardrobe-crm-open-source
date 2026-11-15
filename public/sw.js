// Мінімальний service worker — лише щоб задовольнити критерії "installable PWA" (Chrome/
// Android вимагає зареєстрований SW з fetch-хендлером поруч із manifest, інакше install-prompt
// (beforeinstallprompt) просто не з'явиться). НАВМИСНО без кешування: CRM активно змінюється,
// закешована стара версія JS-бандлу тихо показувала б застарілий застосунок — тут завжди йде
// напряму в мережу, як без service worker'а взагалі.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
