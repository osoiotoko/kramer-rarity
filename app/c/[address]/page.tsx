import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getDict } from '../../lib/i18n'
import { getLang } from '../../lib/lang'
import { getContext } from '../../../src/server/context.js'
import { getCollection, pageNfts, scoreRange, traitStats } from '../../../src/server/repo.js'
import { isSolanaAddress } from '../../../src/server/validate.js'
import { Progress } from './progress'
import { RefreshButton } from './refresh-button'
import { SearchBox } from './search-box'
import { Ranking, type RankItem } from './ranking'

export const dynamic = 'force-dynamic'
const PAGE_SIZE = 50

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ address: string }>
  searchParams: Promise<{ page?: string; q?: string }>
}) {
  const lang = await getLang()
  const t = getDict(lang)
  const { address } = await params
  if (!isSolanaAddress(address)) notFound()
  const sp = await searchParams
  const db = getContext().db
  const col = getCollection(db, address)

  const progressLabels = {
    progressFetching: t.progressFetching,
    progressFetchingAfter: t.progressFetchingAfter,
    progressComputing: t.progressComputing,
    progressNote: t.progressNote,
    progressRetry: t.progressRetry,
    errStart: t.errStart,
    errNetwork: t.errNetwork,
  }

  if (!col || col.status === 'fetching' || col.status === 'computing') {
    return <Progress address={address} autostart={!col} labels={progressLabels} />
  }
  if (col.status === 'error') {
    return (
      <div className="progress">
        <h1>{t.errorTitle}</h1>
        <p>{col.errorMessage}</p>
        <Progress address={address} autostart={false} retry labels={progressLabels} />
      </div>
    )
  }

  const stats = traitStats(db, address)
  const title = col.name ?? address
  if (stats.length === 0) {
    return (
      <>
        <h1 className={col.name ? undefined : 'mono'}>{title}</h1>
        <p>{t.colNoTraits}</p>
      </>
    )
  }

  const page = Math.max(1, Math.trunc(Number(sp.page ?? '1') || 1))
  const q = (sp.q ?? '').trim()
  const { rows, total } = pageNfts(db, address, { page, pageSize: PAGE_SIZE, q })
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const range = scoreRange(db, address)
  const types = [...new Set(stats.map((s) => s.traitType))]
  const pointsBy: Record<string, { count: number; pts: number }> = {}
  for (const s of stats) pointsBy[`${s.traitType} ${s.value ?? ''}`] = { count: s.count, pts: s.score }
  const items: RankItem[] = rows.map((r) => ({
    mint: r.mint,
    name: r.name,
    image: r.image,
    rank: r.rank,
    score: r.score,
    traits: r.traits,
  }))
  const pageHref = (p: number) =>
    `/c/${address}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`
  const [nothingBefore, nothingAfter] = t.colNothing.split('{q}')

  return (
    <>
      <div className={col.name ? 'coll-head' : 'coll-head mono'}>
        <h1>{title}</h1>
        <p className="coll-meta">
          {col.itemCount}
          {t.colSnapshot}
          {col.fetchedAt?.slice(0, 10)} {col.refreshing && <span>{t.colRefreshing}</span>}{' '}
          <RefreshButton
            address={address}
            labels={{ colRefresh: t.colRefresh, errRefresh: t.errRefresh, errNetwork: t.errNetwork }}
          />
          {!col.refreshing && col.errorMessage && <span className="form-error"> {col.errorMessage}</span>}
        </p>
      </div>

      <SearchBox
        address={address}
        initial={q}
        labels={{ colSearchPlaceholder: t.colSearchPlaceholder, colSearchSubmit: t.colSearchSubmit }}
      />

      {total === 0 ? (
        <p className="muted" style={{ padding: '20px 4px' }}>
          {nothingBefore}
          {q}
          {nothingAfter}
        </p>
      ) : (
        <Ranking
          items={items}
          types={types}
          pointsBy={pointsBy}
          range={range}
          labels={{
            colRank: t.thRank,
            colName: t.thName,
            noTrait: t.noTrait,
            openNft: t.rankOpenNft,
            total16: t.rankTotal16,
            top: t.rankTop,
            address,
          }}
        />
      )}

      {pages > 1 && (
        <nav className="pager">
          {page > 1 && <Link href={pageHref(page - 1)}>{t.colPrev}</Link>}
          <span className="muted">
            {t.colPageOf1}
            {page}
            {t.colPageOf2}
            {pages}
          </span>
          {page < pages && <Link href={pageHref(page + 1)}>{t.colNext}</Link>}
        </nav>
      )}
    </>
  )
}
