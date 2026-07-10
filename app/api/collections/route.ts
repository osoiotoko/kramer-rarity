import { NextResponse } from 'next/server'
import { getContext } from '../../../src/server/context.js'
import { getCollection } from '../../../src/server/repo.js'
import { isSolanaAddress } from '../../../src/server/validate.js'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { address?: unknown }
  const address = typeof body.address === 'string' ? body.address.trim() : ''
  if (!isSolanaAddress(address)) {
    return NextResponse.json(
      { error: 'Не похоже на адрес Solana — проверьте строку.' },
      { status: 400 }
    )
  }
  const ctx = getContext()
  const existing = getCollection(ctx.db, address)
  if (existing && existing.status !== 'error') {
    return NextResponse.json({ kind: 'exists', status: existing.status })
  }
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip')?.trim() ??
    'local'
  if (!ctx.startLimiter.allow(ip)) {
    return NextResponse.json(
      { error: 'Слишком много запусков расчёта — попробуйте позже.' },
      { status: 429 }
    )
  }
  if (!ctx.globalLimiter.allow('global')) {
    return NextResponse.json(
      { error: 'Суточный лимит новых расчётов исчерпан — попробуйте завтра.' },
      { status: 429 }
    )
  }
  if (!existing) {
    const parent = await ctx.resolver.resolveNftCollection(address)
    if (parent) return NextResponse.json({ kind: 'nft', collection: parent })
  }
  ctx.indexer.request(address)
  return NextResponse.json({ kind: 'started' })
}
