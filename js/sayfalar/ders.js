// Kurs sayfası (tanıtım + müfredat) ve ders oynatıcısı (video solda, müfredat sağda, sekmeler altta).
// Oynatıcı: Bunny Stream (player.js) önce, YouTube yedek. Döküm, bölümler, "dur ve dene" otomatik durdurma, mini testler,
// alıştırmalar, zaman damgalı notlar, hata bildir, geri sarma kaydı ("zorlandığın yerler").
import { Y, K, KB, saatSayi, $, $$, durum, kaydet, kacis, md, dersAdi, sureYaz, zaman, bildir, modalAc, modalKapat, iki, isaretle, dk, sekmeKur, planSirasi, dersNo, bolumler, gecis, HIZLAR } from "../ortak.js";
import { alistirmaKart, testKart } from "./alistirma.js";
import { siradakiDers } from "./ana.js";
// hareket azaltma açıksa yumuşak kaydırma yok (CSS scroll-behavior açıkça "smooth" istenince işlemez, D4)
const kaydir = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

// ---------- müfredat (kurs sayfası ve oynatıcı yan paneli aynı bileşeni kullanır) ----------
// Bölümler = plan günleri (plan yoksa derslerin bölümü); "Sıradaki" düğmesiyle aynı sıra.
const VIDEO_IKON = '<svg class="ikon kucuk-ikon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z" class="dolu"/></svg>';
function mufredatHtml(aktifNo, onek) {
  const B = bolumler();
  let acikGun = aktifNo === null ? B.findIndex((g) => g.dersler.some((n) => !durum.izlendi[dersNo(n)?.id])) : B.findIndex((g) => g.dersler.includes(aktifNo));
  if (acikGun < 0) acikGun = B.length - 1;
  return `<div class="mufredat">${B.map((g, gi) => {
    const ds = g.dersler.map(dersNo), biten = ds.filter((d) => durum.izlendi[d.id]).length;
    const sure = ds.reduce((t, d) => t + dk(d.sure), 0);
    return `<details ${gi === acikGun ? "open" : ""}>
      <summary><span class="gun-ad">${kacis(g.ad)}</span><span class="ok" aria-hidden="true"></span>
        <span class="gun-ust">${biten}/${ds.length} ders bitti, ${sure} dakika</span>
        <span class="gun-cubuk" aria-hidden="true"><span style="width:${Math.round(100 * biten / ds.length)}%"></span></span></summary>
      <ol>${ds.map((d) => {
        const bitti = !!durum.izlendi[d.id], k = durum.konum[d.id] || 0;
        const al = (K.alistirmalar || []).filter((a) => a.ders === d.no).length;
        return `<li class="${bitti ? "bitti" : ""}${d.no === aktifNo ? " simdi" : ""}">
          <input type="checkbox" id="${onek}-${d.no}" data-bitir="${d.no}" ${bitti ? "checked" : ""} aria-label="${kacis(d.baslik)}: bitti olarak işaretle">
          <a href="${Y}/ders/${d.no}" ${d.no === aktifNo ? 'aria-current="page"' : ""}><span class="d-no">${iki(d.no)}</span><span class="d-ad">${kacis(d.baslik)}</span>
            <span class="d-alt"><span>${VIDEO_IKON}${dk(d.sure)} dk</span>${al ? `<span>${al} alıştırma</span>` : ""}${!bitti && k > 5 ? `<span class="yarim">${sureYaz(k)}'da kaldın</span>` : ""}</span></a></li>`;
      }).join("")}</ol></details>`;
  }).join("")}</div>`;
}
// Müfredattaki onay kutusu: dersi bitti/bitmedi yapar (sayfayı yeniden çizmeden)
function mufredatBagla(kap, degisti) {
  kap.addEventListener("change", (e) => {
    const no = e.target.dataset?.bitir; if (no === undefined) return;
    const d = dersNo(+no);
    if (e.target.checked) { durum.izlendi[d.id] = true; isaretle(); } else delete durum.izlendi[d.id];
    kaydet();
    $$(`[data-bitir="${no}"]`).forEach((x) => { x.checked = e.target.checked; x.closest("li").classList.toggle("bitti", e.target.checked); });
    degisti?.(d);
  });
}

// ---------- kurs sayfası (#/<kurs>) ----------
export function dersListesi(main) {
  const n = K.dersler.length, biten = K.dersler.filter((d) => durum.izlendi[d.id]).length;
  const saat = K.dersler.reduce((t, d) => t + (d.sure || 0), 0) / 3600;
  const oran = Math.round(100 * biten / n);
  const s = siradakiDers(), k = durum.konum[s.id] || 0;
  const link = `${Y}/ders/${s.no}${k > 5 ? `?t=${Math.floor(k)}` : ""}`;
  const ek = (K.parsons?.length || 0) + (K.hatabul?.length || 0) + (K.final?.length || 0), B = bolumler();
  const yanLink = [[`${Y}/alistirma`, "Alıştırmalar", K.alistirmalar?.length], [`${Y}/alistirma?tur=final`, "Final soruları", K.final?.length],
    [`${Y}/tekrar`, "Tekrar ve kartlar", 1], [`${Y}/sinav`, "Deneme sınavı", KB.ozellik?.sinav]].filter((x) => x[2]);
  main.innerHTML = `
    <section class="kurs-ust" aria-labelledby="kurs-ad"><div class="ic">
      <div>
        <div class="yol">${kacis(KB.alt)}</div>
        <h1 id="kurs-ad">${kacis(KB.ad)}</h1>
        <p class="ozet">${kacis(KB.ozet)}</p>
        <ul class="kurs-bilgi">
          <li><b>${n}</b> ders</li><li><b>${saatSayi(saat * 3600)}</b> saat video</li>
          ${(K.alistirmalar?.length || 0) + ek ? `<li><b>${(K.alistirmalar?.length || 0) + ek}</b> alıştırma</li>` : ""}${K.testler?.length ? `<li><b>${K.testler.length}</b> mini test</li>` : ""}${K.plan ? `<li>${K.plan.length} günlük plan</li>` : ""}
        </ul>
      </div>
      <div class="devam-kart">
        <div class="oran">%${oran}</div><div class="soluk kucuk-yazi">${biten}/${n} ders bitti</div>
        <div class="cubuk" role="progressbar" aria-label="Kurs ilerlemesi" aria-valuenow="${oran}" aria-valuemin="0" aria-valuemax="100"><div style="width:${oran}%"></div></div>
        <a class="dugme ana buyuk" href="${link}">${biten === 0 && k <= 5 ? "Kursa başla" : "Kursa devam et"}</a>
        <p class="siradaki-ad">Sıradaki: ${dersAdi(s.no)}, ${kacis(s.baslik)}${k > 5 ? ` (${sureYaz(k)}'dan devam)` : ""}</p>
      </div>
    </div></section>
    <div class="kurs-govde">
      <div>
        <h2>Neler öğreneceksin</h2>
        <ul class="ogrenecek">${B.map((g) => `<li>${kacis(g.konu || g.ad)}</li>`).join("")}</ul>
        <div class="icerik-bas"><h2 style="margin:0">Kurs içeriği</h2>
          <p>${B.length} ${K.plan ? "gün" : "bölüm"}, ${n} ders, toplam ${Math.round(saat * 60)} dakika <button class="kucuk sade" id="hepsini-ac">Hepsini aç</button></p></div>
        <div id="kurs-mufredat">${mufredatHtml(null, "km")}</div>
      </div>
      <aside class="kurs-yan" aria-label="Kısayollar">
        <div class="kart"><h3>Ders dışında</h3>
          <p class="soluk kucuk-yazi" style="margin-top:0">Videoyu izledikten sonra pekiştirmek için.</p>
          <div class="dugmeler" style="flex-direction:column;align-items:stretch">
            ${yanLink.map(([h, a]) => `<a class="dugme" href="${h}">${a}</a>`).join("")}</div></div>
      </aside>
    </div>`;
  mufredatBagla($("#kurs-mufredat"), () => dersListesi(main));
  $("#hepsini-ac").onclick = (e) => {
    const l = $$("#kurs-mufredat details"), ac = l.some((x) => !x.open);
    l.forEach((x) => (x.open = ac)); e.target.textContent = ac ? "Hepsini kapat" : "Hepsini aç";
  };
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

// ---------- Bunny Stream (player.js; Bunny'nin derlemesinin YEREL kopyası: vendor/playerjs.min.js) ----------
let pjsP = null;
const pjsHazir = () => (pjsP ??= new Promise((coz, red) => {
  if (window.playerjs) return coz(window.playerjs);
  const s = document.createElement("script"); s.src = "vendor/playerjs.min.js";
  s.onload = () => coz(window.playerjs); s.onerror = () => red(new Error("Oynatıcı yüklenemedi."));
  document.head.appendChild(s);
}));

// YT.Player'ın burada kullanılan yüzünü taklit eder (getCurrentTime, getPlayerState, playVideo, pauseVideo, seekTo, setPlaybackRate, destroy)
function bunnyOynatici(kap, lib, guid, bas, olay) {
  const ifr = document.createElement("iframe");
  ifr.src = `https://player.mediadelivery.net/embed/${encodeURIComponent(lib)}/${encodeURIComponent(guid)}?autoplay=false&preload=true`;
  ifr.title = "Ders videosu";
  ifr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  ifr.allowFullscreen = true;
  ifr.referrerPolicy = "strict-origin-when-cross-origin";   // izinli alan adı denetimi için gerekli
  kap.replaceChildren(ifr);
  const p = new window.playerjs.Player(ifr);
  let t = bas || 0, oynuyor = false;
  const o = {
    getCurrentTime: () => t,
    getPlayerState: () => (oynuyor ? 1 : 2),
    playVideo: () => p.play(),
    pauseVideo: () => p.pause(),
    seekTo: (s) => { t = s; p.setCurrentTime(s); },
    setPlaybackRate: (r) => p.setPlaybackRate(r),
    destroy: () => { try { p.off("timeupdate"); p.off("play"); p.off("pause"); p.off("ended"); } catch (_) {} ifr.remove(); },
  };
  p.on("ready", () => {
    p.on("timeupdate", (v) => { if (v && Number.isFinite(+v.seconds)) t = +v.seconds; });
    p.on("play", () => { oynuyor = true; });
    p.on("pause", () => { oynuyor = false; });
    p.on("ended", () => { oynuyor = false; olay.bitti(); });
    olay.hazir(o);
  });
  return o;
}

const sekme = (ad, yazi, say, ekSinif = "") => `<button role="tab" id="sk-${ad}" data-sekme="${ad}" aria-controls="sp-${ad}" aria-selected="false" class="${ekSinif}">${yazi}${say !== undefined ? `<span class="say">${say}</span>` : ""}</button>`;

export async function dersSayfasi(main, no, baslangic) {
  const d = K.dersler.find((x) => x.no === no);
  if (!d) { main.innerHTML = `<div class="kart bos-sayfa"><h1>Ders bulunamadı</h1><p class="soluk">${Number.isInteger(no) ? `Bu kursta ${no} numaralı ders yok.` : "Adreste geçerli bir ders numarası yok."}</p><a class="dugme ana" href="${Y}">Kurs sayfasına dön</a></div>`; return null; }
  durum.sonDers = no; kaydet();
  document.body.classList.add("oynatici-sayfa");
  const n = gecis;
  const Z = (await zaman())[`ders${iki(no)}`] || { cumleler: [], bolumler: [], sure: d.sure || 0 };
  if (n !== gecis) return null;   // beklerken başka sayfaya geçildi
  const alist = (K.alistirmalar || []).filter((a) => a.ders === no);
  const testler = (K.testler || []).filter((t) => t.ders === no);
  const notlar = (durum.notlar[d.id] ||= []);
  // "dur ve dene" duraklama noktaları: alıştırmanın sahnesindeki "Videoyu durdur ve yaz." cümlesinin sonu
  const durlar = alist.map((a) => {
    const sahne = +a.id.split("-a")[1];
    // "Videoyu durdur ve yaz." ya da kısa "Yaz." (ders 03, 06, 07'deki ikinci sorular); ikisi de yoksa sahnenin ilk cümlesi
    const c = Z.cumleler.find((x) => x.sahne === sahne && /durdur|^yaz\.?$/i.test(x.m.trim())) || Z.cumleler.find((x) => x.sahne === sahne);
    return c ? { t: c.s, a } : null;
  }).filter(Boolean).sort((x, y) => x.t - y.t);
  // "Sonraki" plan sırasını izler (Plan sayfası ve müfredatla aynı yol)
  const sira = planSirasi(), si = sira.indexOf(no);
  const onceki = si > 0 ? dersNo(sira[si - 1]) : null;
  const sonraki = si >= 0 && si < sira.length - 1 ? dersNo(sira[si + 1]) : null;
  const bolum = bolumler().find((g) => g.dersler.includes(no));

  main.innerHTML = `
    <div class="oyn-duzen">
      <div class="oyn-ana">
        <div class="sahne"><div class="oynatici" id="oynatici">${d.bunny || d.youtube ? '<div id="yt"></div>' : `<div class="video-yok"><div>Bu dersin videosu henüz yüklenmedi.<br><span class="soluk">Döküm, alıştırmalar ve testler şimdiden açık.</span></div></div>`}</div></div>
        <div class="video-araclar">
          <button class="kucuk" data-v="geri" title="10 saniye geri (J)">−10 sn</button>
          <button class="kucuk" data-v="ileri" title="10 saniye ileri (L)">+10 sn</button>
          <select id="hiz" aria-label="Oynatma hızı">${HIZLAR.map((h) => `<option value="${h}" ${durum.ayar.hiz === h ? "selected" : ""}>${h.toLocaleString("tr-TR")}×</option>`).join("")}</select>
          <label><input type="checkbox" id="oto-dur" ${durum.ayar.otoDur ? "checked" : ""}> Dur ve dene'de otomatik durdur</label>
          <span style="flex:1"></span>
          <button class="kucuk sade" id="odak-modu" title="Menüyü ve müfredatı gizler (O)">Odak modu</button>
          <button class="kucuk sade" id="hata-bildir" title="Videonun bu anında bir sorun mu var?">Hata bildir</button>
          <button class="kucuk ${durum.izlendi[d.id] ? "" : "yesil"}" id="bitti-btn">${durum.izlendi[d.id] ? "Tamamlandı, geri al" : "Tamamlandı olarak işaretle"}</button>
        </div>
        <div class="oyn-icerik">
          <div class="yol"><a href="${Y}">${kacis(KB.ad)}</a><span aria-hidden="true">/</span>${kacis(bolum?.ad || "")}<span aria-hidden="true">/</span>${dersAdi(no)}</div>
          <h1>${kacis(d.baslik)}</h1>
          ${d.alt ? `<p class="ders-alt">${kacis(d.alt)}</p>` : ""}
          <div id="dur-alan"></div>
          <div class="sekmeler" role="tablist" aria-label="Ders bölümleri">
            ${sekme("genel", "Genel bakış")}${sekme("dokum", "Döküm")}${sekme("bolum", "Bölümler", Z.bolumler.length)}
            ${alist.length ? sekme("alistirma", "Alıştırmalar", alist.length) : ""}${testler.length ? sekme("test", "Testler", testler.length) : ""}
            ${sekme("not", "Notlar", notlar.length || undefined)}${sekme("icerik", "Kurs içeriği", undefined, "yalniz-dar")}
          </div>
          <div role="tabpanel" id="sp-genel" aria-labelledby="sk-genel">
            <h2>Bu derste</h2><ul class="kazanim">${d.kazanimlar.map((k) => `<li>${md(k)}</li>`).join("")}</ul>
            <p class="soluk" style="margin-top:16px">${dk(d.sure)} dk video${alist.length ? `, ${alist.length} dur ve dene sorusu` : ""}${testler.length ? `, ${testler.length} mini test` : ""}. Video dur ve dene sorusunda kendiliğinden durur; cevabını yazıp devam edersin.</p>
            <p class="soluk kucuk-yazi">Kısayollar (yazı alanının dışında): <span class="kisayol">K</span> oynat/durdur, <span class="kisayol">J</span> 10 sn geri, <span class="kisayol">L</span> 10 sn ileri, <span class="kisayol">O</span> odak modu.</p>
          </div>
          <div role="tabpanel" id="sp-dokum" aria-labelledby="sk-dokum" hidden><p class="soluk kucuk-yazi" style="margin-top:0">Bir cümleye tıkla, video oradan oynasın.</p><div class="dokum" id="dokum"></div></div>
          <div role="tabpanel" id="sp-bolum" aria-labelledby="sk-bolum" hidden><div class="dokum" id="bolumler"></div></div>
          ${alist.length ? `<div role="tabpanel" id="sp-alistirma" aria-labelledby="sk-alistirma" hidden><p class="soluk" style="margin-top:0">Videodaki dur ve dene soruları. Yaz, <span class="kisayol">Ctrl</span> + <span class="kisayol">Enter</span> ile çalıştır, sonra Kontrol et.</p><div id="ders-alistirmalari"></div></div>` : ""}
          ${testler.length ? `<div role="tabpanel" id="sp-test" aria-labelledby="sk-test" hidden><div id="ders-testleri"></div></div>` : ""}
          <div role="tabpanel" id="sp-not" aria-labelledby="sk-not" hidden>
            <label for="not-yazi">Videonun şu anına not ekle</label>
            <textarea class="editor" id="not-yazi" style="min-height:80px;font-family:inherit" maxlength="2000" placeholder="Ör. HAVING'de takma ad kullanılmaz"></textarea>
            <div class="dugmeler"><button class="ana" id="not-ekle">Notu kaydet</button><span class="soluk kucuk-yazi">Notlar yalnız bu tarayıcıda durur.</span></div>
            <ul class="not-liste" id="not-liste"></ul>
          </div>
          <div role="tabpanel" id="sp-icerik" aria-labelledby="sk-icerik" hidden><div id="dar-mufredat">${mufredatHtml(no, "dm")}</div></div>
          <div class="ders-gecis">
            ${onceki ? `<a class="dugme" href="${Y}/ders/${onceki.no}">Önceki: ${dersAdi(onceki.no)}</a>` : ""}
            <span class="bosluk-esnek"></span>
            ${sonraki ? `<a class="dugme ana" href="${Y}/ders/${sonraki.no}">Sıradaki: ${kacis(sonraki.baslik)}</a>` : KB.ozellik?.sinav ? `<a class="dugme ana" href="${Y}/sinav">Deneme sınavına geç</a>` : `<a class="dugme ana" href="${Y}">Kurs sayfasına dön</a>`}
          </div>
        </div>
      </div>
      <aside class="oyn-yan" aria-label="Kurs içeriği">
        <div class="oyn-yan-bas"><h2>Kurs içeriği</h2><button class="kucuk sade" id="mufredat-gizle" aria-label="Kurs içeriğini gizle" title="Gizle (video genişler)">✕</button></div>
        <div id="yan-mufredat" style="display:contents">${mufredatHtml(no, "ym")}</div>
      </aside>
    </div>
    <button class="kucuk mufredat-ac" id="mufredat-ac" hidden>Kurs içeriği</button>`;

  const bittiYaz = () => { const b = $("#bitti-btn"); b.textContent = durum.izlendi[d.id] ? "Tamamlandı, geri al" : "Tamamlandı olarak işaretle"; b.className = `kucuk ${durum.izlendi[d.id] ? "" : "yesil"}`; };
  for (const kap of [$("#yan-mufredat"), $("#dar-mufredat")]) mufredatBagla(kap, (x) => { if (x.id === d.id) bittiYaz(); });
  const yanSimdi = $(".oyn-yan .simdi"); if (yanSimdi) { const m = $(".oyn-yan .mufredat"); m.scrollTop = yanSimdi.offsetTop - m.clientHeight / 2; }
  const yanAyar = (kapali) => { document.body.classList.toggle("mufredat-kapali", kapali); $("#mufredat-ac").hidden = !kapali; try { localStorage.setItem("dersSitesi:mufredatKapali", kapali ? "1" : ""); } catch (_) {} };
  try { if (localStorage.getItem("dersSitesi:mufredatKapali")) yanAyar(true); } catch (_) {}
  $("#mufredat-gizle").onclick = () => { yanAyar(true); $("#mufredat-ac").focus(); };
  $("#mufredat-ac").onclick = () => { yanAyar(false); $("#mufredat-gizle").focus(); };

  // ---------- döküm / bölümler ----------
  $("#dokum").innerHTML = Z.cumleler.map((c, i) => `<button data-t="${c.t}" data-i="${i}"><span class="zaman">${sureYaz(c.t)}</span>${kacis(c.m)}</button>`).join("");
  $("#bolumler").innerHTML = Z.bolumler.map((b) => `<button class="bolum-btn" data-t="${b.t}"><span class="zaman">${sureYaz(b.t)}</span>${kacis(b.ad)} <span class="tip">${kacis(tipAd(b.tip))}</span></button>`).join("");
  let dokumAcik = false, simdikiI = -1;
  const sekmeler = sekmeKur($(".sekmeler"), (ad) => { dokumAcik = ad === "dokum"; simdikiI = -1; });

  // ---------- testler, alıştırmalar ----------
  if (testler.length) testler.forEach((t, i) => { const div = document.createElement("div"); div.className = "kart alistirma"; $("#ders-testleri").appendChild(div); testKart(div, t, `${i + 1}/${testler.length}`); });
  if (alist.length) alist.forEach((a, i) => { const div = document.createElement("div"); div.className = "kart alistirma"; div.id = `al-${a.id}`; $("#ders-alistirmalari").appendChild(div); alistirmaKart(div, a, `${i + 1}/${alist.length}`); });

  $("#bitti-btn").onclick = () => {
    if (durum.izlendi[d.id]) delete durum.izlendi[d.id]; else { durum.izlendi[d.id] = true; isaretle(); }
    kaydet(); bittiYaz(); $$(`[data-bitir="${no}"]`).forEach((x) => { x.checked = !!durum.izlendi[d.id]; x.closest("li").classList.toggle("bitti", x.checked); });
  };
  const odakModu = () => { document.body.classList.toggle("odak-modu"); $("#odak-modu").textContent = document.body.classList.contains("odak-modu") ? "Odak modundan çık" : "Odak modu"; };
  $("#odak-modu").onclick = odakModu;
  $("#oto-dur").onchange = (e) => { durum.ayar.otoDur = e.target.checked; kaydet(); };

  // ---------- oynatıcı ----------
  let oyn = null, zamanlayici = null, sonT = baslangic || durum.konum[d.id] || 0, kayitSay = 0;
  const simdi = () => { try { return oyn?.getCurrentTime?.() ?? sonT; } catch (_) { return sonT; } };
  // Geri sarma kaydı: öğrencinin tekrar izlediği cümle = muhtemelen zor yer (yalnız bu tarayıcıda; "Tekrar" sayfasında listelenir)
  const cumleNo = (t) => { let i = -1; for (let j = 0; j < Z.cumleler.length && Z.cumleler[j].t <= t + 0.05; j++) i = j; return i; };
  const geriKaydet = (t) => { const i = cumleNo(t); if (i < 0) return; const g = (durum.geriSar[d.id] ||= {}); g[i] = (g[i] || 0) + 1; kaydet(); };
  const git = (t) => {
    if (!oyn) { bildir("Video henüz yüklenmedi; döküm yine de okunabilir."); return; }
    if (t < simdi() - 2) geriKaydet(t);
    oyn.seekTo(t, true); oyn.playVideo(); sonT = t;
  };
  for (const kap of [$("#dokum"), $("#bolumler")]) kap.addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) git(+b.dataset.t); });
  $(".video-araclar").addEventListener("click", (e) => {
    if (e.target.closest('[data-v="geri"]')) git(Math.max(0, simdi() - 10));
    if (e.target.closest('[data-v="ileri"]')) git(simdi() + 10);
  });
  // Klavye kısayolları: yazı alanındayken ve sekme listesindeyken devre dışı
  const tus = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select, [contenteditable], [role=tab]") || !$("#modal").hidden) return;
    const k = e.key.toLowerCase();
    if (k === "o") { odakModu(); return; }
    if (!oyn) return;
    if (k === "k") { e.preventDefault(); if (oyn.getPlayerState?.() === 1) oyn.pauseVideo(); else oyn.playVideo(); }
    else if (k === "j") git(Math.max(0, simdi() - 10));
    else if (k === "l") git(simdi() + 10);
  };
  document.addEventListener("keydown", tus);
  $("#hiz").onchange = (e) => { durum.ayar.hiz = +e.target.value; kaydet(); oyn?.setPlaybackRate?.(durum.ayar.hiz); };
  $("#hata-bildir").onclick = () => hataBildir(d, simdi());

  // ---------- notlar ----------
  const notCiz = () => {
    $("#not-liste").innerHTML = notlar.length ? [...notlar].sort((a, b) => a.t - b.t).map((x) => `<li><button class="kucuk zaman-btn" data-t="${x.t}" title="Videoda bu ana git">${sureYaz(x.t)}</button><p>${kacis(x.yazi)}</p><button class="kucuk sade" data-sil="${x.tarih}" aria-label="Notu sil">✕</button></li>`).join("")
      : `<li style="display:block" class="soluk">Henüz not yok. Videoyu durdurup aklında kalmasını istediğin şeyi yaz.</li>`;
    $("#sk-not").innerHTML = `Notlar${notlar.length ? `<span class="say">${notlar.length}</span>` : ""}`;
  };
  notCiz();
  $("#not-ekle").onclick = () => {
    const yazi = $("#not-yazi").value.trim(); if (!yazi) return;
    notlar.push({ t: Math.floor(simdi()), yazi: yazi.slice(0, 2000), tarih: Date.now() }); kaydet();
    $("#not-yazi").value = ""; notCiz(); bildir("Not kaydedildi.");
  };
  $("#not-liste").addEventListener("click", (e) => {
    const z = e.target.closest("[data-t]"); if (z) { git(+z.dataset.t); return; }
    const s = e.target.closest("[data-sil]"); if (s) { const i = notlar.findIndex((x) => x.tarih === +s.dataset.sil); if (i >= 0) { notlar.splice(i, 1); kaydet(); notCiz(); } }
  });

  const durGoster = (dur) => {
    $("#dur-alan").innerHTML = `<div class="dur-kutu" role="region" aria-label="Dur ve dene"><h3>Dur ve dene</h3><div id="dur-kart"></div>
      <div class="dugmeler"><button class="ana" id="dur-devam">Videoya devam et, cevap videoda</button></div></div>`;
    alistirmaKart($("#dur-kart"), dur.a, "Videodaki soru", { cerceve: false });
    $("#dur-devam").onclick = () => { $("#dur-alan").innerHTML = ""; oyn?.playVideo(); };
    $("#dur-alan").scrollIntoView({ behavior: kaydir(), block: "start" });
    setTimeout(() => $("#dur-kart textarea")?.focus(), 300);
  };
  // Sona %5'ten yakınsa ders bitmiş sayılır, konum 0 kaydedilir: yeniden açınca baştan başlar (2026-12-06 denetim:
  // bitti() konumu 0 yapıyordu ama durmuş videoda tik() 5 sn sonra sonu yeniden yazıyordu)
  const konumu = (t) => (Z.sure && t > Z.sure * 0.95 ? 0 : t);
  const tik = () => {
    const t = simdi();
    // döküm vurgusu (yalnız Döküm sekmesi açıkken)
    const i = cumleNo(t);
    if (i !== simdikiI && dokumAcik) {
      $("#dokum .simdi")?.classList.remove("simdi");
      const b = $(`#dokum [data-i="${i}"]`); if (b) { b.classList.add("simdi"); const kap = $("#dokum"); if (b.offsetTop < kap.scrollTop || b.offsetTop > kap.scrollTop + kap.clientHeight - 60) kap.scrollTop = b.offsetTop - 80; }
      simdikiI = i;
    }
    // oynatıcının kendi çubuğuyla geri sarma
    if (oyn?.getPlayerState?.() === 1 && t < sonT - 3) geriKaydet(t);
    // dur ve dene: normal oynatmada noktayı geçince durdur (atlamada değil)
    if (durum.ayar.otoDur && oyn?.getPlayerState?.() === 1 && t - sonT > 0 && t - sonT < 1.5) {
      const dur = durlar.find((x) => sonT < x.t && x.t <= t);
      if (dur) { oyn.pauseVideo(); durGoster(dur); }
    }
    sonT = t;
    if (++kayitSay % 20 === 0 && t > 3) {
      durum.konum[d.id] = konumu(t); if (Z.sure && t > Z.sure * 0.95) durum.izlendi[d.id] = true;
      if (oyn?.getPlayerState?.() === 1) isaretle();   // gerçekten izleniyor → bugünün serisi
      kaydet();
    }
  };

  // Sayfa kapanışı. bayat = sayfa hiç tam açılmadan başka sayfaya geçildi: yeni sayfanın gövde sınıflarına dokunma.
  const kapat = (bayat) => {
    clearInterval(zamanlayici); document.removeEventListener("keydown", tus);
    if (bayat !== true) document.body.classList.remove("oynatici-sayfa", "mufredat-kapali");
    if (oyn) { try { const t = oyn.getCurrentTime(); if (t > 3) { durum.konum[d.id] = konumu(t); kaydet(); } oyn.destroy(); } catch (_) {} }
  };
  const bitti = () => {
    durum.izlendi[d.id] = true; durum.konum[d.id] = 0; isaretle(); kaydet(); bittiYaz();
    $$(`[data-bitir="${no}"]`).forEach((x) => { x.checked = true; x.closest("li").classList.add("bitti"); });
    bildir(alist.length ? "Ders bitti. Sıra alıştırmalarda." : "Ders bitti.");
    if (alist.length) { sekmeler.sec("alistirma"); $(".sekmeler").scrollIntoView({ behavior: kaydir() }); }
  };
  if (d.bunny) {
    try {
      await pjsHazir();
      if (n !== gecis) return kapat;
      oyn = bunnyOynatici($("#yt").parentElement, K.bunny, d.bunny, sonT, {
        hazir: (o) => { if (durum.ayar.hiz !== 1) o.setPlaybackRate(durum.ayar.hiz); if (sonT > 0) o.seekTo(sonT); if (baslangic) o.playVideo(); },
        bitti,
      });
      zamanlayici = setInterval(tik, 250);
    } catch (e) { $("#oynatici").innerHTML = `<div class="video-yok">${kacis(e.message)}</div>`; }
  } else if (d.youtube) {
    try {
      const YT = await ytHazir();
      if (n !== gecis) return kapat;
      oyn = new YT.Player("yt", {
        videoId: d.youtube, host: "https://www.youtube-nocookie.com",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, cc_load_policy: 1, cc_lang_pref: "tr", hl: "tr", start: Math.floor(sonT) },
        events: {
          onReady: () => { oyn.setPlaybackRate(durum.ayar.hiz); if (baslangic) { oyn.seekTo(baslangic, true); oyn.playVideo(); } },
          onStateChange: (e) => { if (e.data === 0) bitti(); },
        },
      });
      zamanlayici = setInterval(tik, 250);
    } catch (e) { $("#oynatici").innerHTML = `<div class="video-yok">${kacis(e.message)}</div>`; }
  }
  return kapat;
}

const tipAd = (t) => ({ dur: "dur ve dene", test: "mini test", sorgu: "sorgu", karsilastir: "karşılaştırma", maddeler: "", kapak: "", ozet: "" }[t] ?? "");

function hataBildir(d, t) {
  modalAc(`<h2 id="modal-baslik">Hata bildir</h2>
    <p class="soluk">${dersAdi(d.no)}, ${kacis(d.baslik)}, videonun <b>${sureYaz(t)}</b> anı</p>
    <div class="hb-hizli" role="group" aria-label="Hızlı seçim">${["Nefes ya da uğultu sesi", "Kelime yanlış okunuyor", "Ekrandaki sonuç hatalı", "Yazım hatası"].map((s) => `<button type="button" class="kucuk" data-hb="${s}">${s}</button>`).join("")}</div>
    <label for="hb-yazi">Ne yanlış? İstersen ayrıntı ekle.</label>
    <textarea class="editor" id="hb-yazi" style="min-height:110px;font-family:inherit"></textarea>
    <div class="dugmeler"><button class="ana" id="hb-kaydet">Kaydet</button><span class="soluk">Bildirimlerin "Hata bildirimlerin" sayfasında toplanır.</span></div>`);
  $("#hb-yazi").focus();
  document.querySelectorAll("[data-hb]").forEach((b) => b.onclick = () => { const ta = $("#hb-yazi"); ta.value = b.dataset.hb + (ta.value.trim() ? ". " + ta.value.trim() : ""); ta.focus(); });
  $("#hb-kaydet").onclick = () => {
    const yazi = $("#hb-yazi").value.trim(); if (!yazi) return;
    durum.bildirimler.push({ ders: d.no, t: Math.floor(t), yazi, tarih: Date.now() }); kaydet();
    modalKapat(); bildir("Kaydedildi. Hata bildirimleri sayfasından gönderebilirsin.");
  };
}
