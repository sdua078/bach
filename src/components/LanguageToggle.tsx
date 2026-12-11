import { updateSettings } from '../db/repo'
import { useI18n, type Locale } from '../i18n'

const OPTIONS: { value: Locale; label: string }[] = [
  { value: 'zh', label: '中文' },
  { value: 'en', label: 'EN' },
]

/** Segmented 中文 / EN switch. Picking one overrides the system language. */
export function LanguageToggle() {
  const { locale } = useI18n()
  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className="inline-flex rounded-[0.5rem] border border-border bg-surface-subtle p-0.5 text-[0.75rem] font-medium"
    >
      {OPTIONS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={locale === value}
          onClick={() => void updateSettings({ locale: value })}
          className={`min-h-8 cursor-pointer rounded-[0.375rem] px-3 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 md:min-h-0 md:h-[1.625rem] md:px-2.5 ${
            locale === value
              ? 'bg-card text-label shadow-[0_1px_2px_rgb(0_0_0/0.08)]'
              : 'text-label-2 hover:text-label'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
