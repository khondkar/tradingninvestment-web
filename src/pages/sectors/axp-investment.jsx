import {createRoot} from 'react-dom/client'
import {createInvestment} from './Investment.jsx'
import axp from './dow/years/axp.json'

const Investment=createInvestment(axp,axp.history)
createRoot(document.getElementById('axp-investment')).render(<Investment embedded/>)
