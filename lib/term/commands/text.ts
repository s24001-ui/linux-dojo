// 文字を扱うコマンド：echo find head tail grep wc
import type { Env } from '../env'
import { exists, isDir, isFile, parentOf, baseOf, can, linesOf } from '../fs'

export function echo(e: Env) {
  const i = e.rest.findIndex((a) => a === '>' || a === '>>')
  if (i < 0) return e.say(e.rest.join(' '))
  const append = e.rest[i] === '>>'
  const target = e.rest[i + 1]
  if (!target) return e.err('bash: syntax error near unexpected token `newline\'')
  const t = e.R(target)
  if (isDir(e.fs, t)) return e.err(`bash: ${target}: Is a directory`)
  if (isFile(e.fs, t) && !can(e.fs, t, 2)) return e.err(`bash: ${target}: Permission denied`)
  if (!isDir(e.fs, parentOf(t))) return e.err(`bash: ${target}: No such file or directory`)
  let old = append && isFile(e.fs, t) ? (e.fs[t] as string) : ''
  if (old && !old.endsWith('\n')) old += '\n'
  e.fs = { ...e.fs, [t]: old + e.rest.slice(0, i).join(' ') + '\n' }
}

export function find(e: Env) {
  // サポート: find [dir] -name "*.txt"
  let dir = e.args[0] ?? '.';
  let nameIdx = e.rest.findIndex((x) => x === '-name');
  let pattern = nameIdx >= 0 ? e.rest[nameIdx + 1] : undefined;
  if (!pattern) return e.err('find: missing pattern');
  dir = e.R(dir);
  if (!isDir(e.fs, dir)) return e.err(`find: '${e.args[0] ?? '.'}': No such directory`);
  // パターンが *.txt の場合のみ対応
  const regex = pattern === '*.txt' ? /\.txt$/ : null;
  if (!regex) return e.err('find: only "*.txt" pattern supported');
  for (const k of Object.keys(e.fs)) {
    if (isFile(e.fs, k) && k.startsWith(dir + '/') && regex.test(baseOf(k))) {
      // 相対パスで表示
      e.say('.' + k.slice(e.cwd.length));
    }
  }
}

export function head(e: Env) {
  // head -n N ファイル名
  let n = 10;
  let fileArg = e.args[0];
  if (e.rest[0] === '-n' && e.rest[2]) {
    n = parseInt(e.rest[1], 10) || 10;
    fileArg = e.rest[2];
  }
  const t = e.R(fileArg ?? '');
  if (!fileArg || !exists(e.fs, t)) return e.err(`head: cannot open '${fileArg}': No such file or directory`);
  if (isDir(e.fs, t)) return e.err(`head: error reading '${fileArg}': Is a directory`);
  if (!can(e.fs, t, 4)) return e.err(`head: cannot open '${fileArg}' for reading: Permission denied`);
  const lines = linesOf(e.fs[t] as string);
  lines.slice(0, n).forEach(l => e.say(l));
}

export function tail(e: Env) {
  // tail -n N ファイル名 / tail -N ファイル名
  let n = 10;
  let fileArg = e.args[0];
  if (e.rest[0] === '-n' && e.rest[2]) {
    n = parseInt(e.rest[1], 10) || 10;
    fileArg = e.rest[2];
  } else if (/^-\d+$/.test(e.rest[0] ?? '') && e.rest[1]) {
    n = parseInt(e.rest[0].slice(1), 10);
    fileArg = e.rest[1];
  }
  const t = e.R(fileArg ?? '');
  if (!fileArg || !exists(e.fs, t)) return e.err(`tail: cannot open '${fileArg}': No such file or directory`);
  if (isDir(e.fs, t)) return e.err(`tail: error reading '${fileArg}': Is a directory`);
  if (!can(e.fs, t, 4)) return e.err(`tail: cannot open '${fileArg}' for reading: Permission denied`);
  const lines = linesOf(e.fs[t] as string);
  lines.slice(-n).forEach(l => e.say(l));
}

export function grep(e: Env) {
  // grep パターン ファイル名
  const pattern = e.args[0];
  if (!pattern) return e.err('grep: missing file operand');
  let regex: RegExp;
  try {
    regex = new RegExp(pattern);
  } catch {
    return e.err(`grep: invalid regular expression: ${pattern}`);
  }
  if (e.stdin && e.args.length === 1) {
    return e.stdin.forEach((line, i) => { if (regex.test(line)) e.say(e.flags.includes('n') ? `${i + 1}:${line}` : line); });
  }
  if (e.args.length < 2) return e.err('grep: missing file operand');
  const t = e.R(e.args[1]);
  if (!exists(e.fs, t)) return e.err(`grep: ${e.args[1]}: No such file or directory`);
  if (isDir(e.fs, t)) return e.err(`grep: ${e.args[1]}: Is a directory`);
  if (!can(e.fs, t, 4)) return e.err(`grep: ${e.args[1]}: Permission denied`);
  linesOf(e.fs[t] as string).forEach((line, i) => {
    if (regex.test(line)) e.say(e.flags.includes('n') ? `${i + 1}:${line}` : line);
  });
}

export function wc(e: Env) {
  // wc -l ファイル名
  if (e.rest[0] === '-l' && e.stdin && !e.rest[1]) {
    e.say(e.stdin.length.toString());
  } else if (e.rest[0] === '-l' && e.rest[1]) {
    const fileArg = e.rest[1];
    const t = e.R(fileArg);
    if (!exists(e.fs, t)) return e.err(`wc: ${fileArg}: No such file or directory`);
    if (isDir(e.fs, t)) return e.err(`wc: ${fileArg}: Is a directory`);
    if (!can(e.fs, t, 4)) return e.err(`wc: ${fileArg}: Permission denied`);
    const count = linesOf(e.fs[t] as string).length;
    e.say(count.toString());
  } else {
    // パイプ対応: 標準入力（前コマンドの出力）を想定
    // この簡易実装では未対応
    e.err('wc: only "wc -l ファイル名" supported');
  }
}
