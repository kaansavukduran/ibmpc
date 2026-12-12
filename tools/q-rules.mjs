// exploded-3d-q content rules, copied from the skill's scripts/check.mjs (the browser part reads window.__exploded.PARTS).
// Self-contained: tools/q-check.mjs sends its source into the page.
export function contentCheck(PARTS) {
  const errs = [], warns = [];
  const ids = new Set(PARTS.map((d) => d.id));
  for (const d of PARTS) {
    const m = d.make, at = `${d.id}:`;
    if (!m) { errs.push(`${at} make yok`); continue; }
    if (!["diy", "mod", "buy"].includes(m.mode)) errs.push(`${at} make.mode diy/mod/buy değil`);
    if (!d.plain) errs.push(`${at} plain yok`);
    if (!m.joins) errs.push(`${at} make.joins yok (nasıl bağlanır)`);
    if (m.mode === "diy" || m.mode === "mod") {
      if (!(m.materials?.length)) errs.push(`${at} make.materials yok`);
      if (!(m.tools?.length)) errs.push(`${at} make.tools yok`);
      if (!(m.steps?.length >= 3)) errs.push(`${at} make.steps en az 3 adım olmalı`);
      if (!m.check) warns.push(`${at} make.check yok (doğru oldu mu testi)`);
    }
    if (m.mode === "buy" || m.mode === "mod") {
      if (!m.source?.names?.length) errs.push(`${at} make.source.names yok (piyasadaki adı)`);
      if (!m.source?.where?.length) errs.push(`${at} make.source.where yok (nerelerde bulunur)`);
      if (!m.inspect && !m.source?.search?.length) warns.push(`${at} make.source.search yok`);
    }
    if (m.mode === "buy" && !m.why) warns.push(`${at} make.why yok (neden evde yapılamaz)`);
    for (const c of m.connects || []) if (!ids.has(c)) errs.push(`${at} connects bilinmeyen parça: ${c}`);
    for (const l of m.source?.links || []) if (!/^https:\/\//.test(l.url || "")) errs.push(`${at} link https değil`);
    if (/₺|\$\s?\d|\d\s?(TL|USD|EUR)\b/.test(JSON.stringify(m)) && !m.source?.priceDate) warns.push(`${at} fiyat var ama source.priceDate yok`);
  }
  return { errors: errs, warnings: warns };
}

