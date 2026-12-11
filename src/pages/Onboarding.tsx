import { AnimatePresence, m } from 'motion/react'
import { useState } from 'react'
import { parseMoney } from '../components/form'
import { LanguageToggle } from '../components/LanguageToggle'
import { spring } from '../components/ui'
import { saveTaxYear, updateSettings } from '../db/repo'
import { useI18n } from '../i18n'
import { currentTaxYear } from '../lib/taxYear'

/** First launch: disclaimer → salary → done. */
export function Onboarding({ disclaimerAccepted }: { disclaimerAccepted: boolean }) {
  const { t } = useI18n()
  const [step, setStep] = useState<'disclaimer' | 'salary'>(disclaimerAccepted ? 'salary' : 'disclaimer')
  const [salary, setSalary] = useState('')
  const salaryCents = parseMoney(salary)

  const finish = async () => {
    if (salaryCents === undefined) return
    await saveTaxYear({ id: currentTaxYear(), estimatedSalary: salaryCents })
    await updateSettings({ onboarded: true })
  }

  return (
    <div className="min-h-dvh bg-bg md:flex md:items-center md:justify-center md:bg-[radial-gradient(ellipse_at_top,var(--accent-soft),transparent_52%)] md:p-6">
      <div className="pt-safe mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] md:min-h-0 md:w-[448px] md:rounded-[16px] md:bg-card md:p-8 md:shadow-elevated">
        <div className="mb-8 flex items-center justify-between pt-6 md:pt-0">
          <div className="flex items-center gap-2.5">
            <img src="./icon.svg" alt="" className="size-7 rounded-[7px] shadow-[0_1px_2px_rgb(0_0_0/0.15)]" />
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-label">{t.appName}</span>
            <span className="num rounded-md border border-border bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-label-3">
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
                  <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-label md:text-[26px]">
                    {t.disclaimer.title}
                  </h1>
                  <div className="mt-4 space-y-3 text-[14px] leading-[22px] text-label-2">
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
                  void finish()
                }}
              >
                <div className="flex-1 md:flex-none md:pb-8">
                  <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-label md:text-[26px]">
                    {t.onboarding.salaryTitle}
                  </h1>
                  <p className="mt-2.5 text-[14px] leading-[22px] text-label-2">{t.onboarding.salaryBody}</p>

                  <label className="mt-6 block">
                    <span className="mb-1.5 block text-[12.5px] font-medium text-label-2">{t.onboarding.salaryLabel}</span>
                    <div className="flex h-11 items-center rounded-[10px] border border-border bg-bg/70 px-3.5 shadow-[var(--shadow-control)] transition duration-150 hover:border-border-strong focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/15">
                      <span className="pointer-events-none mr-1.5 select-none text-[16px] font-medium text-label-3">$</span>
                      <input
                        inputMode="decimal"
                        autoComplete="off"
                        autoFocus
                        placeholder="0.00"
                        value={salary}
                        onChange={(e) => setSalary(e.target.value.replace(/[^\d.,]/g, ''))}
                        className="num w-full bg-transparent text-[17px] font-medium text-label outline-none placeholder:text-label-4"
                      />
                    </div>
                  </label>
                </div>
                <PrimaryButton type="submit" disabled={salaryCents === undefined}>
                  {t.onboarding.start}
                </PrimaryButton>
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
      className="h-10 w-full cursor-pointer rounded-[9px] bg-accent text-[14.5px] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(0_0_0/0.12)] transition-colors hover:bg-accent-hover disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </m.button>
  )
}
