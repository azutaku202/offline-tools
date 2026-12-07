#!/usr/bin/env python3
"""Build one reproducible Japan PMTiles archive from a Protomaps source.
Network acquisition is explicit. Never download public XYZ tiles or use Overpass.
The caller supplies the pmtiles CLI and optionally a pinned local region index.
"""
import argparse
import hashlib
import json
import pathlib
import subprocess
import urllib.request

SOURCE = "https://build.protomaps.com/20261206.pmtiles"
INDEX = "https://download.geofabrik.de/index-v1.json"
CHUNK = 8 * 1024 * 1024
LIMIT = 16 * 1024**3

def digest_file(path):
    h = hashlib.sha256()
    chunks = []
    with path.open("rb") as f:
        while (b := f.read(CHUNK)):
            h.update(b)
            chunks.append({"bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()})
    return h.hexdigest(), chunks

def japan_region(index):
    obj = json.loads(index)
    matches = [f for f in obj["features"] if f.get("properties", {}).get("id") == "japan"]
    if len(matches) != 1 or matches[0].get("geometry", {}).get("type") not in ("Polygon", "MultiPolygon"):
        raise ValueError("No unique Geofabrik Japan region")
    return {"type": "FeatureCollection", "features": matches}

def run(args, out):
    p = subprocess.run(args, check=True, text=True, stdout=subprocess.PIPE)
    out.write_text(p.stdout, encoding="utf-8")
    return p.stdout

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=pathlib.Path, help="new directory")
    parser.add_argument("--pmtiles", default="pmtiles", help="path to installed PMTiles CLI")
    parser.add_argument("--source", default=SOURCE, help="fixed source archive URL or local file")
    parser.add_argument("--index", type=pathlib.Path, help="local Geofabrik index, otherwise fetch official index")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    root = args.output
    if args.index:
        raw = args.index.read_bytes()
    else:
        with urllib.request.urlopen(INDEX, timeout=60) as r:
            raw = r.read(32 * 1024 * 1024 + 1)
    if len(raw) > 32 * 1024 * 1024:
        raise ValueError("Region index too large")
    (root / "source-index.json").write_bytes(raw)
    region = japan_region(raw)
    area = root / "japan.geojson"
    area.write_text(json.dumps(region, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    run([args.pmtiles, "show", args.source, "--header-json"], root / "source-header.json")
    run([args.pmtiles, "show", args.source, "--metadata"], root / "source-metadata.json")
    partial = root / "japan.partial.pmtiles"
    # Preserve all available source zoom levels; no geometry or tile recompression.
    subprocess.run([args.pmtiles, "extract", args.source, str(partial), "--region=" + str(area)], check=True)
    if not 127 < partial.stat().st_size <= LIMIT:
        raise ValueError("Archive exceeds OFFLINE supported size")
    subprocess.run([args.pmtiles, "verify", str(partial)], check=True)
    run([args.pmtiles, "show", str(partial), "--header-json"], root / "archive-header.json")
    raw_meta = run([args.pmtiles, "show", str(partial), "--metadata"], root / "archive-metadata.json")
    meta = json.loads(raw_meta)
    layers = {layer.get("id") for layer in meta.get("vector_layers", [])}
    if not {"roads", "places", "buildings"}.issubset(layers):
        raise ValueError("Expected Protomaps basemap layers are missing")
    sha, chunks = digest_file(partial)
    final = root / "japan.pmtiles"
    report = {"schemaVersion": 1, "source": args.source, "sourceIndex": INDEX,
              "sourceIndexSHA256": hashlib.sha256(raw).hexdigest(),
              "region": "Geofabrik Japan extraction geometry (not a sovereignty claim)",
              "license": "ODbL-1.0", "attribution": "OpenStreetMap contributors / Protomaps / Natural Earth",
              "file": final.name, "bytes": partial.stat().st_size,
              "sha256": sha, "chunkBytes": CHUNK, "chunks": chunks,
              "coverage": "source vector basemap; completeness, terrain and routing are not implied"}
    (root / "japan-manifest.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    partial.rename(final)
    print(json.dumps({"file": str(final), "bytes": report["bytes"], "sha256": sha}, ensure_ascii=False))

if __name__ == "__main__":
    main()
