# OFFLINE bundled pilot maps

**© OpenStreetMap contributors** — https://www.openstreetmap.org/copyright

These limited filtered extracts and their derived map databases are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Not complete city maps, not routing data. Data as of 2026-10-11. The original data, including relations not rendered by the pilot, is available at the fixed URLs below. The derived PMTiles database is bundled as base64 in `map-pilot-tokyo.js` and `map-pilot-kyoto.js`; decode base64 to obtain the PMTiles file. Source normalization and reproducible build: `scripts/map_osm_overpass.cjs`, `scripts/map_pmtiles_clipped.cjs`, `scripts/map_tile_clip.cjs`. See `OSM-20261011.json` for exact source provenance and `CLIPPED-PILOT-20261011.json` for validation. Gzip pako 2.1.0 level 6 was used; Node zlib output may differ. Geometry was projected into z14–16 tiles, quantized for display, and lines clipped. Whole polygon rings remain; relation polygons not rendered. No fabricated geographic coordinates. For redistributions retain attribution and ODbL obligations.

- 東京・浅草周辺（試験地図）: https://github.com/datugokugames/minecraft-ai-city/blob/971dc92408701c67b32b0c413a6a117db4cc0b70/examples/osm-v2/raw/26b51718e6e7d9e57401cc077adf3e84d2f1553e94f4b0512909d8ac11831f6b.json
  - Source Git blob: `1447bb6d72d12f25aa6cace5e742fd45d84e62c2`; derived PMTiles SHA-256: `7999996f36f88e984269d925c00c03452df6fff60242a3a5b85f1674103821c6`; 226447 bytes.
- 京都・中心部（試験地図）: https://github.com/datugokugames/minecraft-ai-city/blob/971dc92408701c67b32b0c413a6a117db4cc0b70/examples/osm-v2/raw/fbb86cb1d479a5320d5fa4aa57ce0ef82bf5e08056480b9e524ac05af76101a6.json
  - Source Git blob: `511223c76406319bdc9472a26df7ee9e81ac6dba`; derived PMTiles SHA-256: `7a1a93cbcf5346f479a74444f7cc952d63376fa65ac1bbe1e60d2702e1d8d618`; 197771 bytes.
