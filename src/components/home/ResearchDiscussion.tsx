import { studyUrl } from './homeLinks'

const comments = [
  {
    author: 'Ben Whitman',
    role: 'Community Coordinator, Algorithmic Traders Association',
    quote:
      '“Makes a strong case for pairing leverage with disciplined pacing.”',
    title: '40 ETF backtests',
    url: studyUrl,
  },
  {
    author: 'Anthony Licausi',
    role: 'Co-Founder, DEALITHIC',
    quote: '“Size it so the worst case is survivable and boring …”',
    title: 'AMD recovery study',
    url: '/amd-stock-returns-drawdowns-and-recovery/',
  },
  {
    author: 'Jack Perkins',
    role: 'Founder, Nyx Labs',
    quote:
      '“Worth running as a fifth comparison: same 40 backtests, idle cash earning whatever the prevailing T-bill rate was each month instead of zero.”',
    title: '40 ETF backtests',
    url: studyUrl,
  },
]

export default function ResearchDiscussion() {
  return (
    <section id="discussion" aria-labelledby="discussion-title">
      <div className="sh">
        <div>
          <h2 className="s" id="discussion-title">
            Research in discussion
          </h2>
          <p className="sub">
            What readers said on LinkedIn about our ETF backtests and AMD study.
          </p>
        </div>
      </div>
      <div className="comments">
        {comments.map(({ author, role, quote, title, url }) => (
          <figure className="card" key={author}>
            <a href={url}>
              {title} <span aria-hidden="true">↗</span>
            </a>
            <blockquote>{quote}</blockquote>
            <figcaption>
              <b>{author}</b>
              {role}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="fine">
        These comments reflect individual views on the research and do not imply
        endorsement of TNI or Prediction Lab.{' '}
        <a href="#subscribe">Get the next study by email →</a>
      </p>
    </section>
  )
}
