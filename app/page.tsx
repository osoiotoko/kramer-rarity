import { getContext } from '../src/server/context.js'
import { listReady } from '../src/server/repo.js'
import { AddressForm } from './address-form'
import { CollectionsStack } from './collections-stack'
import { getDict } from './lib/i18n'
import { getLang } from './lib/lang'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const lang = await getLang()
  const t = getDict(lang)
  const ready = listReady(getContext().db, 60)

  return (
    <>
      <div className="home-hero">
        <h1>
          Kramer <i>Rarity</i>
        </h1>
        <p className="tagline">
          {t.homeTagline1}
          <a href={t.articleUrl}>{t.homeTaglineLink}</a>
          {t.homeTagline2}
        </p>
      </div>

      <section className="home-section">
        <CollectionsStack
          items={ready.map((c) => ({ address: c.address, name: c.name, itemCount: c.itemCount }))}
          labels={{
            homeSearchLabel: t.homeSearchLabel,
            homeSearchPh: t.homeSearchPh,
            homeNftCount: t.homeNftCount,
            homeReadyEmpty: t.homeReadyEmpty,
            homeNotFound: t.homeNotFound,
          }}
        />
      </section>

      <section className="home-section add-block">
        <h2>{t.homeAddTitle}</h2>
        <p className="add-sub">{t.homeAddSub}</p>
        <ol className="add-ways">
          <li>{t.homeWay1}</li>
          <li>{t.homeWay2}</li>
        </ol>
        <AddressForm
          labels={{
            formPlaceholder: t.formPlaceholder,
            formSubmit: t.formSubmit,
            formInvalid: t.formInvalid,
            formNftOffer: t.formNftOffer,
            errGeneric: t.errGeneric,
            errNetwork: t.errNetwork,
          }}
        />
        <p className="add-fine">{t.homeAddFine}</p>
      </section>
    </>
  )
}
