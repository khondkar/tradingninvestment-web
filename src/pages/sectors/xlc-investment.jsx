import {createRoot} from 'react-dom/client'
import {createInvestment} from './Investment.jsx'
import history from './indexdata/years/xlc.json'
import entry from './entries/xlc.json'

const Investment=createInvestment(entry.publication,history)
createRoot(document.getElementById('fund-investment')).render(<Investment embedded/>)
