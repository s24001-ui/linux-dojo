import Link from 'next/link'
import { Suspense } from 'react'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { demoStudents, isDemoDataEnabled } from '@/lib/demo-data'

type Row = {
  user_id: number
  name: string
  email: string
  cleared_lessons: number
  total_lessons: number
  last_active: string | null
}

type PracticeProgress = {
  user_id: number
  cleared_repairs: number
  total_repairs: number
  cleared_scenarios: number
  total_scenarios: number
}

type StudentRow = Row & { practice: PracticeProgress }

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">先生用ページ</h1>
        <p className="mt-1 text-sm text-gray-600">最終学習日の新しい順に表示</p>
      </div>
      {isDemoDataEnabled() && (
        <p className="rounded border border-amber-400 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900">
          デモ表示：以下は疑似データです
        </p>
      )}
      <Suspense fallback={<p>読み込み中…</p>}>
        <Students />
      </Suspense>
    </div>
  )
}

async function Students() {
  await connection()
  if (isDemoDataEnabled()) {
    return <StudentRows rows={demoStudents} />
  }

  const sb = await createClient()
  const [overviewRes, practiceRes] = await Promise.all([
    sb.rpc('admin_student_overview'),
    sb.rpc('admin_student_practice_overview'),
  ])
  const error = overviewRes.error ?? practiceRes.error
  if (error) return <p className="text-red-600">取得に失敗しました: {error.message}</p>

  // 最終学習日が新しい順。学習記録がない生徒は最後に、名前順で並べる
  const overviewRows = (overviewRes.data ?? []) as Row[]
  const practiceByUser = new Map(
    ((practiceRes.data ?? []) as PracticeProgress[]).map((progress) => [progress.user_id, progress]),
  )
  const rows = overviewRows.map((row) => {
    const practice = practiceByUser.get(row.user_id)
    if (!practice) return null
    return { ...row, practice }
  })
  if (rows.some((row) => row === null)) {
    return <p className="text-red-600">修復・シナリオ進捗を取得できませんでした。</p>
  }

  return <StudentRows rows={rows.filter((row): row is StudentRow => row !== null)} />
}

function StudentRows({ rows }: { rows: StudentRow[] }) {
  const sortedRows = rows.toSorted((a, b) => {
    if (!a.last_active && !b.last_active) return a.name.localeCompare(b.name, 'ja')
    if (!a.last_active) return 1
    if (!b.last_active) return -1
    return new Date(b.last_active).getTime() - new Date(a.last_active).getTime()
  })
  if (!sortedRows.length) return <p>まだ生徒が登録されていません。</p>

  return (
    <div className="card overflow-x-auto !p-0">
      <table className="w-full min-w-[880px] text-left text-sm">
        <thead className="bg-[#f3f4f6]">
          <tr className="border-b border-[#d4d4d4]">
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold text-gray-700">名前</th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold text-gray-700">レッスン進捗</th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold text-gray-700">エラー修復進捗</th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold text-gray-700">シナリオ進捗</th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold text-gray-700">最終学習日</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#d4d4d4]">
          {sortedRows.map((r) => {
            return (
              <tr key={r.user_id} className="align-middle transition-colors hover:bg-[#f8fafc]">
                <td className="min-w-[220px] whitespace-nowrap p-0">
                  <Link
                    href={`/admin/students/${r.user_id}`}
                    className="group block px-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3d5a80] hover:bg-[#eef2f7]"
                  >
                    <span className="block text-base font-bold text-[#3d5a80] underline">{r.name}</span>
                    <span className="mt-1 block text-sm text-gray-600 group-hover:underline">{r.email}</span>
                  </Link>
                </td>
                <td className="px-4 py-4"><ProgressCell cleared={r.cleared_lessons} total={r.total_lessons} /></td>
                <td className="px-4 py-4"><ProgressCell cleared={r.practice.cleared_repairs} total={r.practice.total_repairs} /></td>
                <td className="px-4 py-4"><ProgressCell cleared={r.practice.cleared_scenarios} total={r.practice.total_scenarios} /></td>
                <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-700">
                  {r.last_active
                    ? new Date(r.last_active).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })
                    : '－'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ProgressCell({ cleared, total }: { cleared: number; total: number }) {
  const pct = total ? Math.round((cleared / total) * 100) : 0
  return (
    <div className="flex min-w-[8rem] items-center gap-2">
      <div className="h-3 w-20 shrink-0 overflow-hidden rounded-full bg-[#d4d4d4]">
        <div className="h-full rounded-full bg-[#3d5a80]" style={{ width: `${pct}%` }} />
      </div>
      <span className="whitespace-nowrap text-sm font-bold text-[#3d5a80]">{cleared} / {total}</span>
    </div>
  )
}