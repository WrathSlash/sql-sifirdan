// Tekrar (yanlış defteri): yanlış yaptığın sorular ve bilemediğin kartlar 1 → 3 → 7 → 14 → 30 gün aralıkla geri gelir.
// Altta "Zorlandığın yerler": videoda en çok geri sardığın cümleler (yalnız bu tarayıcıdaki kayıt).
import { Y, K, $, durum, kacis, iki, sureYaz, vadesiGelen, defterOge, tekrarCevabi, zaman } from "../ortak.js";
import { ogeKart } from "./ek.js";

const TUR_AD = { test: "Mini test", sinav: "Sınav sorusu", final: "Final sorusu", hatabul: "Hatayı bul", parsons: "Satır sıralama", kart: "Konu kartı", alistirma: "Alıştırma" };

export function tekrarSayfasi(main) {
  const tumu = Object.keys(durum.defter);
  let liste = vadesiGelen(), sira = 0, hepsi = false;
  const ciz = () => {
    const bekleyen = Object.entries(durum.defter).filter(([, o]) => o.sonraki > Date.now()).sort((a, b) => a[1].sonraki - b[1].sonraki);
    main.innerHTML = `
      <h1>Tekrar</h1>
      <p class="soluk">Yanlış yaptığın, cevabına baktığın sorular ve bilemediğin kartlar buraya düşer, <b>1, 3, 7, 14, 30</b> gün arayla geri gelir.
        Doğru çözdükçe aralık uzar; üst üste 5 kez doğru çözünce defterden çıkar.</p>
      <div class="sayi-kutu" style="margin:14px 0">
        <div><b>${vadesiGelen().length}</b><span>bugün tekrar edilecek</span></div>
        <div><b>${Object.keys(durum.defter).length}</b><span>defterdeki toplam</span></div>
      </div>
      <div id="tekrar-kart"></div>
      ${bekleyen.length ? `<h3 style="margin-top:24px">Sırası gelmeyenler</h3><p class="soluk">${bekleyen.slice(0, 12).map(([k, o]) => { const { tur, o: x } = defterOge(k); return x ? `${TUR_AD[tur] || ""}${x.ders !== undefined ? ` (Ders ${iki(x.ders)})` : ""}: ${new Date(o.sonraki).toLocaleDateString("tr-TR")}` : ""; }).filter(Boolean).join("; ")}${bekleyen.length > 12 ? " …" : ""}</p>
        ${!hepsi ? `<button class="kucuk" id="hepsini-calis">Beklemeden hepsini şimdi çalış</button>` : ""}` : ""}
      <section id="zor-yerler" style="margin-top:34px" aria-labelledby="zor-baslik"></section>`;
    $("#hepsini-calis") && ($("#hepsini-calis").onclick = () => { hepsi = true; liste = Object.keys(durum.defter); sira = 0; ciz(); });
    zorYerler($("#zor-yerler"));
    const kap = $("#tekrar-kart");
    if (sira >= liste.length) {
      kap.innerHTML = `<div class="kart">${tumu.length ? "Bugünlük bu kadar. Sıradaki tekrarlar zamanı gelince burada olacak." : "Defterin boş. Alıştırma ve testlerde yanlış yaptığın sorular buraya gelir."}
        <div class="dugmeler"><a class="dugme ana" href="${Y}/alistirma?tur=kart">Konu kartlarına bak</a><a class="dugme" href="${Y}/alistirma">Yeni alıştırma çöz</a></div></div>`;
      return;
    }
    const k = liste[sira], { tur, o } = defterOge(k);
    if (!o) { delete durum.defter[k]; sira++; ciz(); return; }
    const div = document.createElement("div"); if (tur !== "kart") div.className = "kart"; kap.replaceChildren(div);
    const sayac = `Tekrar ${sira + 1}/${liste.length}, ${TUR_AD[tur] || "Alıştırma"}`;
    let cevaplandi = false;
    const yanlisOnce = durum.defter[k]?.yanlis;   // kart kendi deftereEkle'siyle de sayabiliyor; tekrar başına tek yanlış
    const sonuc = (dogru) => {
      if (cevaplandi) return; cevaplandi = true;
      if (durum.defter[k] && yanlisOnce !== undefined) durum.defter[k].yanlis = yanlisOnce;
      tekrarCevabi(k, dogru);
      const d = document.createElement("div"); d.className = "dugmeler";
      d.innerHTML = `<button class="ana">Sıradaki</button><span class="soluk">${dogru ? "Aralık uzadı." : "Yarın tekrar gelecek."}</span>`;
      d.firstChild.onclick = () => { sira++; ciz(); };
      div.appendChild(d); d.firstChild.focus();
    };
    ogeKart(div, tur, o, sayac, { sonuc });
  };
  ciz();
  return null;
}

// Geri sarma kaydından en çok tekrar izlenen 8 cümle
async function zorYerler(kap) {
  const kayit = Object.entries(durum.geriSar || {}).flatMap(([id, g]) => Object.entries(g).map(([i, n]) => ({ id, i: +i, n })));
  if (!kayit.length) { kap.innerHTML = `<h2 id="zor-baslik">Zorlandığın yerler</h2><p class="soluk">Videoda geri sardığın cümleler burada toplanır. Henüz kayıt yok.</p>`; return; }
  const Z = await zaman();
  const enCok = kayit.sort((a, b) => b.n - a.n).slice(0, 8).map((x) => {
    const d = K.dersler.find((y) => y.id === x.id); if (!d) return null;
    const c = Z[`ders${iki(d.no)}`]?.cumleler?.[x.i]; if (!c) return null;
    return { d, c, n: x.n };
  }).filter(Boolean);
  kap.innerHTML = `<h2 id="zor-baslik">Zorlandığın yerler</h2><p class="soluk">Videoda en çok geri sardığın cümleler. Bir kez daha izle, sonra o dersin alıştırmasını çöz.</p>
    ${enCok.map(({ d, c, n }) => `<div class="zor-yer"><span class="zaman">Ders ${iki(d.no)}, ${sureYaz(c.t)}</span><a href="${Y}/ders/${d.no}?t=${Math.floor(c.t)}">${kacis(c.m)}</a><span class="soluk kucuk-yazi">${n} kez</span></div>`).join("")}`;
}
