# JAWS Script

## English

This extension provides JAWS Script completion, parameter hints, hover documentation, comments and folding for `.jss` and `.jsh` files. It reads installed definitions and matching `.jsd` documentation for workspace and included functions; unsaved workspace edits are used. In Copilot Chat, it also contributes JAWS Script style guidance when working with JAWS Script files; this guidance does not enforce compliance.

It also provides JAWS Script syntax highlighting, block indentation, and snippets for scripts, functions, conditionals, loops, variables and includes.

To read a function's documentation with the keyboard, place the cursor on its name and run **Show Hover** (`Ctrl+K`, then `Ctrl+I`). Open **Output: JAWS Script** to see lookup errors and legacy encoding information.

Press `Ctrl+Shift+O` to list and navigate to scripts and functions in the current file, including unsaved edits. The JAWS Script picker labels each name `Script` or `Function` without an extra symbol-kind announcement.

Compilation is currently disabled because SCompile's output locations have not been verified. The Compile command does not save files or run the compiler.

`jawsScript.legacyEncoding` selects the fallback for files that are not UTF-8 or UTF-16. The default uses Windows-1252 or Shift JIS according to the JAWS language setting; choose a different fallback in settings if needed.

Windows and an installed JAWS version are required for installed definitions. JAWS files are read locally and are not included in this extension. JAWS accessibility testing is still needed.

For development, install Node.js and pnpm, run `pnpm install --frozen-lockfile`, then `pnpm test`.

## 日本語

VS Code で JAWS のスクリプト(`.jss`、`.jsh`)を書くための拡張機能です。

## 機能

- **補完**: キーワード、現在のファイルとワークスペースの宣言、`Include` したファイルの宣言、JAWS 組み込み関数
- **ファイル名の補完**: `Include` / `Use` / `Import` の引用符の中
- **引数のヒント**: 関数名の後ろの `(` や `,` を入力したとき
- **ホバー**: 関数の引数と利用可能な説明を表示します
- **編集支援**: 構文ハイライト、ブロックのインデント、スクリプト・関数・条件・ループ・変数・Include のスニペット
- **Copilot Chat 向けのスタイルガイド**: JAWS Script ファイルで作業するとき、JAWS スクリプトの命名・書式・保守性に関するガイドを提供します(遵守を強制するものではありません)
- **ファイル内の移動**: `Ctrl+Shift+O` でスクリプトと関数の一覧を表示し、名前に `Script` または `Function` を付けます
- **コンパイル**: 出力先を確認するまで無効です。ファイルの保存やコンパイラの実行は行いません

組み込み関数は、インストールされている JAWS の `builtin.jsd` から読み込みます。JAWS のファイルはこの拡張機能に含まれていません。

## 設定

| 設定 | 説明 |
| --- | --- |
| `jawsScript.jawsVersion` | 使う JAWS のバージョン(例: `2026`)。空のときは最新 |
| `jawsScript.language` | JAWS の言語フォルダー(例: `jpn`、`enu`)。空のときは VS Code の表示言語に合わせます |
| `jawsScript.includePaths` | `Include` したファイルを探す追加のフォルダー |
| `jawsScript.compilerPath` | `scompile.exe` のパス。コンパイルが無効な間は使用されません |
| `jawsScript.legacyEncoding` | UTF-8 / UTF-16 以外のファイルを読む際の文字コード |

## 必要なもの

- VS Code 1.140 以降
- Windows と JAWS (組み込み関数・標準ヘッダーの補完に必要です)

## ライセンス

[BSD 3-Clause License](LICENSE)
