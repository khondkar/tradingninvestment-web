import { createContext, useContext, useId, useRef, useState, type ReactNode } from 'react'
import { amountLabel, defaultAmount, parseAmount } from './amount'
import { embedView, isReturnLink } from './rollingEmbed'

type Investment = { amount: number; setAmount: (value: number) => void }
const Context = createContext<Investment | null>(null)

export function InvestmentProvider({ children }: { children: ReactNode }) {
  const [amount, setAmount] = useState(() => isReturnLink() || (typeof window !== 'undefined' && location.hash === '#missed-market-days')
    ? embedView(window.location.search).amount ?? defaultAmount : defaultAmount)
  return <Context.Provider value={{amount, setAmount}}>{children}</Context.Provider>
}

// Standalone charts and existing embeds do not mount the article provider.
export function useInvestment(initial = defaultAmount) {
  const shared = useContext(Context)
  const [amount, setAmount] = useState(initial)
  return shared ?? {amount, setAmount}
}

export function InvestmentField({ amount, setAmount }: Investment) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const previous = useRef(amount)
  const shown = draft ?? amountLabel(amount).slice(1)
  const invalid = draft !== null && parseAmount(draft) === null
  return <div className="mr-invest-field">
    <label className="mr-field-label" htmlFor={id}>Starting investment</label>
    <label className="mr-amount-box" data-wide={shown.length > 9} htmlFor={id}>
      <span aria-hidden="true">$</span>
      <input id={id} type="text" inputMode="decimal" autoComplete="off" spellCheck={false}
        value={shown}
        aria-invalid={invalid} aria-describedby={invalid ? id + '-error' : undefined}
        onFocus={event => {
          previous.current = amount
          event.currentTarget.select()
        }}
        onChange={event => {
          let text = event.target.value.replace(/^\s*\$\s*/, '')
          if (draft === null && shown.includes(',') && text.length <= shown.length + 1 && text.includes(',')) {
            text = text.replaceAll(',', '')
          }
          setDraft(text)
          const value = parseAmount(text)
          if (value !== null) setAmount(value)
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') { setAmount(previous.current); event.currentTarget.blur() }
          if (event.key === 'Enter' && !invalid) event.currentTarget.blur()
        }}
        onBlur={() => setDraft(null)}
      />
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m4 15 12-12a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1 1-6Zm10-10 5 5"/>
      </svg>
    </label>
    {invalid && <small id={id+'-error'} role="status">Enter $1 to $1 billion, with up to two decimal places.</small>}
  </div>
}
