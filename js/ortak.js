// Ortak yardımcılar: açık kurs (K), durum (tarayıcıda), SQL motoru, sonuç tablosu, yanlış defteri (aralıklı tekrar), modal, bildirim.
// Çok kurslu: kurslar/katalog.js (window.SITE, window.KATALOG) baştan yüklü; kursun verisi kursAc(id) ile gerekince yüklenir.
// K, KB, Y, durum ve motorHazir "export let": kurs değişince bütün sayfalar yeni değeri görür (ES modül canlı bağı).
export const SITE = window.SITE;
export const KATALOG = window.KATALOG;
export let K = null;       // açık kursun verisi (window.KURSLAR[id])
export let KB = null;      // açık kursun katalog kaydı (ad, özellikler)
export let Y = "#/";       // açık kursun adres öneki: "#/sql"
// Sayfa geçiş sayacı: yonlendir her açılışta artırır. Bekleyen (await) bir sayfa uyandığında sayaç değişmişse
// kullanıcı başka sayfaya geçmiştir: eski sayfa yeni sayfanın içine yazmamalı (2026-12-06 denetim, hızlı tıklama yarışı).
export let gecis = 0;
export const gecisArtir = () => ++gecis;
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const kacis = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Ders metinlerindeki `kod` ve **kalın** işaretleri
// Süre yazımı bütün sitede aynı: bir saatten kısa "40 dakika", uzun "8,3 saat"
export const saatSayi = (sn) => (Math.round(sn / 360) / 10).toLocaleString("tr-TR");
export const saatYazi = (sn) => (sn < 3600 ? `${Math.round(sn / 60)} dakika` : `${saatSayi(sn)} saat`);
export const md = (s) => kacis(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/[*][*]([^*]+)[*][*]/g, "<b>$1</b>");
export const iki = (n) => String(n).padStart(2, "0");
export const dersAdi = (no) => (no === 0 ? "Giriş" : "Ders " + iki(no));
export const sureYaz = (t) => { t = Math.max(0, Math.floor(t)); const h = Math.floor(t / 3600), d = Math.floor((t % 3600) / 60), s = t % 60; return h ? `${h}:${iki(d)}:${iki(s)}` : `${d}:${iki(s)}`; };
// Türkçe büyük/küçük harf ve aksan duyarsız arama için sadeleştirme
export const sadelestir = (s) => String(s).toLocaleLowerCase("tr").replace(/[ıİ]/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[_`*]/g, " ");

// ---------- kalıcı durum (yalnız bu tarayıcıda; hesap gerekmez) ----------
// Her kursun ilerlemesi ayrı anahtarda: dersSitesi:<kurs>:v1 (SQL'in eski anahtarı aynen kaldı, eski ilerleme kaybolmaz)
export const durumAnahtari = (id) => `dersSitesi:${id}:v1`;
const bosDurum = () => ({ izlendi: {}, konum: {}, alistirma: {}, testler: {}, sinavlar: [], kagitlar: [], defter: {}, bildirimler: [], sonDers: null, gunler: {}, notlar: {}, geriSar: {}, ek: {}, ayar: { otoDur: true, hiz: 1, sinavTarihi: "" } });
const turu = (x) => (x === null ? "null" : Array.isArray(x) ? "array" : typeof x);
// 2026-12-09 güvenlik denetimi: kayıt öğeleri (bildirim, not, sınav, kâğıt) sayfalara HTML olarak yazılıyor. Taşıma bağlantısı ya da
// yedek dosyası başkasından gelebilir: '"><meta http-equiv=refresh …>' yazılmış bir "ders" alanı siteyi başka adrese yönlendiriyordu,
// "__proto__" anahtarı Object.prototype'ı kirletiyordu. Prototip anahtarları hiçbir düzeyde alınmaz; öğeler alan türüne bakılarak süzülür.
const TEHLIKELI = new Set(["__proto__", "constructor", "prototype"]);
const jsonOku = (m) => JSON.parse(m, (k, v) => (TEHLIKELI.has(k) ? undefined : v));
const sayiMi = (x) => typeof x === "number" && Number.isFinite(x);
const nesneMi = (x) => turu(x) === "object";
const notUygun = (x) => nesneMi(x) && sayiMi(x.t) && typeof x.yazi === "string";
const OGE = {
  bildirimler: (x) => Number.isInteger(x.ders) && sayiMi(x.t) && typeof x.yazi === "string",
  sinavlar: (x) => sayiMi(x.puan) && sayiMi(x.tarih),
  kagitlar: (x) => Number.isInteger(x.no) && sayiMi(x.tarih) && nesneMi(x.ayar),
};
function ogeleriSuz(d) {
  for (const [a, uygun] of Object.entries(OGE)) if (Array.isArray(d[a])) d[a] = d[a].filter((x) => nesneMi(x) && uygun(x));
  if (nesneMi(d.notlar)) for (const k of Object.keys(d.notlar)) { const l = d.notlar[k]; if (Array.isArray(l)) d.notlar[k] = l.filter(notUygun); else delete d.notlar[k]; }
  for (const a of ["geriSar", "defter"]) if (nesneMi(d[a])) for (const k of Object.keys(d[a])) if (!nesneMi(d[a][k])) delete d[a][k];
  return d;
}
// Kayıttaki her alan beklenen türdeyse alınır; bozuk alan (elle değiştirilmiş, yarım yazılmış) atlanır, site çökmez
// (2026-12-06 denetim: "sinavlar" dizi değilse sınav sayfası, "izlendi" metinse ders listesi bozuluyordu).
function durumBirlestir(d, k) {
  if (turu(k) !== "object") return d;
  for (const a of Object.keys(d)) {
    const v = k[a];
    if (v === undefined) continue;
    if (a === "sonDers") { if (v === null || (typeof v === "number" && Number.isInteger(v))) d[a] = v; continue; }
    if (turu(v) !== turu(d[a])) continue;
    d[a] = turu(v) === "object" ? { ...d[a], ...v } : v;
  }
  // ayar alt alanları da türüne/aralığına bakılarak alınır (2026-12-07 denetim: hiz 2 ya da "abc" olunca menü 1× gösterip
  // oynatıcıya geçersiz hız gidiyordu)
  const ay = d.ayar, v0 = bosDurum().ayar;
  if (!HIZLAR.includes(ay.hiz)) ay.hiz = v0.hiz;
  if (typeof ay.otoDur !== "boolean") ay.otoDur = v0.otoDur;
  if (typeof ay.sinavTarihi !== "string" || (ay.sinavTarihi && !/^\d{4}-\d{2}-\d{2}$/.test(ay.sinavTarihi))) ay.sinavTarihi = v0.sinavTarihi;   // ana.js ile aynı biçim
  return ogeleriSuz(d);
}
export const HIZLAR = [1, 1.25, 1.5];   // oynatma hızı seçenekleri (Bunny'de üçü de ölçüldü: 2026-12-07)
export function durumOku(id) {
  let k = {};
  try { k = jsonOku(localStorage.getItem(durumAnahtari(id)) || "{}"); } catch (_) {}
  return durumBirlestir(bosDurum(), k);
}
export let durum = bosDurum();
let kayitUyarisi = false;
export const kaydet = () => {
  if (!KB) return;
  try { localStorage.setItem(durumAnahtari(KB.id), JSON.stringify(durum)); }
  catch (_) { if (!kayitUyarisi) { kayitUyarisi = true; bildir("İlerlemen kaydedilemedi: tarayıcının deposu dolu ya da kapalı. Hakkında sayfasından yedek al.", 8000); } }
  document.dispatchEvent(new Event("durum"));
};
// Durumu YERİNDE değiştir: sayfaların tuttuğu durum.bildirimler gibi bağlar kopmasın. Gelmeyen alan boş değerine döner.
function durumYerinde(g) {
  const yeni = durumBirlestir(bosDurum(), g);
  for (const a of Object.keys(yeni)) {
    const v = yeni[a], eski = durum[a];
    if (turu(v) === "object" && turu(eski) === "object") { for (const x of Object.keys(eski)) delete eski[x]; Object.assign(eski, v); }
    else if (Array.isArray(v) && Array.isArray(eski)) eski.splice(0, eski.length, ...v);
    else durum[a] = v;
  }
}
// Aynı kurs başka sekmede de açıksa: o sekmenin kaydı buraya da gelsin (yoksa bu sekme bir sonraki kayıtta onu siler)
addEventListener("storage", (e) => {
  if (!KB || e.key !== durumAnahtari(KB.id) || e.newValue === null) return;
  try { durumYerinde(jsonOku(e.newValue)); document.dispatchEvent(new Event("durum")); } catch (_) {}
});
export const sonKurs = () => { let id = null; try { id = localStorage.getItem("dersSitesi:sonKurs"); } catch (_) {} return KATALOG.some((k) => k.id === id) ? id : KATALOG[0].id; };

// Betikleri sırayla çalıştır ama paralel indir (async=false); aynı betik bir kez yüklenir
const betikler = {};
const betikYukle = (src) => (betikler[src] ??= new Promise((coz, red) => {
  const s = document.createElement("script"); s.src = src; s.async = false;
  s.onload = () => coz(); s.onerror = () => { delete betikler[src]; red(new Error(`${src} yüklenemedi. İnternet bağlantını kontrol et.`)); };
  document.head.appendChild(s);
}));

// Kursun verisini yükler ama açmaz (ana sayfadaki "devam et" kartları için)
export async function kursVeriYukle(id) {
  if (!window.KURSLAR?.[id]) await betikYukle(`kurslar/${id}/veri.js`);
  return window.KURSLAR[id];
}
// Sıradaki ders: plan varsa plan sırasıyla, yoksa numara sırasıyla bitmemiş ilk ders
export function siradakiDersi(v, d) {
  const sira = v.plan ? v.plan.flatMap((g) => g.dersler) : v.dersler.map((x) => x.no);
  const no = sira.find((n) => !d.izlendi[v.dersler.find((x) => x.no === n)?.id]);
  return no === undefined ? null : v.dersler.find((x) => x.no === no);
}

// Kursu aç: verisini yükle, ilerlemesini oku, SQL kursuysa motoru hazırlamaya başla. Aynı kurs açıksa bir şey yapmaz.
const motorlar = {};
export async function kursAc(id) {
  if (KB?.id === id) return;
  const b = KATALOG.find((k) => k.id === id);
  if (!b) throw new Error("Böyle bir kurs yok.");
  await kursVeriYukle(id);
  KB = b; K = window.KURSLAR[id]; Y = `#/${id}`; window.KURS = K;
  durum = durumOku(id); zamanP = null;
  motor = null;
  motorBaslat(id, true);
  try { localStorage.setItem("dersSitesi:sonKurs", id); } catch (_) {}
}
// Motor (~900 KB) ilk açılışta sayfa çizildikten sonra, tarayıcı boşalınca iner; ilk görüntüyü yavaşlatmasın.
// İnemezse (çevrimdışı) söz önbellekten silinir; motorBekle() bir sonraki düğmede yeniden dener (2026-12-06 denetim:
// reddedilmiş söz kalıcı saklanıyordu, internet gelse de sayfa yenilenene kadar motor hiç yüklenmiyordu).
function motorBaslat(id, ilk) {
  const b = KATALOG.find((k) => k.id === id), hr = window.KURSLAR[id]?.hr;
  if (!b?.ozellik?.sql) { motorHazir = Promise.reject(new Error("Bu kursta SQL motoru yok.")); motorHazir.catch(() => {}); return motorHazir; }
  const bos = ilk ? new Promise((r) => {
    const sonra = () => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 2000 }) : r()), 1200);
    if (document.readyState === "complete") sonra(); else addEventListener("load", sonra, { once: true });
  }) : Promise.resolve();
  motorHazir = (motorlar[id] ??= bos.then(() => Promise.all(["vendor/sql-wasm-ikili.js", "vendor/sql-wasm.js", "js/sql-motor.js"].map(betikYukle)))
    .then(() => window.SqlAraci.sqlMotoruHazirla(hr))
    .catch((e) => { delete motorlar[id]; throw new Error(`SQL motoru yüklenemedi. İnternet bağlantını kontrol edip yeniden dene. (${e.message || e})`); }));
  motorHazir.then((m) => { if (KB?.id === id) motor = m; }).catch(() => {});
  return motorHazir;
}
// Düğmeler bunu bekler: önceki yükleme başarısız olduysa yeniden dener
export function motorBekle() {
  if (KB?.ozellik?.sql && !motorlar[KB.id]) motorBaslat(KB.id, false);
  return motorHazir;
}

// ---------- çalışma günleri (seri) ----------
export const gunAnahtar = (t = new Date()) => `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
// Bugün gerçekten çalışıldı (video izlendi, alıştırma ya da test çözüldü) → seri için işaretle
export function isaretle() { const g = gunAnahtar(); if (!durum.gunler[g]) { durum.gunler[g] = 1; kaydet(); } }
export function seri() {
  let n = 0; const t = new Date();
  if (!durum.gunler[gunAnahtar(t)]) t.setDate(t.getDate() - 1);   // bugün henüz çalışmadıysan seri dünden sayılır
  while (durum.gunler[gunAnahtar(t)]) { n++; t.setDate(t.getDate() - 1); }
  return n;
}

// ---------- 7 günlük plan ----------
export const dersNo = (no) => K.dersler.find((d) => d.no === no);
export const dk = (sn) => Math.max(1, Math.round((sn || 0) / 60));
// Bugünün plan günü: bitmemiş dersi olan ilk gün (sırayla gitmeyen biri için de makul)
export function planGunu() {
  const i = K.plan.findIndex((g) => g.dersler.some((n) => !durum.izlendi[dersNo(n)?.id]));
  return i < 0 ? K.plan.length - 1 : i;
}

// ---------- yedek (ilerleme yalnız bu tarayıcıda; başka cihaza taşımak için dosya) ----------
// Yedek biçimi: { tur: "sifirdan-yedek", kurs: "sql", durum }. Eski SQL yedekleri ("sql-sifirdan-yedek") de açılır.
const yedekNesnesi = () => ({ tur: "sifirdan-yedek", surum: 2, kurs: KB.id, tarih: new Date().toISOString(), durum });
export function yedekMetni() { return JSON.stringify(yedekNesnesi(), null, 1); }
// Yedeği doğrular, { kurs, durum } döndürür (uygulamaz): tür, alan tipleri; bilinmeyen alanlar atılır
export function yedekDogrula(metin) {
  if (metin.length > 2_000_000) throw new Error("Dosya çok büyük.");
  let v;
  try { v = jsonOku(metin); } catch (_) { throw new Error("Dosya okunamadı: JSON değil ya da yarım kalmış."); }
  const kurs = v?.tur === "sql-sifirdan-yedek" ? "sql" : v?.tur === "sifirdan-yedek" ? v.kurs : null;
  if (!kurs || typeof v.durum !== "object" || Array.isArray(v.durum) || v.durum === null) throw new Error("Bu dosya bu sitenin yedeği değil.");
  if (!KATALOG.some((k) => k.id === kurs)) throw new Error("Yedekteki kurs bu sitede yok.");
  const ornek = bosDurum(), yeni = {};
  for (const a of Object.keys(ornek)) {
    const gelen = v.durum[a];
    if (gelen === undefined) continue;
    const bekle = ornek[a] === null ? "number" : Array.isArray(ornek[a]) ? "array" : typeof ornek[a];
    const tur = gelen === null ? "null" : Array.isArray(gelen) ? "array" : typeof gelen;
    if (tur !== bekle && !(a === "sonDers" && tur === "null")) throw new Error(`Yedekte "${a}" alanı bozuk.`);
    yeni[a] = gelen;
  }
  return { kurs, durum: ogeleriSuz(yeni) };
}
export function yedektenYukle(metin) {
  const { kurs, durum: g } = yedekDogrula(metin);
  if (kurs !== KB.id) throw new Error(`Bu yedek ${KATALOG.find((k) => k.id === kurs).ad} kursuna ait. Önce o kursu seç.`);
  durumYerinde(g); kaydet();
}
// "Bu cihazdakini sil, geleni yükle": gelen yedekte olmayan alanlar da silinir (eskiden bu cihazdaki değer kalıyordu)
export function durumDegistir(g) { durumYerinde(g); kaydet(); }
// Gelen ilerlemeyi bu cihazdakiyle birleştirir: bitenler birleşir, konum en ileri olan, listeler tarihle tekilleşir; ayarlar burada kalır
export function birlestir(g) {
  for (const a of ["izlendi", "alistirma", "testler", "ek", "gunler"]) durum[a] = { ...(g[a] || {}), ...durum[a] };
  for (const [k, v] of Object.entries(g.konum || {})) if (typeof v === "number" && v > (durum.konum[k] || 0)) durum.konum[k] = v;
  for (const [k, v] of Object.entries(g.defter || {})) if (!durum.defter[k] && v && typeof v === "object") durum.defter[k] = v;
  const tekil = (a, b) => { const s = new Set(a.map((x) => x?.tarih)); return [...a, ...b.filter((x) => x && !s.has(x.tarih))]; };
  durum.sinavlar = tekil(durum.sinavlar, g.sinavlar || []).sort((x, y) => x.tarih - y.tarih);
  durum.bildirimler = tekil(durum.bildirimler, g.bildirimler || []);
  durum.kagitlar = tekil(durum.kagitlar || [], g.kagitlar || []);
  for (const [k, v] of Object.entries(g.notlar || {})) if (Array.isArray(v)) durum.notlar[k] = tekil(durum.notlar[k] || [], v);
  for (const [k, v] of Object.entries(g.geriSar || {})) { const h = (durum.geriSar[k] ||= {}); for (const [i, n] of Object.entries(v || {})) if (typeof n === "number") h[i] = Math.max(h[i] || 0, n); }
  if (durum.sonDers === null && typeof g.sonDers === "number") durum.sonDers = g.sonDers;
  if (!durum.ayar.sinavTarihi && g.ayar?.sinavTarihi && /^\d{4}-\d{2}-\d{2}$/.test(g.ayar.sinavTarihi)) durum.ayar.sinavTarihi = g.ayar.sinavTarihi;
  kaydet();
}
// Taşıma kodu: yedek JSON → deflate-raw (destek yoksa sıkıştırmasız) → base64url. "z" / "j" öneki biçimi söyler.
const b64u = (bayt) => { let s = ""; for (let i = 0; i < bayt.length; i += 0x8000) s += String.fromCharCode(...bayt.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const b64uCoz = (s) => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
const akis = async (bayt, ...akimlar) => new Uint8Array(await new Response(akimlar.reduce((a, x) => a.pipeThrough(x), new Blob([bayt]).stream())).arrayBuffer());
// 2026-12-09 güvenlik: sıkıştırma bombası. 531 KB'lık bir bağlantı 400 MB'a açılıyordu (sınır ancak açıldıktan sonra bakılıyordu); adres
// sınırına yakın bir bağlantı GB'ları bulur ve sekmeyi çökertir. Açılırken 8 MB'ı geçince durur (yedek sınırı 2 milyon karakter = en çok ~8 MB).
const ACILIM_SINIRI = 8_000_000;
const sinirli = (durum) => { let n = 0; return new TransformStream({ transform(p, c) { if ((n += p.byteLength) > ACILIM_SINIRI) { durum.asti = true; throw new Error("sınır"); } c.enqueue(p); } }); };
export async function tasimaKodu() {
  const bayt = new TextEncoder().encode(JSON.stringify(yedekNesnesi()));
  if (typeof CompressionStream === "function") { try { return "z" + b64u(await akis(bayt, new CompressionStream("deflate-raw"))); } catch (_) {} }
  return "j" + b64u(bayt);
}
export async function tasimaCoz(kod) {
  if (!/^[zj][A-Za-z0-9_-]+$/.test(kod) || kod.length > 3_000_000) throw new Error("Kod bozuk ya da eksik kopyalanmış.");
  if (kod[0] === "z" && typeof DecompressionStream !== "function") throw new Error("Bu tarayıcı sıkıştırılmış kodu açamıyor. Tarayıcını güncelle ya da yedek dosyasıyla taşı.");
  let metin;
  // Tarayıcının kendi hata metinleri İngilizce ("Failed to decode…"): kullanıcıya Türkçe ve ne yapacağı söylenir
  const sd = { asti: false };
  try { let bayt = b64uCoz(kod.slice(1)); if (kod[0] === "z") bayt = await akis(bayt, new DecompressionStream("deflate-raw"), sinirli(sd)); metin = new TextDecoder().decode(bayt); }
  catch (_) { throw new Error(sd.asti ? "Dosya çok büyük." : "Bağlantı bozuk ya da eksik kopyalanmış. Öbür cihazda yeniden oluşturup tamamını kopyala."); }
  return yedekDogrula(metin);
}

// ---------- SQL motoru (sql.js + Oracle taklidi; videolardaki gerçek HR verisi) ----------
// kursAc doldurur; SQL motoru olmayan kursta motorHazir reddedilmiş bir söz
export let motor = null;
export let motorHazir = Promise.reject(new Error("Kurs açılmadı."));
motorHazir.catch(() => {});

export function hucre(v) {
  if (v === null || v === undefined) return '<td class="bos">(null)</td>';
  if (typeof v === "number") return `<td class="sayi">${Number.isInteger(v) ? v : +v.toPrecision(12)}</td>`;
  const t = String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?: \d{2}:\d{2}:\d{2})?$/);
  return `<td>${t ? `${t[3]}/${t[2]}/${t[1]}` : kacis(v)}</td>`;
}
export function sonucHtml(r) {
  let h = "";
  if (r.hata) h += `<div class="mesaj hata">${kacis(r.hata)}</div>`;
  for (const ip of r.ipuclari || []) h += `<div class="mesaj ipucu">İpucu: ${kacis(ip)}</div>`;
  if (!r.hata && r.kolonlar) {
    const goster = r.satirlar.slice(0, 300);
    h += `<div class="sonuc-kap"><table class="sonuc"><thead><tr><th></th>${r.kolonlar.map((k) => `<th>${kacis(k)}</th>`).join("")}</tr></thead><tbody>`
      + goster.map((s, i) => `<tr><td class="n">${i + 1}</td>${s.map(hucre).join("")}</tr>`).join("") + "</tbody></table></div>"
      + `<div class="satir-say">${r.satirlar.length} satır${r.satirlar.length > 300 ? " (ilk 300 gösteriliyor)" : ""}</div>`;
  }
  return h;
}
// Tab iki boşluk ekler; 2026-12-07 denetim (erişilebilirlik): Esc'den sonraki Tab editörden çıkar (önceden klavyeyle ileri
// gidilemiyordu). Ekran okuyucu bunu #editor-ipucu metninden duyar.
export function editorBagla(ta, calistir) {
  let cik = false;
  if ($("#editor-ipucu")) ta.setAttribute("aria-describedby", [ta.getAttribute("aria-describedby"), "editor-ipucu"].filter(Boolean).join(" "));
  ta.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); calistir(); }
    if (e.key === "Escape") { cik = true; return; }
    if (e.key === "Tab" && !e.shiftKey && !cik) { e.preventDefault(); const p = ta.selectionStart; ta.setRangeText("  ", p, ta.selectionEnd, "end"); }
    if (e.key !== "Shift") cik = false;
  });
  ta.addEventListener("blur", () => { cik = false; });
}
// Bir alıştırmayı/sorguyu doğru cevapla karşılaştır
export async function kontrolEt(yazi, cevap, sirali) {
  await motorBekle();
  const r = motor.calistir(yazi);
  if (!yazi.trim()) return { r, k: { dogru: false, mesaj: "Önce bir sorgu yaz." } };
  if (r.hata) return { r, k: { dogru: false, mesaj: "Önce hatayı düzelt: kırmızı mesajı oku." } };
  return { r, k: motor.karsilastir(r, motor.calistir(cevap), sirali) };
}

// ---------- yanlış defteri + aralıklı tekrar (1 → 3 → 7 → 14 → 30 gün; yanlışta başa döner) ----------
const ARALIK = [1, 3, 7, 14, 30];
const GUN = 24 * 3600 * 1000;
export function deftereEkle(tur, id) {
  const k = `${tur}:${id}`;
  durum.defter[k] = { kutu: 0, sonraki: Date.now() + GUN, yanlis: (durum.defter[k]?.yanlis || 0) + 1, eklendi: durum.defter[k]?.eklendi || Date.now() };
  kaydet();
}
export function tekrarCevabi(k, dogru) {
  const o = durum.defter[k]; if (!o) return;
  if (!dogru) { o.kutu = 0; o.sonraki = Date.now() + GUN; o.yanlis++; }
  else if (o.kutu + 1 >= ARALIK.length) { delete durum.defter[k]; }
  else { o.kutu++; o.sonraki = Date.now() + ARALIK[o.kutu] * GUN; }
  kaydet();
}
export const vadesiGelen = () => Object.entries(durum.defter).filter(([, o]) => o.sonraki <= Date.now()).map(([k]) => k);
// tür → liste: test, sinav (hocanın sınav soruları), final (klasik final soruları), hatabul, parsons (satır sıralama), kart (konu kartı), alistirma
const DEFTER_LISTE = { test: "testler", sinav: "sinav", final: "final", hatabul: "hatabul", parsons: "parsons", kart: "kartlar" };
export const defterOge = (k) => { const [tur, id] = k.split(":"); const liste = K[DEFTER_LISTE[tur] || "alistirmalar"] || []; return { tur, id, o: liste.find((x) => x.id === id) }; };

// ---------- arayüz ----------
export function bildir(yazi, ms = 2600) {
  const d = document.createElement("div"); d.className = "bildirim"; d.setAttribute("role", "status"); d.textContent = yazi;
  document.body.appendChild(d); setTimeout(() => d.remove(), ms);
}
// 2026-12-07 denetim (erişilebilirlik): kapanınca odak açan düğmeye döner; Tab/Shift+Tab pencerenin içinde döner
// (önceden arkadaki sayfaya kaçıyordu); sayfa değişince açık pencere kapanır.
let modalOnceki = null;
export function modalAc(html) {
  if ($("#modal").hidden) modalOnceki = document.activeElement;
  $("#modal-icerik").innerHTML = html; $("#modal").hidden = false; $("#modal-kapat").focus();
}
export function modalKapat() {
  if ($("#modal").hidden) return;
  $("#modal").hidden = true; $("#modal-icerik").innerHTML = "";
  if (modalOnceki?.isConnected) modalOnceki.focus();
  modalOnceki = null;
}
const ODAKLANIR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
document.addEventListener("keydown", (e) => {
  if ($("#modal").hidden) return;
  if (e.key === "Escape") { modalKapat(); return; }
  if (e.key !== "Tab") return;
  const l = [...$("#modal").querySelectorAll(ODAKLANIR)].filter((x) => x.offsetParent !== null);
  if (!l.length) return;
  const ilk = l[0], son = l.at(-1), ic = $("#modal").contains(document.activeElement);
  if (e.shiftKey && (document.activeElement === ilk || !ic)) { e.preventDefault(); son.focus(); }
  else if (!e.shiftKey && (document.activeElement === son || !ic)) { e.preventDefault(); ilk.focus(); }
});
window.addEventListener("hashchange", () => { modalOnceki = null; modalKapat(); });
document.addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.id === "modal-kapat") modalKapat(); });
// Erişilebilir sekmeler: kap içinde [role=tab] düğmeleri (aria-controls → panel id). Ok tuşları + Home/End. sec(id) dışarıdan seçer.
export function sekmeKur(kap, degisti) {
  const tablar = () => [...kap.querySelectorAll('[role="tab"]')];
  const sec = (tab, odakla) => {
    for (const x of tablar()) { const on = x === tab; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; const pan = document.getElementById(x.getAttribute("aria-controls")); if (pan) pan.hidden = !on; }
    if (odakla) tab.focus();
    degisti?.(tab.dataset.sekme);
  };
  kap.addEventListener("click", (e) => { const b = e.target.closest('[role="tab"]'); if (b) sec(b); });
  kap.addEventListener("keydown", (e) => {
    const l = tablar().filter((x) => x.offsetParent !== null), i = l.indexOf(document.activeElement); if (i < 0) return;
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1 }[e.key]; if (j === undefined) return;
    e.preventDefault(); sec(l[(j + l.length) % l.length], true);
  });
  const ilk = tablar().find((x) => x.getAttribute("aria-selected") === "true") || tablar()[0];
  if (ilk) sec(ilk);
  return { sec: (ad) => { const b = tablar().find((x) => x.dataset.sekme === ad); if (b) sec(b); } };
}
// Kursun bölümleri: plan varsa plan günleri, yoksa derslerin "bolum" alanı (sırayla). Müfredat, "Sıradaki" ve önceki/sonraki bunu izler.
export function bolumler() {
  if (K.plan) return K.plan.map((g, i) => ({ ad: `Gün ${i + 1}: ${g.ad}`, konu: g.konu, dersler: g.dersler }));
  const l = [];
  for (const d of K.dersler) { let b = l.at(-1); if (!b || b.ad !== (d.bolum || "Dersler")) l.push((b = { ad: d.bolum || "Dersler", dersler: [] })); b.dersler.push(d.no); }
  return l;
}
export const planSirasi = () => bolumler().flatMap((g) => g.dersler);
// Test şıklarının ekrandaki sırası (2026-12-06 denetim: 89 testin 72'sinde doğru cevap 2. şıktı ve ders/alıştırma sayfasında
// sıra sabitti, tahminle bulunabiliyordu). Açıklaması şık sırasına atıf yapan soru ("ilk ve üçüncü hata") sabit kalır.
const SIRAYA_ATIF = /(^|[^\p{L}])(ilk|ikinci|üçüncü|dördüncü|son)(?!\p{L})[^.·]{0,25}(seçenek|şık|hata)/iu;
export const sikSirasi = (t) => { const s = t.secenekler.map((_, i) => i); return SIRAYA_ATIF.test(t.aciklama || "") ? s : karistir(s); };
export const karistir = (d) => { const a = [...d]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- HR şeması: anahtarlar (birincil = PK, yabancı = FK → hedef tablo) ----------
export const HR_PK = { regions: ["region_id"], countries: ["country_id"], locations: ["location_id"], departments: ["department_id"], jobs: ["job_id"], employees: ["employee_id"], job_history: ["employee_id", "start_date"] };
export const HR_FK = {
  countries: { region_id: "regions" }, locations: { country_id: "countries" }, departments: { manager_id: "employees", location_id: "locations" },
  employees: { job_id: "jobs", manager_id: "employees", department_id: "departments" }, job_history: { employee_id: "employees", job_id: "jobs", department_id: "departments" },
};
export const LAKAP = { employees: "e", departments: "d", jobs: "j", locations: "l", countries: "c", regions: "r", job_history: "jh" };
export function semaOzetHtml() {
  return `<h2 id="modal-baslik">HR şeması</h2>
    <p class="soluk">Sarı = birincil anahtar (PK), mor = başka tabloya bağlanan sütun (FK). Tam görünüm: <a href="${Y}/sema">Şema sayfası</a>.</p>
    <div class="sema-izgara">${Object.entries(K.hr).map(([t, v]) => `<div class="kart sema-tablo"><h3>${t} <span class="soluk">${LAKAP[t] ? LAKAP[t] : ""}</span></h3><ul>`
      + v.kolonlar.map((k) => `<li>${HR_PK[t]?.includes(k) ? '<span class="anahtar pk">PK</span>' : ""}${HR_FK[t]?.[k] ? `<span class="anahtar fk">FK→${HR_FK[t][k]}</span>` : ""}${k}</li>`).join("")
      + "</ul></div>").join("")}</div>`;
}
export const semaDugmesi = () => modalAc(semaOzetHtml());

// Kursun zaman çizelgesi (her cümlenin videodaki saniyesi) — ilk istekte bir kez yüklenir
let zamanP = null;
// inemezse {} döner ama söz unutulur: sonraki çağrı yeniden dener (önceden boş döküm sayfa yenilenene kadar kalıyordu, O5)
export const zaman = () => (zamanP ??= fetch(`kurslar/${KB.id}/zaman.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
  .catch(() => { zamanP = null; return {}; }));
