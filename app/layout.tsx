import './globals.css'
import Link from 'next/link'
import { getDict } from './lib/i18n'
import { getLang } from './lib/lang'
import { LangSwitcher } from './lang-switcher'
import { ThemeToggle } from './theme-toggle'
import { SiteFooter } from './site-footer'

export const metadata = {
  title: 'Kramer Rarity',
  description: 'NFT rarity by the Kramer method',
  icons: { icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>👑</text></svg>' },
  openGraph: { title: 'Kramer Rarity', description: 'Tournament-based NFT rarity for any Solana collection', siteName: 'Kramer Rarity' },
}

// Дефолт темы до первой отрисовки (без мигания): страница коллекции — тёмная
// («кабинет»), остальное — светлая («бумага»); ручной выбор из localStorage главнее.
const themeScript = `(function(){try{var t=localStorage.getItem('kr-theme');if(!t){t=location.pathname.indexOf('/c/')===0?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang()
  const t = getDict(lang)
  return (
    <html lang={lang}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            Kramer <i>Rarity</i>
          </Link>
          <nav>
            <Link href="/how">{t.navHow}</Link>
            <LangSwitcher current={lang} />
            <ThemeToggle />
          </nav>
        </header>
        <main className="container">{children}</main>
        <SiteFooter articleUrl={t.articleUrl} articleLabel={t.footerArticle} githubLabel={t.footerGithub} />
      </body>
    </html>
  )
}
