import './components/research/articleViewButtons'
import { createRoot, hydrateRoot } from 'react-dom/client'
import PublicNavigation from './components/PublicNavigation'
import './site-search-entry.css'

if(document.getElementById('market-signals')) {
  void import('./components/market/galleryTools').then(({addGalleryTools})=>addGalleryTools())
}

// The navigation lives outside each article's root so standalone HTML and
// React pages share the same search, menus and links before and after hydration.
const navigation = <PublicNavigation pathname={window.location.pathname}/>
const host = document.getElementById('tni-public-nav')
if (host) {
  hydrateRoot(host, navigation)
} else {
  const mount = document.createElement('div')
  mount.id = 'tni-public-nav'
  document.body.prepend(mount)
  createRoot(mount).render(navigation)
}
