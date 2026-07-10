'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { Dict } from '../../lib/i18n'

type Labels = Pick<
  Dict,
  | 'progressFetching'
  | 'progressFetchingAfter'
  | 'progressComputing'
  | 'progressNote'
  | 'progressRetry'
  | 'errStart'
  | 'errNetwork'
>

interface Props {
  address: string
  autostart: boolean
  retry?: boolean
  labels: Labels
}

export function Progress({ address, autostart, retry = false, labels }: Props) {
  const router = useRouter()
  const [loaded, setLoaded] = useState(0)
  const [phase, setPhase] = useState<'fetching' | 'computing'>('fetching')
  const [started, setStarted] = useState(!retry)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!started) return
    let stop = false
    async function loop() {
      if (autostart || retry) {
        try {
          const res = await fetch('/api/collections', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address }),
          })
          const data = (await res.json().catch(() => ({}))) as { error?: string }
          if (!res.ok) {
            setError(data.error ?? labels.errStart)
            setStarted(false)
            return
          }
        } catch {
          setError(labels.errNetwork)
          setStarted(false)
          return
        }
      }
      while (!stop) {
        try {
          const res = await fetch(`/api/collections/${address}`)
          if (res.ok) {
            const c = (await res.json()) as { status: string; loadedCount: number }
            if (c.status === 'ready' || c.status === 'error') {
              router.refresh()
              return
            }
            setPhase(c.status === 'computing' ? 'computing' : 'fetching')
            setLoaded(c.loadedCount)
          }
        } catch {
          // network hiccup — keep polling, retry on the next iteration
        }
        await new Promise((r) => setTimeout(r, 1500))
      }
    }
    loop().catch(() => {
      // all errors are already handled inside loop; this catch only guards
      // against an unhandled rejection
    })
    return () => {
      stop = true
    }
  }, [address, autostart, retry, started, router])

  if (!started) {
    return (
      <div className="progress">
        {error && <p className="form-error">{error}</p>}
        <button
          className="btn"
          onClick={() => {
            setError(null)
            setStarted(true)
          }}
        >
          {labels.progressRetry}
        </button>
      </div>
    )
  }
  return (
    <div className="progress">
      {phase === 'fetching' ? (
        <h1>
          {labels.progressFetching}
          {loaded}
          {labels.progressFetchingAfter}
        </h1>
      ) : (
        <h1>{labels.progressComputing}</h1>
      )}
      <p className="muted">{labels.progressNote}</p>
    </div>
  )
}
