from pathlib import Path
from html.parser import HTMLParser
import re
import shutil

dist = Path("dist")
component = Path("src/components/subscription/TniKitSubscriptionPopup.tsx")
source = component.read_text()
start = source.index('<div className="tni-kit-overlay"')
end = source.index('</section>', start) + len('</section>')

# Keep the original dialog contents. Replace only React event bindings.
dialog = '<div class="tni-kit-overlay">\n' + source[start:end].split('\n', 1)[1] + '\n</div>'
dialog = (dialog.replace('className=', 'class=')
                .replace('autoComplete=', 'autocomplete=')
                .replace('ref={closeButton}', '')
                .replace('onClick={dismiss}', ''))
if '{' in dialog or '10046716/subscriptions' not in dialog:
    raise SystemExit("Existing form markup differs. Stopped before changing built pages.")

assets = dist / 'tni-email-dialog'
assets.mkdir(exist_ok=True)
shutil.copyfile(component.with_suffix('.css'), assets / 'dialog.css')
(assets / 'dialog.js').write_text("""
(() => {
  const template = document.getElementById('tni-email-dialog-template');
  if (!template) return;

  let page, timer, overlay, previousFocus, eligibleAt;
  const seen = new Set();

  function key() {
    const u = new URL(location.href);
    return 'tni-email-page-v4:' + (u.pathname.replace(/\\/+$/, '') || '/') +
      ':' + (u.searchParams.get('page') || '');
  }

  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    if (previousFocus?.isConnected) previousFocus.focus();
  }

  function openIfEligible() {
    if (page !== key()) { sync(); return; }
    if (document.hidden || overlay || seen.has(page)) return;
    try { if (sessionStorage.getItem(page)) return; } catch {}
    const remaining = eligibleAt - performance.now();
    if (remaining > 0) {
      clearTimeout(timer);
      timer = setTimeout(openIfEligible, Math.ceil(remaining));
      return;
    }

    overlay = template.content.firstElementChild.cloneNode(true);
    previousFocus = document.activeElement;
    document.body.appendChild(overlay);
    seen.add(page);
    try { sessionStorage.setItem(page, '1'); } catch {}
    const button = overlay.querySelector('.tni-kit-close');
    button.addEventListener('click', close);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    button.focus();
  }

  function sync() {
    const next = key();
    if (next === page) return;
    close();
    clearTimeout(timer);
    page = next;
    eligibleAt = performance.now() + 20000;
    timer = setTimeout(openIfEligible, 20000);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) openIfEligible();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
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
    if 'id="tni-email-dialog-template"' not in html:
        html = html.replace('</head>',
            '<link rel="stylesheet" href="/tni-email-dialog/dialog.css">\n</head>', 1)
        html = html.replace('</body>',
            '<template id="tni-email-dialog-template">' + dialog + '</template>\n'
            '<script defer src="/tni-email-dialog/dialog.js"></script>\n</body>', 1)
    assert html.count('id="tni-email-dialog-template"') == 1, p
    p.write_text(html)
    installed += 1

article = (dist / 'tqqq-returns/index.html').read_text()
assert 'src="/tni-email-dialog/dialog.js"' in article
assert '/tni-sitewide-popup/popup.js' not in article
print(f"Updated {installed} pages. TQQQ article now uses /tni-email-dialog/dialog.js")
