import { trialEvent } from './miniLabEvents'
import { requestPage } from './homeLinks'
import { useEffect, useRef, useState, type FormEvent } from 'react'

const trialApi = (
  import.meta.env.VITE_MINI_LAB_API_URL || 'https://quant-ai-agent.onrender.com'
).replace(/\/$/, '')
async function requestTrial(name: string, email: string) {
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
        body: JSON.stringify({ name, email }),
      },
    )
    if (!response.ok) throw Error('Request not confirmed')
    const result = await response.json()
    if (typeof result?.message !== 'string' || !result.message.trim())
      throw Error('Missing confirmation')
    return result.message
  } finally {
    window.clearTimeout(timer)
  }
}

export function TrialSignup() {
  const [state, setState] = useState<
    'ready' | 'sending' | 'error' | 'confirmed'
  >('ready')
  const [confirmation, setConfirmation] = useState('')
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
  }, [state])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending.current) return
    const name = e.currentTarget
      .querySelector<HTMLInputElement>('#trial-name')!
      .value.trim()
    const email = e.currentTarget
      .querySelector<HTMLInputElement>('#trial-email')!
      .value.trim()
    if (!name || !email) return
    sending.current = true
    setState('sending')
    trialEvent('trial_request_submit')
    try {
      const result = await requestTrial(name, email)
      setConfirmation(result)
      setState('confirmed')
      trialEvent('trial_request_confirmed')
    } catch {
      setState('error')
      trialEvent('trial_request_error')
    } finally {
      sending.current = false
    }
  }

  if (state === 'confirmed')
    return (
      <div className="trial-confirm" ref={message} tabIndex={-1} role="status">
        <h2>Check your inbox</h2>
        <p>{confirmation}</p>
        <p>
          Use the setup link within 24 hours. Your trial starts when you set
          your password.
        </p>
        <button
          type="button"
          onClick={() => {
            setState('ready')
            started.current = false
          }}
        >
          Use a different email
        </button>
      </div>
    )
  return (
    <form
      ref={form}
      className="signup"
      method="get"
      action={requestPage}
      onSubmit={submit}
      aria-label="Prediction Lab free trial"
      aria-describedby="trial-terms"
      aria-busy={state === 'sending'}
      onInput={() => {
        if (!started.current) {
          started.current = true
          trialEvent('trial_form_start')
        }
      }}
    >
      <input type="hidden" name="plan" value="prediction-lab-trial" />
      <div className="trial-fields">
        <label>
          Your name
          <input
            id="trial-name"
            placeholder="Full name"
            maxLength={100}
            autoComplete="name"
            required
            pattern=".*\S.*"
            readOnly={state === 'sending'}
          />
        </label>
        <label>
          Email address
          <input
            id="trial-email"
            placeholder="you@example.com"
            autoComplete="email"
            type="email"
            maxLength={254}
            required
            readOnly={state === 'sending'}
          />
        </label>
      </div>
      <button type="submit" disabled={state === 'sending'} className="btn">
        {state === 'sending' ? (
          'Sending setup link…'
        ) : (
          <>
            Start my free 15-day trial <span aria-hidden="true">→</span>
          </>
        )}
      </button>
      <p id="trial-terms">
        Sign up directly. No approval or credit card needed. Set your password
        using the link we email you.
      </p>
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
