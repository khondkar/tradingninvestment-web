from pathlib import Path
from html.parser import HTMLParser
import re
import shutil

dist = Path("dist")
component = Path("src/components/subscription/TniKitSubscriptionPopup.tsx")
source = component.read_text()
start = source.index('<aside className="tni-kit-slide"')
end = source.index('</aside>', start) + len('</aside>')

# The static pages and React layout use the same form. Strip the two React-only bindings.
slide_html = (source[start:end].replace('className=', 'class=')
              .replace('autoComplete=', 'autocomplete=')
              .replace('htmlFor=', 'for=')
              .replace(' ref={panel}', '')
              .replace(' onClick={dismiss}', '')
              .replace(' />', '>'))
if '{' in slide_html or '10046716/subscriptions' not in slide_html:
    raise SystemExit("Could not extract the subscription form.")

assets = dist / 'tni-email-dialog'
assets.mkdir(exist_ok=True)
shutil.copyfile(component.with_suffix('.css'), assets / 'dialog.css')
(assets / 'dialog.js').write_text("""
(() => {
  const template = document.getElementById('tni-email-dialog-template');
  if (!template) return;

  let page, timer, slide, previousFocus, eligibleAt;
  const seen = new Set();

  function key() {
    const u = new URL(location.href);
    return 'tni-email-page-v4:' + (u.pathname.replace(/\\/+$/, '') || '/') +
      ':' + (u.searchParams.get('page') || '');
  }

  function removeSlide() {
    if (!slide) return;
    const restoreFocus = slide.contains(document.activeElement);
    slide.remove();
    slide = null;
    if (restoreFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  }

  function dismiss() {
    const current = slide;
    if (!current || current.hasAttribute('data-closing')) return;
    current.setAttribute('data-closing', '');
    const animations = current.getAnimations?.() ?? [];
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (slide === current) removeSlide();
    });
  }

  function openIfEligible() {
    if (page !== key()) { sync(); return; }
    if (document.hidden || slide || seen.has(page)) return;
    try { if (sessionStorage.getItem(page)) return; } catch {}
    // Keep the newsletter prompt out of the homepage account signup.
    if (trialInView()) {
      clearTimeout(timer);
      timer = setTimeout(openIfEligible, 2000);
      return;
    }
    const remaining = eligibleAt - performance.now();
    if (remaining > 0) {
      clearTimeout(timer);
      timer = setTimeout(openIfEligible, Math.ceil(remaining));
      return;
    }

    slide = template.content.firstElementChild.cloneNode(true);
    slide.querySelector('.tni-kit-close').addEventListener('click', dismiss);
    slide.addEventListener('focusin', event => {
      if (event.relatedTarget instanceof HTMLElement && !slide.contains(event.relatedTarget)) {
        previousFocus = event.relatedTarget;
      }
    });
    document.body.appendChild(slide);
    seen.add(page);
    try { sessionStorage.setItem(page, '1'); } catch {}
  }

  function trialInView() {
    const trial = document.getElementById('start-trial');
    if (!trial) return false;
    const rect = trial.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  }

  function sync() {
    if (slide && trialInView() && !slide.contains(document.activeElement)) removeSlide();
    const next = key();
    if (next === page) return;
    removeSlide();
    clearTimeout(timer);
    page = next;
    eligibleAt = performance.now() + 20000;
    timer = setTimeout(openIfEligible, 20000);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) openIfEligible();
  });
  document.addEventListener('keydown', e => {
    if (!e.defaultPrevented && e.key === 'Escape') dismiss();
  });
  window.addEventListener('popstate', sync);
  setInterval(sync, 500);
  sync();
})();
""")

class OldAssets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        url = attrs.get('src') or attrs.get('href') or ''
        if tag in ('script', 'link') and url.startswith(
            ('/tni-sitewide-popup/', '/tni-static-signup/')
        ):
            self.tags.append(self.get_starttag_text() + ('</script>' if tag == 'script' else ''))

installed = 0
for p in dist.rglob('*.html'):
    html = p.read_text()
    if 'id="tni-sitewide-email"' not in html:
        continue
    parser = OldAssets()
    parser.feed(html)
    for tag in parser.tags:
        html = html.replace(tag, '')
    html = html.replace('<div data-tni-sitewide-popup></div>', '')
    # Refresh any earlier template when postbuild runs again on the same directory.
    template = '<template id="tni-email-dialog-template">' + slide_html + '</template>'
    template_pattern = r'<template id="tni-email-dialog-template">.*?</template>'
    if re.search(template_pattern, html, flags=re.S):
        html = re.sub(template_pattern, lambda _: template, html, count=1, flags=re.S)
    else:
        html = html.replace('</head>',
            '<link rel="stylesheet" href="/tni-email-dialog/dialog.css">\n</head>', 1)
        html = html.replace('</body>', template + '\n'
            '<script defer src="/tni-email-dialog/dialog.js"></script>\n</body>', 1)
    # Keep the homepage's first render free of blocking stylesheet requests,
    # including when this postbuild step is rerun against an existing dist.
    if p == dist / 'index.html':
        dialog_url = '/tni-email-dialog/dialog.css'
        style = f'<style data-tni-home-css="{dialog_url}">{(assets / "dialog.css").read_text()}</style>'
        html = re.sub(r'<style data-tni-home-css="/tni-email-dialog/dialog\.css">.*?</style>',
                      lambda _: style, html, count=1, flags=re.S)
        html = html.replace(f'<link rel="stylesheet" href="{dialog_url}">', style, 1)
    assert html.count('id="tni-email-dialog-template"') == 1, p
    p.write_text(html)
    installed += 1

article = (dist / 'tqqq-returns/index.html').read_text()
assert 'src="/tni-email-dialog/dialog.js"' in article
assert '/tni-sitewide-popup/popup.js' not in article
print(f"Updated {installed} pages. TQQQ article now uses /tni-email-dialog/dialog.js")
