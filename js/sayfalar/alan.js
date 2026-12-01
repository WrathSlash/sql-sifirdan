// SQL Alanı: okuldaki SQL Developer gibi serbest sorgu (gerçek HR verisi, Oracle hata kalıpları)
import { K, $, kacis, sonucHtml, editorBagla, motorHazir, motor, LAKAP } from "../ortak.js";

const ORNEK = "SELECT e.first_name, e.last_name, e.salary\nFROM employees e\nWHERE e.salary > 10000\nORDER BY e.salary DESC";
const ANAHTAR = "dersSitesi:sql:alan";

export function alanSayfasi(main, q) {
  let yazi = q.get("sorgu") || (() => { try { return localStorage.getItem(ANAHTAR); } catch (_) { return null; } })() || ORNEK;
  main.innerHTML = `
    <h1>🧪 SQL Alanı</h1>
    <p class="soluk">İstediğin sorguyu yaz, <b>Ctrl + Enter</b>. Okuldaki gibi: Oracle'da hata verecek yazımlar burada da hata verir. Yazdığın sorgu bu tarayıcıda saklanır.</p>
    <div class="alan-izgara">
      <div>
        <div class="bolum-ad">Tablolar (tıkla: hepsini getir)</div>
        ${Object.entries(K.hr).map(([t, v]) => `<button class="tablo-btn kucuk" data-t="${t}">${t} <span class="soluk">${v.satirlar.length}</span></button>`).join("")}
        <div class="bolum-ad">Anahtar haritası</div>
        <div class="soluk" style="font-size:14px;font-family:var(--kod);line-height:1.7">e.department_id → d<br>e.job_id → j<br>d.location_id → l<br>l.country_id → c<br>c.region_id → r<br>e.manager_id → e (kendisi)</div>
        <p style="font-size:14px"><a href="#/sql/sema">Tüm sütunlar →</a></p>
      </div>
      <div>
        <textarea class="editor" id="alan-editor" spellcheck="false" autocapitalize="off" aria-label="SQL sorgun" style="min-height:190px">${kacis(yazi)}</textarea>
        <div class="dugmeler"><button class="ana" id="alan-calistir">▶ Çalıştır (Ctrl+Enter)</button><button class="kucuk" id="alan-temizle">Temizle</button><span class="soluk" id="motor-durum">Motor yükleniyor…</span></div>
        <div id="alan-sonuc" aria-live="polite"></div>
      </div>
    </div>`;
  const ta = $("#alan-editor");
  motorHazir.then(() => { $("#motor-durum") && ($("#motor-durum").textContent = "Hazır · gerçek HR verisi (107 çalışan)"); }).catch((e) => { $("#motor-durum").textContent = "Motor yüklenemedi: " + e; });
  const calistir = async () => { await motorHazir; try { localStorage.setItem(ANAHTAR, ta.value); } catch (_) {} $("#alan-sonuc").innerHTML = sonucHtml(motor.calistir(ta.value)); };
  editorBagla(ta, calistir);
  $("#alan-calistir").onclick = calistir;
  $("#alan-temizle").onclick = () => { ta.value = ""; ta.focus(); };
  main.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { const t = b.dataset.t; ta.value = `SELECT *\nFROM ${t}${LAKAP[t] ? " " + LAKAP[t] : ""}`; calistir(); });
  return null;
}
