'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Dict } from './lib/i18n'

const SOLANA_ADDRESS_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

type Labels = Pick<
  Dict,
  'formPlaceholder' | 'formSubmit' | 'formInvalid' | 'formNftOffer' | 'errGeneric' | 'errNetwork'
>

export function AddressForm({ labels }: { labels: Labels }) {
  const router = useRouter()
  const [value, setValue] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [offer, setOffer] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const address = value.trim()
    setMessage(null)
    setOffer(null)
    if (!SOLANA_ADDRESS_RE.test(address)) {
      setMessage(labels.formInvalid)
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address }),
      })
      const data = (await res.json()) as { kind?: string; collection?: string; error?: string }
      if (!res.ok) {
        setMessage(data.error ?? labels.errGeneric)
        return
      }
      if (data.kind === 'nft' && data.collection) {
        setOffer(data.collection)
        return
      }
      router.push(`/c/${address}`)
    } catch {
      setMessage(labels.errNetwork)
    } finally {
      setBusy(false)
    }
  }

  const [offerBefore, offerAfter] = labels.formNftOffer.split('{collection}')

  return (
    <form onSubmit={submit} className="address-form">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={labels.formPlaceholder}
        aria-label={labels.formPlaceholder}
      />
      <button className="btn" disabled={busy}>
        {labels.formSubmit}
      </button>
      {message && <p className="form-error">{message}</p>}
      {offer && (
        <p>
          {offerBefore}
          <Link href={`/c/${offer}`} className="mono">{offer}</Link>
          {offerAfter}
        </p>
      )}
    </form>
  )
}
