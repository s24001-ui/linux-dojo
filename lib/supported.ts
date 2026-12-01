// 疑似ターミナルで「使えるコマンドとオプション」の一覧。ここだけが正（唯一の一覧）。
//  - terminal.ts は、ここに無いオプションが入力されたらエラーにする
//  - 先生ページ（問題作成）は、ここを見て「使えるもの」を表示・検証する
// コマンドやオプションを増やすときは、terminal.ts に実装を足して、この表にも1行足す。

export type CommandSpec = {
  summary: string // 先生ページに出す一言説明
  flags: string[] // 「-al」のようにまとめて書ける短いオプション（a, l など）
  words?: string[] // 単独で書くオプション（-name, -n など。値を取るものもここ）
  long?: string[] // --recursive のような長いオプション
  numeric?: boolean // tail -5 のような「-数字」を使える
  check?: boolean // false のときは、汎用のオプション判定をしない（コマンド側で判定するもの）
}

export const SUPPORTED: Record<string, CommandSpec> = {
  pwd: { summary: '現在地を表示', flags: [] },
  cd: { summary: 'フォルダを移動', flags: [] },
  ls: { summary: 'ファイル一覧', flags: ['a', 'l'] },
  cat: { summary: 'ファイルの中身を表示', flags: [] },
  echo: { summary: '文字を表示（> と >> でファイルへ書き込み）', flags: [], check: false }, // 引数が文章なので、「-」で始まる語を判定しない
  mkdir: { summary: 'フォルダを作る', flags: ['p'] },
  touch: { summary: '空のファイルを作る', flags: [] },
  rm: { summary: '削除', flags: ['r', 'f'] },
  cp: { summary: 'コピー', flags: ['r'] },
  mv: { summary: '移動・名前変更', flags: [] },
  chmod: { summary: '権限を変える', flags: ['R'], long: ['--recursive'], check: false }, // -w や -x は「権限の指定」なので、chmod 自身が判定する
  head: { summary: '先頭の行を表示', flags: [], words: ['-n'] },
  tail: { summary: '末尾の行を表示', flags: [], words: ['-n'], numeric: true },
  grep: { summary: '行を検索', flags: ['n'] },
  wc: { summary: '行数を数える', flags: ['l'] },
  find: { summary: 'ファイルを探す（-name "*.txt" のみ）', flags: [], words: ['-name'] },
  git: { summary: 'Git（サブコマンドごとに terminal.ts が判定）', flags: [], check: false },
}

// 使えるオプションを「-a, -l」のような文字列にする（エラーの補足・先生ページ用）
export function optionList(cmd: string): string[] {
  const s = SUPPORTED[cmd]
  if (!s) return []
  return [...s.flags.map((f) => `-${f}`), ...(s.words ?? []), ...(s.long ?? []), ...(s.numeric ? ['-数字'] : [])]
}

// 入力された引数にこのアプリで使えないオプションがあれば、エラー文と補足を返す（なければ null）
export function invalidOption(cmd: string, args: string[]): { message: string; hint: string } | null {
  const s = SUPPORTED[cmd]
  if (!s || s.check === false) return null
  const fail = (message: string) => {
    const list = optionList(cmd)
    const hint = list.length
      ? `この練習用ターミナルの ${cmd} で使えるオプションは ${list.join(', ')} です。`
      : `この練習用ターミナルの ${cmd} には、使えるオプションがありません。`
    return { message, hint }
  }
  for (const a of args) {
    if (a === '>' || a === '>>' || a === '--') break // リダイレクトより後ろは見ない
    if (/^--[A-Za-z][\w-]*$/.test(a)) {
      if (!(s.long ?? []).includes(a)) return fail(`${cmd}: unrecognized option '${a}'`)
    } else if ((s.words ?? []).includes(a)) {
      continue
    } else if (s.numeric && /^-\d+$/.test(a)) {
      continue
    } else if (/^-[A-Za-z]+$/.test(a)) {
      for (const ch of a.slice(1)) if (!s.flags.includes(ch)) return fail(`${cmd}: invalid option -- '${ch}'`)
    }
  }
  return null
}