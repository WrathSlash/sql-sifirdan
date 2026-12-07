// Arama: bütün derslerin dökümünde (her cümle videodaki saniyesiyle) "bu konu nerede anlatılmıştı?" → tıkla, video o saniyede açılsın
import { Y, K, KB, $, kacis, iki, sureYaz, zaman, sadelestir, gecis } from "../ortak.js";

export async function aramaSayfasi(main, q) {
  $("#arama-kutu").value = q;
  const n = gecis, Z = await zaman();
  if (n !== gecis) return null;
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
  // 2026-12-07 denetim: eskisi her terimi HTML'de ilk geçtiği yere sarıyordu; ikinci terim önceki <mark> etiketinin içine
  // düşüp bozuk HTML üretiyordu ("sat ar" → "<m<mark>ar</mark>k>…"). Artık bütün geçişler sade metinde aralık olarak bulunur,
  // çakışanlar birleşir, HTML özgün metinden parça parça kurulur.
  const vurgula = (m) => {
    const s = sadelestir(m);
    if (s.length !== m.length) return kacis(m);   // harf sayısı değişmişse (ör. birleşik aksan) konum güvenilmez: vurgusuz
    const ar = [];
    for (const t of terimler) for (let i = s.indexOf(t); i >= 0; i = s.indexOf(t, i + t.length)) ar.push([i, i + t.length]);
    ar.sort((x, y) => x[0] - y[0]);
    const bir = [];
    for (const r of ar) { const son = bir.at(-1); if (son && r[0] <= son[1]) son[1] = Math.max(son[1], r[1]); else bir.push([...r]); }
    let h = "", k = 0;
    for (const [a, b] of bir) { h += kacis(m.slice(k, a)) + `<mark>${kacis(m.slice(a, b))}</mark>`; k = b; }
    return h + kacis(m.slice(k));
  };
  main.innerHTML = `<h1>Arama: “${kacis(q)}”</h1>
    <p class="soluk">${!terimler.length ? "En az 2 harflik bir kelime yaz." : sonuc.length ? `${new Set(sonuc.map((x) => x.d.no)).size} derste ${sonuc.length} yerde geçiyor.${goster.length < sonuc.length ? ` Aşağıda ${goster.length} tanesi var (her dersten en çok 4); daraltmak için bir kelime daha ekle.` : ""} Tıkla: video o saniyeden açılır.` : `Hiçbir derste bulunamadı. Daha kısa ya da farklı bir kelime dene${KB.arama_ornek ? ` (ör. ${kacis(KB.arama_ornek)})` : ""}.`}</p>
    <div class="arama-sonuc">${goster.map(({ d, c }) => `<a href="${Y}/ders/${d.no}?t=${Math.floor(c.t)}"><div>${vurgula(c.m)}</div><div class="yer">Ders ${iki(d.no)}, ${kacis(d.baslik)}<span class="zaman">${sureYaz(c.t)}</span></div></a>`).join("")}</div>`;
  return null;
}
