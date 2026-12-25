import {createRoot} from 'react-dom/client'
import {createInvestment} from './Investment.jsx'
import qqq from './indexdata/years/qqq.json'

const root=document.getElementById('fund-investment')
const fund=qqq
const Investment=createInvestment(fund,fund.history)
createRoot(root).render(<Investment embedded/>)
