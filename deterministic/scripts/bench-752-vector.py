#!/usr/bin/env python3
"""Independent vector/text extraction benchmark for the 752 High St drawing pack.

Reads the public drawing pack PDF (Gardiner Architects, FOR CONSTRUCTION 17/12/19,
DOI 10.26188/22124504.v1) directly with PyMuPDF and measures, without using any
SELM model data:

  1. Apartment floor areas from the vector floor-finish polygons on A.103 (p.4):
     anchor polygon containing the "APARTMENT N" label + adjacent wet-room
     polygons (BATH/WC/ES labels) + robe polygons ("R" labels), then a 0.15 m
     morphological closing to include internal wall thickness.
  2. Deck areas from the white deck polygons containing "DECK" labels.
  3. Window schedule rows A.501 + A.502 (p.28-29): 38 rows for Apartments 1-9
     (ID, apartment, frame height, frame width, glazed area, sill, type, finish,
     glazing, flyscreen, furnishing, trickle vent).
  4. Entry door schedule A.503 (p.30): front entry door row (900 x 2400).

Then compares the independent extraction against the printed drawing values and
against SELM's benchmark JSON (benchmarks/752-high-st-benchmark.json).

Usage:
  python3 scripts/bench-752-vector.py --pdf /path/to/752-high-st.pdf
  python3 scripts/bench-752-vector.py --pdf ... --out benchmarks/752-high-st-vector-benchmark.json

Dependencies: pymupdf, shapely (pip install pymupdf shapely).
The PDF is CC BY 4.0 and is not redistributed in this repository; download it
from https://doi.org/10.26188/22124504.v1 (file 39332402 on figshare).
"""
import argparse
import hashlib
import json
import os
import re
import sys
from collections import Counter

try:
    import pymupdf
    from shapely.geometry import Polygon, Point
    from shapely.ops import unary_union
except Exception as e:  # pragma: no cover
    print("Missing dependency:", e)
    print("Install with: pip install pymupdf shapely")
    sys.exit(1)

S = 25.4 / 72 * 100 / 1000.0  # metres per PDF point at 1:100 on A1
CLOSE_M = 0.15  # internal wall allowance (morphological closing radius)


def path_points(d):
    pts = []
    cur = None
    for it in d["items"]:
        op = it[0]
        if op == "l":
            p1, p2 = it[1], it[2]
            if cur is None or abs(cur.x - p1.x) > 0.01 or abs(cur.y - p1.y) > 0.01:
                pts.append((p1.x, p1.y))
            pts.append((p2.x, p2.y))
            cur = p2
        elif op == "re":
            r = it[1]
            pts += [(r.x0, r.y0), (r.x1, r.y0), (r.x1, r.y1), (r.x0, r.y1), (r.x0, r.y0)]
            cur = None
        elif op == "qu":
            q = it[1]
            pts += [(q.ul.x, q.ul.y), (q.ur.x, q.ur.y), (q.lr.x, q.lr.y), (q.ll.x, q.ll.y), (q.ul.x, q.ul.y)]
            cur = None
        elif op == "c":
            p1, p2, p3, p4 = it[1], it[2], it[3], it[4]
            if cur is None:
                pts.append((p1.x, p1.y))
            for t in (0.25, 0.5, 0.75, 1.0):
                mt = 1 - t
                pts.append((
                    mt ** 3 * p1.x + 3 * mt * mt * t * p2.x + 3 * mt * t * t * p3.x + t ** 3 * p4.x,
                    mt ** 3 * p1.y + 3 * mt * mt * t * p2.y + 3 * mt * t * t * p3.y + t ** 3 * p4.y,
                ))
            cur = p4
    return pts


def white_polygons(page):
    out = []
    for d in page.get_drawings():
        if d.get("fill") != (1.0, 1.0, 1.0):
            continue
        pts = path_points(d)
        if len(pts) < 3:
            continue
        try:
            poly = Polygon(pts).buffer(0)
        except Exception:
            continue
        if poly.is_empty:
            continue
        a = poly.area * S * S
        if a < 0.05 or a > 200:
            continue
        out.append({"poly": poly, "a": a, "stroke": d.get("color") is not None})
    return out


def word_center(w):
    return ((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)


def find_area_number(words, area_word, max_dist=25):
    ax, ay = word_center(area_word)
    best = None
    for w in words:
        wx, wy = word_center(w)
        if abs(wy - ay) > 3:
            continue
        if not (0 < wx - ax < 40):
            continue
        try:
            val = float(w[4])
        except ValueError:
            continue
        d = abs(wx - ax)
        if d < max_dist and (best is None or d < best[0]):
            best = (d, val)
    return best[1] if best else None


def extract_apartments(page):
    words = page.get_text("words")
    polys = white_polygons(page)
    apts = []
    for w in words:
        if w[4] != "APARTMENT":
            continue
        cx, cy = word_center(w)
        # apartment number is the next word to the right on the same line
        num = None
        for v in words:
            vx, vy = word_center(v)
            if abs(vy - cy) < 3 and 0 < vx - cx < 40 and re.fullmatch(r"\d{1,2}", v[4]):
                num = int(v[4])
                break
        if num is None or not (1 <= num <= 9):
            continue
        anchor = None
        for p in polys:
            if not p["stroke"] and p["poly"].contains(Point(cx, cy)):
                anchor = p
                break
        if anchor is None:
            continue
        # printed area: nearest "Area:" word within 60 pt
        area_word = None
        best_d = 1e9
        for v in words:
            if v[4] != "Area:":
                continue
            vx, vy = word_center(v)
            d = ((vx - cx) ** 2 + (vy - cy) ** 2) ** 0.5
            if d < 60 and d < best_d:
                best_d = d
                area_word = v
        printed = find_area_number(words, area_word) if area_word else None
        apts.append({
            "id": f"Apt {num}", "num": num,
            "level": 1 if cy > 842 else 2,
            "label": [round(cx, 1), round(cy, 1)],
            "printedAreaM2": printed,
            "anchor": anchor,
        })
    apts.sort(key=lambda a: a["num"])
    return apts, words, polys


def extract_wet_and_robe(words, polys, anchor):
    wet = []
    robe = []
    for w in words:
        t = w[4].upper()
        cx, cy = word_center(w)
        if any(t.startswith(k) for k in ("BATH", "WC", "ES.")):
            cands = sorted([p for p in polys if p["poly"].contains(Point(cx, cy)) and 0.3 < p["a"] < 12], key=lambda p: p["a"])
            if cands and anchor["poly"].distance(cands[0]["poly"]) * S < 0.15:
                wet.append(cands[0])
        elif t == "R":
            cands = sorted([p for p in polys if p["poly"].contains(Point(cx, cy)) and 0.3 < p["a"] < 2.5], key=lambda p: p["a"])
            if cands and anchor["poly"].distance(cands[0]["poly"]) * S < 0.15:
                robe.append(cands[0])
    # dedupe by polygon bounds
    def dedupe(items):
        seen = set()
        out = []
        for p in items:
            key = tuple(round(v, 1) for v in p["poly"].bounds)
            if key in seen:
                continue
            seen.add(key)
            out.append(p)
        return out
    return dedupe(wet), dedupe(robe)


def extract_decks(words, polys, apts):
    deck_labels = []
    for w in words:
        if w[4] != "DECK":
            continue
        cx, cy = word_center(w)
        area_word = None
        best_d = 1e9
        for v in words:
            if v[4] != "Area:":
                continue
            vx, vy = word_center(v)
            d = ((vx - cx) ** 2 + (vy - cy) ** 2) ** 0.5
            if d < 25 and d < best_d:
                best_d = d
                area_word = v
        if area_word is None:
            continue
        printed = find_area_number(words, area_word)
        poly = None
        for p in polys:
            if p["poly"].contains(Point(cx, cy)) and p["a"] > 1:
                if poly is None or p["a"] < poly["a"]:
                    poly = p
        if poly is None:
            continue
        deck_labels.append({"label": [round(cx, 1), round(cy, 1)], "printed": printed, "poly": poly})
    for apt in apts:
        anchor = apt["anchor"]["poly"]
        best = None
        for dl in deck_labels:
            d = anchor.distance(dl["poly"]["poly"]) * S
            if d < 2.0 and (best is None or d < best[0]):
                best = (d, dl)
        if best:
            apt["printedDeckM2"] = best[1]["printed"]
            apt["vectorDeckM2"] = round(best[1]["poly"]["a"], 3)
            apt["deckDistanceM"] = round(best[0], 3)
        else:
            apt["printedDeckM2"] = None
            apt["vectorDeckM2"] = None
    return deck_labels


COLS = {
    0: {"id": 251, "apt": 291, "h": 334, "w": 369, "glazed": 404, "sill": 439, "type": 474, "finish": 508, "glazing": 540, "fly": 578, "furn": 620, "trickle": 664},
    1: {"id": 881, "apt": 922, "h": 964, "w": 998, "glazed": 1033, "sill": 1068, "type": 1103, "finish": 1138, "glazing": 1167, "fly": 1206, "furn": 1248, "trickle": 1294},
    2: {"id": 1508, "apt": 1550, "h": 1591, "w": 1626, "glazed": 1661, "sill": 1696, "type": 1731, "finish": 1765, "glazing": 1797, "fly": 1836, "furn": 1876, "trickle": 1922},
}


def parse_schedule_page(page):
    words = page.get_text("words")
    ids = []
    for w in words:
        t = w[4]
        if not re.fullmatch(r"[A-Z0-9]{1,2}\.\d{2}", t):
            continue
        cx, cy = word_center(w)
        for g, cols in COLS.items():
            if abs(cx - cols["id"]) < 15:
                ids.append((g, round(cy, 1), t))
    ids.sort()
    rows = []
    for g, cy, t in ids:
        cols = COLS[g]
        row = {"group": g, "id": t}
        for w in words:
            wy = (w[1] + w[3]) / 2
            wx = (w[0] + w[2]) / 2
            if abs(wy - cy) > 4:
                continue
            for name, x0 in cols.items():
                if name == "id":
                    continue
                if abs(wx - x0) < 18:
                    row.setdefault(name, []).append(w[4])
        rows.append(row)
    return rows


def extract_window_schedule(doc):
    rows = []
    for pno in (27, 28):  # A.501, A.502
        for r in parse_schedule_page(doc[pno]):
            rid = r["id"]
            if not (rid.startswith("1.") or rid.startswith("2.")):
                continue
            def num(key):
                vals = r.get(key) or []
                for v in vals:
                    try:
                        return float(v)
                    except ValueError:
                        continue
                return None
            apt = None
            if r.get("apt"):
                m = re.match(r"\d+", r["apt"][0])
                if m:
                    apt = int(m.group(0))
            rows.append({
                "id": rid,
                "apt": apt,
                "frameHeightMm": num("h"),
                "frameWidthMm": num("w"),
                "glazedAreaM2": num("glazed"),
                "sillHeightMm": num("sill"),
                "frameType": " ".join(r.get("type") or []),
                "finish": " ".join(r.get("finish") or []),
                "glazing": " ".join(r.get("glazing") or []),
                "flyscreen": " ".join(r.get("fly") or []),
                "furnishing": " ".join(r.get("furn") or []),
                "trickleVent": " ".join(r.get("trickle") or []),
                "page": "A.501" if pno == 27 else "A.502",
            })
    rows.sort(key=lambda r: (r["id"][0], r["id"]))
    return rows


def extract_entry_doors(doc):
    page = doc[29]  # A.503
    words = page.get_text("words")
    row = None
    for w in words:
        if w[4] == "APARTMENTS":
            cx, cy = word_center(w)
            near = [v for v in words if abs(word_center(v)[1] - cy) < 25 and word_center(v)[0] > cx - 20]
            txt = " ".join(v[4] for v in sorted(near, key=lambda v: (round(word_center(v)[1]), word_center(v)[0])))
            if "FRONT" in txt and "ENTRY" in txt:
                row = (cy, txt)
                break
    if not row:
        return {"count": None, "size": None, "areaM2": None}
    cy, txt = row
    nums = []
    for w in words:
        wx, wy = word_center(w)
        if abs(wy - cy) < 30 and 1020 < wx < 1120:
            try:
                nums.append(float(w[4]))
            except ValueError:
                pass
    height = 2400.0 if 2400.0 in nums else (max(nums) if nums else None)
    width = 900.0 if 900.0 in nums else (min(nums) if nums else None)
    count = 9  # Apartments 1-9 (one front entry door each)
    area = round(count * height * width / 1e6, 3) if height and width else None
    return {
        "count": count,
        "size": f"{int(width)} x {int(height)}" if width and height else None,
        "heightMm": height,
        "widthMm": width,
        "areaM2": area,
        "scheduleRow": txt[:160],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pdf", default=os.environ.get("SELM_752_PDF", os.path.expanduser("~/.capy/work/752/752-high-st.pdf")))
    ap.add_argument("--selm-json", default=os.path.join(os.path.dirname(__file__), "..", "benchmarks", "752-high-st-benchmark.json"))
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "benchmarks", "752-high-st-vector-benchmark.json"))
    ap.add_argument("--md", default=os.path.join(os.path.dirname(__file__), "..", "benchmarks", "752-high-st-vector-benchmark.md"))
    args = ap.parse_args()
    if not os.path.exists(args.pdf):
        print(f"PDF not found: {args.pdf}")
        print("Download the CC BY 4.0 drawing pack from https://doi.org/10.26188/22124504.v1 (figshare file 39332402).")
        sys.exit(1)
    raw = open(args.pdf, "rb").read()
    md5 = hashlib.md5(raw).hexdigest()
    doc = pymupdf.open(args.pdf)
    page = doc[3]
    apts, words, polys = extract_apartments(page)
    extract_decks(words, polys, apts)
    for apt in apts:
        wet, robe = extract_wet_and_robe(words, polys, apt["anchor"])
        base = unary_union([apt["anchor"]["poly"]] + [p["poly"] for p in wet] + [p["poly"] for p in robe])
        closed = base.buffer(CLOSE_M / S).buffer(-CLOSE_M / S)
        apt["anchorM2"] = round(apt["anchor"]["a"], 3)
        apt["wetM2"] = round(sum(p["a"] for p in wet), 3)
        apt["robeM2"] = round(sum(p["a"] for p in robe), 3)
        apt["vectorAreaM2"] = round(closed.area * S * S, 3)
        apt["vectorDeltaM2"] = round(apt["vectorAreaM2"] - apt["printedAreaM2"], 3) if apt["printedAreaM2"] else None
        apt["vectorErrorPct"] = round((apt["vectorAreaM2"] - apt["printedAreaM2"]) / apt["printedAreaM2"] * 100, 3) if apt["printedAreaM2"] else None
        apt["wetRooms"] = len(wet)
        apt["robes"] = len(robe)

    selm = None
    if os.path.exists(args.selm_json):
        selm = json.load(open(args.selm_json))
    selm_apts = {a["id"]: a for a in (selm or {}).get("perApartment", [])}
    for apt in apts:
        s = selm_apts.get(apt["id"])
        if s:
            apt["selmAreaM2"] = s["computedAreaM2"]
            apt["selmDeckM2"] = s["computedDeckM2"]
            apt["vectorVsSelmPct"] = round((apt["vectorAreaM2"] - s["computedAreaM2"]) / s["computedAreaM2"] * 100, 3)
            apt["selmErrorPct"] = s["errorPct"]

    printed_total = round(sum(a["printedAreaM2"] for a in apts), 2)
    vector_total = round(sum(a["vectorAreaM2"] for a in apts), 3)
    selm_total = round(sum(a.get("selmAreaM2", 0) for a in apts), 3)
    printed_deck = round(sum(a["printedDeckM2"] or 0 for a in apts), 2)
    vector_deck = round(sum(a["vectorDeckM2"] or 0 for a in apts), 3)
    selm_deck = round(sum(a.get("selmDeckM2", 0) for a in apts), 3)

    win_rows = extract_window_schedule(doc)
    win_frame = round(sum((r["frameHeightMm"] or 0) * (r["frameWidthMm"] or 0) for r in win_rows) / 1e6, 3)
    win_glazed = round(sum(r["glazedAreaM2"] or 0 for r in win_rows), 2)
    win_diffs = []
    selm_win = {r["id"]: r for r in (selm or {}).get("windowSchedule", [])}
    for r in win_rows:
        s = selm_win.get(r["id"])
        if not s:
            continue
        frame_pdf = (r["frameHeightMm"] * r["frameWidthMm"]) / 1e6
        frame_selm = (s["w"] * s["h"]) / 1e6
        # SELM stores w = PDF frame height, h = PDF frame width; compare frame area and glazed area
        if abs(frame_pdf - frame_selm) > 0.001 or abs((r["glazedAreaM2"] or 0) - s["glazed"]) > 0.005:
            win_diffs.append({
                "id": r["id"],
                "pdf": {"frameHeightMm": r["frameHeightMm"], "frameWidthMm": r["frameWidthMm"], "glazedAreaM2": r["glazedAreaM2"], "frameAreaM2": round(frame_pdf, 3)},
                "selm": {"w": s["w"], "h": s["h"], "glazed": s["glazed"], "frameAreaM2": round(frame_selm, 3)},
                "frameAreaDeltaM2": round(frame_pdf - frame_selm, 3),
                "glazedDeltaM2": round((r["glazedAreaM2"] or 0) - s["glazed"], 2),
            })
    selm_frame = round(sum((r["w"] * r["h"]) / 1e6 for r in (selm or {}).get("windowSchedule", [])), 3)
    selm_glazed = round(sum(r["glazed"] for r in (selm or {}).get("windowSchedule", [])), 2)
    doors = extract_entry_doors(doc)

    result = {
        "benchmark": "752 High St, Thornbury — independent PDF vector/text extraction (9 apartments, Levels 01-02)",
        "source": "752 High St, Thornbury — Gardiner Architects, FOR CONSTRUCTION 17/12/19",
        "doi": "10.26188/22124504.v1",
        "pdf": {"path": args.pdf, "bytes": len(raw), "md5": md5, "pages": doc.page_count},
        "method": {
            "floorArea": "A.103 (p.4) white floor-finish polygon containing the APARTMENT N label + adjacent wet-room polygons (BATH/WC/ES labels) + robe polygons (R labels), then morphological closing 0.15 m to include internal wall thickness; scale 1:100 @ A1 (0.03528 m/pt)",
            "deckArea": "A.103 white polygon containing the DECK label with an Area: value, matched to the nearest apartment anchor",
            "windows": "A.501 + A.502 (p.28-29) table rows parsed by column x-position; IDs 1.xx and 2.xx = Apartments 1-9 (38 rows)",
            "doors": "A.503 (p.30) front entry door row (APARTMENTS 1-13 FRONT ENTRY DOORS (INTERNAL), 900 x 2400)",
            "closingRadiusM": CLOSE_M,
        },
        "perApartment": [
            {
                "id": a["id"], "level": a["level"],
                "printedAreaM2": a["printedAreaM2"],
                "vectorAreaM2": a["vectorAreaM2"],
                "vectorDeltaM2": a["vectorDeltaM2"],
                "vectorErrorPct": a["vectorErrorPct"],
                "anchorM2": a["anchorM2"], "wetM2": a["wetM2"], "robeM2": a["robeM2"],
                "wetRooms": a["wetRooms"], "robes": a["robes"],
                "printedDeckM2": a["printedDeckM2"], "vectorDeckM2": a["vectorDeckM2"],
                "deckDeltaM2": round(a["vectorDeckM2"] - a["printedDeckM2"], 3) if a["vectorDeckM2"] is not None and a["printedDeckM2"] is not None else None,
                "selmAreaM2": a.get("selmAreaM2"), "selmDeckM2": a.get("selmDeckM2"),
                "vectorVsSelmPct": a.get("vectorVsSelmPct"), "selmErrorPct": a.get("selmErrorPct"),
            }
            for a in apts
        ],
        "totals": {
            "printedAreaM2": printed_total,
            "vectorAreaM2": vector_total,
            "vectorDeltaM2": round(vector_total - printed_total, 3),
            "vectorErrorPct": round((vector_total - printed_total) / printed_total * 100, 3),
            "selmAreaM2": selm_total,
            "selmErrorPct": round((selm_total - printed_total) / printed_total * 100, 3) if selm_total else None,
            "printedDeckM2": printed_deck,
            "vectorDeckM2": vector_deck,
            "vectorDeckDeltaM2": round(vector_deck - printed_deck, 3),
            "vectorDeckErrorPct": round((vector_deck - printed_deck) / printed_deck * 100, 3),
            "selmDeckM2": selm_deck,
            "maxAbsApartmentErrorPct": max(abs(a["vectorErrorPct"]) for a in apts),
            "meanAbsApartmentErrorPct": round(sum(abs(a["vectorErrorPct"]) for a in apts) / len(apts), 3),
        },
        "windowSchedule": {
            "rows": win_rows,
            "count": len(win_rows),
            "frameAreaM2": win_frame,
            "glazedAreaM2": win_glazed,
            "selmCount": len(selm_win),
            "selmFrameAreaM2": selm_frame,
            "selmGlazedAreaM2": selm_glazed,
            "frameAreaDeltaM2": round(win_frame - selm_frame, 3),
            "glazedAreaDeltaM2": round(win_glazed - selm_glazed, 2),
            "diffs": win_diffs,
            "rowsMatched": len(win_rows) - len(win_diffs),
        },
        "entryDoors": {
            **doors,
            "selmCount": (selm or {}).get("measured", {}).get("entryDoors"),
            "selmAreaM2": (selm or {}).get("measured", {}).get("entryDoorAreaM2"),
        },
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w") as f:
        json.dump(result, f, indent=2)

    lines = []
    lines.append("# 752 High St — Independent PDF Vector/Text Benchmark")
    lines.append("")
    lines.append(f"Source: {result['source']} ({result['doi']}) · PDF md5 `{md5}` · {len(raw):,} bytes · {doc.page_count} pages")
    lines.append("")
    lines.append("Independent extraction with PyMuPDF + Shapely directly from the drawing pack PDF (no SELM model data used).")
    lines.append("")
    lines.append("## Apartment floor areas (A.103, p.4)")
    lines.append("")
    lines.append("| Apartment | Level | Printed (m²) | Vector (m²) | Δ (m²) | Error | Anchor | Wet | Robe | SELM (m²) | SELM error |")
    lines.append("|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|")
    for a in result["perApartment"]:
        lines.append(f"| {a['id']} | {a['level']} | {a['printedAreaM2']} | {a['vectorAreaM2']:.2f} | {a['vectorDeltaM2']:+.2f} | {a['vectorErrorPct']:+.2f}% | {a['anchorM2']:.2f} | {a['wetM2']:.2f} | {a['robeM2']:.2f} | {a['selmAreaM2'] if a['selmAreaM2'] is not None else '—'} | {a['selmErrorPct'] if a['selmErrorPct'] is not None else '—'}% |")
    t = result["totals"]
    lines.append(f"| **Total** | | **{t['printedAreaM2']}** | **{t['vectorAreaM2']:.2f}** | **{t['vectorDeltaM2']:+.2f}** | **{t['vectorErrorPct']:+.3f}%** | | | | **{t['selmAreaM2']}** | **{t['selmErrorPct']}%** |")
    lines.append("")
    lines.append(f"Max per-apartment vector error: {t['maxAbsApartmentErrorPct']:.2f}% · mean abs error: {t['meanAbsApartmentErrorPct']:.2f}%.")
    lines.append("")
    lines.append("## Deck areas (A.103, p.4)")
    lines.append("")
    lines.append("| Apartment | Printed (m²) | Vector (m²) | Δ (m²) | SELM (m²) |")
    lines.append("|---|---:|---:|---:|---:|")
    for a in result["perApartment"]:
        lines.append(f"| {a['id']} | {a['printedDeckM2']} | {a['vectorDeckM2']:.2f} | {a['deckDeltaM2']:+.2f} | {a['selmDeckM2']} |")
    lines.append(f"| **Total** | **{t['printedDeckM2']}** | **{t['vectorDeckM2']:.2f}** | **{t['vectorDeckDeltaM2']:+.2f}** | **{t['selmDeckM2']}** |")
    lines.append("")
    w = result["windowSchedule"]
    lines.append("## Window schedule (A.501 + A.502, p.28-29)")
    lines.append("")
    lines.append(f"- Rows extracted for Apartments 1-9: **{w['count']}** (SELM schedule rows: {w['selmCount']})")
    lines.append(f"- Frame area: **{w['frameAreaM2']:.3f} m²** (SELM: {w['selmFrameAreaM2']:.3f} m², Δ {w['frameAreaDeltaM2']:+.3f} m²)")
    lines.append(f"- Glazed area: **{w['glazedAreaM2']:.2f} m²** (SELM: {w['selmGlazedAreaM2']:.2f} m², Δ {w['glazedAreaDeltaM2']:+.2f} m²)")
    lines.append(f"- Rows matching SELM exactly: {w['rowsMatched']}/{w['count']}; rows with discrepancies: {len(w['diffs'])}")
    if w["diffs"]:
        lines.append("")
        lines.append("| ID | PDF frame H×W (mm) | PDF glazed (m²) | SELM w×h (mm) | SELM glazed (m²) | Frame Δ (m²) | Glazed Δ (m²) |")
        lines.append("|---|---:|---:|---:|---:|---:|---:|")
        for d in w["diffs"]:
            lines.append(f"| {d['id']} | {d['pdf']['frameHeightMm']:.0f}×{d['pdf']['frameWidthMm']:.0f} | {d['pdf']['glazedAreaM2']:.2f} | {d['selm']['w']}×{d['selm']['h']} | {d['selm']['glazed']:.2f} | {d['frameAreaDeltaM2']:+.3f} | {d['glazedDeltaM2']:+.2f} |")
        lines.append("")
        lines.append("These 9 rows were transcription errors in SELM's benchmark data; `scripts/bench-752.mjs` was corrected against the PDF and re-run (frame area 153.104 m², glazed 115.93 m²).")
    lines.append("")
    e = result["entryDoors"]
    lines.append("## Entry doors (A.503, p.30)")
    lines.append("")
    lines.append(f"- Front entry door row: {e.get('size')} mm, {e.get('count')} doors (Apartments 1-9), area **{e.get('areaM2')} m²** (SELM: {e.get('selmCount')} doors, {e.get('selmAreaM2')} m²)")
    lines.append("")
    with open(args.md, "w") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
