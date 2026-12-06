// "Bugün" sayfası: tek bir sıradaki adım, bugünün plan günü, sınava kalan gün, seri, tekrar.
// Erteleme için: karar verilecek şey az, ilk adım küçük ("sadece 10 dakika"), bugün ne biterse ekranda üstü çizilir.
import { K, $, durum, kaydet, kacis, md, vadesiGelen, dersAdi, sureYaz, planGunu, dersNo, dk, seri, gunAnahtar } from "../ortak.js";

const planSirasi = () => K.plan.flatMap((g) => g.dersler);

export function siradakiDers() {
  const son = durum.sonDers !== null ? dersNo(durum.sonDers) : null;
  if (son && !durum.izlendi[son.id] && (durum.konum[son.id] || 0) > 5) return son;   // yarım kalan ders önce
  const no = planSirasi().find((n) => !durum.izlendi[dersNo(n).id]);
  return dersNo(no ?? planSirasi().at(-1));
}

function sinavKutusu() {
  const t = durum.ayar.sinavTarihi;
  const kalanPlan = K.plan.length - planGunu();
  let yazi = `<p class="soluk">Sınav tarihini gir, kaç gün kaldığını ve plana yetişip yetişmediğini burada görürsün.</p>`;
  if (t) {
    const gun = Math.ceil((new Date(t + "T00:00:00") - new Date(gunAnahtar() + "T00:00:00")) / 864e5);
    if (gun < 0) yazi = `<p>Sınav tarihi geçmiş. Yeni bir tarih gir.</p>`;
    else if (gun === 0) yazi = `<p><b class="isaret">Sınav bugün.</b> Kopya kağıdına bir göz at, kalıpları bir kez ezberden yaz. Başarılar.</p>`;
    else {
      const durumYazi = gun >= kalanPlan + 1 ? `Planın ${kalanPlan} günü kaldı, arada en az bir gün tekrar payın var.`
        : gun >= kalanPlan ? `Planın ${kalanPlan} günü kaldı. Tam yetişiyor, gün atlama.`
        : `Planın ${kalanPlan} günü kaldı ama ${gun} gün var. Bazı günleri birleştir: önce hr3 (Gün 5–6) ve sınav pratikleri.`;
      yazi = `<p><b class="isaret" style="font-size:26px">${gun} gün</b> kaldı.</p><p class="soluk">${durumYazi}</p>`;
    }
  }
  return `<div class="kart"><h2 class="h3">Sınava kaç gün var?</h2>${yazi}
    <div class="tarih-satir"><label for="sinav-tarih" class="soluk kucuk-yazi">Sınav tarihi</label><input type="date" id="sinav-tarih" value="${kacis(t)}"></div></div>`;
}

export function anaSayfa(main) {
  const gi = planGunu(), g = K.plan[gi];
  const siradaki = siradakiDers();
  const konum = durum.konum[siradaki.id] || 0;
  const izlenen = K.dersler.filter((d) => durum.izlendi[d.id]).length;
  const tekrar = vadesiGelen().length;
  const sinav = durum.sinavlar.slice(-1)[0];
  const gunDersleri = g.dersler.map(dersNo);
  const bitenBugun = gunDersleri.filter((d) => durum.izlendi[d.id]);
  const kalanDk = gunDersleri.filter((d) => !durum.izlendi[d.id]).reduce((t, d) => t + dk(d.sure), 0);
  const s = seri();
  const hepsiBitti = izlenen === K.dersler.length;
  const link = `#/sql/ders/${siradaki.no}${konum > 5 ? `?t=${Math.floor(konum)}` : ""}`;

  main.innerHTML = `
    <div class="bugun">
      <section class="kart siradaki" aria-labelledby="siradaki-ad">
        <span class="etiket vurgu">Gün ${gi + 1} / ${K.plan.length} · ${kacis(g.ad)}</span>
        ${hepsiBitti ? `<h1 id="siradaki-ad">Bütün dersleri bitirdin.</h1>
          <p class="soluk">Şimdi deneme sınavı çöz ve tekrar defterini boşalt. Sınavdan önceki akşam kopya kağıdını bir kez oku.</p>
          <div class="dugmeler"><a class="dugme ana buyuk" href="#/sql/sinav">Deneme sınavına gir</a><a class="dugme" href="#/sql/tekrar">Tekrar</a></div>`
        : `<h1 id="siradaki-ad">${kacis(siradaki.baslik)}</h1>
          <p class="soluk">${dersAdi(siradaki.no)} · ${dk(siradaki.sure)} dk · ${kacis(siradaki.alt)}</p>
          <div class="dugmeler">
            <a class="dugme ana buyuk" href="${link}">▶ ${konum > 5 ? `Kaldığın yerden devam et (${sureYaz(konum)})` : "Derse başla"}</a>
            <button class="buyuk" id="on-dakika" title="10 dakikalık sayacı başlatır ve dersi açar">Sadece 10 dakika</button>
          </div>
          <p class="soluk kucuk-yazi">Başlamak zor geliyorsa 10 dakikalık sayacı aç. Bitince bırakabilirsin.</p>`}
        <h2 class="h3" style="margin-top:22px">Bugünün listesi <span class="soluk kucuk-yazi">${bitenBugun.length}/${gunDersleri.length} bitti${kalanDk ? ` · yaklaşık ${kalanDk} dk video kaldı` : ""}</span></h2>
        <ul class="gun-liste">${gunDersleri.map((d) => `<li class="${durum.izlendi[d.id] ? "bitti" : ""}${d.no === siradaki.no ? " simdi" : ""}">
            <span class="kutu" aria-hidden="true">${durum.izlendi[d.id] ? "✓" : ""}</span>
            <span class="no">${String(d.no).padStart(2, "0")}</span>
            <a href="#/sql/ders/${d.no}">${kacis(d.baslik)}</a><span class="dk">${dk(d.sure)} dk</span></li>`).join("")}</ul>
        <div class="not-kutu"><b>Bugünün tuzağı.</b> ${md(g.tuzak)}</div>
      </section>
      <div class="yan-kartlar">
        ${tekrar ? `<div class="kart"><h2 class="h3">Tekrar sırası gelen ${tekrar} soru var</h2><p class="soluk">Daha önce yanlış yaptığın sorular. Yeni derse geçmeden önce çöz, unutmadan pekişsin.</p><a class="dugme ana" href="#/sql/tekrar">Tekrara geç</a></div>` : ""}
        ${sinavKutusu()}
        <div class="kart"><h2 class="h3">Durumun</h2>
          <div class="sayi-kutu">
            <div><b>${izlenen}/${K.dersler.length}</b><span>ders</span></div>
            <div><b>${Object.keys(durum.alistirma).length}</b><span>alıştırma</span></div>
            <div><b>${s}</b><span>gün üst üste</span></div>
            <div><b>${sinav ? sinav.puan : "–"}</b><span>son deneme</span></div>
          </div>
          <p class="soluk kucuk-yazi" style="margin:14px 0 0">${s >= 2 ? `${s} gündür her gün biraz çalışıyorsun. Bugün de bir ders izlersen seri sürer.` : "Her gün bir ders bile olsa seri başlar. Kaçırdığın gün olursa dert etme, kaldığın yerden devam."}
            İlerlemen yalnız bu tarayıcıda durur; başka cihaza taşımak için <a href="#/hakkinda">yedek al</a>.</p>
        </div>
      </div>
    </div>`;

  $("#on-dakika") && ($("#on-dakika").onclick = () => { document.dispatchEvent(new CustomEvent("odak-baslat", { detail: 10 })); location.hash = link; });
  $("#sinav-tarih").onchange = (e) => { durum.ayar.sinavTarihi = /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) ? e.target.value : ""; kaydet(); anaSayfa(main); };
  return null;
}
