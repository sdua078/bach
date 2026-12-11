import { Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { mulRate } from '../calc'
import {
  centsToInput,
  Field,
  HeroMoneyInput,
  parseMoney,
  PercentSlider,
  SelectInput,
  Sheet,
  TextInput,
} from '../components/form'
import { CellInput, CellSelect, QuickRow, RowChevronCell, Table, TableEmpty, Td, Th, Tr } from '../components/table'
import { useToast } from '../components/toast'
import { Button, Footnote, Group, Page, Row } from '../components/ui'
import { useExpenses, useSettings } from '../db/hooks'
import { addExpense, defaultBusinessUse, deleteExpense, updateExpense } from '../db/repo'
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory } from '../db/schema'
import { useI18n } from '../i18n'
import { currentTaxYear, defaultEntryDate } from '../lib/taxYear'
import { useIsDesktop } from '../lib/useIsDesktop'
import { platform } from '../platform'
import { rulesForDate } from '../tax-rules'

export function ExpensesPage() {
  const { t } = useI18n()
  const taxYear = currentTaxYear()
  const expenses = useExpenses(taxYear)
  const desktop = useIsDesktop()
  const [sheet, setSheet] = useState<{ editing: Expense | null; key: number } | null>(null)
  const open = (editing: Expense | null) => setSheet({ editing, key: Date.now() })

  return (
    <Page
      title={t.expenses.title}
      badge={t.common.taxYear(taxYear)}
      wide
      actions={
        <Button variant="secondary" onClick={() => open(null)}>
          <Plus className="size-3.5" strokeWidth={2} />
          {t.expenses.add}
        </Button>
      }
      mobileAction={
        <button
          type="button"
          aria-label={t.expenses.add}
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
        <ExpenseTable taxYear={taxYear} expenses={expenses} onEdit={open} />
      ) : (
        <ExpenseList expenses={expenses} onEdit={open} />
      )}
      {sheet && (
        <ExpenseSheet key={sheet.key} taxYear={taxYear} editing={sheet.editing} onClose={() => setSheet(null)} />
      )}
    </Page>
  )
}

function ExpenseList({ expenses, onEdit }: { expenses: Expense[]; onEdit: (e: Expense) => void }) {
  const { t, money, date, percent } = useI18n()
  if (expenses.length === 0) return <Footnote className="py-10">{t.expenses.empty}</Footnote>
  return (
    <Group>
      {expenses.map((e) => (
        <Row
          key={e.id}
          label={e.item || t.expenses.categories[e.category]}
          sub={`${date(e.date)} · ${t.expenses.categories[e.category]}${e.businessUse < 1 ? ` · ${percent(e.businessUse)}` : ''}`}
          detail={<span className="font-semibold text-label">{money(mulRate(e.amount, e.businessUse))}</span>}
          onClick={() => onEdit(e)}
        />
      ))}
    </Group>
  )
}

function ExpenseTable({
  taxYear,
  expenses,
  onEdit,
}: {
  taxYear: string
  expenses: Expense[]
  onEdit: (e: Expense) => void
}) {
  const { t, money, date, percent } = useI18n()
  const settings = useSettings()
  const itemRef = useRef<HTMLInputElement>(null)

  const [entryDate, setEntryDate] = useState(defaultEntryDate(taxYear))
  const [item, setItem] = useState('')
  const [category, setCategory] = useState<ExpenseCategory>('software')
  const [amount, setAmount] = useState('')
  // Follows the remembered share for the chosen category until typed over.
  const [usePct, setUsePct] = useState<string | null>(null)

  const amountCents = parseMoney(amount)
  const use = usePct === null ? defaultBusinessUse(settings, category) : Math.min(100, Number(usePct) || 0) / 100
  const dateOk = Boolean(rulesForDate(entryDate))
  const valid = amountCents !== undefined && item.trim() !== '' && dateOk

  const submit = async () => {
    if (!valid) return
    await addExpense({ date: entryDate, item: item.trim(), category, amount: amountCents, businessUse: use, note: '' })
    setItem('')
    setAmount('')
    setUsePct(null)
    itemRef.current?.focus()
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
          minWidth="min-w-[51.25rem]"
          head={
            <>
              <Th className="w-[9.25rem]">{t.common.date}</Th>
              <Th>{t.expenses.item}</Th>
              <Th className="w-[11.875rem]">{t.expenses.category}</Th>
              <Th right className="w-[7.75rem]">{t.expenses.amount}</Th>
              <Th right className="w-[6rem]">{t.expenses.businessUseShort}</Th>
              <Th right className="w-[7.75rem]">{t.expenses.deductibleCol}</Th>
              <Th className="w-[6rem]" />
            </>
          }
          foot={
            expenses.length > 0 && (
              <>
                <Td colSpan={3}>{t.common.total}</Td>
                <Td right muted>{money(expenses.reduce((a, e) => a + e.amount, 0))}</Td>
                <Td />
                <Td right>{money(expenses.reduce((a, e) => a + mulRate(e.amount, e.businessUse), 0))}</Td>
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
              <CellInput
                ref={itemRef}
                autoFocus
                value={item}
                placeholder={t.expenses.itemPlaceholder}
                onChange={(e) => setItem(e.target.value)}
              />
            </td>
            <td className="px-2 py-2.5">
              <CellSelect value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t.expenses.categories[c]}
                  </option>
                ))}
              </CellSelect>
            </td>
            <td className="px-2 py-2.5">
              <CellInput
                inputMode="decimal"
                placeholder="$0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
                className="num text-right"
              />
            </td>
            <td className="px-2 py-2.5">
              <div className="relative">
                <CellInput
                  inputMode="numeric"
                  value={usePct ?? String(Math.round(use * 100))}
                  onChange={(e) => setUsePct(e.target.value.replace(/[^\d]/g, ''))}
                  className="num pr-6 text-right"
                />
                <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[0.75rem] text-label-3">
                  %
                </span>
              </div>
            </td>
            <td className="num px-4 py-2.5 text-right text-[0.8125rem] font-medium text-label-2">
              {amountCents !== undefined ? money(mulRate(amountCents, use)) : '—'}
            </td>
            <td className="py-2.5 pr-3 pl-2 text-right">
              <Button type="submit" variant="primary" size="sm" disabled={!valid}>
                {t.common.add} ↵
              </Button>
            </td>
          </QuickRow>
          {expenses.length === 0 ? (
            <TableEmpty colSpan={7} message={t.expenses.emptyDesktop} />
          ) : (
            expenses.map((e) => (
              <Tr key={e.id} onClick={() => onEdit(e)}>
                <Td muted className="num whitespace-nowrap">{date(e.date)}</Td>
                <Td className="font-medium">{e.item}</Td>
                <Td>
                  <span className="inline-flex rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[0.75rem] text-label-2">
                    {t.expenses.categories[e.category]}
                  </span>
                </Td>
                <Td right muted>{money(e.amount)}</Td>
                <Td right muted>{percent(e.businessUse)}</Td>
                <Td right className="font-medium">{money(mulRate(e.amount, e.businessUse))}</Td>
                <RowChevronCell />
              </Tr>
            ))
          )}
        </Table>
      </form>
      <div className="space-y-1 px-1 text-[0.75rem] leading-[1.125rem] text-label-3">
        <p>{!dateOk ? <span className="font-medium text-red">{t.common.unsupportedYear}</span> : t.expenses.quickHint}</p>
        <p>{t.expenses.businessUseInfo}</p>
      </div>
    </div>
  )
}

function ExpenseSheet({ taxYear, editing, onClose }: { taxYear: string; editing: Expense | null; onClose: () => void }) {
  const { t, money } = useI18n()
  const toast = useToast()
  const settings = useSettings()
  const desktop = useIsDesktop()
  const [open, setOpen] = useState(true)
  const close = () => {
    setOpen(false)
    setTimeout(onClose, 260)
  }

  const initialAmount = centsToInput(editing?.amount)
  const initialItem = editing?.item ?? ''
  const initialCategory: ExpenseCategory = editing?.category ?? 'software'
  const initialBusinessUse = editing?.businessUse ?? null
  const initialDate = editing?.date ?? defaultEntryDate(taxYear)
  const initialNote = editing?.note ?? ''

  const [amount, setAmount] = useState(initialAmount)
  const [item, setItem] = useState(initialItem)
  const [category, setCategory] = useState<ExpenseCategory>(initialCategory)
  const [businessUse, setBusinessUse] = useState<number | null>(initialBusinessUse)
  const [entryDate, setEntryDate] = useState(initialDate)
  const [note, setNote] = useState(initialNote)

  const dirty =
    amount !== initialAmount ||
    item !== initialItem ||
    category !== initialCategory ||
    businessUse !== initialBusinessUse ||
    entryDate !== initialDate ||
    note !== initialNote

  // Follows the remembered share for the chosen category until the user moves the slider.
  const use = businessUse ?? defaultBusinessUse(settings, category)
  const amountCents = parseMoney(amount)
  const dateOk = Boolean(rulesForDate(entryDate))
  const valid = amountCents !== undefined && item.trim() !== '' && dateOk

  const save = async () => {
    if (!valid) return
    const draft = { date: entryDate, item: item.trim(), category, amount: amountCents, businessUse: use, note: note.trim() }
    if (editing) await updateExpense(editing.id, draft)
    else await addExpense(draft)
    close()
  }

  const remove = async () => {
    if (!editing) return
    const undo = await deleteExpense(editing.id)
    close()
    toast(t.common.deleted, { label: t.common.undo, onClick: () => void undo() })
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => !o && close()}
      title={editing ? t.expenses.edit : t.expenses.add}
      onSave={() => void save()}
      saveDisabled={!valid}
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
      <HeroMoneyInput label={t.expenses.amount} value={amount} onChange={setAmount} autoFocus={!editing} />
      {amountCents !== undefined && (
        <div className="-mt-2 flex justify-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-[0.8125rem] font-medium text-accent-text">
            {t.expenses.deductible(money(mulRate(amountCents, use)))}
          </p>
        </div>
      )}

      <Group>
        <Field label={t.expenses.item}>
          <TextInput value={item} onChange={(e) => setItem(e.target.value)} placeholder={t.expenses.itemPlaceholder} />
        </Field>
        <Field label={t.expenses.category}>
          <SelectInput value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t.expenses.categories[c]}
              </option>
            ))}
          </SelectInput>
        </Field>
      </Group>

      <Group footer={t.expenses.businessUseInfo}>
        <PercentSlider label={t.expenses.businessUse} value={use} onChange={setBusinessUse} />
      </Group>

      <Group footer={!dateOk ? <span className="text-red">{t.common.unsupportedYear}</span> : undefined}>
        <Field label={t.common.date}>
          <TextInput type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} required />
        </Field>
        <Field label={t.common.note}>
          <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.common.optional} />
        </Field>
      </Group>

      {editing && !desktop && (
        <Group>
          <Row label={t.common.delete} tone="red" onClick={() => void remove()} />
        </Group>
      )}
    </Sheet>
  )
}
