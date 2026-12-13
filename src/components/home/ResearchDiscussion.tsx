import { studyUrl, trialUrl } from './homeLinks'

const etfComments = [
  {
    author: 'Ben Whitman',
    role: 'Community Coordinator, Algorithmic Traders Association',
    quote:
      '“Makes a strong case for pairing leverage with disciplined pacing.”',
  },
  {
    author: 'Jack Perkins',
    role: 'Founder, Nyx Labs',
    quote:
      '“Worth running as a fifth comparison: same 40 backtests, idle cash earning whatever the prevailing T-bill rate was each month instead of zero.”',
  },
]

const amdComment = {
  author: 'Anthony Licausi',
  role: 'Co-Founder, DEALITHIC',
  quote: '“Size it so the worst case is survivable and boring …”',
}

function ReaderComment({ author, role, quote }: (typeof etfComments)[number]) {
  return (
    <figure className="card">
      <blockquote>{quote}</blockquote>
      <figcaption>
        <b>{author}</b>
        {role}
      </figcaption>
    </figure>
  )
}

export default function ResearchDiscussion() {
  return (
    <section id="discussion" aria-labelledby="discussion-title">
      <h2 className="s" id="discussion-title">
        LinkedIn comments on our 40 ETF backtests
      </h2>
      <div className="comments">
        {etfComments.map((comment) => (
          <ReaderComment key={comment.author} {...comment} />
        ))}
      </div>
      <p className="fine">
        These comments reflect individual views on the research and do not imply
        endorsement of TNI or Prediction Lab.
      </p>
      <div className="inl">
        <span>See today’s Buy, Hold and Sell ratings in Prediction Lab.</span>
        <a
          className="btn"
          href={trialUrl}
          data-placement="after_research_comments"
        >
          Start my free 15-day trial →
        </a>
      </div>
      <details className="more-research">
        <summary>Read the studies and one more comment on AMD</summary>
        <div className="comments">
          <ReaderComment {...amdComment} />
          <div className="study-links">
            <a href={studyUrl} target="_blank" rel="noopener">
              40 ETF backtests <span aria-hidden="true">↗</span>
            </a>
            <a
              href="/amd-stock-returns-drawdowns-and-recovery/"
              target="_blank"
              rel="noopener"
            >
              AMD recovery study <span aria-hidden="true">↗</span>
            </a>
            <small>Both studies open in a new tab.</small>
          </div>
        </div>
      </details>
    </section>
  )
}
