# Kramer Rarity

> **Kramer Rarity** — a free, open-source NFT rarity meter for any Solana
> collection, built on the tournament-based Kramer method
> ([original article, 2021](https://medium.com/@osoiotoko/kramer-kanaria-rarity-meter-eb9113dcf91b)).
> Paste a collection address (or any NFT's mint address) — get a full rarity
> ranking in **Kramer Score points**, with a per-trait breakdown for every NFT.
> Live: **https://kramer.osoiotoko.com** · interactive method walkthrough (RU/EN):
> **[/how](https://kramer.osoiotoko.com/how)**.

Рейтинг редкости NFT-коллекций по [методу Крамера](https://medium.com/@osoiotoko/kramer-kanaria-rarity-meter-eb9113dcf91b):
турнир групп трейтов друг против друга, затем перемножение редкостей → очки.
Живой сайт — https://kramer.osoiotoko.com, наглядный разбор метода — `/how`.

## Запуск

1. `npm install`
2. Ключ Helius (бесплатный, https://helius.dev) — в `.env`: `HELIUS_API_KEY=...`
3. `npm run dev` → http://localhost:3000

Продакшен: `npm run build && npm run start` (нужен долгоживущий процесс —
очередь расчётов живёт в памяти; serverless не подойдёт). База — SQLite в
`data/kramer.db` (путь меняется через `DB_PATH`).

## Как считается

Для каждого типа трейта его значения раскладываются по «стопкам» (группам
одинаковых) и играют турнир: в паре размеров N и M стопка N получает M/(N+M)
очков; сырой балл стопки — среднее по всем её матчам (всегда < 1). «Нет
трейта» — полноценная стопка со своим размером.

Балл NFT — **произведение** сырых баллов её стопок по всем типам: редкость
перемножается, как вероятности (насколько невероятно встретить именно такое
сочетание). Произведения микроскопичны, поэтому итог показывается в **очках
редкости** = логарифм произведения, сдвинутый так, что типичная карточка = 0:
плюс — реже типичной, минус — обычнее. Ранжирование эквивалентно
геометрическому среднему нормированных баллов (`aggregate: 'geometric'`);
явная нормировка при этом на ранги не влияет — она встроена в логарифм.

Наглядный разбор со всеми числами и живым турниром — на странице
[`/how`](https://kramer.osoiotoko.com/how) (RU/EN). Ядро расчёта — чистый
модуль `src/core/kramer.ts` (`computeKramer(nfts, { aggregate })`:
`'points'` — витрина сайта, `'geometric'` — тот же рейтинг другой шкалой,
`'arithmetic'` — канон статьи 2021).

## Деплой

Нужен один долгоживущий процесс (`npm run build && npm run start`) — очередь
расчётов и рейт-лимитер живут в памяти процесса, serverless/несколько
инстансов не подойдут. Рейт-лимит запусков считается по IP из заголовка
`X-Forwarded-For` (запасной вариант — `X-Real-IP`); для честного лимита нужен
доверенный reverse-proxy перед приложением, который сам проставляет эти
заголовки (иначе все запросы схлопнутся в один IP `local`).

Сборка — намеренно через webpack (`next build --webpack` из `package.json`,
флаг не убирать): Turbopack не резолвит импорты вида `.js` → `.ts`
(`extensionAlias` он не поддерживает), а без такого резолвинга ломаются
импорты в `src/` и из `app/` в `src/`.

## Проверка метода

`node --env-file=.env node_modules/.bin/tsx scripts/validate.ts <адрес коллекции>`
(tsx сам `.env` не читает) — скачает коллекцию и напечатает топ-20. На Mad Lads
пересечение с независимыми рейтингами (howrare.is) подтверждено.

## Лицензия и атрибуция

Код — MIT (см. LICENSE). Если вы разворачиваете Kramer Rarity у себя,
интегрируете метод или ссылаетесь на рейтинги — пожалуйста, оставьте ссылку
на автора метода и [статью с его описанием](https://medium.com/@osoiotoko/kramer-kanaria-rarity-meter-eb9113dcf91b).
Это единственная просьба.
