// İnternetsiz çalışma. Kurulumda yalnız site kabuğu iner; kurs verisi, zaman dosyası ve SQL motoru o kurs ilk açıldığında
// önbelleğe girer (kurs sayısı arttıkça ilk ziyaret ağırlaşmasın). Videolar Bunny Stream/YouTube'dan gelir, internet ister.
// Ağ önce, olmazsa önbellek: güncelleme yayınlanınca hemen görünür, internet yoksa son sürüm açılır.
// Yalnız aynı kökenden gelen BAŞARILI (200, tür "basic") yanıtlar önbelleğe girer; hata sayfaları girmez.
const ONBELLEK = "sifirdan-v12";
const KABUK = ["./", "index.html", "css/site.css", "js/tema.js", "js/app.js", "js/ortak.js", "js/sinav-havuz.js", "js/msk.js",
  "js/sayfalar/ana.js", "js/sayfalar/plan.js", "js/sayfalar/ders.js", "js/sayfalar/alistirma.js", "js/sayfalar/tekrar.js", "js/sayfalar/alan.js",
  "js/sayfalar/sinav.js", "js/sayfalar/sema.js", "js/sayfalar/kopya.js", "js/sayfalar/ara.js", "js/sayfalar/bildirimler.js", "js/sayfalar/ek.js", "js/sayfalar/site.js",
  "vendor/playerjs.min.js", "vendor/qrcode.js", "kurslar/katalog.js", "manifest.webmanifest", "ikon.svg"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== ONBELLEK).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;   // YouTube vb. dış istekler önbelleğe alınmaz
  // 2026-12-07 denetim: önbelleğe yazma waitUntil ile olayın ömrüne bağlandı (MDN "Using Service Workers" kalıbı; önceden
  // tarayıcı işçiyi erken kapatırsa yazma yarıda kalabilirdi); ne ağda ne önbellekte olan dosya açıkça Response.error().
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && r.type === "basic") { const k = r.clone(); e.waitUntil(caches.open(ONBELLEK).then((c) => c.put(e.request, k))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
