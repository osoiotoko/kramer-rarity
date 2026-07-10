// Тексты ошибок, приходящие с сервера (data.error, col.errorMessage), словарём
// не переводятся и показываются как есть — серверный i18n отложен.
export type Lang = 'ru' | 'en'

export const LANGS: Lang[] = ['ru', 'en']

export interface Dict {
  brand: string
  navHome: string
  navHow: string
  footerArticle: string
  footerGithub: string
  rankOpenNft: string
  rankTotal16: string
  rankTop: string
  articleUrl: string
  homeFilterPlaceholder: string
  homeFilterEmpty: string
  homeTagline1: string
  homeTaglineLink: string
  homeTagline2: string
  homeHint: string
  homeReady: string
  homeNftCount: string
  homeSearchLabel: string
  homeSearchPh: string
  homeNotFound: string
  homeAddTitle: string
  homeAddSub: string
  homeWay1: string
  homeWay2: string
  homeWay3: string
  homeAddFine: string
  homeReadyEmpty: string
  formPlaceholder: string
  formSubmit: string
  formInvalid: string
  formNftOffer: string
  progressFetching: string
  progressFetchingAfter: string
  progressComputing: string
  progressNote: string
  progressRetry: string
  errorTitle: string
  colSnapshot: string
  colRefreshing: string
  colRefresh: string
  colSearchPlaceholder: string
  colSearchSubmit: string
  colNothing: string
  colPageOf1: string
  colPageOf2: string
  colPrev: string
  colNext: string
  thRank: string
  thName: string
  thScore: string
  noTrait: string
  colNoTraits: string
  nftRank1: string
  nftRank2: string
  nftScore: string
  nftTraits: string
  thTraitType: string
  thTraitValue: string
  thTraitCount1: string
  thTraitCount2: string
  thTraitCountHeader: string
  thTraitScore: string
  errGeneric: string
  errNetwork: string
  errStart: string
  errRefresh: string
  howTitle: string
  howIntroP1: string
  howIntroP2: string
  howToyTitle: string
  howToyP1: string
  howToyCaption: string
  howHatCrown: string
  howHatCap: string
  howHatNone: string
  howBgRed: string
  howBgBlue: string
  howTournamentTitle: string
  howTournamentP1: string
  howTournamentP2: string
  howTableCaption: string
  howThGroup: string
  howThOpponent: string
  howThFormula: string
  howThPoints: string
  howThRaw: string
  howNormTitle: string
  howNormP1: string
  howNormNote: string
  howNormCaption: string
  howNoTraitTitle: string
  howNoTraitP1: string
  howNoTraitNote: string
  howFinalTitle: string
  howFinalP1: string
  howFinalCaption: string
  howThCat: string
  howThHat: string
  howThBg: string
  howLinksTitle: string
  howMediumP1: string
  howMediumLink: string
  howMediumP2: string
  howTryP1: string
  howTryLink: string
  howTryP2: string
}

const ru: Dict = {
  brand: 'Kramer Rarity',
  navHome: 'Главная',
  navHow: 'Как это работает',
  footerArticle: 'Метод Крамера — статья 2021',
  footerGithub: 'Открытый код на GitHub',
  rankOpenNft: 'Открыть карточку NFT →',
  rankTotal16: 'Итог по трейтам',
  rankTop: 'ТОП',
  articleUrl: 'https://medium.com/@osoiotoko/kramer-kanaria-rarity-meter-eb9113dcf91b',
  homeFilterPlaceholder: 'Фильтр по имени коллекции',
  homeFilterEmpty: 'Ничего не найдено.',
  homeTagline1: 'Рейтинг редкости NFT-коллекций по ',
  homeTaglineLink: 'методу Крамера',
  homeTagline2: '. Турниры групп трейтов друг против друга.',
  homeHint:
    'Не знаете адрес коллекции? Вставьте адрес любой NFT из неё — коллекцию определим сами.',
  homeReady: 'Уже посчитано',
  homeNftCount: 'NFT',
  homeSearchLabel: 'Найти коллекцию',
  homeSearchPh: 'Начните вводить имя — например, Mad Lads',
  homeNotFound: 'ещё не в базе — добавьте её ниже ↓',
  homeAddTitle: 'Нет в базе? Добавьте по адресу',
  homeAddSub: 'По имени находятся только уже посчитанные. Новую добавляют по адресу — считаем один раз, дальше она в базе навсегда.',
  homeWay1: 'Вставьте адрес коллекции в сети Solana.',
  homeWay2: 'Или адрес любой NFT из неё — коллекцию подтянем сами.',
  homeWay3: 'По имени ищется только то, что уже посчитано (способ 1–2 выше).',
  homeAddFine: 'Расчёт занимает около минуты. Сеть EVM (Ethereum и др.) пока не поддерживаем.',
  homeReadyEmpty: 'Пока ничего не посчитано — добавьте первую коллекцию.',
  formPlaceholder: 'Адрес коллекции Solana',
  formSubmit: 'Показать рейтинг',
  formInvalid: 'Не похоже на адрес Solana — проверьте строку.',
  // {collection} — маркер, вместо которого Task 2 подставит ссылку на коллекцию
  formNftOffer: 'Это NFT из коллекции {collection} — посчитать её?',
  progressFetching: 'Скачиваем коллекцию: загружено ',
  progressFetchingAfter: ' NFT…',
  progressComputing: 'Считаем редкость…',
  progressNote: 'Страницу можно закрыть — расчёт продолжится на сервере.',
  progressRetry: 'Попробовать снова',
  errorTitle: 'Не получилось',
  colSnapshot: ' NFT · снимок от ',
  colRefreshing: '· обновляется…',
  colRefresh: 'Обновить',
  colSearchPlaceholder: 'Поиск по номеру или имени',
  colSearchSubmit: 'Найти',
  colNothing: 'Ничего не нашлось по «{q}».',
  colPageOf1: 'страница ',
  colPageOf2: ' из ',
  colPrev: '← Назад',
  colNext: 'Вперёд →',
  thRank: 'Ранг',
  thName: 'Имя',
  thScore: 'Очки редкости',
  noTrait: 'нет трейта',
  colNoTraits: 'В коллекции нет трейтов — считать нечего.',
  nftRank1: 'Ранг #',
  nftRank2: ' из ',
  nftScore: ' · Kramer Score ',
  nftTraits: 'Трейты',
  thTraitType: 'Тип',
  thTraitValue: 'Значение',
  thTraitCount1: 'у ',
  thTraitCount2: ' из ',
  thTraitCountHeader: 'Встречается',
  thTraitScore: 'Очки',
  errGeneric: 'Что-то пошло не так — попробуйте позже.',
  errNetwork: 'Сеть недоступна — попробуйте ещё раз.',
  errStart: 'Не получилось запустить расчёт.',
  errRefresh: 'Не получилось.',
  howTitle: 'Как это работает',
  howIntroP1:
    'У большинства NFT-рейтингов редкость трейта — это просто «1 делить на частоту»: чем реже значение, тем больше очков, а очки трейтов просто перемножаются. Проблема в том, что один по-настоящему уникальный трейт может задрать итоговый счёт до небес и обнулить значение всех остальных.',
  howIntroP2:
    'Метод Крамера считает иначе: внутри каждого типа трейта группы значений играют друг с другом «турнир» один на один и получают очки по его итогам. Никакого перемножения вероятностей — только сравнение групп между собой.',
  howToyTitle: 'Игрушечная коллекция',
  howToyP1:
    'Возьмём игрушечную коллекцию из 8 котиков с одним типом трейта — «Шляпа». У одного котика корона, у трёх — кепка, а у четырёх шляпы нет вовсе.',
  howToyCaption: 'Корона — 1 котик, кепка — 3 котика, без шляпы — 4 котика.',
  howHatCrown: 'Корона',
  howHatCap: 'Кепка',
  howHatNone: 'Без шляпы',
  howBgRed: 'Красный',
  howBgBlue: 'Синий',
  howTournamentTitle: 'Турнир',
  howTournamentP1:
    'Внутри типа «Шляпа» у нас три группы: Корона (1 котик), Кепка (3 котика) и Без шляпы (4 котика). Каждая группа по очереди встречается с каждой другой один на один. В паре группы размером N и группы размером M первая получает M/(N+M) очков — чем больше противник, тем больше очков достаётся редкой группе. Сырой балл группы — среднее очков по всем её встречам.',
  howTournamentP2:
    'Заметьте: очки за одну встречу всегда лежат между 0 и 1, и сырые баллы после усреднения — тоже. Уникальный трейт не взрывает шкалу. Если бы мы вместо этого взяли просто 1/частота, у Короны получилось бы значение 8 — как будто она «в 8 раз ценнее» самой массовой группы, хотя на деле там всего один котик против четырёх. У нас Корона получает 0.775 — заметно больше остальных, но без экстремального разрыва.',
  howTableCaption: 'Как считаются сырые баллы для каждой группы типа «Шляпа»',
  howThGroup: 'Группа',
  howThOpponent: 'Против',
  howThFormula: 'Расчёт',
  howThPoints: 'Очки',
  howThRaw: 'Сырой балл (среднее)',
  howNormTitle: 'Нормализация',
  howNormP1:
    'Сырые баллы неудобно сравнивать между типами трейтов — у каждого типа своя шкала. Поэтому баллы делят на среднее по типу: получается, что средняя ГРУППА типа всегда равна 1. Для «Шляпы» среднее сырых баллов — 0.5, поэтому Корона (0.775 / 0.5) становится 1.55, Кепка (0.4107 / 0.5) — 0.82, а «без шляпы» (0.3143 / 0.5) — 0.63.',
  howNormNote:
    'Почему у большинства NFT итоговый score ниже 1? Единица — это средняя ГРУППА, а не средняя NFT. Типичная NFT сидит в больших, более многочисленных группах — а они как раз получают меньше 1. Выше единицы оказываются только те, кому достались редкие группы.',
  howNormCaption: 'Нормализованные баллы групп типа «Шляпа»; пунктир — уровень 1 (среднее по типу).',
  howNoTraitTitle: '«Нет трейта» — тоже значение',
  howNoTraitP1:
    'Отсутствие шляпы — не пустота, а такое же свойство, как корона или кепка. У него есть своя группа («без шляпы») и свой размер (4 котика из 8) — и она точно так же участвует в турнире наравне с остальными.',
  howNoTraitNote:
    'Почему в Kramer Rarity нет отдельного счётчика Attribute Count? Потому что число трейтов у NFT уже учтено — через размеры групп «нет трейта» по каждому типу. Отдельный счётчик количества трейтов посчитал бы ту же информацию ещё раз.',
  howFinalTitle: 'Итоговый score',
  howFinalP1:
    'Итоговый score котика — среднее нормализованных баллов его групп по всем типам трейтов. Добавим второй тип — «Фон» с двумя равными группами (Красный × 4, Синий × 4): в паре друг с другом каждая получает 4/(4+4) = 0.5 сырых очков, а после нормализации — ровно 1. Вот как считаются баллы трёх наших котиков.',
  howFinalCaption: 'Шаги вычисления итогового score',
  howThCat: 'Котик',
  howThHat: 'Шляпа',
  howThBg: 'Фон',
  howLinksTitle: 'Ссылки',
  howMediumP1: 'Подробнее метод Крамера описан ',
  howMediumLink: 'в статье автора на Medium',
  howMediumP2: '.',
  howTryP1: 'Хотите посчитать редкость своей коллекции? ',
  howTryLink: 'Попробуйте прямо сейчас',
  howTryP2: '.',
}

const en: Dict = {
  brand: 'Kramer Rarity',
  navHome: 'Home',
  navHow: 'How it works',
  footerArticle: 'The Kramer method — 2021 article',
  footerGithub: 'Open source on GitHub',
  rankOpenNft: 'Open NFT page →',
  rankTotal16: 'Total over traits',
  rankTop: 'TOP',
  articleUrl: 'https://medium.com/@osoiotoko/kramer-kanaria-rarity-meter-9b99a22a9a18',
  homeFilterPlaceholder: 'Filter collections by name',
  homeFilterEmpty: 'Nothing found.',
  homeTagline1: 'Rarity ranking of NFT collections using ',
  homeTaglineLink: 'the Kramer method',
  homeTagline2: '. Tournaments of trait groups against each other.',
  homeHint:
    "Don't know the collection address? Paste the address of any NFT from it — we'll figure out the collection.",
  homeReady: 'Already ranked',
  homeNftCount: 'NFTs',
  homeSearchLabel: 'Find a collection',
  homeSearchPh: 'Start typing a name — e.g. Mad Lads',
  homeNotFound: "isn't in the base yet — add it below ↓",
  homeAddTitle: 'Not ranked yet? Add by address',
  homeAddSub: 'Search by name finds only what has already been ranked. Add a new one by address — we compute it once, then it stays in the base.',
  homeWay1: 'Paste the collection address on Solana.',
  homeWay2: 'Or the address of any NFT from it — we resolve the collection.',
  homeWay3: 'Name search only finds what is already ranked (ways 1–2 above).',
  homeAddFine: 'Ranking takes about a minute. EVM networks (Ethereum, etc.) are not supported yet.',
  homeReadyEmpty: 'Nothing ranked yet — add the first collection.',
  formPlaceholder: 'Solana collection address',
  formSubmit: 'Show ranking',
  formInvalid: "Doesn't look like a Solana address — check it and try again.",
  formNftOffer: 'This is an NFT from the {collection} collection — want us to rank it?',
  progressFetching: 'Downloading the collection: loaded ',
  progressFetchingAfter: ' NFTs…',
  progressComputing: 'Computing rarity…',
  progressNote: 'You can close this page — the calculation will continue on the server.',
  progressRetry: 'Try again',
  errorTitle: 'Something went wrong',
  colSnapshot: ' NFTs · snapshot from ',
  colRefreshing: '· refreshing…',
  colRefresh: 'Refresh',
  colSearchPlaceholder: 'Search by number or name',
  colSearchSubmit: 'Search',
  colNothing: 'Nothing found for "{q}".',
  colPageOf1: 'page ',
  colPageOf2: ' of ',
  colPrev: '← Back',
  colNext: 'Next →',
  thRank: 'Rank',
  thName: 'Name',
  thScore: 'Rarity points',
  noTrait: 'no trait',
  colNoTraits: 'This collection has no traits — nothing to rank.',
  nftRank1: 'Rank #',
  nftRank2: ' of ',
  nftScore: ' · Kramer Score ',
  nftTraits: 'Traits',
  thTraitType: 'Type',
  thTraitValue: 'Value',
  thTraitCount1: 'in ',
  thTraitCount2: ' of ',
  thTraitCountHeader: 'Occurs',
  thTraitScore: 'Points',
  errGeneric: 'Something went wrong — try again later.',
  errNetwork: 'Network unavailable — try again.',
  errStart: 'Could not start the calculation.',
  errRefresh: "It didn't work.",
  howTitle: 'How it works',
  howIntroP1:
    "Most NFT rarity rankings score a trait as plain '1 over frequency': the rarer the value, the more points, and trait scores are simply multiplied together. The problem is that one truly unique trait can send the total score through the roof and drown out everything else.",
  howIntroP2:
    'The Kramer method works differently: within each trait type, the value groups play a one-on-one "tournament" against each other and earn points from the results. No multiplying probabilities — just comparing groups against each other.',
  howToyTitle: 'A toy collection',
  howToyP1:
    "Take a toy collection of 8 cats with a single trait type — 'Hat'. One cat wears a crown, three wear a cap, and four have no hat at all.",
  howToyCaption: 'Crown — 1 cat, cap — 3 cats, no hat — 4 cats.',
  howHatCrown: 'Crown',
  howHatCap: 'Cap',
  howHatNone: 'No hat',
  howBgRed: 'Red',
  howBgBlue: 'Blue',
  howTournamentTitle: 'The tournament',
  howTournamentP1:
    "Within the 'Hat' type we have three groups: Crown (1 cat), Cap (3 cats) and No hat (4 cats). Each group takes turns facing every other group one-on-one. In a pairing of a group of size N against a group of size M, the first one earns M/(N+M) points — the bigger the opponent, the more points the rarer group takes home. A group's raw score is the average of its points across all its matchups.",
  howTournamentP2:
    "Notice that each matchup's points always land between 0 and 1, and so do the raw scores after averaging — a single unique trait can't blow up the scale. If we'd used plain 1/frequency instead, Crown would come out to 8 — looking 'eight times more valuable' than the most common group, even though it's really just one cat against four. With our method Crown scores 0.775 — clearly ahead, but without an extreme gap.",
  howTableCaption: "How the raw scores for the 'Hat' groups are calculated",
  howThGroup: 'Group',
  howThOpponent: 'Against',
  howThFormula: 'Calculation',
  howThPoints: 'Points',
  howThRaw: 'Raw score (average)',
  howNormTitle: 'Normalization',
  howNormP1:
    "Raw scores aren't easy to compare across trait types — each type has its own scale. So scores are divided by the type's average, which makes the average GROUP of a type always equal to 1. For 'Hat', the average raw score is 0.5, so Crown (0.775 / 0.5) becomes 1.55, Cap (0.4107 / 0.5) becomes 0.82, and No hat (0.3143 / 0.5) becomes 0.63.",
  howNormNote:
    'Why is the final score below 1 for most NFTs? Because 1 is the average GROUP, not the average NFT. A typical NFT sits in the larger, more common groups — and those score below 1. Only NFTs that land in rare groups end up above 1.',
  howNormCaption: "Normalized scores for the 'Hat' groups; the dashed line marks 1 (the type's average).",
  howNoTraitTitle: "'No trait' is a value too",
  howNoTraitP1:
    "Not having a hat isn't emptiness — it's a property, just like a crown or a cap. It has its own group ('no hat') and its own size (4 cats out of 8), and it takes part in the tournament exactly like the others.",
  howNoTraitNote:
    "Why doesn't Kramer Rarity have a separate Attribute Count? Because the number of traits an NFT has is already accounted for — through the size of each type's 'no trait' group. A separate trait-count metric would just count the same information twice.",
  howFinalTitle: 'The final score',
  howFinalP1:
    "A cat's final score is the average of its normalized group scores across all trait types. Let's add a second type — 'Background' with two equal groups (Red × 4, Blue × 4): facing each other, each earns 4/(4+4) = 0.5 raw points, which normalizes to exactly 1. Here's how the scores of our three cats work out.",
  howFinalCaption: 'Steps for computing the final score',
  howThCat: 'Cat',
  howThHat: 'Hat',
  howThBg: 'Background',
  howLinksTitle: 'Links',
  howMediumP1: 'The Kramer method is described in detail ',
  howMediumLink: "in the author's article on Medium",
  howMediumP2: '.',
  howTryP1: 'Want to rank the rarity of your own collection? ',
  howTryLink: 'Try it now',
  howTryP2: '.',
}

export function getDict(lang: Lang): Dict {
  return lang === 'en' ? en : ru
}
