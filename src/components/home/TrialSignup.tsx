import { trialEvent } from './miniLabEvents'
import { requestPage } from './homeLinks'
import { prepareTrial } from '../subscription/trialFrame.js'
import { useEffect, useRef, useState, type FormEvent } from 'react'

export function TrialSignup() {
  const [choosing, setChoosing] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const panel = useRef<ReturnType<typeof prepareTrial> | null>(null)
  const emailField = useRef<HTMLInputElement>(null)
  const started = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const sent = useRef(false)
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

  useEffect(() => () => panel.current?.destroy(), [])

  function prepare() {
    if (!host.current || panel.current) return
    panel.current = prepareTrial(host.current, () => {
      panel.current?.destroy()
      panel.current = null
      setChoosing(false)
      requestAnimationFrame(() => emailField.current?.select())
    }, trialEvent)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = emailField.current?.value.trim()
    if (!email || choosing) return
    prepare()
    setChoosing(true)
    panel.current?.open(email)
    trialEvent('trial_password_view')
  }

  return (
    <>
      <form
        ref={form}
        className="signup"
        hidden={choosing}
        method="get"
        action={requestPage}
        onSubmit={submit}
        aria-label="Prediction Lab free trial"
        onFocus={prepare}
        onInput={() => {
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
              placeholder="you@example.com"
              autoComplete="email"
              type="email"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              maxLength={254}
              pattern=".+@.+\..+"
              title="Enter an email address like you@example.com"
              aria-describedby="trial-terms"
              required
            />
          </span>
        </label>
        <button type="submit" className="btn">
          Get stock signals free for 15 days <span aria-hidden="true">→</span>
        </button>
        <p id="trial-terms">Next, set your password and open Prediction Lab.</p>
        <noscript><a href={requestPage}>Open the signup page</a></noscript>
      </form>
      <div ref={host} hidden={!choosing} className="trial-confirm" />
    </>
  )
}
