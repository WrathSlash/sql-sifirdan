// Sınav oluşturucunun soru havuzu ve zorluk ölçümü. Saf modül (DOM ve ortak.js yok): node ile de denenebilir.
// Zorluk elle etiketlenmedi; sorunun ÖRNEK CEVABINDAKİ SQL'den ölçülür (tablo sayısı, GROUP BY, HAVING, alt sorgu, fonksiyon…).
// Böylece yeni soru eklenince seviyesi kendiliğinden bulunur. Çoktan seçmelilerde ölçü dersin plan günüdür.

const TABLOLAR = ["employees", "departments", "jobs", "locations", "countries", "regions", "job_history"];
const FONKSIYON = /\b(to_char|to_date|nvl|nvl2|round|trunc|substr|months_between|add_months|upper|lower|initcap|length|concat|sysdate|extract|decode|coalesce|instr|lpad|rpad|replace)\b/gi;

// Yorumları ve tırnak içini at (içlerindeki kelimeler sayılmasın)
const sadelestir = (sql) => String(sql || "").replace(/--[^\n]*/g, " ").replace(/'(?:[^']|'')*'/g, "''").replace(/"[^"]*"/g, '""');

export function sqlOzellik(sql) {
  const s = sadelestir(sql).toLowerCase();
  const say = (re) => (s.match(re) || []).length;
  const tablo = TABLOLAR.reduce((t, ad) => t + say(new RegExp(`\\b${ad}\\b(?!\\s*\\.)`, "g")), 0);
  return {
    tablo,
    altSorgu: Math.max(0, say(/\bselect\b/g) - 1),
    grup: /\bgroup\s+by\b/.test(s),
    having: /\bhaving\b/.test(s),
    toplama: say(/\b(count|sum|avg|min|max)\s*\(/g),
    fonksiyon: say(FONKSIYON) + say(/\|\|/g),
    dis: /\b(left|right|full)\s+(outer\s+)?join\b|\(\+\)/.test(s),
    anyAll: /\b(any|all)\s*\(/.test(s),
    sart: say(/\b(and|or)\b/g) + (/\bwhere\b/.test(s) ? 1 : 0),
    join: /\bjoin\b/.test(s),
    siralama: /\border\s+by\b/.test(s),
    distinct: /\bdistinct\b/.test(s),
  };
}

// Puan: kabaca "kaç ayrı kavramı aynı anda kurman gerekiyor"
export function sqlZorluk(sql) {
  const o = sqlOzellik(sql);
  return Math.max(0, o.tablo - 1) * 2 + o.altSorgu * 3 + (o.grup ? 2 : 0) + (o.having ? 2 : 0) + Math.min(o.toplama, 2)
    + Math.min(o.fonksiyon, 2) + (o.dis ? 2 : 0) + (o.anyAll ? 2 : 0) + Math.min(o.sart, 3) * 0.5;
}

export const SEVIYELER = {
  kolay: { ad: "Kolay", aciklama: "Tek tablo, WHERE, sıralama, basit fonksiyon." },
  orta: { ad: "Orta", aciklama: "JOIN, toplama fonksiyonları, GROUP BY." },
  zor: { ad: "Zor", aciklama: "Çok tablolu JOIN, HAVING, alt sorgu." },
  msk: { ad: "MŞK", aciklama: "En zor sorular, kısmi puan yok: en ufak fark soruyu sıfırlar. Kâğıt modu, kısa süre, yanlış test cevabı puan götürür." },
};

// Klasik (sorgu yazma) seviyesi. Kolay = tek tablo, toplama yok. Zor = alt sorgu, HAVING, 3+ tablo ya da çok kavram bir arada.
// MŞK = Zor havuzunun en zor yarısı + hocanın kendi soruları (havuzKur içinde).
const klasikSeviye = (o, p) => (o.altSorgu || o.having || o.tablo >= 3 || p > 6 ? "zor" : o.tablo >= 2 || o.grup || o.toplama || p > 3 ? "orta" : "kolay");

// Video bağlamı olmadan anlaşılmayan alıştırmalar (ör. "tabloyu aç, kaç satır var?", "hocanın sorusunu bir adım ileri götür")
// Hocanın kodu soru metniyle uyuşmuyor (not25 sayı istiyor, kod kişileri tek tek listeliyor; SQL43-a2 en düşüklerin ortalamasını istiyor,
// kod her iş türünün ortalamasını veriyor). Derste anlatılıyor, ama deneme sınavında soru ile cevap çelişir.
const SINAVDAN_CIKAR = new Set(["sinav:not25", "alistirma:SQL43-a2"]);
// SQL11-a17: beklenen sonuç BOŞ ("prim almayan biri var mı?" → yok); boş dönen her yanlış sorgu da doğru sayılırdı (2026-12-06 denetim)
const SINAVA_UYMAZ = new Set(["SQL00-a13", "SQL00-a14", "SQL01-a17", "SQL02-a17", "SQL02-a18", "SQL11-a17", "SQL35-a12", "SQL38-a13"]);
// "Ek soru 2:", "**Dene 3 (zor):**", "**Soru 3:**" gibi video içi etiketleri sınav kâğıdından at
export const soruTemizle = (s) => String(s).replace(/^\s*(\*\*)?\d+\.\1\s+/, "").replace(/^\s*(\*\*)?(Ek soru[^:*]{0,20}|Dene \d[^:*]{0,12}|(?:Vize )?Soru \d+[^:*]{0,25}|Toplama notları \d+|Geçen dersten hatırla|Hatırla[^:*]{0,30})\s*:\s*\1\s*/i, "").trim()
  .replace(/^([*`\s]*)(\p{Ll})/u, (_, on, h) => on + h.toLocaleUpperCase("tr"));   // kâğıtta cümle büyük harfle başlasın
const normal = (s) => soruTemizle(s).toLowerCase().replace(/[*`"'.,:;!?()]/g, "").replace(/\s+/g, " ").trim();

export function havuzKur(K) {
  const planGunu = {};
  (K.plan || []).forEach((g, i) => g.dersler.forEach((d) => { planGunu[d] = i + 1; }));
  const gorulen = new Set();
  const yazim = K.sinavYazim || {};   // sınav kâğıdındaki yazım (hocanın kalıbı); yoksa dersteki metin
  const klasik = [];
  const ekle = (kaynak, x, ekstra = {}) => {
    const n = normal(x.soru);
    if (gorulen.has(n)) return;
    gorulen.add(n);
    if (SINAVDAN_CIKAR.has(`${kaynak}:${x.id}`)) return;   // metni "görüldü" sayılır: aynı soru başka kaynaktan da gelmesin
    const puan = sqlZorluk(x.cevap);
    klasik.push({ kaynak, id: x.id, ders: x.ders, soru: yazim[`${kaynak}:${x.id}`] || soruTemizle(x.soru), cevap: x.cevap, sirali: !!x.sirali, ipucu: x.ipucu, puan, seviye: klasikSeviye(sqlOzellik(x.cevap), puan), hoca: kaynak === "sinav", ...ekstra });
  };
  // Önce hocanın soruları (aynı soru alıştırmada da varsa hocanınki kalsın)
  (K.sinav || []).forEach((x) => ekle("sinav", x));
  (K.final || []).forEach((x) => ekle("final", x));
  (K.hatabul || []).forEach((x) => ekle("hatabul", x));
  (K.alistirmalar || []).filter((x) => !SINAVA_UYMAZ.has(x.id) && /^\s*(select|with)\b/i.test(x.cevap)).forEach((x) => ekle("alistirma", x));
  // MŞK: zor sorular içinde puanı en yüksek yarı + hocanın zor/orta-üstü bütün soruları
  const zorlar = klasik.filter((x) => x.seviye === "zor").map((x) => x.puan).sort((a, b) => a - b);
  const mskSinir = zorlar.length ? zorlar[Math.floor(zorlar.length / 2)] : Infinity;
  klasik.forEach((x) => { x.msk = (x.seviye === "zor" && x.puan >= mskSinir) || (x.hoca && x.puan > 4); });

  const test = (K.testler || []).filter((t) => t.ders > 0).map((t) => {   // Ders 00 soruları kursun kullanımıyla ilgili, sınava girmez
    const gun = planGunu[t.ders] || 7;
    const seviye = gun <= 2 ? "kolay" : gun <= 4 ? "orta" : "zor";
    // Listeden gelen soruların bazısında soru cümlesi yok ("**10.** `FROM … ON …`"): kâğıtta neyin sorulduğu belli olsun
    let soru = yazim[`test:${t.id}`] || soruTemizle(t.soru);
    if (!/[?:]/.test(soru)) soru += t.secenekler.some((x) => /^Çalışır/.test(x)) ? " Bu yazım çalışır mı?" : " Hangisi doğru?";
    return { ...t, soru, gun, seviye, msk: gun >= 5 };
  });
  return { klasik, test };
}

// Seviyeye göre aday listesi. Kolay seçince yalnız kolay; MŞK'da msk işaretliler.
export const seviyedekiler = (liste, seviye) => liste.filter((x) => (seviye === "msk" ? x.msk : x.seviye === seviye));
