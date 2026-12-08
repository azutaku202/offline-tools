"""One-time import of a specifically licensed public game music asset.
No OpenTracks acquisition, scraping, AI training, secrets, or paid services.
"""
import hashlib, json, pathlib, re, subprocess, tempfile, urllib.request
from urllib.parse import urlparse
root=pathlib.Path.cwd()
def sha(b): return hashlib.sha256(b).hexdigest()
def read(p): return (root/p).read_text(encoding="utf-8")
def write(p,s): (root/p).write_text(s,encoding="utf-8")
m=json.loads(read("version.json"))
assert m["version"]=="4.1.56"
assert sha((root/"version.json").read_bytes())==json.loads(read("latest.json"))["manifestHash"]
v="4.1.57"
# Obtain an independently attributed CC BY 4.0 copy, pinned to its exact public Git revision.
url="https://raw.githubusercontent.com/toukanno/rhythm-game-001/450a5d5b377e76a1bed4488b6775acc07bdb243a/public/songs/maou_08_burning_heart.mp3"
with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"OFFLINE-game-asset-import/1.0"}),timeout=30) as response:
    assert urlparse(response.geturl()).scheme=="https" and urlparse(response.geturl()).hostname=="raw.githubusercontent.com"
    data=response.read(32*1024*1024+1)
assert len(data)==6249384
assert sha(data)=="c570096e82d7238c060353c80aa3db7be391a218b19aede9fd0ae4384cf5a1b3"
assert hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()=="ede30c60e0ff0982cb16fed3eee252aa6bf85f5b"
with tempfile.TemporaryDirectory() as d:
    p=pathlib.Path(d)/"source.mp3";p.write_bytes(data)
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","stream=codec_name,codec_type:format=duration","-of","json",str(p)],text=True))
    assert 30<float(probe["format"]["duration"])<=600
    assert any(s.get("codec_name")=="mp3" and s.get("codec_type")=="audio" for s in probe["streams"])
    subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(p),"-f","null","-"],check=True)
package=b"OFBGM1\0burning\0"+data
asset="bgm-pack-burning.bin"
(root/asset).write_bytes(package)
entry={"id":"burning","file":asset,"size":len(package),"audioSize":len(data),"sha256":sha(package),"authorization":"CC BY 4.0 per official https://maou.audio/rule/ ; source https://maou.audio/08_burning_heart/ ; attributed copy https://github.com/toukanno/rhythm-game-001/blob/450a5d5b377e76a1bed4488b6775acc07bdb243a/public/songs/maou_08_burning_heart.mp3 ; no audio modifications by OFFLINE, game package header only."}
p="game-bgm52.js"
s=read(p)
old="const approvedPack=Object.freeze([]); // Developer must document authorization and acquire each asset legitimately."
assert old in s
s=s.replace(old,"const approvedPack=Object.freeze("+json.dumps([entry],ensure_ascii=False,separators=(",",":"))+");",1)
s=s.replace("No external audio distributed.","Optional attributed CC BY 4.0 recording; other candidates not distributed.",1)
s=s.replace("const packVersion='4.1.56';","const packVersion='"+v+"';",1)
old="'音源はOFFLINEのゲーム内BGMとしてのみ使用できます。','音源を抽出してアプリ外で使用・複製・再配布・販売することは禁止します。'"
new="'OpenTracksの音源についてはゲーム内での使用に限り、抽出・ゲーム外への転用・再配布・販売は禁止します。','魔王魂のBurning HeartはCC BY 4.0です。CC BY 4.0に基づく利用者の権利は、このアプリの規約によって制限されません。'"
assert old in s
s=s.replace(old,new,1)
old="dialog.append(l);\n  const details"
new="l.append(' ／ ',link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'));dialog.append(l);\n  const credit=node('p','音楽：魔王魂「Burning Heart」／ 作詞作曲：森田交一、歌：KEI。OFFLINEによる音源の改変なし。');credit.append(' ',link('公式配布元','https://maou.audio/08_burning_heart/'),' ／ ',link('取得元','https://github.com/toukanno/rhythm-game-001/blob/450a5d5b377e76a1bed4488b6775acc07bdb243a/public/songs/maou_08_burning_heart.mp3'));dialog.append(credit);\n  const details"
assert old in s
s=s.replace(old,new,1)
old="'初回のみ通信が必要です。配布対象 '+approvedPack.length+' 曲・約 '"
new="'初回のみ通信が必要です。配布対象 '+approvedPack.length+' / '+tracks.length+' 曲（残りは未配信）・約 '"
assert old in s
s=s.replace(old,new,1)
write(p,s)
changed=[p]
for p in ["index.html","games.html","update.js","install.html"]:
    s=read(p);assert "4.1.56" in s
    write(p,s.replace("4.1.56",v));changed.append(p)
write("BGM-PACK-REVIEW.md",read("BGM-PACK-REVIEW.md")+"\n## 4.1.57\nBurning Heart: attributed game copy, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), source https://maou.audio/08_burning_heart/, rights https://maou.audio/rule/, words/music Koichi Morita, vocals KEI. Retrieved from https://github.com/toukanno/rhythm-game-001/blob/450a5d5b377e76a1bed4488b6775acc07bdb243a/public/songs/maou_08_burning_heart.mp3 (Git blob ede30c60e0ff0982cb16fed3eee252aa6bf85f5b). No audio modification by OFFLINE; not compared byte-for-byte with the official download. Non-DRM package header. CC BY rights are not limited by in-app terms. Other 11 tracks are not distributed. The preceding all-track review workflow still applies to those sources.\n")
write("ASSET-PROVENANCE.txt",read("ASSET-PROVENANCE.txt")+"\n4.1.57: Burning Heart / 音楽：魔王魂 / 作詞作曲：森田交一 / ボーカル：KEI. https://maou.audio/08_burning_heart/ ; CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ ; https://maou.audio/rule/ . Retrieved from https://github.com/toukanno/rhythm-game-001/blob/450a5d5b377e76a1bed4488b6775acc07bdb243a/public/songs/maou_08_burning_heart.mp3 ; no audio modification by OFFLINE. OFBGM1 data container. SHA256 audio: "+sha(data)+" ; package: "+sha(package)+". No other third-party audio added.\n")
write("UPDATE-4.1.57.txt","OFFLINE 4.1.57\n魔王魂 Burning Heart 1曲を正式追加（CC BY 4.0）。初回同意後に一括取得・端末保存、爆発王とSTAR COREの一部ボス戦で再生。OpenTracksの11曲は未配信。元のBGMは保持。\n")
m["version"]=v;m["cache"]="offline-v"+v
for p in changed:
    assert "./"+p in m["sha256"]
    m["sha256"]["./"+p]=sha((root/p).read_bytes())
for p in ["ASSET-PROVENANCE.txt","BGM-PACK-REVIEW.md"]:
    if "./"+p in m["sha256"]:m["sha256"]["./"+p]=sha((root/p).read_bytes())
raw=json.dumps(m,ensure_ascii=False,indent=2)+"\n"
write("version.json",raw)
write("latest.json",json.dumps({"version":v,"manifestHash":sha(raw.encode("utf-8"))},indent=2)+"\n")
print("Validated licensed recording:",len(data),"bytes; package",len(package),"bytes")
