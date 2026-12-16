import type { History } from '@/components/HistorySection'
export { isDemoDataEnabled } from './demo-mode'

const demoLessons = [
  { id: 1, code: 'ls', title: 'ファイルを見てみよう（ls）', sort_order: 1, category: '基本操作' },
  { id: 2, code: 'cd', title: '移動してみよう（cd・pwd）', sort_order: 2, category: '基本操作' },
  { id: 3, code: 'mkdir', title: '作ってみよう（mkdir・touch）', sort_order: 4, category: 'ファイル操作' },
  { id: 4, code: 'cat', title: '中身を読んでみよう（cat）', sort_order: 5, category: 'ファイル操作' },
  { id: 5, code: 'echo', title: '文字を書いてみよう（echo）', sort_order: 6, category: 'ファイル操作' },
  { id: 6, code: 'cp', title: 'コピーしてみよう（cp）', sort_order: 7, category: 'ファイル操作' },
  { id: 7, code: 'mv', title: '移動・名前変更をしてみよう（mv）', sort_order: 8, category: 'ファイル操作' },
  { id: 8, code: 'rm', title: '削除してみよう（rm）', sort_order: 9, category: 'ファイル操作' },
]

const demoPractice = [
  { id: 1, question_type: 'repair' as const, title: 'ファイルが見つからない', command_tag: 'mv', cleared: true, attempts: 1 },
  { id: 2, question_type: 'repair' as const, title: 'フォルダが作れない', command_tag: 'mkdir', cleared: false, attempts: 2 },
  { id: 3, question_type: 'repair' as const, title: '場所を間違えている', command_tag: 'cd', cleared: true, attempts: 1 },
  { id: 4, question_type: 'scenario' as const, title: 'バックアップを作ろう', command_tag: 'cp', cleared: true, attempts: 1 },
  { id: 5, question_type: 'scenario' as const, title: '写真を整理しよう', command_tag: 'mv', cleared: false, attempts: 2 },
]

const demoHistory: History = {
  quiz: [
    { at: '2026-12-15T10:30:00+09:00', score: 8, total: 10, title: 'ファイルを見てみよう（ls）' },
    { at: '2026-12-14T14:10:00+09:00', score: 7, total: 10, title: '作ってみよう（mkdir・touch）' },
    { at: '2026-12-13T09:00:00+09:00', score: 9, total: 10, title: '移動してみよう（cd・pwd）' },
  ],
  repair: [
    { at: '2026-12-15T10:45:00+09:00', passed: true, title: 'ファイルが見つからない' },
    { at: '2026-12-14T14:30:00+09:00', passed: false, title: 'フォルダが作れない' },
  ],
  scenario: [
    { at: '2026-12-13T09:20:00+09:00', passed: true, title: 'バックアップを作ろう' },
    { at: '2026-12-12T11:00:00+09:00', passed: false, title: '写真を整理しよう' },
  ],
}

export const demoStudents = [
  {
    user_id: 9001,
    name: '佐藤 太郎',
    email: 'taro.sato@example.com',
    cleared_lessons: 5,
    total_lessons: 8,
    last_active: '2026-12-15T10:45:00+09:00',
    practice: { user_id: 9001, cleared_repairs: 2, total_repairs: 3, cleared_scenarios: 1, total_scenarios: 2 },
  },
  {
    user_id: 9002,
    name: '鈴木 花子',
    email: 'hanako.suzuki@example.com',
    cleared_lessons: 3,
    total_lessons: 8,
    last_active: '2026-12-14T14:30:00+09:00',
    practice: { user_id: 9002, cleared_repairs: 1, total_repairs: 3, cleared_scenarios: 1, total_scenarios: 2 },
  },
  {
    user_id: 9003,
    name: '高橋 次郎',
    email: 'jiro.takahashi@example.com',
    cleared_lessons: 1,
    total_lessons: 8,
    last_active: null,
    practice: { user_id: 9003, cleared_repairs: 0, total_repairs: 3, cleared_scenarios: 0, total_scenarios: 2 },
  },
  {
    user_id: 9004,
    name: '山田 美咲',
    email: 'misaki.yamada@example.com',
    cleared_lessons: 8,
    total_lessons: 8,
    last_active: '2026-12-16T09:20:00+09:00',
    practice: { user_id: 9004, cleared_repairs: 3, total_repairs: 3, cleared_scenarios: 2, total_scenarios: 2 },
  },
  {
    user_id: 9005,
    name: '伊藤 健太',
    email: 'kenta.ito@example.com',
    cleared_lessons: 6,
    total_lessons: 8,
    last_active: '2026-12-16T08:15:00+09:00',
    practice: { user_id: 9005, cleared_repairs: 2, total_repairs: 3, cleared_scenarios: 1, total_scenarios: 2 },
  },
  {
    user_id: 9006,
    name: '渡辺 結衣',
    email: 'yui.watanabe@example.com',
    cleared_lessons: 4,
    total_lessons: 8,
    last_active: '2026-12-15T16:40:00+09:00',
    practice: { user_id: 9006, cleared_repairs: 1, total_repairs: 3, cleared_scenarios: 1, total_scenarios: 2 },
  },
  {
    user_id: 9007,
    name: '小林 陸',
    email: 'riku.kobayashi@example.com',
    cleared_lessons: 2,
    total_lessons: 8,
    last_active: '2026-12-15T12:05:00+09:00',
    practice: { user_id: 9007, cleared_repairs: 0, total_repairs: 3, cleared_scenarios: 1, total_scenarios: 2 },
  },
  {
    user_id: 9008,
    name: '加藤 葵',
    email: 'aoi.kato@example.com',
    cleared_lessons: 7,
    total_lessons: 8,
    last_active: '2026-12-14T17:30:00+09:00',
    practice: { user_id: 9008, cleared_repairs: 3, total_repairs: 3, cleared_scenarios: 0, total_scenarios: 2 },
  },
  {
    user_id: 9009,
    name: '吉田 翔',
    email: 'sho.yoshida@example.com',
    cleared_lessons: 0,
    total_lessons: 8,
    last_active: null,
    practice: { user_id: 9009, cleared_repairs: 0, total_repairs: 3, cleared_scenarios: 0, total_scenarios: 2 },
  },
  {
    user_id: 9010,
    name: '山本 さくら',
    email: 'sakura.yamamoto@example.com',
    cleared_lessons: 5,
    total_lessons: 8,
    last_active: '2026-12-13T13:10:00+09:00',
    practice: { user_id: 9010, cleared_repairs: 1, total_repairs: 3, cleared_scenarios: 2, total_scenarios: 2 },
  },
]

export function getDemoStudentDetail(userId: number) {
  const student = demoStudents.find((item) => item.user_id === userId)
  if (!student) return null

  const completedCount = student.cleared_lessons
  const lessons = demoLessons.map((lesson, index) => ({
    ...lesson,
    completed_at: index < completedCount ? `2026-12-${String(15 - index).padStart(2, '0')}T10:00:00+09:00` : null,
    best_quiz: index < completedCount ? [8, 9, 7, 8, 6][index % 5] : null,
    quiz_total: index < completedCount ? 10 : null,
    quiz_attempts: index < completedCount ? (index === 2 ? 2 : 1) : 0,
  }))

  return {
    detail: {
      user: { id: student.user_id, name: student.name, email: student.email, created_at: '2026-11-01T09:00:00+09:00' },
      lessons,
      weak: [
        { command_tag: 'mkdir', total: 4, wrong: 2 },
        { command_tag: 'mv', total: 3, wrong: 1 },
      ],
      practice: demoPractice.map((item) => ({ ...item })),
    },
    history: demoHistory,
  }
}
