// Kopya kağıdı: kursa özel içerik ayrı dosyada (kurslar/sql/kopya.html, site-kur.py üretir); yazdırılabilir
import { $ } from "../ortak.js";
let icerik = null;
export async function kopyaSayfasi(main) {
  icerik ??= await fetch("kurslar/sql/kopya.html").then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))));
  main.innerHTML = `<div class="sinav-ust"><h1>Kopya kağıdı</h1><button class="yazdirma" id="yazdir">Yazdır</button></div>
    <p class="soluk yazdirma">Sınavdan önceki gün önce bakmadan kendin yaz, sonra buradan kontrol et.</p>${icerik}`;
  $("#yazdir").onclick = () => window.print();   // satır içi onclick CSP'ye takılır
  return null;
}
