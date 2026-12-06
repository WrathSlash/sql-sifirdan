// Site düzeyi sayfalar: ana sayfa (kaldığın yer + kurslar) ve Öğrenim içeriğim (bütün kursların ilerlemesi).
// Kurs kartları katalogdan çizilir; başlanmış kursların verisi "sıradaki ders" için yüklenir (kurs açılmaz).
import { SITE, KATALOG, kacis, iki, dk, sureYaz, durumOku, kursVeriYukle, siradakiDersi } from "../ortak.js";

const SQL_RENK = { SELECT: "select", FROM: "from", WHERE: "where", JOIN: "join", ON: "join", "GROUP BY": "group", HAVING: "group", "ORDER BY": "order" };
const kapak = (k) => `<div class="kapak" aria-hidden="true"><pre>${(k.kapak || []).map((s) => {
  const m = Object.keys(SQL_RENK).find((a) => s.startsWith(a + " "));
  return m ? `<span class="k-${SQL_RENK[m]}">${kacis(m)}</span>${kacis(s.slice(m.length))}` : kacis(s);
}).join("\n")}</pre></div>`;

const saatYaz = (sn) => { const d = Math.round(sn / 60); return d < 60 ? `${d} dakika` : `${Math.floor(d / 60)} saat ${d % 60 ? `${d % 60} dakika` : ""}`.trim(); };
const sonCalisma = (d) => Object.keys(d.gunler || {}).sort().at(-1);
const tarihYaz = (g) => new Date(g + "T12:00:00").toLocaleDateString("tr-TR", { day: "numeric", month: "long" });

// Her kurs için: katalog kaydı, ilerleme, (başlanmışsa) sıradaki ders ve kaldığı saniye
async function kursDurumlari() {
  return Promise.all(KATALOG.map(async (k) => {
    const d = durumOku(k.id), biten = Object.keys(d.izlendi).length;
    const basladi = biten > 0 || Object.keys(d.konum).length > 0 || d.sonDers !== null;
    let siradaki = null, konum = 0;
    if (basladi) {
      try {
        const v = await kursVeriYukle(k.id);
        const son = d.sonDers !== null ? v.dersler.find((x) => x.no === d.sonDers) : null;
        siradaki = son && !d.izlendi[son.id] && (d.konum[son.id] || 0) > 5 ? son : siradakiDersi(v, d);
        konum = siradaki ? d.konum[siradaki.id] || 0 : 0;
      } catch (_) { /* veri yüklenemedi: kart yine çizilir, "Kursa git" ile */ }
    }
    return { k, d, biten, oran: Math.round(100 * biten / (k.sayilar.ders || 1)), basladi, siradaki, konum };
  }));
}

const devamLinki = (x) => (x.siradaki ? `#/${x.k.id}/ders/${x.siradaki.no}${x.konum > 5 ? `?t=${Math.floor(x.konum)}` : ""}` : `#/${x.k.id}`);
const cubuk = (oran, ad) => `<div class="cubuk ince" role="progressbar" aria-label="${kacis(ad)} ilerlemesi" aria-valuenow="${oran}" aria-valuemin="0" aria-valuemax="100"><div style="width:${oran}%"></div></div>`;

function devamKarti(x) {
  return `<a class="devam-kutu" href="${devamLinki(x)}">
    ${kapak(x.k)}
    <div class="devam-govde">
      <span class="dk-kurs">${kacis(x.k.ad)}</span>
      <span class="dk-ders">${x.siradaki ? `${x.siradaki.no === 0 ? "Giriş" : `Ders ${iki(x.siradaki.no)}`}: ${kacis(x.siradaki.baslik)}` : "Bütün dersleri bitirdin"}</span>
      ${cubuk(x.oran, x.k.ad)}
      <span class="dk-alt">${x.siradaki ? (x.konum > 5 ? `${sureYaz(x.konum)} noktasından devam` : `${dk(x.siradaki.sure)} dakika`) : "Tekrar ve deneme sınavı seni bekliyor"}<span>%${x.oran}</span></span>
    </div></a>`;
}

function kursKarti(x) {
  const s = x.k.sayilar;
  return `<article class="kurs-kart">
    ${kapak(x.k)}
    <div class="kk-govde">
      <h3><a href="#/${x.k.id}">${kacis(x.k.ad)}</a></h3>
      <p class="kk-alt">${kacis(x.k.alt)}</p>
      <p class="kk-ozet">${kacis(x.k.ozet)}</p>
      <ul class="kk-bilgi"><li>${s.ders} ders</li><li>${saatYaz(s.saniye)} video</li>${s.alistirma ? `<li>${s.alistirma} alıştırma</li>` : ""}${s.gun ? `<li>${s.gun} günlük plan</li>` : ""}</ul>
      ${x.basladi ? `${cubuk(x.oran, x.k.ad)}<p class="kk-ilerleme">%${x.oran} tamamlandı</p>` : ""}
      <a class="dugme ${x.basladi ? "" : "ana"}" href="${x.basladi ? devamLinki(x) : `#/${x.k.id}`}">${x.basladi ? "Devam et" : "Kursa göz at"}</a>
    </div></article>`;
}

export async function siteAnaSayfa(main) {
  const l = await kursDurumlari(), baslanan = l.filter((x) => x.basladi);
  main.innerHTML = `
    ${baslanan.length ? `<section class="site-bolum" aria-labelledby="devam-baslik">
        <h1 id="devam-baslik">Kaldığın yerden devam et</h1>
        <div class="devam-izgara">${baslanan.map(devamKarti).join("")}</div>
      </section>`
    : `<section class="site-giris"><h1>${kacis(SITE.ad)}</h1><p>${kacis(SITE.aciklama)} Bir kurs seç, ilk dersi aç. İlerlemen bu tarayıcıda saklanır.</p></section>`}
    <section class="site-bolum" aria-labelledby="kurslar-baslik">
      <h2 id="kurslar-baslik">Kurslar</h2>
      <div class="kurs-izgara">${l.map(kursKarti).join("")}</div>
    </section>`;
  return null;
}

export async function ogrenimSayfasi(main) {
  const l = (await kursDurumlari()).sort((a, b) => (sonCalisma(b.d) || "").localeCompare(sonCalisma(a.d) || "") || b.oran - a.oran);
  main.innerHTML = `<h1>Öğrenim içeriğim</h1>
    <p class="soluk">Bütün kursların ve ilerlemen. İlerleme bu tarayıcıda durur; başka cihaza geçmek için <a href="#/hakkinda">yedek al ya da taşı</a>.</p>
    <ul class="ogrenim-liste">${l.map((x) => {
      const son = sonCalisma(x.d), defter = Object.keys(x.d.defter || {}).length;
      return `<li class="kart">
        ${kapak(x.k)}
        <div class="og-govde">
          <h2 class="h3"><a href="#/${x.k.id}">${kacis(x.k.ad)}</a></h2>
          <p class="soluk kucuk-yazi">${x.biten}/${x.k.sayilar.ders} ders bitti${son ? `, son çalışma ${tarihYaz(son)}` : ""}${defter ? `, tekrar defterinde ${defter} soru` : ""}</p>
          ${cubuk(x.oran, x.k.ad)}
          ${x.siradaki ? `<p class="kucuk-yazi">Sıradaki: ${x.siradaki.no === 0 ? "Giriş" : `Ders ${iki(x.siradaki.no)}`}, ${kacis(x.siradaki.baslik)}</p>` : ""}
        </div>
        <a class="dugme ${x.basladi ? "ana" : ""}" href="${x.basladi ? devamLinki(x) : `#/${x.k.id}`}">${x.basladi ? "Devam et" : "Başla"}</a>
      </li>`;
    }).join("")}</ul>`;
  return null;
}
