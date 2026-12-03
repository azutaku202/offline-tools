OFFLINE Ver.1.6 / 更新用

【既存のGitHub Pages版を更新】
1. Macで更新用ZIPを展開。GitHub Desktopで offline-tools を開き、Show in Finder を押す。
2. 展開した中身（index.html, app.js, game.html, games.html, sw.js, tools.html, qr.js, README.txt）をリポジトリ直下へコピーし、既存ファイルは置換する。既存の音楽38個・アイコン・manifest.json は削除しない。
3. GitHub Desktopで Summary に OFFLINE v1.6 と入力し、Commit to main、Push origin。
4. 公開URL https://azutaku202.github.io/offline-tools/ をiPhoneで開く。公開版1.6と表示されない場合は再読み込み・アプリの再起動。
5. 「基本ファイル・ゲーム保存済み（48/48）」を確認し、機内モードかつWi-Fiオフで再起動して各機能を試す。
6. 既存のホーム画面アイコンを使用できる。公開URL・端末内の活動データ用キーは変更していない。ブラウザ保存領域を削除しないこと。

【新規導入】完全版ZIPを展開し、全ファイルをGitHub Desktopのリポジトリへコピー・コミット・送信。GitHub Pagesを main / (root) で有効化。iPhoneで公開URLを開き、共有メニューのホーム画面に追加。

【変更点】
・ホーム最上部の歩数詳細を専用画面へ移動。位置・高度、運動計測、移動・距離を整理。速度計・コンパスは独立。
・計測画面を開くと自動測定を試行。必要なiOS権限は利用者が許可。方位・加速度は許可が得られない場合に再接続ボタンを表示。画面離脱時に停止。移動記録は画面を閉じると保存・停止。
・QR生成（文字・URL）、画像の切り抜き・回転・縮小・形式変換、抽選ルーレット、動画GIF化・静止画抽出、対応動画の音声WAV抽出、オセロ、星核の反撃のスマホ操作ヘルプ。
・充電速度：残量と時刻から%/hを計算する手動記録。W数は測らない。
・ショートカット連携の試験入口：URL末尾 #steps=4321 または #battery=50 を開くと端末内に記録。歩数は当日合計として保存し、XMLの統計に加算しない。ショートカットからの自動取得・自動転送は未検証。URLを開く先のブラウザとホーム画面アプリで保存領域が異なる場合がある。
・音楽のオフラインRangeリクエスト処理と旧キャッシュの整理。48件の保存対象。

【制約と試験状況】
PWA単体ではヘルスケア・バッテリー残量の常時自動取得は不可。全国の標高・浸水想定データは未収録。防災避難誘導は無効のまま。公式CSV取り込み検索は従来どおり。GIFは最大10秒、音声出力は最大60秒（元動画の形式・サイズ・長さにも制限）。iOSの動画音声デコード対応は未確認。
全JavaScript構文検査、QR生成・読取、オセロの2人対戦60手、GIFとWAVの生成・デコード、保存対象48件の存在確認を実施。ブラウザ実行試験は環境のアクセス制限（ERR_BLOCKED_BY_ADMINISTRATOR）で開始できず。iPhone実機試験・オフライン再起動試験・全ゲーム回帰試験は未実施。公開中のGitHubには未反映。


1.8: UI design update; functions and stored data unchanged. Use all files from the update ZIP when upgrading from 1.5 or 1.6. Music files remain unchanged.

Ver.1.9: 速度比較、表示設定8項目、最高速度・測定サンプル平均。比較値は概算。設定は端末内に保存。iPhone実機未検証。


Ver.1.9 更新
更新用ZIPの中身を既存 offline-tools フォルダに上書きし、GitHub Desktopで Commit / Push。音楽ファイル・既存アイコンは削除しない。
設定: スマホマーク式コンパス、方位表記・目盛、速度単位・小数桁、ホーム検索・分類内並べ替え・非表示・お気に入り、アクセント・文字サイズ・カード間隔、操作音（初期OFF）、GPS省電力、画面消灯防止（対応時）、高度単位、任意の歩数目標。
注意: iPhone実機、実際のオフライン再起動、センサー精度は未検証。歩数・充電残量の完全自動同期、全国防災データ、安全な避難誘導は未実装。防災機能は通常の測定や操作音の設定から独立し、安全な避難先・経路を保証しない。


Ver.2.0: update check button, recovery update.html, version.json, reuse unchanged music caches. No localStorage deletion. iPhone standalone verification pending.
