#!/usr/bin/env python3
"""Prepare verified release assets, no lossy recompression."""
import hashlib, json, pathlib, sys
root=pathlib.Path(sys.argv[1])
src=root/"japan.pmtiles"
manifest=json.loads((root/"japan-manifest.json").read_text())
size=src.stat().st_size
assert size==manifest["bytes"]
out=root/"release"
out.mkdir()
parts=[]
h=hashlib.sha256()
part_limit=1024*1024*1024
with src.open("rb") as r:
    i=0
    while True:
        data=r.read(8*1024*1024)
        if not data:
            break
        name=f"japan.pmtiles.part{i:03d}"
        target=out/name
        part_hash=hashlib.sha256()
        count=0
        with target.open("wb") as w:
            while data:
                w.write(data)
                part_hash.update(data)
                h.update(data)
                count+=len(data)
                if count==part_limit:
                    break
                data=r.read(min(8*1024*1024,part_limit-count))
        parts.append({"file":name,"bytes":count,"sha256":part_hash.hexdigest()})
        i+=1
assert h.hexdigest()==manifest["sha256"]
assert sum(p["bytes"] for p in parts)==size
manifest["releaseParts"]=parts
(out/"japan-manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps({"bytes":size,"parts":len(parts),"sha256":manifest["sha256"]}))
