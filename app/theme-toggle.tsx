'use client'

import { useEffect, useState } from 'react'

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as 'light' | 'dark') || 'light')
  }, [])
  function toggle() {
    const t = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = t
    try {
      localStorage.setItem('kr-theme', t)
    } catch {
      // приватный режим — просто не запоминаем
    }
    setTheme(t)
  }
  return (
    <button className="theme-toggle" onClick={toggle} aria-label="Свет или тьма">
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  )
}
