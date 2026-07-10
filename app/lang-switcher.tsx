'use client'

import { useRouter } from 'next/navigation'

export function LangSwitcher({ current }: { current: 'ru' | 'en' }) {
  const router = useRouter()
  function set(lang: 'ru' | 'en') {
    document.cookie = `lang=${lang}; path=/; max-age=31536000`
    router.refresh()
  }
  return (
    <span className="lang-switcher">
      {(['en', 'ru'] as const).map((l) => (
        <button
          key={l}
          className={l === current ? 'lang active' : 'lang'}
          onClick={() => set(l)}
          disabled={l === current}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </span>
  )
}
