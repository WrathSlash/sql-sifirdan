// SQL Alanı: okuldaki SQL Developer gibi serbest sorgu (gerçek HR verisi, Oracle hata kalıpları)
import { Y, K, $, kacis, sonucHtml, editorBagla, motorHazir, motorBekle, motor, LAKAP } from "../ortak.js";

const ORNEK = "SELECT e.first_name, e.last_name, e.salary\nFROM employees e\nWHERE e.salary > 10000\nORDER BY e.salary DESC";
const ANAHTAR = "dersSitesi:sql:alan";

export function alanSayfasi(main, q) {
  let yazi = q.get("sorgu") || (() => { try { return localStorage.getItem(ANAHTAR); } catch (_) { return null; } })() || ORNEK;
  main.innerHTML = `
    <h1>SQL Alanı</h1>
    <p class="soluk">Okuldaki SQL Developer gibi: sorguyu yaz, <span class="kisayol">Ctrl</span> + <span class="kisayol">Enter</span>. Oracle'da hata veren yazım burada da hata verir. Son sorgun bu tarayıcıda kalır.</p>
    <div class="alan-izgara">
      <div>
        <div class="bolum-ad">Tablolar (tıklarsan bütün satırlar gelir)</div>
        ${Object.entries(K.hr).map(([t, v]) => `<button class="tablo-btn kucuk" data-t="${t}">${t} <span class="soluk">${v.satirlar.length}</span></button>`).join("")}
        <div class="bolum-ad">Anahtar haritası</div>
        <div class="harita-kucuk">e.department_id → d<br>e.job_id → j<br>d.location_id → l<br>l.country_id → c<br>c.region_id → r<br>e.manager_id → e (kendisi)</div>
        <p style="font-size:14px"><a href="${Y}/sema">Bütün sütunlar</a></p>
      </div>
      <div>
        <textarea class="editor" id="alan-editor" spellcheck="false" autocapitalize="off" aria-label="SQL sorgun" style="min-height:190px">${kacis(yazi)}</textarea>
        <div class="dugmeler"><button class="ana" id="alan-calistir">Çalıştır (Ctrl+Enter)</button><button class="kucuk" id="alan-temizle">Temizle</button><span class="soluk" id="motor-durum">Motor yükleniyor…</span></div>
        <div id="alan-sonuc" aria-live="polite"></div>
      </div>
    </div>`;
  const ta = $("#alan-editor");
  motorHazir.then(() => { $("#motor-durum") && ($("#motor-durum").textContent = `Hazır. Gerçek HR verisi, ${K.hr.employees.satirlar.length} çalışan.`); }).catch((e) => { $("#motor-durum") && ($("#motor-durum").textContent = e.message || String(e)); });
  const calistir = async () => { await motorBekle(); try { localStorage.setItem(ANAHTAR, ta.value); } catch (_) {} $("#alan-sonuc").innerHTML = sonucHtml(motor.calistir(ta.value)); };
  editorBagla(ta, calistir);
  $("#alan-calistir").onclick = calistir;
  $("#alan-temizle").onclick = () => { ta.value = ""; ta.focus(); };
  main.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { const t = b.dataset.t; ta.value = `SELECT *\nFROM ${t}${LAKAP[t] ? " " + LAKAP[t] : ""}`; calistir(); });
  return null;
}
