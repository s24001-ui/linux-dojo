// ファイルとフォルダの操作：pwd cd ls cat mkdir touch rm cp mv
import type { Env } from '../env'
import { HOME, exists, isDir, isFile, parentOf, baseOf, readModes, withModes, getMode, can, modeString, dropModes, childrenOf } from '../fs'

export const pwd = (e: Env) => e.say(e.cwd)

export function ls(e: Env) {
  const arg = e.args[0]
  const t = e.R(arg ?? '.')
  if (!exists(e.fs, t)) return e.err(`ls: cannot access '${arg}': No such file or directory`)
  const long = e.flags.includes('l')
  // ls -l の1行（権限は chmod で変えた値）。日付は固定
  const line = (name: string, full: string, dir: boolean) => {
    const size = dir ? 4096 : (e.fs[full] as string).length
    return `${modeString(getMode(e.fs, full), dir)} 1 student student ${String(size).padStart(4)} Nov  5 10:00 ${name}`
  }
  if (isFile(e.fs, t)) return e.say(long ? line(arg ?? baseOf(t), t, false) : baseOf(t))
  if (!can(e.fs, t, 4)) return e.err(`ls: cannot open directory '${arg ?? '.'}': Permission denied`)
  let names = childrenOf(e.fs, t)
  names = e.flags.includes('a') ? ['.', '..', ...names] : names.filter((n) => !n.startsWith('.'))
  if (long) {
    e.say(`total ${names.length * 4}`)
    for (const n of names) {
      const full = n === '.' ? t : n === '..' ? parentOf(t) : `${t === '/' ? '' : t}/${n}`
      e.say(line(n, full, isDir(e.fs, full)))
    }
  } else if (names.length) {
    if (e.piped) names.forEach((name) => e.say(name))
    else e.say(names.join('  '))
  }
}

export function cd(e: Env) {
  const arg = e.args[0]
  const t = arg ? e.R(arg) : HOME
  if (!exists(e.fs, t)) e.err(`bash: cd: ${arg}: No such file or directory`)
  else if (isFile(e.fs, t)) e.err(`bash: cd: ${arg}: Not a directory`)
  else if (!can(e.fs, t, 1)) e.err(`bash: cd: ${arg}: Permission denied`)
  else e.cwd = t
}

export function cat(e: Env) {
  if (!e.args.length) return e.err('cat: missing file operand')
  for (const a of e.args) {
    const t = e.R(a)
    if (!exists(e.fs, t)) e.err(`cat: ${a}: No such file or directory`)
    else if (isDir(e.fs, t)) e.err(`cat: ${a}: Is a directory`)
    else if (!can(e.fs, t, 4)) e.err(`cat: ${a}: Permission denied`)
    else (e.fs[t] as string).replace(/\n$/, '').split('\n').forEach((l) => e.say(l))
  }
}

export function mkdir(e: Env) {
  if (!e.args.length) return e.err('mkdir: missing operand')
  for (const a of e.args) {
    const t = e.R(a)
    if (exists(e.fs, t)) {
      if (!e.flags.includes('p')) e.err(`mkdir: cannot create directory ‘${a}’: File exists`)
    } else if (!e.flags.includes('p') && !isDir(e.fs, parentOf(t))) {
      e.err(`mkdir: cannot create directory ‘${a}’: No such file or directory`)
    } else {
      e.fs = { ...e.fs }
      for (let p = t; !exists(e.fs, p); p = parentOf(p)) e.fs[p] = null
    }
  }
}

export function touch(e: Env) {
  if (!e.args.length) return e.err('touch: missing file operand')
  for (const a of e.args) {
    const t = e.R(a)
    if (!isDir(e.fs, parentOf(t))) e.err(`touch: cannot touch '${a}': No such file or directory`)
    else if (!exists(e.fs, t)) e.fs = { ...e.fs, [t]: '' }
  }
}

export function rm(e: Env) {
  if (!e.args.length) return e.err('rm: missing operand')
  for (const a of e.args) {
    const t = e.R(a)
    if (!exists(e.fs, t)) {
      if (!e.flags.includes('f')) e.err(`rm: cannot remove '${a}': No such file or directory`) // -f は「無くてもエラーにしない」
    } else if (isDir(e.fs, t) && !e.flags.includes('r')) e.err(`rm: cannot remove '${a}': Is a directory`)
    else if (t === '/' || t === HOME || e.cwd.startsWith(t + '/') || e.cwd === t) e.err(`rm: refusing to remove '${a}'`)
    else e.fs = dropModes(Object.fromEntries(Object.entries(e.fs).filter(([k]) => k !== t && !k.startsWith(t + '/'))), t)
  }
}

export const cp = (e: Env) => copyMove(e, 'cp')

export const mv = (e: Env) => copyMove(e, 'mv')

function copyMove(e: Env, name: 'cp' | 'mv') {
  if (e.args.length < 2) return e.err(`${name}: missing destination file operand after '${e.args[0] ?? ''}'`)
  const src = e.R(e.args[0])
  let dst = e.R(e.args[1])
  if (!exists(e.fs, src)) return e.err(`${name}: cannot stat '${e.args[0]}': No such file or directory`)
  if (name === 'cp' && isDir(e.fs, src) && !e.flags.includes('r')) return e.err(`cp: -r not specified; omitting directory '${e.args[0]}'`)
  if (name === 'cp' && isFile(e.fs, src) && !can(e.fs, src, 4)) return e.err(`cp: cannot open '${e.args[0]}' for reading: Permission denied`)
  if (isDir(e.fs, dst)) dst = `${dst}/${baseOf(src)}`
  if (dst === src) return e.err(`${name}: '${e.args[0]}' and '${e.args[1]}' are the same file`)
  if (dst.startsWith(src + '/')) return e.err(`${name}: cannot ${name === 'cp' ? 'copy' : 'move'} '${e.args[0]}' to a subdirectory of itself, '${e.args[1]}'`)
  if (!isDir(e.fs, parentOf(dst))) return e.err(`${name}: cannot ${name === 'cp' ? 'create regular file' : 'move'} '${e.args[1]}': No such file or directory`)
  const next = { ...e.fs }
  for (const [k, v] of Object.entries(e.fs)) {
    if (k === src || k.startsWith(src + '/')) {
      next[dst + k.slice(src.length)] = v
      if (name === 'mv') delete next[k]
    }
  }
  // 権限もついていく（cp で上書きする相手は、もとの権限のまま）
  const old = readModes(e.fs)
  const before = e.fs
  e.fs = withModes(next, (m) => {
    for (const k of Object.keys(before)) {
      if (k !== src && !k.startsWith(src + '/')) continue
      const d = dst + k.slice(src.length)
      if (!(name === 'cp' && d in before)) {
        if (old[k] !== undefined) m[d] = old[k]
        else delete m[d]
      }
      if (name === 'mv') delete m[k]
    }
  })
}
