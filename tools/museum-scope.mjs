// Only a single patch commit that adds standalone devices can take the short path.
// Updates, removals, shared code, multiple commits and uncertain diffs run all suites.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { Q_LOADERS } from "../src/museum/q/index.js";

// Give each worker a mix of eras. Each model still gets both languages,
// the full physics audit and seven screenshots per language.
const ids = Object.keys(Q_LOADERS);
const groups = 3;
const full = ["smoke","smoke-second","accessibility","geometry"].map(suite=>({suite,targets:""}));
for (const suite of ["parts-tr","parts-en"]) {
  for (let group=0; group<groups; group++) {
    const targets = ids.filter((_, i)=>i%groups===group).join(" ");
    full.push({suite, shard:(group+1)+"/"+groups, targets});
  }
}

export function scope(before,head="HEAD") {
  const git = (...args)=>execFileSync("git",args,{encoding:"utf8",stdio:["ignore","pipe","ignore"]}).trimEnd();
  if(!before || !/^[a-f0-9]{40}$/.test(before)) return full;
  try {
    if(git("rev-parse",head+"^")!==before) return full;
    const files=git("diff","--name-status",before,head).split("\n").map(line=>line.split("\t"));
    const version = ref=>JSON.parse(git("show",ref+":package.json")).version;
    const [major,minor,patch]=version(head).split(".").map(Number);
    if(patch<1 || version(before)!==[major,minor,patch-1].join(".")) return full;
    const ids = new Set();
    const devices = new Set();
    for(const [status,file] of files) {
      if(status==="A") {
        const m=/^src\/museum\/(devices|q)\/([a-z][a-z0-9-]*)\.js$/.exec(file);
        if(!m) return full;
        (m[1]==="q"?ids:devices).add(m[2]);
        continue;
      }
      if(status!=="M") return full;
      if(["CHANGELOG.md","docs/PLAN-BIRLESIK.md","tests/museum/mechanisms.test.ts"].includes(file)) continue;
      const lines=git("diff","-U0",before,head,"--",file).split("\n")
        .filter(l=>/^[+-]/.test(l) && !/^(--- |\+\+\+ )/.test(l));
      if(["package.json","package-lock.json"].includes(file)) {
        if(!lines.every(l=>/^[+-]\s+"version": "\d+\.\d+\.\d+",?$/.test(l))) return full;
      } else if(["src/museum/catalog.js","src/museum/catalog-en.js","src/museum/devices/index.js","src/museum/q/index.js"].includes(file)) {
        if(lines.some(l=>l.startsWith("-"))) return full;
      } else return full;
    }
    if(!ids.size || ids.size>4 || devices.size!==ids.size || [...ids].some(id=>!devices.has(id))) return full;
    return [{suite:"additions",targets:[...ids].sort().join(" ")}];
  } catch { return full; }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify({include:scope(process.env.BEFORE)}));
}
