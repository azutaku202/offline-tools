"""Offline, developer-side pack builder. Never fetches music or claims permission.
Requires the 12 legitimately acquired MP3s and a documented rights review.
Build only after all checks pass. No Git operations, uploads, or network.
"""
from pathlib import Path
import argparse, hashlib, json, re, subprocess, datetime, shutil

ROOT = Path(__file__).resolve().parents[1]
MAX_TRACK = 32 * 1024 * 1024
MAX_TOTAL = 96 * 1024 * 1024
def digest(data):
    return hashlib.sha256(data).hexdigest()
def header(track_id):
    return b"OFBGM1\x00" + track_id.encode("ascii") + b"\x00"
def read_tracks(js):
    match = re.search(r"const tracks=(\[.*?\]);", js, re.S)
    if not match:
        raise ValueError("Missing track catalogue")
    tracks = json.loads(match.group(1))
    ids = [t["id"] for t in tracks]
    if len(ids) != 12 or len(set(ids)) != 12:
        raise ValueError("Unexpected catalogue")
    return tracks
def check_review(review, track):
    record = review.get(track["id"])
    if not isinstance(record, dict) or record.get("source") != track["url"]:
        raise ValueError("Missing or mismatched official source: " + track["id"])
    if not all(isinstance(record.get(k), str) and record[k].strip() for k in ("acquired", "authorization", "reviewer")):
        raise ValueError("Missing acquisition or rights review: " + track["id"])
    datetime.date.fromisoformat(record["acquired"])
    if record.get("game_distribution_reviewed") is not True:
        raise ValueError("Game distribution not reviewed: " + track["id"])
    return record
def check_mp3(path):
    data = path.read_bytes()
    if not 0 < len(data) <= MAX_TRACK:
        raise ValueError("Invalid size: " + str(path))
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "stream=codec_name,codec_type:format=duration",
        "-of", "json", str(path)
    ], text=True))
    duration = float(probe["format"]["duration"])
    if not 1 <= duration <= 600 or not any(s["codec_type"] == "audio" and s["codec_name"] == "mp3" for s in probe["streams"]):
        raise ValueError("Not a supported MP3: " + str(path))
    # Full decoding catches broken frames; no modification or AI analysis.
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(path), "-f", "null", "-"], check=True)
    return data
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path, help="Private directory containing <track-id>.mp3 files")
    parser.add_argument("--review", required=True, type=Path, help="Private JSON rights-review records, one per track")
    parser.add_argument("--output", required=True, type=Path, help="New staging directory (not inside the public repo)")
    args = parser.parse_args()
    if args.output.resolve().is_relative_to(ROOT):
        raise ValueError("Stage outside the public repository")
    if args.output.exists():
        raise ValueError("Use a new output directory")
    if not shutil.which("ffprobe") or not shutil.which("ffmpeg"):
        raise ValueError("Install ffmpeg and ffprobe first")
    js = (ROOT / "game-bgm52.js").read_text(encoding="utf-8")
    tracks = read_tracks(js)
    review = json.loads(args.review.read_text(encoding="utf-8"))
    entries, files, hashes = [], {}, set()
    for track in tracks:
        ident = track["id"]
        record = check_review(review, track)
        audio = check_mp3(args.source / (ident + ".mp3"))
        sha = digest(audio)
        if sha in hashes:
            raise ValueError("Duplicate source audio: " + ident)
        hashes.add(sha)
        data = header(ident) + audio
        filename = "bgm-pack-" + ident + ".bin"
        entries.append({"id": ident, "file": filename, "size": len(data), "audioSize": len(audio),
                        "sha256": digest(data), "authorization": record["authorization"]})
        files[filename] = data
    if sum(len(data) for data in files.values()) > MAX_TOTAL:
        raise ValueError("Total optional pack exceeds 96 MiB")
    replacement = "const approvedPack=Object.freeze(" + json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + ");"
    js, count = re.subn(r"const approvedPack=Object\.freeze\(.*?\);[^\n]*", lambda _: replacement, js, count=1)
    if count != 1:
        raise ValueError("Manifest marker missing")
    # Files are game-integrated packages, not standalone MP3 downloads. Header
    # is format identification, not DRM; it cannot confer redistribution rights.
    args.output.mkdir(parents=True)
    for name, data in files.items():
        (args.output / name).write_bytes(data)
    (args.output / "game-bgm52.js").write_text(js, encoding="utf-8")
    (args.output / "pack-manifest.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Validated and staged", len(entries), "tracks. Review before deployment; regenerate release metadata and run CI.")

if __name__ == "__main__":
    main()
