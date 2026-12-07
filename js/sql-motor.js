// SQL motoru: tarayıcıda SQLite (sql.js) + Oracle taklidi + Oracle'a özel hata denetimi + otomatik kontrol.
// Python karşılığı: video/araclar/hr-veri.py (oracle_uyarla, ora_*) — davranış AYNI tutulmalı.
"use strict";

const AYLAR = ["OCAK", "ŞUBAT", "MART", "NİSAN", "MAYIS", "HAZİRAN", "TEMMUZ", "AĞUSTOS", "EYLÜL", "EKİM", "KASIM", "ARALIK"];
const GUNLER = ["PAZAR", "PAZARTESİ", "SALI", "ÇARŞAMBA", "PERŞEMBE", "CUMA", "CUMARTESİ"];
const iki = (n) => String(n).padStart(2, "0");

function tarihOku(x) {
  if (typeof x !== "string") return null;
  const m = x.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}):(\d{2}))?$/);
  if (!m) return null;
  return { y: +m[1], a: +m[2], g: +m[3], s: +(m[4] || 0), d: +(m[5] || 0), sn: +(m[6] || 0) };
}
const sayiMi = (s) => (/^(?:[1-9]\d*|0)$/.test(s) ? Number(s) : s);

const ORA = {
  SYSDATE() {
    const t = new Date();
    return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())} ${iki(t.getHours())}:${iki(t.getMinutes())}:${iki(t.getSeconds())}`;
  },
  TO_CHAR(x, bicim) {
    if (x === null || x === undefined) return null;
    const t = tarihOku(x);
    if (!t || bicim === null || bicim === undefined) return bicim === undefined ? sayiMi(String(x)) : String(x);
    const gun = new Date(t.y, t.a - 1, t.g).getDay();
    const p = {
      YYYY: String(t.y), YY: iki(t.y % 100), MM: iki(t.a), DD: iki(t.g), HH24: iki(t.s), MI: iki(t.d), SS: iki(t.sn),
      MONTH: AYLAR[t.a - 1], MON: AYLAR[t.a - 1].slice(0, 3), DAY: GUNLER[gun], DY: GUNLER[gun].slice(0, 3),
    };
    return sayiMi(String(bicim).toUpperCase().replace(/YYYY|YY|MM|DD|HH24|MI|SS|MONTH|MON|DAY|DY/g, (k) => p[k]));
  },
  MONTHS_BETWEEN(a, b) {
    const x = tarihOku(a), y = tarihOku(b);
    if (!x || !y) return null;
    const sonGun = (t) => t.g === new Date(t.y, t.a, 0).getDate();
    const ay = (x.y - y.y) * 12 + (x.a - y.a);
    if (x.g === y.g || (sonGun(x) && sonGun(y))) return ay;
    const sn = (t) => t.g * 86400 + t.s * 3600 + t.d * 60 + t.sn;
    return ay + (sn(x) - sn(y)) / (31 * 86400);
  },
  TRUNC(x, d) {
    if (x === null || x === undefined) return null;
    const t = tarihOku(x);
    if (t) return `${t.y}-${iki(t.a)}-${iki(t.g)}`;
    const k = Math.pow(10, d || 0);
    return Math.trunc(Number(x) * k) / k;
  },
  NVL(a, b) {
    return a === null || a === undefined ? b : a;
  },
  // 2026-12-06 denetim: Oracle'da var, motorda yoktu ("no such function"). Tanımlar docs.oracle.com 19c sqlrf MOD/INITCAP/ADD_MONTHS.
  MOD(n2, n1) {   // "Returns n2 if n1 is 0." Negatif sayılarda işaret davranışı belgeden DOĞRULANMADI (HR'de negatif yok)
    if (n2 === null || n1 === null) return null;
    return Number(n1) === 0 ? Number(n2) : Number(n2) % Number(n1);
  },
  INITCAP(s) {   // her kelimenin ilk harfi büyük, diğerleri küçük; harf/rakam dışı karakter kelimeyi ayırır
    if (s === null || s === undefined) return null;
    return String(s).toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (_, on, h) => on + h.toUpperCase());
  },
  ADD_MONTHS(x, n) {   // ayın son günüyse ya da hedef ay kısaysa sonuç hedef ayın son günü
    const t = tarihOku(x);
    if (!t || n === null) return null;
    const toplam = t.y * 12 + (t.a - 1) + Math.trunc(Number(n)), y = Math.floor(toplam / 12), a = (toplam % 12) + 1;
    const ayinSonu = (yy, aa) => new Date(yy, aa, 0).getDate();
    const g = t.g === ayinSonu(t.y, t.a) ? ayinSonu(y, a) : Math.min(t.g, ayinSonu(y, a));
    return `${y}-${iki(a)}-${iki(g)}` + (/ /.test(x) ? ` ${iki(t.s)}:${iki(t.d)}:${iki(t.sn)}` : "");
  },
  ORA_NN(x) {   // || için: Oracle'da NULL ile birleştirme diğer parçayı verir (sqlrf Concatenation Operator)
    return x === null || x === undefined ? "" : x;
  },
};

// ---- metin yardımcıları: tırnak içlerini maskele, parantez derinliğine göre böl ----
function maskele(sql) {
  // 'metin' ve "ad" içlerini aynı uzunlukta boşlukla değiştirir (konumlar korunur)
  return sql.replace(/'(?:[^']|'')*'|"[^"]*"/g, (m) => m[0] + " ".repeat(m.length - 2) + m[m.length - 1]);
}
function ustDuzeyBol(metin, ayirac = ",") {
  const parcalar = [];
  let derin = 0, bas = 0;
  const mask = maskele(metin);
  for (let i = 0; i < mask.length; i++) {
    const c = mask[i];
    if (c === "(") derin++;
    else if (c === ")") derin--;
    else if (c === ayirac && derin === 0) {
      parcalar.push(metin.slice(bas, i));
      bas = i + 1;
    }
  }
  parcalar.push(metin.slice(bas));
  return parcalar.map((p) => p.trim()).filter(Boolean);
}
// Üst düzey cümle parçaları: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY
function cumleler(sql) {
  const mask = maskele(sql);
  const anahtar = /\b(SELECT|FROM|WHERE|GROUP\s+BY|HAVING|ORDER\s+BY)\b/gi;
  const yerler = [];
  let m;
  while ((m = anahtar.exec(mask))) {
    const once = mask.slice(0, m.index);
    const derin = (once.match(/\(/g) || []).length - (once.match(/\)/g) || []).length;
    if (derin === 0) yerler.push({ ad: m[1].toUpperCase().replace(/\s+/, " "), bas: m.index, ic: m.index + m[0].length });
  }
  const sonuc = {};
  yerler.forEach((y, i) => {
    if (!(y.ad in sonuc)) sonuc[y.ad] = sql.slice(y.ic, i + 1 < yerler.length ? yerler[i + 1].bas : sql.length).trim();
  });
  return sonuc;
}

// sql.js'te aynı ad iki kez kaydedilemiyor → argüman sayısına göre ad değiştir: TRUNC(a,b)→TRUNC2, TO_CHAR(a)→TO_CHAR1
function argumanaGoreAdlandir(sql, ad, kural) {
  const mask = maskele(sql);
  const re = new RegExp(`\\b${ad}\\s*\\(`, "gi");
  const degisim = [];
  let m;
  while ((m = re.exec(mask))) {
    let derin = 0, virgul = 0;
    for (let i = m.index + m[0].length - 1; i < mask.length; i++) {
      if (mask[i] === "(") derin++;
      else if (mask[i] === ")") { derin--; if (derin === 0) break; }
      else if (mask[i] === "," && derin === 1) virgul++;
    }
    const yeni = kural(virgul + 1);
    if (yeni) degisim.push({ bas: m.index, uz: ad.length, yeni });
  }
  for (const d of degisim.reverse()) sql = sql.slice(0, d.bas) + d.yeni + sql.slice(d.bas + d.uz);
  return sql;
}

// Oracle iç içe toplama: SELECT MAX(COUNT(*)) FROM … GROUP BY … (SQLite bilmez)
// → SELECT MAX(_ic) FROM (SELECT COUNT(*) AS _ic FROM … GROUP BY …). hr-veri.py _ic_ice_toplama ile AYNI.
function icIceToplama(sql) {
  const desen = /select\s+(max|min|avg|sum)\s*\(\s*(count|sum|avg|max|min)\s*\(/i;
  let m;
  while ((m = desen.exec(sql))) {
    let i = m.index + m[0].length, derin = 1;
    while (derin && i < sql.length) { derin += sql[i] === "(" ? 1 : sql[i] === ")" ? -1 : 0; i++; }
    let j = i;
    while (j < sql.length && /\s/.test(sql[j])) j++;
    if (sql[j] !== ")") return sql;
    let k = j + 1; derin = 0;
    for (; k < sql.length; k++) {
      if (sql[k] === "(") derin++;
      else if (sql[k] === ")") { if (derin === 0) break; derin--; }
    }
    // iç fonksiyonun başı: eşleşmenin sonundaki "(" → geriye boşlukları atla → iç fonksiyon adının uzunluğu kadar geri
    let icBas = m.index + m[0].length - 1;
    while (icBas > 0 && /\s/.test(sql[icBas - 1])) icBas--;
    icBas -= m[2].length;
    const ic = sql.slice(icBas, i);
    let govde = sql.slice(j + 1, k), ad;
    // takma ad dış fonksiyona taşınır (MAX(COUNT(*)) AS en_kalabalik); yoksa Oracle'daki başlık: "MAX(COUNT(*))"
    const ta = govde.match(/^\s*(?:AS\s+)?("[^"]+"|(?!FROM\b)[A-Za-zÇĞİÖŞÜçğıöşü_][\wÇĞİÖŞÜçğıöşü]*)/i);
    if (ta) { ad = ta[1]; govde = govde.slice(ta[0].length); }
    else ad = '"' + sql.slice(m.index + m[0].search(/(max|min|avg|sum)/i), j + 1).replace(/\s+/g, "").toUpperCase() + '"';
    sql = sql.slice(0, m.index) + `SELECT ${m[1]}(_ic) AS ${ad} FROM (SELECT ${ic} AS _ic${govde})` + sql.slice(k);
  }
  return sql;
}

// Oracle'ın  x > ALL (alt sorgu),  x <= ANY (…)  karşılaştırmaları (SQLite bilmez) → tek değerli alt sorgu.
// ALL: > / >= → en büyük, < / <= → en küçük; boş küme → doğru; kümede NULL → bilinmiyor. = ALL: hepsi aynıysa o değer.
// ANY/SOME: > / >= → en küçük, < / <= → en büyük. hr-veri.py _hepsi_herhangi ile AYNI (vize Soru 10).
function hepsiHerhangi(sql) {
  for (;;) {
    const mask = maskele(sql);
    const desen = /(<=|>=|<|>|=)\s*(ALL|ANY|SOME)\s*\(\s*SELECT\b/gi;
    let m, son = null;
    while ((m = desen.exec(mask))) son = m;          // en sondakinden başla (iç içe olanlar önce)
    if (!son) return sql;
    const op = son[1], tur = son[2].toUpperCase();
    const bas = mask.indexOf("(", son.index + son[0].search(/(ALL|ANY|SOME)/i));
    let derin = 0, i = bas;
    for (; i < mask.length; i++) { if (mask[i] === "(") derin++; else if (mask[i] === ")" && --derin === 0) break; }
    const alt = sql.slice(bas + 1, i), altm = mask.slice(bas + 1, i);
    const s = altm.match(/^\s*SELECT\s+/i)[0].length;
    let f = -1; derin = 0;
    for (let j = s; j < altm.length; j++) {
      if (altm[j] === "(") derin++; else if (altm[j] === ")") derin--;
      if (derin === 0 && /^FROM\b/i.test(altm.slice(j)) && !/\w/.test(altm[j - 1])) { f = j; break; }
    }
    if (f < 0) return sql;
    const alt2 = `SELECT ${ifadeAl(alt.slice(s, f))} AS _v ${alt.slice(f)}`;
    let ic;
    if (tur === "ALL") {
      if (op === "=") ic = "CASE WHEN COUNT(_v) < COUNT(*) OR MIN(_v) <> MAX(_v) THEN NULL ELSE MIN(_v) END";
      else {
        const buyuk = op === ">" || op === ">=";
        ic = `CASE WHEN COUNT(*) = 0 THEN ${buyuk ? "-1e308" : "1e308"} WHEN COUNT(_v) < COUNT(*) THEN NULL ELSE ${buyuk ? "MAX" : "MIN"}(_v) END`;
      }
    } else {
      if (op === "=") return sql;
      ic = `${op === ">" || op === ">=" ? "MIN" : "MAX"}(_v)`;
    }
    sql = sql.slice(0, son.index) + `${op} (SELECT ${ic} FROM (${alt2}) _hh)` + sql.slice(i + 1);
  }
}

// Tek değer bekleyen karşılaştırmadaki (=, <, > …) alt sorgular. Oracle, bunlar birden çok satır döndürürse
// ORA-01427 verir; SQLite ilk satırı alıp sessizce devam eder → calistir() ayrıca denetler (hr-veri.py ile AYNI).
function tekSatirAltSorgular(s) {
  const mask = maskele(s), sonuc = [];
  const desen = /(<>|!=|<=|>=|=|<|>)\s*\(\s*SELECT\b/gi;
  let m;
  while ((m = desen.exec(mask))) {
    const bas = mask.indexOf("(", m.index + m[1].length);
    let derin = 0, i = bas;
    for (; i < mask.length; i++) { if (mask[i] === "(") derin++; else if (mask[i] === ")" && --derin === 0) break; }
    sonuc.push(s.slice(bas + 1, i));
  }
  return sonuc;
}

// ---- 2026-12-07 denetim eklemeleri (hr-veri.py'de AYNI: yorum_sil, to_char_sayi, birlestirme_null, satir_siniri) ----
// Yorumları (-- satır sonuna kadar, /* */) boşlukla değiştirir; tırnak içine dokunmaz. Önceden "-- Soru 1" ile başlayan
// sorgu "yalnız SELECT çalışır" hatası veriyordu.
function yorumSil(sql) {
  let out = "", i = 0, q = null;
  while (i < sql.length) {
    const c = sql[i];
    if (q) { out += c; if (c === q) q = null; i++; continue; }
    if (c === "'" || c === '"') { q = c; out += c; i++; continue; }
    if (c === "-" && sql[i + 1] === "-") { while (i < sql.length && sql[i] !== "\n") { out += " "; i++; } continue; }
    if (c === "/" && sql[i + 1] === "*") {
      const son = sql.indexOf("*/", i + 2), bit = son < 0 ? sql.length : son + 2;
      out += sql.slice(i, bit).replace(/[^\n]/g, " "); i = bit; continue;
    }
    out += c; i++;
  }
  return out;
}
// m[i]'deki parantezin eşini bulur (yön +1 ileri, −1 geri); yoksa -1
function parantezEsi(m, i, yon) {
  const ac = yon > 0 ? "(" : ")", kapa = yon > 0 ? ")" : "(";
  let d = 0;
  for (let j = i; j >= 0 && j < m.length; j += yon) {
    if (m[j] === ac) d++;
    else if (m[j] === kapa && --d === 0) return j;
  }
  return -1;
}
// Oracle karakter ile sayıyı karşılaştırırken karakteri sayıya çevirir (docs.oracle.com 19c sqlrf Data Type Comparison
// Rules: "Oracle converts the character data to a numeric value"). TO_CHAR(tarih,'MM') = 6 → Oracle 11 satır, SQLite 0.
// Yalnız TIRNAKSIZ sayıyla karşılaştırılan TO_CHAR(...) sayıya çevrilir ('06' = '6' Oracle'da da metin karşılaştırmasıdır).
function toCharSayi(sql) {
  const m = maskele(sql), ekle = [];
  const desen = /\bTO_CHAR\s*\(/gi;
  let x;
  while ((x = desen.exec(m))) {
    const bas = x.index, son = parantezEsi(m, x.index + x[0].length - 1, 1);
    if (son < 0) continue;
    const sag = /^\s*(=|<>|!=|<=|>=|<|>)\s*-?\d+(\.\d+)?(?![\w.'])/.test(m.slice(son + 1));
    const sol = /(?:^|[^\w.'])-?\d+(\.\d+)?\s*(=|<>|!=|<=|>=|<|>)\s*$/.test(m.slice(0, bas));
    if (sag || sol) ekle.push([bas, "("], [son + 1, "+0)"]);
  }
  return ekle.sort((a, b) => b[0] - a[0]).reduce((s, [p, t]) => s.slice(0, p) + t + s.slice(p), sql);
}
// Oracle'da || NULL'u yok sayar: 'Ali' || NULL = 'Ali' (sqlrf Concatenation Operator); SQLite NULL döndürür.
// || yanındaki sütun / fonksiyon / parantez parçası ORA_NN(...) ile sarılır (NULL → ''). Bilinen fark: bütün parçalar
// NULL ise Oracle NULL verir, burada boş metin çıkar (ekranda ikisi de boş görünür).
const NN_DISI = /^(SELECT|FROM|WHERE|AND|OR|NOT|CASE|WHEN|THEN|ELSE|END|AS|DISTINCT|IN|IS|LIKE|BETWEEN|NULL)$/i;
function birlestirmeNull(sql) {
  const m = maskele(sql), araliklar = new Map();
  const sol = (i) => {
    while (i > 0 && /\s/.test(m[i - 1])) i--;
    const bit = i;
    let k = i;
    if (m[i - 1] === ")") { k = parantezEsi(m, i - 1, -1); if (k < 0) return null; }
    while (k > 0 && /[\w.]/.test(m[k - 1])) k--;
    if (k === bit) return null;
    const t = m.slice(k, bit);
    if (/^\d/.test(t) || NN_DISI.test(t) && m[bit - 1] !== ")") return /^NULL$/i.test(t) ? [k, bit] : null;
    return [k, bit];
  };
  const sag = (i) => {
    while (i < m.length && /\s/.test(m[i])) i++;
    let k = i;
    while (k < m.length && /[\w.]/.test(m[k])) k++;
    const t = m.slice(i, k);
    if (m[k] === "(") { const p = parantezEsi(m, k, 1); return p < 0 ? null : [i, p + 1]; }
    if (k === i || /^\d/.test(t)) return null;
    if (NN_DISI.test(t)) return /^NULL$/i.test(t) ? [i, k] : null;
    return [i, k];
  };
  const desen = /\|\|/g;
  let x;
  while ((x = desen.exec(m))) for (const r of [sol(x.index), sag(x.index + 2)]) if (r) araliklar.set(r.join(","), r);
  const olay = [];
  for (const [a, b] of araliklar.values()) olay.push([a, "ORA_NN(", 0], [b, ")", 1]);
  olay.sort((p, q) => q[0] - p[0] || p[2] - q[2]);
  return olay.reduce((s, [p, t]) => s.slice(0, p) + t + s.slice(p), sql);
}
// FETCH FIRST|NEXT n ROW(S) ONLY → LIMIT n (sqlrf SELECT row_limiting_clause; FIRST ile NEXT aynı). PERCENT / WITH TIES yok.
function satirSiniri(sql) {
  return sql
    .replace(/\bOFFSET\s+(\d+)\s+ROWS?\s+FETCH\s+(?:FIRST|NEXT)\s+(\d+)\s+ROWS?\s+ONLY\b/gi, "LIMIT $2 OFFSET $1")
    .replace(/\bFETCH\s+(?:FIRST|NEXT)\s+(\d+)\s+ROWS?\s+ONLY\b/gi, "LIMIT $1");
}

function oracleUyarla(sql) {
  let s = sql.trim().replace(/;+\s*$/, "");
  s = toCharSayi(s);        // tırnak kaldırma kuralından ÖNCE: '6' metin kalmalı
  s = s.replace(/\bSYSDATE\b(?!\s*\()/gi, "SYSDATE()");
  s = birlestirmeNull(s);
  s = satirSiniri(s);
  // '80', '114' → Oracle sayıya çevirir (başı 0 olanlar hariç: '06' metin kalır)
  s = s.replace(/'([1-9]\d*)'/g, "$1");
  // = ANY / = SOME (alt sorgu) → IN ; <> ALL / != ALL → NOT IN (hr2: hocanın Clerk sorgusu)
  s = s.replace(/=\s*(ANY|SOME)\s*\(/gi, " IN (").replace(/(<>|!=)\s*ALL\s*\(/gi, " NOT IN (");
  s = hepsiHerhangi(s);   // > ALL, <= ALL, > ANY … (vize Soru 10)
  s = icIceToplama(s);
  s = argumanaGoreAdlandir(s, "TRUNC", (n) => (n === 2 ? "TRUNC2" : null));
  s = argumanaGoreAdlandir(s, "TO_CHAR", (n) => (n === 1 ? "TO_CHAR1" : null));
  s = nullSirasi(s);
  return s;
}

// Oracle: NULL sıralamada en büyük değer gibidir → ASC'de NULLS LAST, DESC'de NULLS FIRST varsayılan
// (docs.oracle.com sqlrf SELECT order_by_clause). SQLite tersini yapar → her ORDER BY öğesine açıkça eklenir.
// hr-veri.py _null_sirasi ile AYNI.
function nullSirasi(sql) {
  const m = maskele(sql), yerler = [];
  const desen = /\border\s+by\b/gi;
  let x;
  while ((x = desen.exec(m))) yerler.push(x.index + x[0].length);
  for (const bas of yerler.reverse()) {
    let derin = 0, i = bas;
    const kes = [bas];
    for (; i < m.length; i++) {
      const ch = m[i];
      if (derin === 0 && /\W/.test(m[i - 1]) && /^(LIMIT|OFFSET|FETCH)\b/i.test(m.slice(i, i + 7))) break;   // satır sınırı ORDER BY'a dahil değil
      if (ch === "(") derin++;
      else if (ch === ")") { if (derin === 0) break; derin--; }
      else if (ch === "," && derin === 0) kes.push(i + 1);
    }
    const son = i;
    const yeni = kes.map((a, j) => {
      const ham = sql.slice(a, j + 1 < kes.length ? kes[j + 1] - 1 : son);
      let govde = ham.trimEnd();
      const kuyruk = ham.slice(govde.length);
      if (!/\bnulls\s+(first|last)$/i.test(govde) && govde.trim())
        govde += /\bdesc$/i.test(govde) ? " NULLS FIRST" : " NULLS LAST";
      return govde + kuyruk;
    });
    sql = sql.slice(0, bas) + yeni.join(",") + sql.slice(son);
  }
  return sql;
}

// SELECT parçasından takma adı at: "e.salary * 12 AS yillik" → "e.salary * 12", "d.department_name ad" → "d.department_name"
function ifadeAl(parca) {
  let p = parca.trim().replace(/\s+AS\s+("[^"]*"|[\wçğıöşüÇĞİÖŞÜ]+)\s*$/i, "");
  const m = p.match(/^([\s\S]*[\w)'])\s+("[^"]*"|[A-Za-z_]\w*)$/);
  if (m && !/\b(AND|OR|NOT|IS|IN|LIKE|BETWEEN|DESC|ASC)$/i.test(m[1]) && !/^(AND|OR|NULL)$/i.test(m[2])) p = m[1];
  return p.trim();
}

// ---- Oracle'da HATA veren ama SQLite'ın izin verdiği durumlar ----
const TOPLAMA = /\b(COUNT|SUM|AVG|MAX|MIN)\s*\(/i;
const DATE_KOLON = /\b(?:\w+\.)?(hire_date|start_date|end_date)\b/i;
// HR'de sayı türündeki sütunlar (job_id ve country_id METİN: 'IT_PROG', 'US')
const SAYI_KOLON = "(?:\\w+\\.)?(?:employee_id|department_id|manager_id|location_id|region_id|salary|min_salary|max_salary|commission_pct)";

function oracleDenetle(sql, sema) {
  const hatalar = [], ipuclari = [];
  const mask = maskele(sql);
  const c = cumleler(sql);
  // 0) parantez dengesi (2026-12-06): ALL/ANY dönüşümü eksik kapanan parantezi yutup sorguyu çalıştırıyordu; Oracle ORA-00907 verir
  //    (docs.oracle.com/en/error-help/db/ora-00907). Fazla kapanan parantez için Oracle kodu doğrulanmadı → kodsuz mesaj.
  const acik = (mask.match(/\(/g) || []).length, kapali = (mask.match(/\)/g) || []).length;
  if (acik > kapali) return { hatalar: ["ORA-00907: missing right parenthesis. Açılan bir parantez kapanmamış. Her ( için bir ) olmalı."], ipuclari };
  if (kapali > acik) return { hatalar: ["Sözdizimi hatası: fazladan kapanan parantez var. Her ) için önce bir ( olmalı."], ipuclari };
  // 1) tablo lakabında AS
  if (/\b(FROM|JOIN)\s+\w+\s+AS\s+\w+/i.test(mask) || (c.FROM && /,\s*\w+\s+AS\s+\w+/i.test(maskele(c.FROM))))
    hatalar.push("ORA-00933: SQL command not properly ended. Oracle'da tablo lakabında AS kullanılmaz (FROM employees e).");
  // 1b) virgülden sonra ON (SQLite izin veriyor, Oracle vermiyor — notlarındaki gerçek hata)
  if (c.FROM && ustDuzeyBol(c.FROM).slice(1).some((p) => /\bON\b/i.test(maskele(p)) && !/\bJOIN\b/i.test(maskele(p))))
    hatalar.push("ORA-00933: SQL command not properly ended. Virgüllü yazımda ON olmaz (virgüllü yazımda şart WHERE'e, JOIN'de ON'a yazılır).");
  // 2) değer çift tırnakta
  if (/(=|<>|!=|\bLIKE|\bIN\s*\()\s*"/i.test(sql))
    hatalar.push("ORA-00904: invalid identifier. Çift tırnak bir AD içindir; metin değeri tek tırnakla yazılır ('Sales').");
  // 3) tarih ↔ sayı karşılaştırması
  if (new RegExp(DATE_KOLON.source + "\\s*(=|<>|!=|<=|>=|<|>)\\s*\\d", "i").test(mask))
    hatalar.push("ORA-00932: inconsistent datatypes. Tarih doğrudan sayıyla karşılaştırılamaz. Önce yılı çıkar: TO_CHAR(e.hire_date,'YYYY').");
  // 4) takma ad WHERE / GROUP BY / HAVING içinde
  if (c.SELECT) {
    const kolonlar = new Set(Object.values(sema).flatMap((t) => t.kolonlar.map((k) => k.toLowerCase())));
    const adlar = [];
    for (const parca of ustDuzeyBol(c.SELECT)) {
      const ifade = ifadeAl(parca);
      const ad = parca.trim().slice(ifade.length).replace(/^\s*AS\s+/i, "").replace(/"/g, "").trim();
      if (ad && /^[\wçğıöşüÇĞİÖŞÜ]+$/.test(ad) && !kolonlar.has(ad.toLowerCase())) adlar.push(ad);
    }
    for (const yer of ["WHERE", "GROUP BY", "HAVING"]) {
      if (!c[yer]) continue;
      const m2 = maskele(c[yer]);
      const bulunan = adlar.find((a) => new RegExp(`(^|[^.\\w])${a}\\b`, "i").test(m2));
      if (bulunan) hatalar.push(`ORA-00904: "${bulunan.toUpperCase()}": invalid identifier. Takma ad ${yer}'de kullanılamaz (${yer}, SELECT'ten önce çalışır). Hesabın kendisini yaz.`);
    }
  }
  // 5) GROUP BY altın kuralı
  if (c.SELECT && (c["GROUP BY"] || TOPLAMA.test(maskele(c.SELECT)))) {
    const norm = (x) => x.replace(/\s+/g, "").toLowerCase();
    const gruplar = c["GROUP BY"] ? ustDuzeyBol(c["GROUP BY"]).map(norm) : [];
    const gruplarKisa = gruplar.map((g) => g.replace(/^\w+\./, ""));
    for (let parca of ustDuzeyBol(c.SELECT)) {
      if (TOPLAMA.test(maskele(parca)) || parca === "*") continue;
      parca = ifadeAl(parca);
      if (/^('.*'|\d+(\.\d+)?)$/.test(parca.trim())) continue;
      const n = norm(parca);
      if (!gruplar.includes(n) && !gruplarKisa.includes(n.replace(/^\w+\./, ""))) {
        hatalar.push(c["GROUP BY"]
          ? `ORA-00979: not a GROUP BY expression. "${parca.trim()}" SELECT'te var ama GROUP BY'da yok (altın kural).`
          : `ORA-00937: not a single-group group function. "${parca.trim()}" toplama fonksiyonuyla birlikte yazıldı; GROUP BY gerekir.`);
        break;
      }
    }
  }
  // 6) iç içe toplama (MAX(COUNT(*))): GROUP BY şart, yanına başka sütun yazılamaz
  if (c.SELECT && /\b(COUNT|SUM|AVG|MAX|MIN)\s*\(\s*(COUNT|SUM|AVG|MAX|MIN)\s*\(/i.test(maskele(c.SELECT))) {
    if (!c["GROUP BY"])
      hatalar.push("ORA-00978: nested group function without GROUP BY. MAX(COUNT(*)) gibi iç içe toplama için GROUP BY şart: önce gruplar sayılır, sonra en büyüğü alınır.");
    else if (ustDuzeyBol(c.SELECT).some((p) => !TOPLAMA.test(maskele(p))))
      hatalar.push("ORA-00937: not a single-group group function. MAX(COUNT(*)) tek bir değer üretir; yanına sütun yazılamaz. Sütunu dış sorguda al: HAVING COUNT(*) = (SELECT MAX(COUNT(*)) …).");
  }
  // ipuçları (Oracle da aynı sonucu verir ama muhtemelen istediğin bu değil)
  if (/(=|<>|!=)\s*NULL\b/i.test(mask)) ipuclari.push("= NULL hiçbir satır getirmez (Oracle'da da). NULL için IS NULL / IS NOT NULL yaz.");
  // Yalnız SAYI sütunu tırnaklı sayıyla karşılaştırılınca (2026-12-06 denetim: TO_CHAR(...,'YYYY')='2005' metin=metin
  // karşılaştırmasıdır ve hocanın kalıbıdır; eski /'[1-9]\d*'/ deseni ona da "tırnaksız yaz" diyordu).
  if (new RegExp(`\\b${SAYI_KOLON}\\s*(=|<>|!=|<=|>=|<|>)\\s*'\\d+(\\.\\d+)?'`, "i").test(sql)) ipuclari.push("Tırnaklı sayı Oracle'da çalışır ama doğrusu tırnaksız: department_id = 80.");
  if (/\|\|\s*''\s*\|\|/.test(sql)) ipuclari.push("'' (bitişik tırnak) boşluk eklemez → StevenKing. Boşluk için ' ' yaz.");
  return { hatalar, ipuclari };
}

function hataCevir(mesaj) {
  let m;
  if ((m = mesaj.match(/no such column: (\S+)/))) return `ORA-00904: "${m[1].toUpperCase()}": invalid identifier. Böyle bir sütun yok. Yazımı ve lakabı kontrol et.`;
  if ((m = mesaj.match(/no such table: (\S+)/))) return `ORA-00942: table or view does not exist. "${m[1]}" diye tablo yok. HR tabloları: employees, departments, jobs, locations, countries, regions, job_history.`;
  if ((m = mesaj.match(/ambiguous column name: (\S+)/))) return `ORA-00918: column ambiguously defined. "${m[1]}" iki tabloda da var; önüne lakap yaz (e.${m[1].replace(/^\w+\./, "")}).`;
  if (/misuse of aggregate/.test(mesaj)) return "ORA-00934: group function is not allowed here. COUNT/AVG gibi fonksiyonlar WHERE'de kullanılamaz; HAVING kullan.";
  if ((m = mesaj.match(/near "([^"]*)": syntax error/))) {
    if (/^ON$/i.test(m[1])) return "ORA-00933: SQL command not properly ended. Virgüllü yazımda ON olmaz (virgüllü yazımda şart WHERE'e, JOIN'de ON'a yazılır).";
    return `ORA-00933/00923: sözdizimi hatası. "${m[1]}" yakınında. Virgülleri, anahtar kelimelerin sırasını ve tırnakları kontrol et.`;
  }
  if (/incomplete input/.test(mesaj)) return "Sorgu yarım kalmış: eksik parantez, tırnak ya da kelime var.";
  if (/wrong number of arguments/.test(mesaj)) return "Fonksiyona yanlış sayıda değer verildi. Ör. ROUND(sayı, 2), TO_CHAR(tarih, 'YYYY').";
  return mesaj;
}

class SqlMotoru {
  constructor(SQL, hr) {
    this.sema = hr;
    const db = new SQL.Database();
    db.run("PRAGMA case_sensitive_like = ON");
    db.create_function("SYSDATE", () => ORA.SYSDATE());
    db.create_function("TO_CHAR", (x, b) => ORA.TO_CHAR(x, b));
    db.create_function("TO_CHAR1", (x) => ORA.TO_CHAR(x));
    db.create_function("MONTHS_BETWEEN", (a, b) => ORA.MONTHS_BETWEEN(a, b));
    db.create_function("TRUNC", (x) => ORA.TRUNC(x, 0));
    db.create_function("TRUNC2", (x, d) => ORA.TRUNC(x, d));
    db.create_function("NVL", (a, b) => ORA.NVL(a, b));
    db.create_function("MOD", (a, b) => ORA.MOD(a, b));
    db.create_function("INITCAP", (s) => ORA.INITCAP(s));
    db.create_function("ADD_MONTHS", (x, n) => ORA.ADD_MONTHS(x, n));
    db.create_function("ORA_NN", (x) => ORA.ORA_NN(x));
    for (const [ad, t] of Object.entries(hr)) {
      // Oracle HR'de countries index-organized: SELECT * ülke koduna göre sıralı gelir
      const iot = ad === "countries" ? ", PRIMARY KEY (country_id)) WITHOUT ROWID" : ")";
      db.run(`CREATE TABLE ${ad} (${t.kolonlar.map((k, i) => `${k} ${t.tipler[i]}`).join(", ")}${iot}`);
      const st = db.prepare(`INSERT INTO ${ad} VALUES (${t.kolonlar.map(() => "?").join(", ")})`);
      for (const s of t.satirlar) st.run(s);
      st.free();
    }
    db.run("CREATE TABLE dual (dummy TEXT); INSERT INTO dual VALUES ('X')");
    this.db = db;
  }

  // Tek sorgu çalıştır → {kolonlar, satirlar, hata, ipuclari}
  calistir(sql) {
    let ham = yorumSil(String(sql)).trim().replace(/;+\s*$/, "").trim();
    if (!ham) return { hata: "Önce bir sorgu yaz." };
    // Birden çok sorgu: önceden yalnız ilki SESSİZCE çalışıyordu → ilki çalışır, ipucu söylenir
    const nv = maskele(ham).indexOf(";");
    const cokluIpucu = nv >= 0 ? "Birden çok sorgu yazdın; yalnız ilki çalıştı. Her seferinde tek sorgu çalıştır." : null;
    if (nv >= 0) ham = ham.slice(0, nv).trim();
    const desc = ham.match(/^DESC(?:RIBE)?\s+(\w+)$/i);
    if (desc) {
      const t = this.sema[desc[1].toLowerCase()];
      if (!t) return { hata: `ORA-04043: object ${desc[1].toUpperCase()} does not exist` };
      const ad = { TEXT: "VARCHAR2", NUMERIC: "NUMBER", REAL: "NUMBER" };
      return {
        kolonlar: ["Name", "Type"],
        satirlar: t.kolonlar.map((k, i) => [k.toUpperCase(), /date/.test(k) ? "DATE" : ad[t.tipler[i]]]),
        ipuclari: [],
      };
    }
    if (!/^\s*(SELECT|WITH)\b/i.test(ham)) return { hata: "Bu alıştırma ortamında yalnız SELECT (ve DESC) sorguları çalışır." };
    const den = oracleDenetle(ham, this.sema);
    if (cokluIpucu) den.ipuclari.unshift(cokluIpucu);
    if (den.hatalar.length) return { hata: den.hatalar[0], ipuclari: den.ipuclari };
    try {
      const uyarlanmis = oracleUyarla(ham);
      for (const alt of tekSatirAltSorgular(uyarlanmis)) {
        let n = 0;
        try { const ar = this.db.exec(alt); n = ar.length ? ar[0].values.length : 0; } catch { continue; } // ilişkili alt sorgu: tek başına çalışmaz
        if (n > 1) return { hata: `ORA-01427: single-row subquery returns more than one row. Alt sorgu ${n} satır döndürdü ama =, <, > tek değer bekler. Birden çok değer için IN (ya da = ANY) kullan.`, ipuclari: den.ipuclari };
      }
      const r = this.db.exec(uyarlanmis);
      const adlar = (sutunlar) => sutunlar.map((k) => {
        const geri = k.replace(/SYSDATE\(\)/gi, "SYSDATE").replace(/TO_CHAR1/gi, "TO_CHAR").replace(/TRUNC2/gi, "TRUNC");
        // Oracle: tırnaksız adlar BÜYÜK harf; çift tırnaklı takma ad olduğu gibi
        return new RegExp(`"${geri.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(ham) ? geri : geri.toUpperCase();
      });
      // Boş sonuçta exec sütun döndürmez; sütunlar hazırlanmış sorgudan alınır (2026-12-06 denetim: sütunsuz boş sonuç,
      // 0 satır beklenen soruda her boş sorguyu "doğru" yapıyordu)
      if (!r.length) { const st = this.db.prepare(uyarlanmis); const k = st.getColumnNames(); st.free(); return { kolonlar: adlar(k), satirlar: [], ipuclari: den.ipuclari }; }
      const kolonlar = adlar(r[0].columns);
      const ipuclari = [...den.ipuclari];
      const tabloSay = (cumleler(ham).FROM || "").split(/,|\bJOIN\b/i).length;
      if (tabloSay > 1 && r[0].values.length >= 1000)
        ipuclari.push(`${r[0].values.length} satır geldi: eşleşme şartı eksik olabilir (Kartezyen çarpım). N tablo → N − 1 şart.`);
      return { kolonlar, satirlar: r[0].values, ipuclari };
    } catch (e) {
      return { hata: hataCevir(String(e.message || e)), ipuclari: den.ipuclari };
    }
  }

  // Kullanıcının sonucu referansla aynı mı? Sütun adları ve sütun sırası önemsiz; değerler aynı olmalı.
  karsilastir(kul, ref, sirali) {
    if (kul.hata) return { dogru: false, mesaj: "Sorgu hata verdi." };
    // Beklenen sonuç boşsa "boş geldi" bir şey kanıtlamaz: = NULL her zaman boş döner
    if (!ref.satirlar.length && !kul.satirlar.length && (kul.ipuclari || []).some((x) => x.startsWith("= NULL")))
      return { dogru: false, mesaj: "Sonuç boş, ama sebebi = NULL: = NULL hiçbir zaman satır getirmez. NULL için IS NULL yaz." };
    const nd = (v) => (v === null ? "∅" : typeof v === "number" ? String(Math.round(v * 100) / 100) : String(v).trim());
    if (kul.satirlar.length !== ref.satirlar.length)
      return { dogru: false, mesaj: `Satır sayısı farklı: senin sonucun ${kul.satirlar.length}, beklenen ${ref.satirlar.length}. Şartlarını (WHERE / eşleşme) kontrol et.` };
    if (kul.kolonlar.length !== ref.kolonlar.length)
      return { dogru: false, mesaj: `Sütun sayısı farklı: sen ${kul.kolonlar.length}, beklenen ${ref.kolonlar.length}. Soruda istenen bilgileri tekrar oku.` };
    const imza = (sonuc, j) => sonuc.satirlar.map((s) => nd(s[j])).sort().join("\u0001");
    const kulImza = kul.kolonlar.map((_, j) => imza(kul, j));
    const eslesme = [];
    const kullanildi = new Set();
    for (let j = 0; j < ref.kolonlar.length; j++) {
      const ri = imza(ref, j);
      const k = kulImza.findIndex((x, i) => x === ri && !kullanildi.has(i));
      if (k < 0) return { dogru: false, mesaj: `"${ref.kolonlar[j]}" sütunundaki değerler sende yok ya da farklı. Doğru sütunu/hesabı seçtin mi?` };
      kullanildi.add(k);
      eslesme.push(k);
    }
    const satirImza = (s, sira) => sira.map((j) => nd(s[j])).join("\u0001");
    const refSatir = ref.satirlar.map((s) => satirImza(s, ref.kolonlar.map((_, j) => j)));
    const kulSatir = kul.satirlar.map((s) => satirImza(s, eslesme));
    if ([...refSatir].sort().join("\n") !== [...kulSatir].sort().join("\n"))
      return { dogru: false, mesaj: "Değerler satır satır eşleşmiyor (doğru sütunlar ama yanlış satırlar). Eşleşme şartını kontrol et." };
    if (sirali) {
      // sıralama anahtarı: referansta sıralı duran sütun(lar)
      for (let j = 0; j < ref.kolonlar.length; j++) {
        const rv = ref.satirlar.map((s) => nd(s[j]));
        const kv = kul.satirlar.map((s) => nd(s[eslesme[j]]));
        const sayi = ref.satirlar.every((s) => typeof s[j] === "number" || s[j] === null);
        const kiyas = (a, b) => (sayi ? Number(a) - Number(b) : a < b ? -1 : a > b ? 1 : 0);
        const artan = rv.every((v, i) => i === 0 || kiyas(rv[i - 1], v) <= 0);
        const azalan = rv.every((v, i) => i === 0 || kiyas(rv[i - 1], v) >= 0);
        if ((artan || azalan) && new Set(rv).size > 1) {
          if (rv.join("\u0001") !== kv.join("\u0001"))
            return { dogru: false, mesaj: `Satırlar doğru ama sıra yanlış: "${ref.kolonlar[j]}" sütununa göre ${artan ? "ASC (artan)" : "DESC (azalan)"} sırala.` };
          break;
        }
      }
    }
    return { dogru: true, mesaj: "Doğru. Sonuç beklenenle birebir aynı." };
  }
}

async function sqlMotoruHazirla(hr) {
  const ikili = Uint8Array.from(atob(window.SQL_WASM_B64), (c) => c.charCodeAt(0));
  const SQL = await initSqlJs({ wasmBinary: ikili });
  return new SqlMotoru(SQL, hr);
}

window.SqlAraci = { sqlMotoruHazirla, oracleUyarla, oracleDenetle, ORA };
