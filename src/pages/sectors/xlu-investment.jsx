import './study/utilities-theme.css'
import {createRoot} from 'react-dom/client'
import {createInvestment} from './Investment.jsx'
import history from './indexdata/years/xlu.json'
import entry from './entries/xlu.json'

const Investment=createInvestment(entry.publication,history)
createRoot(document.getElementById('fund-investment')).render(<Investment embedded/>)
