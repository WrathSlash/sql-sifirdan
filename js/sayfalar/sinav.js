// Deneme sınavı: test (dersin mini testlerinden) + sorgu yazma (notlarındaki sorular). Mod: bilgisayar (çalıştırabilirsin) /
// kâğıt (gerçek sınav gibi, çalıştırma yok). Sonuç: puan + konu dökümü + yanlışlar tekrar defterine.
import { Y, K, $, durum, kaydet, kacis, md, iki, sonucHtml, editorBagla, motorHazir, motor, karistir, deftereEkle, semaDugmesi } from "../ortak.js";

const TURLER = { tam: { test: 10, sorgu: 5, dk: 45, ad: "Tam deneme" }, kisa: { test: 5, sorgu: 2, dk: 20, ad: "Kısa deneme" }, final: { test: 0, sorgu: 6, dk: 60, ad: "Final provası" } };
let sinav = null;

export function sinavSayfasi(main) {
  // Sınav sürerken başka sayfaya gidilirse sayaç durur (sonuç yanlış sayfaya yazılmasın); dönünce kaldığı yerden sürer.
  if (sinav && !sinav.bitti) ciz(main); else giris(main);
  return () => { if (sinav) clearInterval(sinav.zaman); };
}

function giris(main) {
  const gecmis = durum.sinavlar.slice(-6).reverse();
  main.innerHTML = `
    <div class="kart">
      <h1>Deneme sınavı</h1>
      <p>Her denemede sorular değişir. <b>Çoktan seçmeliler</b> dersin mini testlerinden, <b>sorgu yazma</b> soruları notlarındaki sınav sorularından gelir. Puan 100 üzerinden.</p>
      <div class="mod-sec">
        <label><input type="radio" name="tur" value="tam" checked><b>Tam deneme</b><br><span class="soluk">10 test ve 5 sorgu, 45 dakika</span></label>
        <label><input type="radio" name="tur" value="kisa"><b>Kısa deneme</b><br><span class="soluk">5 test ve 2 sorgu, 20 dakika</span></label>
        <label><input type="radio" name="tur" value="final"><b>Final provası</b><br><span class="soluk">Yalnız klasik soru: 6 sorgu yazma, 60 dakika</span></label>
      </div>
      <div class="mod-sec">
        <label><input type="radio" name="mod" value="bilgisayar" checked><b>Bilgisayar modu</b><br><span class="soluk">Sorguyu çalıştırıp sonucu görebilirsin (laboratuvar sınavı gibi).</span></label>
        <label><input type="radio" name="mod" value="kagit"><b>Kâğıt modu</b><br><span class="soluk">Çalıştırma yok. Yazılı sınavdaki gibi kafanda çözersin.</span></label>
      </div>
      <button class="ana" id="sinav-basla">Sınavı başlat</button>
      ${gecmis.length ? `<h3 style="margin-top:20px">Önceki denemelerin</h3><ul>${gecmis.map((s) => `<li><b>${s.puan}</b> puan, ${new Date(s.tarih).toLocaleString("tr-TR")}${s.tur ? `, ${(TURLER[s.tur]?.ad || "").toLocaleLowerCase("tr")}` : ""}${s.mod === "kagit" ? ", kâğıt modu" : ""}</li>`).join("")}</ul>` : ""}
    </div>`;
  $("#sinav-basla").onclick = () => {
    const tur = main.querySelector('input[name="tur"]:checked').value, mod = main.querySelector('input[name="mod"]:checked').value, T = TURLER[tur];
    sinav = {
      tur, mod,
      test: karistir(K.testler).slice(0, T.test).map((t) => ({ ...t, secim: null, sira: karistir(t.secenekler.map((_, i) => i)) })),
      // Final provası: en az yarısı yeni final sorularından (hocanın tarzında), kalanı hocanın sınav sorularından
      sorgu: (tur === "final" ? karistir([...karistir(K.final || []).slice(0, Math.ceil(T.sorgu / 2)), ...karistir(K.sinav).slice(0, Math.floor(T.sorgu / 2))])
        : karistir(K.sinav).slice(0, T.sorgu)).map((s) => ({ ...s, yazi: "" })),
      bitis: Date.now() + T.dk * 60 * 1000, adim: 0, bitti: false,
    };
    ciz(main);
  };
}

function ciz(main) {
  const toplam = sinav.test.length + sinav.sorgu.length, i = sinav.adim;
  let govde;
  if (i < sinav.test.length) {
    const t = sinav.test[i];
    govde = `<div class="soluk">Test, ${Math.round(puanlar().test)} puan</div><div class="soru">${md(t.soru)}</div>`
      + t.sira.map((s) => `<button class="secenek ${t.secim === s ? "secildi" : ""}" data-s="${s}">${md(t.secenekler[s])}</button>`).join("");
  } else {
    const s = sinav.sorgu[i - sinav.test.length];
    govde = `<div class="soluk">Sorgu yaz, ${Math.round(puanlar().sorgu)} puan</div><div class="soru">${kacis(s.soru)}</div>
      <textarea class="editor" id="sinav-editor" spellcheck="false" autocapitalize="off" aria-label="Cevabın">${kacis(s.yazi)}</textarea>
      <div class="dugmeler">${sinav.mod === "bilgisayar" ? `<button class="ana" id="sinav-calistir">Çalıştır (Ctrl+Enter)</button>` : ""}
        <button class="kucuk" id="sinav-sema">Şema</button>
        <span class="soluk">${sinav.mod === "bilgisayar" ? "Sonucu görebilirsin; doğruluk sınav sonunda puanlanır." : "Kâğıt modu: çalıştırma yok."}</span></div><div id="sinav-sonuc"></div>`;
  }
  main.innerHTML = `
    <div class="sinav-ust"><span class="adim-say">${TURLER[sinav.tur].ad}, soru ${i + 1}/${toplam}</span><span class="sure" id="sinav-sure" aria-live="off"></span></div>
    <div class="kart">${govde}
      <div class="dugmeler" style="margin-top:18px">
        <button id="sinav-geri" ${i === 0 ? "disabled" : ""}>Önceki</button>
        ${i < toplam - 1 ? `<button class="ana" id="sinav-ileri">Sonraki</button>` : `<button class="yesil" id="sinav-bitir">Sınavı bitir ve puanla</button>`}
        <span style="flex:1"></span><span class="soluk">Boş: ${bosSayisi()}</span>
      </div>
    </div>`;
  main.querySelectorAll(".secenek").forEach((b) => b.onclick = () => { sinav.test[i].secim = +b.dataset.s; ciz(main); });
  const ta = $("#sinav-editor");
  if (ta) {
    const s = sinav.sorgu[i - sinav.test.length];
    ta.oninput = () => { s.yazi = ta.value; };
    const calistir = async () => { if (sinav.mod !== "bilgisayar") return; await motorHazir; s.yazi = ta.value; $("#sinav-sonuc").innerHTML = sonucHtml(motor.calistir(ta.value)); };
    if ($("#sinav-calistir")) $("#sinav-calistir").onclick = calistir;
    editorBagla(ta, calistir);
    $("#sinav-sema").onclick = semaDugmesi;
    ta.focus();
  }
  $("#sinav-geri").onclick = () => { sinav.adim--; ciz(main); };
  if ($("#sinav-ileri")) $("#sinav-ileri").onclick = () => { sinav.adim++; ciz(main); };
  if ($("#sinav-bitir")) $("#sinav-bitir").onclick = () => { if (confirm(bosSayisi() ? `${bosSayisi()} boş soru var. Yine de bitirelim mi?` : "Sınavı bitirip puanlayalım mı?")) bitir(main); };
  clearInterval(sinav.zaman);
  const sure = () => {
    const k = Math.max(0, Math.round((sinav.bitis - Date.now()) / 1000));
    const el = $("#sinav-sure"); if (el) { el.textContent = `${iki(Math.floor(k / 60))}:${iki(k % 60)}`; el.style.color = k < 300 ? "var(--yanlis)" : ""; }
    if (k === 0) bitir(main);
  };
  sure(); sinav.zaman = setInterval(sure, 1000);
}

const puanlar = () => { const T = sinav.test.length, S = sinav.sorgu.length; const sorguAgirlik = T ? 0.6 : 1; return { test: T ? (100 * (1 - sorguAgirlik)) / T : 0, sorgu: S ? (100 * sorguAgirlik) / S : 0 }; };
const bosSayisi = () => sinav.test.filter((t) => t.secim === null).length + sinav.sorgu.filter((s) => !s.yazi.trim()).length;

async function bitir(main) {
  clearInterval(sinav.zaman); sinav.bitti = true;
  await motorHazir;
  const P = puanlar();
  let puan = 0;
  const konu = {};   // bolum → [alınan, toplam]
  const konuEkle = (dersNo, al, top) => { const b = K.dersler.find((d) => d.no === dersNo)?.bolum || "Final soruları"; konu[b] ??= [0, 0]; konu[b][0] += al; konu[b][1] += top; };
  const donulecek = new Set();
  const testSatir = sinav.test.map((t) => {
    const ok = t.secim === t.dogru; if (ok) puan += P.test; else { donulecek.add(t.ders); deftereEkle("test", t.id); }
    konuEkle(t.ders, ok ? P.test : 0, P.test);
    return `<div class="kart" style="margin-bottom:10px"><div class="soru" style="font-size:17px"><span class="etiket ${ok ? "dogru" : "yanlis"}">${ok ? "Doğru" : "Yanlış"}</span> ${md(t.soru)}</div>
      ${t.secim !== null && !ok ? `<div>Senin cevabın: ${md(t.secenekler[t.secim])}</div>` : t.secim === null ? "<div>Boş bıraktın.</div>" : ""}<div>Doğru: <b>${md(t.secenekler[t.dogru])}</b></div>
      <div class="soluk">${md(t.aciklama || "")} <a href="${Y}/ders/${t.ders}">Ders ${iki(t.ders)}</a></div></div>`;
  }).join("");
  const sorguSatir = sinav.sorgu.map((s) => {
    const r = motor.calistir(s.yazi), ref = motor.calistir(s.cevap);
    const k = s.yazi.trim() ? (r.hata ? { dogru: false, mesaj: r.hata } : motor.karsilastir(r, ref, s.sirali)) : { dogru: false, mesaj: "Boş bırakıldı." };
    const fin = String(s.id).startsWith("fin");
    if (k.dogru) puan += P.sorgu; else { if (!fin) donulecek.add(s.ders); deftereEkle(fin ? "final" : "sinav", s.id); }
    konuEkle(s.ders, k.dogru ? P.sorgu : 0, P.sorgu);
    return `<div class="kart" style="margin-bottom:10px"><div class="soru" style="font-size:17px"><span class="etiket ${k.dogru ? "dogru" : "yanlis"}">${k.dogru ? "Doğru" : "Yanlış"}</span> ${kacis(s.soru)}</div>
      ${s.yazi.trim() ? `<div class="soluk">Senin cevabın:</div><div class="cevap-kod">${kacis(s.yazi)}</div>` : ""}
      ${k.dogru ? "" : `<div class="mesaj yanlis">${kacis(k.mesaj)}</div>`}<div class="soluk">Örnek cevap${fin ? ` (ipucu: ${kacis(s.ipucu)})` : `, <a href="${Y}/ders/${s.ders}">Ders ${iki(s.ders)}</a>`}:</div><div class="cevap-kod">${kacis(s.cevap)}</div></div>`;
  }).join("");
  puan = Math.round(puan);
  durum.sinavlar.push({ tarih: Date.now(), puan, tur: sinav.tur, mod: sinav.mod }); kaydet();
  const donus = [...donulecek].sort((a, b) => a - b).map((n) => K.dersler.find((d) => d.no === n)).filter(Boolean);
  const renk = puan >= 70 ? "var(--dogru)" : puan >= 50 ? "var(--order)" : "var(--yanlis)";
  main.innerHTML = `
    <div class="kart" style="text-align:center"><div class="soluk">${TURLER[sinav.tur].ad}${sinav.mod === "kagit" ? ", kâğıt modu" : ""}. Puanın:</div><div class="puan" style="color:${renk}">${puan}</div>
      <p>${puan >= 85 ? "İyi puan. Yanlışlarına bak, sonra kâğıt modunda bir deneme daha çöz." : puan >= 60 ? "Fena değil. Aşağıdaki derslere dön, sonra bir deneme daha çöz." : "Bu deneme eksikleri gösterdi. Aşağıdaki dersleri bir kez daha izle, sonra yeni bir deneme çöz."}</p>
      <p class="soluk">Yanlışların tekrar defterine eklendi: <a href="${Y}/tekrar">Tekrar</a></p>
      <button class="ana" id="sinav-yeni">Yeni deneme</button></div>
    <div class="kart" style="margin-top:16px"><h3>Konulara göre</h3>
      ${Object.entries(konu).map(([b, [al, top]]) => `<div class="konu-cubuk"><span>${kacis(b)}</span><div class="cubuk"><div style="width:${Math.round(100 * al / top)}%;background:${al / top >= 0.7 ? "var(--dogru)" : al / top >= 0.4 ? "var(--order)" : "var(--yanlis)"}"></div></div><b>%${Math.round(100 * al / top)}</b></div>`).join("")}
      ${donus.length ? `<p style="margin-top:12px"><b>Dönmen gereken dersler:</b> ${donus.map((d) => `<a href="${Y}/ders/${d.no}">Ders ${iki(d.no)}, ${kacis(d.baslik)}</a>`).join(", ")}</p>` : ""}
    </div>
    <h3 style="margin-top:22px">Testler</h3>${testSatir}<h3>Sorgular</h3>${sorguSatir}`;
  $("#sinav-yeni").onclick = () => { sinav = null; giris(main); };
  window.scrollTo(0, 0);
}
