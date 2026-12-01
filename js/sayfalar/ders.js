// Ders listesi + ders sayfası (YouTube oynatıcı, döküm, bölümler, "dur ve dene" otomatik durdurma, mini testler, hata bildir)
import { K, $, $$, durum, kaydet, kacis, md, dersAdi, sureYaz, zaman, bildir, modalAc, modalKapat, iki } from "../ortak.js";
import { alistirmaKart, testKart } from "./alistirma.js";

export function dersListesi(main) {
  let h = `<h1>SQL Sıfırdan</h1><p class="soluk">Oracle SQL'i sıfırdan, HR şemasıyla ve gerçek veriyle. Sırayla izle; her dersin sonunda alıştırmaları çöz.</p>`;
  let bolum = null;
  for (const d of K.dersler) {
    if (d.bolum !== bolum) { bolum = d.bolum; h += `<div class="bolum-ad">${kacis(bolum)}</div>`; }
    const k = durum.konum[d.id] || 0, oran = d.sure ? Math.min(1, k / d.sure) : 0;
    const al = K.alistirmalar.filter((a) => a.ders === d.no), cozulen = al.filter((a) => durum.alistirma[a.id]).length;
    h += `<a class="ders-satir" href="#/sql/ders/${d.no}">
      <span class="no">${iki(d.no)}</span>
      <span><span class="ad">${kacis(d.baslik)}</span><br><span class="alt">${kacis(d.alt)}</span></span>
      <span class="sag">${al.length ? `<span title="Çözülen alıştırma">✍️ ${cozulen}/${al.length}</span>` : ""}
        <span>${d.sure ? Math.round(d.sure / 60) + " dk" : ""}</span>
        ${durum.izlendi[d.id] ? '<span class="tik" title="Bitti">✔</span>' : `<span class="mini-cubuk" title="İzlenen kısım"><div style="width:${Math.round(oran * 100)}%"></div></span>`}</span></a>`;
  }
  main.innerHTML = h;
  return null;
}

// ---------- YouTube IFrame API (bir kez yüklenir) ----------
let ytP = null;
const ytHazir = () => (ytP ??= new Promise((coz, red) => {
  if (window.YT?.Player) return coz(window.YT);
  window.onYouTubeIframeAPIReady = () => coz(window.YT);
  const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => red(new Error("YouTube yüklenemedi (internet?)"));
  document.head.appendChild(s);
}));

export async function dersSayfasi(main, no, baslangic) {
  const d = K.dersler.find((x) => x.no === no);
  if (!d) { main.innerHTML = `<div class="kart">Ders bulunamadı. <a href="#/sql">Ders listesi</a></div>`; return null; }
  durum.sonDers = no; kaydet();
  const Z = (await zaman())[`ders${iki(no)}`] || { cumleler: [], bolumler: [], sure: d.sure || 0 };
  const alist = K.alistirmalar.filter((a) => a.ders === no);
  const testler = K.testler.filter((t) => t.ders === no);
  // "dur ve dene" duraklama noktaları: alıştırmanın sahnesindeki "Videoyu durdur ve yaz." cümlesinin sonu
  const durlar = alist.map((a) => {
    const sahne = +a.id.split("-a")[1];
    const c = Z.cumleler.find((x) => x.sahne === sahne && /durdur/i.test(x.m)) || Z.cumleler.find((x) => x.sahne === sahne);
    return c ? { t: c.s, a } : null;
  }).filter(Boolean).sort((x, y) => x.t - y.t);
  const onceki = K.dersler.find((x) => x.no === no - 1), sonraki = K.dersler.find((x) => x.no === no + 1);

  main.innerHTML = `
    <span class="etiket">${dersAdi(no)} · ${kacis(d.bolum)}</span>
    <h1 style="margin-top:8px">${kacis(d.baslik)}</h1>
    <p class="soluk" style="margin-top:-4px">${kacis(d.alt)}</p>
    <div class="ders-izgara">
      <div>
        <div class="oynatici" id="oynatici">${d.youtube ? '<div id="yt"></div>' : `<div class="video-yok"><div>🎬 Bu dersin videosu yükleniyor.<br><span class="soluk">Döküm, alıştırmalar ve testler şimdiden kullanılabilir.</span></div></div>`}</div>
        <div class="video-araclar">
          <button class="kucuk" data-v="geri" title="10 saniye geri">⏪ 10 sn</button>
          <select id="hiz" aria-label="Oynatma hızı">${[1, 1.25, 1.5].map((h) => `<option value="${h}" ${durum.ayar.hiz === h ? "selected" : ""}>${h}×</option>`).join("")}</select>
          <label><input type="checkbox" id="oto-dur" ${durum.ayar.otoDur ? "checked" : ""}> "Dur ve dene"de otomatik durdur</label>
          <span style="flex:1"></span>
          <button class="kucuk" id="hata-bildir" title="Videonun bu anında bir sorun mu var?">⚑ Hata bildir</button>
          <button class="${durum.izlendi[d.id] ? "" : "yesil"}" id="bitti-btn">${durum.izlendi[d.id] ? "✔ Bitti (geri al)" : "✔ Bu dersi bitirdim"}</button>
        </div>
        <div id="dur-alan"></div>
        <div class="kart"><h3>Bu derste öğrendiklerin</h3><ul class="kazanim">${d.kazanimlar.map((k) => `<li>${md(k)}</li>`).join("")}</ul></div>
        ${testler.length ? `<h2 style="margin-top:24px">🧠 Mini testler (${testler.length})</h2><div id="ders-testleri"></div>` : ""}
        ${alist.length ? `<h2 style="margin-top:24px">✍️ Alıştırmalar (${alist.length})</h2><p class="soluk">Videodaki "dur ve dene" soruları. Yaz, <b>Ctrl + Enter</b> ile çalıştır, <b>Kontrol et</b>'e bas.</p><div id="ders-alistirmalari"></div>` : ""}
        <div class="dugmeler" style="margin-top:22px">
          ${onceki ? `<a class="dugme" href="#/sql/ders/${onceki.no}">← ${dersAdi(onceki.no)}</a>` : ""}
          <span style="flex:1"></span>
          ${sonraki ? `<a class="dugme ana" href="#/sql/ders/${sonraki.no}">Sonraki: ${kacis(sonraki.baslik)} →</a>` : `<a class="dugme ana" href="#/sql/sinav">Deneme sınavına geç →</a>`}
        </div>
      </div>
      <aside class="yan-panel" aria-label="Ders dökümü">
        <div class="sekme-bas"><button class="aktif" data-g="dokum">📝 Döküm</button><button data-g="bolum">📑 Bölümler</button></div>
        <div class="dokum" id="dokum"></div>
      </aside>
    </div>`;

  // ---------- döküm / bölümler ----------
  let gorunum = "dokum";
  const dokumCiz = () => {
    $("#dokum").innerHTML = gorunum === "dokum"
      ? Z.cumleler.map((c, i) => `<button data-t="${c.t}" data-i="${i}"><span class="zaman">${sureYaz(c.t)}</span>${kacis(c.m)}</button>`).join("")
      : Z.bolumler.map((b) => `<button class="bolum-btn" data-t="${b.t}"><span class="zaman">${sureYaz(b.t)}</span>${kacis(b.ad)} <span class="tip">${kacis(tipAd(b.tip))}</span></button>`).join("");
  };
  dokumCiz();
  $(".sekme-bas").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (!b) return; gorunum = b.dataset.g; $$(".sekme-bas button").forEach((x) => x.classList.toggle("aktif", x === b)); dokumCiz(); });

  // ---------- testler ve alıştırmalar ----------
  if (testler.length) testler.forEach((t, i) => { const div = document.createElement("div"); div.className = "kart alistirma"; $("#ders-testleri").appendChild(div); testKart(div, t, `${i + 1}/${testler.length}`); });
  if (alist.length) alist.forEach((a, i) => { const div = document.createElement("div"); div.className = "kart alistirma"; div.id = `al-${a.id}`; $("#ders-alistirmalari").appendChild(div); alistirmaKart(div, a, `${i + 1}/${alist.length}`); });

  $("#bitti-btn").onclick = () => { if (durum.izlendi[d.id]) delete durum.izlendi[d.id]; else durum.izlendi[d.id] = true; kaydet(); const b = $("#bitti-btn"); b.textContent = durum.izlendi[d.id] ? "✔ Bitti (geri al)" : "✔ Bu dersi bitirdim"; b.className = durum.izlendi[d.id] ? "" : "yesil"; };
  $("#oto-dur").onchange = (e) => { durum.ayar.otoDur = e.target.checked; kaydet(); };

  // ---------- oynatıcı ----------
  let oyn = null, zamanlayici = null, sonT = baslangic || durum.konum[d.id] || 0, kayitSay = 0;
  const simdi = () => { try { return oyn?.getCurrentTime?.() ?? sonT; } catch (_) { return sonT; } };
  const git = (t) => { if (!oyn) { bildir("Video henüz yüklenmedi; döküm yine de okunabilir."); return; } oyn.seekTo(t, true); oyn.playVideo(); sonT = t; };
  $("#dokum").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) git(+b.dataset.t); });
  $(".video-araclar").addEventListener("click", (e) => { if (e.target.closest('[data-v="geri"]') && oyn) git(Math.max(0, simdi() - 10)); });
  $("#hiz").onchange = (e) => { durum.ayar.hiz = +e.target.value; kaydet(); oyn?.setPlaybackRate?.(durum.ayar.hiz); };
  $("#hata-bildir").onclick = () => hataBildir(d, simdi());

  const durGoster = (dur) => {
    $("#dur-alan").innerHTML = `<div class="dur-kutu" role="region" aria-label="Dur ve dene"><h3>✋ Dur ve dene</h3><div id="dur-kart"></div>
      <div class="dugmeler"><button class="ana" id="dur-devam">▶ Videoya devam et (cevabı gösterir)</button></div></div>`;
    alistirmaKart($("#dur-kart"), dur.a, "Videodaki soru", { cerceve: false });
    $("#dur-devam").onclick = () => { $("#dur-alan").innerHTML = ""; oyn?.playVideo(); };
    $("#dur-alan").scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => $("#dur-kart textarea")?.focus(), 300);
  };
  let simdikiI = -1;
  const tik = () => {
    const t = simdi();
    // döküm vurgusu
    let i = -1; for (let j = 0; j < Z.cumleler.length && Z.cumleler[j].t <= t + 0.05; j++) i = j;
    if (i !== simdikiI && gorunum === "dokum") {
      $("#dokum .simdi")?.classList.remove("simdi");
      const b = $(`#dokum [data-i="${i}"]`); if (b) { b.classList.add("simdi"); const kap = $("#dokum"); if (b.offsetTop < kap.scrollTop || b.offsetTop > kap.scrollTop + kap.clientHeight - 60) kap.scrollTop = b.offsetTop - 80; }
      simdikiI = i;
    }
    // dur ve dene: normal oynatmada noktayı geçince durdur (atlamada değil)
    if (durum.ayar.otoDur && oyn?.getPlayerState?.() === 1 && t - sonT > 0 && t - sonT < 1.5) {
      const dur = durlar.find((x) => sonT < x.t && x.t <= t);
      if (dur) { oyn.pauseVideo(); durGoster(dur); }
    }
    sonT = t;
    if (++kayitSay % 20 === 0 && t > 3) { durum.konum[d.id] = t; if (Z.sure && t > Z.sure * 0.95) durum.izlendi[d.id] = true; kaydet(); }
  };

  if (d.youtube) {
    try {
      const YT = await ytHazir();
      oyn = new YT.Player("yt", {
        videoId: d.youtube, host: "https://www.youtube-nocookie.com",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, cc_load_policy: 1, cc_lang_pref: "tr", hl: "tr", start: Math.floor(sonT) },
        events: {
          onReady: () => { oyn.setPlaybackRate(durum.ayar.hiz); if (baslangic) { oyn.seekTo(baslangic, true); oyn.playVideo(); } },
          onStateChange: (e) => { if (e.data === 0) { durum.izlendi[d.id] = true; durum.konum[d.id] = 0; kaydet(); bildir("Ders bitti! Şimdi alıştırmaları çöz. ✍️"); $("#ders-alistirmalari")?.scrollIntoView({ behavior: "smooth" }); } },
        },
      });
      window.__oynatici = oyn;   // otomatik testler için (video-entegrasyon denetimi)
      zamanlayici = setInterval(tik, 250);
    } catch (e) { $("#oynatici").innerHTML = `<div class="video-yok">${kacis(e.message)}</div>`; }
  }
  return () => { clearInterval(zamanlayici); if (oyn) { try { const t = oyn.getCurrentTime(); if (t > 3) { durum.konum[d.id] = t; kaydet(); } oyn.destroy(); } catch (_) {} } };
}

const tipAd = (t) => ({ dur: "dur ve dene", test: "mini test", sorgu: "sorgu", karsilastir: "karşılaştırma", maddeler: "", kapak: "", ozet: "" }[t] ?? "");

function hataBildir(d, t) {
  modalAc(`<h2 id="modal-baslik">⚑ Hata bildir</h2>
    <p class="soluk">${dersAdi(d.no)} · ${kacis(d.baslik)} · videonun <b>${sureYaz(t)}</b> anı</p>
    <label for="hb-yazi">Ne yanlış? (yanlış telaffuz, garip ses, hatalı sonuç, yazım hatası…)</label>
    <textarea class="editor" id="hb-yazi" style="min-height:110px;font-family:inherit"></textarea>
    <div class="dugmeler"><button class="ana" id="hb-kaydet">Kaydet</button><span class="soluk">Bildirimlerin "Hata bildirimlerin" sayfasında toplanır.</span></div>`);
  $("#hb-yazi").focus();
  $("#hb-kaydet").onclick = () => {
    const yazi = $("#hb-yazi").value.trim(); if (!yazi) return;
    durum.bildirimler.push({ ders: d.no, t: Math.floor(t), yazi, tarih: Date.now() }); kaydet();
    modalKapat(); bildir("Kaydedildi, teşekkürler! 🙏");
  };
}
