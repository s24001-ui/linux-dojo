// 権限を変える：chmod
import type { Env } from '../env'
import { MODES_FILE, exists, withModes, getMode } from '../fs'

// chmod の権限の指定を、新しい権限（0〜0o777）にする。数字（755）と記号（u+x / a-w / go=r / +x / u=rw,go=r）に対応。書き方が違えば null
function parseMode(spec: string, cur: number): number | null {
  if (/^[0-7]{1,4}$/.test(spec)) return parseInt(spec.slice(-3), 8)
  let mode = cur
  for (const clause of spec.split(',')) {
    const m = clause.match(/^([ugoa]*)([-+=])([rwx]*)$/)
    if (!m) return null
    const [, who, op, perm] = m
    const p = (perm.includes('r') ? 4 : 0) | (perm.includes('w') ? 2 : 0) | (perm.includes('x') ? 1 : 0)
    const shifts = who === '' || who.includes('a') ? [6, 3, 0] : [...new Set(who)].map((w) => ({ u: 6, g: 3, o: 0 })[w as 'u' | 'g' | 'o'])
    const umask = who === '' ? 0o022 : 0 // 誰も指定しないときは、umask 022 の分（グループ・その他の書き込み）は変えない
    let bits = 0
    let area = 0
    for (const sh of shifts) {
      bits |= p << sh
      area |= 7 << sh
    }
    bits &= ~umask
    area &= ~umask
    mode = op === '+' ? mode | bits : op === '-' ? mode & ~bits : (mode & ~area) | bits
  }
  return mode & 0o777
}

export function chmod(e: Env) {
  // -R（フォルダの中も）だけがオプション。-w や -x は「権限の指定」として扱う（本物と同じ）
  let recursive = false
  const words: string[] = []
  for (const a of e.rest) {
    if (a === '-R' || a === '--recursive') recursive = true
    else if (!/^-[cfv]+$/.test(a)) words.push(a)
  }
  const [spec, ...targets] = words
  if (!spec) return e.err('chmod: missing operand')
  if (!targets.length) return e.err(`chmod: missing operand after ‘${spec}’`)
  if (parseMode(spec, 0o644) === null) return e.err(`chmod: invalid mode: ‘${spec}’`)
  for (const a of targets) {
    const t = e.R(a)
    if (!exists(e.fs, t)) {
      e.err(`chmod: cannot access '${a}': No such file or directory`)
      continue
    }
    const paths = recursive ? Object.keys(e.fs).filter((k) => k !== MODES_FILE && (k === t || k.startsWith(t + '/'))) : [t]
    const before = e.fs
    e.fs = withModes(before, (m) => {
      for (const p of paths) m[p] = (parseMode(spec, getMode(before, p)) ?? 0).toString(8).padStart(3, '0')
    })
  }
}
