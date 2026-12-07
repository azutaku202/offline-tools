# OFFLINE Personal PC Companion 1.4.0

各利用者の Windows / macOS で動画取得を実行する、OFFLINE の個人用補助サービスです。Node.js 22 以上で動作する設計です。npm パッケージの追加インストールは不要です。YouTube 等の配布元で取得が認められ、必要な権利者の許諾を得た動画だけを使用してください。許諾の有無はプログラムでは判定できません。公式の一時保存とは別機能であり、あらゆる URL の取得を保証するものではありません。ログイン・DRM・配信制限の回避は行いません。

## 1. 初期準備

GitHub リポジトリの ZIP をダウンロードして展開するか、Git で取得してください。PC の `offline-tools/pc-companion` フォルダで実行します。

Windows（PowerShell、未インストールのものだけ）:

```powershell
winget install --id OpenJS.NodeJS.LTS -e
winget install --id yt-dlp.yt-dlp -e
winget install --id Gyan.FFmpeg -e
winget install --id DenoLand.Deno -e
```

macOS（Homebrew を利用している場合）:

```sh
brew install node yt-dlp ffmpeg deno
```

公式配布の実行ファイルを使う方法でも構いません。インストール後にターミナルを開き直し、`node -v`、`yt-dlp --version`、`ffmpeg -version`、`ffprobe -version`、`deno --version` を確認してください。ツール本体はこのリポジトリに同梱していません。自動インストール・自動更新は行いません。

- Node.js: https://nodejs.org/
- yt-dlp: https://github.com/yt-dlp/yt-dlp/wiki/Installation
- FFmpeg: https://ffmpeg.org/download.html
- Deno: https://deno.com/

## 2. 起動

```sh
npm start
```

または `node server.cjs`。PC の画面に表示されたローカル操作 URL、接続キー、保存先を確認してください。初期状態の操作画面は PC 自身の `http://127.0.0.1:17844` にだけ開かれます。外部の利用者へ公開しないでください。キーを Slack、Discord、GitHub、共有フォルダに貼らないでください。

### 簡単接続・自動認証（推奨）

1. PCで `npm start` を実行すると既定ブラウザの操作画面が開き、起動時に発行された5分間・1回限りの認証チケットを使用して自動ログインします。PCの画面が開かなければターミナルの自動認証リンクを本人のPCで開いてください。
2. 初回だけPCの「iPhoneを登録」を押し、表示された接続コードをコピーします。iPhoneのOFFLINEの「PC接続」に貼り付け「登録して接続」を押します。
3. 認証後、iPhoneの「保存・同期」を押します。PCで取得中・取得済みの動画と、iPhone側で選択した保存対象をまとめて保存します。初期設定では、各動画のiPhone保存が成功した後にPCの管理下の一時ファイルを自動削除します。失敗・中止時は再試行できるよう保持します。PCのディスクは取得・結合のため一時的に使用します。PCにも残したい場合はiPhone側の接続設定で自動削除をオフにできます。
4. 次回以降はPCの操作画面が登録済みiPhoneの接続を待機します。iPhoneの動画ダウンロード画面で「近くのPCを確認」を押し、接続できるPCを一覧から選択します。登録済みPCは最大3台まで同時に接続し、保存・同期は選択したPCに対して実行します。失敗した依頼は取得元のPCに割り当てて保持し、別PCに切り替えた場合は勝手に再取得しません。必要に応じて依頼の詳細でPC割当を解除できます。

初回接続コードは5分間・1回限りの128ビット乱数です。登録後は別の端末認証用秘密情報をPCの本人専用保存領域とiPhoneのアプリ内ストレージに保存します。PCとiPhoneのどちらからも端末登録を解除できます（PC側で解除すると当該端末からの再接続を拒否）。iPhone側は最大3台のPCを登録・同時接続できます。各PCにつき登録するiPhoneは1台です。動画取得・同期の対象はiPhone側で選択したPCのみです。初回は各PCで登録が必要です。以降は「近くのPCを確認」で登録済みPCの認証済み直接通信を試し、接続可能なPCと接続不可のPCを一覧で確認します。ブラウザはWi-FiのSSIDやLAN内の未登録PCを列挙できないため、未登録端末の自動検出は行いません。Wi-Fiと明示的に判定できるブラウザでは画面を開いた際にも検索し、判定できないiPhone等ではボタンを押してください。起動・認証後のPC操作画面を開いたまま使用してください。認証された接続でPC名を取得し、端末設定で名前を変更できます。コードや端末認証情報を第三者へ渡さないでください。MacとiPhoneのユニバーサルクリップボードも使用できます。

簡単接続はPeerJS 1.5.5とPeerServer Cloud（0.peerjs.com）を使います。IPアドレスや接続情報が仲介サービスに伝わる場合があります。元の接続コード・PC認証キー・動画データは仲介サーバーに送信する設計ではありません。双方のDTLS証明書フィンガープリントを共有秘密情報によるHMACで認証し、STUN/TURNは設定しません。接続後に仲介通信を切断します。動画はWebRTCの直接通信で転送します。

### 詳細設定：仲介サービスを使わない接続

従来の接続コードと応答コードの往復による直接接続も残しています。PCの詳細設定で手動接続コードを作成し、iPhoneの詳細設定へ貼り付け、応答コードをPCに戻して確定します。

同じWi-Fiに接続し、iPhoneのモバイルデータ通信をオフにしてください。PC側の操作画面を開いたまま使用してください。証明書のインストールとルーターのポート開放は不要です。ブラウザやWi-Fiの機器間通信制限によって接続できない場合があります。iPhone実機での接続は別途確認が必要です。

自動認証の起動チケットは一度使用すると無効になり、ブラウザのセッション認証はPCサービス終了時に失効します。PC操作画面の認証はループバック接続のみ。手動認証も詳細設定に残しています。ブラウザを自動起動したくない場合は環境変数 `OFFLINE_PC_NO_BROWSER=1` を設定してください。botから呼び出す場合は必要に応じて `app.launchURL()` を使い、生成された認証リンクを本人のローカルブラウザで開いてください。公開ログやチャットには出力しないでください。

### ファイル連携（直接接続できない場合の代替手段）

- OFFLINE の「動画の事前保存・PC連携」で取得方法「自分のPCで取得」を選択し、許可された動画 URL を登録します。選択した依頼を書き出して PC に移します（自分のファイル共有、AirDrop 等）。PC 画面で依頼ファイルを読み込み、許可を確認して取得します。PC の操作画面へ直接 URL を入力しても構いません。
- 出力は起動時に表示される `exports` 内の処理 ID ごとのフォルダに保存されます。Mac では Finder の「フォルダへ移動」で開くか、AirDrop で iPhone へ転送できます。Windows / Mac 共に SMB の認証付き共有を使う場合は、`exports` フォルダだけを本人アカウントに読み取り許可します。ゲスト共有や全員への書き込み許可を使わないでください。
- iPhone のファイルアプリで「サーバへ接続」から `smb://PCのLAN内IP` を入力し、登録ユーザで接続できます。ファイルを端末にコピーし、OFFLINE の動画シアター「動画を追加」から選択します。
- ルーターのポート転送は不要です。SMB を使用する場合は OS 側で自宅のプライベートネットワークに限ったファイル共有の許可が必要です。ファイアウォールを無効化しないでください。

### 自動転送（オプション、信頼済み LAN HTTPS 環境がある場合）

PC の実際のプライベート IPv4 に対応し、iPhone が信頼しているサーバー証明書とその秘密鍵を利用してください。通常の HTTP を外部向けに開いたり、証明書の検証を無効にしたりする機能はありません。証明書がない場合は上記のWebRTC直接接続を使ってください。証明書を勝手に端末へインストールすることはありません。

PowerShell（実際の IP・証明書パスへ変更）:

```powershell
$env:OFFLINE_PC_LAN_HOST = "192.168.1.10"
$env:OFFLINE_PC_CERT = "C:\path\server-cert.pem"
$env:OFFLINE_PC_KEY = "C:\path\server-key.pem"
npm start
```

macOS:

```sh
OFFLINE_PC_LAN_HOST=192.168.1.10 OFFLINE_PC_CERT=/path/server-cert.pem OFFLINE_PC_KEY=/path/server-key.pem npm start
```

- PC の HTTPS 接続先（初期ポート 17845）と接続キーを OFFLINE に入力して接続テストを行います。同じ Wi-Fi に接続し、モバイルデータを切ってください。OS / ブラウザがローカルネットワークへの接続を求めた場合は、自分の PC との接続であることを確認します。
- 選択した PC 取得依頼を開始すると、PC 側で取得・動画形式の検証を行い、完了した動画を既存のシアター保存処理へストリーム転送します。PC の取得結果は iPhone 保存成功後に既定で自動削除します（設定で無効化可能）。iPhone の空き容量不足、ブラウザによる LAN 制限、非対応動画等では失敗する場合があります。画面を閉じると iPhone 側処理は中止しますが、PC 側に処理が残る場合は PC の操作画面で中止してください。
- 形式は MP4、WebM など端末の再生に適した配布元のストリームを選び、必要に応じて FFmpeg で再エンコードせず結合します。配布元に複数画質がある場合の選択は元の最高画質と一致するとは限りません。OFFLINE の保存時は既存の可逆圧縮を再利用します。
- HTTPS は指定されたプライベート IPv4 にのみバインドし、認証キーと許可されたオリジンを確認します。公開プロキシではありません。URL 取得エンジンには配布元による追加の通信があるため、キーは信頼できる本人の端末だけで使用してください。あらゆる不正 URL や DNS リバインディングからの隔離を保証するものではありません。

## 3. マジカルbot など Node.js プロジェクトへの組み込み

このフォルダは独立モジュールです。既存の bot に npm 依存関係を増やさず、次の形式で起動できます。起動失敗時も bot 本体は継続し、終了時は `close()` を呼ぶように統合してください。**既存の bot のローカルコードはこのリポジトリでは変更していません。**

```js
const { startCompanion } = require('./pc-companion/server.cjs');
let companion;
async function startVideoCompanion() {
  try {
    companion = await startCompanion();
    console.log('PC companion:', companion.localURL);
  } catch (e) {
    console.error('PC companion start failed:', e.message);
  }
}
async function stopVideoCompanion() {
  await companion?.close();
}
```

bot が利用するトークンは不要です。接続キーは保存先の private な `token` ファイルに保存され、bot のチャットや公開ログへ出さないでください。同じ保存先での二重起動をロックで防止します。異常終了で `worker.lock` が残った場合は、他のサービス・取得プロセスが完全に停止していることを確認してから、そのロックファイルだけを削除してください。

環境変数: `OFFLINE_PC_DIR`（既定はホームディレクトリの .offline-pc）、`OFFLINE_PC_PORT`、`OFFLINE_PC_LAN_HOST`、`OFFLINE_PC_LAN_PORT`、`OFFLINE_PC_CERT`、`OFFLINE_PC_KEY`、`OFFLINE_PC_TOKEN`（64桁の16進数）。共有フォルダは `exports` のみ。秘密鍵や内部ジョブデータを共有しないでください。

## 4. テスト

`npm test` は外部動画の取得を行わず、模擬取得エンジンを用いて実際の Node HTTP サービス、認証、永続化、転送データ、中止、再取得、削除、および PWA クライアントを検証します。iPhone 実機での LAN HTTPS 接続と外部配布元の実動画取得については別途実機検証が必要です。
