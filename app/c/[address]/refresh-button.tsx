'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Dict } from '../../lib/i18n'

type Labels = Pick<Dict, 'colRefresh' | 'errRefresh' | 'errNetwork'>

export function RefreshButton({ address, labels }: { address: string; labels: Labels }) {
  const router = useRouter()
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function refresh() {
    setBusy(true)
    try {
      const res = await fetch(`/api/collections/${address}/refresh`, { method: 'POST' })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setMessage(data.error ?? labels.errRefresh)
        return
      }
      router.refresh()
    } catch {
      setMessage(labels.errNetwork)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button className="btn-quiet" onClick={refresh} disabled={busy}>
        {labels.colRefresh}
      </button>
      {message && <span className="form-error"> {message}</span>}
    </>
  )
}
