// Ortak yardımcılar: durum (tarayıcıda), SQL motoru, sonuç tablosu, yanlış defteri (aralıklı tekrar), modal, bildirim.
export const K = window.KURS;
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const kacis = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Ders metinlerindeki `kod` ve **kalın** işaretleri
export const md = (s) => kacis(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/[*][*]([^*]+)[*][*]/g, "<b>$1</b>");
export const iki = (n) => String(n).padStart(2, "0");
export const dersAdi = (no) => (no === 0 ? "Giriş" : "Ders " + iki(no));
export const sureYaz = (t) => { t = Math.max(0, Math.floor(t)); const h = Math.floor(t / 3600), d = Math.floor((t % 3600) / 60), s = t % 60; return h ? `${h}:${iki(d)}:${iki(s)}` : `${d}:${iki(s)}`; };
// Türkçe büyük/küçük harf ve aksan duyarsız arama için sadeleştirme
export const sadelestir = (s) => String(s).toLocaleLowerCase("tr").replace(/[ıİ]/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[_`*]/g, " ");

// ---------- kalıcı durum (yalnız bu tarayıcıda; hesap gerekmez) ----------
const ANAHTAR = "dersSitesi:sql:v1";
export const durum = { izlendi: {}, konum: {}, alistirma: {}, testler: {}, sinavlar: [], defter: {}, bildirimler: [], sonDers: null, gunler: {}, notlar: {}, geriSar: {}, ek: {}, ayar: { otoDur: true, hiz: 1, sinavTarihi: "" } };
try { const k = JSON.parse(localStorage.getItem(ANAHTAR) || "{}"); for (const a of Object.keys(durum)) if (k[a] !== undefined) durum[a] = typeof durum[a] === "object" && !Array.isArray(durum[a]) ? { ...durum[a], ...k[a] } : k[a]; } catch (_) {}
export const kaydet = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch (_) {} document.dispatchEvent(new Event("durum")); };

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
export function yedekMetni() { return JSON.stringify({ tur: "sql-sifirdan-yedek", surum: 1, tarih: new Date().toISOString(), durum }, null, 1); }
// Yedeği doğrular ve durum alanlarını döndürür (uygulamaz): tür, alan tipleri; bilinmeyen alanlar atılır
export function yedekDogrula(metin) {
  if (metin.length > 2_000_000) throw new Error("Dosya çok büyük.");
  const v = JSON.parse(metin);
  if (!v || v.tur !== "sql-sifirdan-yedek" || typeof v.durum !== "object" || Array.isArray(v.durum)) throw new Error("Bu bir SQL Sıfırdan yedeği değil.");
  const yeni = {};
  for (const a of Object.keys(durum)) {
    const gelen = v.durum[a];
    if (gelen === undefined) continue;
    const bekle = durum[a] === null ? "number" : Array.isArray(durum[a]) ? "array" : typeof durum[a];
    const tur = gelen === null ? "null" : Array.isArray(gelen) ? "array" : typeof gelen;
    if (tur !== bekle && !(a === "sonDers" && tur === "null")) throw new Error(`Yedekte "${a}" alanı bozuk.`);
    yeni[a] = gelen;
  }
  return yeni;
}
export function yedektenYukle(metin) { Object.assign(durum, yedekDogrula(metin)); kaydet(); }
// Gelen ilerlemeyi bu cihazdakiyle birleştirir: bitenler birleşir, konum en ileri olan, listeler tarihle tekilleşir; ayarlar burada kalır
export function birlestir(g) {
  for (const a of ["izlendi", "alistirma", "testler", "ek", "gunler"]) durum[a] = { ...(g[a] || {}), ...durum[a] };
  for (const [k, v] of Object.entries(g.konum || {})) if (typeof v === "number" && v > (durum.konum[k] || 0)) durum.konum[k] = v;
  for (const [k, v] of Object.entries(g.defter || {})) if (!durum.defter[k] && v && typeof v === "object") durum.defter[k] = v;
  const tekil = (a, b) => { const s = new Set(a.map((x) => x?.tarih)); return [...a, ...b.filter((x) => x && !s.has(x.tarih))]; };
  durum.sinavlar = tekil(durum.sinavlar, g.sinavlar || []).sort((x, y) => x.tarih - y.tarih);
  durum.bildirimler = tekil(durum.bildirimler, g.bildirimler || []);
  for (const [k, v] of Object.entries(g.notlar || {})) if (Array.isArray(v)) durum.notlar[k] = tekil(durum.notlar[k] || [], v);
  for (const [k, v] of Object.entries(g.geriSar || {})) { const h = (durum.geriSar[k] ||= {}); for (const [i, n] of Object.entries(v || {})) if (typeof n === "number") h[i] = Math.max(h[i] || 0, n); }
  if (durum.sonDers === null && typeof g.sonDers === "number") durum.sonDers = g.sonDers;
  if (!durum.ayar.sinavTarihi && g.ayar?.sinavTarihi && /^\d{4}-\d{2}-\d{2}$/.test(g.ayar.sinavTarihi)) durum.ayar.sinavTarihi = g.ayar.sinavTarihi;
  kaydet();
}
// Taşıma kodu: yedek JSON → deflate-raw (destek yoksa sıkıştırmasız) → base64url. "z" / "j" öneki biçimi söyler.
const b64u = (bayt) => { let s = ""; for (let i = 0; i < bayt.length; i += 0x8000) s += String.fromCharCode(...bayt.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const b64uCoz = (s) => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
const akis = async (bayt, akim) => new Uint8Array(await new Response(new Blob([bayt]).stream().pipeThrough(akim)).arrayBuffer());
export async function tasimaKodu() {
  const bayt = new TextEncoder().encode(JSON.stringify({ tur: "sql-sifirdan-yedek", surum: 1, tarih: new Date().toISOString(), durum }));
  if (typeof CompressionStream === "function") { try { return "z" + b64u(await akis(bayt, new CompressionStream("deflate-raw"))); } catch (_) {} }
  return "j" + b64u(bayt);
}
export async function tasimaCoz(kod) {
  if (!/^[zj][A-Za-z0-9_-]+$/.test(kod) || kod.length > 3_000_000) throw new Error("Kod bozuk ya da eksik kopyalanmış.");
  let bayt = b64uCoz(kod.slice(1));
  if (kod[0] === "z") {
    if (typeof DecompressionStream !== "function") throw new Error("Bu tarayıcı sıkıştırılmış kodu açamıyor. Tarayıcını güncelle ya da yedek dosyasıyla taşı.");
    bayt = await akis(bayt, new DecompressionStream("deflate-raw"));
  }
  return yedekDogrula(new TextDecoder().decode(bayt));
}

// ---------- SQL motoru (sql.js + Oracle taklidi; videolardaki gerçek HR verisi) ----------
export let motor = null;
export const motorHazir = window.SqlAraci.sqlMotoruHazirla(K.hr).then((m) => (motor = m));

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
export function editorBagla(ta, calistir) {
  ta.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); calistir(); }
    if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); const p = ta.selectionStart; ta.setRangeText("  ", p, ta.selectionEnd, "end"); }
  });
}
// Bir alıştırmayı/sorguyu doğru cevapla karşılaştır
export async function kontrolEt(yazi, cevap, sirali) {
  await motorHazir;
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
export function modalAc(html) {
  $("#modal-icerik").innerHTML = html; $("#modal").hidden = false; $("#modal-kapat").focus();
}
export function modalKapat() { $("#modal").hidden = true; $("#modal-icerik").innerHTML = ""; }
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) modalKapat(); });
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
export const planSirasi = () => K.plan.flatMap((g) => g.dersler);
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
    <p class="soluk">Sarı = birincil anahtar (PK), mor = başka tabloya bağlanan sütun (FK). Tam görünüm: <a href="#/sql/sema">Şema sayfası</a>.</p>
    <div class="sema-izgara">${Object.entries(K.hr).map(([t, v]) => `<div class="kart sema-tablo"><h3>${t} <span class="soluk">${LAKAP[t] ? LAKAP[t] : ""}</span></h3><ul>`
      + v.kolonlar.map((k) => `<li>${HR_PK[t]?.includes(k) ? '<span class="anahtar pk">PK</span>' : ""}${HR_FK[t]?.[k] ? `<span class="anahtar fk">FK→${HR_FK[t][k]}</span>` : ""}${k}</li>`).join("")
      + "</ul></div>").join("")}</div>`;
}
export const semaDugmesi = () => modalAc(semaOzetHtml());

// Kursun zaman çizelgesi (her cümlenin videodaki saniyesi) — ilk istekte bir kez yüklenir
let zamanP = null;
export const zaman = () => (zamanP ??= fetch("kurslar/sql/zaman.json").then((r) => r.json()));
