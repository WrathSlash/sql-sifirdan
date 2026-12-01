// Uygulama: adres çubuğu yönlendirici (#/sql/ders/5) + üst kısım (ilerleme, odak sayacı, arama, tekrar rozeti)
import { K, $, $$, durum, vadesiGelen, iki } from "./ortak.js";
import { anaSayfa } from "./sayfalar/ana.js";
import { dersListesi, dersSayfasi } from "./sayfalar/ders.js";
import { alistirmaSayfasi } from "./sayfalar/alistirma.js";
import { tekrarSayfasi } from "./sayfalar/tekrar.js";
import { alanSayfasi } from "./sayfalar/alan.js";
import { sinavSayfasi } from "./sayfalar/sinav.js";
import { semaSayfasi } from "./sayfalar/sema.js";
import { kopyaSayfasi } from "./sayfalar/kopya.js";
import { aramaSayfasi } from "./sayfalar/ara.js";
import { bildirimSayfasi, hakkindaSayfasi } from "./sayfalar/bildirimler.js";

let temizle = null;   // açık sayfanın kapanış işi (ör. video zamanlayıcısı)

function yolCoz() {
  const [yol, sorgu = ""] = location.hash.replace(/^#/, "").split("?");
  const p = yol.split("/").filter(Boolean);
  return { p, q: new URLSearchParams(sorgu) };
}

async function yonlendir() {
  if (temizle) { try { temizle(); } catch (_) {} temizle = null; }
  const { p, q } = yolCoz();
  const main = $("#icerik");
  let aktif = "";
  if (!p.length) temizle = anaSayfa(main);
  else if (p[0] === "sql" && p[1] === "ders" && p[2] !== undefined) { aktif = "sql"; temizle = await dersSayfasi(main, +p[2], +(q.get("t") || 0)); }
  else if (p[0] === "sql" && !p[1]) { aktif = "sql"; temizle = dersListesi(main); }
  else if (p[1] === "alistirma") { aktif = "alistirma"; temizle = alistirmaSayfasi(main, q); }
  else if (p[1] === "tekrar") { aktif = "tekrar"; temizle = tekrarSayfasi(main); }
  else if (p[1] === "alan") { aktif = "alan"; temizle = alanSayfasi(main, q); }
  else if (p[1] === "sinav") { aktif = "sinav"; temizle = sinavSayfasi(main); }
  else if (p[1] === "sema") { aktif = "sema"; temizle = semaSayfasi(main); }
  else if (p[1] === "kopya") { aktif = "kopya"; temizle = await kopyaSayfasi(main); }
  else if (p[1] === "ara") { temizle = await aramaSayfasi(main, q.get("q") || ""); }
  else if (p[0] === "bildirimler") temizle = bildirimSayfasi(main);
  else if (p[0] === "hakkinda") temizle = hakkindaSayfasi(main);
  else temizle = anaSayfa(main);
  $$("#sekmeler a").forEach((a) => a.classList.toggle("aktif", a.dataset.yol === aktif));
  if (!(p[1] === "ders" && q.get("t"))) window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

function ustGuncelle() {
  const n = K.dersler.filter((d) => durum.izlendi[d.id]).length;
  const a = Object.keys(durum.alistirma).length;
  $("#ilerleme-yazi").textContent = `${n}/${K.dersler.length} ders · ${a}/${K.alistirmalar.length} alıştırma`;
  $("#ilerleme-cubuk").style.width = `${(100 * (n / K.dersler.length * 0.6 + a / K.alistirmalar.length * 0.4))}%`;
  const v = vadesiGelen().length;
  $("#tekrar-rozet").hidden = !v; $("#tekrar-rozet").textContent = v;
}

// 25/5 odak sayacı (ADHD: kısa odak blokları + zorunlu mola)
(() => {
  let kalan = 25 * 60, mola = false, z = null;
  const yaz = () => { $("#odak-sure").textContent = `${iki(Math.floor(kalan / 60))}:${iki(kalan % 60)}`; $("#odak-sure").style.color = mola ? "var(--from)" : "var(--yazi)"; };
  $("#odak-btn").onclick = () => {
    if (z) { clearInterval(z); z = null; $("#odak-btn").textContent = "Devam"; return; }
    $("#odak-btn").textContent = "Duraklat";
    z = setInterval(() => {
      if (--kalan <= 0) { mola = !mola; kalan = (mola ? 5 : 25) * 60; alert(mola ? "25 dakika bitti! 5 dakika mola: kalk, su iç, ekrandan uzaklaş." : "Mola bitti. Bir sonraki 25 dakikaya başla!"); }
      yaz();
    }, 1000);
  };
  $("#odak-sifirla").onclick = () => { clearInterval(z); z = null; mola = false; kalan = 25 * 60; $("#odak-btn").textContent = "Başlat"; yaz(); };
  yaz();
})();

$("#arama-form").addEventListener("submit", (e) => { e.preventDefault(); const q = $("#arama-kutu").value.trim(); if (q) location.hash = `#/sql/ara?q=${encodeURIComponent(q)}`; });
document.addEventListener("durum", ustGuncelle);
window.addEventListener("hashchange", yonlendir);
ustGuncelle();
yonlendir();

// İnternetsiz çalışma (alıştırmalar, SQL alanı, sınav; videolar internet ister)
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
