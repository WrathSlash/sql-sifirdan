// Tekrar (yanlış defteri): yanlış yaptığın sorular 1 → 3 → 7 → 14 → 30 gün aralıkla geri gelir; doğruda bir sonraki kutuya
import { $, durum, kacis, iki, vadesiGelen, defterOge, tekrarCevabi } from "../ortak.js";
import { alistirmaKart, testKart } from "./alistirma.js";

export function tekrarSayfasi(main) {
  const tumu = Object.keys(durum.defter);
  let liste = vadesiGelen(), sira = 0, hepsi = false;
  const ciz = () => {
    const bekleyen = Object.entries(durum.defter).filter(([, o]) => o.sonraki > Date.now()).sort((a, b) => a[1].sonraki - b[1].sonraki);
    main.innerHTML = `
      <h1>🔁 Tekrar</h1>
      <p class="soluk">Yanlış yaptığın, cevabına baktığın sorular buraya düşer ve <b>1, 3, 7, 14, 30</b> gün arayla geri gelir.
        Doğru çözdükçe aralık uzar; 5 kez üst üste doğru çözünce defterden çıkar. Unutmanın en etkili ilacı bu.</p>
      <div class="sayi-kutu" style="margin:14px 0">
        <div><b>${vadesiGelen().length}</b><span>bugün tekrar edilecek</span></div>
        <div><b>${Object.keys(durum.defter).length}</b><span>defterdeki toplam soru</span></div>
      </div>
      <div id="tekrar-kart"></div>
      ${bekleyen.length ? `<h3 style="margin-top:24px">Sırası gelmeyenler</h3><p class="soluk">${bekleyen.slice(0, 12).map(([k, o]) => { const { o: x } = defterOge(k); return x ? `Ders ${iki(x.ders)} · ${new Date(o.sonraki).toLocaleDateString("tr-TR")}` : ""; }).filter(Boolean).join(" · ")}${bekleyen.length > 12 ? " …" : ""}</p>
        ${!hepsi ? `<button class="kucuk" id="hepsini-calis">Beklemeden hepsini şimdi çalış</button>` : ""}` : ""}`;
    $("#hepsini-calis") && ($("#hepsini-calis").onclick = () => { hepsi = true; liste = Object.keys(durum.defter); sira = 0; ciz(); });
    const kap = $("#tekrar-kart");
    if (sira >= liste.length) {
      kap.innerHTML = `<div class="kart">${tumu.length ? "Bugünlük bu kadar! 🎉 Sıradaki tekrarlar zamanı gelince burada olacak." : "Defterin boş. Alıştırma ve testlerde yanlış yaptığın sorular buraya gelir."}
        <div class="dugmeler"><a class="dugme ana" href="#/sql/alistirma?ders=cozulmemis">Yeni alıştırma çöz</a></div></div>`;
      return;
    }
    const k = liste[sira], { tur, o } = defterOge(k);
    if (!o) { delete durum.defter[k]; sira++; ciz(); return; }
    const div = document.createElement("div"); div.className = "kart"; kap.replaceChildren(div);
    const sayac = `Tekrar ${sira + 1}/${liste.length}`;
    let cevaplandi = false;
    const sonuc = (dogru) => {
      if (cevaplandi) return; cevaplandi = true;
      tekrarCevabi(k, dogru);
      const d = document.createElement("div"); d.className = "dugmeler";
      d.innerHTML = `<button class="ana">Sıradaki →</button><span class="soluk">${dogru ? "Aralık uzadı." : "Yarın tekrar gelecek."}</span>`;
      d.firstChild.onclick = () => { sira++; ciz(); };
      div.appendChild(d);
    };
    if (tur === "test") testKart(div, o, sayac, { sonuc });
    else alistirmaKart(div, { ...o, ipucu: o.ipucu || "" }, sayac, { sonuc });
  };
  ciz();
  return null;
}
