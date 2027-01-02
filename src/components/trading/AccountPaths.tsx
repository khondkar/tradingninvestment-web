import './AccountPaths.css'
import { useAccountBar } from './useAccountBar'

const accounts = [
  { path: '/trading/brokerage/funded-accounts/', short: 'Funded', label: 'Funded Account List and Scanner',
    question: 'What could end a funded account or delay my payout?', action: 'Check program rules' },
  { path: '/trading/brokerage/regular/', short: 'Brokerage', label: 'Stock and ETF brokerage accounts',
    question: 'What if I trade stocks or ETFs with my own money?', action: 'Compare brokers and transfer fees' },
  { path: '/trading/brokerage/options/', short: 'Options', label: 'Options accounts',
    question: 'What would I pay to open and close an options trade?', action: 'Calculate options commissions' },
]

export function AccountPaths({ path }: { path: string }) {
  const companion=accounts.slice(1).some(a=>a.path===path)
  const bar=useAccountBar(companion)
  return <div ref={bar} role="navigation" className="tni-account-paths" data-companion={companion||undefined} aria-label="Account type">
    {accounts.map((a,i) => <a key={a.path} href={a.path} aria-label={companion&&i===0?'Scanner home':a.label}
      aria-current={path === a.path ? 'page' : path.startsWith(a.path) ? 'location' : undefined}>{companion&&i===0?'Scanner home':a.short}</a>)}
  </div>
}

export function AccountQuestions({ path }: { path: string }) {
  return <div role="navigation" className="tni-account-next" aria-label="Related account questions">
    <h2>What would you like to compare next?</h2>
    {accounts.filter(a => !path.startsWith(a.path)).map(a =>
      <a key={a.path} href={a.path}><span>{a.question}<small>{a.action}</small></span><b aria-hidden="true">→</b></a>
    )}
  </div>
}
