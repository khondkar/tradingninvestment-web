import {createRoot} from 'react-dom/client'
import {createInvestment} from './Investment.jsx'
import pg from './dow/years/pg.json'

const Investment=createInvestment(pg,pg.history)
createRoot(document.getElementById('pg-investment')).render(<Investment embedded/>)
