import { getLang } from '../lib/lang'
import { HowFrame } from './how-frame'
import { HOW_DOC } from './how-doc'
import { HOW_DOC_EN } from './how-doc-en'

export const metadata = {
  title: 'Как это работает — Kramer Rarity',
  description: 'Метод Крамера: турнир групп трейтов, перемножение вероятностей, очки редкости.',
}

// Интерактивный разбор метода. Полноширинный борд в iframe — вырываемся из
// отступов .container, чтобы страница дышала. Язык — по cookie (ru/en).
export default async function HowPage() {
  const lang = await getLang()
  return (
    <div style={{ margin: '-24px -18px -60px', minHeight: '60vh' }}>
      <HowFrame doc={lang === 'en' ? HOW_DOC_EN : HOW_DOC} />
    </div>
  )
}
