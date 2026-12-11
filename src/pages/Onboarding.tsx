import { AnimatePresence, m } from 'motion/react'
import { useState } from 'react'
import { parseMoney } from '../components/form'
import { LanguageToggle } from '../components/LanguageToggle'
import { spring } from '../components/ui'
import { saveTaxYear, updateSettings } from '../db/repo'
import { useI18n } from '../i18n'
import { currentTaxYear } from '../lib/taxYear'

/** First launch: disclaimer → salary (optional) → done. */
export function Onboarding({ disclaimerAccepted }: { disclaimerAccepted: boolean }) {
  const { t } = useI18n()
  const [step, setStep] = useState<'disclaimer' | 'salary'>(disclaimerAccepted ? 'salary' : 'disclaimer')
  const [salary, setSalary] = useState('')
  const salaryCents = parseMoney(salary)

  const finish = async (cents: number) => {
    await saveTaxYear({ id: currentTaxYear(), estimatedSalary: cents })
    await updateSettings({ onboarded: true })
  }

  return (
    <div className="min-h-dvh bg-bg md:flex md:items-center md:justify-center md:bg-[radial-gradient(ellipse_at_top,var(--accent-soft),transparent_52%)] md:p-6">
      <div className="pt-safe mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:min-h-0 md:w-[28rem] md:rounded-[1rem] md:bg-card md:p-8 md:shadow-elevated">
        <div className="mb-8 flex items-center justify-between pt-6 md:pt-0">
          <div className="flex items-center gap-2.5">
            <img src="./icon.svg" alt="" className="size-7 rounded-[0.4375rem] shadow-[0_1px_2px_rgb(0_0_0/0.15)]" />
            <span className="text-[0.9375rem] font-semibold tracking-[-0.02em] text-label">{t.appName}</span>
            <span className="num rounded-md border border-border bg-surface-subtle px-1.5 py-0.5 text-[0.75rem] font-medium text-label-2">
              {step === 'disclaimer' ? '1 / 2' : '2 / 2'}
            </span>
          </div>
          <LanguageToggle />
        </div>

        <AnimatePresence mode="wait">
          <m.div
            key={step}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={spring}
            className="flex flex-1 flex-col"
          >
            {step === 'disclaimer' ? (
              <>
                <div className="flex-1 md:flex-none md:pb-8">
                  <h1 className="text-[1.5rem] leading-[1.875rem] font-semibold tracking-[-0.02em] text-label md:text-[1.625rem]">
                    {t.disclaimer.title}
                  </h1>
                  <div className="mt-4 space-y-3 text-[1rem] leading-[1.5rem] text-label-2 md:text-[0.875rem] md:leading-[1.375rem]">
                    {t.disclaimer.body.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </div>
                <PrimaryButton
                  onClick={() => {
                    void updateSettings({ disclaimerAccepted: true })
                    setStep('salary')
                  }}
                >
                  {t.disclaimer.accept}
                </PrimaryButton>
              </>
            ) : (
              <form
                className="flex flex-1 flex-col"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (salaryCents !== undefined) void finish(salaryCents)
                }}
              >
                <div className="flex-1 md:flex-none md:pb-8">
                  <h1 className="text-[1.5rem] leading-[1.875rem] font-semibold tracking-[-0.02em] text-label md:text-[1.625rem]">
                    {t.onboarding.salaryTitle}
                  </h1>
                  <p className="mt-2.5 text-[1rem] leading-[1.5rem] text-label-2 md:text-[0.875rem] md:leading-[1.375rem]">
                    {t.onboarding.salaryBody}
                  </p>

                  <label className="mt-6 block">
                    <span className="mb-1.5 block text-[0.875rem] font-medium text-label-2 md:text-[0.8125rem]">
                      {t.onboarding.salaryLabel}
                    </span>
                    <div className="flex h-11 items-center rounded-[0.625rem] border border-border bg-bg/70 px-3.5 shadow-[var(--shadow-control)] transition duration-150 hover:border-border-strong focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/20">
                      <span className="pointer-events-none mr-1.5 select-none text-[1rem] font-medium text-label-3">$</span>
                      <input
                        inputMode="decimal"
                        autoComplete="off"
                        autoFocus
                        placeholder="0.00"
                        value={salary}
                        onChange={(e) => setSalary(e.target.value.replace(/[^\d.,]/g, ''))}
                        className="num w-full bg-transparent text-[1.0625rem] font-medium text-label outline-none placeholder:text-label-4"
                      />
                    </div>
                  </label>
                </div>
                <div className="space-y-2.5">
                  <PrimaryButton type="submit" disabled={salaryCents === undefined}>
                    {t.onboarding.start}
                  </PrimaryButton>
                  <button
                    type="button"
                    onClick={() => void finish(0)}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[0.5625rem] text-[0.9375rem] font-medium text-label-2 transition-colors hover:bg-fill hover:text-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 md:min-h-0 md:h-9 md:text-[0.875rem]"
                  >
                    {t.onboarding.skipSalary}
                  </button>
                </div>
              </form>
            )}
          </m.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled,
}: {
  children: string
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
}) {
  return (
    <m.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      whileTap={{ scale: 0.98 }}
      transition={spring}
      className="min-h-11 w-full cursor-pointer rounded-[0.5625rem] bg-accent-fill text-[1rem] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.14)] transition-colors hover:bg-accent-fill-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 disabled:pointer-events-none disabled:opacity-40 md:min-h-0 md:h-10 md:text-[0.9375rem]"
    >
      {children}
    </m.button>
  )
}
