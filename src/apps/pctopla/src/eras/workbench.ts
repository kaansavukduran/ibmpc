import { pick } from "../i18n";
import { l, post, profiles, type Profile } from "./builds";

const t=(tr:string,en:string)=>pick(l(tr,en));
const key=(p:Profile)=>"pctopla.era.v1."+p.id;
function load(p:Profile) {
  const parts:Record<string,string>={};
  try{
    const old=JSON.parse(localStorage.getItem(key(p))||"{}");
    for(const s of p.stations){
      if(old[s.id]!==s.fit && old[s.id]!==s.other) break;
      parts[s.id]=old[s.id];
    }
  }catch{ /* An empty bench works without storage. */ }
  return parts;
}

export function mountWorkbench(host:HTMLElement,era:string) {
  const models=profiles.filter(p=>p.era===era);
  if(!models.length)return;
  const wanted=new URLSearchParams(location.search).get("profile");
  let p=models.find(x=>x.id===wanted)??models[0]!;
  let parts=load(p);
  const redraw=(focus=false)=>{
    const {issue,output}=post(p,parts);
    const step=p.stations.findIndex(s=>s===issue);
    const n=issue?step:p.stations.length;
    const fitted=p.stations.filter(s=>parts[s.id]);
    const message=issue && parts[issue.id]?pick(issue.hint):"";
    const options=issue?[issue.fit,issue.other].sort():[];
    host.innerHTML=`
      <h4>${t("Dönem montajı","Period build")}</h4>
      <div class="row">${models.map(x=>`<button data-profile="${x.id}" aria-pressed="${p===x}" type="button">${x.year} · ${x.cpu}</button>`).join("")}</div>
      <p><b>${p.board}</b> · ${n}/${p.stations.length}</p>
      <progress value="${n}" max="${p.stations.length}" aria-label="${t("Montaj","Assembly")}"></progress>
      <ol>${fitted.map(s=>`<li>${pick(s.label)} · ${parts[s.id]}</li>`).join("")}</ol>
      <div aria-live="polite">
      ${issue?`<fieldset><legend>${step+1}. ${pick(issue.label)}</legend>
      ${message?`<p role="alert">${message}</p>`:""}
      <div class="row">${options.map((v,k)=>`<button type="button" data-option="${k}" aria-pressed="${v===parts[issue.id]}">${v}</button>`).join("")}</div>
      ${issue.part?`<a class="btn" href="./parca.html?d=pc-${issue.part}">${t("Örnek parçayı incele","Inspect example part")} →</a>`:""}
      </fieldset>`:`<pre tabindex="-1" class="era-post">${output}</pre>`}
      </div>
      <div class="row">${fitted.length?`<button data-remove type="button">${t("Son parçayı sök","Remove last part")}</button>`:""}
      ${!issue?`<button data-fault type="button">${t("Bellek arızasını dene","Try a memory fault")}</button>`:""}</div>
      <p class="note">${t("Öğretici POST. Örnek yapı ve parça çizimleri temsilidir. İnceleme kaynağı","Teaching POST. Illustrative configuration and parts. Further reading")} · <a href="${p.url}" target="_blank" rel="noopener">${p.reference}</a></p>`;
    if(focus)host.querySelector<HTMLElement>("[data-option],.era-post")?.focus();
    host.onclick=e=>{
      const b=(e.target as HTMLElement).closest("button");
      if(!b)return;
      if(b.dataset.profile) {
        p=models.find(x=>x.id===b.dataset.profile)??p;
        parts=load(p);
        redraw();
        host.querySelector<HTMLElement>('[data-profile][aria-pressed="true"]')?.focus();
        return;
      }
      if(issue && b.hasAttribute("data-option")) parts[issue.id]=options[Number(b.dataset.option)]!;
      else if(b.hasAttribute("data-remove") && fitted.length) delete parts[fitted.at(-1)!.id];
      else if(b.hasAttribute("data-fault")) parts.ram=p.stations.find(s=>s.id==="ram")!.other;
      else return;
      try{localStorage.setItem(key(p),JSON.stringify(parts));}catch{ /* optional */ }
      redraw(true);
    };
  };
  redraw();
}
