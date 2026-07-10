'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Dict } from './lib/i18n'

interface Item {
  address: string
  name: string | null
  itemCount: number | null
}

type Labels = Pick<
  Dict,
  'homeSearchLabel' | 'homeSearchPh' | 'homeNftCount' | 'homeReadyEmpty' | 'homeNotFound'
>

// Поиск по имени + список посчитанных коллекций «стопкой внахлёст».
export function CollectionsStack({ items, labels }: { items: Item[]; labels: Labels }) {
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const shown = query
    ? items.filter((c) => (c.name ?? c.address).toLowerCase().includes(query))
    : items
  const noMatch = query.length > 0 && shown.length === 0

  return (
    <div>
      <p className="section-label">{labels.homeSearchLabel}</p>
      <input
        className="search-input"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={labels.homeSearchPh}
        aria-label={labels.homeSearchLabel}
      />

      {noMatch ? (
        <p className="muted home-nomatch">
          «{q.trim()}» {labels.homeNotFound}
        </p>
      ) : items.length === 0 ? (
        <p className="muted" style={{ marginTop: 14 }}>
          {labels.homeReadyEmpty}
        </p>
      ) : (
        <div className="coll-stack">
          {shown.map((c) => (
            <Link key={c.address} href={`/c/${c.address}`} className="plaque">
              <span className={c.name ? 'plaque-name' : 'plaque-name mono'}>{c.name ?? c.address}</span>
              <span className="plaque-count">
                {c.itemCount?.toLocaleString('ru-RU').replace(/,/g, ' ')} {labels.homeNftCount}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
