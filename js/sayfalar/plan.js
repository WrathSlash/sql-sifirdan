// Günlük çalışma planı (PDF'teki planla aynı gün/ders dağılımı). Her gün: dersler, kalan süre, günün tuzağı.
import { Y, K, saatSayi, durum, kacis, md, iki, planGunu, dersNo, dk } from "../ortak.js";

export function planSayfasi(main) {
  const bugun = planGunu();
  const toplamDk = K.dersler.reduce((t, d) => t + dk(d.sure), 0);
  // 2026-12-07 denetim: "günde 2 ile 3 saat" sabit yazılıydı (son gün PDF'te 3,5 sa; başka kursta da SQL'in sayısı çıkardı).
  // Artık yalnız ölçülen bilgi: her günün video süresi aralığı bu kursun verisinden.
  const gunDk = K.plan.map((g) => g.dersler.map(dersNo).reduce((t, d) => t + dk(d.sure), 0));
  const aralik = gunDk.length ? (Math.min(...gunDk) === Math.max(...gunDk) ? `${gunDk[0]} dakika` : `${Math.min(...gunDk)} ile ${Math.max(...gunDk)} dakika arası`) : "";
  main.innerHTML = `
    <div class="sayfa-bas"><h1>${K.plan.length} günlük plan</h1>
      <p class="soluk">${K.dersler.length} ders, yaklaşık ${saatSayi(toplamDk * 60)} saat video. Bir günün videosu ${aralik}; dur ve dene sorularını çözmek buna ek süre alır.
      Gün, takvime göre değil bitirdiğin derslere göre ilerler: bir günün bütün dersleri bitince sıradaki güne geçersin.</p></div>
    ${K.plan.map((g, i) => {
      const dersler = g.dersler.map(dersNo), biten = dersler.filter((d) => durum.izlendi[d.id]).length;
      const kalan = dersler.filter((d) => !durum.izlendi[d.id]).reduce((t, d) => t + dk(d.sure), 0);
      return `<section class="plan-gun${i === bugun ? " bugun-bu" : ""}" aria-labelledby="gun-${i}">
        <div class="gun-no">Gün <b>${i + 1}</b><div class="ilerleme-yazi">${biten}/${dersler.length} ders${kalan ? `, ${kalan} dakika kaldı` : ", bitti"}</div></div>
        <div>
          <h2 id="gun-${i}">${kacis(g.ad)}${i === bugun ? ' <span class="etiket vurgu">bugün</span>' : ""}</h2>
          <p class="soluk" style="margin:0">${kacis(g.konu)}</p>
          <ul class="gun-liste">${dersler.map((d) => `<li class="${durum.izlendi[d.id] ? "bitti" : ""}">
            <span class="kutu" aria-hidden="true">${durum.izlendi[d.id] ? "✓" : ""}</span><span class="no">${iki(d.no)}</span>
            <a href="${Y}/ders/${d.no}">${kacis(d.baslik)}</a><span class="dk">${dk(d.sure)} dk</span></li>`).join("")}</ul>
          <div class="not-kutu"><b>Tuzak.</b> ${md(g.tuzak)}</div>
        </div></section>`;
    }).join("")}`;
  return null;
}
