import { Plus, Trash2 } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { suggestSetAside } from '../calc'
import { centsToInput, Field, HeroMoneyInput, MoneyInput, parseMoney, Sheet, TextInput } from '../components/form'
import { CellInput, QuickRow, RowChevronCell, Table, TableEmpty, Td, Th, Tr } from '../components/table'
import { useToast } from '../components/toast'
import { Button, Footnote, Group, InfoTip, Page, Row } from '../components/ui'
import { useIncomes, useSettings, useSummaryInput } from '../db/hooks'
import { addIncome, deleteIncome, updateIncome } from '../db/repo'
import type { Income } from '../db/schema'
import { useI18n } from '../i18n'
import { currentTaxYear, defaultEntryDate } from '../lib/taxYear'
import { useIsDesktop } from '../lib/useIsDesktop'
import { platform } from '../platform'
import { rulesForDate } from '../tax-rules'

export function IncomePage() {
  const { t } = useI18n()
  const taxYear = currentTaxYear()
  const incomes = useIncomes(taxYear)
  const desktop = useIsDesktop()
  const [sheet, setSheet] = useState<{ editing: Income | null; key: number } | null>(null)
  const open = (editing: Income | null) => setSheet({ editing, key: Date.now() })

  return (
    <Page
      title={t.income.title}
      badge={t.common.taxYear(taxYear)}
      wide
      actions={
        <Button variant="secondary" onClick={() => open(null)}>
          <Plus className="size-3.5" strokeWidth={2} />
          {t.income.add}
        </Button>
      }
      mobileAction={
        <button
          type="button"
          aria-label={t.income.add}
          onClick={() => {
            platform.haptics.tap()
            open(null)
          }}
          className="flex size-11 cursor-pointer items-center justify-center rounded-full text-accent-text active:bg-fill"
        >
          <Plus className="size-6" strokeWidth={2.2} />
        </button>
      }
    >
      {desktop ? (
        <IncomeTable taxYear={taxYear} incomes={incomes} onEdit={open} />
      ) : (
        <IncomeList incomes={incomes} onEdit={open} />
      )}
      {sheet && <IncomeSheet key={sheet.key} taxYear={taxYear} editing={sheet.editing} onClose={() => setSheet(null)} />}
    </Page>
  )
}

function IncomeList({ incomes, onEdit }: { incomes: Income[]; onEdit: (i: Income) => void }) {
  const { t, money, date } = useI18n()
  if (incomes.length === 0) return <Footnote className="py-10">{t.income.empty}</Footnote>
  return (
    <Group>
      {incomes.map((i) => (
        <Row
          key={i.id}
          label={i.source || '—'}
          sub={`${date(i.date)}${i.taxSetAside ? ` · ${t.income.setAsideShort(money(i.taxSetAside))}` : ''}`}
          detail={<span className="font-semibold text-label">{money(i.nzdReceived + i.platformFees)}</span>}
          onClick={() => onEdit(i)}
        />
      ))}
    </Group>
  )
}

function IncomeTable({ taxYear, incomes, onEdit }: { taxYear: string; incomes: Income[]; onEdit: (i: Income) => void }) {
  const { t, money, date } = useI18n()
  const settings = useSettings()
  const summaryInput = useSummaryInput(taxYear)
  const amountRef = useRef<HTMLInputElement>(null)

  const [entryDate, setEntryDate] = useState(defaultEntryDate(taxYear))
  const [source, setSource] = useState<string | null>(null)
  const [nzd, setNzd] = useState('')
  const [setAside, setSetAside] = useState('')

  const nzdCents = parseMoney(nzd)
  const dateOk = Boolean(rulesForDate(entryDate))
  const suggestion =
    summaryInput && nzdCents !== undefined
      ? suggestSetAside(summaryInput, { date: entryDate, nzdReceived: nzdCents, platformFees: 0 })
      : undefined

  const submit = async () => {
    if (nzdCents === undefined || !dateOk) return
    await addIncome({
      date: entryDate,
      source: (source ?? settings.lastIncomeSource).trim(),
      nzdReceived: nzdCents,
      platformFees: 0,
      // Only what the user actually moved counts; the suggestion is a hint, never a default.
      taxSetAside: parseMoney(setAside) ?? 0,
      note: '',
    })
    // Keep date and source: batch entry from a statement usually repeats them.
    setNzd('')
    setSetAside('')
    amountRef.current?.focus()
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <Table
          minWidth="min-w-[41.25rem]"
          head={
            <>
              <Th className="w-[9.5rem]">{t.common.date}</Th>
              <Th>{t.income.source}</Th>
              <Th right className="w-[10.25rem]">{t.income.nzdReceived}</Th>
              <Th right className="w-[10.25rem]">{t.income.taxSetAsideShort}</Th>
              <Th className="w-[6rem]" />
            </>
          }
          foot={
            incomes.length > 0 && (
              <>
                <Td colSpan={2}>{t.common.total}</Td>
                <Td right>{money(sumOf(incomes, (i) => i.nzdReceived + i.platformFees))}</Td>
                <Td right muted>{money(sumOf(incomes, (i) => i.taxSetAside))}</Td>
                <Td />
              </>
            )
          }
        >
          <QuickRow>
            <td className="py-2.5 pr-2 pl-3">
              <CellInput type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} required />
            </td>
            <td className="px-2 py-2.5">
              <CellInput value={source ?? settings.lastIncomeSource} onChange={(e) => setSource(e.target.value)} />
            </td>
            <td className="px-2 py-2.5">
              <CellInput
                ref={amountRef}
                autoFocus
                inputMode="decimal"
                placeholder="$0.00"
                value={nzd}
                onChange={(e) => setNzd(e.target.value.replace(/[^\d.,]/g, ''))}
                className="num text-right"
              />
            </td>
            <td className="px-2 py-2.5">
              <CellInput
                inputMode="decimal"
                placeholder="$0.00"
                value={setAside}
                onChange={(e) => setSetAside(e.target.value.replace(/[^\d.,]/g, ''))}
                className="num text-right"
              />
            </td>
            <td className="py-2.5 pr-3 pl-2 text-right">
              <Button type="submit" variant="primary" size="sm" disabled={nzdCents === undefined || !dateOk}>
                {t.common.add} ↵
              </Button>
            </td>
          </QuickRow>
          {incomes.length === 0 ? (
            <TableEmpty colSpan={5} message={t.income.emptyDesktop} />
          ) : (
            incomes.map((i) => (
              <Tr key={i.id} onClick={() => onEdit(i)}>
                <Td muted className="num whitespace-nowrap">{date(i.date)}</Td>
                <Td>
                  <span className="font-medium text-label">{i.source || '—'}</span>
                  {i.note && <span className="ml-2 text-[0.75rem] text-label-3">{i.note}</span>}
                </Td>
                <Td right className="font-medium">{money(i.nzdReceived + i.platformFees)}</Td>
                <Td right muted>{money(i.taxSetAside)}</Td>
                <RowChevronCell />
              </Tr>
            ))
          )}
        </Table>
      </form>

      {!dateOk ? (
        <p className="px-1 text-[0.8125rem] font-medium text-red">{t.common.unsupportedYear}</p>
      ) : suggestion !== undefined && suggestion > 0 ? (
        <div className="inline-flex items-center gap-2 rounded-[0.5rem] border border-accent-border bg-accent-soft px-3 py-1.5 text-[0.8125rem] font-medium text-accent-text">
          <span className="size-1.5 rounded-full bg-accent" />
          {t.income.suggestion(money(suggestion))}
        </div>
      ) : (
        <p className="px-1 text-[0.75rem] text-label-3">{t.income.quickHint}</p>
      )}
    </div>
  )
}

function sumOf<T>(items: readonly T[], f: (x: T) => number): number {
  return items.reduce((a, x) => a + f(x), 0)
}

function IncomeSheet({ taxYear, editing, onClose }: { taxYear: string; editing: Income | null; onClose: () => void }) {
  const { t, money } = useI18n()
  const toast = useToast()
  const settings = useSettings()
  const desktop = useIsDesktop()
  const summaryInput = useSummaryInput(taxYear)
  const [open, setOpen] = useState(true)
  const close = () => {
    setOpen(false)
    setTimeout(onClose, 260)
  }

  const initialNzd = centsToInput(editing?.nzdReceived)
  const initialDate = editing?.date ?? defaultEntryDate(taxYear)
  const initialSource = editing?.source ?? settings.lastIncomeSource
  const initialUsd = centsToInput(editing?.foreignAmount)
  const initialFees = centsToInput(editing?.platformFees)
  const initialNote = editing?.note ?? ''
  const initialSetAside = centsToInput(editing?.taxSetAside)

  const [nzd, setNzd] = useState(initialNzd)
  const [entryDate, setEntryDate] = useState(initialDate)
  const [source, setSource] = useState(initialSource)
  const [usd, setUsd] = useState(initialUsd)
  const [fees, setFees] = useState(initialFees)
  const [note, setNote] = useState(initialNote)
  const [setAside, setSetAside] = useState(initialSetAside)
  const [showMore, setShowMore] = useState(
    Boolean(editing && (editing.foreignAmount || editing.platformFees || editing.note)),
  )

  const dirty =
    nzd !== initialNzd ||
    entryDate !== initialDate ||
    source !== initialSource ||
    usd !== initialUsd ||
    fees !== initialFees ||
    note !== initialNote ||
    setAside !== initialSetAside

  const nzdCents = parseMoney(nzd)
  const feeCents = parseMoney(fees) ?? 0
  const dateOk = Boolean(rulesForDate(entryDate))

  const suggestion = useMemo(() => {
    if (!summaryInput || nzdCents === undefined) return undefined
    const others = { ...summaryInput, incomes: summaryInput.incomes.filter((i) => i.id !== editing?.id) }
    return suggestSetAside(others, { date: entryDate, nzdReceived: nzdCents, platformFees: feeCents })
  }, [summaryInput, nzdCents, feeCents, entryDate, editing?.id])

  const save = async () => {
    if (nzdCents === undefined || !dateOk) return
    const usdCents = parseMoney(usd)
    const draft = {
      date: entryDate,
      source: source.trim(),
      nzdReceived: nzdCents,
      platformFees: feeCents,
      taxSetAside: parseMoney(setAside) ?? 0,
      note: note.trim(),
      ...(usdCents ? { foreignAmount: usdCents, foreignCurrency: 'USD' } : {}),
    }
    if (editing) await updateIncome(editing.id, draft)
    else await addIncome(draft)
    close()
  }

  const remove = async () => {
    if (!editing) return
    const undo = await deleteIncome(editing.id)
    close()
    toast(t.common.deleted, { label: t.common.undo, onClick: () => void undo() })
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => !o && close()}
      title={editing ? t.income.edit : t.income.add}
      onSave={() => void save()}
      saveDisabled={nzdCents === undefined || !dateOk}
      dirty={dirty}
      footerLeft={
        editing && (
          <Button variant="ghost" onClick={() => void remove()} className="text-red hover:bg-red-soft hover:text-red">
            <Trash2 className="size-3.5" strokeWidth={1.75} />
            {t.common.delete}
          </Button>
        )
      }
    >
      <HeroMoneyInput label={t.income.nzdReceived} value={nzd} onChange={setNzd} autoFocus={!editing} />

      {!editing && suggestion !== undefined && (
        <div className="-mt-2 flex justify-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-[0.8125rem] font-medium text-accent-text">
            {suggestion > 0 ? t.income.suggestion(money(suggestion)) : t.income.noSuggestion}
          </p>
        </div>
      )}

      <Group footer={!dateOk ? <span className="text-red">{t.common.unsupportedYear}</span> : undefined}>
        <Field label={t.income.taxSetAside}>
          <MoneyInput value={setAside} onChange={setSetAside} />
        </Field>
        <Field label={t.common.date}>
          <TextInput type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} required />
        </Field>
        <Field label={t.income.source}>
          <TextInput value={source} onChange={(e) => setSource(e.target.value)} />
        </Field>
      </Group>

      {showMore ? (
        <Group>
          <Field label={t.income.foreignAmount}>
            <MoneyInput value={usd} onChange={setUsd} placeholder={t.common.optional} />
          </Field>
          <Field
            label={
              <>
                {t.income.platformFees}
                <InfoTip>{t.income.platformFeesInfo}</InfoTip>
              </>
            }
          >
            <MoneyInput value={fees} onChange={setFees} />
          </Field>
          <Field label={t.common.note}>
            <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.common.optional} />
          </Field>
        </Group>
      ) : (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => setShowMore(true)}>
            {t.common.moreOptions}
          </Button>
        </div>
      )}

      {editing && !desktop && (
        <Group>
          <Row label={t.common.delete} tone="red" onClick={() => void remove()} />
        </Group>
      )}
    </Sheet>
  )
}
