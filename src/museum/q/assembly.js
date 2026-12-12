// Both layouts teach from the same part record. Preserve sourcing, measurement
// and safety notes when an item is only shown in the model.
export function lessonTopics({part, P, ORDER, workshop, tab, T, electronic, note}){
  const m=part.make, src=m.source||{};
  const study=!!(m.inspect||m.label);
  const buy=m.mode==="buy";
  const prior=(m.connects||[]).filter(key=>P.has(key)&&ORDER.indexOf(key)<ORDER.indexOf(part.id));
  const joined=prior.map(key=>P.get(key).def.name);
  const safety=m.safety || (electronic?T("Gücü kes. Güç kaynağını açma.","Disconnect power. Keep the power supply closed."):"");
  const supplies=(buy?src.names:m.materials)?.join(" · ");
  const stock=supplies && (m.qty?m.qty+" × ":"")+supplies;
  const scope=workshop?.intro || (electronic?T("Lehimli parçaları ve kapalı üniteleri yalnızca modelde incele.","Explore soldered parts and sealed units only on the model."):note);
  const text=(label,value)=>value&&label+" · "+value;
  const prep=(m.steps||[]).filter(s=>s!==m.joins);
  const topic=(title,lines,kind)=>({title,lines:[...new Set(lines.filter(Boolean))],kind});
  if(tab==="card")return [
    topic(T("Görevi","Role"),[part.plain,part.like,part.detail]),
    topic(T("Bağlantı","Connection"),[m.joins,m.check],"links"),
    topic(T("Ayrıntı","Details"),[part.without,m.why,note])
  ];
  if(tab==="bom")return [
    topic(study?T("Modelde","Model"):T("Malzeme","Supplies"),[
      m.label,stock,src.spec,text(T("Araçlar","Tools"),m.tools?.join(" · ")),safety]),
    topic(study?T("Ayrıntı","Details"):T("Temin","Sourcing"),[
      m.why,!study&&src.names?.join(" · "),!study&&src.where?.join(" · "),src.alt,
      text(T("Süre","Time"),m.time),text(T("Zorluk","Difficulty"),m.difficulty?m.difficulty+"/5":""),
      scope],"sources")
  ];
  return [
    topic(study?T("İncele","Inspect"):T("Hazırla","Prepare"),[
      m.label,(study||part.id===ORDER[0])&&scope,safety,buy&&stock,buy&&src.spec,...prep,!prep.length&&part.plain],"prep"),
    topic(study?T("Bağlantı","Connection"):T("Yerleştir","Fit"),[
      m.joins,text(T("Bağlandığı parçalar","Connects to"),joined.join(", "))],"fit"),
    topic(T("Kontrol","Check"),[m.check,m.remedy,part.without])
  ];
}
