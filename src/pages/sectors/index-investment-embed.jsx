import {createRoot} from 'react-dom/client'
import {createInvestment} from './Investment.jsx'
import qqq from './indexdata/years/qqq.json'
import spy from './indexdata/years/spy.json'

const root=document.getElementById('fund-investment')
const fund=root.dataset.fund==='spy'?spy:qqq
const Investment=createInvestment(fund,fund.history)
createRoot(root).render(<Investment embedded/>)
