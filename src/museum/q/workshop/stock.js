export function stock(part,T,pair,guide,remedy,extras={}) {
  const m=part.make;
  const name=T(...pair);
  const type=extras.mode || m.mode;
  const join=extras.join ? T(...extras.join) : m.joins;
  const prep=m.steps.filter(s=>s!==m.joins);
  Object.assign(m,{
    mode:type,qty:extras.qty ?? 1,
    materials:[name,...(extras.extra || []).map(x=>T(...x))],
    tools:extras.tools?.map(x=>T(...x)) || m.tools,
    steps:[...prep,join],joins:join,remedy:T(...remedy),
    source:{names:[name],spec:T(...guide),search:[name],
      where:[extras.where ? T(...extras.where) : T("Kırtasiye veya maket malzemecisi","Stationery or model shop")],
      alt:extras.alt ? T(...extras.alt) : undefined}
  });
}
