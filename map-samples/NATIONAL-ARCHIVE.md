# National vector map archive

OFFLINE 4.1.31 supports one local PMTiles v3 vector archive up to 16 GiB. It is split into 8 MiB content-addressed blobs, with verified resume, atomic activation, range reads, and a separate delete action. Legacy imported regional maps and bundled pilot maps remain unchanged. The file import is not a claim that detailed nationwide data is preinstalled. The import needs free storage in addition to the original file; the browser may impose a lower quota or purge storage.

## Produce a Japan archive in one operation

Install the official [PMTiles CLI](https://docs.protomaps.com/pmtiles/cli). Run from this repository on a computer with network access and sufficient disk space:

```sh
python3 scripts/build_japan_pmtiles.py japan-build
```

The script uses the fixed published Protomaps 20261206 basemap and Geofabrik Japan extract geometry, not public tile servers. It downloads only required source tiles using the supported PMTiles extraction CLI, preserves all source zoom levels and tiles, verifies the result, saves exact extraction provenance, records full and chunk SHA-256 values, and creates a single `japan.pmtiles` on successful verification. Preserve the generated index, region, headers, metadata and manifest if sharing the build. To reproduce with the same region index, pass `--index japan-build/source-index.json`. Use a fixed local source via `--source` if the upstream snapshot expires. External download/extraction was not executable in the current environment (DNS failure); this path needs real data testing before any assertion of complete national coverage. The source is a curated basemap, not all original OSM tags, not an elevation model and not a pedestrian graph.

Import the single file in **地図 → 地域を保存 → 全国向け詳細地図**; no region-by-region operation is required. For a prebuilt Japan archive, use the provider's download page manually and follow its terms; direct app references to that provider are not permitted. After import the renderer makes no network requests for vector tiles. Use the full-data audit to check every stored chunk. A hash recorded at import detects later corruption; it does not authenticate an untrusted file. The source/date and map coverage depend on the archive. No national archive binary is included with this release.

Sources: https://maps.protomaps.com/builds/ ; https://docs.protomaps.com/basemaps/layers ; https://openmaptiles.org/docs/schema/ ; https://download.geofabrik.de/asia/japan/index.html ; https://www.openstreetmap.org/copyright ; https://opendatacommons.org/licenses/odbl/1-0/ .
