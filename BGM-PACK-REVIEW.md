# Optional game BGM pack
As of 4.1.56, no third-party audio is shipped. The source catalogue is not a grant of permission. Game-integrated background music is conditionally allowed by OpenTracks and 魔王魂:
- https://opentracks.com/help/articles/license/
- https://opentracks.com/help/articles/game_trpg/
- https://opentracks.com/help/articles/terms/
- https://maou.audio/rule/

Acquire each file through its official permitted download process, once on the developer side. Do not automate collection, hotlink or distribute source MP3s. Confirm the intended distribution and any additional source conditions before release. The built package contains a game-specific header, not encryption or DRM, and the three game-use safeguards must be maintained: extraction/outside-use prohibition, user acceptance and appropriate response to violations. Do not offer the music as a material library or allow export into created content. For complaints, disable the relevant entry and remove its distribution file. Review use on this multipurpose PWA.

The private source directory should contain one correctly identified MP3 per catalogue ID: garden, trick, pursuit, clap, factory, japan, wild, walk, light, thief, traveler, burning. Use the exact official source for each. The private review JSON must contain per-ID records with source (matching catalogue URL), acquired (ISO date), authorization (documented actual licence basis), reviewer, and game_distribution_reviewed (true only after review). Do not commit private files or personal reviewer data.

Run from the repository on the developer machine:
```sh
python3 scripts/prepare_bgm_pack.py --source /private/source --review /private/review.json --output /private/staged-bgm
```
The script validates all 12 sources, MP3 duration, full decode, duplicate files, byte limits and SHA-256; it never downloads, commits or publishes. Review the staged packages and authorization text, then integrate only approved game data into the release, regenerate the release manifest/hash and version (including packVersion), run the existing release integrity and BGM tests, and verify Safari/iPhone online consent, cancellation, failed downloads and offline playback. Keep optional package files out of the normal app update manifest. A changed approved package list automatically triggers fresh consent. Until the real files are available, the app provides an explicit original BGM option and never claims extra music is available.

## 4.1.57
Burning Heart: attributed game copy, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), source https://maou.audio/08_burning_heart/, rights https://maou.audio/rule/, words/music Koichi Morita, vocals KEI. Retrieved from https://github.com/toukanno/rhythm-game-001/blob/450a5d5b377e76a1bed4488b6775acc07bdb243a/public/songs/maou_08_burning_heart.mp3 (Git blob ede30c60e0ff0982cb16fed3eee252aa6bf85f5b). No audio modification by OFFLINE; not compared byte-for-byte with the official download. Non-DRM package header. CC BY rights are not limited by in-app terms. Other 11 tracks are not distributed. The preceding all-track review workflow still applies to those sources.

## 4.1.58
Current official game-integration rules verified 2026-12-08: https://maou.audio/rule/ . Current page does not establish the previously asserted CC BY 4.0 license. Do not claim this license without proof. No audio changed or added. Pending tracks are hidden from the user interface, not falsely described as available. OpenTracks conditions: https://opentracks.com/help/articles/game_trpg/ . Only release lawfully obtained game-integrated audio after review. The existing package's official-file match is still unverified. Existing independently granted licenses are unaffected.
