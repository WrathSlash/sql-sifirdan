// Ek çalışma türleri (2026-12-06): satır sıralama (hocanın sınav cevapları satır satır karışık), hatayı bul, final klasik
// soruları, konu kartları. İçerik araclar/ek-icerik.py ile üretilip gerçek HR verisiyle iki kez doğrulandı (hr-veri + bu motor).
import { $, durum, kaydet, kacis, md, iki, sonucHtml, motorBekle, motor, deftereEkle, karistir, isaretle } from "../ortak.js";
import { alistirmaKart, testKart } from "./alistirma.js";

export const ekCozuldu = (tur, id) => !!durum.ek[`${tur}:${id}`];
const cozuldu = (tur, id) => { durum.ek[`${tur}:${id}`] = true; isaretle(); kaydet(); };

// ---------- satır sıralama: satırlara tıkla → cevaba ekle; cevaptaki satıra tıkla → geri al ----------
export function siralamaKart(kap, p, sayac, sec = {}) {
  const havuzIlk = karistir([...p.satirlar.map((s, i) => ({ s, i })), ...(p.celdirici ? [{ s: p.celdirici.satir, i: -1 }] : [])]);
  let havuz = [...havuzIlk], cevap = [];
  kap.innerHTML = `
    <div class="adim-say">${kacis(sayac)}, Ders ${iki(p.ders)}${ekCozuldu("parsons", p.id) ? ' <span class="cozuldu">Çözüldü</span>' : ""}</div>
    <div class="soru">${md(p.soru)}</div>
    <p class="soluk kucuk-yazi" style="margin-top:0">Hocanın cevabının ${p.satirlar.length} satırı karışık verildi.${p.celdirici ? " Aralarında bir tuzak satır var, onu kullanma." : ""} Bir satıra tıklarsan cevaba eklenir, cevaptaki satıra tıklarsan geri döner.</p>
    <div class="parsons">
      <div><div class="kutu-baslik" id="h-havuz-${p.id}">Karışık satırlar</div><div class="satir-kutu havuz" role="group" aria-labelledby="h-havuz-${p.id}"></div></div>
      <div><div class="kutu-baslik" id="h-cevap-${p.id}">Senin sıran</div><div class="satir-kutu cevap-kutu" role="group" aria-labelledby="h-cevap-${p.id}"></div></div>
    </div>
    <div class="dugmeler"><button class="yesil kontrol">Kontrol et</button><button class="kucuk sifirla">Baştan diz</button><button class="kucuk cevap-btn">Hocanın cevabı</button></div>
    <div class="geri-bildirim" aria-live="polite"></div><div class="sonuc-alan"></div>
    <div class="cevap" hidden><div class="soluk">Hocanın sınav cevabı:</div><div class="cevap-kod">${kacis(p.satirlar.join("\n"))}</div>
      ${p.celdirici ? `<p class="soluk">Tuzak satır: <code>${kacis(p.celdirici.satir)}</code> (${kacis(p.celdirici.neden)}).</p>` : ""}</div>`;
  const ciz = () => {
    const satir = (x, j, yer) => `<button data-yer="${yer}" data-j="${j}">${yer === "c" ? `<span class="sira-no">${j + 1}</span>` : ""}${kacis(x.s)}</button>`;
    $(".havuz", kap).innerHTML = havuz.map((x, j) => satir(x, j, "h")).join("") || '<span class="bos-not">Bütün satırları kullandın.</span>';
    $(".cevap-kutu", kap).innerHTML = cevap.map((x, j) => satir(x, j, "c")).join("") || '<span class="bos-not">Buraya ilk satırdan başlayarak diz.</span>';
  };
  ciz();
  kap.querySelector(".parsons").addEventListener("click", (e) => {
    const b = e.target.closest("[data-yer]"); if (!b) return;
    const j = +b.dataset.j;
    if (b.dataset.yer === "h") cevap.push(...havuz.splice(j, 1)); else havuz.push(...cevap.splice(j, 1));
    ciz();
    const hedef = $(b.dataset.yer === "h" ? ".havuz button" : ".cevap-kutu button", kap) || $(".kontrol", kap); hedef.focus();
  });
  $(".sifirla", kap).onclick = () => { havuz = [...havuzIlk]; cevap = []; ciz(); $(".geri-bildirim", kap).innerHTML = ""; $(".sonuc-alan", kap).innerHTML = ""; };
  let cevapGoruldu = false;
  $(".cevap-btn", kap).onclick = () => { $(".cevap", kap).hidden = false; cevapGoruldu = true; if (!ekCozuldu("parsons", p.id)) deftereEkle("parsons", p.id); };
  $(".kontrol", kap).onclick = async () => {
    await motorBekle();
    const yaz = (sinif, m) => { $(".geri-bildirim", kap).innerHTML = `<div class="mesaj ${sinif}">${m}</div>`; };
    if (!cevap.length) return yaz("yanlis", "Önce satırları diz.");
    const tuzak = cevap.find((x) => x.i === -1), tam = !tuzak && cevap.length === p.satirlar.length;
    const r = tam ? motor.calistir(cevap.map((x) => x.s).join("\n")) : null;   // eksik/tuzaklı dizilim çalıştırılmaz (kafa karıştıran ikinci hata çıkmasın)
    $(".sonuc-alan", kap).innerHTML = r ? sonucHtml(r) : "";
    let dogru = false, yakin = false;
    if (tuzak) yaz("yanlis", `Tuzak satırı kullandın: <code>${kacis(tuzak.s)}</code>. Neden yanlış: ${kacis(p.celdirici.neden)}.`);
    else if (cevap.length < p.satirlar.length) yaz("yanlis", `Eksik: ${p.satirlar.length} satırın hepsi kullanılmalı (şu an ${cevap.length}).`);
    else if (r.hata) yaz("yanlis", "Bu sıra Oracle'da hata verir. Kırmızı mesajı oku: hangi kısım yerinde değil?");
    else {
      const k = motor.karsilastir(r, motor.calistir(p.satirlar.join("\n")), p.sirali);
      // Sonuç aynı olsa da hocanın sırası esas (2026-12-06 denetim: AND satırı WHERE'den önce gelince ON'a bağlanıyor,
      // iki JOIN ya da iki sütun yer değiştiriyordu, hepsine "Doğru sıra" deniyordu).
      const fark = cevap.findIndex((x, j) => x.s !== p.satirlar[j]);
      if (k.dogru && fark >= 0) {
        yakin = true;
        yaz("ipucu", `Bu sıra da çalışıyor ve sonuç aynı çıkıyor, ama hocanın sırası değil: ${fark + 1}. satırdan sonrası farklı. Sınavda hocanın sırasıyla yaz, bir daha dene.`);
      } else { dogru = k.dogru; yaz(dogru ? "dogru" : "yanlis", dogru ? "Doğru sıra. Yazım sırası: SELECT, FROM, JOIN … ON, WHERE, GROUP BY, HAVING, ORDER BY." : kacis(k.mesaj)); }
    }
    if (dogru && !cevapGoruldu) cozuldu("parsons", p.id);
    else if (!dogru && !yakin) deftereEkle("parsons", p.id);
    if (!yakin) sec.sonuc?.(dogru && !cevapGoruldu);   // hocanın sırası değilse tekrar modunda da yeniden denesin; cevaba bakıp dizmek tekrarda ilerleme sayılmaz
  };
}

// ---------- hatayı bul: bozuk sorgu editörde hazır; çalıştır, hatayı gör, düzelt ----------
export function hatabulKart(kap, h, sayac, sec = {}) {
  const ipucu = h.tur === "hata" ? "Önce olduğu gibi çalıştır: Oracle'ın mesajı yeri gösteriyor." : `Çalıştır. Mesaj çıkmaz ama sonuç yanlış (${h.mesaj}). Bu hatayı Oracle göstermez, senin fark etmen gerekir.`;
  alistirmaKart(kap, { id: h.id, soru: `İstenen: ${h.soru} Bu sorgu yanlış. Bul ve düzelt.`, ipucu, cevap: h.cevap, sirali: h.sirali, aciklama: h.aciklama },
    `${sayac}, ${h.tur === "hata" ? "hata mesajı veriyor" : "sessiz hata"}`, { ...sec, tur: "hatabul", baslangic: h.bozuk });
}

// ---------- final klasik soruları ----------
export function finalKart(kap, f, sayac, sec = {}) {
  alistirmaKart(kap, { id: f.id, soru: f.soru, ipucu: f.ipucu, cevap: f.cevap, sirali: f.sirali }, `${sayac}, ${f.satir} satır çıkmalı`, { ...sec, tur: "final" });
}

// ---------- konu kartı: önce kendin hatırla, sonra çevir ve dürüstçe işaretle ----------
export function konuKart(kap, k, sayac, sec = {}) {
  kap.innerHTML = `
    <div class="adim-say">${kacis(sayac)}${ekCozuldu("kart", k.id) ? ' <span class="cozuldu">Bildin</span>' : ""}</div>
    <button class="kart-cevir" aria-live="polite"><span><span class="konu">${kacis(k.konu)}</span>${md(k.on)}</span></button>
    <div class="dugmeler"><span class="soluk kucuk-yazi">Önce cevabı aklından söyle, sonra karta tıkla.</span></div>`;
  const kart = $(".kart-cevir", kap);
  kart.onclick = () => {
    if (kart.classList.contains("arka")) return;
    kart.classList.add("arka"); kart.innerHTML = `<span><span class="konu">${kacis(k.konu)}: ${md(k.on)}</span>${md(k.arka)}</span>`;
    $(".dugmeler", kap).innerHTML = `<button class="yesil bildim">Bildim</button><button class="bilemedim">Bilemedim</button>`;
    $(".bildim", kap).onclick = () => { cozuldu("kart", k.id); bitir(true); };
    $(".bilemedim", kap).onclick = () => { deftereEkle("kart", k.id); bitir(false); };
    $(".bildim", kap).focus();
  };
  const bitir = (ok) => {
    $(".dugmeler", kap).innerHTML = `<span class="soluk">${ok ? "Güzel." : "Tekrar defterine eklendi, yarın yeniden sorulacak."}</span>`;
    sec.sonuc?.(ok);
  };
}

// Tekrar defterindeki bir öğeyi türüne göre çizer
export function ogeKart(kap, tur, o, sayac, sec = {}) {
  if (tur === "test") testKart(kap, o, sayac, sec);
  else if (tur === "parsons") siralamaKart(kap, o, sayac, sec);
  else if (tur === "hatabul") hatabulKart(kap, o, sayac, sec);
  else if (tur === "final") finalKart(kap, o, sayac, sec);
  else if (tur === "kart") konuKart(kap, o, sayac, sec);
  else if (tur === "sinav") alistirmaKart(kap, { ...o, ipucu: "" }, sayac, { ...sec, tur: "sinav" });
  else alistirmaKart(kap, { ...o, ipucu: o.ipucu || "" }, sayac, sec);
}
