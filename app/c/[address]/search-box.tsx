'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Dict } from '../../lib/i18n'

type Labels = Pick<Dict, 'colSearchPlaceholder' | 'colSearchSubmit'>

export function SearchBox({
  address,
  initial,
  labels,
}: {
  address: string
  initial: string
  labels: Labels
}) {
  const router = useRouter()
  const [value, setValue] = useState(initial)

  function apply(e: React.FormEvent) {
    e.preventDefault()
    const q = value.trim()
    router.push(`/c/${address}${q ? `?${new URLSearchParams({ q })}` : ''}`)
  }

  return (
    <form onSubmit={apply} className="address-form">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={labels.colSearchPlaceholder}
        aria-label={labels.colSearchPlaceholder}
      />
      <button className="btn">{labels.colSearchSubmit}</button>
    </form>
  )
}
