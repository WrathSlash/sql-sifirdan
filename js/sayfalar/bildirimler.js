// Hata bildirimleri (bu tarayıcıda toplanır; kopyalayıp gönderilebilir) + Hakkında
import { K, $, durum, kaydet, kacis, iki, sureYaz, bildir, yedekMetni, yedektenYukle, gunAnahtar, tasimaKodu, tasimaCoz, birlestir } from "../ortak.js";

const DEPO = "https://github.com/WrathSlash/sql-sifirdan";

export function bildirimSayfasi(main) {
  const l = durum.bildirimler;
  const metin = () => l.map((b) => `Ders ${iki(b.ders)} · ${sureYaz(b.t)} — ${b.yazi}`).join("\n");
  main.innerHTML = `<h1>Hata bildirimlerin</h1>
    <p class="soluk">Ders sayfasındaki "Hata bildir" ile kaydettiklerin. Yalnız bu tarayıcıda durur: kopyalayıp kursu hazırlayana gönder
      ya da GitHub hesabın varsa oradan bildir. GitHub'daki bildirim herkese açıktır, kişisel bilgi yazma.</p>
    ${l.length ? `<div class="kart"><ul>${l.map((b, i) => `<li><a href="#/sql/ders/${b.ders}?t=${b.t}">Ders ${iki(b.ders)} · ${sureYaz(b.t)}</a> — ${kacis(b.yazi)} <button class="kucuk sil" data-i="${i}" aria-label="Sil">✕</button></li>`).join("")}</ul>
      <div class="dugmeler"><button class="ana" id="kopyala">Hepsini kopyala</button>
        <a class="dugme" target="_blank" rel="noopener" href="${DEPO}/issues/new?title=${encodeURIComponent("Kurs hata bildirimi")}&body=${encodeURIComponent(metin())}">GitHub'da bildir</a></div></div>`
      : `<div class="kart">Henüz bildirimin yok. Bir videoda yanlış telaffuz, garip ses ya da hatalı bir sonuç görürsen ders sayfasındaki <b>Hata bildir</b> düğmesine bas.</div>`}`;
  $("#kopyala") && ($("#kopyala").onclick = async () => { try { await navigator.clipboard.writeText(metin()); bildir("Kopyalandı."); } catch (_) { bildir("Kopyalanamadı; metni elle seç."); } });
  main.querySelectorAll(".sil").forEach((b) => b.onclick = () => { l.splice(+b.dataset.i, 1); kaydet(); bildirimSayfasi(main); });
  return null;
}

export function hakkindaSayfasi(main) {
  main.innerHTML = `<div class="izgara iki">
    <div class="kart"><h1>Hakkında</h1>
    <p>SQL Sıfırdan, Oracle SQL'i hiç bilmeyen birini final sınavına hazırlamak için yapılmış Türkçe bir kurs:
      ${K.dersler.length} ders, ${K.alistirmalar.length} alıştırma, ${K.testler.length} mini test ve ${K.sinav.length} sınav sorusu.</p>
    <p>Ekrandaki bütün sorgu sonuçları Oracle'ın HR örnek verisinden (107 çalışan) gelir. Alıştırmaları tarayıcıda çalışan bir SQL motoru kontrol eder;
      Oracle'a özgü kuralları da taklit eder (ör. takma ad WHERE kısmında kullanılamaz).</p>
    <p>Dikkat dağınıklığı ve erteleme düşünülerek kuruldu: dersler kısa ve tek konulu, ana sayfada tek bir sıradaki adım var,
      10 ve 25 dakikalık sayaç, videoda kendiliğinden duran "dur ve dene" soruları ve aralıklı tekrar var.</p>
    <h2 class="h3">Lisanslar</h2>
    <ul><li>Seslendirme yapay zekâ ile üretildi: Chatterbox (Resemble AI, MIT). Referans ses: Google FLEURS veri seti (CC-BY 4.0).</li>
      <li>SQL motoru: sql.js (MIT). Video oynatıcı denetimi: player.js (Bunny'nin derlemesi, yerel kopya). Videolar Remotion ile üretildi.</li>
      <li>Veri: Oracle "HR" örnek şeması (Oracle db-sample-schemas, MIT).</li></ul>
    <h2 class="h3">Gizlilik</h2>
    <p class="soluk">Hesap yok, çerez yok, istatistik toplanmıyor. İlerlemen, notların ve bildirimlerin yalnız bu tarayıcının yerel deposunda durur.
      Videolar Bunny Stream'den (bunny.net) gelir. Ders sayfası açılınca oynatıcı Bunny'nin sunucusundan yüklenir; Bunny bu bağlantıyı görür, reklam ve öneri göstermez.</p></div>
    <div class="kart"><h2>Yedek</h2>
    <p class="soluk">İlerlemen yalnız bu tarayıcıda. Tarayıcı verisini silersen ya da başka cihaza geçersen kaybolur. Ara sıra yedek al.</p>
    <div class="dugmeler"><button class="ana" id="yedek-al">Yedeği indir</button>
      <label class="dugme" for="yedek-dosya">Yedekten yükle</label><input type="file" id="yedek-dosya" accept="application/json,.json" hidden></div>
    <p class="soluk kucuk-yazi" id="yedek-durum" aria-live="polite"></p>
    <h2 class="h3" style="margin-top:24px">Telefona ya da bilgisayara taşı</h2>
    <p class="soluk">Hesap ve sunucu yok: ilerlemen bir bağlantının içine paketlenir. Bağlantıyı öbür cihazda aç (QR kodu telefonla okut ya da kendine mesajla gönder).
      Bağlantı yalnız adres çubuğunun # kısmında taşınır, siteye gönderilmez. İçinde notların da var; başkasıyla paylaşma.</p>
    <div class="dugmeler"><button class="ana" id="tasima-olustur">Taşıma bağlantısı oluştur</button></div>
    <div id="tasima-alan" aria-live="polite"></div>
    <h2 class="h3" style="margin-top:24px">Sıfırla</h2>
    <p class="soluk">Bütün ilerleme, tekrar defteri ve sınav geçmişi silinir. Önce yedek almak isteyebilirsin.</p>
    <button class="kucuk" id="sifirla">İlerlememi sıfırla</button></div></div>`;
  $("#yedek-al").onclick = () => {
    const url = URL.createObjectURL(new Blob([yedekMetni()], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `sql-sifirdan-yedek-${gunAnahtar()}.json`;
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
        <span class="soluk kucuk-yazi">${Math.round(url.length / 100) / 10} bin karakter</span></div>`;
    $("#tasima-kopyala").onclick = async () => { try { await navigator.clipboard.writeText(url); bildir("Bağlantı kopyalandı."); } catch (_) { bildir("Kopyalanamadı; bağlantıyı elle seç."); } };
    if ($("#tasima-paylas")) $("#tasima-paylas").onclick = () => navigator.share({ title: "SQL Sıfırdan ilerlemem", url }).catch(() => {});
    try {
      await qrHazir();
      const qr = window.qrcode(0, "L"); qr.addData(url, "Byte"); qr.make();
      $("#qr-yer").innerHTML = `<div class="qr-kutu" role="img" aria-label="Taşıma bağlantısının QR kodu">${qr.createSvgTag({ cellSize: 3, margin: 2 })}</div>`;
    } catch (_) { $("#qr-yer").innerHTML = `<p class="soluk kucuk-yazi">İlerleme QR koduna sığmayacak kadar büyük. Bağlantıyı kopyalayıp kendine mesajla gönder.</p>`; }
  };
  $("#sifirla").onclick = () => { if (confirm("Bütün ilerleme, tekrar defteri ve sınav geçmişi silinsin mi? Bu geri alınamaz.")) { try { localStorage.removeItem("dersSitesi:sql:v1"); } catch (_) {} location.hash = "#/"; location.reload(); } };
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
  if (!kod) { main.innerHTML = `<div class="kart"><h1>İlerlemeyi taşı</h1><p>Taşıma bağlantısı öbür cihazda <a href="#/hakkinda">Hakkında ve yedek</a> sayfasından oluşturulur.</p></div>`; return null; }
  let g;
  try { g = await tasimaCoz(kod); } catch (e) { main.innerHTML = `<div class="kart"><h1>İlerlemeyi taşı</h1><div class="mesaj hata">${kacis(e.message)}</div><p class="soluk">Bağlantıyı yeniden oluşturup tamamını kopyala.</p></div>`; return null; }
  const say = (x) => ({ ders: Object.keys(x.izlendi || {}).length, al: Object.keys(x.alistirma || {}).length + Object.keys(x.ek || {}).length, defter: Object.keys(x.defter || {}).length, not: Object.values(x.notlar || {}).reduce((t, l) => t + (l?.length || 0), 0) });
  const a = say(g), b = say(durum);
  main.innerHTML = `<div class="kart" style="max-width:720px"><h1>İlerlemeyi taşı</h1>
    <p>Gelen ilerleme: <b>${a.ders}</b> ders, <b>${a.al}</b> çözülmüş soru, tekrar defterinde <b>${a.defter}</b>, <b>${a.not}</b> not.</p>
    <p class="soluk">Bu cihazda şu an: ${b.ders} ders, ${b.al} çözülmüş soru, defterde ${b.defter}, ${b.not} not.</p>
    <div class="dugmeler"><button class="ana" id="aktar-birlestir">Birleştir</button><button id="aktar-degistir">Bu cihazdakini sil, geleni yükle</button><a class="dugme sade" href="#/">Vazgeç</a></div>
    <p class="soluk kucuk-yazi">Birleştir: iki cihazda bitenlerin hepsi bitmiş sayılır, videoda en ileri konum kalır, notlar ve sınav geçmişi eklenir.</p></div>`;
  $("#aktar-birlestir").onclick = () => { birlestir(g); bildir("İlerleme birleştirildi."); location.hash = "#/"; };
  $("#aktar-degistir").onclick = () => { if (!confirm("Bu cihazdaki ilerleme silinip gelenle değiştirilsin mi?")) return; Object.assign(durum, g); kaydet(); bildir("İlerleme yüklendi."); location.hash = "#/"; };
  return null;
}
