import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { centsToInput, Field, MoneyInput, parseMoney, SelectInput, TextInput } from '../components/form'
import { useToast } from '../components/toast'
import { ConfirmDialog, Footnote, Group, InfoTip, Page, Row } from '../components/ui'
import { useSettings } from '../db/hooks'
import { clearAll, getTaxYear, saveTaxYear, updateSettings } from '../db/repo'
import type { TaxYear } from '../db/schema'
import { useI18n } from '../i18n'
import { useBackup } from '../lib/backup'
import { currentTaxYear } from '../lib/taxYear'
import { platform } from '../platform'
import { getRules } from '../tax-rules'

export function SettingsPage() {
  const { t } = useI18n()
  const taxYear = currentTaxYear()
  const year = useLiveQuery(() => getTaxYear(taxYear), [taxYear])

  return (
    <Page title={t.settings.title} wide>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {year && <TaxSettings year={year} />}
          <LanguageSettings />
        </div>
        <div className="space-y-6">
          <DataSettings />
          <About />
        </div>
      </div>
    </Page>
  )
}

function TaxSettings({ year }: { year: TaxYear }) {
  const { t } = useI18n()
  const rules = getRules(year.id)!
  const [salary, setSalary] = useState(centsToInput(year.estimatedSalary))
  const [paye, setPaye] = useState(centsToInput(year.payeWithheld))
  // Shown as $ per $100, the way the ACC invoice prints it.
  const [workLevy, setWorkLevy] = useState(
    year.workLevyRate === undefined ? '' : String(+(year.workLevyRate * 100).toFixed(4)),
  )

  const save = (patch: Partial<TaxYear>) => void saveTaxYear({ ...year, ...patch })

  return (
    <Group header={t.settings.tax} footer={t.common.taxYear(year.id)}>
      <Field label={t.settings.salary}>
        <MoneyInput
          value={salary}
          onChange={(v) => {
            setSalary(v)
            save({ estimatedSalary: parseMoney(v) ?? 0 })
          }}
        />
      </Field>
      <Field
        label={
          <span className="whitespace-normal">
            {t.settings.payeActual}
            <InfoTip>{t.settings.payeActualInfo}</InfoTip>
          </span>
        }
      >
        <MoneyInput
          value={paye}
          placeholder={t.common.optional}
          onChange={(v) => {
            setPaye(v)
            const { payeWithheld: _, ...rest } = year
            const cents = parseMoney(v)
            void saveTaxYear(cents === undefined ? rest : { ...rest, payeWithheld: cents })
          }}
        />
      </Field>
      <Field
        label={
          <span className="whitespace-normal">
            {t.settings.workLevy}
            <InfoTip>{t.settings.workLevyInfo(`$${(rules.acc.defaultWorkLevyRate * 100).toFixed(2)}`)}</InfoTip>
          </span>
        }
      >
        <TextInput
          inputMode="decimal"
          placeholder={`$${(rules.acc.defaultWorkLevyRate * 100).toFixed(2)}`}
          value={workLevy}
          onChange={(e) => {
            const v = e.target.value.replace(/[^\d.]/g, '')
            setWorkLevy(v)
            const { workLevyRate: _, ...rest } = year
            const n = Number(v)
            void saveTaxYear(v === '' || !Number.isFinite(n) ? rest : { ...rest, workLevyRate: Math.min(1, n / 100) })
          }}
        />
      </Field>
    </Group>
  )
}

function LanguageSettings() {
  const { t } = useI18n()
  const settings = useSettings()
  return (
    <Group header={t.settings.language}>
      <Field label={t.settings.language}>
        <SelectInput
          value={settings.locale ?? 'system'}
          onChange={(e) => {
            const v = e.target.value
            void updateSettings({ locale: v === 'en' || v === 'zh' ? v : undefined })
          }}
        >
          <option value="system">{t.settings.languageSystem}</option>
          <option value="en">English</option>
          <option value="zh">简体中文</option>
        </SelectInput>
      </Field>
    </Group>
  )
}

function DataSettings() {
  const { t, dateTime } = useI18n()
  const settings = useSettings()
  const toast = useToast()
  const { exportNow, pickImportFile, pendingImport, confirmImport, cancelImport } = useBackup()
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [clearStep, setClearStep] = useState<0 | 1 | 2>(0)

  useEffect(() => {
    void platform.storage.isPersisted().then(setPersisted)
  }, [])

  const confirmClear = async () => {
    if (clearStep === 1) {
      setClearStep(2)
      return
    }
    setClearStep(0)
    await clearAll()
    toast(t.common.deleted)
  }

  return (
    <>
      <Group
        header={t.settings.data}
        footer={
          <>
            {settings.lastExportAt ? t.settings.lastExport(dateTime(settings.lastExportAt)) : t.settings.neverExported}
            {persisted !== null && <> · {persisted ? t.settings.storagePersisted : t.settings.storageNotPersisted}</>}
          </>
        }
      >
        <Row label={t.settings.export} tone="accent" onClick={() => void exportNow()} />
        <Row label={t.settings.import} tone="accent" onClick={() => void pickImportFile()} />
        <Row label={t.settings.clear} tone="red" onClick={() => setClearStep(1)} />
      </Group>

      <ConfirmDialog
        open={pendingImport !== null}
        title={t.settings.import}
        message={pendingImport ? t.settings.importConfirm(pendingImport.count) : ''}
        confirmLabel={t.settings.importReplace}
        cancelLabel={t.common.cancel}
        confirmVariant="danger"
        onConfirm={() => void confirmImport()}
        onCancel={cancelImport}
      />

      <ConfirmDialog
        open={clearStep > 0}
        title={t.settings.clear}
        message={clearStep === 1 ? t.settings.clearConfirm1 : t.settings.clearConfirm2}
        confirmLabel={clearStep === 1 ? t.common.continue : t.settings.clear}
        cancelLabel={t.common.cancel}
        confirmVariant={clearStep === 1 ? 'secondary' : 'danger'}
        onConfirm={() => void confirmClear()}
        onCancel={() => setClearStep(0)}
      />
    </>
  )
}

function About() {
  const { t } = useI18n()
  const rules = getRules(currentTaxYear())!
  return (
    <>
      <Group header={t.settings.sources}>
        {rules.sources.map((url) => (
          <Row key={url} href={url} label={url.replace(/^https:\/\/(www\.)?/, '')} />
        ))}
      </Group>
      <Footnote className="text-left">
        {t.appName} · {t.settings.version(__APP_VERSION__)} — {t.disclaimer.short}
      </Footnote>
    </>
  )
}
