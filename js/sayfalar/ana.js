// Ana sayfa: tek büyük "devam et" düğmesi (ADHD: karar yükünü azalt), bugünkü tekrarlar, kısa istatistik
import { K, durum, kacis, vadesiGelen, dersAdi, sureYaz } from "../ortak.js";

export function anaSayfa(main) {
  const izlenen = K.dersler.filter((d) => durum.izlendi[d.id]).length;
  const sonraki = K.dersler.find((d) => !durum.izlendi[d.id]) || K.dersler[K.dersler.length - 1];
  const son = durum.sonDers !== null ? K.dersler.find((d) => d.no === durum.sonDers) : null;
  const devam = son && !durum.izlendi[son.id] ? son : sonraki;
  const konum = durum.konum[devam.id] || 0;
  const tekrar = vadesiGelen().length;
  const sinav = durum.sinavlar.slice(-1)[0];
  const toplamSure = K.dersler.reduce((t, d) => t + (d.sure || 0), 0);
  main.innerHTML = `
    <div class="karsilama">
      <div class="kart vurgulu">
        <span class="etiket">${izlenen ? "Kaldığın yer" : "Buradan başla"}</span>
        <h1 style="margin-top:10px">${kacis(devam.baslik)}</h1>
        <p class="soluk">${dersAdi(devam.no)} · ${kacis(devam.bolum)} · ${kacis(devam.alt)}</p>
        <a class="dugme ana" href="#/sql/ders/${devam.no}${konum > 5 ? `?t=${Math.floor(konum)}` : ""}">▶ ${konum > 5 ? `Kaldığın yerden devam et (${sureYaz(konum)})` : "Derse başla"}</a>
        ${tekrar ? `<p style="margin-top:16px">🔁 Bugün tekrar etmen gereken <b>${tekrar}</b> soru var. <a href="#/sql/tekrar">Önce onları çöz</a> (5 dakika sürer).</p>` : ""}
      </div>
      <div class="kart">
        <h3>İlerlemen</h3>
        <div class="sayi-kutu">
          <div><b>${izlenen}/${K.dersler.length}</b><span>ders bitti</span></div>
          <div><b>${Object.keys(durum.alistirma).length}</b><span>alıştırma çözüldü</span></div>
          <div><b>${sinav ? sinav.puan : "—"}</b><span>son deneme puanı</span></div>
        </div>
        <p class="soluk" style="margin-top:12px">Kurs toplam ${Math.round(toplamSure / 3600 * 10) / 10} saat. İlerlemen yalnız bu tarayıcıda saklanır.</p>
      </div>
    </div>
    <div class="bosluk"></div>
    <div class="izgara iki">
      <div class="kart"><h3>🎬 İzle</h3><p class="soluk">Her ders tek konu, 7–12 dakika. "Dur ve dene" anında video durur, sorguyu sen yazarsın.</p><a class="dugme" href="#/sql">Bütün dersler</a></div>
      <div class="kart"><h3>✍️ Yaz</h3><p class="soluk">${K.alistirmalar.length} alıştırma, gerçek HR verisiyle otomatik kontrol. Yanlışların tekrar defterine düşer.</p><a class="dugme" href="#/sql/alistirma">Alıştırmalar</a></div>
      <div class="kart"><h3>📝 Sına</h3><p class="soluk">Süreli deneme sınavı: test + sorgu yazma. Sonunda hangi konuda puan kaybettiğini görürsün.</p><a class="dugme" href="#/sql/sinav">Deneme sınavı</a></div>
    </div>`;
  return null;
}
