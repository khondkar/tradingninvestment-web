import { sharePreview } from './mount'
import { addGalleryTools } from '../components/market/galleryTools'

// The standalone survey runs as a deferred classic script before DOMContentLoaded.
declare const attachSentimentSharing: (open: typeof sharePreview) => void
function connect() {
  addGalleryTools()
  if (typeof attachSentimentSharing === 'function') attachSentimentSharing(sharePreview)
}
if (document.readyState === 'complete') connect()
else document.addEventListener('DOMContentLoaded', connect, {once: true})
