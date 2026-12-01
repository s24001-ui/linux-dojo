// コマンドの登録表。新しいコマンドは、ファイルを作って、ここに1行足す（lib/supported.ts の一覧にも足す）。
// 並び順は「もしかして」候補の優先順に効くので、むやみに変えない。
import { pwd, cd, ls, cat, mkdir, touch, rm, cp, mv } from './files'
import { echo, find, head, tail, grep, wc } from './text'
import { chmod } from './chmod'
import { gitCommand } from './git'
import type { Env } from '../env'

export const commands: Record<string, (e: Env) => void> = {
  pwd,
  echo,
  find,
  head,
  tail,
  grep,
  wc,
  ls,
  cd,
  cat,
  mkdir,
  touch,
  rm,
  chmod,
  cp,
  mv,
  git: gitCommand,
}
