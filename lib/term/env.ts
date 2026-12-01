// コマンドに渡される「実行環境」。コマンドは、これを受け取って say / err で出力する。
import type { Fs, Tone } from './fs'

export type Env = {
  fs: Fs
  cwd: string
  args: string[] // オプション以外の引数
  flags: string // 「-al」→「al」
  rest: string[] // 引数すべて（echo 用）
  stdin?: string[]
  piped?: boolean
  R: (p: string) => string // cwd から絶対パスへ
  say: (t: string, tone?: Tone) => void // tone … 色（省略すると、ふつうの色）
  err: (t: string) => void
}