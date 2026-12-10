"""Extract desktop graphics card records from saved Wikipedia GPU list pages.

Usage: python3 -I tools/wp_gpus.py PAGES_DIR FAMILIES_JSON OUT_JSON

FAMILIES_JSON data/families/<vendor>-gpu.json: page, heading (+ headingIndex), arch, name prefix, ray tracing.
Values copied from Wikipedia are CC BY-SA 4.0 (data/LICENSE.md). Rows with a missing required value are skipped
and listed on stderr: nothing is guessed. Board length, slot width, power connectors and outputs are not in these
tables: they stay absent and the app lets the user set them.
"""
import io
import json
import re
import sys

import pandas as pd
from bs4 import BeautifulSoup

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from wp_cpus import clean, date, joined_columns, num, nums, revision_of, slug, wp_source  # noqa: E402


def col(cols, *preds):
    for p in preds:
        for i, c in enumerate(cols):
            if p(c):
                return i
    return None


def chip_of(code):
    m = re.match(r"[A-Za-z]+(?:-G)?\d+\w*", code)
    return m.group(0) if m else code.split(" ")[0]


def parse(df, fam, title, rev, skipped):
    cols = [c.replace("band- width", "bandwidth") for c in joined_columns(df)]
    i_model = col(cols, lambda c: c.startswith("model"), lambda c: "model" in c)
    i_model2 = i_model + 1 if i_model is not None and i_model + 1 < len(cols) and cols[i_model + 1] == cols[i_model] else None
    i_date = col(cols, lambda c: "launch" in c or c.startswith("release date") or c == "release" or c.startswith("released"))
    i_code = col(cols, lambda c: c.startswith("code name"))
    i_bus = col(cols, lambda c: "bus" in c and "interface" in c, lambda c: c.startswith("businterface"), lambda c: c == "bus")
    i_cfg = col(cols, lambda c: "core config" in c, lambda c: c.startswith("core / config"), lambda c: c.startswith("config"), lambda c: "shading units" in c or "shaders" in c)
    i_clock = col(cols, lambda c: "base boost" in c, lambda c: "boost" in c and "clock" in c, lambda c: c.startswith("core / clock"), lambda c: "clock" in c and "memory" not in c)
    i_size = col(cols, lambda c: "memory" in c and "size" in c and "cache" not in c)
    i_type = col(cols, lambda c: "dram type" in c, lambda c: "bus type" in c and "width" not in c, lambda c: "memory" in c and c.endswith("/ type"))
    i_width = col(cols, lambda c: "bus width" in c, lambda c: "bus type & width" in c, lambda c: "memory" in c and "width" in c)
    i_bw = col(cols, lambda c: "memory" in c and "bandwidth" in c, lambda c: c.endswith("bandwidth (gb/s)") and "cache" not in c)
    i_tdp = col(cols, lambda c: c.startswith("tdp"), lambda c: c.startswith("tbp"), lambda c: "board power" in c, lambda c: c.startswith("power") or "tdp" in c)
    i_price = col(cols, lambda c: "msrp" in c, lambda c: "price" in c)
    i_arch = col(cols, lambda c: c.startswith("architecture"))
    need = {"model": i_model, "config": i_cfg, "clock": i_clock, "memory size": i_size, "bandwidth": i_bw, "power": i_tdp}
    gone = [k for k, v in need.items() if v is None]
    if gone:
        skipped.append(f"{fam['id']}: table columns not found: {', '.join(gone)} | {cols}")
        return []
    out = []
    for _, row in df.iterrows():
        r = list(row.values)
        raw = clean(r[i_model])
        if i_model2 is not None and clean(r[i_model2]) != raw:
            raw = f"{raw} {clean(r[i_model2])}"
        if not raw or raw.lower() == "nan":
            continue
        name = re.sub(r"\s*\(.*", "", raw).strip()
        chip_paren = re.search(r"\(([^)]*)\)", raw)
        if not name.startswith(tuple(fam["prefix"])):
            continue
        if any(x in name for x in fam.get("exclude", [])):
            continue
        for pat, repl in fam.get("rename", []):
            name = re.sub(pat, repl, name).strip()
        if fam.get("archCheck") and i_arch is not None and not re.search(fam["archCheck"], clean(r[i_arch])):
            skipped.append(f"{fam['id']}: {name}: other architecture in this series table ({clean(r[i_arch])[:30]}), rebrand skipped")
            continue
        cfg_txt = clean(r[i_cfg])
        ratio = re.search(r"(\d[\d,]*)\s*:\s*\d", cfg_txt)
        shaders = [float(ratio.group(1).replace(",", ""))] if ratio else nums(r[i_cfg])
        clocks = nums(r[i_clock])
        sizes, bws, tdps = nums(r[i_size]) or [None], nums(r[i_bw]) or [None], nums(r[i_tdp]) or [None]
        if re.search(r"\d\s*[-–]\s*\d", clean(r[i_tdp])):
            tdps = tdps[:1]  # "60-80 W" is a range for the model, not one value per memory size
        # One cell can list several memory sizes ("4 GB 8 GB"): one record per size; bandwidth and power
        # pair by position when the cell lists the same number of values, else the single value is shared.
        pick = lambda vals, k: vals[k] if len(vals) == len(sizes) else vals[0]  # noqa: E731
        for k in range(len(sizes)):
            size, bw, tdp = sizes[k], pick(bws, k), pick(tdps, k)
            width_txt = clean(r[i_width]) if i_width is not None else ""
            width = None
            wl = re.findall(r"(\d+)\s*-?\s*bit", width_txt, re.I)
            width = float(pick(wl, k)) if wl else num(width_txt)
            missing = [k for k, v in {"shaders": shaders, "clock": clocks, "memory": size, "bandwidth": bw, "power": tdp, "bus width": width}.items() if not v]
            if missing:
                skipped.append(f"{fam['id']}: {name}: missing {', '.join(missing)}")
                break
            if "mb" in clean(r[i_size]).lower() and "gb" not in clean(r[i_size]).lower():
                size = size / 1024
            mem_type = clean(r[i_type]) if i_type is not None else ""
            if not mem_type:
                m = re.search(r"(G?DDR\d\w*|HBM\d?e?)", width_txt)
                mem_type = m.group(1) if m else ""
            m = re.search(r"(G?DDR\d\w*|HBM\d?e?)", mem_type)
            mem_type = m.group(1) if m else (mem_type or "unknown")
            bus = clean(r[i_bus]) if i_bus is not None else ""
            gen = re.search(r"PCIe\s*(\d)", bus, re.I)
            lanes = re.search(r"[x×]\s*(\d+)", bus)
            rel = date(r[i_date]) if i_date is not None else None
            rec = {
                "id": None,
                "kind": "gpu",
                "name": name if name.startswith(fam["vendorName"]) else f"{fam['vendorName']} {name}",
                "family": fam["id"],
                "vendor": fam["vendor"],
                "chip": chip_of(clean(r[i_code])) if i_code is not None else (chip_paren.group(1) if chip_paren else ""),
                "arch": fam["arch"],
                "shaders": int(shaders[0]),
                "boostMHz": max(clocks),
                "vramGB": size,
                "memType": mem_type,
                "busBits": int(width),
                "memGbps": round(bw * 8 / width, 2),
                "pcieGen": int(gen.group(1)) if gen else fam.get("pcieGen", 3),
                "pcieLanes": int(lanes.group(1)) if lanes and int(lanes.group(1)) in (4, 8, 16) else 16,
                "boardPowerW": tdp,
                "rayTracing": fam["rayTracing"],
                "status": "SOURCED",
                "sources": [wp_source(title, rev, 2026)],
            }
            fs = {}
            if not gen:
                fs["pcieGen"] = "ASSUMED"
            if not (lanes and int(lanes.group(1)) in (4, 8, 16)):
                fs["pcieLanes"] = "ASSUMED"
            if rel is None:
                rel, fs["released"] = str(fam["year"]), "ASSUMED"
            rec["released"] = rel
            price_txt = clean(r[i_price]) if i_price is not None else (clean(r[i_date]) if i_date is not None else "")
            if "$" in price_txt:
                p = num(price_txt.split("$", 1)[1])
                if p:
                    rec["launchUsd"] = p
            per_size = {float(g): float(p) for p, g in re.findall(r"\$\s*(\d+)\s*(?:USD)?\s*\(\s*(\d+)\s*GB", price_txt)}
            if size in per_size:
                rec["launchUsd"] = per_size[size]
            if fs:
                rec["fieldStatus"] = fs
            out.append(rec)
    return out


def assign_ids(records, skipped):
    by_name = {}
    for r in records:
        by_name.setdefault(r["name"], []).append(r)
    out = []
    for name, rows in by_name.items():
        rows = sorted(rows, key=lambda r: r["released"])
        sizes = {r["vramGB"] for r in rows}
        seen = set()
        for r in rows:
            key = r["vramGB"] if len(sizes) > 1 else None
            if key in seen:
                skipped.append(f"{name}: later variant row with the same memory size dropped (kept the earliest)")
                continue
            seen.add(key)
            vram = f"{r['vramGB']:g}"
            r["id"] = slug(name + (f" {vram}gb" if len(sizes) > 1 else ""))
            if len(sizes) > 1:
                r["name"] = f"{name} {vram} GB"
            out.append(r)
    return out


def main():
    pages_dir, fam_path, out_path = sys.argv[1:4]
    cfg = json.load(open(fam_path, encoding="utf-8"))
    cache, records, skipped, revs = {}, [], [], {}
    for fam in cfg["families"]:
        fam = {"vendor": cfg["vendor"], "vendorName": cfg["vendorName"], **fam}
        title = fam["page"]
        if title not in cache:
            cache[title] = BeautifulSoup(open(f"{pages_dir}/{re.sub(r'[()+]', '', title)}.html", encoding="utf-8").read(), "lxml")
        soup = cache[title]
        rev = revs[title] = revision_of(soup)
        heads = [x for x in soup.find_all(["h2", "h3", "h4"]) if clean(x.get_text(" ")) == fam["heading"]]
        n = fam.get("headingIndex", 0)
        if len(heads) <= n:
            skipped.append(f"{fam['id']}: heading not found: {fam['heading']} #{n}")
            continue
        tab = heads[n].find_next("table")
        df = pd.read_html(io.StringIO(str(tab)))[0]
        records += parse(df, fam, title, rev, skipped)
    records = assign_ids(records, skipped)
    json.dump(records, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(records)} records → {out_path} (revisions {revs})")
    for s in skipped:
        print("SKIPPED", s, file=sys.stderr)


if __name__ == "__main__":
    main()
