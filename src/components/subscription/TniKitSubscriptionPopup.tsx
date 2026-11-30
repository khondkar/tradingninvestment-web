import { useCallback, useEffect, useRef, useState } from 'react';
import './TniKitSubscriptionPopup.css';

const DISMISS_KEY = 'tni-kit-subscription-dismissed-until';
const IBM_SHOWN_KEY = 'tni-ibm-subscription-shown';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/** Render once in a shared research-article layout, not once per card. */
export default function TniKitSubscriptionPopup({ delayMs = 15000, onceEver = false }: { delayMs?: number; onceEver?: boolean }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      if (onceEver && localStorage.getItem(IBM_SHOWN_KEY)) return;
      if (Number(localStorage.getItem(DISMISS_KEY) || 0) > Date.now()) return;
    } catch { /* Private browsing: continue without persistence. */ }

    let elapsed = false;
    let scrolled = false;
    const maybeOpen = () => { if (elapsed && scrolled) setReady(true); };
    const onScroll = () => {
      const available = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      scrolled = available > 0 && window.scrollY / available >= 0.5;
      maybeOpen();
    };
    const timer = window.setTimeout(() => { elapsed = true; maybeOpen(); }, delayMs);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => { window.clearTimeout(timer); window.removeEventListener('scroll', onScroll); };
  }, [delayMs, onceEver]);

  useEffect(() => {
    if (!ready) return;
    if (onceEver) {
      try {
        if (localStorage.getItem(IBM_SHOWN_KEY)) return;
        localStorage.setItem(IBM_SHOWN_KEY, '1');
      } catch { /* Browser storage unavailable. */ }
    }
    setOpen(true);
  }, [ready, onceEver]);
  const dismiss = useCallback(() => {
    const slide = panel.current;
    if (!slide || slide.hasAttribute('data-closing')) return;
    try { localStorage.setItem(DISMISS_KEY, String(Date.now() + THIRTY_DAYS_MS)); } catch { /* optional */ }
    slide.setAttribute('data-closing', '');
    const animations = slide.getAnimations?.() ?? [];
    void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (panel.current !== slide) return;
      if (slide.contains(document.activeElement) && returnFocus.current?.isConnected) {
        returnFocus.current.focus({ preventScroll: true });
      }
      setOpen(false);
      setReady(false);
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const slide = panel.current;
    function rememberFocus(event: FocusEvent) {
      if (event.relatedTarget instanceof HTMLElement && !slide?.contains(event.relatedTarget)) {
        returnFocus.current = event.relatedTarget;
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (!event.defaultPrevented && event.key === 'Escape') dismiss();
    }
    slide?.addEventListener('focusin', rememberFocus);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      slide?.removeEventListener('focusin', rememberFocus);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, dismiss]);

  if (!open) return null;
  return (
    <aside className="tni-kit-slide" ref={panel} aria-labelledby="tni-kit-heading">
      <header className="tni-kit-letterhead">
        <div className="tni-kit-brand">
          <span className="tni-kit-mark" aria-label="TNI">T<i>N</i>I</span>
          <span className="tni-kit-publication">Market Intelligence</span>
        </div>
        <button type="button" className="tni-kit-close" onClick={dismiss} aria-label="Close email signup">
          <span aria-hidden="true">×</span>
        </button>
        <h2 id="tni-kit-heading">Get TNI research by email</h2>
      </header>
      <div className="tni-kit-body">
        <p className="tni-kit-pitch">Prediction Lab signals, News Agent updates, and original stock and ETF research.</p>
        <form action="https://app.kit.com/forms/10046716/subscriptions" method="POST" className="formkit-form" data-uid="8f25beaeb4">
          <label htmlFor="tni-kit-email">Email address</label>
          <div className="formkit-fields">
            <div className="formkit-field">
              <input id="tni-kit-email" type="email" name="email_address" autoComplete="email" placeholder="you@example.com" required />
            </div>
            <button className="formkit-submit" type="submit"><span>Subscribe</span></button>
          </div>
        </form>
        <p className="tni-kit-privacy">Free to read. Unsubscribe anytime.</p>
      </div>
    </aside>
  );
}
