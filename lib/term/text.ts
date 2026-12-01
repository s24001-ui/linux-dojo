// エラーの日本語解説（EXPLAIN）と、綴りの近さ（distance）。

/* ---------- F-08 エラー表示 ---------- */

// 英文エラーの下に出す、日本語の原因と対処
export const EXPLAIN: [RegExp, string][] = [
  [/No such file or directory/, '指定した名前のファイルやフォルダがありません。ls で名前を確認しましょう（綴りや、いる場所も確認）。'],
  [/Not a directory/, 'フォルダではなくファイルを指定しています。フォルダを指定してください。'],
  [/Is a directory/, 'フォルダにはそのまま使えない操作です。フォルダを対象にするときは、rm -r のようにオプションが必要なコマンドもあります。'],
  [/File exists/, '同じ名前がすでにあります。別の名前にするか、ls で確認しましょう。'],
  [/-r not specified/, 'フォルダをコピーするときは、cp -r を使います。'],
  [/missing (file )?operand|missing destination/, 'コマンドに必要な引数（対象の名前など）が足りません。'],
  [/command not found/, 'そのコマンドは存在しません。綴りを確認しましょう。'],
  [/not a git repository/, 'ここは git のリポジトリではありません。git init でリポジトリを作るか、リポジトリのあるフォルダへ cd で移動しましょう。'],
  [/pathspec .* did not match/, '指定した名前のファイルがありません。ls で名前を確認しましょう。'],
  [/Nothing specified, nothing added|Maybe you wanted to say/, '追加するファイル名を指定してください。すべて追加するなら git add . です。'],
  [/nothing (added )?to commit|no changes added to commit/, 'コミットできる変更がありません。ファイルを作ったり編集したあと、git add でコミットに入れるファイルを選びましょう。'],
  [/Aborting commit|requires a value/, 'コミットにはメッセージが必要です。git commit -m "メッセージ" のように書きます。'],
  [/is not a git command/, 'git のあとのコマンド名を確認しましょう（init / status / add / commit / log / diff）。'],
  [/does not have any commits yet/, 'まだコミットがありません。git add のあと git commit で、最初の記録を作りましょう。'],
  [/invalid reference/, 'そのブランチは存在しません。git branch でブランチの一覧を見て、綴りを確認しましょう。'],
  [/local changes would be overwritten/, '記録していない変更があるため、切り替えられません。先に git add と git commit で記録しましょう。'],
  [/does not appear to be a git repository/, '送り先（リモート）が登録されていません。git remote add でリモートを登録しましょう。'],
  [/destination path .* already exists/, '同じ名前のフォルダがすでにあります。別の名前を指定するか、いまあるフォルダを使いましょう。'],
  [/Permission denied/, '権限がないため実行できません。ls -l で権限（rwx）を確認しましょう。r=読む・w=書く・x=実行で、chmod で変えられます。'],
  [/invalid mode/, '権限の指定が正しくありません。数字なら 755 や 644、記号なら u+x や a-w のように書きます。'],
  [/not supported in this practice terminal/, 'この練習用ターミナルでは、まだ使えないコマンドです。'],
]

// コマンドの綴り間違い候補を探す（編集距離が2以内で、いちばん近いもの）
export function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}
