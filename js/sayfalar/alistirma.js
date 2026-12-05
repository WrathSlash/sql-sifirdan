// Alıştırma ve test kartları (her yerde aynı bileşen) + Alıştırmalar sayfası
import { K, $, durum, kaydet, kacis, md, iki, sonucHtml, editorBagla, kontrolEt, deftereEkle, motorHazir, motor, semaDugmesi, isaretle } from "../ortak.js";

// a: {id, ders, soru, ipucu, cevap, sirali}; sec.sonuc(dogru) çağrılır (tekrar sayfası için)
export function alistirmaKart(kap, a, sayac, sec = {}) {
  const cozuldu = durum.alistirma[a.id];
  kap.innerHTML = `
    <div class="adim-say">${kacis(sayac)} · Ders ${iki(a.ders)} ${cozuldu ? '· <span style="color:var(--dogru)">✓ çözüldü</span>' : ""}</div>
    <div class="soru">${md(a.soru)}</div>
    ${a.ipucu ? `<button class="kucuk ipucu-btn">İpucu</button><div class="ipucu-kutu" hidden>${md(a.ipucu)}</div>` : ""}
    <textarea class="editor" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="SELECT …&#10;FROM …" aria-label="SQL sorgun"></textarea>
    <div class="dugmeler">
      <button class="ana calistir">▶ Çalıştır</button>
      <button class="yesil kontrol">Kontrol et</button>
      <button class="kucuk cevap-btn">Cevabı göster</button>
      <button class="kucuk sema-btn" title="Tablolar ve sütunlar">Şema</button>
    </div>
    <div class="geri-bildirim" aria-live="polite"></div><div class="sonuc-alan"></div>
    <div class="cevap" hidden><div class="soluk">Örnek cevap (başka doğru yazımlar da olabilir):</div><div class="cevap-kod">${kacis(a.cevap)}</div></div>`;
  const ta = $("textarea", kap);
  let cevapGoruldu = false;
  const calistir = async () => { await motorHazir; $(".sonuc-alan", kap).innerHTML = sonucHtml(motor.calistir(ta.value)); };
  editorBagla(ta, calistir);
  $(".calistir", kap).onclick = calistir;
  $(".kontrol", kap).onclick = async () => {
    const { r, k } = await kontrolEt(ta.value, a.cevap, a.sirali);
    $(".sonuc-alan", kap).innerHTML = sonucHtml(r);
    $(".geri-bildirim", kap).innerHTML = `<div class="mesaj ${k.dogru ? "dogru" : "yanlis"}">${kacis(k.mesaj)}</div>`;
    if (k.dogru) { isaretle(); if (!cevapGoruldu) { durum.alistirma[a.id] = true; kaydet(); } }
    else if (ta.value.trim() && !r.hata) deftereEkle("alistirma", a.id);   // mantık hatası → tekrar defterine
    sec.sonuc?.(k.dogru);
  };
  $(".cevap-btn", kap).onclick = () => { $(".cevap", kap).hidden = false; if (!durum.alistirma[a.id]) { cevapGoruldu = true; deftereEkle("alistirma", a.id); } };
  $(".sema-btn", kap).onclick = semaDugmesi;
  if ($(".ipucu-btn", kap)) $(".ipucu-btn", kap).onclick = () => { $(".ipucu-kutu", kap).hidden = false; };
}

// t: {id, ders, soru, secenekler, dogru, aciklama}
export function testKart(kap, t, sayac, sec = {}) {
  const sira = t.secenekler.map((_, i) => i);
  const ciz = (secim) => {
    kap.innerHTML = `<div class="adim-say">${kacis(sayac)} · Ders ${iki(t.ders)}</div><div class="soru">${md(t.soru)}</div>`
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

export function alistirmaSayfasi(main, q) {
  let filtre = q.get("ders") ?? "hepsi", sira = 0;
  const dersNo = [...new Set(K.alistirmalar.map((a) => a.ders))];
  main.innerHTML = `
    <div class="sayfa-bas"><h1>Alıştırmalar</h1>
    <p class="soluk">Videolardaki ${K.alistirmalar.length} dur ve dene sorusu. Sonuçlar gerçek HR verisinden gelir; Oracle'da hata veren yazım burada da hata verir. Yanlış yaptıkların Tekrar'a düşer.</p></div>
    <div class="filtre">
      <select id="al-ders" aria-label="Ders seç">
        <option value="hepsi">Bütün alıştırmalar (${K.alistirmalar.length})</option>
        <option value="cozulmemis">Çözmediklerim</option>
        ${dersNo.map((n) => `<option value="${n}">Ders ${iki(n)} · ${kacis(K.dersler.find((d) => d.no === n).baslik)}</option>`).join("")}
      </select>
      <button id="al-onceki" class="kucuk">← Önceki</button><span class="adim-say" id="al-sayac"></span><button id="al-sonraki" class="kucuk">Sonraki →</button>
    </div>
    <div id="al-kart"></div>`;
  $("#al-ders").value = filtre;
  const liste = () => K.alistirmalar.filter((a) => filtre === "hepsi" || (filtre === "cozulmemis" ? !durum.alistirma[a.id] : a.ders === +filtre));
  const goster = () => {
    const l = liste();
    if (!l.length) { $("#al-kart").innerHTML = `<div class="kart">Bu seçimde alıştırma yok. ${filtre === "cozulmemis" ? "Hepsini çözmüşsün." : ""}</div>`; $("#al-sayac").textContent = ""; return; }
    sira = Math.max(0, Math.min(sira, l.length - 1));
    $("#al-sayac").textContent = `${sira + 1} / ${l.length}`;
    const div = document.createElement("div"); div.className = "kart"; $("#al-kart").replaceChildren(div);
    alistirmaKart(div, l[sira], `${sira + 1}/${l.length}`);
  };
  $("#al-ders").onchange = (e) => { filtre = e.target.value; sira = 0; goster(); };
  $("#al-onceki").onclick = () => { sira--; goster(); };
  $("#al-sonraki").onclick = () => { sira++; goster(); };
  goster();
  return null;
}
