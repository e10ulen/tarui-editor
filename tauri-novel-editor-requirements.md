# Tauri + Rust 小説執筆エディター 開発要件定義（完全版・2026年基準）

## プロジェクト概要
- 目的：日本語小説執筆に特化した軽量エディター
- 元記事参考：https://zenn.dev/antapp/articles/88cfa4b0ea3fc1 （Electron版の機能をRust+Tauriで再現・改良）
- アーキテクチャ：Tauri v2（Rustバックエンド + Webフロントエンド）
- フロントエンド：React + Vite（TypeScript推奨）
- エディタ：Monaco Editor（VS Code互換）または CodeMirror 6
- プレビュー：CSSによる自然な縦書き（writing-mode: vertical-rl）
- 目標：ネイティブ並みの軽快さ + 日本語縦書きの美しさ

## 必須機能一覧

### 1. プロジェクト管理
- フォルダ選択ダイアログでプロジェクトを開く（tauri::api::dialog）
- プロジェクト構造（推奨）
  - Content/　…… 本文（章フォルダ、.mdファイル）
  - Setting/　…… 資料（キャラ設定、世界観など）
  - assets/　…… 画像一括格納（サブフォルダ可：assets/人物/主人公.jpg など）
- 左サイドバーにファイルツリー表示（再帰的、フォルダ展開可能）
- .mdファイルクリックでエディタに開く
- 画像ファイルクリックで簡易プレビュー（右下ポップアップ or 別ペイン）

### 2. Markdownエディタ
- Monaco Editor（またはCodeMirror）使用
- リアルタイム変更検知 → 自動保存（debounce 500ms程度）
- 行番号表示、シンタックスハイライト（Markdownモード）
- フォーカス中は自動的にプレビューを更新

### 3. 縦書きリアルタイムプレビュー
- 右ペインレイアウト（左右分割、ドラッグでリサイズ可）
- CSSで完全縦書き
  - writing-mode: vertical-rl;
  - text-orientation: mixed;
  - direction: rtl;（右から左へ進行）
  - line-height, letter-spacing, padding で和風調整
- MarkdownをHTMLに変換して表示（pulldown-cmark使用）
- 画像埋め込み対応：![alt](assets/xxx/yyyy.jpg) → tauri://localhost/assets/... で解決
- カーソル追従（エディタのカーソル行に対応するプレビュー位置へ自動スクロール）
- 縦書き/横書き切り替えトグル（設定保存）

### 4. 設定システム（JSONプラグイン）
- 2段階読み込み
  1. default.json（アプリ同梱 or 実行ファイル隣接）
  2. user.json（プロジェクトルート）→ 存在したら上書き/補完
- 主な設定項目（最低限）
  ```json
  {
    "fontFamily": "Yu Gothic, Meiryo, 'Noto Serif JP', serif",
    "fontSize": 18,
    "lineHeight": 1.8,
    "letterSpacing": "0.05em",
    "previewVertical": true,
    "cursorFollow": true,
    "backgroundColor": "#fdfaf0",
    "textColor": "#2d2d2d",
    "margin": "2rem"
  }
  ```

- 設定変更は即時反映（フロントでCSS変数更新 or 再レンダリング）

5. 画像サポート

- 読み込み可能形式（image crate基準）
- JPEG, PNG, GIF, BMP, TIFF, WebP
- HEIF/HEIC（heif-rs または image-heif 対応推奨）

- assetsフォルダ内を再帰探索（walkdir）
- Markdown内の相対パスをtauriのassetプロトコルで解決
- ツリーから画像クリック → モーダル or サイドプレビューで拡大表示

6. 追加機能（優先度中〜高）

- TODO/コメント抽出ツリー（// TODO や  をパース）
- 全文検索（プロジェクト内.mdを対象）
- 簡易マインドマップ（章・セクションのツリー表示）

技術スタック詳細
- Rust側（src-tauri）
- tauri v2
- pulldown-cmark
- serde, serde_json
- walkdir
- image (HEIF対応のため拡張推奨)
- notify（ファイル変更監視・任意）

コマンド一覧（#[tauri::command]）

- open_project() → フォルダ選択 & パス保存
- get_project_files() → ツリー構造JSON返却
- read_file(path: String) → ファイル内容返却
- write_file(path: String, content: String) → 保存
- render_markdown(content: String, project_dir: String) → HTML文字列返却（画像パス解決済み）
- load_config(project_dir: Option<String>) → Configオブジェクト
- list_assets(project_dir: String) → 画像パス一覧

フロントエンド

- React + Vite + TypeScript
- 状態管理：zustand または context + useReducer
- CSS：Tailwind CSS 推奨（または vanilla CSS + CSS変数）
- エディタ：@monaco-editor/react
- レイアウト：左右分割（react-split-pane または CSS grid）

コーディング・コミット規約

Rust
変数・関数：snake_case
構造体・Enum：CamelCase
コメント：日本語（各関数・主要変数にdocコメント）

TypeScript
camelCase / PascalCase 標準

コミットメッセージ：日本語
例：「プロジェクト選択とファイルツリー表示を実装」
「縦書きプレビューにカーソル追従機能を追加」
「設定JSON読み込みとマージロジックを完成」


優先実装順（推奨）

Tauriプロジェクト初期化 & 基本ウィンドウ
プロジェクトフォルダ選択 & ファイルツリー
Markdownエディタ（Monaco） + テキスト読み書き
Markdown → HTML変換 & 縦書きプレビュー（CSS）
カーソル位置追従
default.json / user.json 読み込み & 設定反映
assets画像対応 & Markdown内画像表示
UI微調整（テーマ、フォント選択など）

注意点

Tauriのassetプロトコル（tauri://localhost/...）でローカルファイルを安全に配信
セキュリティ：dev時とprod時でassetパスが変わるので注意
日本語フォント：システムフォント優先（Yu Gothic, Meiryo, Noto Serif JP）
縦書き時の英数字・記号は text-orientation: mixed; で自然に

このドキュメントを厳密に守って実装してください。
不明点は都度確認しつつ、可能な限り単独で進めてください。
完成後はビルド方法（tauri build）と配布用default.jsonの同梱も忘れずに。