import { NextResponse } from 'next/server'
import { getContext } from '../../../../../src/server/context.js'
import { pageNfts } from '../../../../../src/server/repo.js'

export const dynamic = 'force-dynamic'
const PAGE_SIZE = 50

export async function GET(
  request: Request,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  const url = new URL(request.url)
  const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page') ?? '1') || 1))
  const q = (url.searchParams.get('q') ?? '').trim()
  const { rows, total } = pageNfts(getContext().db, address, { page, pageSize: PAGE_SIZE, q })
  return NextResponse.json({ rows, total, pageSize: PAGE_SIZE })
}
