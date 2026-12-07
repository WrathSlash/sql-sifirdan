// Deneme sınavı: oluşturucu (seviye, soru tipi, soru sayısı, süre, mod) + sınav + puanlama + yazdırma.
// Sorular kursun mevcut, doğrulanmış sorularından gelir (sinav-havuz.js zorluğu cevabın SQL'inden ölçer); yeni soru üretilmez.
// MŞK seviyesi: en zor sorular, kâğıt modu, kısa süre, sert puanlama (msk.js). Kâğıda yazdırılan sınav bu tarayıcıda saklanır,
// sonra "Kâğıttaki sınavlar" listesinden cevaplar girilip aynı kurallarla puanlanır.
import { Y, K, KB, $, durum, kaydet, kacis, md, iki, sonucHtml, editorBagla, motorBekle, motor, karistir, sikSirasi, deftereEkle, semaDugmesi, bildir } from "../ortak.js";
import { havuzKur, seviyedekiler, SEVIYELER } from "../sinav-havuz.js";
import { mskKlasik, mskYorum, mskGenel, MSK_KURALLAR } from "../msk.js";

const TIPLER = { karisik: "Karışık", test: "Test", klasik: "Klasik" };
const DAKIKA = { test: { kolay: 1, orta: 1.5, zor: 2, msk: 1 }, klasik: { kolay: 3, orta: 5, zor: 8, msk: 6 } };
const HAZIR = [
  { ad: "Tam deneme", ayar: { seviye: "orta", tip: "karisik", sayi: 15, mod: "bilgisayar" } },
  { ad: "Kısa deneme", ayar: { seviye: "orta", tip: "karisik", sayi: 6, mod: "bilgisayar" } },
  { ad: "Final provası", ayar: { seviye: "zor", tip: "klasik", sayi: 6, mod: "kagit" } },
  { ad: "MŞK finali", ayar: { seviye: "msk", tip: "klasik", sayi: 6, mod: "kagit" } },
];
const ESKI_TUR = { tam: "tam deneme", kisa: "kısa deneme", final: "final provası" };
const DEFTER_TUR = { test: "test", sinav: "sinav", final: "final", hatabul: "hatabul", alistirma: "alistirma" };
const HARF = "ABCDEFGH";

let sinav = null, sonuc = null, havuz = null, havuzKurs = null;
const H = () => { if (havuzKurs !== KB.id) { havuz = havuzKur(K); havuzKurs = KB.id; } return havuz; };
const kagitlar = () => (Array.isArray(durum.kagitlar) ? durum.kagitlar : (durum.kagitlar = []));
const fmt = (x) => (Math.round(x * 10) / 10).toLocaleString("tr-TR").replace("-", "−");
const dagilim = (tip, n) => (tip === "test" ? { test: n, klasik: 0 } : tip === "klasik" ? { test: 0, klasik: n } : { test: n - Math.ceil(n / 2), klasik: Math.ceil(n / 2) });
const sureHesapla = (a) => { const d = dagilim(a.tip, a.sayi); return Math.max(5, Math.ceil(d.test * DAKIKA.test[a.seviye] + d.klasik * DAKIKA.klasik[a.seviye])); };
const sinavAdi = (a) => `${SEVIYELER[a.seviye]?.ad || "Deneme"}, ${(TIPLER[a.tip] || "").toLocaleLowerCase("tr")}, ${a.sayi} soru`;
const kaynakAdi = (q) => ({ sinav: "hocanın sınav sorusu", final: "final sorusu", hatabul: "sık hata sorusu", alistirma: "alıştırma" })[q.kaynak] || "soru";
// Test ve klasik bir aradaysa klasik %60, test %40; tek tipse hepsi o tipte
const agirlik = (T, S) => ({ test: T ? (100 * (S ? 0.4 : 1)) / T : 0, sorgu: S ? (100 * (T ? 0.6 : 1)) / S : 0 });

// ---------- süren sınavın kalıcı kaydı (2026-12-07 denetim: sınav yalnız bellekteydi; F5 ya da sekme kapanınca bütün
// cevaplar gidiyordu). İlerleme kaydından (durum) AYRI anahtar: taşıma/yedek dosyasına girmez. Bitince/vazgeçince silinir.
const gecerliSira = (s, o) => Array.isArray(s) && s.length === o.secenekler.length && [...s].sort((a, b) => a - b).every((v, j) => v === j);
const suruyorAnahtari = () => `dersSitesi:${KB.id}:sinav-suruyor`;
function sakla() {
  try {
    if (!sinav || sinav.bitti) { localStorage.removeItem(suruyorAnahtari()); return; }
    localStorage.setItem(suruyorAnahtari(), JSON.stringify({ ayar: sinav.ayar, dk: sinav.dk, bitis: sinav.bitis, adim: sinav.adim, no: sinav.no ?? null,
      tarih: sinav.tarih ?? null, kagittan: !!sinav.kagittan, test: sinav.test.map((t) => ({ id: t.id, sira: t.sira, secim: t.secim })),
      sorgu: sinav.sorgu.map((q) => ({ kaynak: q.kaynak, id: q.id, yazi: q.yazi })) }));
  } catch (_) {}   // depo dolu/kapalı: sınav bellekte sürer
}
function geriYukle() {
  let x = null;
  try { x = JSON.parse(localStorage.getItem(suruyorAnahtari()) || "null"); } catch (_) {}
  if (!x || !SEVIYELER[x.ayar?.seviye] || !Array.isArray(x.test) || !Array.isArray(x.sorgu)) return null;
  const h = H();
  const test = x.test.map((t) => {
    const o = h.test.find((q) => q.id === t.id);
    return o && { ...o, sira: gecerliSira(t.sira, o) ? t.sira : o.secenekler.map((_, j) => j), secim: Number.isInteger(t.secim) && t.secim >= 0 && t.secim < o.secenekler.length ? t.secim : null };
  }).filter(Boolean);
  const sorgu = x.sorgu.map((t) => { const o = h.klasik.find((q) => q.kaynak === t.kaynak && q.id === t.id); return o && { ...o, yazi: typeof t.yazi === "string" ? t.yazi : "" }; }).filter(Boolean);
  if (!test.length && !sorgu.length) return null;
  return { ayar: x.ayar, dk: x.dk, bitis: typeof x.bitis === "number" ? x.bitis : null, adim: Math.min(Math.max(0, x.adim | 0), test.length + sorgu.length - 1),
    test, sorgu, bitti: false, no: x.no ?? undefined, tarih: x.tarih ?? undefined, kagittan: !!x.kagittan };
}

export function sinavSayfasi(main) {
  // Sınav sürerken başka sayfaya gidilirse sayaç durur (sonuç yanlış sayfaya yazılmasın); dönünce kaldığı yerden sürer.
  // Sayfa yenilendiyse yarım sınav kayıttan geri gelir (süre gerçek saatle işlemeye devam etmiştir).
  if (!sinav && (sinav = geriYukle())) bildir("Yarım kalan sınavın geri geldi, kaldığın sorudan devam et.", 5000);
  if (sinav && !sinav.bitti) ciz(main); else giris(main);
  return () => { if (sinav) clearInterval(sinav.zaman); };
}

// ---------- oluşturucu ----------
function giris(main, a = { seviye: "orta", tip: "karisik", sayi: 10, mod: "bilgisayar" }) {
  const h = H();
  const kac = (s) => ({ test: seviyedekiler(h.test, s).length, klasik: seviyedekiler(h.klasik, s).length });
  const gecmis = durum.sinavlar.slice(-6).reverse();
  const kagit = kagitlar().slice(-5).reverse();
  const radyo = (ad, deger, secili, baslik, alt) => `<label><input type="radio" name="${ad}" value="${deger}" ${secili ? "checked" : ""}><b>${baslik}</b><br><span class="soluk">${alt}</span></label>`;
  main.innerHTML = `
    <div class="kart sinav-olustur">
      <h1>Deneme sınavı</h1>
      <p class="soluk">Sınavını kendin kur. Sorular kursun sorularından seçilir, her seferinde değişir. Puan 100 üzerinden.</p>
      <div class="hazir-sec" role="group" aria-label="Hazır ayarlar"><span class="soluk kucuk-yazi">Hazır:</span>${HAZIR.map((x, i) => `<button class="kucuk" data-hazir="${i}">${x.ad}</button>`).join("")}</div>
      <fieldset><legend>Zorluk</legend><div class="mod-sec dortlu">
        ${Object.entries(SEVIYELER).map(([k, s]) => radyo("seviye", k, a.seviye === k, s.ad, s.aciklama)).join("")}
      </div></fieldset>
      <div id="msk-not" class="msk-kutu" ${a.seviye === "msk" ? "" : "hidden"}>
        <p><b>MŞK modu.</b> Hocanın en huysuz hali. Kâğıt modunda çözersin, süre kısa. Kısmi puan yok: sonuç doğru olsa bile aşağıdakilerden biri varsa o sorunun tamamı yanlış sayılır.</p>
        <ul class="kucuk-yazi">${MSK_KURALLAR.map(([k, p]) => `<li>${kacis(k)}: <b>${kacis(p)}</b></li>`).join("")}</ul>
      </div>
      <fieldset><legend>Soru tipi</legend><div class="mod-sec">
        ${radyo("tip", "karisik", a.tip === "karisik", "Karışık", "Yarısı test, yarısı sorgu yazma")}
        ${radyo("tip", "test", a.tip === "test", "Test", "Çoktan seçmeli")}
        ${radyo("tip", "klasik", a.tip === "klasik", "Klasik", "Sorgu yazma, finaldeki gibi")}
      </div></fieldset>
      <div class="sinav-sayilar">
        <label>Soru sayısı <input type="number" id="ayar-sayi" min="1" max="100" step="1" value="${a.sayi}" inputmode="numeric"></label>
        <span class="hizli-sayi" role="group" aria-label="Hızlı seçim">${[5, 10, 20].map((n) => `<button class="kucuk" data-sayi="${n}">${n}</button>`).join("")}</span>
        <label>Süre (dakika) <input type="number" id="ayar-dk" min="1" max="300" step="1" value="${sureHesapla(a)}" inputmode="numeric"></label>
      </div>
      <p class="soluk kucuk-yazi" id="ayar-bilgi" aria-live="polite"></p>
      <fieldset><legend>Mod</legend><div class="mod-sec">
        ${radyo("mod", "bilgisayar", a.mod === "bilgisayar" && a.seviye !== "msk", "Bilgisayar modu", "Sorguyu çalıştırıp sonucu görebilirsin")}
        ${radyo("mod", "kagit", a.mod === "kagit" || a.seviye === "msk", "Kâğıt modu", "Çalıştırma yok, yazılı sınav gibi")}
      </div></fieldset>
      <div class="dugmeler" style="margin-top:16px">
        <button class="ana" id="sinav-basla">Sınavı başlat</button>
        <button id="sinav-yazdir">Kâğıda yazdır</button>
        <label class="kucuk-yazi onay"><input type="checkbox" id="ayar-anahtar"> Cevap anahtarını ayrı sayfaya ekle</label>
      </div>
      <p class="soluk kucuk-yazi">Kâğıda yazdırdığın sınavı çözünce cevaplarını aşağıdaki "Kâğıttaki sınavlar" listesinden girip puanlatabilirsin.</p>
    </div>
    ${kagit.length ? `<div class="kart" style="margin-top:16px"><h2 class="h3">Kâğıttaki sınavlar</h2>
      <ul class="kagit-liste">${kagit.map((x) => `<li><span><b>Sınav no ${x.no}</b>, ${kacis(sinavAdi(x.ayar))}, ${new Date(x.tarih).toLocaleString("tr-TR")}</span>
        <span class="dugmeler"><button class="kucuk ana" data-puanla="${x.no}">Cevapları gir ve puanla</button><button class="kucuk" data-yeniden="${x.no}">Yeniden yazdır</button><button class="kucuk sade" data-kaldir="${x.no}" aria-label="Sınav no ${x.no} listeden kaldır">Kaldır</button></span></li>`).join("")}</ul></div>` : ""}
    ${gecmis.length ? `<div class="kart" style="margin-top:16px"><h2 class="h3">Önceki denemelerin</h2><ul>${gecmis.map((s) => `<li><b>${s.puan}</b> puan, ${new Date(s.tarih).toLocaleString("tr-TR")}, ${s.seviye ? kacis(sinavAdi(s)) : ESKI_TUR[s.tur] || "deneme"}${s.mod === "kagit" ? ", kâğıt modu" : ""}</li>`).join("")}</ul></div>` : ""}`;

  const oku = () => ({
    seviye: main.querySelector('input[name="seviye"]:checked').value,
    tip: main.querySelector('input[name="tip"]:checked').value,
    sayi: Math.max(1, Math.min(100, Math.round(+$("#ayar-sayi").value || 1))),
    mod: main.querySelector('input[name="mod"]:checked').value,
  });
  const dakika = () => Math.max(1, Math.min(300, Math.round(+$("#ayar-dk").value || 1)));
  let sureElle = false;
  const guncelle = () => {
    const x = oku(), d = dagilim(x.tip, x.sayi), v = kac(x.seviye), msk = x.seviye === "msk";
    $("#msk-not").hidden = !msk;
    main.querySelector('input[name="mod"][value="bilgisayar"]').disabled = msk;
    if (msk) main.querySelector('input[name="mod"][value="kagit"]').checked = true;
    if (!sureElle) $("#ayar-dk").value = sureHesapla(x);
    const eksik = [d.test > v.test && `${v.test} test`, d.klasik > v.klasik && `${v.klasik} klasik`].filter(Boolean);
    $("#ayar-bilgi").textContent = `${SEVIYELER[x.seviye].ad} seviyesinde ${v.test} test ve ${v.klasik} klasik soru var. Bu sınavda ${[d.test && `${d.test} test`, d.klasik && `${d.klasik} klasik`].filter(Boolean).join(" ve ")} soru olacak.`
      + (eksik.length ? ` Bu seviyede yalnız ${eksik.join(" ve ")} soru var, sınav onlarla kurulur.` : "");
  };
  main.querySelectorAll('input[type="radio"]').forEach((r) => r.onchange = guncelle);
  $("#ayar-sayi").oninput = guncelle;
  $("#ayar-dk").oninput = () => { sureElle = true; };
  main.querySelectorAll("[data-sayi]").forEach((b) => b.onclick = () => { $("#ayar-sayi").value = b.dataset.sayi; guncelle(); });
  main.querySelectorAll("[data-hazir]").forEach((b) => b.onclick = () => giris(main, HAZIR[+b.dataset.hazir].ayar));
  guncelle();
  $("#sinav-basla").onclick = () => { sinav = olustur(oku(), dakika()); ciz(main); };
  $("#sinav-yazdir").onclick = () => {
    const s = olustur(oku(), dakika());
    s.no = kagitlar().reduce((m, x) => Math.max(m, x.no || 0), 0) + 1;
    s.tarih = Date.now();
    kagitlar().push({ no: s.no, tarih: s.tarih, ayar: s.ayar, dk: s.dk, test: s.test.map((t) => ({ id: t.id, sira: t.sira })), sorgu: s.sorgu.map((q) => ({ kaynak: q.kaynak, id: q.id })) });
    kaydet();
    const anahtar = $("#ayar-anahtar").checked, x = oku();
    giris(main, x);
    yazdir(kagitHtml(s, anahtar));
  };
  main.querySelectorAll("[data-puanla]").forEach((b) => b.onclick = () => { sinav = kagittan(+b.dataset.puanla); if (sinav) ciz(main); });
  main.querySelectorAll("[data-yeniden]").forEach((b) => b.onclick = () => { const s = kagittan(+b.dataset.yeniden); if (s) yazdir(kagitHtml(s, $("#ayar-anahtar").checked)); });
  main.querySelectorAll("[data-kaldir]").forEach((b) => b.onclick = () => {
    if (!confirm(`Sınav no ${b.dataset.kaldir} listeden kaldırılsın mı? Kâğıdın cevaplarını artık burada puanlatamazsın.`)) return;
    durum.kagitlar = kagitlar().filter((x) => x.no !== +b.dataset.kaldir); kaydet(); giris(main, oku());
  });
}

function olustur(ayar, dk) {
  const h = H(), d = dagilim(ayar.tip, ayar.sayi);
  const test = karistir(seviyedekiler(h.test, ayar.seviye)).slice(0, d.test).map((t) => ({ ...t, secim: null, sira: sikSirasi(t) }));
  const sorgu = karistir(seviyedekiler(h.klasik, ayar.seviye)).slice(0, d.klasik).map((q) => ({ ...q, yazi: "" }));
  return { ayar: { ...ayar, sayi: test.length + sorgu.length }, dk, test, sorgu, bitis: Date.now() + dk * 60 * 1000, adim: 0, bitti: false };
}

// Kâğıda yazdırılmış sınavı geri kur (aynı sorular, aynı şık sırası). Süre yok, mod kâğıt.
function kagittan(no) {
  const x = kagitlar().find((k) => k.no === no);
  if (!x) return null;
  const h = H();
  // 2026-12-07 denetim: kayıtlı sıra sorunun şıklarının tam bir dizilişi değilse (soru değişti / kayıt bozuk) kağıt çökerdi
  // (t.sira.map). O soruda yeni sıra kurulur ve kullanıcıya harflerin kâğıttakinden farklı olabileceği söylenir.
  let siraBozuk = 0;
  const test = x.test.map((t) => {
    const o = h.test.find((q) => q.id === t.id);
    if (!o) return null;
    if (gecerliSira(t.sira, o)) return { ...o, secim: null, sira: t.sira };
    siraBozuk++;
    return { ...o, secim: null, sira: o.secenekler.map((_, j) => j) };
  }).filter(Boolean);
  const sorgu = x.sorgu.map((t) => { const o = h.klasik.find((q) => q.kaynak === t.kaynak && q.id === t.id); return o && { ...o, yazi: "" }; }).filter(Boolean);
  if (test.length + sorgu.length < x.test.length + x.sorgu.length) bildir("Bazı sorular kurstan kaldırılmış; kalanlarla puanlanacak.");
  if (siraBozuk) bildir(`${siraBozuk} test sorusunun şıkları kurulduktan sonra değişmiş; o sorularda harfler kâğıttakinden farklı olabilir, şıkkın yazısına bakarak işaretle.`, 8000);
  return { ayar: { ...x.ayar, mod: "kagit" }, dk: x.dk, tarih: x.tarih, test, sorgu, bitis: null, adim: 0, bitti: false, no, kagittan: true };
}

// ---------- sınav ----------
const bosSayisi = () => sinav.test.filter((t) => t.secim === null).length + sinav.sorgu.filter((s) => !s.yazi.trim()).length;

function ciz(main) {
  const toplam = sinav.test.length + sinav.sorgu.length, i = sinav.adim, P = agirlik(sinav.test.length, sinav.sorgu.length), msk = sinav.ayar.seviye === "msk";
  if (!toplam) { main.innerHTML = `<div class="kart"><h1>Deneme sınavı</h1><p>Bu ayarlarla soru bulunamadı.</p><button class="ana" id="sinav-don">Ayarlara dön</button></div>`; $("#sinav-don").onclick = () => { sinav = null; sakla(); giris(main); }; return; }
  let govde;
  if (i < sinav.test.length) {
    const t = sinav.test[i];
    govde = `<div class="soluk">Test, ${fmt(P.test)} puan${msk ? ". Yanlış cevap puan götürür, emin değilsen boş bırak." : ""}</div><div class="soru">${md(t.soru)}</div>`
      + t.sira.map((s, j) => `<button class="secenek ${t.secim === s ? "secildi" : ""}" data-s="${s}" aria-pressed="${t.secim === s}"><b>${HARF[j]})</b> ${md(t.secenekler[s])}</button>`).join("")
      + (t.secim !== null ? `<button class="kucuk sade" id="secim-sil">Cevabı sil, boş bırak</button>` : "");
  } else {
    const s = sinav.sorgu[i - sinav.test.length];
    govde = `<div class="soluk">Sorgu yaz, ${fmt(P.sorgu)} puan</div><div class="soru">${md(s.soru)}</div>
      <textarea class="editor" id="sinav-editor" spellcheck="false" autocapitalize="off" aria-label="Cevabın">${kacis(s.yazi)}</textarea>
      <div class="dugmeler">${sinav.ayar.mod === "bilgisayar" ? `<button class="ana" id="sinav-calistir">Çalıştır (Ctrl+Enter)</button>` : ""}
        <button class="kucuk" id="sinav-sema">Şema</button>
        <span class="soluk">${sinav.kagittan ? "Kâğıda ne yazdıysan aynen gir." : sinav.ayar.mod === "bilgisayar" ? "Sonucu görebilirsin; doğruluk sınav sonunda puanlanır." : "Kâğıt modu: çalıştırma yok."}</span></div><div id="sinav-sonuc"></div>`;
  }
  main.innerHTML = `
    <div class="sinav-ust"><span class="adim-say">${sinav.kagittan ? `Kâğıttaki sınav no ${sinav.no}` : kacis(SEVIYELER[sinav.ayar.seviye].ad)}, soru ${i + 1}/${toplam}</span><span class="sure" id="sinav-sure" aria-live="off"></span></div>
    <nav class="soru-gezgin" aria-label="Sorular">${Array.from({ length: toplam }, (_, j) => {
      const dolu = j < sinav.test.length ? sinav.test[j].secim !== null : !!sinav.sorgu[j - sinav.test.length].yazi.trim();
      return `<button class="${j === i ? "simdi" : ""}${dolu ? " dolu" : ""}" data-git="${j}" aria-label="Soru ${j + 1}${dolu ? ", cevaplandı" : ", boş"}"${j === i ? ' aria-current="step"' : ""}>${j + 1}</button>`;
    }).join("")}</nav>
    <div class="kart">${govde}
      <div class="dugmeler" style="margin-top:18px">
        <button id="sinav-geri" ${i === 0 ? "disabled" : ""}>Önceki</button>
        ${i < toplam - 1 ? `<button class="ana" id="sinav-ileri">Sonraki</button>` : `<button class="yesil" id="sinav-bitir">Sınavı bitir ve puanla</button>`}
        <span style="flex:1"></span><span class="soluk">Boş: ${bosSayisi()}</span>
      </div>
    </div>`;
  sakla();
  // Yeniden çizimden sonra klavye odağı kaybolmasın (2026-12-07 denetim: şık seçince odak sayfa başına düşüyordu)
  const odak = (sec) => main.querySelector(sec)?.focus();
  main.querySelectorAll(".secenek").forEach((b) => b.onclick = () => { sinav.test[i].secim = +b.dataset.s; ciz(main); odak(".secenek.secildi"); });
  $("#secim-sil") && ($("#secim-sil").onclick = () => { sinav.test[i].secim = null; ciz(main); odak(".secenek"); });
  main.querySelectorAll("[data-git]").forEach((b) => b.onclick = () => { sinav.adim = +b.dataset.git; ciz(main); if (!$("#sinav-editor")) odak(`[data-git="${sinav.adim}"]`); });
  const ta = $("#sinav-editor");
  if (ta) {
    const s = sinav.sorgu[i - sinav.test.length];
    ta.oninput = () => { s.yazi = ta.value; sakla(); };
    const calistir = async () => { if (sinav.ayar.mod !== "bilgisayar") return; await motorBekle(); s.yazi = ta.value; $("#sinav-sonuc").innerHTML = sonucHtml(motor.calistir(ta.value)); };
    if ($("#sinav-calistir")) $("#sinav-calistir").onclick = calistir;
    editorBagla(ta, calistir);
    $("#sinav-sema").onclick = semaDugmesi;
    ta.focus();
  }
  $("#sinav-geri").onclick = () => { sinav.adim--; ciz(main); if (!$("#sinav-editor")) odak(sinav.adim === 0 ? "#sinav-ileri" : "#sinav-geri"); };
  if ($("#sinav-ileri")) $("#sinav-ileri").onclick = () => { sinav.adim++; ciz(main); if (!$("#sinav-editor")) odak("#sinav-ileri, #sinav-bitir"); };
  if ($("#sinav-bitir")) $("#sinav-bitir").onclick = () => { if (confirm(bosSayisi() ? `${bosSayisi()} boş soru var. Yine de bitirelim mi?` : "Sınavı bitirip puanlayalım mı?")) bitir(main); };
  clearInterval(sinav.zaman);
  if (sinav.bitis === null) { $("#sinav-sure").textContent = "Süre yok"; return; }
  const sure = () => {
    const k = Math.max(0, Math.round((sinav.bitis - Date.now()) / 1000));
    const el = $("#sinav-sure"); if (el) { el.textContent = `${iki(Math.floor(k / 60))}:${iki(k % 60)}`; el.style.color = k < 300 ? "var(--yanlis)" : ""; }
    if (k === 0) bitir(main);
  };
  sure(); sinav.zaman = setInterval(sure, 1000);
}

// ---------- puanlama ----------
async function bitir(main) {
  clearInterval(sinav.zaman);
  await motorBekle();   // motor inemezse sınav bitmiş sayılmaz: cevaplar durur, "bitir" yeniden denenebilir
  if (sinav.bitti) return; sinav.bitti = true; sakla();   // bitince kalıcı kayıt silinir
  const P = agirlik(sinav.test.length, sinav.sorgu.length), msk = sinav.ayar.seviye === "msk";
  const sutunlar = [...new Set(Object.values(K.hr || {}).flatMap((t) => t.kolonlar || []))];
  const konu = {};   // bölüm → [alınan, toplam]
  const konuEkle = (q, al, top) => {
    const ad = (q.ders !== undefined && K.dersler.find((d) => d.no === q.ders)?.bolum) || (q.kaynak === "final" ? "Final soruları" : q.kaynak === "hatabul" ? "Sık hatalar" : "Diğer");
    konu[ad] ??= [0, 0]; konu[ad][0] += Math.max(0, al); konu[ad][1] += top;
  };
  const donulecek = new Set();
  const testler = sinav.test.map((t, i) => {
    const ok = t.secim === t.dogru, bos = t.secim === null;
    const puan = ok ? P.test : msk && !bos ? -P.test / 4 : 0;
    if (!ok) { if (t.ders !== undefined) donulecek.add(t.ders); deftereEkle("test", t.id); }
    konuEkle(t, ok ? P.test : 0, P.test);
    return { q: t, ok, bos, puan, yorum: msk ? mskYorum(ok ? "testDogru" : bos ? "bos" : "testYanlis", i) : "" };
  });
  const sorgular = sinav.sorgu.map((q, i) => {
    const kul = motor.calistir(q.yazi), ref = motor.calistir(q.cevap);
    const k = q.yazi.trim() ? (kul.hata ? { dogru: false, mesaj: kul.hata } : motor.karsilastir(kul, ref, q.sirali)) : { dogru: false, mesaj: "Boş bırakıldı." };
    const m = msk ? mskKlasik({ soru: q.soru, yazi: q.yazi, cevap: q.cevap, kul, ref, k, sutunlar }) : null;
    const oran = m ? m.oran : k.dogru ? 1 : 0;
    if (!k.dogru) { if (q.ders !== undefined) donulecek.add(q.ders); deftereEkle(DEFTER_TUR[q.kaynak] || "alistirma", q.id); }
    konuEkle(q, P.sorgu * oran, P.sorgu);
    const kusurlu = !!m && k.dogru && !kul.hata && !!q.yazi.trim() && m.kesinti.length > 0;   // sonuç doğru ama MŞK sıfırladı
    const tur = !q.yazi.trim() ? "bos" : oran === 1 ? "tam" : kusurlu ? "kusur" : "sifir";
    return { q, k, oran, puan: P.sorgu * oran, kesinti: kusurlu ? m.kesinti : [], yorum: msk ? mskYorum(tur, i) : "" };
  });
  const puan = Math.max(0, Math.round([...testler, ...sorgular].reduce((t, x) => t + x.puan, 0)));
  durum.sinavlar.push({ tarih: Date.now(), puan, ...sinav.ayar });
  if (sinav.kagittan) durum.kagitlar = kagitlar().filter((x) => x.no !== sinav.no);
  kaydet();
  sonuc = { ayar: sinav.ayar, dk: sinav.dk, no: sinav.no, tarih: Date.now(), puan, P, testler, sorgular, konu,
    donus: [...donulecek].sort((a, b) => a - b).map((n) => K.dersler.find((d) => d.no === n)).filter(Boolean) };
  sonucCiz(main);
}

function sonucCiz(main) {
  const s = sonuc, msk = s.ayar.seviye === "msk";
  const renk = s.puan >= 70 ? "var(--dogru)" : s.puan >= 50 ? "var(--order)" : "var(--yanlis)";
  const etiket = (o) => (o === 1 ? `<span class="etiket dogru">Doğru</span>` : o > 0 ? `<span class="etiket kesik">Kısmen</span>` : `<span class="etiket yanlis">Yanlış</span>`);
  const testSatir = s.testler.map(({ q: t, ok, bos, puan, yorum }) => `<div class="kart" style="margin-bottom:10px"><div class="soru" style="font-size:17px">${etiket(ok ? 1 : 0)} <span class="soluk kucuk-yazi">${fmt(puan)}/${fmt(s.P.test)} puan</span> ${md(t.soru)}</div>
      ${!bos && !ok ? `<div>Senin cevabın: ${md(t.secenekler[t.secim])}</div>` : bos ? "<div>Boş bıraktın.</div>" : ""}<div>Doğru: <b>${md(t.secenekler[t.dogru])}</b></div>
      ${yorum ? `<p class="msk-soz">MŞK: ${kacis(yorum)}</p>` : ""}
      <div class="soluk">${md(t.aciklama || "")} ${t.ders !== undefined ? `<a href="${Y}/ders/${t.ders}">Ders ${iki(t.ders)}</a>` : ""}</div></div>`).join("");
  const sorguSatir = s.sorgular.map(({ q, k, oran, puan, kesinti, yorum }) => `<div class="kart" style="margin-bottom:10px"><div class="soru" style="font-size:17px">${etiket(oran)} <span class="soluk kucuk-yazi">${fmt(puan)}/${fmt(s.P.sorgu)} puan</span> ${md(q.soru)}</div>
      ${q.yazi.trim() ? `<div class="soluk">Senin cevabın:</div><div class="cevap-kod">${kacis(q.yazi)}</div>` : ""}
      ${k.dogru ? "" : `<div class="mesaj yanlis">${kacis(k.mesaj)}</div>`}
      ${kesinti.length ? `<div class="kesinti"><b>Sonuç doğru ama sıfır aldın:</b><ul>${kesinti.map((x) => `<li>${kacis(x.neden)}</li>`).join("")}</ul></div>` : ""}
      ${yorum ? `<p class="msk-soz">MŞK: ${kacis(yorum)}</p>` : ""}
      <div class="soluk">Örnek cevap (${kaynakAdi(q)}${q.ders !== undefined ? `, <a href="${Y}/ders/${q.ders}">Ders ${iki(q.ders)}</a>` : ""}):</div><div class="cevap-kod">${kacis(q.cevap)}</div></div>`).join("");
  main.innerHTML = `
    <div class="kart" style="text-align:center"><div class="soluk">${kacis(sinavAdi(s.ayar))}${s.ayar.mod === "kagit" ? ", kâğıt modu" : ""}. Puanın:</div><div class="puan" style="color:${renk}">${s.puan}</div>
      ${msk ? `<p class="msk-soz buyuk">MŞK: ${kacis(mskGenel(s.puan))}</p>` : `<p>${s.puan >= 85 ? "İyi puan. Yanlışlarına bak, sonra bir seviye yukarıda dene." : s.puan >= 60 ? "Fena değil. Aşağıdaki derslere dön, sonra bir deneme daha çöz." : "Bu deneme eksikleri gösterdi. Aşağıdaki dersleri bir kez daha izle, sonra yeni bir deneme çöz."}</p>`}
      <p class="soluk">Yanlışların tekrar defterine eklendi: <a href="${Y}/tekrar">Tekrar</a></p>
      <div class="dugmeler" style="justify-content:center"><button class="ana" id="sinav-yeni">Yeni deneme</button><button id="sonuc-yazdir">Sonucu yazdır</button></div></div>
    <div class="kart" style="margin-top:16px"><h2 class="h3">Konulara göre</h2>
      ${Object.entries(s.konu).map(([b, [al, top]]) => `<div class="konu-cubuk"><span>${kacis(b)}</span><div class="cubuk"><div style="width:${Math.round(100 * al / top)}%;background:${al / top >= 0.7 ? "var(--dogru)" : al / top >= 0.4 ? "var(--order)" : "var(--yanlis)"}"></div></div><b>%${Math.round(100 * al / top)}</b></div>`).join("")}
      ${s.donus.length ? `<p style="margin-top:12px"><b>Dönmen gereken dersler:</b> ${s.donus.map((d) => `<a href="${Y}/ders/${d.no}">Ders ${iki(d.no)}, ${kacis(d.baslik)}</a>`).join(", ")}</p>` : ""}
    </div>
    ${testSatir ? `<h2 class="h3" style="margin-top:22px">Testler</h2>${testSatir}` : ""}${sorguSatir ? `<h2 class="h3" style="margin-top:22px">Sorgular</h2>${sorguSatir}` : ""}`;
  $("#sinav-yeni").onclick = () => { const a = s.ayar; sinav = null; giris(main, a); };
  $("#sonuc-yazdir").onclick = () => yazdir(sonucKagidi(s));
  window.scrollTo(0, 0);
}

// ---------- yazdırma: #yazdir-alan yalnız baskıda görünür (site.css @media print) ----------
function yazdir(html) {
  let alan = document.getElementById("yazdir-alan");
  if (!alan) { alan = document.createElement("div"); alan.id = "yazdir-alan"; document.body.appendChild(alan); }
  alan.innerHTML = html;
  document.body.classList.add("sinav-baski");   // başka sayfanın yazdırması (kopya kağıdı) bu alanı basmasın
  const bitti = () => { document.body.classList.remove("sinav-baski"); window.removeEventListener("afterprint", bitti); };
  window.addEventListener("afterprint", bitti);
  window.print();
}
const kagitBas = (s, ek = "") => `<div class="ks-bas">
    <div class="ks-ust"><b>${kacis(KB.ad)} deneme sınavı</b><span>${s.no ? `Sınav no ${s.no}` : ""}</span></div>
    <div class="ks-ad"><span>Ad soyad: ______________________________</span><span>Tarih: ${new Date(s.tarih || Date.now()).toLocaleDateString("tr-TR")}</span></div>
    <p>${kacis(sinavAdi(s.ayar))}. ${s.dk ? `Süre ${s.dk} dakika. ` : ""}Puan 100 üzerinden.${ek}</p></div>`;

function kagitHtml(s, anahtar) {
  const P = agirlik(s.test.length, s.sorgu.length), n = s.test.length;
  const testler = s.test.map((t) => `<li class="ks-soru"><div class="ks-metin">${md(t.soru)} <span class="ks-puan">(${fmt(P.test)} puan)</span></div>
      <ul class="ks-sik">${t.sira.map((j, x) => `<li><b>${HARF[x]})</b> ${md(t.secenekler[j])}</li>`).join("")}</ul></li>`).join("");
  const klasik = s.sorgu.map((q) => `<li class="ks-soru"><div class="ks-metin">${md(q.soru)} <span class="ks-puan">(${fmt(P.sorgu)} puan)</span></div><div class="ks-bosluk"></div></li>`).join("");
  return `<div class="kagit">${kagitBas(s, s.no ? " Çözünce cevaplarını sitede Deneme sınavı sayfasındaki Kâğıttaki sınavlar listesinden girip puanlatabilirsin." : "")}
    ${s.ayar.seviye === "msk" ? `<div class="ks-msk"><b>MŞK modu puanlaması.</b> ${MSK_KURALLAR.map(([k, p]) => `${kacis(k)}: ${kacis(p)}.`).join(" ")}</div>` : ""}
    ${testler ? `<h2>Test</h2><ol class="ks-liste">${testler}</ol>` : ""}
    ${klasik ? `<h2>Klasik</h2><ol class="ks-liste" start="${n + 1}">${klasik}</ol>` : ""}
    ${anahtar ? `<section class="ks-anahtar"><h2>Cevap anahtarı</h2>
      ${n ? `<p>${s.test.map((t, i) => `${i + 1}) ${HARF[t.sira.indexOf(t.dogru)]}`).join("&nbsp;&nbsp; ")}</p>` : ""}
      ${s.sorgu.map((q, i) => `<div class="ks-cevap"><b>${n + i + 1})</b><pre>${kacis(q.cevap)}</pre></div>`).join("")}</section>` : ""}
  </div>`;
}

function sonucKagidi(s) {
  const n = s.testler.length;
  const durumYazi = (o) => (o === 1 ? "Doğru" : o > 0 ? "Kısmen" : "Yanlış");
  return `<div class="kagit">${kagitBas(s, ` Puan: <b>${s.puan}</b>.`)}
    ${s.ayar.seviye === "msk" ? `<p class="ks-msk">MŞK: ${kacis(mskGenel(s.puan))}</p>` : ""}
    ${n ? `<h2>Test</h2><ol class="ks-liste">${s.testler.map(({ q: t, ok, bos, puan, yorum }) => `<li class="ks-soru"><div class="ks-metin">${md(t.soru)}</div>
      <p><b>${bos ? "Boş" : durumYazi(ok ? 1 : 0)}</b>, ${fmt(puan)}/${fmt(s.P.test)} puan. ${!bos ? `Cevabın: ${HARF[t.sira.indexOf(t.secim)]}) ${md(t.secenekler[t.secim])}. ` : ""}Doğru: ${HARF[t.sira.indexOf(t.dogru)]}) ${md(t.secenekler[t.dogru])}.${yorum ? ` MŞK: ${kacis(yorum)}` : ""}</p></li>`).join("")}</ol>` : ""}
    ${s.sorgular.length ? `<h2>Klasik</h2><ol class="ks-liste" start="${n + 1}">${s.sorgular.map(({ q, k, oran, puan, kesinti, yorum }) => `<li class="ks-soru"><div class="ks-metin">${md(q.soru)}</div>
      <p><b>${q.yazi.trim() ? durumYazi(oran) : "Boş"}</b>, ${fmt(puan)}/${fmt(s.P.sorgu)} puan.${k.dogru || !q.yazi.trim() ? "" : ` ${kacis(k.mesaj)}`}${yorum ? ` MŞK: ${kacis(yorum)}` : ""}</p>
      ${kesinti.length ? `<p>Sonuç doğru ama sıfır aldın:</p><ul>${kesinti.map((x) => `<li>${kacis(x.neden)}</li>`).join("")}</ul>` : ""}
      ${q.yazi.trim() ? `<div class="ks-cevap"><span>Cevabın:</span><pre>${kacis(q.yazi)}</pre></div>` : ""}
      <div class="ks-cevap"><span>Örnek cevap:</span><pre>${kacis(q.cevap)}</pre></div></li>`).join("")}</ol>` : ""}
  </div>`;
}
