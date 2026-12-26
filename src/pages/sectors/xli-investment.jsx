import {createRoot} from 'react-dom/client'
import {createInvestment} from './Investment.jsx'
import history from './indexdata/years/xli.json'
import entry from './entries/xli.json'

const Investment=createInvestment(entry.publication,history)
createRoot(document.getElementById('fund-investment')).render(<Investment embedded/>)
