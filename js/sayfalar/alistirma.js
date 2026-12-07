// Alıştırma ve test kartları (her yerde aynı bileşen) + Alıştırma merkezi (sekmeler: video alıştırmaları, satır sıralama,
// hatayı bul, final soruları, konu kartları)
import { Y, K, KB, $, durum, kaydet, kacis, md, iki, sonucHtml, editorBagla, kontrolEt, deftereEkle, motorBekle, motor, semaDugmesi, isaretle, sekmeKur, karistir, sikSirasi } from "../ortak.js";
import { siralamaKart, hatabulKart, finalKart, konuKart, ekCozuldu } from "./ek.js";

// a: {id, ders?, soru, ipucu, cevap, sirali, aciklama?}
// sec: sonuc(dogru) (tekrar sayfası için), tur (defter türü; varsayılan "alistirma"), baslangic (editöre hazır yazı)
export function alistirmaKart(kap, a, sayac, sec = {}) {
  const tur = sec.tur || "alistirma";
  const depo = tur === "alistirma" ? durum.alistirma : durum.ek, anahtar = tur === "alistirma" ? a.id : `${tur}:${a.id}`;
  const cozuldu = depo[anahtar];
  kap.innerHTML = `
    <div class="adim-say">${kacis(sayac)}${a.ders !== undefined ? `, Ders ${iki(a.ders)}` : ""} ${cozuldu ? '<span class="cozuldu">Çözüldü</span>' : ""}</div>
    <div class="soru">${md(a.soru)}</div>
    ${a.ipucu ? `<button class="kucuk ipucu-btn">İpucu</button><div class="ipucu-kutu" hidden>${md(a.ipucu)}</div>` : ""}
    <textarea class="editor" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="SELECT …&#10;FROM …" aria-label="SQL sorgun">${kacis(sec.baslangic || "")}</textarea>
    <div class="dugmeler">
      <button class="ana calistir">Çalıştır</button>
      <button class="yesil kontrol">Kontrol et</button>
      <button class="kucuk cevap-btn">Cevabı göster</button>
      <button class="kucuk sema-btn" title="Tablolar ve sütunlar">Şema</button>
    </div>
    <div class="geri-bildirim" aria-live="polite"></div><div class="sonuc-alan"></div>
    <div class="cevap" hidden><div class="soluk">Örnek cevap (başka doğru yazımlar da olabilir):</div><div class="cevap-kod">${kacis(a.cevap)}</div>
      ${a.aciklama ? `<p>${md(a.aciklama)}</p>` : ""}</div>`;
  const ta = $("textarea", kap);
  let cevapGoruldu = false;
  const calistir = async () => { await motorBekle(); $(".sonuc-alan", kap).innerHTML = sonucHtml(motor.calistir(ta.value)); };
  editorBagla(ta, calistir);
  $(".calistir", kap).onclick = calistir;
  $(".kontrol", kap).onclick = async () => {
    const { r, k } = await kontrolEt(ta.value, a.cevap, a.sirali);
    $(".sonuc-alan", kap).innerHTML = sonucHtml(r);
    $(".geri-bildirim", kap).innerHTML = `<div class="mesaj ${k.dogru ? "dogru" : "yanlis"}">${kacis(k.mesaj)}</div>${k.dogru && a.aciklama ? `<p>${md(a.aciklama)}</p>` : ""}`;
    if (k.dogru) { isaretle(); if (!cevapGoruldu) { depo[anahtar] = true; kaydet(); } }
    else if (ta.value.trim() && !r.hata) deftereEkle(tur, a.id);   // mantık hatası → tekrar defterine
    sec.sonuc?.(k.dogru && !cevapGoruldu);   // 2026-12-07: cevaba bakıp yazmak tekrarda "aralık uzadı" sayılmasın
  };
  $(".cevap-btn", kap).onclick = () => { $(".cevap", kap).hidden = false; cevapGoruldu = true; if (!depo[anahtar]) deftereEkle(tur, a.id); };
  $(".sema-btn", kap).onclick = semaDugmesi;
  if ($(".ipucu-btn", kap)) $(".ipucu-btn", kap).onclick = () => { $(".ipucu-kutu", kap).hidden = false; };
}

// t: {id, ders, soru, secenekler, dogru, aciklama}
export function testKart(kap, t, sayac, sec = {}) {
  const sira = sikSirasi(t);
  const ciz = (secim) => {
    kap.innerHTML = `<div class="adim-say">${kacis(sayac)}, Ders ${iki(t.ders)}</div><div class="soru">${md(t.soru)}</div>`
      + sira.map((s) => `<button class="secenek ${secim === null ? "" : s === t.dogru ? "dogru" : s === secim ? "yanlis" : ""}" data-s="${s}" ${secim !== null ? "disabled" : ""}>${md(t.secenekler[s])}</button>`).join("")
      + (secim !== null ? `<div class="mesaj ${secim === t.dogru ? "dogru" : "yanlis"}">${secim === t.dogru ? "Doğru." : "Olmadı."} ${md(t.aciklama || "")}</div>` : "");
    kap.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => {
      const s = +b.dataset.s, ok = s === t.dogru;
      durum.testler[t.id] = ok; if (!ok) deftereEkle("test", t.id); isaretle(); kaydet();
      sec.sonuc?.(ok); ciz(s);
    });
  };
  ciz(null);
}

// ---------- Alıştırma merkezi ----------
// Tür açıklaması: kursa özel metin katalog.json "alistirma_aciklama"dan, yoksa aşağıdaki genel metin.
const TURLER = [
  { ad: "video", yazi: "Video alıştırmaları", liste: () => K.alistirmalar, cozuldu: (a) => !!durum.alistirma[a.id], ciz: alistirmaKart,
    aciklama: "Videolardaki dur ve dene soruları." },
  { ad: "siralama", yazi: "Satır sıralama", liste: () => K.parsons || [], cozuldu: (p) => ekCozuldu("parsons", p.id), ciz: siralamaKart,
    aciklama: "Doğru cevabın satırları karışık verildi. Doğru sıraya diz." },
  { ad: "hatabul", yazi: "Hatayı bul", liste: () => K.hatabul || [], cozuldu: (h) => ekCozuldu("hatabul", h.id), ciz: hatabulKart,
    aciklama: "Her soruda sık yapılan bir hata var. Bul ve düzelt." },
  { ad: "final", yazi: "Final soruları", liste: () => K.final || [], cozuldu: (f) => ekCozuldu("final", f.id), ciz: finalKart,
    aciklama: "Final sınavının soru tipinde yeni sorular." },
  { ad: "kart", yazi: "Konu kartları", liste: () => K.kartlar || [], cozuldu: (k) => ekCozuldu("kart", k.id), ciz: konuKart,
    aciklama: "Kopya kağıdındaki kurallar soru-cevap kartı olarak. Bilemediklerin Tekrar'a düşer ve aralıklı olarak geri gelir." },
];

export function alistirmaSayfasi(main, q) {
  const turler = TURLER.filter((t) => (t.liste() || []).length);   // kursta sorusu olmayan tür sekme olarak çıkmaz
  if (!turler.length) {
    main.innerHTML = `<div class="kart bos-sayfa"><h1>Alıştırma</h1><p class="soluk">Bu kursta henüz alıştırma yok. Dersler eklendikçe burada çıkacak.</p><a class="dugme ana" href="${Y}">Kurs sayfasına dön</a></div>`;
    return null;
  }
  const ilk = turler.find((t) => t.ad === q.get("tur"))?.ad || turler[0].ad;
  main.innerHTML = `
    <div class="sayfa-bas"><h1>Alıştırma</h1>
    <p class="soluk">Yanlış yaptıkların ve cevabına baktıkların Tekrar'a düşer.</p></div>
    <div class="sekmeler alt-sekmeler" role="tablist" aria-label="Alıştırma türleri">
      ${turler.map((t) => `<button role="tab" id="ak-${t.ad}" data-sekme="${t.ad}" aria-controls="ap-${t.ad}" aria-selected="${t.ad === ilk}">${t.yazi}<span class="say">${t.liste().length}</span></button>`).join("")}
    </div>
    ${turler.map((t) => `<div role="tabpanel" id="ap-${t.ad}" aria-labelledby="ak-${t.ad}" hidden></div>`).join("")}`;
  const cizildi = new Set();
  sekmeKur($(".alt-sekmeler", main), (ad) => {
    history.replaceState(null, "", `${Y}/alistirma${ad === "video" ? (q.get("ders") ? `?ders=${encodeURIComponent(q.get("ders"))}` : "") : `?tur=${ad}`}`);
    if (cizildi.has(ad)) return; cizildi.add(ad);
    gezgin($(`#ap-${ad}`), TURLER.find((t) => t.ad === ad), ad === "video" ? q.get("ders") : null);
  });
  return null;
}

// Bir türün listesinde ileri-geri gezinme (+ video alıştırmalarında ders filtresi, kartlarda konu filtresi)
function gezgin(pan, T, dersFiltre) {
  let filtre = dersFiltre ?? "hepsi", sira = 0, karisik = null;
  const tum = T.liste();
  const secenekler = T.ad === "video"
    ? [...new Set(tum.map((a) => a.ders))].map((n) => `<option value="${n}">Ders ${iki(n)}, ${kacis(K.dersler.find((d) => d.no === n).baslik)}</option>`).join("")
    : T.ad === "kart" ? [...new Set(tum.map((k) => k.konu))].map((k) => `<option value="${kacis(k)}">${kacis(k)}</option>`).join("") : "";
  const cozulenYazi = () => `${tum.filter(T.cozuldu).length}/${tum.length} ${T.ad === "kart" ? "kart bilindi" : "çözüldü"}`;
  pan.innerHTML = `<p class="soluk" style="margin-top:0">${kacis(KB.alistirma_aciklama?.[T.ad] || T.aciklama)}</p>
    <div class="filtre">
      <select class="g-filtre" aria-label="Filtre">
        <option value="hepsi">Hepsi (${tum.length})</option><option value="cozulmemis">${T.ad === "kart" ? "Henüz bilmediklerim" : "Çözmediklerim"}</option>
        ${T.ad === "kart" ? `<option value="karisik">Karışık sıra</option>` : ""}${secenekler}
      </select>
      <button class="kucuk g-onceki">Önceki</button><span class="adim-say g-sayac"></span><button class="kucuk g-sonraki">Sonraki</button>
      <span class="soluk kucuk-yazi sayac-cozulen" style="margin-left:auto"></span>
    </div>
    <div class="g-kart"></div>`;
  const sel = $(".g-filtre", pan);
  sel.value = [...sel.options].some((o) => o.value === String(filtre)) ? String(filtre) : "hepsi";
  filtre = sel.value;
  const liste = () => {
    if (filtre === "hepsi") return tum;
    if (filtre === "cozulmemis") return tum.filter((x) => !T.cozuldu(x));
    if (filtre === "karisik") return (karisik ??= karistir(tum));
    return tum.filter((x) => (T.ad === "video" ? String(x.ders) === filtre : x.konu === filtre));
  };
  const goster = () => {
    $(".sayac-cozulen", pan).textContent = cozulenYazi();
    const l = liste();
    // 2026-12-07 denetim: uçta "Önceki/Sonraki" kartı yeniden çizip editöre yazılanı siliyordu → uçlarda düğme kapalı
    $(".g-onceki", pan).disabled = !l.length || sira <= 0; $(".g-sonraki", pan).disabled = !l.length || sira >= l.length - 1;
    if (!l.length) { $(".g-kart", pan).innerHTML = `<div class="kart">Bu seçimde soru yok.${filtre === "cozulmemis" ? " Hepsini bitirmişsin." : ""}</div>`; $(".g-sayac", pan).textContent = ""; return; }
    sira = Math.max(0, Math.min(sira, l.length - 1));
    $(".g-onceki", pan).disabled = sira <= 0; $(".g-sonraki", pan).disabled = sira >= l.length - 1;
    $(".g-sayac", pan).textContent = `${sira + 1}/${l.length}`;
    const div = document.createElement("div"); if (T.ad !== "kart") div.className = "kart"; $(".g-kart", pan).replaceChildren(div);
    T.ciz(div, l[sira], `${sira + 1}/${l.length}`, { sonuc: () => { $(".sayac-cozulen", pan).textContent = cozulenYazi(); } });
  };
  sel.onchange = (e) => { filtre = e.target.value; sira = 0; goster(); };
  const odakKoru = (b, o) => { if (b.disabled) $(o, pan).focus(); };   // kapanan düğmeden odak düşmesin
  $(".g-onceki", pan).onclick = (e) => { if (sira > 0) { sira--; goster(); odakKoru(e.currentTarget, ".g-sonraki"); } };
  $(".g-sonraki", pan).onclick = (e) => { if (sira < liste().length - 1) { sira++; goster(); odakKoru(e.currentTarget, ".g-onceki"); } };
  goster();
}
