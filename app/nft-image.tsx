'use client'

import { useState } from 'react'

// Достаёт исходный URL, зашитый внутри Cloudflare-ссылки CDN Helius.
function originOf(url: string): string | null {
  const m = url.match(/\/cdn-cgi\/image\/[^/]*\/(.+)$/)
  return m ? m[1] : null
}

// <img> с фолбэком: CDN отдал ошибку → пробуем оригинал; и он упал → прячем.
export function NftImage({ src, alt }: { src: string; alt: string }) {
  const [current, setCurrent] = useState(src)
  const [failed, setFailed] = useState(false)
  if (!current || failed) return null
  return (
    <img
      src={current}
      alt={alt}
      loading="lazy"
      onError={() => {
        const origin = originOf(current)
        if (origin && origin !== current) setCurrent(origin)
        else setFailed(true)
      }}
    />
  )
}
