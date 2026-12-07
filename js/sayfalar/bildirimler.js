// Hata bildirimleri (kurs başına, bu tarayıcıda toplanır; kopyalayıp gönderilebilir) + Hakkında, yedek, taşıma
import { SITE, KATALOG, saatYazi, KB, Y, $, durum, kaydet, kacis, iki, sureYaz, bildir, yedekMetni, yedektenYukle, gunAnahtar, tasimaKodu, tasimaCoz, birlestir, kursAc, durumAnahtari, durumDegistir, gecis } from "../ortak.js";

const DEPO = "https://github.com/WrathSlash/sql-sifirdan";

export function bildirimSayfasi(main) {
  const l = durum.bildirimler;
  const metin = () => l.map((b) => `${KB.ad}, Ders ${iki(b.ders)}, ${sureYaz(b.t)}: ${b.yazi}`).join("\n");
  main.innerHTML = `<h1>Hata bildirimlerin</h1><p class="kucuk-yazi">${kacis(KB.ad)}</p>
    <p class="soluk">Ders sayfasındaki "Hata bildir" ile kaydettiklerin. Yalnız bu tarayıcıda durur, kendiliğinden kimseye gitmez. Paylaş ya da WhatsApp ile kursu
      hazırlayana gönder, GitHub hesabın varsa oradan da bildirebilirsin. GitHub'daki bildirim herkese açıktır, kişisel bilgi yazma.</p>
    ${l.length ? `<div class="kart"><ul>${l.map((b, i) => `<li><a href="${Y}/ders/${b.ders}?t=${b.t}">Ders ${iki(b.ders)}, ${sureYaz(b.t)}</a> ${kacis(b.yazi)} <button class="kucuk sil" data-i="${i}" aria-label="Ders ${iki(b.ders)}, ${sureYaz(b.t)} bildirimini sil">✕</button></li>`).join("")}</ul>
      <div class="dugmeler">${navigator.share ? '<button class="ana" id="paylas">Paylaş</button>' : ""}<button class="${navigator.share ? "" : "ana"}" id="kopyala">Hepsini kopyala</button>
        <a class="dugme" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${KB.ad} hata bildirimlerim:
${metin()}`)}">WhatsApp ile gönder</a>
        <a class="dugme" target="_blank" rel="noopener" href="${DEPO}/issues/new?title=${encodeURIComponent(`${KB.ad} hata bildirimi`)}&body=${encodeURIComponent(metin())}">GitHub'da bildir</a></div></div>`
      : `<div class="kart">Henüz bildirimin yok. Bir videoda yanlış telaffuz, garip ses ya da hatalı bir sonuç görürsen ders sayfasındaki <b>Hata bildir</b> düğmesine bas.</div>`}`;
  $("#paylas") && ($("#paylas").onclick = () => navigator.share({ title: `${KB.ad} hata bildirimlerim`, text: metin() }).catch(() => {}));
  $("#kopyala") && ($("#kopyala").onclick = async () => { try { await navigator.clipboard.writeText(metin()); bildir("Kopyalandı."); } catch (_) { bildir("Kopyalanamadı; metni elle seç."); } });
  main.querySelectorAll(".sil").forEach((b) => b.onclick = () => { l.splice(+b.dataset.i, 1); kaydet(); bildirimSayfasi(main); });
  return null;
}

export function hakkindaSayfasi(main) {
  const sayi = (k) => [`${k.sayilar.ders} ders`, `${saatYazi(k.sayilar.saniye)} video`, k.sayilar.alistirma && `${k.sayilar.alistirma} alıştırma`, k.sayilar.test && `${k.sayilar.test} mini test`].filter(Boolean).join(", ");
  main.innerHTML = `<div class="izgara iki">
    <div class="kart"><h1>Hakkında</h1>
    <p>${kacis(SITE.ad)}, Türkçe video kurslardan oluşan bir çalışma sitesi. Hesap açmadan kullanılır.</p>
    <p>Dersler kısa ve her biri tek konuyu anlatır. Kurs sayfasında hep sıradaki ders hazır durur. Video "dur ve dene" sorusuna gelince kendiliğinden durur,
      yanlış yaptığın sorular 1, 3, 7, 14 ve 30 gün arayla yeniden karşına çıkar. Üstteki sayaçla 10 ya da 25 dakikalık çalışma blokları açabilirsin.</p>
    ${KATALOG.map((k) => `<h2 class="h3">${kacis(k.ad)}</h2><p>${kacis(k.ozet)} (${sayi(k)}.)</p>
      <ul>${(k.kunye || []).map((x) => `<li>${kacis(x)}</li>`).join("")}</ul>`).join("")}
    <h2 class="h3">Gizlilik</h2>
    <p class="soluk">Sitede hesap ve çerez yok, site ziyaretçi sayacı da tutmuyor. İlerlemen, notların ve bildirimlerin yalnız bu tarayıcının yerel deposunda durur.
      Videolar Bunny Stream'den (bunny.net) gelir. Ders sayfası açılınca oynatıcı Bunny'nin sunucusundan yüklenir. Bunny bu bağlantıyı görür ve kendi tarafında
      videonun kaç kez, ne kadar süre ve hangi ülkeden izlendiğini toplu olarak sayar; reklam ve öneri göstermez.</p></div>
    <div class="kart"><h2>Yedek</h2>
    ${KATALOG.length > 1 ? `<label class="kurs-sec">Hangi kursun ilerlemesi? <select id="yedek-kurs">${KATALOG.map((k) => `<option value="${k.id}" ${k.id === KB.id ? "selected" : ""}>${kacis(k.ad)}</option>`).join("")}</select></label>`
      : `<p class="soluk kucuk-yazi">Kurs: ${kacis(KB.ad)}</p>`}
    <p class="soluk">İlerlemen yalnız bu tarayıcıda. Tarayıcı verisini silersen ya da başka cihaza geçersen kaybolur. Ara sıra yedek al.</p>
    <div class="dugmeler"><button class="ana" id="yedek-al">Yedeği indir</button>
      <label class="dugme" for="yedek-dosya">Yedekten yükle</label><input type="file" id="yedek-dosya" accept="application/json,.json" hidden></div>
    <p class="soluk kucuk-yazi" id="yedek-durum" aria-live="polite"></p>
    <h2 class="h3" style="margin-top:24px">Telefona ya da bilgisayara taşı</h2>
    <p class="soluk">Hesap ya da sunucu olmadığı için ilerlemen bir bağlantının içine paketlenir. Bağlantıyı öbür cihazda aç (QR kodu telefonla okut ya da kendine mesajla gönder).
      Bağlantı yalnız adres çubuğunun # kısmında taşınır, siteye gönderilmez. İçinde notların da var; başkasıyla paylaşma.</p>
    <div class="dugmeler"><button class="ana" id="tasima-olustur">Taşıma bağlantısı oluştur</button></div>
    <div id="tasima-alan" aria-live="polite"></div>
    <h2 class="h3" style="margin-top:24px">Sıfırla</h2>
    <p class="soluk">Bu kursun bütün ilerlemesi, tekrar defteri ve sınav geçmişi silinir. Önce yedek almak isteyebilirsin.</p>
    <button class="kucuk" id="sifirla">İlerlememi sıfırla</button></div></div>`;
  $("#yedek-kurs") && ($("#yedek-kurs").onchange = async (e) => { await kursAc(e.target.value); hakkindaSayfasi(main); $("#yedek-kurs").focus(); });
  $("#yedek-al").onclick = () => {
    const url = URL.createObjectURL(new Blob([yedekMetni()], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `${KB.id}-ilerleme-yedek-${gunAnahtar()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $("#yedek-dosya").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      if (f.size > 2_000_000) throw new Error("Dosya çok büyük.");
      yedektenYukle(await f.text());
      $("#yedek-durum").textContent = "Yedek yüklendi."; bildir("Yedek yüklendi.");
    } catch (err) { $("#yedek-durum").textContent = "Yüklenemedi: " + (err instanceof SyntaxError ? "dosya JSON değil." : err.message); }
    e.target.value = "";
  };
  $("#tasima-olustur").onclick = async () => {
    const url = `${location.origin}${location.pathname}#/aktar?v=${await tasimaKodu()}`;
    const alan = $("#tasima-alan");
    alan.innerHTML = `<div id="qr-yer" style="margin:10px 0"></div>
      <div class="aktar-kod" id="tasima-link">${kacis(url)}</div>
      <div class="dugmeler"><button id="tasima-kopyala">Bağlantıyı kopyala</button>${navigator.share ? '<button id="tasima-paylas">Paylaş</button>' : ""}
        <span class="soluk kucuk-yazi">${(Math.round(url.length / 100) / 10).toLocaleString("tr-TR")} bin karakter</span></div>`;
    $("#tasima-kopyala").onclick = async () => { try { await navigator.clipboard.writeText(url); bildir("Bağlantı kopyalandı."); } catch (_) { bildir("Kopyalanamadı; bağlantıyı elle seç."); } };
    if ($("#tasima-paylas")) $("#tasima-paylas").onclick = () => navigator.share({ title: `${KB.ad} ilerlemem`, url }).catch(() => {});
    try {
      await qrHazir();
      const qr = window.qrcode(0, "L"); qr.addData(url, "Byte"); qr.make();
      $("#qr-yer").innerHTML = `<div class="qr-kutu" role="img" aria-label="Taşıma bağlantısının QR kodu">${qr.createSvgTag({ cellSize: 3, margin: 2 })}</div>`;
    } catch (_) { $("#qr-yer").innerHTML = `<p class="soluk kucuk-yazi">İlerleme QR koduna sığmayacak kadar büyük. Bağlantıyı kopyalayıp kendine mesajla gönder.</p>`; }
  };
  $("#sifirla").onclick = () => { if (confirm(`${KB.ad} kursunun bütün ilerlemesi, tekrar defteri ve sınav geçmişi silinsin mi? Bu geri alınamaz.`)) { try { localStorage.removeItem(durumAnahtari(KB.id)); localStorage.removeItem(`dersSitesi:${KB.id}:sinav-suruyor`); } catch (_) {} location.hash = "#/"; location.reload(); } };
  return null;
}

// QR üreteci (Kazuhiko Arase, qrcode-generator 2.0.4, MIT; vendor/qrcode.js yerel kopya) yalnız gerekince yüklenir
let qrP = null;
const qrHazir = () => (qrP ??= new Promise((coz, red) => {
  if (window.qrcode) return coz();
  const s = document.createElement("script"); s.src = "vendor/qrcode.js"; s.onload = () => coz(); s.onerror = () => red(new Error("QR yüklenemedi"));
  document.head.appendChild(s);
}));

// #/aktar?v=KOD : başka cihazdan gelen ilerleme. Kod adres çubuğundan hemen silinir (geçmişte kalmasın).
export async function aktarSayfasi(main, kod) {
  history.replaceState(null, "", "#/aktar");
  if (!kod) { main.innerHTML = `<div class="kart"><h1>İlerlemeyi taşı</h1><p>Taşıma bağlantısı öbür cihazda <a href="#/hakkinda">Hakkında</a> sayfasının “Telefona ya da bilgisayara taşı” bölümünden oluşturulur.</p></div>`; return null; }
  let g, kurs; const n = gecis;
  try { ({ kurs, durum: g } = await tasimaCoz(kod)); await kursAc(kurs); } catch (e) { main.innerHTML = `<div class="kart"><h1>İlerlemeyi taşı</h1><div class="mesaj hata">${kacis(e.message)}</div><p class="soluk">Bağlantıyı yeniden oluşturup tamamını kopyala.</p></div>`; return null; }
  if (n !== gecis) return null;
  const say = (x) => ({ ders: Object.keys(x.izlendi || {}).length, al: Object.keys(x.alistirma || {}).length + Object.keys(x.ek || {}).length, defter: Object.keys(x.defter || {}).length, not: Object.values(x.notlar || {}).reduce((t, l) => t + (l?.length || 0), 0) });
  const a = say(g), b = say(durum);
  main.innerHTML = `<div class="kart" style="max-width:720px"><h1>İlerlemeyi taşı</h1><p class="kucuk-yazi">${kacis(KB.ad)}</p>
    <p>Gelen ilerleme: <b>${a.ders}</b> ders, <b>${a.al}</b> çözülmüş soru, tekrar defterinde <b>${a.defter}</b>, <b>${a.not}</b> not.</p>
    <p class="soluk">Bu cihazda şu an: ${b.ders} ders, ${b.al} çözülmüş soru, defterde ${b.defter}, ${b.not} not.</p>
    <div class="dugmeler"><button class="ana" id="aktar-birlestir">Birleştir</button><button id="aktar-degistir">Bu cihazdakini sil, geleni yükle</button><a class="dugme sade" href="#/">Vazgeç</a></div>
    <p class="soluk kucuk-yazi">Birleştir: iki cihazda bitenlerin hepsi bitmiş sayılır, videoda en ileri konum kalır, notlar ve sınav geçmişi eklenir.</p></div>`;
  $("#aktar-birlestir").onclick = () => { birlestir(g); bildir("İlerleme birleştirildi."); location.hash = "#/"; };
  $("#aktar-degistir").onclick = () => { if (!confirm("Bu cihazdaki ilerleme silinip gelenle değiştirilsin mi?")) return; durumDegistir(g); bildir("İlerleme yüklendi."); location.hash = "#/"; };
  return null;
}
