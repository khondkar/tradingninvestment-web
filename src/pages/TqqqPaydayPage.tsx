import { useEffect, useRef } from 'react'
import baseStyles from '../research/qqq-qld-tqqq/article.css?raw'
import styles from '../research/tqqq-payday/article.css?raw'
import template from '../research/tqqq-payday/article.html?raw'
import results from '../research/tqqq-payday/results.json'
import { attachCharts } from '../research/tqqq-payday/charts'
import { paydayPublication, paydaySocial, paydayVideo } from '../research/tqqq-payday/publication'

const article = template
  .replace('{{video.embedUrl}}', paydayVideo.embedUrl)
  .replace('{{video.url}}', paydayVideo.url)

export default function TqqqPaydayPage() {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!root.current) return
    if (import.meta.env.DEV) {
      document.title = paydayPublication.title
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute('content', paydayPublication.description)
      const image = new URL(paydayPublication.image, window.location.origin).href
      for (const [key, value] of Object.entries({
        title: paydaySocial.title,
        description: paydaySocial.description,
        image,
      })) {
        document.head
          .querySelectorAll(`meta[property="og:${key}"], meta[name="twitter:${key}"]`)
          .forEach((tag) => tag.setAttribute('content', value))
      }
    }
    const detach = attachCharts(root.current, results)
    const player = root.current.querySelector('#study-video')
    const visibility = new IntersectionObserver(([entry]) => {
      entry.target.toggleAttribute('data-in-view', entry.isIntersecting)
    })
    if (player) visibility.observe(player)
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
    return () => {
      visibility.disconnect()
      detach()
    }
  }, [])

  return (
    <main className="bt-study" id="story">
      <style>{baseStyles + '\n' + styles}</style>
      {/* Locally authored article and SVG paths, with no user-supplied HTML. */}
      <article ref={root} dangerouslySetInnerHTML={{ __html: article }} />
    </main>
  )
}
