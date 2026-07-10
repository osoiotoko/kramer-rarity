import Link from 'next/link'
import { notFound } from 'next/navigation'
import { NftImage } from '../../../nft-image'
import { thumb } from '../../../lib/img'
import { getDict } from '../../../lib/i18n'
import { getLang } from '../../../lib/lang'
import { fmtPoints } from '../../../lib/points'
import { getContext } from '../../../../src/server/context.js'
import { getCollection, getNft, traitStats } from '../../../../src/server/repo.js'

export const dynamic = 'force-dynamic'

export default async function NftPage({
  params,
}: {
  params: Promise<{ address: string; mint: string }>
}) {
  const lang = await getLang()
  const t = getDict(lang)
  const { address, mint } = await params
  const db = getContext().db
  const col = getCollection(db, address)
  if (!col || col.status !== 'ready') notFound()
  const nft = getNft(db, address, mint)
  if (!nft) notFound()
  const stats = traitStats(db, address)
  const types = [...new Set(stats.map((s) => s.traitType))]
  const rows = types
    .map((tt) => {
      const value = nft.traits[tt] ?? null
      const stat = stats.find((s) => s.traitType === tt && s.value === value)
      return { type: tt, value, count: stat?.count ?? 0, score: stat?.score ?? 0 }
    })
    .sort((a, b) => b.score - a.score)

  return (
    <>
      <p>
        <Link href={`/c/${address}`} className={col.name ? undefined : 'mono'}>
          ← {col.name ?? address}
        </Link>
      </p>
      <div className="nft-hero">
        {nft.image ? <NftImage src={thumb(nft.image, 600)} alt={nft.name} /> : null}
        <div>
          <h1>{nft.name}</h1>
          <p>
            {t.nftRank1}
            <strong>{nft.rank}</strong>
            {t.nftRank2}
            {col.itemCount}
            {t.nftScore}
            <strong>{fmtPoints(nft.score)}</strong>
          </p>
          <p className="ext-links">
            <a href={`https://magiceden.io/item-details/${encodeURIComponent(mint)}`} target="_blank" rel="noopener noreferrer">Magic Eden</a>
            <a href={`https://www.tensor.trade/item/${encodeURIComponent(mint)}`} target="_blank" rel="noopener noreferrer">Tensor</a>
            <a href={`https://solscan.io/token/${encodeURIComponent(mint)}`} target="_blank" rel="noopener noreferrer">Solscan</a>
          </p>
        </div>
      </div>
      <h2>{t.nftTraits}</h2>
      <table className="trait-table">
        <thead>
          <tr>
            <th>{t.thTraitType}</th>
            <th>{t.thTraitValue}</th>
            <th>{t.thTraitCountHeader}</th>
            <th>{t.thTraitScore}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.type}>
              <td>{r.type}</td>
              <td>{r.value ?? <span className="muted">{t.noTrait}</span>}</td>
              <td>
                {t.thTraitCount1}
                {r.count}
                {t.thTraitCount2}
                {col.itemCount}
              </td>
              <td className={r.score > 0.05 ? 'score-pos' : r.score < -0.05 ? 'score-neg' : 'score-zero'}>
                {fmtPoints(r.score, 2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
