"""Build a lossless small-area OSM intermediate from an osmium XML extract."""
import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from decimal import Decimal
from pathlib import Path

SCALE = 10_000_000
LIMIT = 128 * 1024 * 1024
KINDS = ("node", "way", "relation")


def coord(s, maximum):
    if not re.fullmatch(r"-?\d+(?:\.\d{1,7})?", s or ""):
        raise ValueError("invalid coordinate precision")
    n = int(Decimal(s) * SCALE)
    if abs(n) > maximum * SCALE:
        raise ValueError("coordinate out of range")
    return n


def ident(s):
    if not re.fullmatch(r"[1-9]\d{0,18}", s or "") or int(s) > 2**63 - 1:
        raise ValueError("invalid OSM ID")
    return s


def tags(e):
    t = {}
    for child in e.findall("tag"):
        k, v = child.attrib["k"], child.attrib["v"]
        if not k or k in t:
            raise ValueError("empty or duplicate tag key")
        t[k] = v
    return t


def layers(t, kind):
    out = []
    if "highway" in t and kind == "way":
        out.append("road")
    if "building" in t or "building:part" in t:
        out.append("building")
    if "waterway" in t or t.get("natural") in ("water", "wetland", "bay") or "water" in t:
        out.append("water")
    if "landuse" in t or "leisure" in t or "natural" in t:
        out.append("land")
    if "name" in t or "name:ja" in t or any(k in t for k in ("amenity", "shop", "tourism", "place", "railway")):
        out.append("place")
    return out


def normalize(raw):
    if len(raw) > LIMIT or re.search(br"<!\s*(?:DOCTYPE|ENTITY)\b", raw, re.I) or b"\x00" in raw:
        raise ValueError("unsafe or oversized XML")
    root = ET.fromstring(raw.decode("utf-8"))
    if root.tag != "osm" or root.get("version") != "0.6":
        raise ValueError("expected OSM XML 0.6")
    data = {k: {} for k in KINDS}
    bounds = []
    for e in root:
        kind = e.tag
        if kind == "bounds":
            b = [coord(e.get(k), lim) for k, lim in (("minlon",180),("minlat",90),("maxlon",180),("maxlat",90))]
            if b[0] >= b[2] or b[1] >= b[3]:
                raise ValueError("invalid bounds")
            bounds.append(b)
            continue
        if kind != "node" and kind != "way" and kind != "relation":
            raise ValueError("unexpected OSM element: " + kind)
        i = ident(e.get("id"))
        if i in data[kind] or e.get("visible") == "false":
            raise ValueError("duplicate or deleted OSM element")
        t = tags(e)
        row = {"id": i, "tags": t, "layers": layers(t, kind)}
        if kind == "node":
            row["xy"] = [coord(e.get("lon"),180), coord(e.get("lat"),90)]
        elif kind == "way":
            row["nodes"] = [ident(n.get("ref")) for n in e.findall("nd")]
            if len(row["nodes"]) < 2:
                raise ValueError("way has fewer than two nodes")
        else:
            row["members"] = []
            for m in e.findall("member"):
                if m.get("type") not in KINDS or "role" not in m.attrib:
                    raise ValueError("invalid relation member")
                row["members"].append([m.get("type"), ident(m.get("ref")), m.get("role")])
        data[kind][i] = row
    if not data["node"]:
        raise ValueError("empty extract")
    for way in data["way"].values():
        if any(i not in data["node"] for i in way["nodes"]):
            raise ValueError("incomplete way " + way["id"])
    missing = []
    for rel in data["relation"].values():
        for kind, i, role in rel["members"]:
            if i not in data[kind]:
                missing.append([rel["id"], kind, i, role])
    return {"schemaVersion": 1, "coordinateScale": SCALE, "license": "ODbL-1.0", "attribution": "OpenStreetMap contributors", "bounds": sorted(bounds), "elements": {k: sorted(data[k].values(), key=lambda r: int(r["id"])) for k in KINDS}, "missingRelationMembers": sorted(missing)}


def encode(obj):
    return (json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode("utf-8")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("input", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("--sha256", required=True, help="expected SHA-256 of frozen input XML")
    p.add_argument("--source", required=True, help="source URL and fixed snapshot date")
    a = p.parse_args()
    if a.input.resolve() == a.output.resolve() or a.input.stat().st_size > LIMIT:
        p.error("input/output collision or input exceeds 128 MiB")
    raw = a.input.read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    if sha != a.sha256.lower():
        p.error("input hash mismatch")
    obj = normalize(raw)
    obj["source"] = {"description": a.source, "sha256": sha}
    payload = encode(obj)
    a.output.write_bytes(payload)
    print(json.dumps({"counts": {k: len(v) for k,v in obj["elements"].items()}, "missingRelationMembers": len(obj["missingRelationMembers"]), "bytes": len(payload), "sha256": hashlib.sha256(payload).hexdigest()}))


if __name__ == "__main__":
    main()
