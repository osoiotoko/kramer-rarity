import { NextResponse } from 'next/server'
import { getContext } from '../../../../../src/server/context.js'
import { getCollection, markRefreshRequested } from '../../../../../src/server/repo.js'

export const dynamic = 'force-dynamic'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  const ctx = getContext()
  const c = getCollection(ctx.db, address)
  if (!c || c.status !== 'ready') {
    return NextResponse.json({ error: 'не найдено' }, { status: 404 })
  }
  if (!markRefreshRequested(ctx.db, address, new Date().toISOString())) {
    return NextResponse.json(
      { error: 'Обновлять коллекцию можно не чаще раза в сутки.' },
      { status: 429 }
    )
  }
  ctx.indexer.request(address)
  return NextResponse.json({ kind: 'refreshing' })
}
