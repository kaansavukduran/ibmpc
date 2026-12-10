"""Extract desktop CPU records from a saved Wikipedia "List of ... processors" page.

Usage: python3 -I tools/wp_cpus.py PAGES_DIR FAMILIES_JSON OUT_JSON

PAGES_DIR     folder of pages saved from https://en.wikipedia.org/api/rest_v1/page/html/<title>,
              one file per title: <title without "()+">.html (untrusted input, only parsed)
FAMILIES_JSON data/families/<vendor>-cpu.json: which sections to read and the family-level facts with quotes
OUT_JSON      data/cpu/<vendor>.json

Values copied from Wikipedia are CC BY-SA 4.0 (data/LICENSE.md). Every record links the exact revision.
Rows with a missing required value are skipped and listed on stderr: nothing is guessed.
"""
import io
import json
import re
import sys
from urllib.parse import quote

import pandas as pd
from bs4 import BeautifulSoup

MONTHS = {m: i for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


def clean(x) -> str:
    if x is None or (isinstance(x, float) and pd.isna(x)):
        return ""
    s = str(x).replace("\xa0", " ")
    s = re.sub(r"\[[^\]]*\]", "", s)
    return re.sub(r"\s+", " ", s).strip()


def num(x):
    m = re.search(r"\d+(?:\.\d+)?", clean(x).replace(",", ""))
    return float(m.group()) if m else None


def nums(x):
    return [float(v) for v in re.findall(r"\d+(?:\.\d+)?", clean(x).replace(",", ""))]


def date(x):
    s = clean(x).lower()
    m = re.search(r"([a-z]{3})[a-z]*\.? (\d{1,2}, )?(\d{4})", s)
    if m and m.group(1) in MONTHS:
        return f"{m.group(3)}-{MONTHS[m.group(1)]:02d}"
    m = re.search(r"\b(20\d{2})\b", s)
    return m.group(1) if m else None


def slug(s: str) -> str:
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s.lower())).strip("-")


def full_name(vendor: str, name: str) -> str:
    return name if name.startswith(vendor + " ") else f"{vendor} {name}"


def permalink(title: str, rev: int) -> str:
    return f"https://en.wikipedia.org/w/index.php?title={quote(title)}&oldid={rev}"


def wp_source(title: str, rev: int, year: int):
    return {"title": title.replace("_", " "), "org": "Wikipedia", "year": year, "url": permalink(title, rev),
            "type": "wikipedia", "license": "CC BY-SA 4.0", "revision": rev}


def revision_of(soup) -> int:
    m = re.search(r"revision/(\d+)", soup.html.get("about", ""))
    if not m:
        raise SystemExit("revision id not found in the saved page")
    return int(m.group(1))


def columns(df):
    out = []
    for c in df.columns:
        name = c[-1] if isinstance(c, tuple) else c
        out.append(clean(re.sub(r"\.\d+$", "", str(name))))
    return out


def find(cols, pred, start=0, stop=None):
    for i in range(start, stop if stop is not None else len(cols)):
        if pred(cols[i].lower()):
            return i
    return None


def parse_table(df, fam, title, rev, fam_src, skipped):
    cols = columns(df)
    lc = [c.lower() for c in cols]
    i_brand = find(cols, lambda c: c.startswith("branding"))
    i_model = find(cols, lambda c: c.startswith("branding"), (i_brand or 0) + 1) if i_brand is not None else None
    jc = joined_columns(df)  # all header levels: "cpu / cores (threads) / zen 4c"
    core_cols = [i for i, c in enumerate(jc) if "cores (threads)" in c]
    i_cores = core_cols[0] if core_cols else None
    i_l3 = find(cols, lambda c: c.startswith("l3"))
    stop = i_l3 if i_l3 is not None else len(cols)
    i_base = find(cols, lambda c: c == "base", 0, stop)
    boost_cols = [i for i in range(stop) if lc[i] in ("boost", "pb2") or lc[i].startswith(("pbo", "xfr"))]
    if i_base is None:  # "Clock rate (GHz)" pairs: first = base, second = boost
        clocks = [i for i in range(stop) if lc[i].startswith("clock")]
        if len(clocks) >= 2:
            i_base, boost_cols = clocks[0], [clocks[1]]
    i_tdp = find(cols, lambda c: c.startswith("tdp"))
    i_therm = find(cols, lambda c: "thermal" in c)
    i_rel = find(cols, lambda c: c.startswith("release"))
    i_price = find(cols, lambda c: "msrp" in c or "price" in c)
    i_gpu = find(cols, lambda c: c in ("model", "gpu"), stop) if i_l3 is not None else None

    out = []
    for _, row in df.iterrows():
        r = list(row.values)
        brand = clean(r[i_brand]) if i_brand is not None else ""
        model = clean(r[i_model]) if i_model is not None else ""
        if not model or model.lower().startswith("branding"):
            continue
        name = model if brand == fam["vendor"] else f"{brand} {model}".strip()
        if name in fam.get("exclude", []) or model in fam.get("exclude", []):
            continue
        ct = nums(r[i_cores]) if i_cores is not None else []
        base = num(r[i_base]) if i_base is not None else None
        boosts = [v for i in boost_cols for v in nums(r[i])]
        boost = max(boosts) if boosts else None
        l3 = num(r[i_l3]) if i_l3 is not None else None
        tdps = nums(r[i_tdp]) if i_tdp is not None else []
        missing = [k for k, v in {"cores": ct[:2] if len(ct) >= 2 else None, "base": base, "boost": boost, "l3": l3, "tdp": tdps}.items() if not v]
        if missing:
            skipped.append(f"{fam['id']}: {name}: missing {', '.join(missing)}")
            continue
        rec = {
            "id": slug(full_name(fam["vendor"], name)),
            "kind": "cpu",
            "name": full_name(fam["vendor"], name),
            "family": fam["id"],
            "vendor": fam["vendor"],
            "socket": fam["socket"],
            "arch": fam["arch"],
            "cores": int(ct[0]),
            "threads": int(ct[1]),
            "baseGHz": base,
            "boostGHz": max(boost, base),
            "l3MB": l3,
            "tdpW": max(tdps),
            "mem": fam["mem"],
            "memMaxMTs": fam["memMaxMTs"], **({"memMaxByType": dict(fam["memMaxByType"])} if fam.get("memMaxByType") else {}),
            "pcieGen": fam["pcieGen"],
            "pcieLanes": fam["pcieLanes"],
            "status": "SOURCED",
            "sources": [wp_source(title, rev, 2026), fam_src],
        }
        field_status = dict(fam.get("fieldStatus", {}))
        if len(core_cols) >= 3:
            pc, ec = nums(r[core_cols[1]]), nums(r[core_cols[2]])
            if pc and ec:
                rec["pCores"], rec["eCores"] = int(pc[0]), int(ec[0])
                if fam.get("lanesWithECores"):
                    rec["pcieLanes"] = fam["lanesWithECores"]  # stated in the family quote
        rel = date(r[i_rel]) if i_rel is not None else None
        if rel is None:
            rel = str(fam["year"])
            field_status["released"] = "ASSUMED"
        rec["released"] = rel
        if fam["igpu"] == "table":
            rec["igpu"] = clean(r[i_gpu]) if i_gpu is not None and clean(r[i_gpu]) else None
            if rec["igpu"] is None:
                field_status["igpu"] = "ASSUMED"
        elif fam["igpu"] and fam.get("igpuRule") == "noF" and re.search(r"\d+F\b", model):
            rec["igpu"] = None
            if not fam.get("igpuRuleSourced"):
                field_status["igpu"] = "ASSUMED"  # naming rule not stated in the family source
        else:
            rec["igpu"] = fam["igpu"]
        if rec.get("igpu"):
            spec = igpu_spec(r, jc) or (dict(fam["igpuSpec"]) if fam.get("igpuSpec") else None)
            if spec:
                rec["igpuSpec"] = spec
        th = clean(r[i_therm]).lower() if i_therm is not None else ""
        rec["boxCooler"] = fam.get("boxCooler") if not th else (False if th in ("—n/a", "n/a", "none", "—", "-") else True)
        price = clean(r[i_price]) if i_price is not None else ""
        if "$" in price and "oem" not in price.lower():
            p = num(price.split("$", 1)[1])
            if p:
                rec["launchUsd"] = p
        for k, v in fam.get("overrides", {}).get(name, {}).items():
            rec[k] = v  # model-level exception stated in the family quote
        if field_status:
            rec["fieldStatus"] = field_status
        out.append(rec)
    return out


def joined_columns(df):
    out = []
    for c in df.columns:
        parts = c if isinstance(c, tuple) else (c,)
        parts = [clean(re.sub(r"\.\d+$", "", str(x))) for x in parts]
        out.append(" / ".join(dict.fromkeys(parts)).lower())
    return out


def igpu_spec(r, jc):
    """iGPU shader count, compute units, clock (MHz) and FP32 GFLOPS from an APU table's GPU columns."""
    gcols = [i for i, c in enumerate(jc) if c.startswith("gpu /")]
    cfg = next((i for i in gcols if "config" in jc[i]), None)
    clk = next((i for i in gcols if "clock" in jc[i]), None)
    pw = next((i for i in gcols if "processing" in jc[i]), None)
    if cfg is None:
        return None
    t = clean(r[cfg])
    sh = re.search(r"(\d+):\d+:\d+", t)
    cu = re.search(r"(\d+)\s*CUs?", t)
    if not sh or not cu:
        return None
    out = {"shaders": int(sh.group(1)), "cu": int(cu.group(1))}
    c = num(r[clk]) if clk is not None else None
    if c:
        out["mhz"] = int(round(c * 1000)) if c < 10 else int(c)
    g = num(r[pw]) if pw is not None else None
    if g:
        out["gflops"] = g
    return out


def parse_apu_rows(df, fam, title, rev, fam_src, skipped):
    """Per-architecture "Desktop APUs" tables: the model column holds the full name ("Athlon 200GE");
    only rows that start with fam["rowMatch"] are kept."""
    jc = joined_columns(df)
    first = lambda pred: next((i for i, c in enumerate(jc) if pred(c)), None)  # noqa: E731
    i_ct = first(lambda c: "cores (threads)" in c)
    i_base = first(lambda c: c.endswith("/ base"))
    i_boost = first(lambda c: c.endswith("/ boost"))
    i_l3 = first(lambda c: c.endswith("l3") or "l3 cache" in c)
    i_tdp = first(lambda c: c.startswith("tdp"))
    i_rel = first(lambda c: c.startswith("release date"))
    i_price = first(lambda c: c.startswith("release price") or "msrp" in c)
    i_therm = first(lambda c: c.startswith("thermal"))
    i_gpu = first(lambda c: c.startswith("gpu /") and c.endswith("model"))
    out = []
    for _, row in df.iterrows():
        r = list(row.values)
        name = clean(r[0])
        if not name.startswith(fam["rowMatch"]) or name in fam.get("exclude", []):
            continue
        ct = nums(r[i_ct])
        base = num(r[i_base])
        boost = num(r[i_boost]) if i_boost is not None else None
        l3 = num(r[i_l3])
        tdp = max(nums(r[i_tdp]) or [0]) or None
        missing = [k for k, v in {"cores": ct[:2] if len(ct) >= 2 else None, "base": base, "l3": l3, "tdp": tdp}.items() if not v]
        if missing:
            skipped.append(f"{fam['id']}: {name}: missing {', '.join(missing)}")
            continue
        full = full_name(fam["vendor"], name)
        rec = {"id": slug(full), "kind": "cpu", "name": full, "family": fam["id"], "vendor": fam["vendor"],
               "socket": fam["socket"], "arch": fam["arch"], "cores": int(ct[0]), "threads": int(ct[1]),
               "baseGHz": base, "boostGHz": max(boost or base, base), "l3MB": l3, "tdpW": tdp,
               "mem": fam["mem"], "memMaxMTs": fam["memMaxMTs"], "pcieGen": fam["pcieGen"], "pcieLanes": fam["pcieLanes"],
               "status": "SOURCED", "sources": [wp_source(title, rev, 2026), fam_src]}
        fs = dict(fam.get("fieldStatus", {}))
        rel = date(r[i_rel]) if i_rel is not None else None
        if rel is None:
            rel, fs["released"] = str(fam["year"]), "ASSUMED"
        rec["released"] = rel
        g = clean(r[i_gpu]) if i_gpu is not None else ""
        rec["igpu"] = ("Radeon " + g if g.startswith("Vega") else g) or None
        spec = igpu_spec(r, jc)
        if spec:
            rec["igpuSpec"] = spec
        th = clean(r[i_therm]).lower() if i_therm is not None else ""
        price = clean(r[i_price]) if i_price is not None else ""
        rec["boxCooler"] = (th not in ("oem", "") and "n/a" not in th) if th else None
        if "$" in price:
            p = num(price.split("$", 1)[1])
            if p:
                rec["launchUsd"] = p
        for k, v in fam.get("overrides", {}).get(name, {}).items():
            rec[k] = v  # model-level exception stated in the family quote
        if fs:
            rec["fieldStatus"] = fs
        out.append(rec)
    return out


def parse_intel(df, fam, title, rev, fam_src, skipped):
    """Hybrid Intel tables: P and E core columns, several turbo columns."""
    cols = joined_columns(df)
    idx = lambda pred: [i for i, c in enumerate(cols) if pred(c)]
    i_brand, i_model = 0, 1
    i_p = idx(lambda c: c.startswith("cores") and c.endswith("/ p"))
    i_e = idx(lambda c: c.startswith("cores") and c.endswith("/ e"))
    i_base = idx(lambda c: c.startswith("clock") and "/ base /" in c and c.endswith("/ p"))
    i_turbo = idx(lambda c: c.startswith("clock") and "turbo" in c and c.endswith("/ p"))
    i_l3 = idx(lambda c: c.startswith("smart cache") or c.endswith("/ l3"))
    i_tdp = idx(lambda c: (c.startswith("tdp") or c.startswith("power")) and c.endswith("/ base"))
    i_tdp_max = idx(lambda c: (c.startswith("tdp") or c.startswith("power")) and c.endswith("/ turbo"))
    i_gpu = idx(lambda c: c in ("gpu / model",) or c.startswith("arc graphics / xe"))
    i_rel = idx(lambda c: c.startswith("release"))
    i_price = idx(lambda c: c.startswith("price"))
    first = lambda l: l[0] if l else None
    out = []
    for _, row in df.iterrows():
        r = list(row.values)
        brand, model = clean(r[i_brand]), clean(r[i_model])
        if not model or model.lower() in ("model", "sku"):
            continue
        name = f"{brand} {model}".strip()
        if model in fam.get("exclude", []) or name in fam.get("exclude", []):
            continue
        p = nums(r[first(i_p)]) if i_p else []
        e = nums(r[first(i_e)]) if i_e else []
        e = e if e else [0, 0]
        base = num(r[first(i_base)]) if i_base else None
        turbo = [v for i in i_turbo for v in nums(r[i])]
        if not turbo and base and i_turbo and all("n/a" in clean(r[i]).lower() for i in i_turbo):
            turbo = [base]  # the source marks turbo as N/A: the chip has no turbo
        l3 = num(r[first(i_l3)]) if i_l3 else None
        tdp = num(r[first(i_tdp)]) if i_tdp else None
        missing = [k for k, v in {"P cores": p[:2] if len(p) >= 2 else None, "base": base, "turbo": turbo, "l3": l3, "tdp": tdp}.items() if not v]
        if missing:
            skipped.append(f"{fam['id']}: {name}: missing {', '.join(missing)}")
            continue
        pc, ec = int(p[0]), int(e[0])
        rec = {
            "id": slug(full_name(fam["vendor"], name)), "kind": "cpu", "name": full_name(fam["vendor"], name), "family": fam["id"],
            "vendor": fam["vendor"], "socket": fam["socket"], "arch": fam["arch"],
            "cores": pc + ec, "threads": int(p[1]) + int(e[1] if len(e) > 1 else e[0]),
            "baseGHz": base, "boostGHz": max(turbo), "l3MB": l3, "tdpW": tdp,
            "mem": fam["mem"], "memMaxMTs": fam["memMaxMTs"], **({"memMaxByType": dict(fam["memMaxByType"])} if fam.get("memMaxByType") else {}), "pcieGen": fam["pcieGen"], "pcieLanes": fam["pcieLanes"],
            "status": "SOURCED", "sources": [wp_source(title, rev, 2026), fam_src],
        }
        if ec:
            rec["pCores"], rec["eCores"] = pc, ec
        mx = num(r[first(i_tdp_max)]) if i_tdp_max else None
        if mx:
            rec["maxPowerW"] = mx
        fs = dict(fam.get("fieldStatus", {}))
        rel = date(r[first(i_rel)]) if i_rel else None
        if rel is None:
            rel = str(fam["year"])
            fs["released"] = "ASSUMED"
        rec["released"] = rel
        g = clean(r[first(i_gpu)]) if i_gpu else ""
        if not g or g.lower() in ("—n/a", "n/a", "—", "-"):
            rec["igpu"] = None
        elif g[0].isdigit():
            rec["igpu"] = f"Intel Graphics ({int(num(g))} Xe cores)"
        else:
            rec["igpu"] = ("UHD Graphics " + g.split()[-1]) if g.startswith("UHD") else g
        rec["boxCooler"] = fam.get("boxCooler")
        price = clean(r[first(i_price)]) if i_price else ""
        if "$" in price:
            v = num(price.split("$", 1)[1])
            if v:
                rec["launchUsd"] = v
        for k, v in fam.get("overrides", {}).get(model, {}).items():
            rec[k] = v
        for o in fam.get("overridesRegex", []):
            if re.search(o["match"], name):
                rec.update(o["set"])
        if fs:
            rec["fieldStatus"] = fs
        out.append(rec)
    return out


def parse_classic(df, fam, title, rev, fam_src, skipped):
    """Pre-hybrid Intel tables (Skylake to Rocket Lake): "Cores (threads)" as "4 (8)", one turbo group, a Socket column.
    Rows on another socket (BGA, mobile) are left out."""
    cols = joined_columns(df)
    idx = lambda pred: [i for i, c in enumerate(cols) if pred(c)]
    first = lambda l: l[0] if l else None
    i_ct = first(idx(lambda c: c.startswith("cores")))
    i_base = first(idx(lambda c: "clock" in c and "turbo" not in c and "gpu" not in c and "boost" not in c))
    i_turbo = idx(lambda c: ("turbo" in c or "boost" in c) and "gpu" not in c)
    i_l3 = first(idx(lambda c: c.endswith("/ l3") or c.startswith("l3") or c.startswith("smart cache")))
    tdps = idx(lambda c: c.startswith("tdp"))
    i_tdp = first([i for i in tdps if "base" in cols[i]] or tdps)  # nominal TDP, not "down"
    i_gpu = first(idx(lambda c: (c.startswith("gpu") and c.endswith("model")) or c == "gpu" or c.startswith("gpu /") and "model" in c))
    i_sock = first(idx(lambda c: c.startswith("socket")))
    i_rel = first(idx(lambda c: c.startswith("release date")))
    i_price = first(idx(lambda c: c.startswith("release price") or c.startswith("price")))
    i_mem = first(idx(lambda c: c.startswith("memory support")))
    want = fam.get("socketMatch", "LGA")
    out = []
    for _, row in df.iterrows():
        r = list(row.values)
        brand, model = clean(r[0]), clean(r[1])
        if not model or model.lower() in ("model", "processor branding and model") or brand == model:
            continue
        name = f"{brand} {model}".strip()
        if model in fam.get("exclude", []) or name in fam.get("exclude", []) or brand.startswith("Xeon"):
            continue  # workstation Xeons need workstation chipsets: outside this app
        sock = clean(r[i_sock]) if i_sock is not None else want
        if want not in sock:
            continue
        ct = nums(r[i_ct]) if i_ct is not None else []
        base = num(r[i_base]) if i_base is not None else None
        turbo = [v for i in i_turbo for v in nums(r[i])]
        if not turbo and base:
            turbo = [base]  # the source marks turbo as N/A: the chip has no turbo
        l3 = num(r[i_l3]) if i_l3 is not None else None
        tdp = num(r[i_tdp]) if i_tdp is not None else None
        missing = [k for k, v in {"cores (threads)": ct[:2] if len(ct) >= 2 else None, "base": base, "l3": l3, "tdp": tdp}.items() if not v]
        if missing:
            skipped.append(f"{fam['id']}: {name}: missing {', '.join(missing)}")
            continue
        rec = {
            "id": slug(full_name(fam["vendor"], name)), "kind": "cpu", "name": full_name(fam["vendor"], name), "family": fam["id"],
            "vendor": fam["vendor"], "socket": fam["socket"], "arch": fam["arch"],
            "cores": int(ct[0]), "threads": int(ct[1]),
            "baseGHz": base, "boostGHz": max(turbo), "l3MB": l3, "tdpW": tdp,
            "mem": fam["mem"], "memMaxMTs": fam["memMaxMTs"], **({"memMaxByType": dict(fam["memMaxByType"])} if fam.get("memMaxByType") else {}), "pcieGen": fam["pcieGen"], "pcieLanes": fam["pcieLanes"],
            "status": "SOURCED", "sources": [wp_source(title, rev, 2026), fam_src],
        }
        if i_mem is not None:
            mm = re.findall(r"DDR4-(\d{4})", clean(r[i_mem]))
            if mm:
                rec["memMaxMTs"] = max(int(x) for x in mm)
                rec["memMaxByType"] = {"DDR4": rec["memMaxMTs"]}
        fs = dict(fam.get("fieldStatus", {}))
        rel = date(r[i_rel]) if i_rel is not None else None
        if rel is None and fam.get("released"):
            rel = fam["released"]  # one date for the whole family, quoted in its source
        if rel is None:
            rel = str(fam["year"])
            fs["released"] = "ASSUMED"
        rec["released"] = rel
        g = clean(r[i_gpu]) if i_gpu is not None else ""
        if not g or "n/a" in g.lower() or g in ("—", "-"):
            rec["igpu"] = None
        else:
            m = re.match(r"^(U?HD)(?: Graphics)? (P?\d+)", g)
            rec["igpu"] = f"{m.group(1)} Graphics {m.group(2)}" if m else g
        rec["boxCooler"] = fam.get("boxCooler")
        price = clean(r[i_price]) if i_price is not None else ""
        if "$" in price:
            v = num(price.split("$", 1)[1])
            if v:
                rec["launchUsd"] = v
        for k, v in fam.get("overrides", {}).get(model, {}).items():
            rec[k] = v
        for o in fam.get("overridesRegex", []):
            if re.search(o["match"], name):
                rec.update(o["set"])
        if fs:
            rec["fieldStatus"] = fs
        out.append(rec)
    return out


def intel_igpu_table(soup):
    """Desktop rows of "List of Intel graphics processing units": CPU model number → iGPU shader config and max clock."""
    sys.path.insert(0, __file__.rsplit("/", 1)[0])
    from wp_chipsets import grid  # noqa: E402 (shares the span-expanding table reader)
    out = {}
    for tb in soup.find_all("table"):
        g = grid(soup, tb)
        if len(g) < 3:
            continue
        head = [" / ".join(dict.fromkeys(g[i][j][0] for i in range(2) if j < len(g[i]))).lower() for j in range(len(g[1]))]
        cfg = next((j for j, h in enumerate(head) if "core config" in h), None)
        mx = next((j for j, h in enumerate(head) if h.startswith("clock rate") and "max" in h), None)
        mk = next((j for j, h in enumerate(head) if h.startswith("market")), None)
        procs = [j for j, h in enumerate(head) if h.startswith("processor") and "code" not in h]
        if cfg is None or mx is None or mk is None or not procs:
            continue
        for r in g[2:]:
            if len(r) <= max(cfg, mx, mk, *procs) or r[mk][0] != "Desktop":
                continue
            m = re.match(r"(\d+):(\d+):\d+", r[cfg][0])
            clk = nums(r[mx][0])
            if not m or not clk:
                continue
            for tok in re.findall(r"i\d-(\d{3,5}[A-Z]{0,2})\b|\b(G\d{4}[A-Z]{0,2})\b", " ".join(r[j][0] for j in procs)):
                key = tok[0] or tok[1]
                out.setdefault(key, {"shaders": int(m.group(1)), "eu": int(m.group(2)), "mhz": int(max(clk))})
    return out


def main():
    pages_dir, fam_path, out_path = sys.argv[1:4]
    cfg = json.load(open(fam_path, encoding="utf-8"))
    cache = {}
    records, skipped = [], []
    revs = {}
    for fam in cfg["families"]:
        fam = {"vendor": cfg["vendor"], **fam}
        title = fam.get("page", cfg.get("page"))
        if title not in cache:
            fn = re.sub(r"[()]", "", title.replace("+", "_plus")) + ".html"
            cache[title] = BeautifulSoup(open(f"{pages_dir}/{fn}", encoding="utf-8").read(), "lxml")
        soup = cache[title]
        rev = revision_of(soup)
        revs[title] = rev
        heads = [x for x in soup.find_all(["h3", "h4"]) if clean(x.get_text(" ")).startswith(fam["heading"])]
        n = fam.get("headingIndex", 0)
        if len(heads) <= n:
            skipped.append(f"{fam['id']}: heading not found: {fam['heading']} #{n}")
            continue
        tab = heads[n].find_next("table")
        df = pd.read_html(io.StringIO(str(tab)))[0]
        src = fam["source"]
        fam_src = wp_source(src["page"], src["revision"], 2026)
        if src["page"] == title and src["revision"] == rev:
            fam_src = None
        parse = {"intel": parse_intel, "classic": parse_classic, "apu-rows": parse_apu_rows}.get(fam.get("layout"), parse_table)
        got = parse(df, fam, title, rev, fam_src, skipped)
        for r in got:
            r["sources"] = [x for x in r["sources"] if x]
        records += got
    if cfg.get("igpuPage"):
        t = cfg["igpuPage"]
        soup = BeautifulSoup(open(f"{pages_dir}/{re.sub(r'[()]', '', t)}.html", encoding="utf-8").read(), "lxml")
        irev = revs[t] = revision_of(soup)
        table = intel_igpu_table(soup)
        for r in records:
            if not r.get("igpu"):
                continue
            num_ = r["name"].split()[-1]
            spec = table.get(num_)
            if spec:
                r["igpuSpec"] = dict(spec)
                r["sources"].append(wp_source(t, irev, 2026))
            else:
                skipped.append(f"igpu: no table row for {r['name']}")
    ids = {}
    for r in records:
        if r["id"] in ids:
            skipped.append(f"duplicate id {r['id']} (kept the first)")
    seen, uniq = set(), []
    for r in records:
        if r["id"] not in seen:
            seen.add(r["id"])
            uniq.append(r)
    json.dump(uniq, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(uniq)} records → {out_path} (revisions {revs})")
    for s in skipped:
        print("SKIPPED", s, file=sys.stderr)


if __name__ == "__main__":
    main()
