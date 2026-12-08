import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import RepairView from '@/components/RepairView'
import { getRepair, getRepairs } from '@/lib/db'

// S-07 エラー修復画面
export default function RepairPage({ params }: PageProps<'/repair/[id]'>) {
  return (
    <Suspense fallback={<p>読み込み中…</p>}>
      <Repair params={params} />
    </Suspense>
  )
}

async function Repair({ params }: { params: PageProps<'/repair/[id]'>['params'] }) {
  const { id } = await params
  const mission = /^\d+$/.test(id) ? await getRepair(Number(id)) : null
  if (!mission) notFound()
  const missions = await getRepairs()
  const index = missions.findIndex((item) => item.id === mission.id)
  const nextId = missions[index + 1]?.id ?? null
  return <RepairView mission={mission} nextId={nextId} />
}
