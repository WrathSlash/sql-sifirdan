// Kopya kağıdı: kursa özel içerik ayrı dosyada (kurslar/sql/kopya.html); yazdırılabilir
let icerik = null;
export async function kopyaSayfasi(main) {
  icerik ??= await fetch("kurslar/sql/kopya.html").then((r) => r.text());
  main.innerHTML = `<div class="sinav-ust"><h1>🗒️ Kopya kağıdı</h1><button class="yazdirma" onclick="window.print()">🖨️ Yazdır</button></div>
    <p class="soluk yazdirma">Sınavdan önceki gün: önce <b>bakmadan</b> kendin yaz, sonra buradan kontrol et.</p>${icerik}`;
  return null;
}
