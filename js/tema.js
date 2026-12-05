// Tema ilk boyamadan önce uygulanır (yanıp sönme olmasın). Satır içi betik yerine ayrı dosya: CSP satır içi betiğe izin vermiyor.
(function () {
  try {
    var t = localStorage.getItem("dersSitesi:tema");
    if (t !== "acik" && t !== "koyu") t = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "acik" : "koyu";
    document.documentElement.dataset.tema = t;
  } catch (e) { document.documentElement.dataset.tema = "koyu"; }
  // Başka bir sitenin çerçevesi içinde açılmayı engelle (GitHub Pages frame-ancestors başlığı veremiyor).
  if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.hidden = true; } }
})();
