'use client'

import { useEffect, useRef, useState } from 'react'

// Интерактивный борд /how живёт в изолированном iframe: свой self-contained
// CSS/JS (никаких коллизий с сайтом), тема приходит из шапки сайта через
// postMessage, высота подстраивается автоматически. Документ (RU/EN) приходит
// пропом от серверной страницы по языку.
export function HowFrame({ doc }: { doc: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(1600)

  useEffect(() => {
    function onMsg(e: MessageEvent) {
      if (e.data && typeof e.data.krHeight === 'number' && e.data.krHeight > 0) {
        setHeight(e.data.krHeight)
      }
    }
    window.addEventListener('message', onMsg)

    function sendTheme() {
      const t = document.documentElement.dataset.theme || 'light'
      ref.current?.contentWindow?.postMessage({ krTheme: t }, '*')
    }
    const obs = new MutationObserver(sendTheme)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const iframe = ref.current
    iframe?.addEventListener('load', sendTheme)

    return () => {
      window.removeEventListener('message', onMsg)
      obs.disconnect()
      iframe?.removeEventListener('load', sendTheme)
    }
  }, [])

  return (
    <iframe
      ref={ref}
      srcDoc={doc}
      title="Kramer method"
      style={{ width: '100%', border: 'none', height, display: 'block' }}
    />
  )
}
