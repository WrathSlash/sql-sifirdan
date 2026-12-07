// Uygulama: adres çubuğu yönlendirici + üst kısım (kurs menüsü, arama, odak sayacı, tema, kurs sekmeleri, ilerleme).
// Adresler: #/ (ana sayfa), #/ogrenim, #/hakkinda, #/aktar?v=…, #/<kurs> (kurs sayfası), #/<kurs>/ders/5, #/<kurs>/bugun,
// #/<kurs>/plan|alistirma|tekrar|sinav|alan|sema|kopya|ara|bildirimler. Kursun özelliği yoksa o sekme de yok.
import { SITE, KATALOG, K, KB, Y, $, $$, durum, vadesiGelen, iki, bildir, kacis, kursAc, sonKurs, durumOku, gecis, gecisArtir } from "./ortak.js";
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
import { siteAnaSayfa, ogrenimSayfasi } from "./sayfalar/site.js";

let temizle = null;   // açık sayfanın kapanış işi (ör. video zamanlayıcısı)
let sayfaBaslik = document.title;   // yönlendiricinin son verdiği sekme başlığı (odak sayacı durunca buna döner)

// Kursun sekmeleri: özelliğe göre. "yol" adresin ikinci parçası ("" = kurs sayfası).
const SEKMELER = [
  { yol: "", ad: "Genel bakış" },
  { yol: "bugun", ad: "Bugün", ozellik: "plan" },
  { yol: "plan", ad: "Plan", ozellik: "plan" },
  { yol: "alistirma", ad: "Alıştırma" },
  { yol: "tekrar", ad: "Tekrar" },
  { yol: "sinav", ad: "Deneme sınavı", ozellik: "sinav" },
  { yol: "alan", ad: "SQL Alanı", ozellik: "sql" },
  { yol: "sema", ad: "Şema", ozellik: "sql" },
  { yol: "kopya", ad: "Kopya kağıdı", ozellik: "kopya" },
];
const sekmeVar = (s) => !s.ozellik || !!KB?.ozellik?.[s.ozellik];

// Kurs sayfaları: yol → [başlık, çizici]. Çizici temizlik işini (ya da null) döndürür.
const KURS_SAYFALARI = {
  bugun: ["Bugün", (m) => anaSayfa(m)],
  plan: ["Plan", (m) => planSayfasi(m)],
  alistirma: ["Alıştırma", (m, q) => alistirmaSayfasi(m, q)],
  tekrar: ["Tekrar", (m) => tekrarSayfasi(m)],
  alan: ["SQL Alanı", (m, q) => alanSayfasi(m, q)],
  sinav: ["Deneme sınavı", (m) => sinavSayfasi(m)],
  sema: ["Şema", (m) => semaSayfasi(m)],
  kopya: ["Kopya kağıdı", (m) => kopyaSayfasi(m)],
  ara: ["Arama", (m, q) => aramaSayfasi(m, q.get("q") || "")],
  bildirimler: ["Hata bildirimleri", (m) => bildirimSayfasi(m)],
};

function yolCoz() {
  const [yol, sorgu = ""] = location.hash.replace(/^#/, "").split("?");
  return { p: yol.split("/").filter(Boolean), q: new URLSearchParams(sorgu) };
}

const bulunamadi = (main) => {
  main.innerHTML = `<div class="kart bos-sayfa"><h1>Sayfa bulunamadı</h1><p class="soluk">Bu adreste bir sayfa yok. Bağlantı eski olabilir.</p>
    <a class="dugme ana" href="#/">Ana sayfaya dön</a></div>`;
  return null;
};

async function yonlendir() {
  const no = gecisArtir();
  if (temizle) { try { temizle(); } catch (_) {} temizle = null; }
  // Sayfa beklerken (veri, oynatıcı) kullanıcı başka sayfaya geçtiyse: eski sayfanın işini kapat, yeni sayfaya dokunma
  const kur = (t) => { if (no === gecis) temizle = t; else if (typeof t === "function") { try { t(true); } catch (_) {} } };
  acilirlariKapat();
  document.body.classList.remove("odak-modu", "oynatici-sayfa", "mufredat-kapali");
  const { p, q } = yolCoz();
  const main = $("#icerik");
  let ad = "", aktif = null;   // aktif: kurs sekmesinin yolu; null = sekmesi olmayan sayfa
  try {
    if (!p.length) { kur(await siteAnaSayfa(main)); }
    else if (p[0] === "ogrenim") { ad = "Öğrenim içeriğim"; kur(await ogrenimSayfasi(main)); }
    else if (p[0] === "hakkinda") { if (!KB) await kursAc(sonKurs()); if (no !== gecis) return; ad = "Hakkında"; kur(hakkindaSayfasi(main)); }
    else if (p[0] === "aktar") { ad = "İlerlemeyi taşı"; kur(await aktarSayfasi(main, q.get("v") || "")); }
    else if (p[0] === "bildirimler") { location.replace(`#/${KB?.id || sonKurs()}/bildirimler`); return; }   // eski adres
    else if (KATALOG.some((k) => k.id === p[0])) {
      if (KB?.id !== p[0]) {
        main.innerHTML = '<p class="soluk yukleniyor">Kurs açılıyor…</p>';
        // çubuk veri gelmeden yerini alsın: sonradan açılınca sayfa aşağı kaymasın
        $("#kurs-cubuk").hidden = false; $("#kurs-cubuk-ad").textContent = KATALOG.find((k) => k.id === p[0]).ad;
      }
      await kursAc(p[0]);
      if (no !== gecis) return;
      const s = SEKMELER.find((x) => x.yol === (p[1] || ""));
      if (!p[1]) { aktif = ""; ad = "Genel bakış"; kur(dersListesi(main)); }
      else if (p[1] === "ders" && p[2] !== undefined) { const d = K.dersler.find((x) => x.no === +p[2]); ad = d ? `${d.baslik}, Ders ${iki(d.no)}` : "Ders"; kur(await dersSayfasi(main, +p[2], +(q.get("t") || 0) || 0)); }
      else if (KURS_SAYFALARI[p[1]] && (!s || sekmeVar(s))) { aktif = s ? s.yol : null; ad = KURS_SAYFALARI[p[1]][0]; kur(await KURS_SAYFALARI[p[1]][1](main, q)); }
      else kur(bulunamadi(main));
    }
    else kur(bulunamadi(main));
  } catch (e) {
    if (no !== gecis) return;
    main.innerHTML = `<div class="kart bos-sayfa"><h1>Sayfa açılamadı</h1><div class="mesaj hata">${kacis(e.message || e)}</div><button class="ana" id="yeniden">Yeniden dene</button></div>`;
    $("#yeniden").onclick = yonlendir;
  }
  if (no !== gecis) return;
  const kursta = !!KB && p[0] === KB.id;
  sayfaBaslik = kursta ? (aktif === "" ? `${KB.ad} | ${SITE.ad}` : `${ad} | ${KB.ad}`) : ad ? `${ad} | ${SITE.ad}` : SITE.ad;
  document.title = sayfaBaslik;
  kursCubugu(kursta, aktif);
  $$("[data-site]").forEach((a) => { const on = a.dataset.site === (p[0] || ""); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  if (!(p[1] === "ders" && q.get("t"))) window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

// ---------- kurs çubuğu (ikinci satır): kurs adı, sekmeler, ilerleme halkası ----------
function kursCubugu(goster, aktif) {
  $("#kurs-cubuk").hidden = !goster;
  $("#arama-kutu").placeholder = goster ? `${KB.ad} içinde ara` : "Derslerde ara";
  if (!goster) return;
  $("#kurs-cubuk-ad").textContent = KB.ad; $("#kurs-cubuk-ad").href = Y;
  const nav = $("#sekmeler");
  if (nav.dataset.kurs !== KB.id) {
    nav.dataset.kurs = KB.id;
    nav.innerHTML = SEKMELER.filter(sekmeVar).map((s) => `<a href="${Y}${s.yol ? "/" + s.yol : ""}" data-yol="${s.yol}">${s.ad}${s.yol === "tekrar" ? '<span class="rozet" id="tekrar-rozet" hidden></span>' : ""}</a>`).join("");
  }
  $$("a", nav).forEach((a) => { const on = a.dataset.yol === aktif; a.classList.toggle("aktif", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  ustGuncelle();
}

function ustGuncelle() {
  if (!KB || !K) return;
  const n = K.dersler.filter((d) => durum.izlendi[d.id]).length, oran = n / K.dersler.length;
  $("#ilerleme-yazi").textContent = `${n}/${K.dersler.length} ders`;
  $("#kurs-ilerleme").title = `İlerlemen: %${Math.round(oran * 100)}`;
  $("#halka-dolu").style.strokeDasharray = `${(oran * 94.25).toFixed(2)} 94.25`;
  const r = $("#tekrar-rozet"), v = vadesiGelen().length;
  if (r) { r.hidden = !v; r.textContent = v; r.title = `${v} soru tekrar bekliyor`; }
}

// ---------- açılır paneller (Kurslar, odak sayacı, mobil menü) ----------
const acilirlar = [];
function acilirKur(btn, panel, doldur) {
  acilirlar.push([btn, panel]);
  btn.addEventListener("click", () => {
    const ac = btn.getAttribute("aria-expanded") !== "true";
    acilirlariKapat();
    if (!ac) return;
    doldur?.(panel);
    btn.setAttribute("aria-expanded", "true"); panel.hidden = false;
  });
}
function acilirlariKapat(odakla) {
  for (const [b, p] of acilirlar) if (!p.hidden) { p.hidden = true; b.setAttribute("aria-expanded", "false"); if (odakla) b.focus(); }
}
document.addEventListener("click", (e) => { if (!acilirlar.some(([b, p]) => b.contains(e.target) || p.contains(e.target))) acilirlariKapat(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && acilirlar.some(([, p]) => !p.hidden)) acilirlariKapat(true); });

// ---------- Pratik menüsü: her kursun pratik araçları (katalogdan; kurs verisi yüklenmeden çizilir) ----------
// Alıştırma türleri sayısı 0 değilse girer; kursa özel araçlar (SQL Alanı, ileride kod ya da lab alanı) katalog.json "pratik"ten gelir.
const ALISTIRMA_TURLERI = [["video", "Video alıştırmaları"], ["siralama", "Satır sıralama"], ["hatabul", "Hatayı bul"], ["final", "Final soruları"], ["kart", "Konu kartları"]];
const bekleyen = (id) => Object.values(durumOku(id).defter || {}).filter((o) => o.sonraki <= Date.now()).length;
function pratikAraclari(k) {
  const t = k.sayilar.tur || {}, turler = ALISTIRMA_TURLERI.filter(([a]) => t[a]);
  const toplam = turler.reduce((s, [a]) => s + t[a], 0), b = bekleyen(k.id);
  const l = [];
  if (toplam) l.push({ yol: "alistirma", ad: "Alıştırmalar", aciklama: `${toplam} soru ve kart`, alt: turler.map(([a, ad]) => ({ href: `#/${k.id}/alistirma?tur=${a}`, ad, n: t[a] })) });
  l.push({ yol: "tekrar", ad: "Tekrar", aciklama: b ? `Bugün ${b} soru seni bekliyor` : "Yanlış yaptıkların aralıklarla geri gelir", rozet: b });
  if (k.ozellik?.sinav) l.push({ yol: "sinav", ad: "Deneme sınavı", aciklama: "Kendin kur: Kolay, Orta, Zor ya da MŞK" });
  for (const x of k.pratik || []) l.push(x);
  if (k.ozellik?.kopya) l.push({ yol: "kopya", ad: "Kopya kağıdı", aciklama: "Sınavdan önce tek sayfalık özet" });
  return l;
}
function pratikHtml() {
  return `<div class="pratik-izgara">${KATALOG.map((k) => `<section class="pratik-kurs" aria-label="${kacis(k.ad)} pratikleri">
    <p class="pk-ad"><a href="#/${k.id}">${kacis(k.ad)}</a></p>
    <ul class="pratik-menu">${pratikAraclari(k).map((x) => `<li><a href="#/${k.id}/${x.yol}"><span class="pm-ad">${kacis(x.ad)}${x.rozet ? ` <span class="rozet">${x.rozet}</span>` : ""}</span><span class="pm-alt">${kacis(x.aciklama)}</span></a>
      ${x.alt ? `<ul class="pratik-alt">${x.alt.map((a) => `<li><a href="${a.href}">${kacis(a.ad)}<span class="say">${a.n}</span></a></li>`).join("")}</ul>` : ""}</li>`).join("")}</ul>
  </section>`).join("")}</div>`;
}
acilirKur($("#pratik-btn"), $("#pratik-panel"), (panel) => { panel.classList.toggle("cok", KATALOG.length > 1); panel.innerHTML = `<p class="acilir-baslik">Pratik</p>${pratikHtml()}`; });

const kursIlerleme = (k) => Math.round(100 * Object.keys(durumOku(k.id).izlendi).length / (k.sayilar.ders || 1));
acilirKur($("#kurslar-btn"), $("#kurslar-panel"), (panel) => {
  panel.innerHTML = `<p class="acilir-baslik">Kurslar</p><ul class="kurs-menu">${KATALOG.map((k) => { const o = kursIlerleme(k); return `<li><a href="#/${k.id}">
    <span class="km-ad">${kacis(k.ad)}</span><span class="km-alt">${kacis(k.alt)}, ${k.sayilar.ders} ders</span>
    ${o ? `<span class="km-ilerleme" title="%${o} tamamlandı"><span style="width:${o}%"></span></span>` : ""}</a></li>`; }).join("")}</ul>`;
});
acilirKur($("#odak-ac"), $("#odak"));
acilirKur($("#menu-btn"), $("#mobil-panel"), (panel) => {
  panel.innerHTML = `<nav aria-label="Menü"><p class="acilir-baslik">Kurslar</p><ul>${KATALOG.map((k) => `<li><a href="#/${k.id}">${kacis(k.ad)}</a></li>`).join("")}</ul>
    <p class="acilir-baslik ayrac">Pratik</p>${pratikHtml()}
    <ul class="ayrac"><li><a href="#/ogrenim">Öğrenim içeriğim</a></li><li><a href="#/bildirimler">Hata bildirimlerin</a></li><li><a href="#/hakkinda">Hakkında, yedek ve lisanslar</a></li></ul></nav>`;
});
for (const id of ["#mobil-panel", "#kurslar-panel", "#pratik-panel"]) $(id).addEventListener("click", (e) => { if (e.target.closest("a")) acilirlariKapat(); });

// ---------- odak sayacı (25 dk çalış / 5 dk mola; "10 dakika" kısa blok) ----------
// alert() yok: sayfayı kilitlemeden üstte şerit + sekme başlığı.
// 2026-12-07 denetim: (1) sayaç her saniye kalan-- yapıyordu; Chrome gizli sekmede zincirleme zamanlayıcıyı dakikada bire
// indirince 25 dakika saatlerce sürebiliyordu → artık bitiş anına göre hesaplanır (sınav sayacı gibi). (2) Durunca başlık,
// sayaç başlarken açık olan sayfanınkine dönüyordu; artık yönlendiricinin o anki başlığına (sayfaBaslik) döner.
const odak = (() => {
  let kalan = 25 * 60, mola = false, z = null, blok = 25, bitis = 0;
  const hesapla = () => { kalan = Math.max(0, Math.ceil((bitis - Date.now()) / 1000)); };
  const dugme = $("#odak-ac"), serit = $("#odak-serit");
  const yaz = () => {
    const m = `${iki(Math.floor(kalan / 60))}:${iki(kalan % 60)}`;
    $("#odak-sure").textContent = m;
    dugme.classList.toggle("calisiyor", !!z && !mola); dugme.classList.toggle("mola", !!z && mola);
    dugme.setAttribute("aria-label", z ? `Odak sayacı: ${mola ? "mola" : "çalışma"}, ${m} kaldı` : "Odak sayacı");
    document.title = z ? `${mola ? "Mola" : "Odak"} ${m}` : sayfaBaslik;
  };
  const seritGoster = (metin, yazi, fn) => {
    serit.textContent = metin; serit.hidden = false;
    if (yazi) { const b = document.createElement("button"); b.className = "kucuk"; b.textContent = yazi; b.onclick = () => { serit.hidden = true; fn(); }; serit.appendChild(b); }
  };
  const dur = () => { if (z) hesapla(); clearInterval(z); z = null; $("#odak-btn").textContent = "Devam et"; yaz(); };
  const basla = () => {
    serit.hidden = true;
    $("#odak-btn").textContent = "Duraklat";
    clearInterval(z);
    bitis = Date.now() + kalan * 1000;
    z = setInterval(() => {
      hesapla();
      if (kalan > 0) return yaz();
      clearInterval(z); z = null;
      if (!mola) { mola = true; kalan = 5 * 60; seritGoster(`${blok} dakika bitti. 5 dakika mola ver: kalk, su iç, ekrandan uzaklaş.`, "Molayı başlat", basla); }
      else { mola = false; blok = 25; kalan = 25 * 60; seritGoster("Mola bitti. Sıradaki 25 dakika hazır.", "Başla", basla); }
      $("#odak-btn").textContent = "Başlat"; yaz();
    }, 1000);
    yaz();
  };
  const kisa = (dk) => { clearInterval(z); z = null; mola = false; blok = dk; kalan = dk * 60; basla(); bildir(`${dk} dakikalık sayaç başladı. Bitince istersen bırakabilirsin.`); };
  $("#odak-btn").onclick = () => (z ? dur() : basla());
  $("#odak-sifirla").onclick = () => { clearInterval(z); z = null; mola = false; blok = 25; kalan = 25 * 60; serit.hidden = true; $("#odak-btn").textContent = "Başlat"; yaz(); };
  $("#odak-on").onclick = () => kisa(10);
  yaz();
  return { kisa };
})();
document.addEventListener("odak-baslat", (e) => odak.kisa(e.detail || 10));

// ---------- tema ----------
$("#tema-btn").onclick = () => {
  const t = document.documentElement.dataset.tema === "acik" ? "koyu" : "acik";
  document.documentElement.dataset.tema = t;
  try { localStorage.setItem("dersSitesi:tema", t); } catch (_) {}
};

// ---------- arama: açık kursta (kurs dışındaysan son açtığın kursta) ----------
$("#arama-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#arama-kutu").value.trim().slice(0, 80);
  if (q) location.hash = `#/${KB?.id || sonKurs()}/ara?q=${encodeURIComponent(q)}`;
});

// ---------- site adı ve alt bilgi (katalogdan) ----------
$("#site-ad").textContent = SITE.ad;
$("#site-aciklama").textContent = SITE.aciklama;
$("#alt-kurs-liste").innerHTML = KATALOG.map((k) => `<li><a href="#/${k.id}">${kacis(k.ad)}</a></li>`).join("");

document.addEventListener("durum", ustGuncelle);
// Düğmelerdeki yakalanmamış hatalar sessiz kalmasın (ör. SQL motoru çevrimdışıyken inemedi)
addEventListener("unhandledrejection", (e) => { const m = e.reason?.message || ""; if (m.startsWith("SQL motoru")) { e.preventDefault(); bildir(m, 7000); } });
window.addEventListener("hashchange", yonlendir);
yonlendir();

// Üst kısmın gerçek yüksekliği → CSS (yapışkan müfredat paneli bunun altından başlar)
const ustH = () => document.documentElement.style.setProperty("--ust-h", `${$("header").offsetHeight}px`);
new ResizeObserver(ustH).observe($("header")); ustH();

// İnternetsiz çalışma (alıştırmalar, SQL alanı, sınav; videolar internet ister)
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
