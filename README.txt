OFFLINE 3.5 — Full-surface desk

全画面を連続した木目の机に統一。防災も机の上で開く専用ノート（緊急連絡、現在地、避難場所・避難所、安否伝言・SOS、災害別行動、事前の備え）。コンパスは維持。通常のノート、タイマー、ストップウォッチ、電卓・単位変換、月間カレンダー、画像の切り抜き・回転を廃止。日数計算、画像サイズ変更・圧縮・形式変換は維持。旧記録は消去せず、バックアップに含め、旧ノートはテキスト出力可能。ゲーム本体・音源・通信方式は3.4から変更なし。
上書き前に既存の match-config.js に独自サーバーを設定している場合は保存・復元してください。無料シグナリングの利用には通信が必要です。

OFFLINE 3.4 対戦接続修正（Ver.3.3からの機能維持）

対戦サーバーが未設定の場合は、無料の共有シグナリングサービス PeerJS Cloud を利用したフレンド対戦に切り替わります。PeerJS 1.5.5を対戦開始時だけ固定バージョンのCDNから読み込みます。インターネット必須、ニックネーム必須、12文字の合言葉（4文字ごとに区切り）。両方とも3.4に更新し、同じゲームを選んでください。無料TURN中継は含まれていないので、回線によっては接続できません。外部サービスの稼働や実機接続は保証しません。ランダムマッチングは専用サーバー設定時のみ有効。設定済みHTTPSサーバーはmatch-config.jsに残してください。
出典 https://peerjs.com/server/cloud / https://peerjs.com/client/faq / https://github.com/orgs/peers/discussions/1172

OFFLINE 3.3 / STAR CORE 1.0.3 - Everyday desk edition

更新：Ver.3.2からは差分版を上書きしてください。Ver.3.1以前からは全素材同梱版で旧音源も必ず置換してください。設定済みの対戦サーバー match-config.js は維持。
新規導入：全ファイル版を公開フォルダに置くだけ。iPhoneの最初の通信で保存。設定・保存記録は消さないでください。

通常の机：タイトル曲は新規作曲のピアノ曲。初期値は消音。右上の音楽ON/OFFで再生を有効化、設定の操作音量で調整。防災では無音。小さな主人公は装飾のみ。
歩数・充電速度：通常画面から除外。過去記録は意図的に消去していません。
防災：119/110/171は端末の発信画面を開きます。試験発信しないこと。公式避難場所検索は測位後、災害種別選択、国土地理院の利用上の注意への同意、通信が必要。保存済み一覧はオフラインで閲覧可。全国データ内蔵ではありません。指定・開設・経路の安全は保証しません。出典 https://www.gsi.go.jp/bousaichiri/hinanbasho.html / https://maps.gsi.go.jp/help/use.html / https://www.fdma.go.jp/mission/enrichment/kyukyumusen_kinkyutuhou/119.html / https://www.jma.go.jp/jma/kishou/know/jishin/joho/tsunamiinfo.html

ゲーム：強化の新規供給を4分の1、ジャンプ競技2種除外。通常の非レース競技は9エリア、レースのみ直線コース。サバイバルは累計生存時間。ギガンソードテス連合軍は共有残機20、他の競技は復活あり。ギガンソードテス：タップ長距離ビーム、長押し誘導ミサイル、回避で操舵可能な突進。ミサイルは攻撃で破壊可能。撃破ムービーはホスト/ゲストのスナップショットに含む。
通信対戦には公開済みHTTPS仲介サーバーが必要。GitHub Pages単独では稼働しません。新旧ゲームの通信互換性は保証されません。
All 39 music assets and both internal SFX banks, 17 external SFX and 2 desk SFX were newly synthesized. Original file names intentionally preserved for full replacement. See ASSET-PROVENANCE.txt.

ホーム：同じ大きさの8枚のカード、色＋文字＋図形、表示・操作の設定（文字、コントラスト、演出）、常時アクセスできるヘッダーの防災ボタン。
ギガンソードテス：予備動作・反動・ミサイル排気・突進軌跡・足元と接触の衝撃演出、専用合成SE8種を2音色で追加。既存の攻撃判定とダメージは変更なし。
公開済みの旧バージョンやGit履歴に収録された旧素材は自動で消えません。旧音源の公開停止も必要なら別途対応してください。権利上の完全な安全性を保証するものではありません。

3.3 追加事項
- ノート・チェックリスト、期限基準タイマー、ストップウォッチ、日付計算、電卓・単位・割引/割り勘、文字数・整形、移動履歴図/CSV、保存診断、バックアップ・復元。
- 机に日付・最近使った機能・お気に入り、4種類の机の外観。既存の8分類、起動演出、スキップ、コントラストを維持。
- 防災を直接開き、災害別8種・避難所2種の一覧を地域別保存（最大24一覧）、10種類の一括取得・中止、安否伝言、家族の計画、備蓄量と持出品管理。最新・開設・経路・安全は判定しません。国土地理院のデータは初回通信と同意が必要で、全国データ内蔵ではありません。
- 伝説武器名をドラグーンソード・ハイドラソード・レオソード・ハイドラグーンソード・ギガンソードテスに復元。ゲームの動作とオリジナル音源は変更なし。
- バックアップはこの版の形式に対応。暗号化なし。旧版の記録データは削除しません。タイマーのバックグラウンド通知は保証しません。
- 公式資料： https://maps.gsi.go.jp/help/use.html / https://www.gsi.go.jp/bousaichiri/hinanbasho-menseki.html / https://www.bousai.go.jp/kyoiku/hokenkyousai/check.html / https://www.bousai.go.jp/oukyu/hinanjouhou/r3_hinanjouhou_guideline/ / https://www.ntt-east.co.jp/saigai/voice171s/rec.html / https://www.ntt-east.co.jp/saigai/voice171s/pla.html / https://www.fdma.go.jp/mission/enrichment/kyukyumusen_kinkyutuhou/119.html
- 検証：Chromium模擬環境54項目、ゲーム回帰22項目、Node模擬キャッシュ89項目の保存・音源ハッシュ・旧キャッシュ削除・範囲再生。実機・公開回線・実際の国土地理院通信・VoiceOver全画面・実際のオフライン再起動は未検証。
