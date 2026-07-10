import { NextResponse } from 'next/server'
import { getContext } from '../../../../src/server/context.js'
import { getCollection } from '../../../../src/server/repo.js'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  const c = getCollection(getContext().db, address)
  if (!c) return NextResponse.json({ error: 'не найдено' }, { status: 404 })
  return NextResponse.json(c)
}
