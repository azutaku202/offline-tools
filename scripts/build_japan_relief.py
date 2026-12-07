#!/usr/bin/env python3
"""Lossless regional subset of the official NOAA ETOPO 2022 60-second surface GeoTIFF."""
import hashlib
import json
import gzip
import pathlib
import numpy as np
import rasterio
from pyproj import CRS
from rasterio.windows import from_bounds

SOURCE = "https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif"
WEST, SOUTH, EAST, NORTH = 122, 20, 155, 47
STEP = 1 / 60
BAND_ROWS = 180
ROOT = pathlib.Path(".")
def sha(b):
    return hashlib.sha256(b).hexdigest()

with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
                  CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",
                  GDAL_HTTP_TIMEOUT="60", GDAL_HTTP_MAX_RETRY="2",
                  VSI_CACHE="TRUE", VSI_CACHE_SIZE="16777216"):
    with rasterio.open("/vsicurl/" + SOURCE) as ds:
        crs = CRS.from_wkt(ds.crs.to_wkt())
        horizontal = crs.sub_crs_list[0] if crs.is_compound else crs
        print('CRS', crs.to_string(), horizontal.to_string(), ds.shape, ds.dtypes, ds.transform, flush=True)
        assert ds.count == 1 and horizontal.equals(CRS.from_epsg(4326), ignore_axis_order=True)
        assert ds.width == 21600 and ds.height == 10800
        assert abs(ds.transform.a - STEP) < 1e-12 and abs(ds.transform.e + STEP) < 1e-12
        win = from_bounds(WEST, SOUTH, EAST, NORTH, ds.transform).round_offsets().round_lengths()
        assert (win.width, win.height) == (1980, 1620)
        assert all(abs(a-b) < 1e-9 for a,b in zip(ds.window_bounds(win), (WEST,SOUTH,EAST,NORTH)))
        data = ds.read(1, window=win)
        assert data.dtype == np.float32 and np.isfinite(data).all()
        if ds.nodata is not None:
            assert not np.any(data == ds.nodata)
        # Keep the original IEEE float32 values, not rounded elevations.
        data = np.ascontiguousarray(data, dtype="<f4")
        source_dtype = str(ds.dtypes[0])
        print("SOURCE", source_dtype, ds.transform, data.shape, float(data.min()), float(data.max()))
assert -12000 < data.min() < -1000 and 2500 < data.max() < 10000
def sample(lon, lat):
    x = int((lon-WEST)*60)
    y = int((NORTH-lat)*60)
    assert 0 <= x < data.shape[1] and 0 <= y < data.shape[0]
    return float(data[y,x])
checks = {
    "fuji_grid": sample(138.727,35.361),
    "tokyo_grid": sample(139.6917,35.6895),
    "sapporo_grid": sample(141.3545,43.0621),
    "naha_grid": sample(127.6809,26.2123),
    "minamitorishima_grid": sample(153.98,24.29),
    "okinotorishima_grid": sample(136.08,20.42),
}
assert checks["fuji_grid"] > 2000
assert -100 < checks["tokyo_grid"] < 300
bands = []
for i, y in enumerate(range(0, data.shape[0], BAND_ROWS)):
    band = np.ascontiguousarray(data[y:y+BAND_ROWS], dtype="<f4")
    raw = band.tobytes()
    # Byte shuffle preserves every bit while improving DEFLATE compression.
    shuffled = np.frombuffer(raw,dtype=np.uint8).reshape(-1,4).T.copy().tobytes()
    packed = gzip.compress(shuffled, compresslevel=9, mtime=0)
    restored = np.frombuffer(gzip.decompress(packed), dtype=np.uint8).reshape(4,-1).T.copy().tobytes()
    assert restored == raw
    file = f"map-relief-{i:02d}.bin"
    (ROOT/file).write_bytes(packed)
    bands.append({"file":file,"startRow":y,"rows":band.shape[0],"bytes":len(packed),
                  "rawBytes":len(raw),"sha256":sha(raw),"compressedSHA256":sha(packed)})
meta = {"schemaVersion":1,"source":SOURCE,"title":"NOAA ETOPO 2022 v1 (60 arc-second surface)",
        "doi":"10.25921/fd45-gt74","bounds":[WEST,SOUTH,EAST,NORTH],"step":STEP,
        "width":data.shape[1],"height":data.shape[0],"bandRows":BAND_ROWS,
        "encoding":"gzip-byte-shuffled-float32-le","sourceDtype":source_dtype,
        "rawSHA256":sha(data.tobytes()),"bands":bands,"checks":checks}
(ROOT/"map-relief-meta.js").write_text("/* NOAA NCEI ETOPO 2022, DOI 10.25921/fd45-gt74. */\nwindow.OFFLINE_RELIEF_META="+json.dumps(meta,separators=(",",":"),ensure_ascii=False)+";\n", encoding="utf-8")
(ROOT/"map-samples"/"RELIEF-ETOPO2022.json").write_text(json.dumps(meta,indent=2,ensure_ascii=False)+"\n", encoding="utf-8")
print(json.dumps({"cells":data.size,"rawBytes":data.nbytes,"gzipBytes":sum(b["bytes"] for b in bands),"bands":len(bands),"checks":checks,"rawSHA256":meta["rawSHA256"]}))
