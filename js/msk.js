// MŞK modu puanlaması: sonuç doğru olsa bile örnek cevaptan (hocanın kalıbından) her farkta puan kırar.
// Saf modül: motor sonuçlarını (kolonlar/satirlar) ve HR şemasının sütun adlarını alır, DOM kullanmaz.
// Kurallar ekranda da listelenir (sinav.js → MSK_KURALLAR); burada değişen kural orada da değişmeli.

export const MSK_KURALLAR = [
  ["Sonuç yanlışsa, sorgu hata veriyorsa ya da boşsa", "0 puan"],
  ["Sütunlar sorudaki sırada değil", "−%15"],
  ["Soruda ya da örnek cevapta takma ad (başlık) var, seninki farklı", "−%10 her biri, en çok −%20"],
  ["Soruda \"JOIN ile\" / \"WHERE ile\" / \"alt sorgu ile\" yazıyor, sen başka yolla çözdün", "−%25"],
  ["Soru yolu söylemiyor ama örnek cevap JOIN'li, sen virgüllü yazdın (ya da tersi)", "−%10"],
  ["Birden çok tablo var, sütunun önünde tablo lakabı yok (e.salary yerine salary)", "−%10"],
  ["Birden çok tablo var, tabloya lakap vermedin (employees e gibi)", "−%5"],
  ["Gerekmeyen tablo bağladın", "−%10"],
  ["İstenmeyen ORDER BY ya da DISTINCT", "−%5 her biri"],
  ["Testte yanlış cevap", "o sorunun puanının dörtte biri eksi (boş 0)"],
];

const ANAHTAR = new Set(("select from where join inner left right full outer cross on and or not in is null like between group by having order asc desc as distinct "
  + "case when then else end exists any all union minus intersect nulls first last").split(" "));
const TABLOLAR = ["employees", "departments", "jobs", "locations", "countries", "regions", "job_history"];

const tirnaksiz = (sql) => String(sql || "").replace(/--[^\n]*/g, " ").replace(/'(?:[^']|'')*'/g, "''");
// En dıştaki SELECT listesini ve FROM'dan sonrasını ayır (parantez derinliğine bakarak)
function bolumler(sql) {
  const s = tirnaksiz(sql);
  let d = 0, secBas = -1, fromBas = -1;
  const k = s.toLowerCase();
  for (let i = 0; i < k.length; i++) {
    const c = k[i];
    if (c === "(") d++; else if (c === ")") d--;
    else if (d === 0 && secBas < 0 && k.startsWith("select", i) && !/\w/.test(k[i - 1] || "") && !/\w/.test(k[i + 6] || "")) secBas = i + 6;
    else if (d === 0 && secBas >= 0 && k.startsWith("from", i) && !/\w/.test(k[i - 1] || "") && !/\w/.test(k[i + 4] || "")) { fromBas = i; break; }
  }
  if (secBas < 0 || fromBas < 0) return { secim: [], kalan: s, tam: s };
  const liste = s.slice(secBas, fromBas).replace(/^\s*distinct\b/i, "");
  const parca = []; let p = "", dd = 0;
  for (const c of liste) { if (c === "(") dd++; if (c === ")") dd--; if (c === "," && dd === 0) { parca.push(p.trim()); p = ""; } else p += c; }
  if (p.trim()) parca.push(p.trim());
  return { secim: parca, kalan: s.slice(fromBas), tam: s };
}
// "salary*12 AS yillik", 'count(*) "Sayı"', "e.salary maas" → takma ad; yoksa null
function takmaAd(oge) {
  const m = oge.match(/\bas\s+("[^"]+"|[\p{L}_][\p{L}\p{N}_]*)\s*$/iu) || oge.match(/[\s)]("[^"]+")\s*$/u)
    || oge.match(/^[\s\S]*?[\w)\]]\s+([\p{L}_][\p{L}\p{N}_]*)\s*$/u);
  if (!m) return null;
  const ad = m[1];
  if (!ad.startsWith('"') && ANAHTAR.has(ad.toLowerCase())) return null;
  return ad;
}
const basSade = (b) => String(b).replace(/\s+/g, "").toUpperCase();
// FROM kısmındaki tablolar ve lakapları (alt sorgulardakiler hariç)
function tablolar(kalan) {
  let d = 0, ust = "";
  for (const c of kalan) { if (c === "(") d++; if (d === 0) ust += c; if (c === ")") d--; }
  const out = [];
  const re = new RegExp(`\\b(${TABLOLAR.join("|")})\\b(?!\\s*\\.)\\s*([\\p{L}_][\\p{L}\\p{N}_]*)?`, "giu");
  let m;
  while ((m = re.exec(ust))) out.push({ ad: m[1].toLowerCase(), lakap: m[2] && !ANAHTAR.has(m[2].toLowerCase()) ? m[2] : null });
  return { liste: out, join: /\bjoin\b/i.test(ust), virgul: /\bfrom\s+\w+(\s+\w+)?\s*,/i.test(ust) };
}

const nd = (v) => (v === null ? "∅" : typeof v === "number" ? String(Math.round(v * 100) / 100) : String(v).trim());
const sutunImza = (r, j) => r.satirlar.map((s) => nd(s[j])).sort().join("\u0001");

// Bir klasik sorunun MŞK puanı. kul/ref = motor.calistir sonuçları, k = motor.karsilastir sonucu.
// Dönüş: { oran (0–1), kesinti: [{ oran, neden }] }
export function mskKlasik({ soru, yazi, cevap, kul, ref, k, sutunlar }) {
  if (!String(yazi || "").trim()) return { oran: 0, kesinti: [{ oran: 1, neden: "Boş bırakıldı." }] };
  if (kul.hata || !k.dogru) return { oran: 0, kesinti: [{ oran: 1, neden: kul.hata ? "Sorgu hata veriyor." : k.mesaj }] };
  const kes = [];
  const ekle = (oran, neden) => kes.push({ oran, neden });
  // 1) Sütun sırası
  const sirasiAyni = ref.kolonlar.every((_, j) => sutunImza(ref, j) === sutunImza(kul, j));
  if (!sirasiAyni) ekle(0.15, "Sütunlar istenen sırada değil.");
  // 2) Takma adlar: örnek cevapta takma ad verilmiş sütunlarda başlık aynı olmalı
  const R = bolumler(cevap), U = bolumler(yazi);
  if (sirasiAyni) {
    const farkli = [];
    R.secim.forEach((oge, j) => {
      if (!takmaAd(oge) || j >= kul.kolonlar.length) return;
      if (basSade(ref.kolonlar[j]) !== basSade(kul.kolonlar[j])) farkli.push(`${kul.kolonlar[j]} yerine ${ref.kolonlar[j]}`);
    });
    if (farkli.length) ekle(Math.min(0.2, 0.1 * farkli.length), `Sütun başlığı istenen gibi değil: ${farkli.join(", ")}.`);
  }
  // 3) Yol: soruda söylenen yöntem
  const s = String(soru).toLocaleLowerCase("tr");
  const TU = tablolar(U.kalan), TR = tablolar(R.kalan);
  const altSorgu = (x) => (tirnaksiz(x).match(/\bselect\b/gi) || []).length > 1;
  if (/join\s+ile/.test(s) && !TU.join) ekle(0.25, "Soruda JOIN ile istendi, JOIN kullanmadın.");
  else if (/(where\s+ile|virgül)/.test(s) && TU.join) ekle(0.25, "Soruda WHERE ile (virgüllü yazım) istendi, sen JOIN yazdın.");
  else if (/alt\s*sorgu/.test(s) && !altSorgu(yazi)) ekle(0.25, "Soruda alt sorgu istendi, alt sorgu yok.");
  else if (TR.liste.length > 1 && TU.liste.length > 1 && TR.join !== TU.join) ekle(0.1, TR.join ? "Örnek cevap JOIN'li, sen virgüllü yazdın." : "Örnek cevap virgüllü, sen JOIN yazdın.");
  // 4) Lakaplar (birden çok tablo varken)
  if (TU.liste.length > 1) {
    const kolonAdlari = new Set(sutunlar.map((x) => x.toLowerCase()));
    const ciplak = U.secim.some((oge) => {
      const ic = oge.replace(/"[^"]*"/g, " ").replace(/\bas\s+[\p{L}_][\p{L}\p{N}_]*\s*$/iu, " ");
      return [...ic.matchAll(/(^|[^.\w])([a-z_][a-z0-9_]*)\b(?!\s*\()/gi)].some((m) => kolonAdlari.has(m[2].toLowerCase()));
    });
    if (ciplak) ekle(0.1, "Sütunun önüne tablo lakabını yazmadın (e.salary gibi).");
    if (TU.liste.some((t) => !t.lakap)) ekle(0.05, "Tabloya lakap vermedin (employees e gibi).");
  }
  // 5) Fazlalıklar
  if (TU.liste.length > TR.liste.length) ekle(0.1, "Gerekmeyen tablo bağladın.");
  if (/\border\s+by\b/i.test(tirnaksiz(yazi)) && !/\border\s+by\b/i.test(tirnaksiz(cevap))) ekle(0.05, "Sıralama istenmedi, ORDER BY fazladan.");
  if (/\bdistinct\b/i.test(tirnaksiz(yazi)) && !/\bdistinct\b/i.test(tirnaksiz(cevap))) ekle(0.05, "DISTINCT istenmedi.");
  const toplam = Math.min(0.7, kes.reduce((t, x) => t + x.oran, 0));   // doğru sonuç en az %30 alır
  return { oran: Math.round((1 - toplam) * 100) / 100, kesinti: kes };
}

// MŞK'nın yorumları: aynı durum için birkaç cümle, sırayla dönsün (rastgele değil, yazdırınca aynı kalsın)
const YORUM = {
  tam: ["Hımm. Bu sefer kıracak bir yer bulamadım. Bir dahakine bulurum.", "Doğru. Böyle yazacaksın, başka türlü değil.", "Tamam. Sınavda da böyle yaz."],
  kesik: ["Sonuç doğru ama ben yazdığına bakarım, niyetine değil.", "Derste nasıl gösterdim? Öyle yazacaksın.", "Az kalsın tam alıyordun. Az kalsın."],
  sifir: ["Kâğıtta ne yazıyorsa onu okurum. Bu yanlış.", "Bu sorguyu çalıştırsan ne çıkardı, düşündün mü?", "Sıfır. Dersi tekrar izle."],
  bos: ["Boş kâğıda puan vermem.", "Hiç denemedin mi? En azından SELECT yazardın."],
  testDogru: ["Doğru.", "Bunu bilmen gerekiyordu zaten."],
  testYanlis: ["Yanlış. Üstüne bir de eksi aldın.", "Tahminle işaretleme demiştim. Eksi."],
};
export const mskYorum = (tur, i) => { const l = YORUM[tur]; return l[i % l.length]; };
export const mskGenel = (puan) => (puan >= 90 ? "Fena değil. Ama sevinme, finalde bir şey bulurum."
  : puan >= 70 ? "Geçer. Ama ben bu kadar kırdıysam sınavda da kırarım."
  : puan >= 50 ? "Bu kâğıtla finale girersen bütünlemede görüşürüz."
  : "Bu kâğıdı görünce çayım soğudu. Baştan çalış.");
