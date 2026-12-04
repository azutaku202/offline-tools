OFFLINE 3.9.1 全ファイル統合・完成版ZIP生成セット
対象：azutaku202/offline-tools
固定コミット：e42e6d2b954f130f60f8fe0ec88d20905bd7065a
2026-12-04 15:44:49 JST のコミット。取得時確認：113ファイル、32,714,042バイト。

【重要】この小さなZIP自体はアプリ本体ではありません。
GitHubにある全ファイルをMacで取得し、3.9・3.9.1を実際に適用した完全なZIPを生成するものです。
このZIPの中身をGitHubにアップロードしないでください。

【Macでの使い方】
1. このZIPを展開して、CREATE-FULL.command を開きます。
   開けない場合、ターミナルに bash と半角スペースを入力し、CREATE-FULL.command をドラッグしてReturn。
2. インターネット接続とPython 3が必要です。GitHubへのログインは不要です。
3. SUCCESS と表示された場合、デスクトップに生成された OFFLINE-3.9.1-FULL-日付時刻 フォルダが開きます。
   フォルダの中身：
   - OFFLINE-3.9.1-FULL.zip：統合済みのアプリ本体全ファイル
   - offline-tools：同じ内容の展開済みフォルダ
   - VERIFICATION.json：ファイル数・バージョン・SHA-256検証結果
4. GitHub Desktopで従来の offline-tools を選択し、Fetch/Pull origin を実行します。編集中の変更は事前に保存してください。
   Repository > Show in Finder で既存フォルダを開きます。
5. 生成された offline-tools の中身を既存リポジトリにコピーして上書きします。
   新しいフォルダを既存リポジトリ内に丸ごと入れないでください。
   既存の .git フォルダは削除・変更しません。生成側に .git は含めません。
6. GitHub Desktopで変更一覧を確認し、Commit to main > Push origin。
   latest.json と version.json が 3.9.1 に変わっていることを確認してください。
7. Pages反映後に、iPhoneのホーム画面からOFFLINEを開き、更新確認→更新する。
   iPhoneではモバイルデータ通信をOFFにしてWi-Fiを使うことを推奨します。

【保持されるもの】
元コミットの全113ファイル（ソース、STAR CORE、ゲーム、便利ツール、計測、防災、音楽・効果音、素材、更新用スクリプト、資料、テスト結果）を一つも削除せず保持します。
GitHub上にない全国地図データや過去に削除した音源、端末に保存された個人データ、Git履歴は生成対象外です。
地図帳の地図データは従来どおり別途取り込みが必要です。ライブ公共交通ナビなど元の3.9にない機能は新規追加しません。
音源の由来はリポジトリ内 ASSET-PROVENANCE.txt を参照してください。素材の権利を独立に検証したものではありません。

【検査】
固定コミットのGitHubツリーを取得し、元の113ファイルの名前・サイズ・Git blob SHA-1をすべて照合します。
3.9適用と3.9.1適用は既存の更新プログラムで実行します。適用後にファイルの欠落・追加や想定外の改変がないことを確認し、latest.json、version.json、全オフライン資産のSHA-256を検証します。
最終ZIPも再展開せず読み出して全ファイルのSHA-256とCRCを検査し、成功した場合のみ完成品を出力します。
この生成ツールは既存リポジトリの変更、Git commit/pushを行いません。
失敗時は既存のリポジトリを変更せず中止します。BUILD STOPPEDのエラーを確認してください。

【検証済み・未検証】
テスト用リポジトリで生成パイプライン、元ファイル保持、ZIP検証、実行権限の維持、欠落・改変検出、危険なZIPパス拒否、出力先上書き防止に合格しました。
この作成環境にはGitHubのアーカイブ本体へのネットワークアクセスがないため、実リポジトリ全体での生成、Mac・iPhone実機での動作、Pages公開反映は未検証です。テスト済みの生成手順で実ファイルを検証する設計です。

出典：
https://github.com/azutaku202/offline-tools/tree/e42e6d2b954f130f60f8fe0ec88d20905bd7065a
https://github.com/azutaku202/offline-tools/blob/main/README.txt
