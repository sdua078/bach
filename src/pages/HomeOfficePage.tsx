import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { homeOfficeDeduction } from '../calc'
import { centsToInput, Field, MoneyInput, parseMoney, PercentSlider, TextInput } from '../components/form'
import { Group, Page, Row } from '../components/ui'
import { getHomeOffice, saveHomeOffice } from '../db/repo'
import type { HomeOffice } from '../db/schema'
import { useI18n } from '../i18n'
import { currentTaxYear } from '../lib/taxYear'
import { useIsDesktop } from '../lib/useIsDesktop'

const EMPTY = (taxYear: string): HomeOffice => ({
  taxYear,
  weeklyRent: 0,
  weeksWorked: 0,
  totalArea: 0,
  workspaceArea: 0,
  businessTimeShare: 1,
  utilitiesTotal: 0,
  internetTotal: 0,
  internetBusinessShare: 0.5,
  rentShareBorne: 1,
})

export function HomeOfficePage() {
  const { t } = useI18n()
  const taxYear = currentTaxYear()
  // Wrapped so "loaded, nothing saved yet" is distinguishable from "still loading".
  const loaded = useLiveQuery(async () => ({ value: await getHomeOffice(taxYear) }), [taxYear])

  return (
    <Page
      title={t.homeOffice.title}
      badge={t.common.taxYear(taxYear)}
      subtitle={t.homeOffice.intro}
      back={{ to: '/more', label: t.more.title }}
      wide
    >
      {loaded && <HomeOfficeForm initial={loaded.value ?? EMPTY(taxYear)} />}
    </Page>
  )
}

function num(text: string): number {
  const n = Number(text.replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

function HomeOfficeForm({ initial }: { initial: HomeOffice }) {
  const { t, money, percent } = useI18n()
  const [h, setH] = useState(initial)
  // Text mirrors so partially-typed numbers ("12.") survive re-renders.
  const [text, setText] = useState({
    weeklyRent: centsToInput(initial.weeklyRent),
    weeksWorked: initial.weeksWorked ? String(initial.weeksWorked) : '',
    totalArea: initial.totalArea ? String(initial.totalArea) : '',
    workspaceArea: initial.workspaceArea ? String(initial.workspaceArea) : '',
    utilitiesTotal: centsToInput(initial.utilitiesTotal),
    internetTotal: centsToInput(initial.internetTotal),
  })

  const update = (patch: Partial<HomeOffice>) => {
    const next = { ...h, ...patch }
    setH(next)
    void saveHomeOffice(next)
  }
  const money$ = (key: 'weeklyRent' | 'utilitiesTotal' | 'internetTotal') => (v: string) => {
    setText((s) => ({ ...s, [key]: v }))
    update({ [key]: parseMoney(v) ?? 0 })
  }
  const number$ = (key: 'weeksWorked' | 'totalArea' | 'workspaceArea', max = Infinity) => (v: string) => {
    const clean = v.replace(/[^\d.]/g, '')
    setText((s) => ({ ...s, [key]: clean }))
    update({ [key]: Math.min(max, num(clean)) })
  }

  const r = homeOfficeDeduction(h)
  const desktop = useIsDesktop()

  const inputs = (
    <div className="space-y-5">
      <Group header={t.homeOffice.rent}>
        <Field label={t.homeOffice.weeklyRent}>
          <MoneyInput value={text.weeklyRent} onChange={money$('weeklyRent')} />
        </Field>
        <Field label={t.homeOffice.weeksWorked}>
          <TextInput
            inputMode="numeric"
            placeholder="0"
            value={text.weeksWorked}
            onChange={(e) => number$('weeksWorked', 52)(e.target.value)}
          />
        </Field>
        <PercentSlider
          label={t.homeOffice.rentShareBorne}
          value={h.rentShareBorne}
          onChange={(v) => update({ rentShareBorne: v })}
        />
      </Group>

      <Group header={t.homeOffice.space}>
        <Field label={t.homeOffice.totalArea}>
          <TextInput
            inputMode="decimal"
            placeholder="0"
            value={text.totalArea}
            onChange={(e) => number$('totalArea')(e.target.value)}
          />
        </Field>
        <Field label={t.homeOffice.workspaceArea}>
          <TextInput
            inputMode="decimal"
            placeholder="0"
            value={text.workspaceArea}
            onChange={(e) => number$('workspaceArea')(e.target.value)}
          />
        </Field>
        <PercentSlider
          label={t.homeOffice.businessTimeShare}
          value={h.businessTimeShare}
          onChange={(v) => update({ businessTimeShare: v })}
        />
      </Group>

      <Group header={t.homeOffice.bills} footer={t.homeOffice.internetNote}>
        <Field label={t.homeOffice.utilitiesTotal}>
          <MoneyInput value={text.utilitiesTotal} onChange={money$('utilitiesTotal')} />
        </Field>
        <Field label={t.homeOffice.internetTotal}>
          <MoneyInput value={text.internetTotal} onChange={money$('internetTotal')} />
        </Field>
        <PercentSlider
          label={t.homeOffice.internetBusinessShare}
          value={h.internetBusinessShare}
          onChange={(v) => update({ internetBusinessShare: v })}
        />
      </Group>
    </div>
  )

  const results = (
    <div className="space-y-5 lg:sticky lg:top-8">
      <Group header={t.homeOffice.result} footer={r.rentCapped ? t.homeOffice.rentCapped : undefined}>
        <div className="px-4 py-4">
          <p className="text-[12px] font-medium text-label-3">{t.homeOffice.total}</p>
          <p className="num mt-1 text-[32px] leading-[38px] font-semibold tracking-[-0.025em] text-accent">
            {money(r.total)}
          </p>
        </div>
        <Row label={t.homeOffice.rentLine} detail={<span className="text-label">{money(r.rent)}</span>} />
        <Row label={t.homeOffice.utilitiesLine} detail={<span className="text-label">{money(r.utilities)}</span>} />
        <Row label={t.homeOffice.internetLine} detail={<span className="text-label">{money(r.internet)}</span>} />
      </Group>
      <Group header={t.homeOffice.howTitle} footer={t.homeOffice.coupleNote}>
        <p className="px-4 py-3 text-[13px] leading-5 text-label-2">
          {t.homeOffice.how(percent(r.areaShare), percent(r.weekShare))}
        </p>
      </Group>
    </div>
  )

  return desktop ? (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">{inputs}</div>
      <div className="lg:col-span-5">{results}</div>
    </div>
  ) : (
    <div className="space-y-5">
      {results}
      {inputs}
    </div>
  )
}
