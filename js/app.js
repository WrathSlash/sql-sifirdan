// Uygulama: adres çubuğu yönlendirici (#/sql/ders/5) + üst kısım (ilerleme çizgisi, odak sayacı, arama, tekrar rozeti, tema)
import { K, $, $$, durum, vadesiGelen, iki, bildir } from "./ortak.js";
import { anaSayfa } from "./sayfalar/ana.js";
import { planSayfasi } from "./sayfalar/plan.js";
import { dersListesi, dersSayfasi } from "./sayfalar/ders.js";
import { alistirmaSayfasi } from "./sayfalar/alistirma.js";
import { tekrarSayfasi } from "./sayfalar/tekrar.js";
import { alanSayfasi } from "./sayfalar/alan.js";
import { sinavSayfasi } from "./sayfalar/sinav.js";
import { semaSayfasi } from "./sayfalar/sema.js";
import { kopyaSayfasi } from "./sayfalar/kopya.js";
import { aramaSayfasi } from "./sayfalar/ara.js";
import { bildirimSayfasi, hakkindaSayfasi, aktarSayfasi } from "./sayfalar/bildirimler.js";

let temizle = null;   // açık sayfanın kapanış işi (ör. video zamanlayıcısı)
const BASLIK = "SQL Sıfırdan";

function yolCoz() {
  const [yol, sorgu = ""] = location.hash.replace(/^#/, "").split("?");
  const p = yol.split("/").filter(Boolean);
  return { p, q: new URLSearchParams(sorgu) };
}

async function yonlendir() {
  if (temizle) { try { temizle(); } catch (_) {} temizle = null; }
  document.body.classList.remove("odak-modu", "oynatici-sayfa", "mufredat-kapali");
  const { p, q } = yolCoz();
  const main = $("#icerik");
  let aktif = "", ad = "";
  if (!p.length) { aktif = "ana"; temizle = anaSayfa(main); }
  else if (p[0] === "sql" && p[1] === "ders" && p[2] !== undefined) { aktif = "sql"; ad = `Ders ${iki(+p[2] || 0)}`; temizle = await dersSayfasi(main, +p[2], +(q.get("t") || 0) || 0); }
  else if (p[0] === "sql" && !p[1]) { aktif = "sql"; ad = "Kurs"; temizle = dersListesi(main); }
  else if (p[1] === "plan") { aktif = "plan"; ad = "Plan"; temizle = planSayfasi(main); }
  else if (p[1] === "alistirma") { aktif = "alistirma"; ad = "Alıştırma"; temizle = alistirmaSayfasi(main, q); }
  else if (p[1] === "tekrar") { aktif = "tekrar"; ad = "Tekrar"; temizle = tekrarSayfasi(main); }
  else if (p[1] === "alan") { aktif = "alan"; ad = "SQL Alanı"; temizle = alanSayfasi(main, q); }
  else if (p[1] === "sinav") { aktif = "sinav"; ad = "Deneme sınavı"; temizle = sinavSayfasi(main); }
  else if (p[1] === "sema") { aktif = "sema"; ad = "Şema"; temizle = semaSayfasi(main); }
  else if (p[1] === "kopya") { aktif = "kopya"; ad = "Kopya kağıdı"; temizle = await kopyaSayfasi(main); }
  else if (p[1] === "ara") { ad = "Arama"; temizle = await aramaSayfasi(main, q.get("q") || ""); }
  else if (p[0] === "bildirimler") { ad = "Hata bildirimleri"; temizle = bildirimSayfasi(main); }
  else if (p[0] === "aktar") { ad = "İlerlemeyi taşı"; temizle = await aktarSayfasi(main, q.get("v") || ""); }
  else if (p[0] === "hakkinda") { ad = "Hakkında"; temizle = hakkindaSayfasi(main); }
  else { aktif = "ana"; temizle = anaSayfa(main); }
  document.title = ad ? `${ad} · ${BASLIK}` : BASLIK;
  $$("#sekmeler a").forEach((a) => { const on = a.dataset.yol === aktif; a.classList.toggle("aktif", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  if (!(p[1] === "ders" && q.get("t"))) window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

function ustGuncelle() {
  const n = K.dersler.filter((d) => durum.izlendi[d.id]).length;
  const a = Object.keys(durum.alistirma).length;
  const oran = 100 * (n / K.dersler.length * 0.6 + a / K.alistirmalar.length * 0.4);
  $("#ilerleme-cubuk").style.width = `${oran}%`;
  $(".genel-cubuk").title = `${n}/${K.dersler.length} ders, ${a}/${K.alistirmalar.length} alıştırma`;
  const v = vadesiGelen().length;
  $("#tekrar-rozet").hidden = !v; $("#tekrar-rozet").textContent = v;
}

// ---------- odak sayacı (25 dk çalış / 5 dk mola; "sadece 10 dakika" için kısa blok) ----------
// alert() yok: sayfayı kilitlemeden üstte şerit + sekme başlığı.
const odak = (() => {
  let kalan = 25 * 60, mola = false, z = null, blok = 25;
  const kutu = $("#odak"), serit = $("#odak-serit");
  const yaz = () => {
    const m = `${iki(Math.floor(kalan / 60))}:${iki(kalan % 60)}`;
    $("#odak-sure").textContent = m;
    kutu.classList.toggle("calisiyor", !!z && !mola); kutu.classList.toggle("mola", !!z && mola);
    if (z) document.title = `${mola ? "Mola" : "Odak"} ${m} · ${BASLIK}`;
  };
  const seritGoster = (metin, dugme, fn) => {
    serit.textContent = metin; serit.hidden = false;
    if (dugme) { const b = document.createElement("button"); b.className = "kucuk"; b.textContent = dugme; b.onclick = () => { serit.hidden = true; fn(); }; serit.appendChild(b); }
  };
  const dur = () => { clearInterval(z); z = null; $("#odak-btn").textContent = "Devam"; yaz(); };
  const basla = () => {
    serit.hidden = true;
    $("#odak-btn").textContent = "Duraklat";
    z = setInterval(() => {
      if (--kalan > 0) return yaz();
      clearInterval(z); z = null;
      if (!mola) { mola = true; kalan = 5 * 60; seritGoster(`${blok} dakika bitti. 5 dakika mola: kalk, su iç, ekrandan uzaklaş.`, "Molayı başlat", basla); }
      else { mola = false; blok = 25; kalan = 25 * 60; seritGoster("Mola bitti. Sıradaki 25 dakika hazır.", "Başla", basla); }
      $("#odak-btn").textContent = "Başlat"; yaz(); document.title = BASLIK;
    }, 1000);
    yaz();
  };
  $("#odak-btn").onclick = () => (z ? dur() : basla());
  $("#odak-sifirla").onclick = () => { clearInterval(z); z = null; mola = false; blok = 25; kalan = 25 * 60; serit.hidden = true; $("#odak-btn").textContent = "Başlat"; yaz(); document.title = BASLIK; };
  yaz();
  return { kisa(dk) { clearInterval(z); z = null; mola = false; blok = dk; kalan = dk * 60; basla(); bildir(`${dk} dakikalık sayaç başladı. Bitince istersen bırakabilirsin.`); } };
})();
document.addEventListener("odak-baslat", (e) => odak.kisa(e.detail || 10));

// ---------- tema ----------
$("#tema-btn").onclick = () => {
  const t = document.documentElement.dataset.tema === "acik" ? "koyu" : "acik";
  document.documentElement.dataset.tema = t;
  try { localStorage.setItem("dersSitesi:tema", t); } catch (_) {}
};

$("#arama-form").addEventListener("submit", (e) => { e.preventDefault(); const q = $("#arama-kutu").value.trim().slice(0, 80); if (q) location.hash = `#/sql/ara?q=${encodeURIComponent(q)}`; });
document.addEventListener("durum", ustGuncelle);
window.addEventListener("hashchange", yonlendir);
ustGuncelle();
yonlendir();

// Üst çubuğun gerçek yüksekliği → CSS (yapışkan müfredat paneli bunun altından başlar)
const ustH = () => document.documentElement.style.setProperty("--ust-h", `${$("header").offsetHeight}px`);
new ResizeObserver(ustH).observe($("header")); ustH();

// İnternetsiz çalışma (alıştırmalar, SQL alanı, sınav; videolar internet ister)
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
