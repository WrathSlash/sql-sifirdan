// Şema: HR tablolarının sütunları, anahtarları, ilişkileri ve örnek satırları (SQL yazarken açık tutulacak harita)
import { Y, K, $, kacis, hucre, HR_PK, HR_FK, LAKAP } from "../ortak.js";

export function semaSayfasi(main) {
  main.innerHTML = `
    <h1>HR şeması</h1>
    <p class="soluk">Kurstaki bütün sorgular bu 7 tabloyla. <span class="anahtar pk">PK</span> = birincil anahtar (her satırda tek),
      <span class="anahtar fk">FK</span> = başka tablodaki birincil anahtara bağlanan sütun. JOIN'deki eşleşme şartı hep FK = PK'dir.</p>
    <div class="harita"><b>Anahtar haritası</b> (lakaplar kurstaki gibi)<br>
      employees <b>e</b> ─department_id→ departments <b>d</b> ─location_id→ locations <b>l</b> ─country_id→ countries <b>c</b> ─region_id→ regions <b>r</b><br>
      employees <b>e</b> ─job_id→ jobs <b>j</b><br>employees <b>e</b> ─manager_id→ employees (müdür, self join)<br>
      departments <b>d</b> ─manager_id→ employees<br>job_history ─employee_id/job_id/department_id→ employees / jobs / departments</div>
    <div class="bosluk"></div>
    <div class="sema-izgara">
      ${Object.entries(K.hr).map(([t, v]) => `
        <div class="kart sema-tablo">
          <h2 class="h3">${t} <span class="soluk" style="font-size:14px">${LAKAP[t] ? `lakap ${LAKAP[t]}, ` : ""}${v.satirlar.length} satır</span></h2>
          <ul>${v.kolonlar.map((k, i) => `<li>${HR_PK[t]?.includes(k) ? '<span class="anahtar pk">PK</span>' : ""}${HR_FK[t]?.[k] ? `<span class="anahtar fk">FK→${HR_FK[t][k]}</span>` : ""}<span>${k}</span><span class="tip">${kacis(v.tipler?.[i] || "")}</span></li>`).join("")}</ul>
          <button class="kucuk ornek" data-t="${t}" style="margin-top:10px">İlk 5 satırı göster</button>
          <div class="ornek-alan"></div>
          <a class="kucuk" href="${Y}/alan?sorgu=${encodeURIComponent(`SELECT *\nFROM ${t}${LAKAP[t] ? " " + LAKAP[t] : ""}`)}">SQL Alanında aç</a>
        </div>`).join("")}
    </div>`;
  main.querySelectorAll(".ornek").forEach((b) => b.onclick = () => {
    const v = K.hr[b.dataset.t], kap = b.nextElementSibling;
    if (kap.innerHTML) { kap.innerHTML = ""; b.textContent = "İlk 5 satırı göster"; return; }
    kap.innerHTML = `<div class="sonuc-kap" style="margin-top:8px"><table class="sonuc"><thead><tr>${v.kolonlar.map((k) => `<th>${k}</th>`).join("")}</tr></thead><tbody>`
      + v.satirlar.slice(0, 5).map((s) => `<tr>${s.map(hucre).join("")}</tr>`).join("") + "</tbody></table></div>";
    b.textContent = "Gizle";
  });
  return null;
}
