"""Extract desktop chipset records from saved Wikipedia socket pages.

Usage: python3 -I tools/wp_chipsets.py PAGES_DIR CONFIG_JSON OUT_JSON

CONFIG_JSON (data/families/chipsets.json) names, per socket: the page, the table heading(s), the table shape
("rows": one chipset per row; "columns": one chipset per column) and the support keys (CPU generations).
Each cell keeps its footnotes: a support cell that says "Varies"/"Partial" and whose footnote mentions a BIOS
update becomes "bios". Values copied from Wikipedia are CC BY-SA 4.0 (data/LICENSE.md). Nothing is guessed:
a value that is not in the table stays absent.
"""
import json
import re
import sys

from bs4 import BeautifulSoup

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from wp_cpus import clean, date, revision_of, slug, wp_source  # noqa: E402


def note_texts(soup, cell):
    out = []
    for sup in cell.find_all("sup"):
        a = sup.find("a", href=re.compile(r"#cite_note-"))
        if not a:
            continue
        nid = a["href"].split("#", 1)[1]
        el = soup.find(id="mw-reference-text-" + nid) or soup.find(id=nid)
        if el:
            t = clean(el.get_text(" ")).lstrip("↑ ").strip()
            if not re.search(r'Retrieved|Archived from|"[^"]+" \.', t):  # keep explanatory notes, not citations
                out.append(t)
    return out


def grid(soup, table):
    """Expand row/col spans: grid[r][c] = (text without footnote marks, [footnote texts])."""
    rows, spans = [], {}
    for r, tr in enumerate(table.find_all("tr")):
        row, c = [], 0
        cells = tr.find_all(["td", "th"], recursive=False)
        it = iter(cells)
        while True:
            while (r, c) in spans:
                row.append(spans.pop((r, c)))
                c += 1
            cell = next(it, None)
            if cell is None:
                break
            notes = note_texts(soup, cell)
            for s in cell.find_all(["sup", "style"]):
                s.decompose()
            val = (clean(cell.get_text(" ")), notes)
            rs, cs = int(cell.get("rowspan", 1) or 1), int(cell.get("colspan", 1) or 1)
            for dc in range(cs):
                row.append(val)
                for dr in range(1, rs):
                    spans[(r + dr, c + dc)] = val
            c += cs
        rows.append(row)
    return rows


def support(text, notes):
    t = text.lower()
    if t.startswith("yes") and not notes:
        return "yes"
    if t.startswith("yes") and any("bios" in n.lower() for n in notes):
        return "bios"
    if t.startswith("yes"):
        return "yes"
    if t.startswith("no"):
        return "no"
    if any("bios" in n.lower() for n in notes):
        return "bios"
    if t.startswith("partial"):
        return "partial"
    if t.startswith("varies"):
        return "varies"
    return None


def oc(text):
    t = text.lower()
    if t.startswith("yes"):
        return "yes"
    if t.startswith("limited") or "bclk on some" in t:
        return "limited"
    if t.startswith("no") or t.startswith("ram only"):
        return "no"
    return None


def first_int(text):
    m = re.search(r"\d+", text or "")
    return int(m.group(0)) if m else None


def lanes_of(text):
    """'PCIe 2.0 ×6' → (2, 6); 'Up to ×8' → (None, 8); '×12' → (None, 12)."""
    gen = re.search(r"PCIe\s*(\d)", text or "")
    n = re.search(r"[x×]\s*(\d+)", text or "")
    return (int(gen.group(1)) if gen else None, int(n.group(1)) if n else None)


def from_rows(g, sk, fam):
    head = [" / ".join(dict.fromkeys(g[i][c][0] for i in range(sk["headerRows"]))).lower() for c in range(len(g[0]))]
    find = lambda *keys: next((i for i, h in enumerate(head) if all(k in h for k in keys)), None)  # noqa: E731
    i_lanes, i_sata, i_oc, i_date = find("pcie support"), find("sata"), find("overclocking"), find("release date")
    out = []
    for row in g[sk["headerRows"]:]:
        name = row[0][0]
        if not name or name in sk.get("exclude", []):
            continue
        rec = {"name": name, "released": date(row[i_date][0]), "cpuOverclock": oc(row[i_oc][0])}
        gen, n = lanes_of(row[i_lanes][0])
        rec["chipsetLanes"] = [{"gen": gen, "lanes": n}] if gen and n else []
        sata = first_int(row[i_sata][0])
        if sata is not None:
            rec["sataMax"] = sata
        sup, notes = {}, {}
        for key in sk["supportKeys"]:
            i = find("cpu support", key.lower())
            i = next((j for j, h in enumerate(head) if h.endswith("/ " + key.lower())), i)
            if i is None:
                continue
            sup[key] = support(*row[i])
            if row[i][1]:
                notes[key] = row[i][1][0]
        rec["cpuSupport"] = sup
        rec["_notes"] = notes
        out.append(rec)
    return out


def from_columns(g, sk, fam):
    width = max(len(r) for r in g)
    label_cols = sk.get("labelCols", 3)
    names = [c for c in g[0][label_cols:]]
    rows = {}
    for r in g[1:]:
        if len(r) <= label_cols:
            continue
        lab = " / ".join(dict.fromkeys(x[0] for x in r[:label_cols])).lower()
        rows.setdefault(lab, r[label_cols:])
    find = lambda *keys: next((v for k, v in rows.items() if all(x in k for x in keys)), None)  # noqa: E731
    out = []
    for ci, (name, _) in enumerate(names):
        if not name or ci >= width - label_cols:
            continue
        val = lambda row: (row[ci] if row is not None and ci < len(row) else ("", []))  # noqa: E731
        rec = {"name": name}
        d = val(find("release date"))[0]
        q = re.match(r"Q[1-4]\s+(\d{4})", d)
        rec["released"] = q.group(1) if q else date(d)
        rec["cpuOverclock"] = oc(val(find("overclocking"))[0])
        mo = val(find("overclocking"))[0].lower()
        if sk.get("memOcInTable") and mo:
            rec["memOverclock"] = mo.startswith("yes") or mo.startswith("ram")
        dimms = first_int(val(find("dimm slots"))[0])
        if dimms:
            rec["dimmsMax"] = dimms
        sata = first_int(val(find("sata", "ports"))[0])
        if sata is not None:
            rec["sataMax"] = sata
        link = val(find("bus interface"))[0] or val(find("to cpu"))[0]
        if link:
            rec["link"] = link
        lanes = []
        for gen in (5, 4, 3):
            cell = val(find("pch pci express", f"/ {gen}.0"))[0] or val(find("chipset features / pcie lanes", f"gen {gen}"))[0]
            n = first_int(re.sub(r"[x×]", "", cell)) if cell else None
            if n:
                lanes.append({"gen": gen, "lanes": n})
        rec["chipsetLanes"] = lanes
        # GPU slot: PCIe generation and whether 2×8 is possible.
        if sk["vendor"] == "Intel":
            cfg5 = val(find("processor pci express", "/ 5.0"))[0]
            rec["gpuSlotGen"] = 5 if cfg5 else 4
            rec["x16Split"] = "2×8" in cfg5.replace("x", "×")
            m2 = val(find("5.0 (for m.2)"))[0]
            rec["m2CpuGen"] = 5 if m2 else 4
        else:
            x16 = val(find("pcie 5.0 support / x16"))[0].lower()
            rec["gpuSlotGen"] = 5 if x16.startswith("yes") else 4
            if x16.startswith("optional"):
                rec["gpuSlotGen5"] = "optional"
            m2 = val(find("pcie 5.0 support / m.2"))[0].lower()
            rec["m2CpuGen"] = 5 if ("yes" in m2 or "optional" in m2) else 4
            if "optional" in m2:
                rec["m2CpuGen5"] = "optional"
            cfg = val(find("x16 slot configurations"))[0]
            rec["x16Split"] = "2×8" in cfg.replace("x", "×")
        sup = {}
        cpu_txt = val(find("cpu support"))[0]
        for key in sk["supportKeys"]:
            cell = val(find("cpu support", "/ " + key.lower()))
            if cell[0]:
                sup[key] = support(*cell)
                if cell[1]:
                    rec.setdefault("_notes", {})[key] = cell[1][0]
            elif cpu_txt:
                m = re.search(re.escape(key) + r"\s*(\(([^)]*)\))?", cpu_txt, re.I)
                sup[key] = "no" if not m else ("bios" if m.group(2) and "bios" in m.group(2).lower() else "yes")
                if m and m.group(2):
                    rec.setdefault("_notes", {})[key] = m.group(2)
        rec["cpuSupport"] = sup
        out.append(rec)
    return out


def from_legacy(g, sk, tb):
    """Older Intel tables (LGA 1151, LGA 1200): one chipset per column, one support row per CPU generation
    (or one "CPU support" text row), the CPU PCIe version in the row label ("Processor PCI Express v3.0")."""
    lc = tb.get("labelCols", 2)
    rows = {}
    for r in g[1:]:
        if len(r) > lc:
            rows.setdefault(" / ".join(dict.fromkeys(x[0] for x in r[:lc])).lower(), r[lc:])
    find = lambda *keys: next(((k, v) for k, v in rows.items() if all(x in k for x in keys)), (None, None))  # noqa: E731
    out = []
    for ci, (name, _) in enumerate(g[0][lc:]):
        if not name or name in sk.get("exclude", []):
            continue
        val = lambda kv: (kv[1][ci][0] if kv[1] is not None and ci < len(kv[1]) else "")  # noqa: E731
        rec = {"name": name}
        d = val(find("release date"))
        q = re.match(r"Q[1-4]\s*(?:'(\d\d)|(\d{4}))", d)
        rec["released"] = ("20" + q.group(1) if q.group(1) else q.group(2)) if q else date(d)
        o = val(find("overclocking")).lower()
        rec["cpuOverclock"] = "yes" if (o.startswith("yes") or "multiplier" in o) else "limited" if ("bclk" in o or "thermal limits" in o) else "no" if (o.startswith("no") or o.startswith("ram only")) else None
        if o.startswith("ram only") or "+ ram" in o or o.startswith("yes"):
            rec["memOverclock"] = True
        elif o.startswith("no"):
            rec["memOverclock"] = False
        for key, field in (("dimm slots", "dimmsMax"), ("sata 3.0", "sataMax")):
            n = first_int(val(find(key)))
            if n:
                rec[field] = n
        link = val(find("bus interface"))
        if link:
            rec["link"] = re.sub(r"\s*x(\d)", r" ×\1", link.split(" (")[0])
        pch = val(find("pch pci express"))
        m = re.match(r"(\d+)\s*×\s*(\d)\.0", pch)
        if m:
            rec["chipsetLanes"] = [{"gen": int(m.group(2)), "lanes": int(m.group(1))}]
        elif first_int(pch):
            rec["chipsetLanes"] = [{"gen": tb["pchGen"], "lanes": first_int(pch)}]
            rec.setdefault("fieldStatus", {})["chipsetLanes"] = "ASSUMED"
        else:
            rec["chipsetLanes"] = []
        lab, cfg = find("processor pci express")
        cfg = val((lab, cfg)).replace("x", "×")
        rec["gpuSlotGen"] = int(re.search(r"v(\d)", lab).group(1))
        rec["x16Split"] = "2 ×8" in cfg or "2×8" in cfg
        if "1×4" in cfg.replace(" ", "") and rec["gpuSlotGen"] >= 4:
            rec["m2CpuGen"] = rec["gpuSlotGen"]
        sup, notes = {}, {}
        for key, how in tb["support"].items():
            if how == "native":
                sup[key] = "yes"
                continue
            if how == "text":
                t = val(find("cpu support"))
                m = re.search(re.escape(key) + r"[-\w]*\s*(\(([^)]*)\))?", t, re.I)
                sup[key] = "no" if not m else ("bios" if m.group(2) and "bios" in m.group(2).lower() else "yes")
                if m and m.group(2):
                    notes[key] = m.group(2)
                continue
            t = val(find(how))
            sup[key] = "bios" if t.lower().startswith("yes") and "bios" in t.lower() else support(t, [])
            if sup[key] == "bios":
                notes[key] = t
        rec["cpuSupport"] = {k: v for k, v in sup.items() if v}
        if notes:
            rec["_notes"] = notes
        out.append(rec)
    return out


def main():
    pages_dir, cfg_path, out_path = sys.argv[1:4]
    cfg = json.load(open(cfg_path, encoding="utf-8"))
    records, revs = [], {}
    for sk in cfg["sockets"]:
        soup = BeautifulSoup(open(f"{pages_dir}/{re.sub(r'[()+]', '', sk['page'])}.html", encoding="utf-8").read(), "lxml")
        rev = revs[sk["page"]] = revision_of(soup)
        for tb in sk.get("tables") or [{"heading": h} for h in sk["headings"]]:
            heading = tb["heading"]
            h = next(x for x in soup.find_all(["h2", "h3"]) if clean(x.get_text(" ")) == heading)
            g = grid(soup, h.find_next("table"))
            if sk["shape"] == "legacy":
                rows = from_legacy(g, sk, tb)
            else:
                rows = from_rows(g, sk, cfg) if sk["shape"] == "rows" else from_columns(g, sk, cfg)
            for rec in rows:
                for name in rec.pop("name").split(" / "):
                    name = name.strip()
                    notes = rec.get("_notes", {})
                    r = {"id": slug(f"{sk['vendor']} {name}"), "kind": "chipset", "name": f"{sk['vendor']} {name}",
                         "vendor": sk["vendor"], "sockets": [sk["socket"]], "mem": sk["mem"],
                         **{k: v for k, v in rec.items() if k != "_notes" and v is not None},
                         "status": "SOURCED", "sources": [wp_source(sk["page"], rev, 2026)]}
                    bios = [k for k, v in r["cpuSupport"].items() if v == "bios"]
                    if bios:
                        r["biosUpdateFor"] = bios
                    if notes:
                        r["supportNotes"] = notes
                    for k, v in sk.get("assumed", {}).get(name, {}).items():
                        r[k] = v
                        r.setdefault("fieldStatus", {})[k] = "ASSUMED"
                    if not r.get("released"):
                        r["released"] = str(sk["year"])
                        r.setdefault("fieldStatus", {})["released"] = "ASSUMED"
                    records.append(r)
    json.dump(records, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(records)} records → {out_path} (revisions {revs})")


if __name__ == "__main__":
    main()
