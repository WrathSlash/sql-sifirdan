// Arama: bütün derslerin dökümünde (her cümle videodaki saniyesiyle) "bu konu nerede anlatılmıştı?" → tıkla, video o saniyede açılsın
import { Y, K, KB, $, kacis, iki, sureYaz, zaman, sadelestir } from "../ortak.js";

export async function aramaSayfasi(main, q) {
  $("#arama-kutu").value = q;
  const Z = await zaman();
  const terimler = sadelestir(q).split(/[ ]+/).filter((x) => x.length > 1);
  const sonuc = [];
  if (terimler.length) {
    for (const d of K.dersler) {
      const z = Z[`ders${iki(d.no)}`]; if (!z) continue;
      for (const c of z.cumleler) {
        const s = sadelestir(c.m);
        if (terimler.every((t) => s.includes(t))) sonuc.push({ d, c, puan: (sadelestir(d.baslik).includes(terimler[0]) ? 2 : 0) + (s.startsWith(terimler[0]) ? 1 : 0) });
      }
    }
  }
  // Ders başlığında geçen terim önce; her dersten en çok 4 cümle (bilgi seli olmasın)
  sonuc.sort((a, b) => b.puan - a.puan || a.d.no - b.d.no || a.c.t - b.c.t);
  const sayac = {}, goster = sonuc.filter((x) => (sayac[x.d.no] = (sayac[x.d.no] || 0) + 1) <= 4).slice(0, 60);
  const vurgula = (m) => {
    let h = kacis(m);
    for (const t of terimler) {
      const s = sadelestir(m); const i = s.indexOf(t);
      if (i >= 0 && s.length === m.length) { const parca = m.slice(i, i + t.length); h = h.replace(kacis(parca), () => `<mark>${kacis(parca)}</mark>`); }
    }
    return h;
  };
  main.innerHTML = `<h1>Arama: "${kacis(q)}"</h1>
    <p class="soluk">${sonuc.length ? `${new Set(sonuc.map((x) => x.d.no)).size} derste ${sonuc.length} yerde geçiyor. Tıkla: video o saniyeden açılır.` : `Hiçbir derste bulunamadı. Daha kısa ya da farklı bir kelime dene${KB.arama_ornek ? ` (ör. ${kacis(KB.arama_ornek)})` : ""}.`}</p>
    <div class="arama-sonuc">${goster.map(({ d, c }) => `<a href="${Y}/ders/${d.no}?t=${Math.floor(c.t)}"><div>${vurgula(c.m)}</div><div class="yer">Ders ${iki(d.no)}, ${kacis(d.baslik)}<span class="zaman">${sureYaz(c.t)}</span></div></a>`).join("")}</div>`;
  return null;
}
