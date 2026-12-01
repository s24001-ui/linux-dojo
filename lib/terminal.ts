import { invalidOption } from './supported'
import { can, childrenOf, exists, isDir, linesOf, resolve, type Line, type TermState } from './term/fs'
import { EXPLAIN, distance } from './term/text'
import type { Env } from './term/env'
import { commands } from './term/commands'
import { GIT_SUBS, gitSnapshot } from './term/commands/git'

// 疑似ターミナルの入り口（入力の解析・実行・Tab補完）。ブラウザ内のメモリだけで動き、DBには何も保存しない。
// 中身は lib/term/ に分けてある：fs.ts（ファイルシステム）/ text.ts（エラーの日本語解説）/ env.ts / commands/（コマンドごと）
// 他のファイルは今までどおり、ここ（'@/lib/terminal'）から読み込めばよい。
export { HOME, makeFs, exists, isDir, isFile, resolve, getMode, shortPath, diffFs } from './term/fs'
export type { Fs, TermState, Line, Tone } from './term/fs'
export { gitSnapshot } from './term/commands/git'
export type { GitSnapshot } from './term/commands/git'

// コマンドの綴り間違い候補を探す（編集距離が2以内で、いちばん近いもの）
export function suggest(cmd: string): string | null {
  let best: [string, number] | null = null
  for (const name of [...Object.keys(commands), 'clear']) {
    const dist = distance(cmd, name)
    if (dist <= 2 && (!best || dist < best[1])) best = [name, dist]
  }
  return best ? best[0] : null
}

/* ---------- 入力の解析と実行 ---------- */

// 空白で区切り、引用符（"" または ''）の中は1つの引数にする
/* ---------- Tab 補完 ---------- */

const commonPrefix = (xs: string[]) =>
  xs.reduce((a, b) => {
    let i = 0
    while (i < a.length && i < b.length && a[i] === b[i]) i++
    return a.slice(0, i)
  })

// 入力の最後の単語を補完する。候補が1つなら確定、複数なら共通部分まで伸ばす
export function complete(state: TermState, input: string): { value: string; candidates: string[] } {
  const none = { value: input, candidates: [] as string[] }
  const i = input.search(/\S*$/)
  const head = input.slice(0, i) // 最後の単語より前（末尾のスペース込み）
  const word = input.slice(i) // 補完する単語
  if (/["']/.test(word)) return none // 引用符つきは補完しない

  // 最後の | より後ろだけを見る（cat a | gr → コマンド名の位置）
  const seg = head.slice(head.lastIndexOf('|') + 1).trim()
  const words = seg === '' ? [] : seg.split(/\s+/) // 補完する単語より前の単語
  const isCommand = words.length === 0 && !/^(\.{0,2}\/|~\/)/.test(word) // ./run.sh のようにパスで始めるときは、コマンド名ではなくファイル名の補完

  let base: string // 補完結果の先頭に残す部分
  let names: string[] // 候補（フォルダは末尾に / 付き）
  let prefix: string // 前方一致させる文字

  // git のあとの単語（サブコマンド・ブランチ名・リモート名）
  const gitNames = (): string[] | null => {
    if (words[0] !== 'git' || word.startsWith('-')) return null
    if (words.length === 1) return GIT_SUBS
    const snap = gitSnapshot(state.fs, state.cwd)
    const sub = words[1]
    if (['switch', 'checkout', 'merge'].includes(sub) && words.length === 2) return snap?.branches ?? []
    if (sub === 'remote' && words.length === 2) return ['add']
    if (['push', 'pull'].includes(sub)) {
      if (words.length === 2) return snap?.remotes ?? []
      if (words.length === 3) return snap?.branches ?? []
    }
    return null // それ以外（git add のファイル名など）は、通常のパス補完
  }
  const gitList = isCommand ? null : gitNames()

  if (isCommand) {
    base = head
    prefix = word
    names = [...Object.keys(commands), 'clear'].filter((n) => n.startsWith(prefix)).sort()
  } else if (gitList) {
    base = head
    prefix = word
    names = gitList.filter((n) => n.startsWith(prefix))
  } else {
    const slash = word.lastIndexOf('/')
    const dirPart = slash >= 0 ? word.slice(0, slash + 1) : ''
    prefix = word.slice(slash + 1)
    base = head + dirPart
    const dir = resolve(state.cwd, dirPart || '.')
    if (!isDir(state.fs, dir) || dir.includes('/.sim-remotes')) return none
    names = childrenOf(state.fs, dir)
      .filter((n) => !/[\s"']/.test(n)) // スペースや引用符を含む名前は補完しない
      .filter((n) => n !== '.sim-remotes') // 疑似リモートの保存データは見せない
      .filter((n) => !n.startsWith('.') || prefix.startsWith('.')) // 隠しファイルは . を打ったときだけ
      .filter((n) => n.startsWith(prefix))
      .map((n) => (isDir(state.fs, `${dir === '/' ? '' : dir}/${n}`) ? n + '/' : n))
  }

  if (!names.length) return none
  if (names.length === 1) {
    const n = names[0]
    return { value: base + n + (n.endsWith('/') ? '' : ' '), candidates: names }
  }
  return { value: base + commonPrefix(names), candidates: names }
}

export function tokenize(input: string): string[] {
  return [...input.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3])
}

export type Result = { state: TermState; out: Line[]; clear?: boolean; error?: boolean }

// ./run.sh のようにパスで指定したファイルを実行する。実行権限（x）が必要。中の各行を、順にコマンドとして実行する
const SCRIPT_DEPTH_MAX = 5
function runScript(state: TermState, cmd: string, depth: number): Result {
  const bad = (text: string): Result => {
    const why = EXPLAIN.find(([re]) => re.test(text))
    return { state, out: [{ kind: 'err', text }, ...(why ? [{ kind: 'note' as const, text: `💡 ${why[1]}` }] : [])], error: true }
  }
  const t = resolve(state.cwd, cmd)
  if (!exists(state.fs, t)) return bad(`bash: ${cmd}: No such file or directory`)
  if (isDir(state.fs, t)) return bad(`bash: ${cmd}: Is a directory`)
  if (!can(state.fs, t, 1) || !can(state.fs, t, 4)) return bad(`bash: ${cmd}: Permission denied`)
  if (depth >= SCRIPT_DEPTH_MAX) return bad(`bash: ${cmd}: too many nested scripts`)
  const out: Line[] = []
  let error = false
  let cur: TermState = state
  for (const raw of linesOf(state.fs[t] as string)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue // 空行と、コメント（#!/bin/bash も）は飛ばす
    const r = exec(cur, line, depth + 1)
    cur = r.state
    out.push(...r.out)
    if (r.error) error = true
  }
  return { state: { fs: cur.fs, cwd: state.cwd }, out, error } // 本物と同じく、cd はスクリプトの外には残らない
}

function execSingle(state: TermState, tokens: string[], stdin?: string[], piped = false, depth = 0): Result {
  const out: Line[] = []
  let error = false
  const [cmd, ...rest] = tokens
  if (!cmd) return { state, out }
  if (cmd === 'clear') return { state, out, clear: true }
  if (/^(\.{1,2}\/|\/|~\/)/.test(cmd)) return runScript(state, cmd, depth)

  const env: Env = {
    fs: state.fs,
    cwd: state.cwd,
    rest,
    stdin,
    piped,
    args: rest.filter((a) => !/^-[A-Za-z]+$/.test(a)),
    flags: rest.filter((a) => /^-[A-Za-z]+$/.test(a)).map((a) => a.slice(1)).join(''),
    R: (p) => resolve(state.cwd, p),
    say: (text, tone) => out.push(tone ? { kind: 'out', text, tone } : { kind: 'out', text }),
    err(text) {
      error = true
      out.push({ kind: 'err', text })
      const why = EXPLAIN.find(([re]) => re.test(text))
      if (why) out.push({ kind: 'note', text: `💡 ${why[1]}` })
    },
  }

  const run = Object.hasOwn(commands, cmd) ? commands[cmd] : null
  if (run) {
    // supported.ts の一覧にないオプションは、黙って無視せずエラーにする
    const bad = invalidOption(cmd, rest)
    if (bad) {
      env.err(bad.message)
      out.push({ kind: 'note', text: `💡 ${bad.hint}` })
    } else run(env)
  } else {
    env.err(`bash: ${cmd}: command not found`)
    const s = suggest(cmd)
    if (s) out.push({ kind: 'note', text: `💡 もしかして：${s}` })
  }
  return { state: { fs: env.fs, cwd: env.cwd }, out, error }
}

export function exec(state: TermState, input: string, depth = 0): Result {
  const tokens = tokenize(input)
  const pipeAt = tokens.indexOf('|')
  if (pipeAt < 0) return execSingle(state, tokens, undefined, false, depth)

  let current = execSingle(state, tokens.slice(0, pipeAt), undefined, true, depth)
  let inputLines = current.out.filter((line) => line.kind === 'out').map((line) => line.text)
  let next = pipeAt + 1
  while (next < tokens.length) {
    const nextPipe = tokens.indexOf('|', next)
    const end = nextPipe < 0 ? tokens.length : nextPipe
    const result = execSingle(current.state, tokens.slice(next, end), inputLines, true, depth)
    current = {
      state: result.state,
      out: [...current.out.filter((line) => line.kind !== 'out'), ...result.out],
      error: current.error || result.error,
    }
    inputLines = result.out.filter((line) => line.kind === 'out').map((line) => line.text)
    if (nextPipe < 0) break
    next = nextPipe + 1
  }
  return current
}