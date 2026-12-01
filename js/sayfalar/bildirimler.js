// Hata bildirimleri (bu tarayıcıda toplanır; kopyalayıp gönderilebilir) + Hakkında
import { K, $, durum, kaydet, kacis, iki, sureYaz, bildir } from "../ortak.js";

const DEPO = "https://github.com/WrathSlash/sql-sifirdan";

export function bildirimSayfasi(main) {
  const l = durum.bildirimler;
  const metin = () => l.map((b) => `Ders ${iki(b.ders)} · ${sureYaz(b.t)} — ${b.yazi}`).join("\n");
  main.innerHTML = `<h1>⚑ Hata bildirimlerin</h1>
    <p class="soluk">Ders sayfasındaki "Hata bildir" ile kaydettiklerin. Yalnız bu tarayıcıda durur: kopyalayıp kursu hazırlayana gönder
      ya da GitHub hesabın varsa doğrudan bildir.</p>
    ${l.length ? `<div class="kart"><ul>${l.map((b, i) => `<li><a href="#/sql/ders/${b.ders}?t=${b.t}">Ders ${iki(b.ders)} · ${sureYaz(b.t)}</a> — ${kacis(b.yazi)} <button class="kucuk sil" data-i="${i}" aria-label="Sil">✕</button></li>`).join("")}</ul>
      <div class="dugmeler"><button class="ana" id="kopyala">📋 Hepsini kopyala</button>
        <a class="dugme" target="_blank" rel="noopener" href="${DEPO}/issues/new?title=${encodeURIComponent("Kurs hata bildirimi")}&body=${encodeURIComponent(metin())}">GitHub'da bildir</a></div></div>`
      : `<div class="kart">Henüz bildirimin yok. Bir videoda yanlış telaffuz, garip ses ya da hatalı bir sonuç görürsen ders sayfasındaki <b>⚑ Hata bildir</b> düğmesine bas.</div>`}`;
  $("#kopyala") && ($("#kopyala").onclick = async () => { try { await navigator.clipboard.writeText(metin()); bildir("Kopyalandı."); } catch (_) { bildir("Kopyalanamadı; metni elle seç."); } });
  main.querySelectorAll(".sil").forEach((b) => b.onclick = () => { l.splice(+b.dataset.i, 1); kaydet(); bildirimSayfasi(main); });
  return null;
}

export function hakkindaSayfasi(main) {
  main.innerHTML = `<div class="kart"><h1>Hakkında</h1>
    <p><b>SQL Sıfırdan</b>: Oracle SQL'i hiç bilmeyen birine, finali geçirecek seviyeye kadar adım adım öğreten Türkçe kurs.
      ${K.dersler.length} ders, ${K.alistirmalar.length} alıştırma, ${K.testler.length} mini test, ${K.sinav.length} sınav sorusu.</p>
    <p>Bütün sorgu sonuçları gerçek Oracle HR örnek verisinden gelir (107 çalışan). Alıştırmalar tarayıcıda çalışan bir SQL motoruyla
      kontrol edilir; Oracle'a özgü kurallar (ör. takma adın WHERE'de kullanılamaması) taklit edilir.</p>
    <p>Bu site ADHD dostu olacak şekilde tasarlandı: kısa dersler, tek büyük "devam et" düğmesi, 25/5 odak sayacı, videoda otomatik
      "dur ve dene", aralıklı tekrar.</p>
    <h3>Lisanslar</h3>
    <ul><li>Seslendirme yapay zekâ ile üretilmiştir: Chatterbox (Resemble AI, MIT). Referans ses: Google FLEURS veri seti (CC-BY 4.0).</li>
      <li>SQL motoru: sql.js (MIT). Videolar: Remotion ile üretildi.</li>
      <li>Veri: Oracle "HR" örnek şeması (Oracle db-sample-schemas, MIT).</li></ul>
    <p class="soluk">İlerlemen, notların ve bildirimlerin yalnız bu tarayıcıda saklanır; hiçbir sunucuya gönderilmez.</p>
    <button class="kucuk" id="sifirla">İlerlememi sıfırla</button></div>`;
  $("#sifirla").onclick = () => { if (confirm("Bütün ilerleme, tekrar defteri ve sınav geçmişi silinsin mi? Bu geri alınamaz.")) { try { localStorage.removeItem("dersSitesi:sql:v1"); } catch (_) {} location.hash = "#/"; location.reload(); } };
  return null;
}
