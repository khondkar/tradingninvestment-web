import {createRoot} from 'react-dom/client'
import {createInvestment} from './Investment.jsx'
import mmm from './dow/years/mmm.json'

const Investment=createInvestment(mmm,mmm.history)
createRoot(document.getElementById('mmm-investment')).render(<Investment embedded/>)
