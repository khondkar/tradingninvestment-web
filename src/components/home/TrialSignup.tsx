import { trialEvent } from './miniLabEvents'
import { requestPage } from './homeLinks'
import { useEffect, useRef, useState, type FormEvent } from 'react'

const trialApi = (
  import.meta.env.VITE_MINI_LAB_API_URL || 'https://quant-ai-agent.onrender.com'
).replace(/\/$/, '')
const inboxes = new Map([
  ['gmail.com', ['Gmail', 'https://mail.google.com/']],
  ['googlemail.com', ['Gmail', 'https://mail.google.com/']],
  ['outlook.com', ['Outlook', 'https://outlook.live.com/mail/']],
  ['hotmail.com', ['Outlook', 'https://outlook.live.com/mail/']],
  ['live.com', ['Outlook', 'https://outlook.live.com/mail/']],
  ['yahoo.com', ['Yahoo Mail', 'https://mail.yahoo.com/']],
  ['icloud.com', ['iCloud Mail', 'https://www.icloud.com/mail/']],
  ['mail.com', ['mail.com', 'https://www.mail.com/']],
])

async function requestTrial(email: string) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 25000)
  try {
    const response = await fetch(
      trialApi + '/auth/access/prediction-lab-trial/request',
      {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        // The account API requires a display name. Never derive one from the address.
        body: JSON.stringify({ name: 'TNI member', email }),
      },
    )
    if (response.status === 429) return 'limited'
    if (response.status === 400 || response.status === 422) return 'invalid'
    if (!response.ok) throw Error('Request not confirmed')
    const result = await response.json()
    if (typeof result?.message !== 'string' || !result.message.trim())
      throw Error('Missing confirmation')
    return 'confirmed'
  } finally {
    window.clearTimeout(timer)
  }
}

export function TrialSignup() {
  const [state, setState] = useState<
    'ready' | 'sending' | 'error' | 'invalid' | 'limited' | 'confirmed'
  >('ready')
  const [address, setAddress] = useState('')
  const emailField = useRef<HTMLInputElement>(null)
  const editing = useRef(false)
  const started = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const sent = useRef(false)
  const sending = useRef(false)
  const message = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = form.current
    if (!el || !('IntersectionObserver' in window)) return
    const view = new IntersectionObserver(
      (entries) => {
        if (
          !sent.current &&
          entries.some((entry) => entry.intersectionRatio >= 0.5)
        ) {
          sent.current = true
          trialEvent('trial_form_view')
          view.disconnect()
        }
      },
      { threshold: 0.5 },
    )
    view.observe(el)
    return () => view.disconnect()
  }, [])
  useEffect(() => {
    if (state === 'confirmed') message.current?.focus({ preventScroll: true })
    if (state === 'ready' && editing.current) {
      editing.current = false
      emailField.current?.select()
    }
  }, [state])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending.current) return
    const email = emailField.current?.value.trim()
    if (!email) return
    sending.current = true
    setState('sending')
    trialEvent('trial_request_submit')
    try {
      const result = await requestTrial(email)
      setState(result)
      if (result !== 'confirmed') {
        trialEvent('trial_request_error')
        return
      }
      setAddress(email)
      trialEvent('trial_request_confirmed')
    } catch {
      setState('error')
      trialEvent('trial_request_error')
    } finally {
      sending.current = false
    }
  }

  if (state === 'confirmed') {
    const inbox = inboxes.get(address.split('@')[1]?.toLowerCase())
    return (
      <div className="trial-confirm" ref={message} tabIndex={-1} role="status">
        <h2>Set your password to open the Lab</h2>
        <p>Check <strong>{address}</strong> for an email from TNI.</p>
        <p>
          Open the link within 24 hours and choose a password. Your 15 free
          days start then.
        </p>
        {inbox && (
          <a className="btn" href={inbox[1]} target="_blank" rel="noopener noreferrer">
            Open {inbox[0]} <span aria-hidden="true">↗</span>
          </a>
        )}
        <div className="trial-actions">
          <button
            type="button"
            onClick={() => {
              editing.current = true
              setState('ready')
              started.current = false
            }}
          >
            Change email
          </button>
          <a href="https://app.tradingninvestment.com/sign-in?next=%2Fprediction-lab">
            Already a member? Sign in
          </a>
        </div>
      </div>
    )
  }
  return (
    <form
      ref={form}
      className="signup"
      method="get"
      action={requestPage}
      onSubmit={submit}
      aria-label="Prediction Lab free trial"
      aria-busy={state === 'sending'}
      onInput={() => {
        if (state !== 'ready') setState('ready')
        if (!started.current) {
          started.current = true
          trialEvent('trial_form_start')
        }
      }}
    >
      <input type="hidden" name="plan" value="prediction-lab-trial" />
      <label className="trial-email" htmlFor="trial-email">
        Email address
        <span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2" y="4.5" width="20" height="15" rx="3" />
            <path d="m3 6 9 7 9-7" />
          </svg>
          <input
            ref={emailField}
            id="trial-email"
            defaultValue={address}
            placeholder="you@example.com"
            autoComplete="email"
            type="email"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="send"
            maxLength={254}
            pattern=".+@.+\..+"
            title="Enter an email address like you@example.com"
            aria-describedby="trial-terms"
            aria-invalid={state === 'invalid' || undefined}
            required
            readOnly={state === 'sending'}
          />
        </span>
      </label>
      <button type="submit" disabled={state === 'sending'} className="btn">
        {state === 'sending' ? (
          'Sending setup link…'
        ) : (
          <>
            Get stock signals free for 15 days <span aria-hidden="true">→</span>
          </>
        )}
      </button>
      <p id="trial-terms">
        We’ll email you a link to set your password and open Prediction Lab.
      </p>
      {state === 'invalid' && <p role="alert">Check your email address and try again.</p>}
      {state === 'limited' && (
        <p role="alert">Check your inbox and spam folder for a TNI setup link before trying again later.</p>
      )}
      {state === 'error' && (
        <p role="alert">
          We couldn’t confirm the request. Check your inbox, retry or{' '}
          <a href={requestPage}>use the signup page</a>.
        </p>
      )}
      <noscript>
        <a href={requestPage}>Open the signup page</a>
      </noscript>
    </form>
  )
}
