// The part card, shopping list and guided build share the same manufacturing notes.
export function assemblyGuide({build, ordered, workshop, lang, L, esc, ol, motion, scrub}) {
  const T = (tr,en) => lang === "en" ? en : tr;
  const template = workshop?.template ? `<a class="pattern" href="${esc(workshop.template)}" target="_blank" rel="noopener">${workshop.template.endsWith(".pdf") ? T("A4 kalıp ve rehber · PDF","A4 guide · PDF") : T("A4 kesim kalıbı · 1∶1","A4 cutting template · 1∶1")}</a>` : "";
  const section = (title,body) => body ? `<section><h3>${title}</h3>${body}</section>` : "";
  const line = (label,text) => text ? `<p><b>${label}</b> ${esc(text)}</p>` : "";
  const electronic = ordered.every(d => d.make.mode === "buy");
  const scope = workshop?.intro || (electronic
    ? T("Montajı modelde izle. Lehimli parçalar ve kapalı üniteler ayrı gösterilebilir. Gerçek cihazda bunları sökme.",
        "Follow along on the model. Soldered parts and sealed units may be shown separately. Leave them intact on real hardware.")
    : T("Malzemeler eğitim maketi içindir. Kesmeden önce parçaları yan yana koyup ölçülerini karşılaştır.",
        "These materials are for a teaching model. Compare the parts and their measurements before cutting."));
  build.innerHTML = `<div class="stepnav">
    <button data-step="prev">‹ ${T("Geri","Back")}</button><span id="stepTxt" aria-live="polite"></span>
    <button class="primary" data-step="next"></button></div>
    <article id="instruction"></article>
    <h3>${T("Montaj sırası","Assembly order")}</h3>
    <ol id="steps">${ordered.map((d,i)=>`<li data-n="${i}"><button><b>${i+1}.</b> ${esc(d.name)}</button></li>`).join("")}</ol>`;
  const prev = build.querySelector('[data-step="prev"]');
  const next = build.querySelector('[data-step="next"]');
  const text = build.querySelector("#stepTxt");
  const article = build.querySelector("article");
  const rows = [...build.querySelectorAll("#steps li")];
  function render(n) {
    rows.forEach((row,i)=>row.firstElementChild.setAttribute("aria-current", i===n ? "step" : "false"));
    prev.disabled = n===0;
    next.hidden = n===null;
    next.textContent = n===null || n===ordered.length-1 ? T("Bütünü gör","View whole") : T("İleri ›","Next ›");
    text.textContent = n===null ? T("Tüm parçalar","All parts") : L.stepOf(n+1,ordered.length);
    if (n===null) {
      article.innerHTML = `<h2>${T("Birleşmiş model","Assembled model")}</h2>
        <p>${esc(workshop?.finish || T("Modeli döndürerek bağlantıları farklı açılardan incele. Bir parçayı yeniden takmak için aşağıdan seç.","Rotate the model to inspect the joints. Pick a part below to fit it again."))}</p>
        ${workshop?.lesson ? `<a class="pattern" href="${esc(workshop.lesson)}">${T("Cihazı kullan","Use the device")} →</a>` : ""}
        ${workshop?.trace ? `<h3>${T("Parçayı modelde bul","Locate a part")}</h3><div class="chips">${ordered.map((p,i)=>`<button data-trace="${i}" aria-pressed="false">${esc(p.name)}</button>`).join("")}</div><p id="explain" aria-live="polite"></p>` : ""}
        ${scrub ? `<label class="cycle">${T("Hareketi adım adım izle","Trace the motion")}<input id="cycle" type="range" min="0" max="100" value="0"><output>0%</output></label>` : ""}
        ${motion ? `<button data-step="play" aria-pressed="false">${esc(motion)}</button>` : ""}
        <button data-step="restart">${T("Baştan kur","Start over")}</button> ${template}`;
      return;
    }
    const d = ordered[n], m = d.make, src = m.source || {};
    const prep = (m.steps || []).filter(x=>x!==m.joins);
    const names = (m.mode==="buy" ? src.names : m.materials)?.join(" · ");
    const neighbours = ordered.slice(0,n).filter(x=>m.connects?.includes(x.id)).map(x=>x.name);
    const safety = m.safety || (electronic ? T("Enerji bağlantılarını kes. Güç kaynağını açma.","Disconnect power. Keep the power supply closed.") : "");
    article.innerHTML = `<h2>${esc(d.name)} <span class="tag ${m.mode}">${esc(m.label || L[m.mode])}</span></h2>
      <p>${esc(d.plain)}</p>
      ${n===0 || electronic ? `<p class="scope">${esc(scope)}</p>` : ""}
      <div class="build-links"><button data-step="details">${m.inspect ? T("Modeldeki yeri","In the model") : m.mode==="buy" ? T("Temin ve bağlantı","Parts and fitting") : T("Yapım ve montaj","Make and fit")} ↓</button>${template}</div>
      ${section(m.label ? T("Modeldeki yeri","In the model") : m.mode==="buy" ? T("Parçayı seç","Choose the part") : T("Malzemeyi hazırla","Gather supplies"),
        line(m.qty ? esc(m.qty)+" ×" : "", names) + line("",m.why) +
        line(T("Nereden?","Where?"),m.label ? "" : src.where?.join(" · ")) + line("",src.spec) + line(T("Alternatif","Alternative"),src.alt) +
        line(T("Arama terimi","Search term"),src.search?.filter(q=>!names?.includes(q)).join(" · ")) +
        line(T("Araçlar","Tools"),m.tools?.join(" · ")))}
      ${safety ? `<p class="take-care">${esc(safety)}</p>` : ""}
      ${section(m.mode==="mod" ? L.howMod : T("Parçayı yap","Make the part"),ol(prep))}
      ${section(m.label ? T("Bağlantısı","Connection") : electronic && !workshop ? T("Bağlantıyı incele","Trace the connection") : T("Yerine tak","Fit the part"), line("",m.joins) + line(T("Bağlandığı parçalar","Connects to"),neighbours.join(" · ")))}
      ${section(T("Sonucu gözle","What to look for"),line("",m.check) + line("",m.remedy))}
      <button class="primary" data-step="next">${n===ordered.length-1 ? next.textContent : T("Sıradaki","Next")+" · "+esc(ordered[n+1].name)+" ›"}</button>`;
    workshop?.gauge?.(article.querySelector(".build-links"),lang==="en");
  }
  return {render,template};
}
