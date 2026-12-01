// 疑似ファイルシステムと、その周りの小さな道具（パス・権限・差分）。
// ここはどのコマンドからも使われる土台。ほかのファイルには依存しない。
//
// ファイルシステムは「絶対パス → 内容」の表。内容が null のものはフォルダ。
export type Fs = Record<string, string | null>
export type TermState = { fs: Fs; cwd: string }
// in=入力した行 / out=実行結果 / err=英文エラー / note=日本語の解説・もしかして候補
// 行の色（git status の緑・赤など）。付けない行は、種類（kind）ごとの色になる
export type Tone = 'red' | 'green' | 'yellow' | 'cyan' | 'bold'
export type Line = { kind: 'in' | 'out' | 'err' | 'note'; text: string; tone?: Tone }

export const HOME = '/home/student'
export const MODES_FILE = '/.sim-modes' // 権限（chmod）の表を JSON で入れる隠しファイル。ls・補完・ファイルツリーには出さない

/* ---------- F-03 疑似ファイルシステム ---------- */

// 初期ファイル構成データ → 木構造。パスはホームからの相対で書く
// 例: makeFs({ dirs: ['work'], files: { 'docs/a.txt': '中身' } })
export function makeFs(spec: { dirs?: string[]; files?: Record<string, string>; modes?: Record<string, string> }): Fs {
  const fs: Fs = { '/': null, '/home': null, [HOME]: null }
  const addParents = (p: string) => {
    const parts = p.split('/').slice(0, -1)
    for (let i = 1; i <= parts.length; i++) fs[`${HOME}/${parts.slice(0, i).join('/')}`] = null
  }
  for (const d of spec.dirs ?? []) {
    addParents(d + '/x')
    fs[`${HOME}/${d}`] = null
  }
  for (const [p, c] of Object.entries(spec.files ?? {})) {
    addParents(p)
    fs[`${HOME}/${p}`] = c
  }
  // 最初から権限を変えておきたいもの（例: { "secret.txt": "000" }）。書かなければ フォルダ755・ファイル644
  if (spec.modes) fs[MODES_FILE] = JSON.stringify(Object.fromEntries(Object.entries(spec.modes).map(([k, v]) => [`${HOME}/${k}`, v])))
  return fs
}

export const exists = (fs: Fs, path: string) => path in fs
export const isDir = (fs: Fs, path: string) => fs[path] === null
export const isFile = (fs: Fs, path: string) => typeof fs[path] === 'string'

// 絶対パス・相対パス・特殊ディレクトリ（. .. ~）を解釈する
export function resolve(cwd: string, p: string): string {
  if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1)
  const out: string[] = []
  for (const s of (p.startsWith('/') ? p : `${cwd}/${p}`).split('/')) {
    if (!s || s === '.') continue
    if (s === '..') out.pop()
    else out.push(s)
  }
  return '/' + out.join('/')
}

export const parentOf = (p: string) => p.replace(/\/[^/]*$/, '') || '/'
export const baseOf = (p: string) => p.split('/').pop() ?? ''

/* ---------- パーミッション（chmod / ls -l） ----------
   権限は「パス → 8進の文字列（例 "755"）」の表を JSON にして、隠しファイル /.sim-modes に置く。
   表にないものは、フォルダ 755・ファイル 644（実際の Linux の初期値）として扱う。
   このターミナルの持ち主は student ひとりなので、許可の判定には「所有者（左の3文字）」だけを使う。 */
export const readModes = (fs: Fs): Record<string, string> => {
  try {
    const v = fs[MODES_FILE]
    return typeof v === 'string' ? (JSON.parse(v) as Record<string, string>) : {}
  } catch {
    return {}
  }
}
// 表を書き換えた fs を返す。表が空のままなら、隠しファイルは作らない
export function withModes(fs: Fs, change: (m: Record<string, string>) => void): Fs {
  const m = readModes(fs)
  change(m)
  const json = JSON.stringify(m)
  return !(MODES_FILE in fs) && json === '{}' ? fs : { ...fs, [MODES_FILE]: json }
}
export const getMode = (fs: Fs, path: string): number => {
  const v = readModes(fs)[path]
  return v !== undefined ? parseInt(v, 8) : isDir(fs, path) ? 0o755 : 0o644
}
export const can = (fs: Fs, path: string, bit: 4 | 2 | 1) => (getMode(fs, path) & (bit << 6)) !== 0 // 所有者の r=4 / w=2 / x=1
export const modeString = (mode: number, dir: boolean) =>
  (dir ? 'd' : '-') + [6, 3, 0].map((sh) => [4, 2, 1].map((b, i) => ((mode >> sh) & b ? 'rwx'[i] : '-')).join('')).join('')
export const dropModes = (fs: Fs, path: string): Fs => withModes(fs, (m) => { for (const k of Object.keys(m)) if (k === path || k.startsWith(path + '/')) delete m[k] })
export const linesOf = (content: string) => content === '' ? [] : content.replace(/\n$/, '').split('\n')
export const childrenOf = (fs: Fs, dir: string) =>
  Object.keys(fs).filter((k) => k !== '/' && k !== MODES_FILE && k !== dir && parentOf(k) === dir).map(baseOf).sort()

export const shortPath = (cwd: string) =>
  cwd === HOME ? '~' : cwd.startsWith(HOME + '/') ? '~' + cwd.slice(HOME.length) : cwd

// コマンド実行前後の差分（F-10 の一時ハイライト用）
export function diffFs(before: Fs, after: Fs) {
  const added = Object.keys(after).filter((k) => !(k in before))
  const removed: Fs = {}
  for (const k of Object.keys(before)) if (!(k in after)) removed[k] = before[k]
  return { added, removed }
}