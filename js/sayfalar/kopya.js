// Kopya kağıdı: kursa özel içerik ayrı dosyada (kurslar/<kurs>/kopya.html, site-kur.py üretir); yazdırılabilir
import { $, KB, gecis } from "../ortak.js";
const icerik = {};
export async function kopyaSayfasi(main) {
  const n = gecis;
  icerik[KB.id] ??= await fetch(`kurslar/${KB.id}/kopya.html`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`Kopya kağıdı yüklenemedi (${r.status}).`))));
  if (n !== gecis) return null;
  main.innerHTML = `<div class="sinav-ust"><h1>Kopya kağıdı</h1><button class="yazdirma" id="yazdir">Yazdır</button></div>
    <p class="soluk yazdirma">Sınavdan önceki gün önce bakmadan kendin yaz, sonra buradan kontrol et.</p>${icerik[KB.id]}`;
  $("#yazdir").onclick = () => window.print();   // satır içi onclick CSP'ye takılır
  return null;
}
