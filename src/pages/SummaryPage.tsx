import { ChevronDown } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { useEffect, useState } from 'react'
import { daysBetween, mulRate, todayIso } from '../calc'
import { Banner, Footnote, Group, InfoTip, Page, Row, spring } from '../components/ui'
import { useSettings, useSummary } from '../db/hooks'
import { useI18n } from '../i18n'
import { useBackup } from '../lib/backup'
import { currentTaxYear } from '../lib/taxYear'
import { useIsDesktop } from '../lib/useIsDesktop'
import { platform } from '../platform'
import { getRules } from '../tax-rules'

const BACKUP_AFTER_DAYS = 30
const BACKUP_AFTER_RECORDS = 10
const INSTALL_DISMISSED_KEY = 'bach.installDismissed'

function readInstallDismissed(): boolean {
  try {
    return window.localStorage.getItem(INSTALL_DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

export function SummaryPage() {
  const { t, money, moneyShort, percent } = useI18n()
  const taxYear = currentTaxYear()
  const rules = getRules(taxYear)!
  const s = useSummary(taxYear)
  const settings = useSettings()
  const { exportNow } = useBackup()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [installDismissed, setInstallDismissed] = useState(readInstallDismissed)
  const [installed] = useState(() => platform.isInstalled())
  const desktop = useIsDesktop()
  const today = todayIso()

  useEffect(() => {
    void platform.storage.persist()
  }, [])

  const dismissInstall = () => {
    setInstallDismissed(true)
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, '1')
    } catch {
      // Ignore storage failures in private browsing.
    }
  }

  if (!s) return <Page title={t.summary.title} badge={t.common.taxYear(taxYear)}>{null}</Page>

  const needsBackup =
    settings.recordsSinceExport > BACKUP_AFTER_RECORDS ||
    (settings.recordsSinceExport > 0 &&
      settings.lastExportAt !== undefined &&
      daysBetween(settings.lastExportAt.slice(0, 10), today) > BACKUP_AFTER_DAYS)

  const over = s.shortfall < 0
  const fundedPct = s.toPrepare > 0 ? Math.min(100, Math.max(0, Math.round((s.setAsideSoFar / s.toPrepare) * 100))) : over ? 100 : 0

  const hero = (
    <section className="flex h-full flex-col justify-between rounded-[12px] bg-card p-5 shadow-card md:p-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
              over
                ? 'bg-green-soft text-green'
                : s.shortfall > 0
                  ? 'bg-accent-soft text-accent'
                  : 'bg-surface-subtle text-label-2'
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                over ? 'bg-green' : s.shortfall > 0 ? 'bg-accent' : 'bg-label-4'
              }`}
            />
            {over ? t.summary.overSaved : t.summary.stillToSetAside}
          </span>
          {s.toPrepare > 0 && (
            <span className="num text-[12px] font-medium text-label-3">
              {fundedPct}%
            </span>
          )}
        </div>

        <m.p
          key={s.shortfall}
          initial={{ opacity: 0.4, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
          className={`num mt-3 text-[40px] leading-[46px] font-semibold tracking-[-0.03em] md:text-[48px] md:leading-[54px] ${
            over ? 'text-green' : 'text-label'
          }`}
        >
          {moneyShort(Math.abs(s.shortfall))}
        </m.p>

        <p className="mt-1.5 text-[13.5px] leading-5 text-label-2">
          {s.incomeTotal > 0
            ? t.summary.savedSoFar(money(s.setAsideSoFar), percent(s.suggestedRate))
            : t.summary.noIncomeYet(percent(s.suggestedRate))}
        </p>

        {s.toPrepare > 0 && (
          <div className="mt-4">
            <div className="h-[6px] w-full overflow-hidden rounded-full bg-surface-subtle">
              <m.div
                initial={false}
                animate={{ width: `${fundedPct}%` }}
                transition={spring}
                className={`h-full rounded-full ${over ? 'bg-green' : 'bg-accent'}`}
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4 border-t border-border pt-4">
        <div>
          <p className="text-[11.5px] font-medium text-label-3">{t.summary.income}</p>
          <p className="num mt-1 truncate text-[17px] font-semibold text-label md:text-[19px]">
            {moneyShort(s.incomeTotal)}
          </p>
        </div>
        <div>
          <p className="text-[11.5px] font-medium text-label-3">{t.summary.deductions}</p>
          <p className="num mt-1 truncate text-[17px] font-semibold text-label-2 md:text-[19px]">
            {moneyShort(s.deductionsTotal)}
          </p>
        </div>
        <div>
          <p className="text-[11.5px] font-medium text-label-3">{t.summary.profit}</p>
          <p
            className={`num mt-1 truncate text-[17px] font-semibold md:text-[19px] ${
              s.sideProfit < 0 ? 'text-red' : s.sideProfit > 0 ? 'text-accent' : 'text-label'
            }`}
          >
            {moneyShort(s.sideProfit)}
          </p>
        </div>
      </div>
    </section>
  )

  const criticalBanners = (s.provisional.likely || needsBackup) && (
    <div className="space-y-3">
      {s.provisional.likely && (
        <Banner tone="yellow">
          {t.summary.provisional(
            moneyShort(rules.provisionalTax.ritThresholdCents),
            rules.provisionalTax.instalments,
            money(s.provisional.perInstalment),
          )}
          <InfoTip>{t.summary.provisionalInfo(moneyShort(rules.provisionalTax.ritThresholdCents))}</InfoTip>
        </Banner>
      )}
      {needsBackup && (
        <Banner tone="accent" action={{ label: t.summary.backupNow, onClick: () => void exportNow() }}>
          {t.summary.backupNudge}
        </Banner>
      )}
    </div>
  )

  const installBanner = !installed && !installDismissed && (
    <Banner tone="neutral" onDismiss={{ label: t.summary.dismiss, onClick: dismissInstall }}>
      <p className="font-medium text-label">{desktop ? t.summary.installNudgeDesktop : t.summary.installNudge}</p>
      <p className="mt-0.5 text-[12.5px] text-label-3">{desktop ? t.summary.installHowDesktop : t.summary.installHow}</p>
    </Banner>
  )

  const taxGroup = (
    <div className="flex h-full flex-col">
      <Group header={t.summary.details} className="flex-1">
        <Row
          label={
            <span className="whitespace-normal">
              {s.extraTaxDue < 0 ? t.summary.likelyRefund : t.summary.extraTax}
              <InfoTip>{t.summary.extraTaxInfo}</InfoTip>
            </span>
          }
          detail={<span className="text-label">{money(Math.abs(s.extraTaxDue))}</span>}
        />
        <Row
          label={
            <span className="whitespace-normal">
              {t.summary.accEstimate}
              <InfoTip>{t.summary.accInfo}</InfoTip>
            </span>
          }
          detail={<span className="text-label">{money(s.acc.amount)}</span>}
        />
        <div className="bg-surface-subtle/35">
          <Row
            label={<span className="font-semibold text-label">{t.summary.toPrepare}</span>}
            detail={<span className="font-semibold text-accent">{money(s.toPrepare)}</span>}
          />
        </div>
      </Group>
      {s.acc.refundPossible && <Footnote className="mt-2 text-left">{t.summary.accRefund}</Footnote>}
    </div>
  )

  const payeGroup = (
    <Group header={t.summary.salary}>
      <Row
        label={t.summary.paye}
        sub={s.payeIsEstimate ? t.summary.payeEstimated : undefined}
        detail={<span className="text-label">{money(s.paye)}</span>}
      />
      <div className="px-4 py-3 text-[13px] leading-5 text-label-2">
        {t.summary.marginal(percent(s.marginalRate), money(mulRate(10_000, s.marginalRate)))}
      </div>
    </Group>
  )

  const ir3Days = daysBetween(today, rules.ir3DueDate)
  const taxDays = daysBetween(today, rules.terminalTaxDate)

  const datesGroup = (
    <Group header={t.summary.deadlines}>
      <Row
        label={t.summary.ir3Due}
        sub={rules.ir3DueDate}
        detail={
          <span className="num inline-flex rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[12px] font-medium text-label">
            {t.summary.daysLeft(ir3Days)}
          </span>
        }
      />
      <Row
        label={t.summary.taxDue}
        sub={rules.terminalTaxDate}
        detail={
          <span className="num inline-flex rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[12px] font-medium text-label">
            {t.summary.daysLeft(taxDays)}
          </span>
        }
      />
    </Group>
  )

  if (desktop) {
    return (
      <Page title={t.summary.title} badge={t.common.taxYear(taxYear)} wide>
        {criticalBanners}
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">{hero}</div>
          <div className="lg:col-span-5">{taxGroup}</div>
        </div>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">{datesGroup}</div>
          <div className="lg:col-span-5">{payeGroup}</div>
        </div>
        {installBanner}
      </Page>
    )
  }

  return (
    <Page title={t.summary.title} badge={t.common.taxYear(taxYear)}>
      {criticalBanners}
      {hero}
      <section>
        <button
          type="button"
          onClick={() => setDetailsOpen((o) => !o)}
          aria-expanded={detailsOpen}
          className="mb-2 flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-border bg-card px-4 py-2.5 text-[13.5px] font-medium text-label-2 shadow-card transition-colors active:bg-card-pressed"
        >
          {t.summary.details}
          <ChevronDown className={`size-4 transition-transform ${detailsOpen ? 'rotate-180' : ''}`} strokeWidth={1.75} />
        </button>
        <AnimatePresence initial={false}>
          {detailsOpen && (
            <m.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={spring}
              className="overflow-hidden"
            >
              <div className="space-y-5 pt-2">
                {taxGroup}
                {payeGroup}
                {datesGroup}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </section>
      {installBanner}
      <Footnote>{t.disclaimer.short}</Footnote>
    </Page>
  )
}
