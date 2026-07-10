'use client'

import Link from 'next/link'
import { useState } from 'react'
import { NftImage } from '../../nft-image'
import { thumb } from '../../lib/img'
import { fmtPoints } from '../../lib/points'

export interface RankItem {
  mint: string
  name: string
  image: string
  rank: number
  score: number
  traits: Record<string, string>
}

export interface RankingLabels {
  colRank: string
  colName: string
  noTrait: string
  openNft: string
  total16: string
  top: string
  address: string
}

export function Ranking({
  items,
  types,
  pointsBy,
  range,
  labels,
}: {
  items: RankItem[]
  types: string[]
  pointsBy: Record<string, { count: number; pts: number }>
  range: { min: number; max: number }
  labels: RankingLabels
}) {
  const [open, setOpen] = useState<string | null>(null)
  const span = Math.max(0.0001, range.max - range.min)

  function rows(nft: RankItem) {
    return types
      .map((tt) => {
        const value = nft.traits[tt] ?? ''
        const g = pointsBy[`${tt} ${value}`] ?? { count: 0, pts: 0 }
        return { type: tt, value, count: g.count, pts: g.pts }
      })
      .sort((a, b) => b.pts - a.pts)
  }

  return (
    <div className="rank-list">
      <div className="rank-colhead">
        <span>{labels.colRank}</span>
        <span />
        <span>{labels.colName}</span>
        <span className="rc-pts">Kramer Score</span>
      </div>
      {items.map((n) => {
        const isOpen = open === n.mint
        const w = Math.max(3, Math.round(((n.score - range.min) / span) * 100))
        const fillCls = Math.abs(n.score) < 0.05 ? 'zero' : n.score > 0 ? 'pos' : 'neg'
        const brk = rows(n)
        const sum = brk.reduce((s, r) => s + r.pts, 0)
        return (
          <div key={n.mint} className={`rank-row${n.rank === 1 ? ' top1' : ''}${isOpen ? ' open' : ''}`}>
            <button className="rank-main" onClick={() => setOpen(isOpen ? null : n.mint)} aria-expanded={isOpen}>
              <span className="rc-rank">#{n.rank}</span>
              <span className="rc-thumb">{n.image ? <NftImage src={thumb(n.image, 96)} alt="" /> : null}</span>
              <span className="rc-name">
                {n.name}
                {n.rank === 1 && <span className="badge">{labels.top}</span>}
              </span>
              <span className="rc-ptswrap">
                <span className="rc-pts">{fmtPoints(n.score)}</span>
                <span className="rc-track">
                  <span className={`rc-fill ${fillCls}`} style={{ width: `${w}%` }} />
                </span>
              </span>
            </button>
            {isOpen && (
              <div className="brk">
                <Link href={`/c/${labels.address}/${encodeURIComponent(n.mint)}`} className="bopen">
                  {labels.openNft}
                </Link>
                <div className="bgrid">
                  {brk.map((r) => {
                    const cls = Math.abs(r.pts) < 0.05 ? 'zero' : r.pts > 0 ? 'plus' : 'minus'
                    const empty = r.value === ''
                    return (
                      <div key={r.type} className={`brow ${cls}${empty ? ' dim' : ''}`}>
                        <span className="bt">
                          <b>{empty ? `${labels.noTrait} ${r.type}` : r.value}</b>{' '}
                          {!empty && <span className="bc">· {r.type}</span>}{' '}
                          <span className="bc">{r.count.toLocaleString('ru-RU').replace(/,/g, ' ')}</span>
                        </span>
                        <span className="bp">{fmtPoints(r.pts, 2)}</span>
                      </div>
                    )
                  })}
                </div>
                <div className="bsum">
                  <b>{labels.total16}</b>
                  <span className="v">{fmtPoints(sum, 1)}</span>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
